<script setup lang="ts">
import { computed } from "vue"
import { type MotionTabId, activeMotionTab } from "./motion-playback"

const props = defineProps<{
  tab: MotionTabId
}>()

const isActive = computed(() => activeMotionTab.value === props.tab)
</script>

<template>
  <div
    :id="`motion-tabpanel-${tab}`"
    role="tabpanel"
    :aria-labelledby="`motion-tab-${tab}`"
    class="mtp-panel"
    :data-motion-tabpanel="tab"
    :hidden="!isActive"
  >
    <slot />
  </div>
</template>

<style scoped>
.mtp-panel {
  min-width: 0;
}

.mtp-panel[hidden] {
  display: none;
}

.mtp-panel > :deep(h2:first-child) {
  margin-top: var(--spacing-2);
  border-top: 0;
  padding-top: 0;
}
</style>
