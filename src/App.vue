<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AmbientCanvas from '@/components/AmbientCanvas.vue'
import SettingsModal from '@/components/SettingsModal.vue'
import ToastBanner from '@/components/ToastBanner.vue'
import { applyThemeColors, siteConfig } from '@/stores/siteStore'

const route = useRoute()

const isProfRoute = computed(() => route.path === '/prof')
const isLive2dRoute = computed(() => route.path === '/live2d')

onMounted(() => {
  applyThemeColors(siteConfig.colors)
})
</script>

<template>
  <AmbientCanvas v-if="!isProfRoute" :extra-blur="isLive2dRoute" />
  <RouterView />
  <SettingsModal />
  <ToastBanner />
</template>
