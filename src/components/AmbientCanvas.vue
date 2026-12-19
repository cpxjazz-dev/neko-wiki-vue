<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { siteConfig } from '@/stores/siteStore'

defineProps<{
  extraBlur?: boolean
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId = 0

interface BlobNode {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  colorKey: 'blob1' | 'blob2' | 'blob3'
}

const blobs: BlobNode[] = [
  { x: 0.2, y: 0.25, vx: 0.00025, vy: 0.00018, r: 0.48, colorKey: 'blob1' },
  { x: 0.78, y: 0.3, vx: -0.0002, vy: 0.00022, r: 0.52, colorKey: 'blob2' },
  { x: 0.48, y: 0.82, vx: 0.00016, vy: -0.00021, r: 0.5, colorKey: 'blob3' },
  { x: 0.18, y: 0.8, vx: 0.00019, vy: -0.00015, r: 0.42, colorKey: 'blob2' },
]

function resizeCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
}

function hexToTransparentRgba(color: string): string {
  const c = color.trim()
  if (c.startsWith('#')) {
    const hex = c.slice(1)
    const full = hex.length === 3 ? hex.split('').map((ch) => ch + ch).join('') : hex
    const n = parseInt(full.slice(0, 6), 16)
    if (!Number.isNaN(n)) {
      const r = (n >> 16) & 255
      const g = (n >> 8) & 255
      const b = n & 255
      return `rgba(${r}, ${g}, ${b}, 0)`
    }
  }
  if (c.startsWith('hsl(')) {
    return c.replace('hsl(', 'hsla(').replace(')', ', 0)')
  }
  return 'rgba(255, 255, 255, 0)'
}

function drawFrame() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = siteConfig.colors.bg
  ctx.fillRect(0, 0, width, height)

  const maxDim = Math.max(width, height)
  for (const b of blobs) {
    b.x += b.vx
    b.y += b.vy
    if (b.x < 0.05 || b.x > 0.95) b.vx *= -1
    if (b.y < 0.05 || b.y > 0.95) b.vy *= -1

    const cx = b.x * width
    const cy = b.y * height
    const radius = b.r * maxDim
    const color = siteConfig.colors[b.colorKey]

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
    grad.addColorStop(0, color)
    grad.addColorStop(1, hexToTransparentRgba(color))
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  animId = requestAnimationFrame(drawFrame)
}

onMounted(() => {
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  drawFrame()
})

watch(
  () => siteConfig.colors,
  () => {
    // Next animation frame automatically picks up updated colors
  },
  { deep: true },
)

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeCanvas)
  if (animId) cancelAnimationFrame(animId)
})
</script>

<template>
  <div
    class="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-all duration-500"
    :style="extraBlur ? { filter: 'blur(50px)' } : undefined"
  >
    <canvas ref="canvasRef" class="block h-full w-full" />
  </div>
</template>
