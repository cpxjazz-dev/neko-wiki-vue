<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { siteConfig } from '@/stores/siteStore'

const now = ref(new Date())
let timer: number | undefined

onMounted(() => {
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})

const pad = (n: number) => String(n).padStart(2, '0')

const timeDisplay = computed(() => {
  const h = pad(now.value.getHours())
  const m = pad(now.value.getMinutes())
  if (!siteConfig.showSeconds) return `${h}:${m}`
  const s = pad(now.value.getSeconds())
  return `${h}:${m}:${s}`
})

// 7-segment LCD bitmaps: [a, b, c, d, e, f, g]
const SEG_MAP: Record<string, boolean[]> = {
  '0': [true, true, true, true, true, true, false],
  '1': [false, true, true, false, false, false, false],
  '2': [true, true, false, true, true, false, true],
  '3': [true, true, true, true, false, false, true],
  '4': [false, true, true, false, false, true, true],
  '5': [true, false, true, true, false, true, true],
  '6': [true, false, true, true, true, true, true],
  '7': [true, true, true, false, false, false, false],
  '8': [true, true, true, true, true, true, true],
  '9': [true, true, true, true, false, true, true],
}

const tokens = computed(() => timeDisplay.value.split(''))
const blinkColon = computed(() => now.value.getSeconds() % 2 === 0)
</script>

<template>
  <div class="squircle-card squircle-card-hover p-3">
    <div
      class="flex items-center justify-center gap-1.5 rounded-[18px] border border-white/60 bg-black/[0.045] px-4 py-3.5 shadow-inner"
    >
      <template v-for="(ch, idx) in tokens" :key="idx">
        <div
          v-if="ch === ':'"
          class="flex flex-col items-center justify-center gap-2 px-0.5 transition-opacity duration-200"
          :class="blinkColon ? 'opacity-90' : 'opacity-30'"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
          <span class="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
        </div>

        <svg
          v-else
          :viewBox="'0 0 28 48'"
          :class="siteConfig.showSeconds ? 'h-9 w-5' : 'h-11 w-6'"
          class="shrink-0"
        >
          <!-- a -->
          <polygon
            points="5,2 23,2 20,6 8,6"
            :fill="SEG_MAP[ch]?.[0] ? 'var(--color-primary)' : 'rgba(120,100,105,0.065)'"
          />
          <!-- b -->
          <polygon
            points="24,3 26,6 26,22 23,24 21,21 21,7"
            :fill="SEG_MAP[ch]?.[1] ? 'var(--color-primary)' : 'rgba(120,100,105,0.065)'"
          />
          <!-- c -->
          <polygon
            points="24,25 26,27 26,42 23,45 21,41 21,28"
            :fill="SEG_MAP[ch]?.[2] ? 'var(--color-primary)' : 'rgba(120,100,105,0.065)'"
          />
          <!-- d -->
          <polygon
            points="5,46 23,46 20,42 8,42"
            :fill="SEG_MAP[ch]?.[3] ? 'var(--color-primary)' : 'rgba(120,100,105,0.065)'"
          />
          <!-- e -->
          <polygon
            points="4,25 7,28 7,41 4,45 2,42 2,27"
            :fill="SEG_MAP[ch]?.[4] ? 'var(--color-primary)' : 'rgba(120,100,105,0.065)'"
          />
          <!-- f -->
          <polygon
            points="4,3 7,7 7,21 4,24 2,22 2,6"
            :fill="SEG_MAP[ch]?.[5] ? 'var(--color-primary)' : 'rgba(120,100,105,0.065)'"
          />
          <!-- g -->
          <polygon
            points="5,24 8,21 20,21 23,24 20,27 8,27"
            :fill="SEG_MAP[ch]?.[6] ? 'var(--color-primary)' : 'rgba(120,100,105,0.065)'"
          />
        </svg>
      </template>
    </div>
  </div>
</template>
