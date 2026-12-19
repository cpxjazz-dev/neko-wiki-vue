import { computed, reactive, ref, watch } from 'vue'
import { DEFAULT_ARTICLES } from '@/data/articles'
import { SHARE_RESOURCES, THEME_PRESETS } from '@/data/siteContent'
import type {
  BentoCardId,
  BlogPost,
  HomeCardLayout,
  SiteConfig,
  ThemeColors,
} from '@/types/site'

const STORAGE_CONFIG_KEY = 'cpxjazz_config_v1'
const STORAGE_POSTS_KEY = 'sakura_neko_custom_posts_v1'
const STORAGE_READ_KEY = 'sakura_neko_read_slugs_v1'
const STORAGE_LIKES_KEY = 'sakura_neko_likes_v1'
const STORAGE_MARKS_KEY = 'sakura_neko_share_marks_v1'

export const HAT_OPTIONS = [
  { id: 'none', label: '无配饰', emoji: '' },
  { id: 'sakura', label: '樱花发卡', emoji: '🌸' },
  { id: 'crown', label: '小皇冠', emoji: '👑' },
  { id: 'beret', label: '画家帽', emoji: '🎨' },
  { id: 'ribbon', label: '蝴蝶结', emoji: '🎀' },
  { id: 'headphones', label: '耳机', emoji: '🎧' },
  { id: 'star', label: '小星星', emoji: '⭐' },
  { id: 'santa', label: '圣诞帽', emoji: '🎅' },
]

function createDefaultCardLayouts(): Record<BentoCardId, HomeCardLayout> {
  return {
    nav: { id: 'nav', label: '导航', enabled: true, offsetX: 0, offsetY: 0 },
    wallArt: { id: 'wallArt', label: '首图', enabled: true, offsetX: 0, offsetY: 0 },
    hero: { id: 'hero', label: '中心', enabled: true, offsetX: 0, offsetY: 0 },
    social: { id: 'social', label: '联系', enabled: true, offsetX: 0, offsetY: 0 },
    writeBtn: { id: 'writeBtn', label: '写作', enabled: true, offsetX: 0, offsetY: 0 },
    clock: { id: 'clock', label: '时钟', enabled: true, offsetX: 0, offsetY: 0 },
    calendar: { id: 'calendar', label: '日历', enabled: true, offsetX: 0, offsetY: 0 },
    latestPost: { id: 'latestPost', label: '文章', enabled: true, offsetX: 0, offsetY: 0 },
    share: { id: 'share', label: '分享', enabled: true, offsetX: 0, offsetY: 0 },
    music: { id: 'music', label: '音乐', enabled: true, offsetX: 0, offsetY: 0 },
    like: { id: 'like', label: '点赞', enabled: true, offsetX: 0, offsetY: 0 },
    hat: { id: 'hat', label: '帽子', enabled: true, offsetX: 0, offsetY: 0 },
    icp: { id: 'icp', label: '备案', enabled: false, offsetX: 0, offsetY: 0 },
  }
}

export function createDefaultSiteConfig(): SiteConfig {
  return {
    siteTitle: 'cpxjazz',
    badgeText: 'Rust · ESP32',
    userName: 'cpxjazz',
    siteDescription: 'Rust · Go · Python · 嵌入式 · ESP32',
    icpText: 'Hosted on Cloudflare Pages',
    avatarUrl: '/media/v2/images/avatar.jpg',
    wallArtUrl: '/media/v2/images/wall-art.jpg',
    showSeconds: false,
    hideEditBtn: false,
    hatId: 'sakura',
    hatFlipped: false,
    activePresetId: THEME_PRESETS[0].id,
    colors: { ...THEME_PRESETS[0].colors },
    socialLinks: [
      { id: 'gh', name: 'GitHub', url: 'https://github.com/cpxjazz-dev', type: 'github' },
      { id: 'ins', name: 'Instagram', url: 'https://www.instagram.com/cpxjazz771/', type: 'instagram' },
      { id: 'mail', name: 'Email', url: 'mailto:xuc57149@outlook.com', type: 'email' },
    ],
    cardLayouts: createDefaultCardLayouts(),
  }
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

const initialConfig = (() => {
  const defaults = createDefaultSiteConfig()
  const saved = loadJson<Partial<SiteConfig>>(STORAGE_CONFIG_KEY, {})
// 旧版本地配置里的占位社交链接换成真实账号
if (saved.socialLinks?.some((l) => l.url === 'https://github.com' || l.url.includes('cpxjazz.dev')))
    delete saved.socialLinks
// 旧版本地配置里的图片路径迁到 R2 媒体路由
for (const k of ['avatarUrl', 'wallArtUrl'] as const) {
  const v = saved[k]
  if (typeof v === 'string' && v.startsWith('/images/')) saved[k] = '/media/v2' + v
  else if (typeof v === 'string' && v.startsWith('/media/images/'))
    saved[k] = v.replace('/media/images/', '/media/v2/images/')
}
  return {
    ...defaults,
    ...saved,
    colors: { ...defaults.colors, ...(saved.colors || {}) },
    cardLayouts: { ...defaults.cardLayouts, ...(saved.cardLayouts || {}) },
    socialLinks: saved.socialLinks?.length ? saved.socialLinks : defaults.socialLinks,
  }
})()

export const siteConfig = reactive<SiteConfig>(initialConfig)

export const customPosts = ref<BlogPost[]>(loadJson<BlogPost[]>(STORAGE_POSTS_KEY, []))
export const readSlugs = ref<string[]>(loadJson<string[]>(STORAGE_READ_KEY, []))

export const likesMap = reactive<Record<string, number>>(
  loadJson<Record<string, number>>(STORAGE_LIKES_KEY, {
    home: 5201,
    about: 1314,
  }),
)

export const shareMarksMap = reactive<Record<string, number>>(
  loadJson<Record<string, number>>(STORAGE_MARKS_KEY, {}),
)

export const allPosts = computed<BlogPost[]>(() => {
  const merged = [...customPosts.value, ...DEFAULT_ARTICLES]
  return merged.sort((a, b) => b.date.localeCompare(a.date))
})

export const isDragLayoutMode = ref(false)
export const settingsModalOpen = ref(false)
export const toastMessage = ref('')
let toastTimer: number | undefined

export function showToast(msg: string) {
  toastMessage.value = msg
  if (toastTimer) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toastMessage.value = ''
  }, 2400)
}

export function applyThemeColors(colors: ThemeColors) {
  const root = document.documentElement
  root.style.setProperty('--color-brand', colors.brand)
  root.style.setProperty('--color-brand-secondary', colors.brandSecondary)
  root.style.setProperty('--color-primary', colors.primary)
  root.style.setProperty('--color-secondary', colors.secondary)
  root.style.setProperty('--color-bg', colors.bg)
  root.style.setProperty('--color-border', colors.border)
  root.style.setProperty('--color-card', colors.card)
  root.style.setProperty('--color-article', colors.article)
  root.style.setProperty('--color-blob-1', colors.blob1)
  root.style.setProperty('--color-blob-2', colors.blob2)
  root.style.setProperty('--color-blob-3', colors.blob3)
}

export function selectThemePreset(presetId: string) {
  const preset = THEME_PRESETS.find((p) => p.id === presetId)
  if (!preset) return
  siteConfig.activePresetId = preset.id
  siteConfig.colors = { ...preset.colors }
  applyThemeColors(siteConfig.colors)
}

export function randomizeColors() {
  const hue = Math.floor(Math.random() * 360)
  const hue2 = (hue + 28) % 360
  const hue3 = (hue + 335) % 360
  siteConfig.activePresetId = 'custom'
  siteConfig.colors = {
    brand: `hsl(${hue}, 78%, 68%)`,
    brandSecondary: `hsl(${hue2}, 82%, 66%)`,
    primary: '#42363a',
    secondary: '#87787d',
    bg: `hsl(${hue}, 45%, 97%)`,
    border: 'rgba(255, 255, 255, 0.9)',
    card: 'rgba(255, 252, 250, 0.74)',
    article: 'rgba(255, 253, 251, 0.9)',
    blob1: `hsl(${hue}, 90%, 90%)`,
    blob2: `hsl(${hue2}, 90%, 88%)`,
    blob3: `hsl(${hue3}, 88%, 92%)`,
  }
  applyThemeColors(siteConfig.colors)
}

export function resetCardLayouts() {
  siteConfig.cardLayouts = createDefaultCardLayouts()
  showToast('首页卡片布局已重置')
}

export function resetAllConfig() {
  const fresh = createDefaultSiteConfig()
  Object.assign(siteConfig, fresh)
  applyThemeColors(siteConfig.colors)
  showToast('已恢复默认配置')
}

export function markPostRead(slug: string) {
  if (!readSlugs.value.includes(slug)) {
    readSlugs.value = [...readSlugs.value, slug]
  }
}

export function incrementLike(key: string, baseCount = 0): number {
  const current = likesMap[key] ?? baseCount
  likesMap[key] = current + 1
  return likesMap[key]
}

export function getLikeCount(key: string, baseCount = 0): number {
  return likesMap[key] ?? baseCount
}

export function toggleShareMark(id: string) {
  const item = SHARE_RESOURCES.find((r) => r.id === id)
  if (!item) return
  const current = shareMarksMap[id] ?? item.marks
  shareMarksMap[id] = current + 1
  showToast(`已收藏「${item.title}」`)
}

export function addCustomPost(post: BlogPost) {
  const idx = customPosts.value.findIndex((p) => p.slug === post.slug)
  if (idx >= 0) {
    const next = [...customPosts.value]
    next[idx] = post
    customPosts.value = next
  } else {
    customPosts.value = [post, ...customPosts.value]
  }
}

watch(
  siteConfig,
  (val) => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(val))
    } catch {
      // ignore storage quota errors
    }
    applyThemeColors(val.colors)
  },
  { deep: true },
)

watch(
  customPosts,
  (val) => {
    localStorage.setItem(STORAGE_POSTS_KEY, JSON.stringify(val))
  },
  { deep: true },
)

watch(readSlugs, (val) => {
  localStorage.setItem(STORAGE_READ_KEY, JSON.stringify(val))
})

watch(
  likesMap,
  (val) => {
    localStorage.setItem(STORAGE_LIKES_KEY, JSON.stringify(val))
  },
  { deep: true },
)

watch(
  shareMarksMap,
  (val) => {
    localStorage.setItem(STORAGE_MARKS_KEY, JSON.stringify(val))
  },
  { deep: true },
)
