<script setup lang="ts">
import { Music, Pause, Play, SkipForward } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref } from 'vue'
import { showToast } from '@/stores/siteStore'

interface Track {
  title: string
  artist: string
  src: string
}

const tracks: Track[] = [
  {
    title: 'Carefree',
    artist: 'Kevin MacLeod (CC BY 4.0)',
    src: '/audio/carefree.mp3',
  },
  {
    title: 'Lobby Time',
    artist: 'Kevin MacLeod (CC BY 4.0)',
    src: '/audio/lobby-time.mp3',
  },
]

const audioRef = ref<HTMLAudioElement | null>(null)
const trackIdx = ref(0)
const isPlaying = ref(false)
const currentTime = ref(0)
const duration = ref(1)

const currentTrack = computed(() => tracks[trackIdx.value])
const progressPct = computed(() =>
  duration.value > 0 ? Math.min(100, (currentTime.value / duration.value) * 100) : 0,
)

function formatSec(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

async function togglePlay() {
  const el = audioRef.value
  if (!el) return
  if (isPlaying.value) {
    el.pause()
    isPlaying.value = false
    return
  }
  try {
    await el.play()
    isPlaying.value = true
  } catch {
    showToast('浏览器拦截了播放，请再点击一次播放键')
    isPlaying.value = false
  }
}

async function nextTrack() {
  trackIdx.value = (trackIdx.value + 1) % tracks.length
  currentTime.value = 0
  const el = audioRef.value
  if (!el) return
  el.load()
  if (isPlaying.value) {
    try {
      await el.play()
    } catch {
      isPlaying.value = false
    }
  }
}

function onTimeUpdate() {
  if (!audioRef.value) return
  currentTime.value = audioRef.value.currentTime
}

function onLoadedMetadata() {
  if (!audioRef.value) return
  duration.value = audioRef.value.duration || 1
}

function onEnded() {
  void nextTrack()
}

function seekBar(e: MouseEvent) {
  const el = audioRef.value
  if (!el || !duration.value) return
  const target = e.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  el.currentTime = ratio * duration.value
  currentTime.value = el.currentTime
}

onBeforeUnmount(() => {
  audioRef.value?.pause()
})
</script>

<template>
  <div class="squircle-card squircle-card-hover flex items-center gap-3 px-4 py-3">
    <audio
      ref="audioRef"
      :src="currentTrack.src"
      preload="metadata"
      @timeupdate="onTimeUpdate"
      @loadedmetadata="onLoadedMetadata"
      @ended="onEnded"
    />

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
