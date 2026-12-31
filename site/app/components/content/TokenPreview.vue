<script setup lang="ts">
import { computed } from "vue"
import borderCss from "../../../../packages/theme/src/foundation/border.css?raw"
import radiusCss from "../../../../packages/theme/src/foundation/radius.css?raw"
import shadowCss from "../../../../packages/theme/src/foundation/shadow.css?raw"
import sizingCss from "../../../../packages/theme/src/foundation/sizing.css?raw"
import spacingCss from "../../../../packages/theme/src/foundation/spacing.css?raw"
import { byPrefix, parseTokens } from "./token-utils"

const props = defineProps<{
  source: "spacing" | "sizing" | "radius" | "shadow" | "border" | "scrim"
  prefix?: string
  preview: "spacing" | "sizing" | "radius" | "shadow" | "border" | "scrim"
}>()

const sources: Record<string, string> = {
  spacing: spacingCss,
  sizing: sizingCss,
  radius: radiusCss,
  shadow: shadowCss,
  border: borderCss,
  scrim: "",
}

const tokens = computed(() => {
  const css = sources[props.source] ?? ""
  const parsed = parseTokens(css)
  return props.prefix ? byPrefix(parsed, props.prefix) : parsed
})

const sizingGroups = computed(() => {
  const all = parseTokens(sizingCss)
  return [
    { title: "Icons", items: all.filter(t => t.name.startsWith("size-icon-")) },
    { title: "Controls", items: all.filter(t => t.name.startsWith("size-control-")) },
    { title: "Avatars", items: all.filter(t => t.name.startsWith("size-avatar-")) },
  ]
})

const shadowNotes: Record<string, string> = {
  "shadow-card": "Mode-aware: resting lift in Paper; flattens to --shadow-none in Ink.",
  "shadow-panel": "Mode-aware: popovers and dialogs in Paper; flattens to --shadow-none in Ink.",
  "shadow-focus": "Mode-aware: outer focus halo on neutral surfaces.",
  "shadow-2xs": "Static scale: ultra-light 1px hairline lift; does not auto-flatten in Ink.",
  "shadow-xs": "Static scale: minimal soft lift; does not auto-flatten in Ink.",
  "shadow-sm": "Static scale: subtle ambient shadow; does not auto-flatten in Ink.",
  "shadow-md": "Static scale: medium elevation; does not auto-flatten in Ink.",
  "shadow-lg": "Static scale: physical ambient scale; does not auto-flatten in Ink.",
  "shadow-xl": "Static scale: deep elevation for oversized floating sheets; Paper only.",
  "shadow-2xl": "Static scale: maximum ambient elevation; use sparingly on Paper only.",
  "shadow-none": "Explicit zero shadow used by Ink card and panel roles.",
}

const borderNotes: Record<string, string> = {
  "border-width-hairline": "0.5px hairline divider for high-DPI displays.",
  "border-width-thin": "1px base hairline stroke across cards, rules, and controls.",
  "border-width-medium": "1.5px medium stroke for active emphasis.",
  "border-width-thick": "2px thick stroke for focus outlines and strong indicators.",
  "border-width-heavy": "3px heavy stroke for high-contrast focus and strong boundaries.",
  "border-width-surface": "Maps to thin (1px) for cards and panels.",
  "border-width-control": "Maps to thin (1px); pair with --border-strong (>= 3:1) on inputs.",
}

function barWidth(value: string): string {
  if (value === "0" || value === "0rem")
    return "2px"
  if (value.endsWith("px"))
    return value
  const rem = Number.parseFloat(value)
  if (!Number.isFinite(rem))
    return "16px"
  return `${Math.min(320, Math.max(4, Math.round(rem * 16)))}px`
}
</script>

<template>
  <div class="tp-wrap">
    <!-- Spacing open hairline rows with --text-accent bars -->
    <div v-if="preview === 'spacing'" class="sp-list">
      <div v-for="token in tokens" :key="token.name" class="sp-row">
        <span class="sp-tok" translate="no">--{{ token.name }}</span>
        <span class="sp-val" translate="no">{{ token.value }}</span>
        <div class="sp-bar" :style="{ width: barWidth(token.value) }" />
      </div>
    </div>

    <!-- Sizing 3-col cards + Key layout constraints -->
    <template v-else-if="preview === 'sizing'">
      <div class="three-grid">
        <div v-for="group in sizingGroups" :key="group.title" class="panel-card">
          <div class="panel-card__title">{{ group.title }}</div>
          <div class="sz-list" translate="no">
            <div v-for="item in group.items" :key="item.name">
              --{{ item.name }}: {{ item.value }}
            </div>
          </div>
        </div>
      </div>

      <div class="three-grid mt-6">
        <div class="panel-card">
          <span class="m-tok" translate="no">--reading-measure</span>
          <span class="m-val">65ch</span>
          <span class="m-desc">Line length for Source Sans 3 and WenKai reading prose.</span>
        </div>
        <div class="panel-card">
          <span class="m-tok" translate="no">--touch-target-min</span>
          <span class="m-val">44px</span>
          <span class="m-desc">Minimum 2.75rem hit area for interactive controls.</span>
        </div>
        <div class="panel-card">
          <span class="m-tok">Docs shell</span>
          <span class="m-val">1200px</span>
          <span class="m-desc">Centered layout with 240px left sidebar.</span>
        </div>
      </div>
    </template>

    <!-- Radius open boxes -->
    <div v-else-if="preview === 'radius'" class="radii-grid">
      <div v-for="token in tokens" :key="token.name" class="r-item">
        <div class="r-box" :style="{ borderRadius: `var(--${token.name})` }" />
        <span class="r-tok" translate="no">--{{ token.name }}</span>
        <span class="r-val" translate="no">{{ token.value }}</span>
      </div>
    </div>

    <!-- Shadows 3-col mode-aware & static -->
    <div v-else-if="preview === 'shadow'" class="three-grid">
      <div
        v-for="token in tokens"
        :key="token.name"
        class="sh-card"
        :style="{ boxShadow: `var(--${token.name})` }"
      >
        <span class="sh-tok" translate="no">--{{ token.name }}</span>
        <span class="sh-note">{{ shadowNotes[token.name] ?? token.value }}</span>
      </div>
    </div>

    <!-- Border widths 3-col -->
    <div v-else-if="preview === 'border'" class="three-grid">
      <div
        v-for="token in tokens"
        :key="token.name"
        class="bd-card"
        :style="{ borderWidth: `var(--${token.name})` }"
      >
        <span class="sh-tok" translate="no">--{{ token.name }}</span>
        <span class="sh-note">{{ borderNotes[token.name] ?? token.value }}</span>
      </div>
    </div>

    <!-- Backdrop scrim live stage -->
    <div v-else-if="preview === 'scrim'" class="scrim-stage">
      <div class="scrim-dialog" translate="no">Dialog elevated over var(--scrim)</div>
    </div>
  </div>
</template>

<style scoped>
.tp-wrap {
  margin: 16px 0 28px;
}

.sp-list {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--border-subtle);
}

.sp-row {
  display: grid;
  grid-template-columns: 160px 104px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--border-subtle);
}

.sp-tok {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-primary);
}

.sp-val {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.sp-bar {
  height: 12px;
  max-width: 100%;
  border-radius: var(--radius-sm);
  background: var(--text-accent);
}

.three-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.panel-card {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.panel-card__title {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.sz-list {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 1.8;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.m-tok {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-accent);
}

.m-val {
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.m-desc {
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-secondary);
}

.radii-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.r-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.r-box {
  height: 72px;
  background: var(--surface-panel);
  border: 1.5px solid var(--border-strong);
}

.r-tok {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.r-val {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.sh-card {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-elevated);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bd-card {
  border-radius: var(--radius-card);
  border-style: solid;
  border-color: var(--border-strong);
  background: var(--surface-panel);
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sh-tok {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-primary);
}

.sh-note {
  font-size: var(--text-xs);
  color: var(--text-muted);
  line-height: 1.55;
}

.scrim-stage {
  position: relative;
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  height: 144px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.scrim-stage::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--scrim);
}

.scrim-dialog {
  position: relative;
  z-index: 1;
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  padding: 16px 20px;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-primary);
}

@media (max-width: 899px) {
  .three-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .radii-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .sp-row {
    grid-template-columns: 128px 72px minmax(0, 1fr);
    gap: 10px;
  }

  .three-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .radii-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
