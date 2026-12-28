<script setup lang="ts">
import { computed } from "vue"
import { docsSidebarGroups, recipesSidebarGroups } from "~/utils/navigation"

const route = useRoute()

const isRecipesSection = computed(() => route.path.startsWith("/recipes"))
const activeGroups = computed(() => (isRecipesSection.value ? recipesSidebarGroups : docsSidebarGroups))

function isCurrent(path: string): boolean {
  const normalized = route.path.replace(/\/$/, "") || "/"
  return normalized === path
}
</script>

<template>
  <aside
    class="docs-sidebar scrollbar-thin"
    :aria-label="isRecipesSection ? 'Recipes navigation' : 'Documentation navigation'"
  >
    <p v-if="isRecipesSection" class="sidebar-scope-note">
      Not shipped in <code class="inline-code">@ayingott/theme</code>
    </p>

    <div v-for="group in activeGroups" :key="group.label" class="nav-group">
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

<style scoped>
.sidebar-scope-note {
  margin: 0 0 20px;
  padding: 0 12px;
  font-size: var(--text-xs);
  line-height: 1.5;
  color: var(--text-muted);
}
</style>
