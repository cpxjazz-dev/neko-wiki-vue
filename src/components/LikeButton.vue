<script setup lang="ts">
import { Heart } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { getLikeCount, incrementLike } from '@/stores/siteStore'

const props = withDefaults(
  defineProps<{
    likeKey: string
    baseCount?: number
  }>(),
  {
    baseCount: 1000,
  },
)

const bouncing = ref(false)
const count = computed(() => getLikeCount(props.likeKey, props.baseCount))

function handleLike() {
  incrementLike(props.likeKey, props.baseCount)
  bouncing.value = true
  window.setTimeout(() => {
    bouncing.value = false
  }, 300)
}
</script>

<template>
  <button
    type="button"
    title="点个赞吧"
    class="squircle-card relative inline-flex h-11 w-11 items-center justify-center rounded-full! transition hover:scale-105 active:scale-95"
    @click="handleLike"
  >
    <Heart
      class="h-5 w-5 fill-[#f4728b] text-[#f4728b] transition-transform duration-200"
      :class="bouncing ? 'scale-125' : 'scale-100'"
    />
    <span
      class="absolute -top-1.5 -right-2 rounded-full bg-[#e0d9e8]/95 px-1.5 py-0.5 text-[10px] font-semibold text-[#6b5a6e] shadow-sm"
    >
      {{ count }}
    </span>
  </button>
</template>
