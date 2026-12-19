<script setup lang="ts">
import { computed, ref } from 'vue'
import { isDragLayoutMode, siteConfig } from '@/stores/siteStore'
import type { BentoCardId } from '@/types/site'

const props = defineProps<{
  cardId: BentoCardId
}>()

const layout = computed(() => siteConfig.cardLayouts[props.cardId])
const dragging = ref(false)
let startX = 0
let startY = 0
let origX = 0
let origY = 0

function onPointerDown(e: PointerEvent) {
  if (!isDragLayoutMode.value) return
  e.preventDefault()
  dragging.value = true
  startX = e.clientX
  startY = e.clientY
  origX = layout.value.offsetX
  origY = layout.value.offsetY
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  layout.value.offsetX = Math.round(origX + (e.clientX - startX))
  layout.value.offsetY = Math.round(origY + (e.clientY - startY))
}

function onPointerUp(e: PointerEvent) {
  if (!dragging.value) return
  dragging.value = false
  try {
    ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
  } catch {
    // ignore
  }
}
</script>

<template>
  <div
    v-if="layout.enabled"
    class="relative transition-shadow"
    :class="[
      isDragLayoutMode
        ? 'cursor-grab rounded-[26px] ring-2 ring-dashed ring-[var(--color-brand)]/70 active:cursor-grabbing'
        : '',
      dragging ? 'z-30 shadow-xl' : '',
    ]"
    :style="{
      transform: `translate(${layout.offsetX}px, ${layout.offsetY}px)`,
    }"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
  >
    <span
      v-if="isDragLayoutMode"
      class="pointer-events-none absolute -top-2.5 left-3 z-20 rounded-full bg-[var(--color-brand)] px-2 py-0.5 text-[10px] font-medium text-white shadow"
    >
      {{ layout.label }}
    </span>
    <div :class="isDragLayoutMode ? 'pointer-events-none select-none' : ''">
      <slot />
    </div>
  </div>
</template>
