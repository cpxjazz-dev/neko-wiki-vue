<script setup lang="ts">
import { RotateCcw, Sparkles } from 'lucide-vue-next'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import FloatingPillNav from '@/components/FloatingPillNav.vue'

const containerRef = ref<HTMLDivElement | null>(null)
const loading = ref(true)
const errorMsg = ref('')
const speechBubble = ref('欢迎回来～点我脑袋或移动鼠标试试看！')
const modelScale = ref(0.26)

let pixiApp: {
  destroy: (removeView?: boolean) => void
  stage: { addChild: (child: unknown) => void }
  renderer: { resize: (w: number, h: number) => void }
} | null = null
let live2dModel: {
  anchor: { set: (x: number, y: number) => void }
  scale: { set: (x: number, y: number) => void }
  x: number
  y: number
  focus?: (x: number, y: number) => void
  motion?: (group: string) => void
  expression?: () => void
  destroy: () => void
} | null = null

const speeches = [
  '今天 Rust 固件编译一次通过了吗？✨',
  'ESP32 记得检查 3.3V 供电电容哦～',
  'Go 的 goroutine 和 channel 真优雅呢 ☕',
  '要不要先休息一下，喝口热草莓牛奶？🍓',
  '我是智乃 (Chino)，一直在这里陪你写代码！',
]

const SCRIPT_URLS = [
  'https://cdnjs.cloudflare.com/ajax/libs/pixi.js/6.2.0/browser/pixi.min.js',
  'https://cdn.jsdelivr.net/gh/dylanNew/live2d/webgl/Live2D/lib/live2d.min.js',
  'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js',
  'https://cdn.jsdelivr.net/npm/pixi-live2d-display/dist/index.min.js',
]

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`) as HTMLScriptElement | null
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve()
        return
      }
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error(`加载失败: ${src}`)), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.async = false
    script.onload = () => {
      script.dataset.loaded = 'true'
      resolve()
    }
    script.onerror = () => reject(new Error(`加载失败: ${src}`))
    document.head.appendChild(script)
  })
}

async function initLive2d() {
  loading.value = true
  errorMsg.value = ''
  try {
    for (const url of SCRIPT_URLS) {
      await loadScriptOnce(url)
    }

    const win = window as unknown as {
      PIXI?: {
        Application: new (opts: Record<string, unknown>) => typeof pixiApp
        live2d?: {
          Live2DModel: {
            from: (
              url: string,
              opts?: Record<string, unknown>,
            ) => Promise<NonNullable<typeof live2dModel>>
          }
        }
      }
    }

    if (!win.PIXI || !win.PIXI.live2d) {
      throw new Error('PIXI.live2d 运行时未能初始化')
    }

    const box = containerRef.value
    if (!box) return

    const size = Math.min(box.clientWidth || 520, 560)
    const app = new win.PIXI.Application({
      width: size,
      height: size,
      backgroundAlpha: 0,
      antialias: true,
      autoStart: true,
    })
    pixiApp = app

    const view = (app as unknown as { view: HTMLCanvasElement }).view
    view.className = 'h-full w-full block cursor-pointer'
    box.innerHTML = ''
    box.appendChild(view)

    const model = await win.PIXI.live2d.Live2DModel.from('/live2d-chino/model.json', {
      autoInteract: true,
    })
    live2dModel = model
    model.anchor.set(0.5, 0.5)
    model.x = size / 2
    model.y = size / 2 + 12
    model.scale.set(modelScale.value, modelScale.value)
    app!.stage.addChild(model)
    loading.value = false
  } catch (err) {
    loading.value = false
    errorMsg.value = err instanceof Error ? err.message : 'Live2D 模型加载失败'
  }
}

function handleModelTap() {
  const next = speeches[Math.floor(Math.random() * speeches.length)]
  speechBubble.value = next
  try {
    live2dModel?.expression?.()
    live2dModel?.motion?.('tap_body')
  } catch {
    // ignore if model lacks named motion group
  }
}

function updateScale(val: number) {
  modelScale.value = val
  if (live2dModel) {
    live2dModel.scale.set(val, val)
  }
}

function onPointerMove(e: MouseEvent) {
  if (!live2dModel || !containerRef.value) return
  live2dModel.focus?.(e.clientX, e.clientY)
}

onMounted(() => {
  window.addEventListener('mousemove', onPointerMove)
  void initLive2d()
})

onBeforeUnmount(() => {
  window.removeEventListener('mousemove', onPointerMove)
  try {
    live2dModel?.destroy()
    pixiApp?.destroy(true)
  } catch {
    // ignore cleanup errors
  }
  live2dModel = null
  pixiApp = null
})
</script>

<template>
  <FloatingPillNav />

  <main class="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-20 pb-10">
    <!-- Speech Bubble -->
    <div
      class="squircle-card mb-4 max-w-md rounded-full! px-5 py-2 text-center text-sm text-[var(--color-primary)]"
    >
      <Sparkles class="mr-1.5 inline h-4 w-4 text-[var(--color-brand)]" />
      <span>{{ speechBubble }}</span>
    </div>

    <!-- Circular Live2D Viewport (matching reference /live2d) -->
    <div
      class="squircle-card relative flex aspect-square w-full max-w-[460px] items-center justify-center overflow-hidden rounded-full! p-2"
      @click="handleModelTap"
    >
      <div
        v-if="loading"
        class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-[var(--color-secondary)]"
      >
        <div
          class="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-brand)] border-t-transparent"
        />
        <span>加载 Live2D 模型中…</span>
      </div>

      <div
        v-else-if="errorMsg"
        class="flex flex-col items-center gap-3 px-6 text-center text-sm text-[var(--color-secondary)]"
      >
        <p>{{ errorMsg }}</p>
        <button
          type="button"
          class="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-white"
          :style="{ backgroundColor: 'var(--color-brand)' }"
          @click.stop="initLive2d"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          <span>重新加载</span>
        </button>
      </div>

      <div ref="containerRef" class="h-full w-full" />
    </div>

    <!-- Controls -->
    <div class="squircle-card mt-5 flex items-center gap-4 rounded-full! px-5 py-2 text-xs">
      <span class="text-[var(--color-secondary)]">缩放</span>
      <input
        :value="modelScale"
        type="range"
        min="0.16"
        max="0.42"
        step="0.01"
        class="w-28 accent-[var(--color-brand)]"
        @input="updateScale(Number(($event.target as HTMLInputElement).value))"
      />
      <button
        type="button"
        class="rounded-full bg-white/70 px-3 py-1 text-[var(--color-primary)] transition hover:bg-white"
        @click="handleModelTap"
      >
        摸摸头
      </button>
      <RouterLink
        to="/"
        class="rounded-full px-3 py-1 font-medium text-white"
        :style="{ backgroundColor: 'var(--color-brand)' }"
      >
        返回主页
      </RouterLink>
    </div>
  </main>
</template>
