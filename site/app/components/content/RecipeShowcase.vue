<script setup lang="ts">
import { computed, ref } from "vue"
import BadgeRecipe from "~/recipes/badge/BadgeRecipe.vue"
import badgeRaw from "~/recipes/badge/BadgeRecipe.vue?raw"
import ButtonRecipe from "~/recipes/button/ButtonRecipe.vue"
import buttonRaw from "~/recipes/button/ButtonRecipe.vue?raw"
import CardRecipe from "~/recipes/card/CardRecipe.vue"
import cardRaw from "~/recipes/card/CardRecipe.vue?raw"
import DialogRecipe from "~/recipes/dialog/DialogRecipe.vue"
import dialogRaw from "~/recipes/dialog/DialogRecipe.vue?raw"
import DrawerRecipe from "~/recipes/drawer/DrawerRecipe.vue"
import drawerRaw from "~/recipes/drawer/DrawerRecipe.vue?raw"
import FieldRecipe from "~/recipes/field/FieldRecipe.vue"
import fieldRaw from "~/recipes/field/FieldRecipe.vue?raw"
import PopoverRecipe from "~/recipes/popover/PopoverRecipe.vue"
import popoverRaw from "~/recipes/popover/PopoverRecipe.vue?raw"
import SelectionRecipe from "~/recipes/selection/SelectionRecipe.vue"
import selectionRaw from "~/recipes/selection/SelectionRecipe.vue?raw"
import TabsRecipe from "~/recipes/tabs/TabsRecipe.vue"
import tabsRaw from "~/recipes/tabs/TabsRecipe.vue?raw"
import { copyTextToClipboard } from "~/utils/clipboard"

type RecipeName = "card" | "badge" | "button" | "field" | "selection" | "dialog" | "drawer" | "popover" | "tabs"

const props = defineProps<{
  name: RecipeName
}>()

const recipeRegistry: Record<RecipeName, {
  component: unknown
  raw: string
  pureCss: boolean
  usesPortal: boolean
  stateHint?: string
}> = {
  card: { component: CardRecipe, raw: cardRaw, pureCss: true, usesPortal: false },
  badge: { component: BadgeRecipe, raw: badgeRaw, pureCss: true, usesPortal: false },
  button: { component: ButtonRecipe, raw: buttonRaw, pureCss: false, usesPortal: false, stateHint: "Maps [data-pending] / [data-disabled] to your headless library" },
  field: { component: FieldRecipe, raw: fieldRaw, pureCss: false, usesPortal: false, stateHint: "Styles standard [aria-invalid='true'] and [data-invalid]" },
  selection: { component: SelectionRecipe, raw: selectionRaw, pureCss: false, usesPortal: false, stateHint: "Maps [data-checked] (or [aria-checked='true']) to --text-accent" },
  dialog: { component: DialogRecipe, raw: dialogRaw, pureCss: false, usesPortal: true, stateHint: "Uses --scrim + --border-default; [data-starting-style] / [data-ending-style] for transitions" },
  drawer: { component: DrawerRecipe, raw: drawerRaw, pureCss: false, usesPortal: true, stateHint: "Anchors to right edge with --scrim, --border-default, and scrollbar-thin" },
  popover: { component: PopoverRecipe, raw: popoverRaw, pureCss: false, usesPortal: true, stateHint: "Floating --surface-elevated over --border-default and --shadow-panel" },
  tabs: { component: TabsRecipe, raw: tabsRaw, pureCss: false, usesPortal: false, stateHint: "Styles standard [aria-selected='true'] and [data-selected]" },
}

const entry = computed(() => recipeRegistry[props.name])
const activeTab = ref<"css" | "vue">("css")
const stageMode = ref<"inherit" | "paper" | "ink">("inherit")
const copyState = ref<"idle" | "copied" | "unavailable">("idle")
let resetTimer: ReturnType<typeof setTimeout> | undefined

function extractCssFromSfc(source: string): string {
  const match = source.match(/<style\b[^>]*>\n([\s\S]*?)\n<\/style>/)
  return match?.[1]?.trim() ?? source.trim()
}

const cssSource = computed(() => extractCssFromSfc(entry.value.raw))
const vueSource = computed(() => entry.value.raw.trim())

const { data: highlighted } = await useAsyncData(
  `recipe-code-${props.name}`,
  async () => {
    if (import.meta.server) {
      const { highlightCode } = await import("~/utils/shiki")
      const [cssHtml, vueHtml] = await Promise.all([
        highlightCode(cssSource.value, "css"),
        highlightCode(vueSource.value, "vue"),
      ])
      return { cssHtml, vueHtml }
    }
    return null
  },
)

const activeSource = computed(() => (activeTab.value === "css" ? cssSource.value : vueSource.value))
const activeHtml = computed(() => {
  if (!highlighted.value)
    return null
  return activeTab.value === "css" ? highlighted.value.cssHtml : highlighted.value.vueHtml
})

const tabHint = computed(() => {
  if (activeTab.value === "css")
    return entry.value.stateHint ?? "Styling only · framework-agnostic"
  return entry.value.pureCss
    ? "Copy-paste Vue SFC · zero JS dependencies"
    : "Copy-paste Vue SFC · explicit @ui-sdk/vue imports"
})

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
    <!-- Live preview stage -->
    <section
      class="rs-stage"
      :class="{ dark: stageMode === 'ink' }"
      :data-preview="stageMode === 'paper' ? 'paper' : undefined"
      :aria-label="`${name} live preview`"
    >
      <div v-if="!entry.usesPortal" class="rs-stage__bar">
        <span class="rs-stage__label">Live preview</span>
        <div class="rs-mode-group" role="group" aria-label="Preview appearance">
          <button
            type="button"
            class="rs-mode-btn"
            :aria-pressed="stageMode === 'inherit'"
            @click="stageMode = 'inherit'"
          >
            Auto
          </button>
          <button
            type="button"
            class="rs-mode-btn"
            :aria-pressed="stageMode === 'paper'"
            @click="stageMode = 'paper'"
          >
            Paper
          </button>
          <button
            type="button"
            class="rs-mode-btn"
            :aria-pressed="stageMode === 'ink'"
            @click="stageMode = 'ink'"
          >
            Ink
          </button>
        </div>
      </div>

      <div class="rs-stage__canvas">
        <component :is="entry.component" />
      </div>
    </section>

    <!-- Dual-tab source viewer (build-time Shiki highlighted, zero client Shiki) -->
    <section class="rs-code" aria-label="Recipe source code">
      <div class="rs-tabs-bar">
        <div class="rs-tablist" role="tablist" aria-label="Source view">
          <button
            type="button"
            role="tab"
            class="rs-tab"
            :aria-selected="activeTab === 'css'"
            :data-active="activeTab === 'css' ? 'true' : 'false'"
            @click="activeTab = 'css'"
          >
            Tokens &amp; CSS
          </button>
          <button
            type="button"
            role="tab"
            class="rs-tab"
            :aria-selected="activeTab === 'vue'"
            :data-active="activeTab === 'vue' ? 'true' : 'false'"
            @click="activeTab = 'vue'"
          >
            {{ entry.pureCss ? "Vue SFC" : "Vue (@ui-sdk/vue)" }}
          </button>
        </div>
        <span class="rs-hint">{{ tabHint }}</span>
      </div>

      <div class="rs-code-surface">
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
  background: var(--surface-canvas);
  color: var(--text-primary);
  overflow: hidden;
}

.rs-stage__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-panel);
}

.rs-stage__label {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.rs-mode-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.rs-mode-btn {
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: 0 10px;
  border-radius: var(--radius-sm);
  border: var(--border-width-surface) solid transparent;
  background: transparent;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  cursor: pointer;
  touch-action: manipulation;
}

.rs-mode-btn[aria-pressed="true"] {
  border-color: var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-primary);
}

.rs-mode-btn:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.rs-stage__canvas {
  padding: 28px 24px;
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
  flex-wrap: wrap;
  border-bottom: 1px solid var(--border-subtle);
}

.rs-tablist {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.rs-tab {
  min-height: var(--touch-target-min);
  padding: 0 12px;
  margin-bottom: -1px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--text-muted);
  cursor: pointer;
  touch-action: manipulation;
}

.rs-tab:hover {
  color: var(--text-primary);
}

.rs-tab[data-active="true"] {
  border-bottom-color: var(--text-accent);
  color: var(--text-primary);
  font-weight: var(--font-weight-semibold);
}

.rs-tab:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: -2px;
}

.rs-hint {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  padding-bottom: 6px;
}

.rs-code-surface {
  position: relative;
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-subtle);
  overflow: hidden;
}

.rs-copy {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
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
  opacity: 0;
  touch-action: manipulation;
  transition: opacity var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
}

.rs-code-surface:hover .rs-copy,
.rs-code-surface:focus-within .rs-copy,
.rs-copy:focus-visible {
  opacity: 1;
}

.rs-copy:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.rs-copy:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.rs-pre,
.rs-shiki :deep(pre) {
  margin: 0;
  padding: 18px 76px 18px 22px;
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

@media (hover: none) {
  .rs-copy {
    opacity: 1;
  }
}

@media (max-width: 639px) {
  .rs-stage__canvas {
    padding: 20px 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rs-copy {
    transition-duration: 0s;
  }
}
</style>
