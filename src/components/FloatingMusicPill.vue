<script setup lang="ts">
import { Pause, Play, SkipForward } from 'lucide-vue-next'
import { currentTrack, isPlaying, nextTrack, togglePlay } from '@/stores/musicStore'
</script>

<template>
  <div
    class="squircle-card fixed right-3 bottom-20 sm:right-4 sm:bottom-4 z-40 flex items-center gap-2 rounded-full! py-1.5 pr-2 pl-3"
    title="背景音乐（跨页面连续播放）"
  >
    <span
      class="h-2 w-2 shrink-0 rounded-full"
      :class="isPlaying ? 'animate-pulse' : ''"
      :style="{ backgroundColor: 'var(--color-brand)' }"
    />
    <span class="max-w-28 truncate text-xs font-medium text-[var(--color-primary)]">
      {{ currentTrack.title }}
    </span>
    <button
      type="button"
      :title="isPlaying ? '暂停' : '播放'"
      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-[var(--color-brand)] shadow-sm transition hover:scale-105"
      @click="togglePlay"
    >
      <Pause v-if="isPlaying" class="h-4 w-4" />
      <Play v-else class="ml-0.5 h-4 w-4" />
    </button>
    <button
      type="button"
      title="下一首"
      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--color-secondary)] transition hover:bg-white/60 hover:text-[var(--color-brand)]"
      @click="nextTrack"
    >
      <SkipForward class="h-4 w-4" />
    </button>
  </div>
</template>
