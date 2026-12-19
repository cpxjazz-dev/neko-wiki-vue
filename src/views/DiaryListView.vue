<script setup lang="ts">
import { Footprints, MapPin } from 'lucide-vue-next'
import { computed } from 'vue'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { DIARY_ENTRIES } from '@/data/diary'

const groups = computed(() => {
  const map: Record<string, typeof DIARY_ENTRIES> = {}
  for (const e of DIARY_ENTRIES) {
    const key = `${e.date.slice(0, 4)}年${Number(e.date.slice(5, 7))}月`
    ;(map[key] ??= []).push(e)
  }
  return Object.entries(map).map(([title, items]) => ({ title, items }))
})

function cover(e: (typeof DIARY_ENTRIES)[number]) {
  return e.stops.find((s) => s.img)?.img ?? null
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
          共 {{ DIARY_ENTRIES.length }} 次散步 · 风景优先，慢慢走
        </p>
      </div>
    </header>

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
              <span class="shrink-0">· {{ e.stops.length }} 站</span>
            </p>
          </div>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
