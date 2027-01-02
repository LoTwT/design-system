<script setup lang="ts">
import type { Component } from "vue"
import { computed, defineAsyncComponent, nextTick, ref } from "vue"
import { copyTextToClipboard } from "~/utils/clipboard"

type RecipeName = "card" | "badge" | "button" | "field" | "selection" | "select" | "dialog" | "drawer" | "popover" | "menu" | "toast" | "tabs"
type SourceTab = "css" | "vue"

const props = defineProps<{
  name: RecipeName
}>()

interface RecipeEntry {
  component: Component
  loadRaw: () => Promise<{ default: string }>
  pureCss: boolean
  canvasStage?: boolean
  usesLucide?: boolean
  stateHint?: string
  stageNote?: string
}

const recipeRegistry: Record<RecipeName, RecipeEntry> = {
  card: {
    component: defineAsyncComponent(() => import("~/recipes/card/CardRecipe.vue")),
    loadRaw: () => import("~/recipes/card/CardRecipe.vue?raw"),
    pureCss: true,
    canvasStage: true,
  },
  badge: {
    component: defineAsyncComponent(() => import("~/recipes/badge/BadgeRecipe.vue")),
    loadRaw: () => import("~/recipes/badge/BadgeRecipe.vue?raw"),
    pureCss: true,
  },
  button: {
    component: defineAsyncComponent(() => import("~/recipes/button/ButtonRecipe.vue")),
    loadRaw: () => import("~/recipes/button/ButtonRecipe.vue?raw"),
    pureCss: false,
    stateHint: "Maps [data-pending] / [data-disabled] + tactile press and async state feedback",
    stageNote: "Press Publish release to preview pending and saved states.",
  },
  field: {
    component: defineAsyncComponent(() => import("~/recipes/field/FieldRecipe.vue")),
    loadRaw: () => import("~/recipes/field/FieldRecipe.vue?raw"),
    pureCss: false,
    stateHint: "340ms grid-template-rows error expand + opt-in submit-only ±3px field-nudge",
    stageNote: "Press Validate while invalid to trigger the ±3px submit nudge.",
  },
  selection: {
    component: defineAsyncComponent(() => import("~/recipes/selection/SelectionRecipe.vue")),
    loadRaw: () => import("~/recipes/selection/SelectionRecipe.vue?raw"),
    pureCss: false,
    stateHint: "Maps [data-checked] to --text-accent + morphing switch & SVG check stroke",
  },
  select: {
    component: defineAsyncComponent(() => import("~/recipes/select/SelectRecipe.vue")),
    loadRaw: () => import("~/recipes/select/SelectRecipe.vue?raw"),
    pureCss: false,
    usesLucide: true,
    stateHint: "Groups options on --surface-elevated with [data-highlighted] + --text-accent indicator",
    stageNote: "Open the listbox to test grouped options, disabled items, and keyboard navigation.",
  },
  dialog: {
    component: defineAsyncComponent(() => import("~/recipes/dialog/DialogRecipe.vue")),
    loadRaw: () => import("~/recipes/dialog/DialogRecipe.vue?raw"),
    pureCss: false,
    stateHint: "Uses --scrim + --border-default; [data-starting-style] / [data-ending-style] for transitions",
  },
  drawer: {
    component: defineAsyncComponent(() => import("~/recipes/drawer/DrawerRecipe.vue")),
    loadRaw: () => import("~/recipes/drawer/DrawerRecipe.vue?raw"),
    pureCss: false,
    usesLucide: true,
    stateHint: "Anchors to right edge with --scrim, --border-default, and scrollbar-thin",
  },
  popover: {
    component: defineAsyncComponent(() => import("~/recipes/popover/PopoverRecipe.vue")),
    loadRaw: () => import("~/recipes/popover/PopoverRecipe.vue?raw"),
    pureCss: false,
    usesLucide: true,
    stateHint: "Floating --surface-elevated over --border-default and --shadow-panel",
  },
  menu: {
    component: defineAsyncComponent(() => import("~/recipes/menu/MenuRecipe.vue")),
    loadRaw: () => import("~/recipes/menu/MenuRecipe.vue?raw"),
    pureCss: false,
    usesLucide: true,
    stateHint: "Pairs grouped commands, checkable items, shortcuts, and [data-destructive] roles",
    stageNote: "Toggle the checkbox item without closing, or select an action to update the status line.",
  },
  toast: {
    component: defineAsyncComponent(() => import("~/recipes/toast/ToastRecipe.vue")),
    loadRaw: () => import("~/recipes/toast/ToastRecipe.vue?raw"),
    pureCss: false,
    usesLucide: true,
    stateHint: "Stacks up to 3 live notifications at --z-toast with semantic --status-* roles",
    stageNote: "Queue notifications to inspect semantic borders, inline Undo actions, or press F6 then Escape to dismiss.",
  },
  tabs: {
    component: defineAsyncComponent(() => import("~/recipes/tabs/TabsRecipe.vue")),
    loadRaw: () => import("~/recipes/tabs/TabsRecipe.vue?raw"),
    pureCss: false,
    stateHint: "Styles [aria-selected='true'] + 260ms 6px vertical panel entrance",
  },
}

const entry = computed(() => recipeRegistry[props.name])
const activeTab = ref<SourceTab>("css")
const copyState = ref<"idle" | "copied" | "unavailable">("idle")
const cssTabEl = ref<HTMLButtonElement | null>(null)
const vueTabEl = ref<HTMLButtonElement | null>(null)
let resetTimer: ReturnType<typeof setTimeout> | undefined

const cssTabId = computed(() => `rs-tab-${props.name}-css`)
const vueTabId = computed(() => `rs-tab-${props.name}-vue`)
const panelId = computed(() => `rs-panel-${props.name}`)
const activeTabId = computed(() => (activeTab.value === "css" ? cssTabId.value : vueTabId.value))

function extractCssFromSfc(source: string): string {
  const match = source.match(/<style\b[^>]*>\n([\s\S]*?)\n<\/style>/)
  return match?.[1]?.trim() ?? source.trim()
}

const { data: highlighted } = await useAsyncData(
  `recipe-code-${props.name}`,
  async () => {
    if (import.meta.server) {
      const [{ default: raw }, { highlightCode }] = await Promise.all([
        recipeRegistry[props.name].loadRaw(),
        import("~/utils/shiki"),
      ])
      const cssSource = extractCssFromSfc(raw)
      const vueSource = raw.trim()
      const [cssHtml, vueHtml] = await Promise.all([
        highlightCode(cssSource, "css"),
        highlightCode(vueSource, "vue"),
      ])
      return { cssHtml, cssSource, vueHtml, vueSource }
    }
    return null
  },
)

const activeSource = computed(() => {
  if (!highlighted.value)
    return ""
  return activeTab.value === "css" ? highlighted.value.cssSource : highlighted.value.vueSource
})

const activeHtml = computed(() => {
  if (!highlighted.value)
    return null
  return activeTab.value === "css" ? highlighted.value.cssHtml : highlighted.value.vueHtml
})

const tabHint = computed(() => {
  if (activeTab.value === "css")
    return entry.value.stateHint ?? "Styling only · framework-agnostic"
  if (entry.value.pureCss)
    return "Copy-paste Vue SFC · zero JS dependencies"
  return entry.value.usesLucide
    ? "Copy-paste Vue SFC · @ui-sdk/vue + @lucide/vue"
    : "Copy-paste Vue SFC · explicit @ui-sdk/vue imports"
})

async function selectTab(next: SourceTab, focusButton = false) {
  activeTab.value = next
  if (focusButton) {
    await nextTick()
    ;(next === "css" ? cssTabEl.value : vueTabEl.value)?.focus()
  }
}

function handleTabKeydown(event: KeyboardEvent) {
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault()
    selectTab(activeTab.value === "css" ? "vue" : "css", true)
  }
  else if (event.key === "Home") {
    event.preventDefault()
    selectTab("css", true)
  }
  else if (event.key === "End") {
    event.preventDefault()
    selectTab("vue", true)
  }
}

async function handleCopy() {
  const ok = await copyTextToClipboard(activeSource.value)
  copyState.value = ok ? "copied" : "unavailable"
  if (resetTimer)
    clearTimeout(resetTimer)
  resetTimer = setTimeout(() => {
    copyState.value = "idle"
  }, 1500)
}
</script>

<template>
  <div class="rs-wrap" :data-recipe-showcase="name">
    <!-- Live preview stage (uses site-wide Paper / Ink appearance toggle in header) -->
    <section
      class="rs-stage"
      :class="{ 'rs-stage--canvas': entry.canvasStage }"
      :aria-label="`${name} live preview`"
    >
      <div class="rs-stage__canvas">
        <component :is="entry.component" />
        <p v-if="entry.stageNote" class="rs-stage__note">{{ entry.stageNote }}</p>
      </div>
    </section>

    <!-- Dual-tab source viewer (build-time Shiki highlighted, zero client Shiki) -->
    <section class="rs-code" aria-label="Recipe source code">
      <div class="rs-tabs-bar">
        <div class="rs-tablist" role="tablist" aria-label="Source view" @keydown="handleTabKeydown">
          <button
            :id="cssTabId"
            ref="cssTabEl"
            type="button"
            role="tab"
            class="rs-tab"
            :tabindex="activeTab === 'css' ? 0 : -1"
            :aria-selected="activeTab === 'css'"
            :aria-controls="panelId"
            :data-active="activeTab === 'css' ? 'true' : 'false'"
            @click="selectTab('css')"
          >
            Tokens &amp; CSS
          </button>
          <button
            :id="vueTabId"
            ref="vueTabEl"
            type="button"
            role="tab"
            class="rs-tab"
            :tabindex="activeTab === 'vue' ? 0 : -1"
            :aria-selected="activeTab === 'vue'"
            :aria-controls="panelId"
            :data-active="activeTab === 'vue' ? 'true' : 'false'"
            @click="selectTab('vue')"
          >
            {{ entry.pureCss ? "Vue SFC" : "Vue (@ui-sdk/vue)" }}
          </button>
        </div>
      </div>

      <div
        :id="panelId"
        role="tabpanel"
        :aria-labelledby="activeTabId"
        class="rs-code-surface"
      >
        <div class="rs-code-head">
          <span class="rs-hint">{{ tabHint }}</span>
          <button
            type="button"
            class="rs-copy"
            :aria-label="copyState === 'copied' ? 'Recipe code copied' : copyState === 'unavailable' ? 'Copy unavailable' : 'Copy recipe code'"
            @click="handleCopy"
          >
            {{ copyState === "copied" ? "Copied" : copyState === "unavailable" ? "Unavailable" : "Copy" }}
          </button>
          <span class="sr-only" aria-live="polite">
            {{ copyState === "copied" ? "Copied to clipboard" : copyState === "unavailable" ? "Copy unavailable" : "" }}
          </span>
        </div>

        <div
          v-if="activeHtml"
          class="rs-shiki"
          translate="no"
          v-html="activeHtml"
        />
        <pre v-else class="rs-pre" translate="no"><code>{{ activeSource }}</code></pre>
      </div>
    </section>
  </div>
</template>

<style scoped>
.rs-wrap {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin: 20px 0 32px;
}

.rs-stage {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-panel);
  color: var(--text-primary);
  overflow: hidden;
}

.rs-stage--canvas {
  background: var(--surface-canvas);
}

.rs-stage__canvas {
  padding: 28px 24px;
}

.rs-stage__note {
  margin: 16px 0 0 !important;
  font-size: 13px !important;
  line-height: 1.5 !important;
  color: var(--text-muted) !important;
}

.rs-code {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.rs-tabs-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.rs-tablist {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.rs-tab {
  position: relative;
  min-height: var(--touch-target-min);
  padding: 0 12px;
  border: 0;
  background: transparent;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--text-muted);
  cursor: pointer;
  touch-action: manipulation;
  transition: color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .rs-tab:hover {
    color: var(--text-primary);
  }
}

.rs-tab[data-active="true"] {
  color: var(--text-primary);
  font-weight: var(--font-weight-semibold);
}

.rs-tab[data-active="true"]::after {
  content: "";
  position: absolute;
  inset-inline: 0;
  bottom: -1px;
  height: 2px;
  background: var(--text-accent);
}

.rs-tab:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: -2px;
}

.rs-code-surface {
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-subtle);
  overflow: hidden;
}

.rs-code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 8px 8px 16px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-panel);
}

.rs-hint {
  flex: 1;
  min-width: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 1.5;
  color: var(--text-muted);
}

.rs-copy {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: 0 12px;
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  cursor: pointer;
  touch-action: manipulation;
  transition: color var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .rs-copy:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }
}

.rs-copy:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.rs-pre,
.rs-shiki :deep(pre) {
  margin: 0;
  padding: 20px;
  overflow-x: auto;
  max-height: 440px;
  background: transparent !important;
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.7;
  color: var(--reading-code-fg);
}

.rs-shiki :deep(code) {
  padding: 0;
  background: transparent;
  font-family: inherit;
  font-size: inherit;
  color: inherit;
}

@media (max-width: 639px) {
  .rs-stage__canvas {
    padding: 20px 16px;
  }

  .rs-code-head {
    padding: 6px 8px 6px 12px;
  }

  .rs-pre,
  .rs-shiki :deep(pre) {
    padding: 16px;
  }
}

@media (prefers-contrast: more) {
  .rs-tab:focus-visible,
  .rs-copy:focus-visible {
    outline-width: 3px;
    box-shadow: none;
  }
}

@media (forced-colors: active) {
  .rs-tab:focus-visible,
  .rs-copy:focus-visible {
    outline-color: Highlight;
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rs-tab,
  .rs-copy {
    transition-duration: 0s;
  }
}
</style>
