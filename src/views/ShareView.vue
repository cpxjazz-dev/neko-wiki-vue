<script setup lang="ts">
import { Bookmark, ExternalLink, Search, Star } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { SHARE_CATEGORIES, SHARE_RESOURCES } from '@/data/siteContent'
import { shareMarksMap, toggleShareMark } from '@/stores/siteStore'

const keyword = ref('')
const activeCategory = ref('全部')

const filteredResources = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return SHARE_RESOURCES.filter((item) => {
    const catOk =
      activeCategory.value === '全部' || item.categories.includes(activeCategory.value)
    if (!catOk) return false
    if (!q) return true
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.categories.some((c) => c.toLowerCase().includes(q))
    )
  })
})
</script>

<template>
  <FloatingPillNav />

  <main class="relative z-10 mx-auto max-w-6xl px-4 pt-24 pb-20">
    <!-- Search + Category Pills -->
    <div class="mb-8 flex flex-col items-center gap-4">
      <div class="squircle-card flex w-full max-w-md items-center gap-2 rounded-2xl! px-4 py-2.5">
        <Search class="h-4 w-4 text-[var(--color-secondary)]" />
        <input
          v-model="keyword"
          type="text"
          placeholder="搜索资源..."
          class="w-full bg-transparent text-sm text-[var(--color-primary)] outline-none placeholder:text-[var(--color-secondary)]"
        />
      </div>

      <div class="flex max-w-3xl flex-wrap justify-center gap-2">
        <button
          v-for="cat in SHARE_CATEGORIES"
          :key="cat"
          type="button"
          class="rounded-full px-3.5 py-1.5 text-xs font-medium transition"
          :class="
            activeCategory === cat
              ? 'text-white shadow-sm'
              : 'squircle-card text-[var(--color-secondary)] hover:text-[var(--color-primary)]'
          "
          :style="
            activeCategory === cat
              ? { backgroundColor: 'var(--color-brand)' }
              : undefined
          "
          @click="activeCategory = cat"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <!-- 3-Column Card Grid -->
    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="res in filteredResources"
        :key="res.id"
        class="squircle-card squircle-card-hover flex flex-col justify-between p-5"
      >
        <div>
          <div class="flex items-start gap-3.5">
            <div
              class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-xl shadow-sm"
            >
              {{ res.iconEmoji }}
            </div>
            <div class="min-w-0 flex-1">
              <a
                :href="res.url"
                target="_blank"
                rel="noopener noreferrer"
                class="group flex items-center gap-1 font-bold text-[var(--color-primary)] hover:text-[var(--color-brand)]"
              >
                <span class="truncate text-sm">{{ res.title }}</span>
                <ExternalLink class="h-3 w-3 shrink-0 opacity-50 group-hover:opacity-100" />
              </a>
              <div class="truncate text-[11px] text-[var(--color-secondary)]">{{ res.url }}</div>
            </div>
          </div>

          <!-- Star Rating -->
          <div class="mt-3 flex items-center gap-0.5">
            <Star
              v-for="n in 5"
              :key="n"
              class="h-3.5 w-3.5"
              :class="n <= res.rating ? 'fill-amber-400 text-amber-400' : 'text-black/15'"
            />
          </div>

          <!-- Categories -->
          <div class="mt-2.5 flex flex-wrap gap-1.5">
            <span
              v-for="c in res.categories"
              :key="c"
              class="rounded-full bg-black/[0.045] px-2.5 py-0.5 text-[11px] text-[var(--color-secondary)]"
            >
              {{ c }}
            </span>
          </div>

          <p class="mt-3 text-xs leading-relaxed text-[var(--color-secondary)]">
            {{ res.description }}
          </p>
        </div>

        <div class="mt-4 flex items-center justify-between pt-2 text-xs text-[var(--color-secondary)]">
          <span>
            Views: {{ res.views.toLocaleString() }} · Marks:
            {{ (shareMarksMap[res.id] ?? res.marks).toLocaleString() }}
          </span>
          <button
            type="button"
            title="收藏 / Mark"
            class="flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-medium text-[var(--color-primary)] transition hover:text-[var(--color-brand)]"
            @click="toggleShareMark(res.id)"
          >
            <Bookmark class="h-3 w-3" />
            <span>Mark</span>
          </button>
        </div>
      </article>
    </div>
  </main>
</template>
