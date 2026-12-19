<script setup lang="ts">
import { PenLine } from 'lucide-vue-next'
import { computed } from 'vue'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import LikeButton from '@/components/LikeButton.vue'
import { ABOUT_MARKDOWN } from '@/data/siteContent'
import { siteConfig } from '@/stores/siteStore'
import { renderMarkdownWithToc } from '@/utils/markdown'

const rendered = computed(() => renderMarkdownWithToc(ABOUT_MARKDOWN))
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

  <main class="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 pt-24 pb-20">
    <header class="mb-8 text-center">
      <h1 class="text-3xl font-extrabold tracking-wide uppercase text-[var(--color-primary)]">
        {{ siteConfig.siteTitle }}
      </h1>
      <p class="mt-1.5 text-sm tracking-widest text-[var(--color-secondary)]">もしもし</p>
    </header>

    <article class="article-surface w-full p-7 sm:p-10">
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div class="article-prose" v-html="rendered.html" />
    </article>

    <div class="mt-6 flex items-center gap-3">
      <LikeButton like-key="about" :base-count="1314" />
    </div>
  </main>
</template>
