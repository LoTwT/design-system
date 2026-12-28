<script setup lang="ts">
import { CircleCheck, CircleX, Info, TriangleAlert } from "@lucide/vue"
import { computed } from "vue"

type ThemeIconName = "circle-check" | "circle-x" | "info" | "triangle-alert"

const props = defineProps<{
  name: ThemeIconName
}>()

const iconMap = {
  "circle-check": CircleCheck,
  "circle-x": CircleX,
  "info": Info,
  "triangle-alert": TriangleAlert,
} as const

const iconComponent = computed(() => iconMap[props.name])
</script>

<template>
  <span class="theme-icon" aria-hidden="true">
    <component :is="iconComponent" :size="16" />
  </span>
</template>
