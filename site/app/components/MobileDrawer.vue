<script setup lang="ts">
import { Moon, Sun, X } from "@lucide/vue"
import { computed, nextTick, ref, watch } from "vue"
import { docsSidebarGroups, recipesSidebarGroups } from "~/utils/navigation"

const route = useRoute()
const config = useRuntimeConfig()
const { isDark, toggle } = useAppearance()
const { isOpen, close } = useMobileDrawer()

const dialogEl = ref<HTMLDialogElement | null>(null)
const sheetEl = ref<HTMLElement | null>(null)
const bodyEl = ref<HTMLDivElement | null>(null)
const activeSection = ref<"docs" | "recipes">(route.path.startsWith("/recipes") ? "recipes" : "docs")
const tabSwitchAnimated = ref(false)
const tabSwitchKey = ref(0)
const docsTabEl = ref<HTMLButtonElement | null>(null)
const recipesTabEl = ref<HTMLButtonElement | null>(null)

const visibleGroups = computed(() =>
  activeSection.value === "recipes" ? recipesSidebarGroups : docsSidebarGroups,
)

const {
  state: dialogState,
  handleCancel,
  handleNativeForceClose,
  handleBackdropClick,
} = useAnimatedDialog({
  isOpen,
  close,
  dialogEl,
  panelEl: sheetEl,
  onBeforeOpen() {
    tabSwitchAnimated.value = false
    activeSection.value = route.path.startsWith("/recipes") ? "recipes" : "docs"
  },
  onAfterOpen() {
    void nextTick(() => {
      const active = bodyEl.value?.querySelector<HTMLElement>("[data-active='true']")
      active?.scrollIntoView({ block: "nearest" })
    })
  },
})

function isCurrent(path: string): boolean {
  const normalized = route.path.replace(/\/$/, "") || "/"
  return normalized === path
}

function selectSection(section: "docs" | "recipes", moveFocus = false) {
  if (section !== activeSection.value) {
    activeSection.value = section
    if (isOpen.value && dialogEl.value?.open) {
      tabSwitchAnimated.value = true
      tabSwitchKey.value += 1
      if (bodyEl.value)
        bodyEl.value.scrollTop = 0
    }
  }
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

watch(() => route.path, (path) => {
  if (isOpen.value) {
    close()
  }
  else if (!dialogEl.value?.open) {
    activeSection.value = path.startsWith("/recipes") ? "recipes" : "docs"
  }
})
</script>

<template>
  <dialog
    ref="dialogEl"
    class="drawer-dialog"
    aria-label="Site navigation"
    data-mobile-drawer
    :data-state="dialogState"
    @cancel="handleCancel"
    @close="handleNativeForceClose"
    @click="handleBackdropClick"
  >
    <nav ref="sheetEl" class="drawer-sheet" aria-label="Mobile navigation">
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
        <div
          :key="tabSwitchKey"
          class="drawer-section"
          :data-tab-enter="tabSwitchAnimated ? 'true' : undefined"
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
      </div>

      <div class="drawer-foot">
        <button
          type="button"
          class="drawer-mode-btn"
          aria-label="Toggle Paper and Ink appearance"
          :aria-pressed="isDark"
          @click="toggle($event)"
        >
          <span class="appearance-icon-stack" aria-hidden="true">
            <Sun :size="16" class="appearance-icon appearance-icon--sun" aria-hidden="true" />
            <Moon :size="16" class="appearance-icon appearance-icon--moon" aria-hidden="true" />
          </span>
          <span class="only-paper">Paper · Light</span>
          <span class="only-ink">Ink · Dark</span>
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
  opacity: 0;
  transition: opacity var(--motion-duration-surface) var(--ease-standard);
}

.drawer-dialog[data-state="open"]::backdrop {
  opacity: 1;
}

.drawer-dialog[data-state="closing"]::backdrop {
  opacity: 0;
  transition: opacity var(--duration-normal) var(--ease-in-soft);
}

.drawer-sheet {
  height: 100%;
  background: var(--surface-canvas);
  border-right: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  opacity: 0;
  transform: translateX(-16px);
  transition:
    opacity var(--motion-duration-surface) var(--ease-standard),
    transform var(--motion-duration-enter) var(--ease-emphasized);
}

.drawer-dialog[data-state="open"] .drawer-sheet {
  opacity: 1;
  transform: translateX(0);
}

.drawer-dialog[data-state="closing"] .drawer-sheet {
  opacity: 0;
  transform: translateX(-4px);
  pointer-events: none;
  transition:
    opacity var(--duration-normal) var(--ease-in-soft),
    transform var(--duration-normal) var(--ease-in-soft);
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
  transition: color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .drawer-tab:hover {
    color: var(--text-primary);
  }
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

@keyframes drawer-tab-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes drawer-tab-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.drawer-section[data-tab-enter="true"] {
  animation: drawer-tab-in var(--motion-duration-surface) var(--ease-out-soft);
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
  transition:
    color var(--motion-duration-feedback) var(--ease-standard),
    background-color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .drawer-link:hover {
    color: var(--text-primary);
    background: var(--surface-panel);
  }
}

.drawer-link[data-active="true"] {
  background: var(--accent-soft);
  color: var(--text-accent);
  font-weight: var(--font-weight-medium);
}

.drawer-link:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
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
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

@media (hover: hover) {
  .drawer-mode-btn:hover {
    background: var(--surface-panel);
    color: var(--text-primary);
  }
}

.drawer-mode-btn:active {
  background: var(--surface-subtle);
  color: var(--text-primary);
}

.drawer-mode-btn:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.drawer-ver {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

@media (prefers-contrast: more) {
  .drawer-tab:focus-visible,
  .drawer-link:focus-visible,
  .drawer-mode-btn:focus-visible {
    outline-width: 3px;
    box-shadow: none;
  }
}

@media (forced-colors: active) {
  .drawer-tab[aria-selected="true"]::after {
    background: Highlight;
    forced-color-adjust: none;
  }

  .drawer-link[data-active="true"]:not(:focus-visible) {
    outline: 1px solid Highlight;
    outline-offset: -1px;
  }

  .drawer-tab:focus-visible,
  .drawer-link:focus-visible,
  .drawer-mode-btn:focus-visible {
    outline-color: Highlight;
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .drawer-dialog::backdrop,
  .drawer-dialog[data-state="open"]::backdrop,
  .drawer-dialog[data-state="closing"]::backdrop {
    transition: opacity var(--duration-fast) var(--ease-standard);
  }

  .drawer-sheet,
  .drawer-dialog[data-state="open"] .drawer-sheet,
  .drawer-dialog[data-state="closing"] .drawer-sheet {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }

  .drawer-section[data-tab-enter="true"] {
    animation: drawer-tab-fade var(--duration-fast) var(--ease-standard);
  }

  .drawer-tab,
  .drawer-link,
  .drawer-mode-btn {
    transition-duration: 0s;
  }
}
</style>
