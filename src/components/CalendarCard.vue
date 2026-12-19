<script setup lang="ts">
import { computed } from 'vue'

const today = new Date()
const year = today.getFullYear()
const month = today.getMonth()
const currentDate = today.getDate()

const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const weekHeaders = ['一', '二', '三', '四', '五', '六', '日']

const headerLabel = computed(
  () => `${year}/${month + 1}/${currentDate} ${weekNames[today.getDay()]}`,
)

// Index of today's column in Mon..Sun (0..6)
const todayWeekdayCol = computed(() => (today.getDay() + 6) % 7)

const cells = computed(() => {
  const firstDay = new Date(year, month, 1)
  const startOffset = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const items: Array<number | null> = []
  for (let i = 0; i < startOffset; i++) items.push(null)
  for (let d = 1; d <= daysInMonth; d++) items.push(d)
  return items
})
</script>

<template>
  <div class="squircle-card squircle-card-hover p-4">
    <div class="mb-3 text-xs font-medium text-[var(--color-secondary)]">
      {{ headerLabel }}
    </div>

    <div class="grid grid-cols-7 gap-y-1.5 text-center text-xs">
      <div
        v-for="(w, i) in weekHeaders"
        :key="w"
        class="pb-1 font-medium"
        :style="i === todayWeekdayCol ? { color: 'var(--color-brand)' } : { color: 'var(--color-secondary)' }"
      >
        {{ w }}
      </div>

      <div
        v-for="(day, idx) in cells"
        :key="idx"
        class="flex h-7 items-center justify-center"
      >
        <span
          v-if="day !== null"
          class="flex h-6 w-6 items-center justify-center rounded-lg text-xs transition"
          :class="
            day === currentDate
              ? 'font-semibold text-white shadow-sm'
              : 'text-[var(--color-primary)]/85 hover:bg-white/50'
          "
          :style="
            day === currentDate
              ? { backgroundColor: 'var(--color-brand)' }
              : undefined
          "
        >
          {{ day }}
        </span>
      </div>
    </div>
  </div>
</template>
