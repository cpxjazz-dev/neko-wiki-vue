<script setup lang="ts">
import { Download, ImageUp, Trash2 } from 'lucide-vue-next'
import { ref } from 'vue'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { showToast } from '@/stores/siteStore'

interface ConvertedItem {
  id: string
  name: string
  originalSize: number
  webpSize: number
  dataUrl: string
}

const quality = ref(82)
const maxWidthEnabled = ref(true)
const maxWidth = ref(1600)
const items = ref<ConvertedItem[]>([])

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function processFiles(fileList: FileList | null) {
  if (!fileList) return
  for (const file of Array.from(fileList)) {
    if (!file.type.startsWith('image/')) continue
    const img = new Image()
    const url = URL.createObjectURL(file)
    await new Promise<void>((resolve) => {
      img.onload = () => resolve()
      img.src = url
    })

    let w = img.width
    let h = img.height
    if (maxWidthEnabled.value && w > maxWidth.value) {
      h = Math.round((h * maxWidth.value) / w)
      w = maxWidth.value
    }

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx?.drawImage(img, 0, 0, w, h)
    URL.revokeObjectURL(url)

    const webpUrl = canvas.toDataURL('image/webp', quality.value / 100)
    const approxBytes = Math.round((webpUrl.length - 'data:image/webp;base64,'.length) * 0.75)

    items.value.unshift({
      id: `${Date.now()}-${Math.random()}`,
      name: file.name.replace(/\.[^.]+$/, '.webp'),
      originalSize: file.size,
      webpSize: approxBytes,
      dataUrl: webpUrl,
    })
  }
  showToast('图片转换完成')
}

function downloadOne(item: ConvertedItem) {
  const a = document.createElement('a')
  a.href = item.dataUrl
  a.download = item.name
  a.click()
}
</script>

<template>
  <FloatingPillNav />

  <main class="relative z-10 mx-auto max-w-4xl px-4 pt-24 pb-20">
    <div class="squircle-card p-6 sm:p-8">
      <h1 class="text-xl font-bold text-[var(--color-primary)]">PNG / JPG 转 WEBP 压缩工具</h1>
      <p class="mt-1 text-xs text-[var(--color-secondary)]">
        纯浏览器本地 Canvas 转换，图片不会上传到任何服务器，适合发布到 Cloudflare Pages 前瘦身。
      </p>

      <div class="mt-5 flex flex-wrap items-center gap-6 rounded-2xl bg-black/[0.03] p-4 text-xs">
        <label class="flex items-center gap-2">
          <span>压缩质量: {{ quality }}%</span>
          <input v-model="quality" type="range" min="30" max="98" class="accent-[var(--color-brand)]" />
        </label>

        <label class="flex items-center gap-2">
          <input v-model="maxWidthEnabled" type="checkbox" class="accent-[var(--color-brand)]" />
          <span>限制最大宽度 (px)</span>
          <input
            v-model.number="maxWidth"
            type="number"
            class="w-20 rounded-lg border border-black/10 bg-white/80 px-2 py-1"
          />
        </label>
      </div>

      <label
        class="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--color-brand)]/40 bg-white/50 p-10 text-center transition hover:bg-white/80"
      >
        <ImageUp class="h-8 w-8 text-[var(--color-brand)]" />
        <span class="mt-2 text-sm font-medium text-[var(--color-primary)]">
          点击选择或拖拽 PNG / JPG 图片
        </span>
        <span class="mt-1 text-xs text-[var(--color-secondary)]">支持批量转换与下载</span>
        <input
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          class="hidden"
          @change="processFiles(($event.target as HTMLInputElement).files)"
        />
      </label>

      <div v-if="items.length" class="mt-6 space-y-3">
        <div
          v-for="item in items"
          :key="item.id"
          class="flex items-center justify-between gap-4 rounded-2xl bg-white/70 p-3"
        >
          <div class="flex min-w-0 items-center gap-3">
            <img :src="item.dataUrl" :alt="item.name" class="h-12 w-12 rounded-xl object-cover" />
            <div class="min-w-0">
              <div class="truncate text-sm font-medium text-[var(--color-primary)]">{{ item.name }}</div>
              <div class="text-xs text-[var(--color-secondary)]">
                {{ formatBytes(item.originalSize) }} → {{ formatBytes(item.webpSize) }}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              class="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-white"
              :style="{ backgroundColor: 'var(--color-brand)' }"
              @click="downloadOne(item)"
            >
              <Download class="h-3.5 w-3.5" />
              <span>下载</span>
            </button>
            <button
              type="button"
              class="rounded-full p-1.5 text-[var(--color-secondary)] hover:text-red-500"
              @click="items = items.filter((i) => i.id !== item.id)"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>
