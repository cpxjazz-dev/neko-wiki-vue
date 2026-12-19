<script setup lang="ts">
import { Plus, RotateCcw, Sparkles, Trash2, X } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { DEFAULT_PICTURES, type PictureEntry } from '@/data/pictures'
import { showToast, siteConfig } from '@/stores/siteStore'

const STORAGE_PICTURES_KEY = 'cpxjazz_custom_pictures_v1'
const OFFSET_PREFIX = 'cpxjazz-picture-offset-'

const NOTE_COLORS = ['#ffe8ec', '#fff0df', '#e8f5f2', '#f3eaff', '#fff7d6']

function loadCustomPictures(): PictureEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_PICTURES_KEY)
    return raw ? (JSON.parse(raw) as PictureEntry[]) : []
  } catch {
    return []
  }
}

const customPictures = ref<PictureEntry[]>(loadCustomPictures())
const pictures = computed(() => [...DEFAULT_PICTURES, ...customPictures.value])

const viewportW = ref(window.innerWidth)
const viewportH = ref(window.innerHeight)
const centerX = computed(() => viewportW.value / 2)
const centerY = computed(() => viewportH.value / 2)
const isMobile = computed(() => viewportW.value < 640)

// Staggered reveal state
const ready = ref(false)
const revealedIds = ref<Set<string>>(new Set())
let revealTimers: number[] = []

// Z-index stacking order
const zMap = ref<Record<string, number>>({})
let topZ = 20

// Drag offsets persisted to localStorage
const offsets = ref<Record<string, { x: number; y: number }>>({})
const draggingId = ref<string | null>(null)
let dragStartX = 0
let dragStartY = 0
let dragOrigOffsetX = 0
let dragOrigOffsetY = 0
let pointerDownTime = 0

// Natural aspect sizes
const naturalSizes = ref<Record<string, { w: number; h: number }>>({})

// Lightbox active photo
const activeId = ref<string | null>(null)
const noteOffset = ref({ x: 0, y: 0 })
let noteDragging = false
let noteStartX = 0
let noteStartY = 0
let noteOrigX = 0
let noteOrigY = 0

// Edit / Upload state
const isEditMode = ref(false)
const uploadOpen = ref(false)
const uploadUrl = ref('')
const uploadDesc = ref('')
const uploadFileData = ref('')

// Golden-angle phyllotaxis scatter (matches lvyovo-wiki.tech/pictures exactly)
function computeScatter(key: string, w: number, h: number) {
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = ((hash << 5) - hash + key.charCodeAt(i)) | 0
  }
  const n = Math.abs(hash) % 10000
  const maxR = Math.max(80, Math.min(w, h) / 2 - 110)
  const r = Math.pow((n % 1000) / 1000, 0.8) * maxR
  const angle = Math.PI * (3 - Math.sqrt(5)) * n
  const s = Math.abs(hash) % 1000
  return {
    x: r * Math.cos(angle) + ((s % 24) - 12),
    y: r * Math.sin(angle) + (((7 * s) % 24) - 12),
    rotation: ((13 * s) % 60) - 30,
  }
}

const activePicture = computed(() =>
  activeId.value ? pictures.value.find((p) => p.id === activeId.value) ?? null : null,
)
const activeIndex = computed(() =>
  activeId.value ? pictures.value.findIndex((p) => p.id === activeId.value) : 0,
)

function loadOffsets() {
  const next: Record<string, { x: number; y: number }> = {}
  for (const p of pictures.value) {
    try {
      const saved = localStorage.getItem(OFFSET_PREFIX + p.url)
      if (saved) {
        const parsed = JSON.parse(saved)
        next[p.id] = { x: parsed.x || 0, y: parsed.y || 0 }
      }
    } catch {
      // ignore
    }
  }
  offsets.value = next
}

function replayEntrance() {
  revealTimers.forEach((t) => window.clearTimeout(t))
  revealTimers = []
  revealedIds.value = new Set()
  activeId.value = null
  ready.value = true

  pictures.value.forEach((pic, index) => {
    const t = window.setTimeout(() => {
      const next = new Set(revealedIds.value)
      next.add(pic.id)
      revealedIds.value = next
    }, 180 * index + 120)
    revealTimers.push(t)
  })
}

function resetPositions() {
  for (const p of pictures.value) {
    try {
      localStorage.removeItem(OFFSET_PREFIX + p.url)
    } catch {
      // ignore
    }
  }
  offsets.value = {}
  showToast('已重置所有照片位置')
}

function getCardSize(pic: PictureEntry) {
  const nat = naturalSizes.value[pic.id]
  const baseW = isMobile.value ? Math.min(160, Math.round(viewportW.value * 0.44)) : 210
  if (!nat) return { w: baseW, h: baseW }
  const ratio = Math.min(Math.max(nat.w / nat.h, 0.6667), 1.5)
  return { w: baseW, h: Math.round(baseW / ratio) }
}

function getZoomSize(pic: PictureEntry) {
  const nat = naturalSizes.value[pic.id]
  if (!nat) return { w: 320, h: 320 }
  const maxW = viewportW.value - (isMobile.value ? 40 : 96)
  const maxH = viewportH.value - (isMobile.value ? 96 : 80)
  const scale = Math.min(maxW / nat.w, maxH / nat.h, 1)
  return { w: Math.round(nat.w * scale), h: Math.round(nat.h * scale) }
}

function onImgLoad(id: string, e: Event) {
  const img = e.currentTarget as HTMLImageElement
  naturalSizes.value[id] = { w: img.naturalWidth, h: img.naturalHeight }
}

function getCardStyle(pic: PictureEntry) {
  const isActive = activeId.value === pic.id
  const revealed = revealedIds.value.has(pic.id)
  const scatter = computeScatter(pic.url, viewportW.value, viewportH.value)
  const offset = offsets.value[pic.id] ?? { x: 0, y: 0 }
  const baseSize = getCardSize(pic)
  const zoomSize = getZoomSize(pic)
  const z = zMap.value[pic.id] ?? 10

  if (isActive) {
    return {
      width: `${zoomSize.w}px`,
      height: `${zoomSize.h}px`,
      left: `${centerX.value}px`,
      top: `${centerY.value}px`,
      zIndex: 9999,
      borderWidth: isMobile.value ? '12px' : '22px',
      opacity: 1,
      transform: 'translate(-50%, -50%) translate(0px, 0px) rotate(0deg) scale(1)',
    }
  }

  return {
    width: `${baseSize.w}px`,
    height: `${baseSize.h}px`,
    left: `${centerX.value + scatter.x}px`,
    top: `${centerY.value + scatter.y}px`,
    zIndex: z,
    borderWidth: '8px',
    opacity: revealed ? 1 : 0,
    transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${scatter.rotation}deg) scale(${revealed ? 1 : 0.6})`,
  }
}

function onCardPointerDown(pic: PictureEntry, e: PointerEvent) {
  if (activeId.value === pic.id) return
  e.preventDefault()
  topZ += 1
  zMap.value[pic.id] = topZ
  pointerDownTime = e.timeStamp
  draggingId.value = pic.id
  dragStartX = e.clientX
  dragStartY = e.clientY
  const cur = offsets.value[pic.id] ?? { x: 0, y: 0 }
  dragOrigOffsetX = cur.x
  dragOrigOffsetY = cur.y
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onCardPointerMove(pic: PictureEntry, e: PointerEvent) {
  if (draggingId.value !== pic.id) return
  offsets.value[pic.id] = {
    x: Math.round(dragOrigOffsetX + (e.clientX - dragStartX)),
    y: Math.round(dragOrigOffsetY + (e.clientY - dragStartY)),
  }
}

function onCardPointerUp(pic: PictureEntry, e: PointerEvent) {
  if (draggingId.value !== pic.id) return
  draggingId.value = null
  try {
    ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
  } catch {
    // ignore
  }
  const elapsed = e.timeStamp - pointerDownTime
  const moved =
    Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 10

  if (elapsed <= 350 && !moved) {
    noteOffset.value = { x: 0, y: 0 }
    activeId.value = pic.id
    return
  }

  try {
    localStorage.setItem(OFFSET_PREFIX + pic.url, JSON.stringify(offsets.value[pic.id]))
  } catch {
    // ignore
  }
}

function onCardPointerCancel(pic: PictureEntry) {
  if (draggingId.value === pic.id) draggingId.value = null
}

function onNotePointerDown(e: PointerEvent) {
  e.stopPropagation()
  noteDragging = true
  noteStartX = e.clientX
  noteStartY = e.clientY
  noteOrigX = noteOffset.value.x
  noteOrigY = noteOffset.value.y
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onNotePointerMove(e: PointerEvent) {
  if (!noteDragging) return
  noteOffset.value = {
    x: noteOrigX + (e.clientX - noteStartX),
    y: noteOrigY + (e.clientY - noteStartY),
  }
}

function onNotePointerUp(e: PointerEvent) {
  noteDragging = false
  try {
    ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
  } catch {
    // ignore
  }
}

function formatDate(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function onPickUploadFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    uploadFileData.value = String(reader.result || '')
  }
  reader.readAsDataURL(file)
}

function submitUpload() {
  const url = uploadFileData.value || uploadUrl.value.trim()
  if (!url) {
    showToast('请上传图片或填入图片 URL')
    return
  }
  const entry: PictureEntry = {
    id: `custom-${Date.now()}`,
    url,
    description: uploadDesc.value.trim() || undefined,
    uploadedAt: new Date().toISOString(),
  }
  customPictures.value = [...customPictures.value, entry]
  localStorage.setItem(STORAGE_PICTURES_KEY, JSON.stringify(customPictures.value))
  const next = new Set(revealedIds.value)
  next.add(entry.id)
  revealedIds.value = next
  uploadUrl.value = ''
  uploadDesc.value = ''
  uploadFileData.value = ''
  uploadOpen.value = false
  showToast('已添加到图片墙')
}

function deleteCustom(id: string) {
  customPictures.value = customPictures.value.filter((p) => p.id !== id)
  localStorage.setItem(STORAGE_PICTURES_KEY, JSON.stringify(customPictures.value))
  showToast('已移除图片')
}

function onResize() {
  viewportW.value = window.innerWidth
  viewportH.value = window.innerHeight
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (uploadOpen.value) uploadOpen.value = false
    else if (activeId.value) activeId.value = null
  }
}

onMounted(() => {
  loadOffsets()
  window.addEventListener('resize', onResize)
  window.addEventListener('keydown', onKeydown)
  window.setTimeout(() => {
    replayEntrance()
  }, 180)
})

onBeforeUnmount(() => {
  revealTimers.forEach((t) => window.clearTimeout(t))
  window.removeEventListener('resize', onResize)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <FloatingPillNav />

  <!-- Top-right action toolbar (matching reference /pictures) -->
  <div class="fixed top-3 right-3 z-40 flex items-center gap-1.5 sm:top-4 sm:right-4 sm:gap-2">
    <button
      type="button"
      title="重新播放图片逐张入场动画"
      class="squircle-card flex items-center gap-1.5 rounded-full! px-3.5 py-2 text-xs font-medium text-[var(--color-primary)] transition hover:text-[var(--color-brand)]"
      @click="replayEntrance"
    >
      <Sparkles class="h-3.5 w-3.5" />
      <span class="hidden sm:inline">重播入场</span>
    </button>

    <button
      type="button"
      title="重置所有照片拖动位置"
      class="squircle-card flex items-center gap-1.5 rounded-full! px-3.5 py-2 text-xs font-medium text-[var(--color-secondary)] transition hover:text-[var(--color-primary)]"
      @click="resetPositions"
    >
      <RotateCcw class="h-3.5 w-3.5" />
      <span class="hidden sm:inline">重置</span>
    </button>

    <template v-if="isEditMode">
      <button
        type="button"
        class="flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-medium text-white shadow-sm"
        :style="{ backgroundColor: 'var(--color-brand)' }"
        @click="uploadOpen = true"
      >
        <Plus class="h-3.5 w-3.5" />
        <span>上传</span>
      </button>
      <button
        type="button"
        class="squircle-card rounded-full! px-3.5 py-2 text-xs text-[var(--color-primary)]"
        @click="isEditMode = false"
      >
        完成
      </button>
    </template>
    <button
      v-else-if="!siteConfig.hideEditBtn"
      type="button"
      class="squircle-card rounded-full! px-4 py-2 text-xs font-medium text-[var(--color-primary)] transition hover:text-[var(--color-brand)]"
      @click="isEditMode = true"
    >
      编辑
    </button>
  </div>

  <!-- Scattered Polaroid Canvas -->
  <main class="relative z-10 h-screen w-screen overflow-hidden select-none">
    <!-- Subtle hint pill at bottom -->
    <div
      class="squircle-card pointer-events-none fixed bottom-20 left-1/2 sm:bottom-5 z-30 w-max max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-full! px-4 py-1.5 text-center text-xs whitespace-nowrap text-[var(--color-secondary)]"
    >
      拖拽摆放 · 点击放大看便签
    </div>

    <!-- Lightbox backdrop -->
    <Transition name="fade-slide">
      <div
        v-if="activeId"
        class="fixed inset-0 z-[9990] bg-[var(--color-card)] backdrop-blur-xl"
        @click="activeId = null"
      />
    </Transition>

    <!-- Polaroid Cards -->
    <template v-if="ready">
      <div
        v-for="pic in pictures"
        :key="pic.id"
        class="polaroid-card group absolute origin-center touch-none border-white bg-white shadow-xl select-none [-webkit-touch-callout:none]"
        :class="[
          activeId === pic.id
            ? 'cursor-zoom-out'
            : draggingId === pic.id
              ? 'cursor-grabbing'
              : 'cursor-grab hover:brightness-[1.02]',
        ]"
        :style="getCardStyle(pic)"
        @pointerdown="onCardPointerDown(pic, $event)"
        @pointermove="onCardPointerMove(pic, $event)"
        @pointerup="onCardPointerUp(pic, $event)"
        @pointercancel="onCardPointerCancel(pic)"
        @click="activeId === pic.id ? (activeId = null) : undefined"
      >
        <img loading="lazy" decoding="async"
          :src="pic.url"
          :alt="pic.description || 'picture'"
          draggable="false"
          class="pointer-events-none h-full w-full object-cover select-none"
          @load="onImgLoad(pic.id, $event)"
        />

        <!-- Delete custom photo in edit mode -->
        <button
          v-if="isEditMode && pic.id.startsWith('custom-') && activeId !== pic.id"
          type="button"
          class="absolute -top-3 -right-3 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-white shadow transition hover:scale-110"
          @pointerdown.stop
          @click.stop="deleteCustom(pic.id)"
        >
          <Trash2 class="h-3 w-3" />
        </button>
      </div>
    </template>

    <!-- Draggable Pastel Sticky Note Caption when Zoomed -->
    <Transition name="note-pop">
      <div
        v-if="activePicture && activePicture.description"
        class="fixed z-[10000] min-h-[140px] w-[215px] cursor-move touch-none rounded-md p-5 shadow-lg select-none"
        :style="{
          backgroundColor: NOTE_COLORS[activeIndex % NOTE_COLORS.length],
          right: isMobile ? '16px' : `${Math.max(24, centerX / 3)}px`,
          top: isMobile ? '24px' : `${centerY - 40}px`,
          transform: `translate(${noteOffset.x}px, ${noteOffset.y}px)`,
        }"
        @pointerdown="onNotePointerDown"
        @pointermove="onNotePointerMove"
        @pointerup="onNotePointerUp"
        @pointercancel="onNotePointerUp"
      >
        <div class="mb-2 font-mono-code text-[11px] text-[#7f6a70]">
          {{ formatDate(activePicture.uploadedAt) }}
        </div>
        <p class="whitespace-pre-line text-sm leading-relaxed text-[#4a373b]">
          {{ activePicture.description }}
        </p>
      </div>
    </Transition>

    <!-- Upload Modal -->
    <Teleport to="body">
      <Transition name="fade-slide">
        <div
          v-if="uploadOpen"
          class="fixed inset-0 z-[10010] flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm"
          @click.self="uploadOpen = false"
        >
          <div class="article-surface w-full max-w-md p-6 shadow-2xl">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-lg font-bold text-[var(--color-primary)]">添加图片</h2>
              <button
                type="button"
                aria-label="关闭"
                class="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-[var(--color-secondary)]"
                @click="uploadOpen = false"
              >
                <X class="h-4 w-4" />
              </button>
            </div>

            <div class="space-y-3 text-sm">
              <label class="block">
                <span class="mb-1 block text-xs text-[var(--color-secondary)]">选择本地图片</span>
                <input
                  type="file"
                  accept="image/*"
                  class="w-full rounded-xl border border-black/10 bg-white/75 p-2 text-xs"
                  @change="onPickUploadFile"
                />
              </label>

              <label class="block">
                <span class="mb-1 block text-xs text-[var(--color-secondary)]">或输入图片链接 URL</span>
                <input
                  v-model="uploadUrl"
                  type="text"
                  placeholder="https://..."
                  class="w-full rounded-xl border border-black/10 bg-white/75 px-3 py-2 text-xs outline-none focus:border-[var(--color-brand)]"
                />
              </label>

              <label class="block">
                <span class="mb-1 block text-xs text-[var(--color-secondary)]">便签描述（可选）</span>
                <textarea
                  v-model="uploadDesc"
                  rows="3"
                  placeholder="写一句拍下这张照片时的心情..."
                  class="w-full rounded-xl border border-black/10 bg-white/75 px-3 py-2 text-xs outline-none focus:border-[var(--color-brand)]"
                />
              </label>

              <div class="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  class="rounded-full bg-black/5 px-4 py-1.5 text-xs text-[var(--color-secondary)]"
                  @click="uploadOpen = false"
                >
                  取消
                </button>
                <button
                  type="button"
                  class="rounded-full px-5 py-1.5 text-xs font-medium text-white"
                  :style="{ backgroundColor: 'var(--color-brand)' }"
                  @click="submitUpload"
                >
                  确认添加
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </main>
</template>

<style scoped>
.polaroid-card {
  border-style: solid;
  border-radius: 6px;
  transition:
    opacity 0.36s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    left 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    top 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    width 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    border-width 0.32s ease;
}

.polaroid-card.cursor-grabbing {
  transition: none;
}

.note-pop-enter-active,
.note-pop-leave-active {
  transition: opacity 0.28s ease, transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.note-pop-enter-from,
.note-pop-leave-to {
  opacity: 0;
  transform: scale(0.4);
}
</style>
