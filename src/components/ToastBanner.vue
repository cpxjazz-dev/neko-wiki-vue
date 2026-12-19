<script setup lang="ts">
import { CheckCircle2 } from 'lucide-vue-next'
import { toastMessage } from '@/stores/siteStore'
</script>

<template>
  <Transition name="fade-slide">
    <div
      v-if="toastMessage"
      class="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/80 bg-[var(--color-article)] px-4 py-2 text-sm font-medium text-[var(--color-primary)] shadow-lg backdrop-blur-md"
    >
      <CheckCircle2 class="h-4 w-4 text-[var(--color-brand)]" />
      <span>{{ toastMessage }}</span>
    </div>
  </Transition>
</template>
