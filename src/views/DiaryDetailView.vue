<script setup lang="ts">
import { ArrowLeft, Footprints } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { DIARY_INDEX, loadDiaryEntry, type DiaryEntry } from '@/data/diary'

const route = useRoute()
const entry = ref<DiaryEntry | null>(null)
const loaded = ref(false)
watch(
  () => route.params.slug,
  async (slug) => {
    loaded.value = false
    entry.value = await loadDiaryEntry(String(slug))
    loaded.value = true
  },
  { immediate: true },
)
const idx = computed(() => DIARY_INDEX.findIndex((e) => e.slug === route.params.slug))
const newer = computed(() => (idx.value > 0 ? DIARY_INDEX[idx.value - 1] : null))
const older = computed(() =>
  idx.value >= 0 && idx.value < DIARY_INDEX.length - 1 ? DIARY_INDEX[idx.value + 1] : null,
)
</script>

<template>
  <div class="relative z-10 mx-auto max-w-3xl px-4 pt-20 pb-24 sm:px-6">
    <FloatingPillNav />
    <RouterLink
      to="/diary"
      class="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-secondary)] transition hover:text-[var(--color-brand)]"
    >
      <ArrowLeft class="h-4 w-4" /> 散步日记
    </RouterLink>

    <article v-if="entry" class="squircle-card px-5 py-6 sm:px-8">
      <header class="mb-5">
        <p class="mb-2 flex items-center gap-2 text-xs font-medium text-[var(--color-secondary)]">
          <Footprints class="h-3.5 w-3.5" /> {{ entry.date }}
          <span v-for="c in entry.chips" :key="c" class="rounded-full bg-white/60 px-2 py-0.5">{{ c }}</span>
        </p>
        <h1 class="text-2xl font-bold text-[var(--color-primary)]">{{ entry.place }}</h1>
        <p v-if="entry.en" class="mt-1 text-sm text-[var(--color-secondary)]">{{ entry.en }}</p>
      </header>

      <p
        v-if="entry.note"
        class="mb-6 rounded-2xl bg-white/50 px-4 py-3 text-[13px] leading-relaxed text-[var(--color-secondary)]"
      >
        {{ entry.note }}
      </p>

      <ol class="relative space-y-8 border-l-2 border-dashed border-black/10 pl-6">
        <li v-for="(s, i) in entry.stops" :key="i" class="relative">
          <span
            class="absolute top-0 -left-[37px] flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-sm shadow-sm"
          >
            {{ s.icon || '📍' }}
          </span>
          <h2 class="mb-2 text-base font-bold text-[var(--color-primary)]">
            <span class="mr-2 text-xs font-medium text-[var(--color-brand)]">
              {{ i === entry.stops.length - 1 ? '终点' : `第 ${i + 1} 站` }}
            </span>{{ s.name }}
          </h2>
          <figure v-if="s.img" class="mb-3">
            <img
              :src="s.img"
              :alt="s.name"
              loading="lazy"
              decoding="async"
              class="w-full rounded-2xl object-cover shadow-sm"
            />
            <figcaption v-if="s.cap" class="mt-1.5 text-[11px] text-[var(--color-secondary)]">
              {{ s.cap }}
            </figcaption>
          </figure>
          <p class="text-sm leading-relaxed text-[var(--color-primary)]/90">{{ s.text }}</p>
        </li>
      </ol>

      <p
        v-if="entry.closing"
        class="mt-8 rounded-2xl bg-white/50 px-4 py-3 text-[13px] leading-relaxed text-[var(--color-secondary)]"
      >
        {{ entry.closing }}
      </p>
    </article>
    <p v-else-if="loaded" class="squircle-card px-5 py-10 text-center text-sm text-[var(--color-secondary)]">
      这篇散步没找到，<RouterLink to="/diary" class="text-[var(--color-brand)]">回日记列表</RouterLink>看看。
    </p>

    <nav class="mt-6 flex items-center justify-between gap-3 text-sm">
      <RouterLink
        v-if="older"
        :to="`/diary/${older.slug}`"
        class="squircle-card squircle-card-hover max-w-[48%] truncate px-4 py-2.5 font-medium text-[var(--color-primary)]"
      >
        ← {{ older.place }}
      </RouterLink>
      <span v-else />
      <RouterLink
        v-if="newer"
        :to="`/diary/${newer.slug}`"
        class="squircle-card squircle-card-hover max-w-[48%] truncate px-4 py-2.5 font-medium text-[var(--color-primary)]"
      >
        {{ newer.place }} →
      </RouterLink>
    </nav>
  </div>
</template>
