<script setup lang="ts">
import { Footprints, MapPin, Search, X } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { DIARY_INDEX } from '@/data/diary'

const query = ref('')
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return DIARY_INDEX
  return DIARY_INDEX.filter((e) =>
    [e.place, e.en, e.date, e.slug, ...e.chips].join(' ').toLowerCase().includes(q),
  )
})

const groups = computed(() => {
  const map: Record<string, typeof DIARY_INDEX> = {}
  for (const e of filtered.value) {
    const key = `${e.date.slice(0, 4)}年${Number(e.date.slice(5, 7))}月`
    ;(map[key] ??= []).push(e)
  }
  return Object.entries(map).map(([title, items]) => ({ title, items }))
})

function cover(e: (typeof DIARY_INDEX)[number]) {
  return e.cover
}
</script>

<template>
  <div class="relative z-10 mx-auto max-w-5xl px-4 pt-20 pb-24 sm:px-6">
    <FloatingPillNav />
    <header class="mb-8 flex items-end gap-3">
      <span
        class="flex h-11 w-11 items-center justify-center rounded-full text-white shadow-sm"
        :style="{ backgroundColor: 'var(--color-brand)' }"
      >
        <Footprints class="h-5 w-5" />
      </span>
      <div>
        <h1 class="text-2xl font-bold text-[var(--color-primary)]">散步日记</h1>
        <p class="text-sm text-[var(--color-secondary)]">
          共 {{ DIARY_INDEX.length }} 次散步 · 风景优先，慢慢走<span v-if="query.trim()"> · 找到 {{ filtered.length }} 篇</span>
        </p>
      </div>
    </header>

    <label class="squircle-card mb-8 flex items-center gap-2 px-4 py-3">
      <Search class="h-4 w-4 shrink-0 text-[var(--color-secondary)]" />
      <input
        v-model="query"
        type="search"
        placeholder="搜地名、国家或日期，比如 小樽 / Japan / 2026-12"
        class="w-full bg-transparent text-sm text-[var(--color-primary)] outline-none placeholder:text-[var(--color-secondary)]"
      />
      <button
        v-if="query"
        type="button"
        aria-label="清空搜索"
        class="shrink-0 text-[var(--color-secondary)]"
        @click="query = ''"
      >
        <X class="h-4 w-4" />
      </button>
    </label>

    <p v-if="query.trim() && !filtered.length" class="py-10 text-center text-sm text-[var(--color-secondary)]">
      没找到「{{ query.trim() }}」，换个地名试试。
    </p>

    <section v-for="g in groups" :key="g.title" class="mb-10">
      <h2 class="mb-4 flex items-center gap-3 text-base font-bold text-[var(--color-primary)]">
        {{ g.title }}
        <span class="text-xs font-medium text-[var(--color-secondary)]">{{ g.items.length }} 次</span>
        <span class="h-px flex-1 bg-black/5" />
      </h2>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <RouterLink
          v-for="e in g.items"
          :key="e.slug"
          :to="`/diary/${e.slug}`"
          class="squircle-card squircle-card-hover group block overflow-hidden"
        >
          <div class="relative aspect-[3/2] overflow-hidden bg-black/5">
            <img
              v-if="cover(e)"
              :src="cover(e)!"
              :alt="e.place"
              loading="lazy"
              decoding="async"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <span
              class="absolute top-3 left-3 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-primary)] shadow-sm"
            >
              {{ e.date }}
            </span>
          </div>
          <div class="px-4 py-3">
            <h3 class="truncate text-sm font-bold text-[var(--color-primary)]">{{ e.place }}</h3>
            <p class="mt-1 flex items-center gap-1 truncate text-xs text-[var(--color-secondary)]">
              <MapPin class="h-3 w-3 shrink-0" />
              {{ e.en || e.chips.join(' · ') }}
              <span class="shrink-0">· {{ e.stopCount }} 站</span>
            </p>
          </div>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
