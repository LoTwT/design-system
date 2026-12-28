<script setup lang="ts">
import { onMounted, onUpdated, ref } from "vue"

const tableEl = ref<HTMLTableElement | null>(null)

function syncCellLabels() {
  const table = tableEl.value
  if (!table)
    return
  const labels = Array.from(table.querySelectorAll("thead th"), th => (th.textContent || "").trim())
  for (const row of table.querySelectorAll("tbody tr")) {
    Array.from(row.children).forEach((cell, index) => {
      const label = labels[index]
      if (label)
        cell.setAttribute("data-label", label)
    })
  }
}

onMounted(syncCellLabels)
onUpdated(syncCellLabels)
</script>

<template>
  <div class="doc-table-wrap scrollbar-thin">
    <table ref="tableEl">
      <slot />
    </table>
  </div>
</template>
