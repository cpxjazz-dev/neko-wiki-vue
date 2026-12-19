<script setup lang="ts">
import { Move, Plus, RotateCcw, Shuffle, Trash2, X } from 'lucide-vue-next'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { THEME_PRESETS } from '@/data/siteContent'
import {
  HAT_OPTIONS,
  isDragLayoutMode,
  randomizeColors,
  resetAllConfig,
  resetCardLayouts,
  selectThemePreset,
  settingsModalOpen,
  showToast,
  siteConfig,
} from '@/stores/siteStore'
import type { BentoCardId } from '@/types/site'

type TabId = 'site' | 'colors' | 'layout'
const activeTab = ref<TabId>('site')

const newSocialName = ref('')
const newSocialUrl = ref('')

function addSocialLink() {
  if (!newSocialName.value.trim() || !newSocialUrl.value.trim()) return
  siteConfig.socialLinks.push({
    id: `custom-${Date.now()}`,
    name: newSocialName.value.trim(),
    url: newSocialUrl.value.trim(),
    type: 'link',
  })
  newSocialName.value = ''
  newSocialUrl.value = ''
  showToast('已添加社交按钮')
}

function removeSocialLink(id: string) {
  siteConfig.socialLinks = siteConfig.socialLinks.filter((s) => s.id !== id)
}

function toggleDragMode() {
  isDragLayoutMode.value = !isDragLayoutMode.value
  if (isDragLayoutMode.value) {
    settingsModalOpen.value = false
    showToast('已进入主页拖拽排版模式，拖动卡片即可调整位置')
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && settingsModalOpen.value) {
    settingsModalOpen.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})

const colorFields: Array<{ key: keyof typeof siteConfig.colors; label: string }> = [
  { key: 'brand', label: '主题色' },
  { key: 'brandSecondary', label: '次级主题色' },
  { key: 'primary', label: '主文字色' },
  { key: 'secondary', label: '次文字色' },
  { key: 'bg', label: '页面背景色' },
  { key: 'blob1', label: '渐变光斑 1' },
  { key: 'blob2', label: '渐变光斑 2' },
  { key: 'blob3', label: '渐变光斑 3' },
]

const cardOrder: BentoCardId[] = [
  'wallArt',
  'hero',
  'clock',
  'calendar',
  'music',
  'social',
  'share',
  'latestPost',
  'writeBtn',
  'nav',
  'like',
  'hat',
  'icp',
]
</script>

<template>
  <Teleport to="body">
    <Transition name="fade-slide">
      <div
        v-if="settingsModalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm"
        @click.self="settingsModalOpen = false"
      >
        <div
          class="article-surface flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden shadow-2xl"
        >
          <!-- Modal Header -->
          <div class="flex items-center justify-between border-b border-black/5 px-6 py-4">
            <div class="flex items-center gap-2">
              <button
                v-for="tab in [
                  { id: 'site', label: '网站设置' },
                  { id: 'colors', label: '色彩配置' },
                  { id: 'layout', label: '首页布局' },
                ]"
                :key="tab.id"
                type="button"
                class="rounded-full px-4 py-1.5 text-sm font-medium transition"
                :class="
                  activeTab === tab.id
                    ? 'text-white shadow-sm'
                    : 'text-[var(--color-secondary)] hover:bg-black/5'
                "
                :style="
                  activeTab === tab.id
                    ? { backgroundColor: 'var(--color-brand)' }
                    : undefined
                "
                @click="activeTab = tab.id as TabId"
              >
                {{ tab.label }}
              </button>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                title="恢复全部默认"
                class="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-[var(--color-secondary)] transition hover:bg-black/5 hover:text-[var(--color-primary)]"
                @click="resetAllConfig"
              >
                <RotateCcw class="h-3.5 w-3.5" />
                <span>重置</span>
              </button>
              <button
                type="button"
                aria-label="关闭设置"
                class="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-[var(--color-secondary)] transition hover:text-[var(--color-primary)]"
                @click="settingsModalOpen = false"
              >
                <X class="h-4 w-4" />
              </button>
            </div>
          </div>

          <!-- Modal Body -->
          <div class="flex-1 space-y-5 overflow-y-auto p-6 text-sm">
            <!-- Tab 1: Site Settings -->
            <template v-if="activeTab === 'site'">
              <div class="grid gap-4 sm:grid-cols-2">
                <label class="space-y-1.5">
                  <span class="text-xs font-medium text-[var(--color-secondary)]">站点标题</span>
                  <input
                    v-model="siteConfig.siteTitle"
                    type="text"
                    class="w-full rounded-xl border border-black/10 bg-white/70 px-3 py-2 outline-none focus:border-[var(--color-brand)]"
                  />
                </label>
                <label class="space-y-1.5">
                  <span class="text-xs font-medium text-[var(--color-secondary)]">用户名 (Hero)</span>
                  <input
                    v-model="siteConfig.userName"
                    type="text"
                    class="w-full rounded-xl border border-black/10 bg-white/70 px-3 py-2 outline-none focus:border-[var(--color-brand)]"
                  />
                </label>
                <label class="space-y-1.5">
                  <span class="text-xs font-medium text-[var(--color-secondary)]">状态标签</span>
                  <input
                    v-model="siteConfig.badgeText"
                    type="text"
                    class="w-full rounded-xl border border-black/10 bg-white/70 px-3 py-2 outline-none focus:border-[var(--color-brand)]"
                  />
                </label>
                <label class="space-y-1.5">
                  <span class="text-xs font-medium text-[var(--color-secondary)]">底部文案 / 备案</span>
                  <input
                    v-model="siteConfig.icpText"
                    type="text"
                    class="w-full rounded-xl border border-black/10 bg-white/70 px-3 py-2 outline-none focus:border-[var(--color-brand)]"
                  />
                </label>
                <label class="space-y-1.5">
                  <span class="text-xs font-medium text-[var(--color-secondary)]">头像图片 URL</span>
                  <input
                    v-model="siteConfig.avatarUrl"
                    type="text"
                    class="w-full rounded-xl border border-black/10 bg-white/70 px-3 py-2 outline-none focus:border-[var(--color-brand)]"
                  />
                </label>
                <label class="space-y-1.5">
                  <span class="text-xs font-medium text-[var(--color-secondary)]">首图插画 URL</span>
                  <input
                    v-model="siteConfig.wallArtUrl"
                    type="text"
                    class="w-full rounded-xl border border-black/10 bg-white/70 px-3 py-2 outline-none focus:border-[var(--color-brand)]"
                  />
                </label>
              </div>

              <!-- Toggles -->
              <div class="flex flex-wrap gap-4 rounded-2xl bg-black/[0.03] p-4">
                <label class="flex cursor-pointer items-center gap-2">
                  <input v-model="siteConfig.showSeconds" type="checkbox" class="accent-[var(--color-brand)]" />
                  <span>时钟显示秒数</span>
                </label>
                <label class="flex cursor-pointer items-center gap-2">
                  <input v-model="siteConfig.hideEditBtn" type="checkbox" class="accent-[var(--color-brand)]" />
                  <span>隐藏写文章按钮</span>
                </label>
                <label class="flex cursor-pointer items-center gap-2">
                  <input v-model="siteConfig.hatFlipped" type="checkbox" class="accent-[var(--color-brand)]" />
                  <span>帽子左右翻转</span>
                </label>
              </div>

              <!-- Hat selector -->
              <div class="space-y-2">
                <span class="text-xs font-medium text-[var(--color-secondary)]">头像配饰</span>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="hat in HAT_OPTIONS"
                    :key="hat.id"
                    type="button"
                    class="rounded-xl border px-3 py-1.5 text-xs transition"
                    :class="
                      siteConfig.hatId === hat.id
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand)]/15 font-semibold text-[var(--color-primary)]'
                        : 'border-black/10 bg-white/50 text-[var(--color-secondary)] hover:bg-white/80'
                    "
                    @click="siteConfig.hatId = hat.id"
                  >
                    {{ hat.emoji ? `${hat.emoji} ` : '' }}{{ hat.label }}
                  </button>
                </div>
              </div>

              <!-- Social buttons manager -->
              <div class="space-y-2.5">
                <span class="text-xs font-medium text-[var(--color-secondary)]">社交按钮</span>
                <div class="space-y-2">
                  <div
                    v-for="item in siteConfig.socialLinks"
                    :key="item.id"
                    class="flex items-center gap-2"
                  >
                    <input
                      v-model="item.name"
                      type="text"
                      class="w-28 rounded-xl border border-black/10 bg-white/70 px-2.5 py-1.5 text-xs outline-none"
                    />
                    <input
                      v-model="item.url"
                      type="text"
                      class="flex-1 rounded-xl border border-black/10 bg-white/70 px-2.5 py-1.5 text-xs outline-none"
                    />
                    <button
                      type="button"
                      class="rounded-lg p-1.5 text-[var(--color-secondary)] hover:bg-red-50 hover:text-red-500"
                      @click="removeSocialLink(item.id)"
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div class="flex items-center gap-2 pt-1">
                  <input
                    v-model="newSocialName"
                    placeholder="名称"
                    class="w-28 rounded-xl border border-black/10 bg-white/70 px-2.5 py-1.5 text-xs outline-none"
                  />
                  <input
                    v-model="newSocialUrl"
                    placeholder="链接或邮箱"
                    class="flex-1 rounded-xl border border-black/10 bg-white/70 px-2.5 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    class="flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium text-white"
                    :style="{ backgroundColor: 'var(--color-brand)' }"
                    @click="addSocialLink"
                  >
                    <Plus class="h-3.5 w-3.5" />
                    <span>添加</span>
                  </button>
                </div>
              </div>
            </template>

            <!-- Tab 2: Colors -->
            <template v-else-if="activeTab === 'colors'">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="preset in THEME_PRESETS"
                    :key="preset.id"
                    type="button"
                    class="flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition"
                    :class="
                      siteConfig.activePresetId === preset.id
                        ? 'border-[var(--color-brand)] bg-[var(--color-brand)]/15 text-[var(--color-primary)]'
                        : 'border-black/10 bg-white/60 text-[var(--color-secondary)] hover:bg-white'
                    "
                    @click="selectThemePreset(preset.id)"
                  >
                    <span
                      class="h-3 w-3 rounded-full"
                      :style="{ backgroundColor: preset.colors.brand }"
                    />
                    <span>{{ preset.name }}</span>
                  </button>
                </div>

                <button
                  type="button"
                  class="flex items-center gap-1.5 rounded-full border border-black/10 bg-white/70 px-3.5 py-1.5 text-xs font-medium transition hover:bg-white"
                  @click="randomizeColors"
                >
                  <Shuffle class="h-3.5 w-3.5 text-[var(--color-brand)]" />
                  <span>随机配色</span>
                </button>
              </div>

              <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label
                  v-for="field in colorFields"
                  :key="field.key"
                  class="flex items-center justify-between rounded-xl border border-black/10 bg-white/60 px-3 py-2"
                >
                  <span class="text-xs text-[var(--color-primary)]">{{ field.label }}</span>
                  <input
                    v-model="siteConfig.colors[field.key]"
                    type="color"
                    class="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                    @input="siteConfig.activePresetId = 'custom'"
                  />
                </label>
              </div>
            </template>

            <!-- Tab 3: Home Layout -->
            <template v-else>
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-black/[0.03] p-4">
                <div>
                  <div class="font-medium text-[var(--color-primary)]">主页 Bento 卡片排版</div>
                  <div class="text-xs text-[var(--color-secondary)]">
                    可以自由隐藏/显示任意卡片，或开启拖拽模式微调坐标偏移。
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    class="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white shadow-sm"
                    :style="{ backgroundColor: 'var(--color-brand)' }"
                    @click="toggleDragMode"
                  >
                    <Move class="h-3.5 w-3.5" />
                    <span>{{ isDragLayoutMode ? '退出拖拽' : '进入拖拽排版' }}</span>
                  </button>
                  <button
                    type="button"
                    class="rounded-full border border-black/10 bg-white/70 px-3 py-1.5 text-xs text-[var(--color-secondary)] hover:bg-white"
                    @click="resetCardLayouts"
                  >
                    重置坐标
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <label
                  v-for="id in cardOrder"
                  :key="id"
                  class="flex cursor-pointer items-center justify-between rounded-xl border border-black/10 bg-white/60 px-3.5 py-2.5"
                >
                  <span class="text-xs font-medium text-[var(--color-primary)]">
                    {{ siteConfig.cardLayouts[id].label }}
                  </span>
                  <input
                    v-model="siteConfig.cardLayouts[id].enabled"
                    type="checkbox"
                    class="accent-[var(--color-brand)]"
                  />
                </label>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
