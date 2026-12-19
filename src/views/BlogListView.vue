<script setup lang="ts">
import { PenLine, Search } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { allPosts, readSlugs, siteConfig } from '@/stores/siteStore'
import type { BlogPost } from '@/types/site'

type FilterMode = 'day' | 'week' | 'month' | 'year' | 'category'
const activeFilter = ref<FilterMode>('year')
const keyword = ref('')

const filterTabs: Array<{ id: FilterMode; label: string }> = [
  { id: 'day', label: '日' },
  { id: 'week', label: '周' },
  { id: 'month', label: '月' },
  { id: 'year', label: '年' },
  { id: 'category', label: '分类' },
]

const filteredPosts = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  const now = new Date()

  return allPosts.value.filter((post) => {
    if (q) {
      const hit =
        post.title.toLowerCase().includes(q) ||
        post.summary.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      if (!hit) return false
    }

    const postTime = new Date(post.date).getTime()
    const diffDays = Math.abs(now.getTime() - postTime) / (1000 * 60 * 60 * 24)

    if (activeFilter.value === 'day') return diffDays <= 7
    if (activeFilter.value === 'week') return diffDays <= 30
    if (activeFilter.value === 'month') return diffDays <= 180
    return true
  })
})

const groupedSections = computed(() => {
  const groups: Record<string, BlogPost[]> = {}
  for (const post of filteredPosts.value) {
    const key =
      activeFilter.value === 'category'
        ? post.category || '未分类'
        : `${post.date.slice(0, 4)}年`
    if (!groups[key]) groups[key] = []
    groups[key].push(post)
  }

  return Object.entries(groups).map(([title, items]) => ({
    title,
    items,
  }))
})

function formatShortDate(dateStr: string) {
  return dateStr.slice(5)
}
</script>

<template>
  <FloatingPillNav />

  <RouterLink
    v-if="!siteConfig.hideEditBtn"
    to="/write"
    class="squircle-card fixed top-4 right-4 z-40 flex items-center gap-1.5 rounded-full! px-4 py-2 text-xs font-medium text-[var(--color-primary)] transition hover:text-[var(--color-brand)]"
  >
    <PenLine class="h-3.5 w-3.5" />
    <span>写文章</span>
  </RouterLink>

  <main class="relative z-10 mx-auto max-w-3xl px-4 pt-24 pb-20">
    <!-- Filter Pill + Search -->
    <div class="mb-8 flex flex-col items-center gap-4">
      <div class="squircle-card inline-flex items-center gap-1 rounded-2xl! p-1">
        <button
          v-for="tab in filterTabs"
          :key="tab.id"
          type="button"
          class="rounded-xl px-3.5 py-1.5 text-xs font-medium transition"
          :class="
            activeFilter === tab.id
              ? 'text-white shadow-sm'
              : 'text-[var(--color-secondary)] hover:text-[var(--color-primary)]'
          "
          :style="
            activeFilter === tab.id
              ? { backgroundColor: 'var(--color-brand)' }
              : undefined
          "
          @click="activeFilter = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="squircle-card flex w-full max-w-sm items-center gap-2 rounded-full! px-4 py-2">
        <Search class="h-4 w-4 text-[var(--color-secondary)]" />
        <input
          v-model="keyword"
          type="text"
          placeholder="搜索 Rust / Go / ESP32 文章或标签..."
          class="w-full bg-transparent text-xs text-[var(--color-primary)] outline-none placeholder:text-[var(--color-secondary)]"
        />
      </div>
    </div>

    <!-- Empty state -->
    <div
      v-if="groupedSections.length === 0"
      class="squircle-card p-10 text-center text-sm text-[var(--color-secondary)]"
    >
      该时间段或关键词下暂无文章，试试切换「年」或「分类」查看全部内容～
    </div>

    <!-- Timeline Groups -->
    <div class="space-y-6">
      <section
        v-for="group in groupedSections"
        :key="group.title"
        class="squircle-card p-6 sm:p-8"
      >
        <div class="mb-5 flex items-center gap-3">
          <h2 class="text-lg font-bold text-[var(--color-primary)]">{{ group.title }}</h2>
          <span class="h-1.5 w-1.5 rounded-full bg-[var(--color-secondary)]/40" />
          <span class="text-xs text-[var(--color-secondary)]">
            {{ group.items.length }} 篇文章
          </span>
        </div>

        <div class="relative space-y-4 pl-2">
          <!-- Vertical dashed timeline line -->
          <div
            class="pointer-events-none absolute top-2 bottom-2 left-[57px] border-l border-dashed border-[var(--color-secondary)]/30"
          />

          <RouterLink
            v-for="post in group.items"
            :key="post.slug"
            :to="`/blog/${post.slug}`"
            class="group relative flex items-baseline justify-between gap-4 rounded-xl px-2 py-1.5 transition hover:bg-white/55"
          >
            <div class="flex min-w-0 items-baseline gap-4">
              <span class="w-11 shrink-0 font-mono-code text-xs text-[var(--color-secondary)]">
                {{ formatShortDate(post.date) }}
              </span>
              <span
                class="h-1.5 w-1.5 shrink-0 rounded-full transition group-hover:scale-125"
                style="background-color: var(--color-brand)"
              />
              <span
                class="truncate text-sm font-medium text-[var(--color-primary)] transition group-hover:text-[var(--color-brand)]"
              >
                {{ post.title }}
              </span>
              <span
                v-if="readSlugs.includes(post.slug)"
                class="shrink-0 text-[11px] text-[var(--color-secondary)]"
              >
                [已阅读]
              </span>
            </div>

            <div class="hidden shrink-0 items-center gap-1.5 sm:flex">
              <span
                v-for="tag in post.tags.slice(0, 2)"
                :key="tag"
                class="text-xs text-[var(--color-secondary)]"
              >
                #{{ tag }}
              </span>
            </div>
          </RouterLink>
        </div>
      </section>
    </div>
  </main>
</template>
