<script setup lang="ts">
import { ExternalLink, Search, Star } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { BLOGGERS_DATA, CURATED_LINKS } from '@/data/siteContent'

type TabType = 'bloggers' | 'links'
const activeTab = ref<TabType>('bloggers')
const keyword = ref('')

const filteredBloggers = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return BLOGGERS_DATA
  return BLOGGERS_DATA.filter(
    (b) =>
      b.name.toLowerCase().includes(q) ||
      b.bio.toLowerCase().includes(q) ||
      (b.tag || '').toLowerCase().includes(q),
  )
})

const filteredLinks = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return CURATED_LINKS
  return CURATED_LINKS.filter(
    (l) =>
      l.name.toLowerCase().includes(q) ||
      l.description.toLowerCase().includes(q) ||
      l.tag.toLowerCase().includes(q),
  )
})
</script>

<template>
  <FloatingPillNav />

  <main class="relative z-10 mx-auto max-w-5xl px-4 pt-24 pb-20">
    <!-- Search + Tabs -->
    <div class="mb-8 flex flex-col items-center gap-4">
      <div class="squircle-card flex w-full max-w-md items-center gap-2 rounded-2xl! px-4 py-2.5">
        <Search class="h-4 w-4 text-[var(--color-secondary)]" />
        <input
          v-model="keyword"
          type="text"
          :placeholder="activeTab === 'bloggers' ? '搜索博主...' : '搜索链接...'"
          class="w-full bg-transparent text-sm text-[var(--color-primary)] outline-none placeholder:text-[var(--color-secondary)]"
        />
      </div>

      <div class="squircle-card inline-flex items-center gap-1 rounded-full! p-1">
        <button
          type="button"
          class="rounded-full px-5 py-1.5 text-xs font-medium transition"
          :class="
            activeTab === 'bloggers'
              ? 'text-white shadow-sm'
              : 'text-[var(--color-secondary)] hover:text-[var(--color-primary)]'
          "
          :style="
            activeTab === 'bloggers'
              ? { backgroundColor: 'var(--color-brand)' }
              : undefined
          "
          @click="activeTab = 'bloggers'"
        >
          博客
        </button>
        <button
          type="button"
          class="rounded-full px-5 py-1.5 text-xs font-medium transition"
          :class="
            activeTab === 'links'
              ? 'text-white shadow-sm'
              : 'text-[var(--color-secondary)] hover:text-[var(--color-primary)]'
          "
          :style="
            activeTab === 'links'
              ? { backgroundColor: 'var(--color-brand)' }
              : undefined
          "
          @click="activeTab = 'links'"
        >
          链接
        </button>
      </div>
    </div>

    <!-- Bloggers Grid -->
    <div v-if="activeTab === 'bloggers'" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <a
        v-for="b in filteredBloggers"
        :key="b.id"
        :href="b.url"
        target="_blank"
        rel="noopener noreferrer"
        class="squircle-card squircle-card-hover block p-5"
      >
        <div class="flex items-center gap-3.5">
          <img loading="lazy" decoding="async"
            :src="b.avatar"
            :alt="b.name"
            class="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white/80"
          />
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <span class="truncate text-sm font-bold text-[var(--color-primary)]">{{ b.name }}</span>
              <span
                v-if="b.tag"
                class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium"
                style="
                  background: color-mix(in srgb, var(--color-brand) 12%, transparent);
                  color: var(--color-brand);
                "
              >
                {{ b.tag }}
              </span>
            </div>
            <div class="truncate text-[11px] text-[var(--color-secondary)]">{{ b.url }}</div>
          </div>
        </div>

        <div class="mt-3 flex items-center gap-0.5">
          <Star
            v-for="n in 5"
            :key="n"
            class="h-3.5 w-3.5"
            :class="n <= b.rating ? 'fill-amber-400 text-amber-400' : 'text-black/15'"
          />
        </div>

        <p class="mt-2.5 text-xs leading-relaxed text-[var(--color-secondary)]">
          {{ b.bio }}
        </p>
      </a>
    </div>

    <!-- Curated Links Grid -->
    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <a
        v-for="item in filteredLinks"
        :key="item.id"
        :href="item.url"
        target="_blank"
        rel="noopener noreferrer"
        class="squircle-card squircle-card-hover flex flex-col justify-between p-5"
      >
        <div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-bold text-[var(--color-primary)]">{{ item.name }}</span>
            <ExternalLink class="h-3.5 w-3.5 text-[var(--color-secondary)]" />
          </div>
          <p class="mt-2 text-xs leading-relaxed text-[var(--color-secondary)]">
            {{ item.description }}
          </p>
        </div>
        <div class="mt-3">
          <span
            class="inline-block rounded-full bg-black/[0.045] px-2.5 py-0.5 text-[10px] font-medium text-[var(--color-secondary)]"
          >
            {{ item.tag }}
          </span>
        </div>
      </a>
    </div>
  </main>
</template>
