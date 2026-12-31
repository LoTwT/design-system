<script setup lang="ts">
import { Menu, Moon, Search, Sun } from "@lucide/vue"
import { topNavItems } from "~/utils/navigation"

defineProps<{
  borderless?: boolean
}>()

const route = useRoute()
const { isDark, toggle } = useAppearance()
const { open: openSearch } = useSearchModal()
const { open: openDrawer } = useMobileDrawer()
</script>

<template>
  <header class="site-header" :class="{ 'site-header--borderless': borderless }">
    <div class="site-header__inner">
      <div class="site-header__left">
        <button
          type="button"
          class="icon-btn site-header__mobile-menu"
          aria-label="Open navigation"
          data-drawer-trigger
          @click="openDrawer"
        >
          <Menu :size="18" aria-hidden="true" />
        </button>

        <NuxtLink to="/" class="brand-mark">
          <span class="brand-wordmark">Ayingott</span>
        </NuxtLink>

        <nav class="top-nav" aria-label="Primary">
          <NuxtLink
            v-for="item in topNavItems"
            :key="item.to"
            :to="item.to"
            :data-active="item.match(route.path) ? 'true' : 'false'"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>
      </div>

      <div class="site-header__right">
        <button
          type="button"
          class="search-btn"
          aria-label="Search documentation"
          data-search-trigger
          @click="openSearch"
        >
          <Search :size="15" aria-hidden="true" />
          <span class="search-btn__label">Search</span>
          <span class="kbd search-btn__kbd">⌘K</span>
        </button>

        <button
          type="button"
          class="icon-btn"
          aria-label="Toggle Paper and Ink appearance"
          :aria-pressed="isDark"
          data-appearance-toggle
          @click="toggle($event)"
        >
          <span class="appearance-icon-stack" aria-hidden="true">
            <Sun :size="18" class="appearance-icon appearance-icon--sun" aria-hidden="true" />
            <Moon :size="18" class="appearance-icon appearance-icon--moon" aria-hidden="true" />
          </span>
        </button>
      </div>
    </div>
  </header>
</template>
