<script setup lang="ts">
import {
  BookOpen,
  FileUser,
  Footprints,
  FolderGit2,
  Globe,
  Images,
  Smile,
  Sparkles,
  Star,
} from 'lucide-vue-next'
import { useRoute } from 'vue-router'
import { siteConfig } from '@/stores/siteStore'

const route = useRoute()

const navItems = [
  { to: '/blog', label: '近期文章', icon: BookOpen, match: (p: string) => p.startsWith('/blog') },
  { to: '/projects', label: '我的项目', icon: FolderGit2, match: (p: string) => p === '/projects' },
  { to: '/pictures', label: '图片墙', icon: Images, match: (p: string) => p === '/pictures' },
  { to: '/diary', label: '散步日记', icon: Footprints, match: (p: string) => p.startsWith('/diary') },
  { to: '/about', label: '关于网站', icon: Smile, match: (p: string) => p === '/about' },
  { to: '/share', label: '推荐分享', icon: Star, match: (p: string) => p === '/share' },
  { to: '/bloggers', label: '优秀博客', icon: Globe, match: (p: string) => p === '/bloggers' },
  { to: '/prof', label: '个人履历', icon: FileUser, match: (p: string) => p === '/prof' },
  { to: '/live2d', label: '看板娘', icon: Sparkles, match: (p: string) => p === '/live2d' },
]
</script>

<template>
  <nav
    aria-label="主导航"
    class="squircle-card fixed bottom-3 left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto rounded-full! px-1.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:top-4 sm:bottom-auto sm:left-4 sm:translate-x-0 sm:gap-1.5 sm:px-2.5"
  >
    <RouterLink
      to="/"
      title="返回首页"
      class="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-white/80 transition hover:scale-105 sm:h-8 sm:w-8"
    >
      <img :src="siteConfig.avatarUrl" alt="avatar" class="h-full w-full object-cover" />
    </RouterLink>

    <RouterLink
      v-for="item in navItems"
      :key="item.to"
      :to="item.to"
      :title="item.label"
      class="group relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition sm:h-8 sm:w-8"
      :class="
        item.match(route.path)
          ? 'text-white shadow-sm'
          : 'text-[var(--color-secondary)] hover:bg-white/60 hover:text-[var(--color-primary)]'
      "
      :style="
        item.match(route.path)
          ? { backgroundColor: 'var(--color-brand)' }
          : undefined
      "
    >
      <component :is="item.icon" class="h-4 w-4" />
      <span
        class="pointer-events-none absolute bottom-10 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[var(--color-primary)] px-2 py-0.5 text-[11px] text-white opacity-0 shadow transition group-hover:opacity-100 sm:top-10 sm:bottom-auto sm:block"
      >
        {{ item.label }}
      </span>
    </RouterLink>
  </nav>
</template>
