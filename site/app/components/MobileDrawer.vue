<script setup lang="ts">
import { Moon, Sun, X } from "@lucide/vue"
import { computed, nextTick, ref, watch } from "vue"
import { docsSidebarGroups, recipesSidebarGroups } from "~/utils/navigation"

const route = useRoute()
const config = useRuntimeConfig()
const { isDark, toggle } = useAppearance()
const { isOpen, close } = useMobileDrawer()

const dialogEl = ref<HTMLDialogElement | null>(null)
const bodyEl = ref<HTMLDivElement | null>(null)
const activeSection = ref<"docs" | "recipes">(route.path.startsWith("/recipes") ? "recipes" : "docs")
const docsTabEl = ref<HTMLButtonElement | null>(null)
const recipesTabEl = ref<HTMLButtonElement | null>(null)

const visibleGroups = computed(() =>
  activeSection.value === "recipes" ? recipesSidebarGroups : docsSidebarGroups,
)

function isCurrent(path: string): boolean {
  const normalized = route.path.replace(/\/$/, "") || "/"
  return normalized === path
}

function selectSection(section: "docs" | "recipes", moveFocus = false) {
  activeSection.value = section
  if (moveFocus) {
    nextTick(() => {
      if (section === "recipes")
        recipesTabEl.value?.focus()
      else
        docsTabEl.value?.focus()
    })
  }
}

function onSectionKeydown(event: KeyboardEvent) {
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault()
    selectSection(activeSection.value === "docs" ? "recipes" : "docs", true)
  }
  else if (event.key === "Home") {
    event.preventDefault()
    selectSection("docs", true)
  }
  else if (event.key === "End") {
    event.preventDefault()
    selectSection("recipes", true)
  }
}

watch(isOpen, async (val) => {
  const dialog = dialogEl.value
  if (!dialog)
    return
  if (val) {
    activeSection.value = route.path.startsWith("/recipes") ? "recipes" : "docs"
    if (!dialog.open)
      dialog.showModal()
    await nextTick()
    const active = bodyEl.value?.querySelector<HTMLElement>("[data-active='true']")
    active?.scrollIntoView({ block: "nearest" })
  }
  else if (dialog.open) {
    dialog.close()
  }
})

watch(() => route.path, (path) => {
  activeSection.value = path.startsWith("/recipes") ? "recipes" : "docs"
  if (isOpen.value)
    close()
})

function handleDialogClose() {
  if (isOpen.value)
    close()
}

function handleBackdropClick(event: MouseEvent) {
  if (event.target === dialogEl.value)
    close()
}
</script>

<template>
  <dialog
    ref="dialogEl"
    class="drawer-dialog"
    aria-label="Site navigation"
    data-mobile-drawer
    @close="handleDialogClose"
    @click="handleBackdropClick"
  >
    <nav class="drawer-sheet" aria-label="Mobile navigation">
      <div class="drawer-head">
        <NuxtLink to="/" class="brand-mark" @click="close">
          <span class="brand-wordmark">Ayingott</span>
        </NuxtLink>
        <button type="button" class="icon-btn" aria-label="Close navigation" @click="close">
          <X :size="18" aria-hidden="true" />
        </button>
      </div>

      <div class="drawer-tabs" role="tablist" aria-label="Navigation sections" @keydown="onSectionKeydown">
        <button
          id="drawer-tab-docs"
          ref="docsTabEl"
          type="button"
          role="tab"
          class="drawer-tab"
          :tabindex="activeSection === 'docs' ? 0 : -1"
          :aria-selected="activeSection === 'docs'"
          aria-controls="drawer-panel-nav"
          @click="selectSection('docs')"
        >
          Docs
        </button>
        <button
          id="drawer-tab-recipes"
          ref="recipesTabEl"
          type="button"
          role="tab"
          class="drawer-tab"
          :tabindex="activeSection === 'recipes' ? 0 : -1"
          :aria-selected="activeSection === 'recipes'"
          aria-controls="drawer-panel-nav"
          @click="selectSection('recipes')"
        >
          Recipes
        </button>
      </div>

      <div
        id="drawer-panel-nav"
        ref="bodyEl"
        role="tabpanel"
        :aria-labelledby="activeSection === 'recipes' ? 'drawer-tab-recipes' : 'drawer-tab-docs'"
        class="drawer-body scrollbar-thin"
      >
        <div v-for="group in visibleGroups" :key="group.label" class="nav-group">
          <div class="nav-group__label">{{ group.label }}</div>
          <ul class="nav-list">
            <li v-for="item in group.items" :key="item.to">
              <NuxtLink
                :to="item.to"
                class="drawer-link"
                :data-active="isCurrent(item.to) ? 'true' : 'false'"
                :aria-current="isCurrent(item.to) ? 'page' : undefined"
                @click="close"
              >
                {{ item.label }}
              </NuxtLink>
            </li>
          </ul>
        </div>
      </div>

      <div class="drawer-foot">
        <button
          type="button"
          class="drawer-mode-btn"
          aria-label="Toggle Paper and Ink appearance"
          @click="toggle"
        >
          <Sun v-if="isDark" :size="16" aria-hidden="true" />
          <Moon v-else :size="16" aria-hidden="true" />
          <span>{{ isDark ? "Ink · Dark" : "Paper · Light" }}</span>
        </button>
        <span class="drawer-ver" translate="no">{{ config.public.themeVersion }}</span>
      </div>
    </nav>
  </dialog>
</template>

<style scoped>
.drawer-dialog {
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  width: min(296px, 86vw);
  height: 100dvh;
  max-height: 100dvh;
  max-width: none;
  color: var(--text-primary);
  overscroll-behavior: contain;
  touch-action: none;
}

.drawer-dialog::backdrop {
  background: var(--scrim, rgb(22 22 21 / 0.36));
}

.drawer-sheet {
  height: 100%;
  background: var(--surface-canvas);
  border-right: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
}

.drawer-head {
  height: 56px;
  padding: 0 12px 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-subtle);
}

.drawer-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 0 16px;
  border-bottom: 1px solid var(--border-subtle);
}

.drawer-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: var(--touch-target-min);
  padding: 0 12px;
  border: 0;
  background: transparent;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: 20px;
  font-weight: var(--font-weight-medium);
  color: var(--text-muted);
  cursor: pointer;
  touch-action: manipulation;
}

.drawer-tab[aria-selected="true"] {
  color: var(--text-primary);
  font-weight: var(--font-weight-semibold);
}

.drawer-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  inset-inline: 0;
  bottom: -1px;
  height: 2px;
  background: var(--text-accent);
}

.drawer-tab:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: -2px;
  border-radius: var(--radius-xs);
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  padding: 16px 16px 24px;
}

.drawer-link {
  display: flex;
  align-items: center;
  min-height: var(--touch-target-min);
  padding: 0 12px;
  border-radius: var(--radius-control);
  font-size: 15px;
  line-height: 22px;
  color: var(--text-secondary);
  text-decoration: none;
}

.drawer-link[data-active="true"] {
  background: var(--accent-soft);
  color: var(--text-accent);
  font-weight: var(--font-weight-medium);
}

.drawer-foot {
  padding: 12px 16px;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.drawer-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: var(--touch-target-min);
  padding: 0 10px;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  font-size: 13px;
  color: var(--text-secondary);
  cursor: pointer;
}

.drawer-mode-btn:hover {
  background: var(--surface-panel);
  color: var(--text-primary);
}

.drawer-ver {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
