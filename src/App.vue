<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AmbientCanvas from '@/components/AmbientCanvas.vue'
import FloatingMusicPill from '@/components/FloatingMusicPill.vue'
import SettingsModal from '@/components/SettingsModal.vue'
import ToastBanner from '@/components/ToastBanner.vue'
import { bindAudio, currentTrack, hasStarted, onEnded, onLoadedMetadata, onTimeUpdate } from '@/stores/musicStore'
import { applyThemeColors, siteConfig } from '@/stores/siteStore'

const route = useRoute()

const isProfRoute = computed(() => route.path === '/prof')
const isLive2dRoute = computed(() => route.path === '/live2d')
const isHomeRoute = computed(() => route.path === '/')

onMounted(() => {
  applyThemeColors(siteConfig.colors)
})
</script>

<template>
  <AmbientCanvas v-if="!isProfRoute" :extra-blur="isLive2dRoute" />
  <RouterView />
  <!-- 全局播放器：挂在根部永不卸载，路由切换不断歌 -->
  <audio
    :ref="(el) => bindAudio(el as HTMLAudioElement | null)"
    :src="currentTrack.src"
    preload="metadata"
    @timeupdate="onTimeUpdate"
    @loadedmetadata="onLoadedMetadata"
    @ended="onEnded"
  />
  <FloatingMusicPill v-if="hasStarted && !isHomeRoute" />
  <SettingsModal />
  <ToastBanner />
</template>
