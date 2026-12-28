<script setup lang="ts">
import { Moon, Sun, X } from "@lucide/vue"
import { nextTick, ref, watch } from "vue"
import { mobileDrawerGroups } from "~/utils/navigation"

const route = useRoute()
const config = useRuntimeConfig()
const { isDark, toggle } = useAppearance()
const { isOpen, close } = useMobileDrawer()

const dialogEl = ref<HTMLDialogElement | null>(null)
const bodyEl = ref<HTMLDivElement | null>(null)

function isCurrent(path: string): boolean {
  const normalized = route.path.replace(/\/$/, "") || "/"
  return normalized === path
}

watch(isOpen, async (val) => {
  const dialog = dialogEl.value
  if (!dialog)
    return
  if (val) {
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

watch(() => route.path, () => {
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

      <div ref="bodyEl" class="drawer-body scrollbar-thin">
        <div v-for="group in mobileDrawerGroups" :key="group.label" class="nav-group">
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
