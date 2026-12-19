// neko-wiki-vue Worker：静态站走 Static Assets，图片/音频走对象存储。
// /media/<key> 按需取（浏览器滚动到、点播放时才发请求），支持 Range 与长缓存；
// 其余路径交给静态资源（SPA 回退）。
// 存储后端优先 R2（binding MEDIA）；账号未开通 R2 时自动退到 KV（binding MEDIA_KV），
// 开通 R2 后把对象迁过去、部署时带上 R2 binding 即可，代码不用改。
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/media/')) {
      // 边缘缓存挡在 KV 前面：同一张图同一节点只读一次 KV，
      // 之后走 Cache API，省 KV 读额度也更快。Range 请求不进缓存。
      const cache = caches.default
      const cacheable = request.method === 'GET' && !request.headers.get('range')
      if (cacheable) {
        const hit = await cache.match(request)
        if (hit) return hit
      }
      const resp = await serveMedia(request, env, decodeURIComponent(url.pathname.slice('/media/'.length)))
      if (cacheable && resp.status === 200) ctx.waitUntil(cache.put(request, resp.clone()))
      return resp
    }
    return env.ASSETS.fetch(request)
  },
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
