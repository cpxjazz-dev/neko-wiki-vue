export interface ThemeColors {
  brand: string
  brandSecondary: string
  primary: string
  secondary: string
  bg: string
  border: string
  card: string
  article: string
  blob1: string
  blob2: string
  blob3: string
}

export interface ThemePreset {
  id: string
  name: string
  colors: ThemeColors
  isDark?: boolean
}

export type BentoCardId =
  | 'wallArt'
  | 'hero'
  | 'clock'
  | 'calendar'
  | 'music'
  | 'social'
  | 'share'
  | 'latestPost'
  | 'writeBtn'
  | 'nav'
  | 'like'
  | 'hat'
  | 'icp'

export interface HomeCardLayout {
  id: BentoCardId
  label: string
  enabled: boolean
  /** Offset in px relative to default slot when dragging */
  offsetX: number
  offsetY: number
}

export interface SocialLinkItem {
  id: string
  name: string
  url: string
  type: 'github' | 'bilibili' | 'xiaohongshu' | 'instagram' | 'email' | 'link'
}

export interface SiteConfig {
  siteTitle: string
  badgeText: string
  userName: string
  siteDescription: string
  icpText: string
  avatarUrl: string
  wallArtUrl: string
  showSeconds: boolean
  hideEditBtn: boolean
  hatId: string
  hatFlipped: boolean
  activePresetId: string
  colors: ThemeColors
  socialLinks: SocialLinkItem[]
  cardLayouts: Record<BentoCardId, HomeCardLayout>
}

export interface BlogPost {
  slug: string
  title: string
  date: string // YYYY-MM-DD
  summary: string
  tags: string[]
  category: string
  cover: string
  content: string
  likes: number
  isCustom?: boolean
}

export interface ProjectItem {
  id: string
  name: string
  year: string
  tags: string[]
  description: string
  iconText: string
  iconBg: string
  website?: string
  github?: string
}

export interface ShareResource {
  id: string
  title: string
  url: string
  rating: number
  categories: string[]
  description: string
  views: number
  marks: number
  iconEmoji: string
}

export interface BloggerItem {
  id: string
  name: string
  url: string
  avatar: string
  rating: number
  bio: string
  tag?: string
}

export interface CuratedLinkItem {
  id: string
  name: string
  url: string
  description: string
  tag: string
}

export interface TimelineEntry {
  period: string
  title: string
  subtitle?: string
  description: string
  tags?: string[]
  link?: string
}
