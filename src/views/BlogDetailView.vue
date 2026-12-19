<script setup lang="ts">
import { ArrowLeft, ArrowUp, PenLine } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import LikeButton from '@/components/LikeButton.vue'
import { allPosts, markPostRead, siteConfig } from '@/stores/siteStore'
import { renderMarkdownWithToc } from '@/utils/markdown'

const route = useRoute()

const post = computed(() =>
  allPosts.value.find((p) => p.slug === String(route.params.slug || '')),
)

const rendered = computed(() => {
  if (!post.value) return { html: '', headings: [] }
  return renderMarkdownWithToc(post.value.content)
})

const activeHeadingId = ref('')

function updateActiveHeading() {
  const headings = rendered.value.headings
  if (!headings.length) return
  let current = headings[0].id
  for (const h of headings) {
    const el = document.getElementById(h.id)
    if (el && el.getBoundingClientRect().top <= 130) {
      current = h.id
    }
  }
  activeHeadingId.value = current
}

function scrollToHeading(id: string) {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    activeHeadingId.value = id
  }
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

watch(
  () => post.value?.slug,
  (slug) => {
    if (slug) {
      markPostRead(slug)
      activeHeadingId.value = rendered.value.headings[0]?.id || ''
    }
  },
  { immediate: true },
)

onMounted(() => {
  window.addEventListener('scroll', updateActiveHeading, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateActiveHeading)
})

function formatChineseDate(dateStr: string) {
  const [y, m, d] = dateStr.split('-')
  return `${y}年 ${Number(m)}月 ${Number(d)}日`
}
</script>

<template>
  <FloatingPillNav />

  <RouterLink
    v-if="!siteConfig.hideEditBtn"
    to="/write"
    class="squircle-card fixed top-4 right-4 z-40 flex items-center gap-1.5 rounded-full! px-4 py-2 text-xs font-medium text-[var(--color-primary)] transition hover:text-[var(--color-brand)]"
  >
    <PenLine class="h-3.5 w-3.5" />
    <span>写文章</span>
  </RouterLink>

  <main class="relative z-10 mx-auto max-w-6xl px-4 pt-24 pb-20">
    <div v-if="!post" class="article-surface mx-auto max-w-xl p-10 text-center">
      <h1 class="text-xl font-bold text-[var(--color-primary)]">文章未找到</h1>
      <p class="mt-2 text-sm text-[var(--color-secondary)]">该文章可能已被移动或删除。</p>
      <RouterLink
        to="/blog"
        class="mt-5 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-white"
        :style="{ backgroundColor: 'var(--color-brand)' }"
      >
        <ArrowLeft class="h-3.5 w-3.5" />
        <span>返回文章列表</span>
      </RouterLink>
    </div>

    <div v-else class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_270px]">
      <!-- Main Article Surface -->
      <article class="article-surface p-6 sm:p-10">
        <header class="mb-8 text-center">
          <RouterLink
            to="/blog"
            class="mb-4 inline-flex items-center gap-1 text-xs text-[var(--color-secondary)] hover:text-[var(--color-brand)]"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span>返回全部文章</span>
          </RouterLink>
          <h1 class="text-2xl font-bold leading-snug text-[var(--color-primary)] sm:text-3xl">
            {{ post.title }}
          </h1>
          <div class="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--color-secondary)]">
            <span>{{ formatChineseDate(post.date) }}</span>
            <span>·</span>
            <span>{{ post.category }}</span>
            <span
              v-for="tag in post.tags"
              :key="tag"
              class="rounded-full px-2.5 py-0.5 text-[11px]"
              style="
                background: color-mix(in srgb, var(--color-brand) 12%, transparent);
                color: var(--color-brand);
              "
            >
              #{{ tag }}
            </span>
          </div>
        </header>

        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="article-prose" v-html="rendered.html" />
      </article>

      <!-- Sticky Right Sidebar -->
      <aside class="space-y-4 lg:sticky lg:top-20">
        <!-- Cover Card -->
        <div class="squircle-card overflow-hidden p-3">
          <img loading="lazy" decoding="async"
            :src="post.cover"
            :alt="post.title"
            class="aspect-square w-full rounded-[18px] object-cover"
          />
        </div>

        <!-- Summary Card -->
        <div class="squircle-card p-4">
          <div class="mb-1.5 text-xs font-semibold text-[var(--color-secondary)]">摘要</div>
          <p class="text-xs leading-relaxed text-[var(--color-primary)]">
            {{ post.summary }}
          </p>
        </div>

        <!-- Table of Contents -->
        <div v-if="rendered.headings.length" class="squircle-card p-4">
          <div class="mb-2.5 text-xs font-semibold text-[var(--color-secondary)]">目录</div>
          <nav class="space-y-1.5 text-xs">
            <button
              v-for="h in rendered.headings"
              :key="h.id"
              type="button"
              class="block w-full truncate text-left transition"
              :class="[
                h.level === 3 ? 'pl-3' : '',
                activeHeadingId === h.id
                  ? 'font-semibold text-[var(--color-brand)]'
                  : 'text-[var(--color-secondary)] hover:text-[var(--color-primary)]',
              ]"
              @click="scrollToHeading(h.id)"
            >
              {{ h.text }}
            </button>
          </nav>
        </div>

        <!-- Actions: Like + Top -->
        <div class="flex items-center gap-3 px-1">
          <LikeButton :like-key="`post:${post.slug}`" :base-count="post.likes" />
          <button
            type="button"
            title="回到顶部"
            class="squircle-card flex h-11 w-11 items-center justify-center rounded-full! text-[var(--color-secondary)] transition hover:text-[var(--color-brand)]"
            @click="scrollToTop"
          >
            <ArrowUp class="h-4 w-4" />
          </button>
        </div>
      </aside>
    </div>
  </main>
</template>
