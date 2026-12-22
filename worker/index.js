// neko-wiki-vue Worker：静态站走 Static Assets，图片/音频走对象存储。
// /media/<key> 按需取（浏览器滚动到、点播放时才发请求），支持 Range 与长缓存；
// 其余路径交给静态资源（SPA 回退）。
// 存储后端优先 R2（binding MEDIA）；账号未开通 R2 时自动退到 KV（binding MEDIA_KV），
// 开通 R2 后把对象迁过去、部署时带上 R2 binding 即可，代码不用改。
// 公开链接后的防护（2026-12-22）：
// 1. 缓存键只用路径、丢掉查询串——否则 ?x=随机数 能绕过边缘缓存、每次直刷 KV 读额度。
// 2. 404 也短缓存 60 秒，扫不存在的 key 不再每次读 KV。
// 3. Range 先查缓存、未命中取全量入缓存再切片，音乐拖动/反复 seek 不再每次读 KV 全文件。
// 4. 只放行 GET/HEAD + 已知媒体扩展名；单 IP 内存限流（不写 KV，零额度成本，
//    跨 isolate 不共享，只挡单点洪水——真正的硬上限仍是免费档每天 10 万请求、没绑卡不扣费）。
const MEDIA_EXT = /\.(jpe?g|png|webp|gif|svg|mp3)$/i
const RATE_LIMIT = 180 // 次/分钟/IP/isolate；日记列表 30 张封面、详情约 6 张，正常浏览远够
const rateBuckets = new Map()

function rateLimited(request) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown'
  const now = Date.now()
  let bucket = rateBuckets.get(ip)
  if (!bucket || now - bucket.start >= 60_000) {
    bucket = { start: now, count: 0 }
    rateBuckets.set(ip, bucket)
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets) if (now - v.start >= 60_000) rateBuckets.delete(k)
    }
  }
  bucket.count += 1
  return bucket.count > RATE_LIMIT
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/media/')) return env.ASSETS.fetch(request)
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } })
    }
    const key = decodeURIComponent(url.pathname.slice('/media/'.length))
    if (!MEDIA_EXT.test(key)) return new Response('Not found', { status: 404 })
    if (rateLimited(request)) {
      return new Response('Too many requests', { status: 429, headers: { 'retry-after': '60' } })
    }
    const cache = caches.default
    const cacheKey = new Request(url.origin + url.pathname, { method: 'GET' })
    const hit = await cache.match(cacheKey)
    if (hit) return respondFromCache(request, hit)
    // 未命中：取全量（忽略 Range），入缓存后再按 Range/HEAD 切片返回
    const fullReq = new Request(request.url, { method: 'GET' })
    const resp = await serveMedia(fullReq, env, key)
    if (resp.status === 200) {
      ctx.waitUntil(cache.put(cacheKey, resp.clone()).catch(() => {}))
      return respondFromCache(request, resp)
    }
    if (resp.status === 404) {
      const neg = new Response('Not found', {
        status: 404,
        headers: { 'cache-control': 'public, max-age=60' },
      })
      ctx.waitUntil(cache.put(cacheKey, neg.clone()).catch(() => {}))
      return neg
    }
    return resp
  },
}

async function respondFromCache(request, resp) {
  if (resp.status !== 200) return resp // 404 负缓存原样返回
  const range = request.headers.get('range')
  if (request.method === 'HEAD') {
    return new Response(null, { status: 200, headers: resp.headers })
  }
  if (!range) return resp
  const buf = await resp.arrayBuffer()
  const size = buf.byteLength
  const r = parseRange(range)
  let start = 0
  let end = size - 1
  if (r?.suffix != null) start = Math.max(0, size - r.suffix)
  else if (r?.offset != null) {
    start = r.offset
    if (r.length != null) end = Math.min(size - 1, start + r.length - 1)
  }
  if (start > end || start >= size) {
    return new Response('Range not satisfiable', {
      status: 416,
      headers: { 'content-range': `bytes */${size}` },
    })
  }
  const headers = new Headers(resp.headers)
  headers.set('content-range', `bytes ${start}-${end}/${size}`)
  headers.set('content-length', String(end - start + 1))
  return new Response(buf.slice(start, end + 1), { status: 206, headers })
}

async function serveMedia(request, env, key) {
  if (!key || key.includes('..')) return new Response('Not found', { status: 404 })
  const range = request.headers.get('range')
  if (env.MEDIA) return serveR2(request, env, key, range)
  if (env.MEDIA_KV) return serveKv(request, env, key, range)
  return new Response('Media storage not configured', { status: 503 })
}

function baseHeaders(key) {
  const headers = new Headers()
  headers.set('cache-control', 'public, max-age=31536000, immutable')
  headers.set('accept-ranges', 'bytes')
  headers.set('content-type', guessType(key))
  return headers
}

async function serveR2(request, env, key, range) {
  const object = await env.MEDIA.get(key, range ? { range: parseRange(range) } : undefined)
  if (!object) return new Response('Not found', { status: 404 })
  const headers = baseHeaders(key)
  object.writeHttpMetadata(headers)
  if (!headers.get('content-type')) headers.set('content-type', guessType(key))
  headers.set('etag', object.httpEtag)
  if (range && object.range) {
    const { offset, length } = object.range
    headers.set('content-range', `bytes ${offset}-${offset + length - 1}/${object.size}`)
    headers.set('content-length', String(length))
    return new Response(request.method === 'HEAD' ? null : object.body, { status: 206, headers })
  }
  headers.set('content-length', String(object.size))
  return new Response(request.method === 'HEAD' ? null : object.body, { headers })
}

async function serveKv(request, env, key, range) {
  const buf = await env.MEDIA_KV.get(key, 'arrayBuffer')
  if (!buf) return new Response('Not found', { status: 404 })
  const headers = baseHeaders(key)
  const size = buf.byteLength
  if (range) {
    const r = parseRange(range)
    let start = 0
    let end = size - 1
    if (r?.suffix != null) start = Math.max(0, size - r.suffix)
    else if (r?.offset != null) {
      start = r.offset
      if (r.length != null) end = Math.min(size - 1, start + r.length - 1)
    }
    if (start > end) return new Response('Range not satisfiable', { status: 416 })
    headers.set('content-range', `bytes ${start}-${end}/${size}`)
    headers.set('content-length', String(end - start + 1))
    return new Response(request.method === 'HEAD' ? null : buf.slice(start, end + 1), {
      status: 206,
      headers,
    })
  }
  headers.set('content-length', String(size))
  return new Response(request.method === 'HEAD' ? null : buf, { headers })
}

function parseRange(header) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!m) return undefined
  if (m[1] === '') return { suffix: Number(m[2]) }
  const offset = Number(m[1])
  return m[2] === '' ? { offset } : { offset, length: Number(m[2]) - offset + 1 }
}

function guessType(key) {
  if (key.endsWith('.jpg') || key.endsWith('.jpeg')) return 'image/jpeg'
  if (key.endsWith('.png')) return 'image/png'
  if (key.endsWith('.mp3')) return 'audio/mpeg'
  if (key.endsWith('.svg')) return 'image/svg+xml'
  return 'application/octet-stream'
}
