<script setup lang="ts">
import { ArrowLeft, ArrowUpRight } from 'lucide-vue-next'
import { PROFILE_SECTIONS } from '@/data/siteContent'
import { siteConfig } from '@/stores/siteStore'

const sectionKeys = Object.keys(PROFILE_SECTIONS)

function scrollToSection(id: string) {
  const el = document.getElementById(`prof-${id}`)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="relative min-h-screen overflow-hidden bg-[var(--color-bg)] text-[var(--color-primary)]">
    <!-- Subtle top-right radial glow matching reference /prof -->
    <div
      class="pointer-events-none fixed -top-28 -right-28 h-[420px] w-[420px] rounded-full blur-3xl"
      style="background: radial-gradient(circle, var(--color-blob-1), transparent 70%); opacity: 0.7"
    />

    <!-- Top navigation bar -->
    <header class="relative z-10 mx-auto flex max-w-4xl items-center justify-between px-6 py-8">
      <RouterLink
        to="/"
        class="inline-flex items-center gap-1.5 font-mono-code text-xs text-[var(--color-secondary)] transition hover:text-[var(--color-brand)]"
      >
        <ArrowLeft class="h-3.5 w-3.5" />
        <span>Home</span>
      </RouterLink>

      <nav class="flex flex-wrap items-center gap-5 font-mono-code text-xs text-[var(--color-secondary)]">
        <button
          v-for="key in sectionKeys"
          :key="key"
          type="button"
          class="transition hover:text-[var(--color-brand)]"
          @click="scrollToSection(key)"
        >
          {{ key }}
        </button>
      </nav>
    </header>

    <main class="relative z-10 mx-auto max-w-4xl px-6 pt-4 pb-24">
      <!-- Hero Name -->
      <section class="mb-14">
        <h1 class="font-display text-5xl tracking-tight text-[var(--color-primary)]">
          {{ siteConfig.userName }}
        </h1>
        <p class="mt-2 font-mono-code text-xs text-[var(--color-secondary)]">
          Rust · Go · Python · Embedded · ESP32
        </p>
      </section>

      <!-- Timeline Sections -->
      <div class="space-y-14">
        <section
          v-for="(entries, title) in PROFILE_SECTIONS"
          :id="`prof-${title}`"
          :key="title"
          class="scroll-mt-10"
        >
          <h2 class="font-display mb-6 text-2xl text-[var(--color-primary)]">
            {{ title }}
          </h2>

          <div class="relative space-y-8 border-l border-[var(--color-secondary)]/20 pl-6">
            <div v-for="(item, idx) in entries" :key="idx" class="relative">
              <span
                class="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-[var(--color-bg)]"
                style="background-color: var(--color-brand)"
              />

              <div class="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-8">
                <span class="w-24 shrink-0 font-mono-code text-xs text-[var(--color-secondary)]">
                  {{ item.period }}
                </span>

                <div class="flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="text-base font-bold text-[var(--color-primary)]">
                      {{ item.title }}
                    </h3>
                    <span
                      v-if="item.subtitle"
                      class="font-mono-code text-xs text-[var(--color-brand)]"
                    >
                      {{ item.subtitle }}
                    </span>
                  </div>

                  <p class="mt-1.5 text-sm leading-relaxed text-[var(--color-secondary)]">
                    {{ item.description }}
                  </p>

                  <div v-if="item.tags?.length" class="mt-2.5 flex flex-wrap gap-1.5">
                    <span
                      v-for="tag in item.tags"
                      :key="tag"
                      class="rounded-full px-2.5 py-0.5 font-mono-code text-[11px]"
                      style="
                        background: color-mix(in srgb, var(--color-brand) 12%, transparent);
                        color: var(--color-brand);
                      "
                    >
                      {{ tag }}
                    </span>
                  </div>

                  <RouterLink
                    v-if="item.link"
                    :to="item.link"
                    class="mt-2 inline-flex items-center gap-1 font-mono-code text-xs text-[var(--color-brand)] hover:underline"
                  >
                    <span>阅读全部文章</span>
                    <ArrowUpRight class="h-3 w-3" />
                  </RouterLink>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <footer class="mt-20 border-t border-black/5 pt-6 font-mono-code text-xs text-[var(--color-secondary)]">
        © {{ new Date().getFullYear() }} {{ siteConfig.userName }} · {{ siteConfig.siteTitle }}
        <RouterLink to="/" class="ml-2 text-[var(--color-brand)] hover:underline">
          wiki ↗
        </RouterLink>
      </footer>
    </main>
  </div>
</template>
