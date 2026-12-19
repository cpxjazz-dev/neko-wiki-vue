<script setup lang="ts">
import { Download, Eye, ImageIcon, Send, Upload } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { addCustomPost, showToast } from '@/stores/siteStore'
import { renderMarkdownWithToc } from '@/utils/markdown'

const router = useRouter()

const title = ref('')
const slug = ref('')
const summary = ref('')
const category = ref('Rust & 嵌入式')
const tagsInput = ref('Rust, ESP32')
const cover = ref('/media/v2/images/covers/esp32-rust.jpg')
const showPreview = ref(true)

const content = ref(`## 开始记录

在这里输入 Markdown 内容，支持 **代码高亮**、表格与引用块：

\`\`\`rust
fn main() {
    println!("Hello from cpxjazz!");
}
\`\`\`
`)

const coverPresets = [
  { label: 'Rust · ESP32', url: '/media/v2/images/covers/esp32-rust.jpg' },
  { label: 'Go · Python', url: '/media/v2/images/covers/go-python.jpg' },
  { label: '桌面手账', url: '/media/v2/images/wall-art.jpg' },
]

const rendered = computed(() => renderMarkdownWithToc(content.value))

function ensureSlug(): string {
  if (slug.value.trim()) {
    return slug.value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-\u4e00-\u9fa5]+/g, '-')
  }
  return `post-${Date.now()}`
}

function publishLocal() {
  if (!title.value.trim()) {
    showToast('请先填写文章标题')
    return
  }
  const finalSlug = ensureSlug()
  const today = new Date().toISOString().slice(0, 10)
  const tags = tagsInput.value
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean)

  addCustomPost({
    slug: finalSlug,
    title: title.value.trim(),
    date: today,
    summary: summary.value.trim() || '本地新建的技术手记。',
    tags: tags.length ? tags : ['Notes'],
    category: category.value.trim() || '随笔总结',
    cover: cover.value,
    content: content.value,
    likes: 1,
    isCustom: true,
  })
  showToast('已发布到本机文章库')
  void router.push(`/blog/${finalSlug}`)
}

function exportMarkdown() {
  const filename = `${ensureSlug()}.md`
  const mdText = `---\ntitle: ${title.value || 'Untitled'}\nsummary: ${summary.value}\ncategory: ${category.value}\ntags: [${tagsInput.value}]\n---\n\n${content.value}`
  const blob = new Blob([mdText], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
  showToast(`已导出 ${filename}`)
}

function importMarkdownFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    const raw = String(reader.result || '')
    content.value = raw
    if (!title.value) {
      title.value = file.name.replace(/\.md$/i, '')
    }
    showToast(`已导入 ${file.name}`)
  }
  reader.readAsText(file)
}
</script>

<template>
  <FloatingPillNav />

  <main class="relative z-10 mx-auto max-w-6xl px-4 pt-24 pb-20">
    <!-- Top Toolbar -->
    <div class="squircle-card mb-5 flex flex-wrap items-center justify-between gap-3 px-5 py-3">
      <div class="flex flex-wrap items-center gap-2">
        <label
          class="flex cursor-pointer items-center gap-1.5 rounded-full bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[var(--color-primary)] hover:bg-white"
        >
          <Upload class="h-3.5 w-3.5" />
          <span>导入 MD</span>
          <input type="file" accept=".md,.markdown,.txt" class="hidden" @change="importMarkdownFile" />
        </label>

        <button
          type="button"
          class="flex items-center gap-1.5 rounded-full bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[var(--color-primary)] hover:bg-white"
          @click="exportMarkdown"
        >
          <Download class="h-3.5 w-3.5" />
          <span>导出 MD</span>
        </button>

        <RouterLink
          to="/image-toolbox"
          class="flex items-center gap-1.5 rounded-full bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[var(--color-primary)] hover:bg-white"
        >
          <ImageIcon class="h-3.5 w-3.5" />
          <span>压缩工具</span>
        </RouterLink>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="flex items-center gap-1.5 rounded-full bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[var(--color-primary)] hover:bg-white"
          @click="showPreview = !showPreview"
        >
          <Eye class="h-3.5 w-3.5" />
          <span>{{ showPreview ? '隐藏预览' : '显示预览' }}</span>
        </button>

        <button
          type="button"
          class="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-white shadow-sm"
          :style="{ backgroundColor: 'var(--color-brand)' }"
          @click="publishLocal"
        >
          <Send class="h-3.5 w-3.5" />
          <span>发布到本机列表</span>
        </button>
      </div>
    </div>

    <!-- Meta Fields -->
    <div class="squircle-card mb-5 grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
      <input
        v-model="title"
        type="text"
        placeholder="文章标题"
        class="rounded-xl border border-black/10 bg-white/75 px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
      />
      <input
        v-model="slug"
        type="text"
        placeholder="slug（例如 esp32-wifi-test）"
        class="rounded-xl border border-black/10 bg-white/75 px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
      />
      <input
        v-model="tagsInput"
        type="text"
        placeholder="标签，逗号分隔（Rust, ESP32）"
        class="rounded-xl border border-black/10 bg-white/75 px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
      />
      <select
        v-model="category"
        class="rounded-xl border border-black/10 bg-white/75 px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)]"
      >
        <option value="Rust & 嵌入式">Rust & 嵌入式</option>
        <option value="Go & 后端">Go & 后端</option>
        <option value="Python & 工具">Python & 工具</option>
        <option value="随笔总结">随笔总结</option>
      </select>

      <input
        v-model="summary"
        type="text"
        placeholder="一句话摘要..."
        class="rounded-xl border border-black/10 bg-white/75 px-3 py-2 text-sm outline-none focus:border-[var(--color-brand)] sm:col-span-2"
      />

      <div class="flex items-center gap-2 sm:col-span-2">
        <span class="shrink-0 text-xs text-[var(--color-secondary)]">封面:</span>
        <button
          v-for="c in coverPresets"
          :key="c.url"
          type="button"
          class="rounded-full border px-3 py-1 text-xs transition"
          :class="
            cover === c.url
              ? 'border-[var(--color-brand)] bg-[var(--color-brand)]/15 font-medium'
              : 'border-black/10 bg-white/60 text-[var(--color-secondary)]'
          "
          @click="cover = c.url"
        >
          {{ c.label }}
        </button>
      </div>
    </div>

    <!-- Editor + Preview -->
    <div class="grid gap-5" :class="showPreview ? 'lg:grid-cols-2' : 'grid-cols-1'">
      <div class="squircle-card flex flex-col p-4">
        <div class="mb-2 text-xs font-medium text-[var(--color-secondary)]">Markdown 编辑器</div>
        <textarea
          v-model="content"
          rows="20"
          class="w-full flex-1 resize-y rounded-2xl border border-black/10 bg-white/75 p-4 font-mono-code text-xs leading-relaxed text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)]"
        />
      </div>

      <div v-if="showPreview" class="article-surface p-6">
        <div class="mb-3 text-xs font-medium text-[var(--color-secondary)]">实时渲染预览</div>
        <h2 class="mb-4 text-xl font-bold text-[var(--color-primary)]">
          {{ title || '文章标题预览' }}
        </h2>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="article-prose" v-html="rendered.html" />
      </div>
    </div>
  </main>
</template>
