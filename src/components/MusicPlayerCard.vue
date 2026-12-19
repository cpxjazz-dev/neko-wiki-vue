<script setup lang="ts">
import { Music, Pause, Play, SkipForward } from 'lucide-vue-next'
import {
  currentTime,
  currentTrack,
  formatSec,
  isPlaying,
  nextTrack,
  progressPct,
  seekRatio,
  togglePlay,
} from '@/stores/musicStore'

function seekBar(e: MouseEvent) {
  const target = e.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  seekRatio((e.clientX - rect.left) / rect.width)
}
</script>

<template>
  <div class="squircle-card squircle-card-hover flex items-center gap-3 px-4 py-3">

    <button
      type="button"
      :title="`切换曲目 · 当前: ${currentTrack.title} — ${currentTrack.artist}`"
      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/60 text-[var(--color-brand)] transition hover:scale-105"
      @click="nextTrack"
    >
      <Music class="h-4 w-4" :class="{ 'animate-pulse': isPlaying }" />
    </button>

    <div class="min-w-0 flex-1">
      <div class="flex items-center justify-between gap-2">
        <span
          class="truncate text-xs font-medium text-[var(--color-primary)]"
          :title="`${currentTrack.title} — ${currentTrack.artist}`"
        >
          {{ currentTrack.title }}
        </span>
        <div class="flex shrink-0 items-center gap-1.5">
          <span class="font-mono-code text-[10px] text-[var(--color-secondary)]">
            {{ formatSec(currentTime) }}
          </span>
          <button
            type="button"
            title="下一首"
            class="text-[var(--color-secondary)] transition hover:text-[var(--color-brand)]"
            @click="nextTrack"
          >
            <SkipForward class="h-3 w-3" />
          </button>
        </div>
      </div>
      <div
        class="mt-2 h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-black/5"
        @click="seekBar"
      >
        <div
          class="h-full rounded-full transition-all duration-150"
          :style="{
            width: `${progressPct}%`,
            background: 'linear-gradient(90deg, var(--color-brand), var(--color-brand-secondary))',
          }"
        />
      </div>
    </div>

    <button
      type="button"
      :title="isPlaying ? '暂停' : '播放'"
      class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-[var(--color-brand)] shadow-sm transition hover:scale-105"
      @click="togglePlay"
    >
      <Pause v-if="isPlaying" class="h-4 w-4" />
      <Play v-else class="ml-0.5 h-4 w-4" />
    </button>
  </div>
</template>
