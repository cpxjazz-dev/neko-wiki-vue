<script setup lang="ts">
import { ExternalLink, Github, PenLine } from 'lucide-vue-next'
import FloatingPillNav from '@/components/FloatingPillNav.vue'
import { PROJECTS_DATA } from '@/data/siteContent'
import { siteConfig } from '@/stores/siteStore'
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

  <main class="relative z-10 mx-auto max-w-5xl px-4 pt-24 pb-20">
    <div class="grid gap-5 md:grid-cols-2">
      <article
        v-for="proj in PROJECTS_DATA"
        :key="proj.id"
        class="squircle-card squircle-card-hover flex flex-col justify-between p-6"
      >
        <div>
          <div class="flex items-start gap-4">
            <div
              class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-[var(--color-primary)] shadow-sm ring-2 ring-white/75"
              :style="{ background: proj.iconBg }"
            >
              {{ proj.iconText }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-baseline gap-2">
                <h2 class="truncate text-base font-bold text-[var(--color-primary)]">
                  {{ proj.name }}
                </h2>
                <span class="text-xs text-[var(--color-secondary)]">{{ proj.year }}</span>
              </div>
              <div class="mt-1.5 flex flex-wrap gap-1.5">
                <span
                  v-for="tag in proj.tags"
                  :key="tag"
                  class="rounded-full bg-black/[0.045] px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-secondary)]"
                >
                  {{ tag }}
                </span>
              </div>
            </div>
          </div>

          <p class="mt-4 text-sm leading-relaxed text-[var(--color-secondary)]">
            {{ proj.description }}
          </p>
        </div>

        <div class="mt-5 flex flex-wrap gap-2">
          <RouterLink
            v-if="proj.website && proj.website.startsWith('/')"
            :to="proj.website"
            class="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/75 px-3 py-1.5 text-xs font-medium text-[var(--color-primary)] transition hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
          >
            <ExternalLink class="h-3.5 w-3.5" />
            <span>Website</span>
          </RouterLink>
          <a
            v-else-if="proj.website"
            :href="proj.website"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/75 px-3 py-1.5 text-xs font-medium text-[var(--color-primary)] transition hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
          >
            <ExternalLink class="h-3.5 w-3.5" />
            <span>Website</span>
          </a>

          <a
            v-if="proj.github"
            :href="proj.github"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/75 px-3 py-1.5 text-xs font-medium text-[var(--color-primary)] transition hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
          >
            <Github class="h-3.5 w-3.5" />
            <span>GitHub</span>
          </a>
        </div>
      </article>
    </div>
  </main>
</template>
