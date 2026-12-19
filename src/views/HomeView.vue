<script setup lang="ts">
import {
  BookOpen,
  Check,
  FolderGit2,
  Github,
  Instagram,
  Globe,
  Grid3x3,
  Images,
  Link2,
  Mail,
  PenLine,
  RefreshCw,
  Smile,
  Sparkles,
  Star,
} from 'lucide-vue-next'
import { computed, ref } from 'vue'
import CalendarCard from '@/components/CalendarCard.vue'
import DigitalClockCard from '@/components/DigitalClockCard.vue'
import DraggableBentoSlot from '@/components/DraggableBentoSlot.vue'
import LikeButton from '@/components/LikeButton.vue'
import MusicPlayerCard from '@/components/MusicPlayerCard.vue'
import { SHARE_RESOURCES } from '@/data/siteContent'
import {
  HAT_OPTIONS,
  allPosts,
  isDragLayoutMode,
  settingsModalOpen,
  shareMarksMap,
  showToast,
  siteConfig,
} from '@/stores/siteStore'
import type { SocialLinkItem } from '@/types/site'

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return 'Good Morning'
  if (h < 18) return 'Good Afternoon'
  return 'Good Evening'
})

const latestPost = computed(() => allPosts.value[0])

const shareIndex = ref(0)
const currentShare = computed(() => SHARE_RESOURCES[shareIndex.value % SHARE_RESOURCES.length])
const currentShareMarks = computed(
  () => shareMarksMap[currentShare.value.id] ?? currentShare.value.marks,
)

function nextShare() {
  shareIndex.value = (shareIndex.value + 1) % SHARE_RESOURCES.length
}

const activeHat = computed(() => HAT_OPTIONS.find((h) => h.id === siteConfig.hatId))

const navLinks = [
  { to: '/blog', label: '近期文章', icon: BookOpen, active: true },
  { to: '/projects', label: '我的项目', icon: FolderGit2, active: false },
  { to: '/pictures', label: '图片墙', icon: Images, active: false },
  { to: '/about', label: '关于网站', icon: Smile, active: false },
  { to: '/share', label: '推荐分享', icon: Star, active: false },
  { to: '/bloggers', label: '优秀博客', icon: Globe, active: false },
]

async function handleSocialClick(item: SocialLinkItem) {
  if (item.type === 'email' || !item.url.startsWith('http')) {
    try {
      await navigator.clipboard.writeText(item.url)
      showToast(`已复制 ${item.name}：${item.url}`)
    } catch {
      showToast(item.url)
    }
    return
  }
  window.open(item.url, '_blank', 'noopener,noreferrer')
}
</script>

<template>
  <main class="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-16 pb-10 sm:pt-20 lg:py-6">
    <!-- Drag Layout Mode Banner -->
    <div
      v-if="isDragLayoutMode"
      class="squircle-card fixed top-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full! px-4 py-2 text-xs font-medium"
    >
      <span class="text-[var(--color-primary)]">拖拽排版模式：拖动任意卡片即可微调位置</span>
      <button
        type="button"
        class="flex items-center gap-1 rounded-full px-3 py-1 text-white"
        :style="{ backgroundColor: 'var(--color-brand)' }"
        @click="isDragLayoutMode = false"
      >
        <Check class="h-3.5 w-3.5" />
        <span>完成</span>
      </button>
    </div>

    <!-- Bento Grid Container -->
    <div
      class="mx-auto flex w-full max-w-[1080px] flex-col items-center gap-6 lg:grid lg:grid-cols-[260px_360px_290px] lg:items-start lg:justify-center lg:gap-7"
    >
      <!-- LEFT COLUMN: Navigation + Latest Article -->
      <div class="flex w-full max-w-[360px] flex-col gap-6 lg:mt-8 lg:max-w-none">
        <DraggableBentoSlot card-id="nav">
          <div class="squircle-card p-4">
            <RouterLink
              to="/prof"
              class="mb-4 flex items-center gap-2.5 rounded-2xl p-1 transition hover:bg-white/40"
              title="查看个人履历页面"
            >
              <img
                :src="siteConfig.avatarUrl"
                alt="site avatar"
                class="h-8 w-8 rounded-full object-cover ring-2 ring-white/80"
              />
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <span class="truncate font-bold tracking-tight whitespace-nowrap text-[var(--color-primary)]">
                    {{ siteConfig.siteTitle }}
                  </span>
                </div>
                <span
                  v-if="siteConfig.badgeText"
                  class="mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap"
                  style="
                    background: color-mix(in srgb, var(--color-brand) 14%, transparent);
                    color: var(--color-brand);
                  "
                >
                  {{ siteConfig.badgeText }}
                </span>
              </div>
            </RouterLink>

            <div class="mb-2 px-2 text-[11px] font-semibold tracking-wider text-[var(--color-secondary)]">
              GENERAL
            </div>

            <nav class="space-y-1">
              <RouterLink
                v-for="item in navLinks"
                :key="item.to"
                :to="item.to"
                class="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition"
                :class="
                  item.active
                    ? 'bg-white/85 text-[var(--color-primary)] shadow-sm'
                    : 'text-[var(--color-secondary)] hover:bg-white/50 hover:text-[var(--color-primary)]'
                "
              >
                <component
                  :is="item.icon"
                  class="h-4 w-4"
                  :style="item.active ? { color: 'var(--color-brand)' } : undefined"
                />
                <span>{{ item.label }}</span>
              </RouterLink>
            </nav>
          </div>
        </DraggableBentoSlot>

        <DraggableBentoSlot v-if="latestPost" card-id="latestPost">
          <RouterLink
            :to="`/blog/${latestPost.slug}`"
            class="squircle-card squircle-card-hover block p-4"
          >
            <div class="mb-2.5 flex items-center justify-between text-xs text-[var(--color-secondary)]">
              <span>最新文章</span>
              <span>{{ latestPost.date.replace(/-/g, '/') }}</span>
            </div>
            <div class="flex items-center gap-3">
              <img
                :src="latestPost.cover" loading="lazy" decoding="async"
                :alt="latestPost.title"
                class="h-12 w-12 shrink-0 rounded-2xl object-cover ring-2 ring-white/80"
              />
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-semibold text-[var(--color-primary)]">
                  {{ latestPost.title }}
                </div>
                <div class="mt-0.5 truncate text-xs text-[var(--color-secondary)]">
                  {{ latestPost.summary }}
                </div>
              </div>
            </div>
          </RouterLink>
        </DraggableBentoSlot>
      </div>

      <!-- CENTER COLUMN: Wall Art + Hero + Social + Random Share -->
      <div class="flex w-full max-w-[360px] flex-col items-center gap-5 lg:max-w-none">
        <DraggableBentoSlot card-id="wallArt" class="w-full">
          <RouterLink
            to="/pictures"
            title="点击进入拍立得图片墙（支持逐张入场与拖拽）"
            class="squircle-card squircle-card-hover group relative block overflow-hidden p-2"
          >
            <img
              :src="siteConfig.wallArtUrl" loading="lazy" decoding="async"
              alt="wall art"
              class="h-40 w-full rounded-[20px] object-cover transition duration-300 group-hover:scale-[1.03]"
            />
            <span
              class="absolute right-4 bottom-4 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-medium text-[var(--color-brand)] opacity-0 shadow-sm transition group-hover:opacity-100"
            >
              打开图片墙 ↗
            </span>
          </RouterLink>
        </DraggableBentoSlot>

        <DraggableBentoSlot card-id="hero" class="w-full">
          <div class="squircle-card squircle-card-hover flex flex-col items-center px-6 py-7 text-center">
            <RouterLink
              to="/live2d"
              title="点击唤醒 Chino Live2D 看板娘"
              class="group relative mb-4 block"
            >
              <div
                class="h-24 w-24 overflow-hidden rounded-full p-1 ring-4 ring-white/85 transition duration-300 group-hover:scale-105"
                style="background: linear-gradient(135deg, var(--color-blob-1), var(--color-blob-2))"
              >
                <img
                  :src="siteConfig.avatarUrl"
                  alt="Hero Avatar"
                  class="h-full w-full rounded-full object-cover"
                />
              </div>

              <!-- Optional Hat Accessory -->
              <span
                v-if="siteConfig.cardLayouts.hat.enabled && activeHat?.emoji"
                class="pointer-events-none absolute -top-2 -right-1 text-2xl drop-shadow transition-transform group-hover:rotate-12"
                :style="siteConfig.hatFlipped ? { transform: 'scaleX(-1)' } : undefined"
              >
                {{ activeHat.emoji }}
              </span>

              <span
                class="absolute -bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-medium text-[var(--color-brand)] opacity-0 shadow-sm transition group-hover:opacity-100"
              >
                <Sparkles class="h-2.5 w-2.5" />
                <span>Live2D</span>
              </span>
            </RouterLink>

            <div class="font-display text-2xl leading-snug text-[var(--color-primary)]">
              <div>{{ greeting }}</div>
              <div>
                I'm
                <span style="color: var(--color-brand)">{{ siteConfig.userName }}</span>
                , Nice to
              </div>
              <div>meet you!</div>
            </div>
          </div>
        </DraggableBentoSlot>

        <DraggableBentoSlot card-id="social">
          <div class="flex flex-wrap items-center justify-center gap-3">
            <button
              v-for="item in siteConfig.socialLinks"
              :key="item.id"
              type="button"
              :title="item.name"
              class="squircle-card flex h-11 w-11 items-center justify-center rounded-2xl! transition hover:-translate-y-0.5 hover:shadow-md"
              @click="handleSocialClick(item)"
            >
              <Github v-if="item.type === 'github'" class="h-5 w-5 text-[#24292f]" />
              <span
                v-else-if="item.type === 'bilibili'"
                class="text-xs font-bold text-[#fb7299]"
              >
                bili
              </span>
              <span
                v-else-if="item.type === 'xiaohongshu'"
                class="text-[11px] font-bold text-[#ff2442]"
              >
                小红书
              </span>
              <Instagram
                v-else-if="item.type === 'instagram'"
                class="h-5 w-5 text-[#e1306c]"
              />
              <Mail
                v-else-if="item.type === 'email'"
                class="h-5 w-5"
                style="color: var(--color-brand)"
              />
              <Link2 v-else class="h-4 w-4 text-[var(--color-primary)]" />
            </button>
          </div>
        </DraggableBentoSlot>

        <DraggableBentoSlot card-id="share" class="w-full max-w-[290px]">
          <div class="squircle-card squircle-card-hover p-4">
            <div class="mb-2 flex items-center justify-between">
              <span class="text-xs text-[var(--color-secondary)]">随机推荐</span>
              <button
                type="button"
                title="换一个推荐"
                class="rounded-full p-1 text-[var(--color-secondary)] transition hover:bg-white/60 hover:text-[var(--color-brand)]"
                @click="nextShare"
              >
                <RefreshCw class="h-3.5 w-3.5" />
              </button>
            </div>
            <RouterLink to="/share" class="block">
              <div class="flex items-center gap-3">
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-lg shadow-sm"
                >
                  {{ currentShare.iconEmoji }}
                </div>
                <div class="min-w-0">
                  <div class="truncate text-sm font-semibold text-[var(--color-primary)]">
                    {{ currentShare.title }}
                  </div>
                  <div class="text-[11px] text-[var(--color-secondary)]">
                    Views: {{ currentShare.views.toLocaleString() }} · Marks: {{ currentShareMarks }}
                  </div>
                </div>
              </div>
              <p class="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--color-secondary)]">
                {{ currentShare.description }}
              </p>
            </RouterLink>
          </div>
        </DraggableBentoSlot>
      </div>

      <!-- RIGHT COLUMN: Write + Settings + Clock + Calendar + Music + Like -->
      <div class="flex w-full max-w-[360px] flex-col gap-5 lg:mt-6 lg:max-w-none">
        <DraggableBentoSlot card-id="writeBtn">
          <div class="flex items-center gap-3">
            <RouterLink
              v-if="!siteConfig.hideEditBtn"
              to="/write"
              class="flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
              :style="{ backgroundColor: 'var(--color-brand)' }"
            >
              <PenLine class="h-4 w-4" />
              <span>写文章</span>
            </RouterLink>

            <button
              type="button"
              title="自定义网站主题与布局"
              class="squircle-card flex h-9 w-9 items-center justify-center rounded-xl! text-[var(--color-secondary)] transition hover:text-[var(--color-brand)]"
              @click="settingsModalOpen = true"
            >
              <Grid3x3 class="h-4 w-4" />
            </button>

            <RouterLink
              to="/image-toolbox"
              title="WebP 图片压缩工具"
              class="squircle-card ml-auto rounded-xl! px-3 py-1.5 text-xs text-[var(--color-secondary)] transition hover:text-[var(--color-brand)]"
            >
              WebP 工具
            </RouterLink>
          </div>
        </DraggableBentoSlot>

        <DraggableBentoSlot card-id="clock">
          <DigitalClockCard />
        </DraggableBentoSlot>

        <DraggableBentoSlot card-id="calendar">
          <CalendarCard />
        </DraggableBentoSlot>

        <div class="flex items-center gap-3">
          <DraggableBentoSlot card-id="music" class="min-w-0 flex-1">
            <MusicPlayerCard />
          </DraggableBentoSlot>

          <DraggableBentoSlot card-id="like">
            <LikeButton like-key="home" :base-count="5201" />
          </DraggableBentoSlot>
        </div>
      </div>
    </div>

    <!-- Optional Footer / ICP -->
    <DraggableBentoSlot v-if="siteConfig.cardLayouts.icp.enabled" card-id="icp" class="mt-8">
      <div class="squircle-card rounded-full! px-4 py-1.5 text-xs text-[var(--color-secondary)]">
        {{ siteConfig.icpText }}
      </div>
    </DraggableBentoSlot>
  </main>
</template>
