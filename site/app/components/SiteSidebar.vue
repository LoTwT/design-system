<script setup lang="ts">
import { docsSidebarGroups } from "~/utils/navigation"

const route = useRoute()

function isCurrent(path: string): boolean {
  const normalized = route.path.replace(/\/$/, "") || "/"
  return normalized === path
}
</script>

<template>
  <aside class="docs-sidebar scrollbar-thin" aria-label="Documentation navigation">
    <div v-for="group in docsSidebarGroups" :key="group.label" class="nav-group">
      <div class="nav-group__label">{{ group.label }}</div>
      <ul class="nav-list">
        <li v-for="item in group.items" :key="item.to">
          <NuxtLink
            :to="item.to"
            class="nav-link"
            :data-active="isCurrent(item.to) ? 'true' : 'false'"
            :aria-current="isCurrent(item.to) ? 'page' : undefined"
          >
            {{ item.label }}
          </NuxtLink>
        </li>
      </ul>
    </div>
  </aside>
</template>
