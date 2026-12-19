import { computed, ref } from 'vue'
import { showToast } from '@/stores/siteStore'

export interface Track {
  title: string
  artist: string
  src: string
}

export const tracks: Track[] = [
  { title: 'Carefree', artist: 'Kevin MacLeod (CC BY 4.0)', src: '/media/audio/carefree.mp3' },
  { title: 'Lobby Time', artist: 'Kevin MacLeod (CC BY 4.0)', src: '/media/audio/lobby-time.mp3' },
]

// 全局单例播放器：audio 元素挂在 App 根部、永不卸载，
// 路由切换只换页面不换播放器，音乐因此能跨页面连续播放。
export const trackIdx = ref(0)
export const isPlaying = ref(false)
export const hasStarted = ref(false)
export const currentTime = ref(0)
export const duration = ref(1)
export const currentTrack = computed(() => tracks[trackIdx.value])
export const progressPct = computed(() =>
  duration.value > 0 ? Math.min(100, (currentTime.value / duration.value) * 100) : 0,
)

let audioEl: HTMLAudioElement | null = null

export function bindAudio(el: HTMLAudioElement | null) {
  audioEl = el
}

export function formatSec(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export async function togglePlay() {
  const el = audioEl
  if (!el) return
  if (isPlaying.value) {
    el.pause()
    isPlaying.value = false
    return
  }
  try {
    await el.play()
    isPlaying.value = true
    hasStarted.value = true
  } catch {
    showToast('浏览器拦截了播放，请再点击一次播放键')
    isPlaying.value = false
  }
}

export async function nextTrack() {
  trackIdx.value = (trackIdx.value + 1) % tracks.length
  currentTime.value = 0
  const el = audioEl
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

export function seekRatio(ratio: number) {
  const el = audioEl
  if (!el || !duration.value) return
  el.currentTime = Math.max(0, Math.min(1, ratio)) * duration.value
  currentTime.value = el.currentTime
}

export function onTimeUpdate() {
  if (audioEl) currentTime.value = audioEl.currentTime
}

export function onLoadedMetadata() {
  if (audioEl) duration.value = audioEl.duration || 1
}

export function onEnded() {
  void nextTrack()
}
