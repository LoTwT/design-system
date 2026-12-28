<script setup lang="ts">
import { computed } from "vue"
import borderCss from "../../../../packages/theme/src/foundation/border.css?raw"
import motionCss from "../../../../packages/theme/src/foundation/motion.css?raw"
import radiusCss from "../../../../packages/theme/src/foundation/radius.css?raw"
import shadowCss from "../../../../packages/theme/src/foundation/shadow.css?raw"
import sizingCss from "../../../../packages/theme/src/foundation/sizing.css?raw"
import spacingCss from "../../../../packages/theme/src/foundation/spacing.css?raw"
import transitionsCss from "../../../../packages/theme/src/layers/transitions.css?raw"
import { type Token, byPrefix, parseTokens } from "./token-utils"

const props = withDefaults(
  defineProps<{
    source: "spacing" | "sizing" | "radius" | "shadow" | "border" | "motion" | "transitions"
    prefix: string
    preview?: "spacing" | "radius" | "shadow" | "border" | "motion" | "plain"
    layout?: "list" | "grid"
  }>(),
  {
    preview: "plain",
    layout: "list",
  },
)

const cssBySource = {
  border: borderCss,
  motion: motionCss,
  radius: radiusCss,
  shadow: shadowCss,
  sizing: sizingCss,
  spacing: spacingCss,
  transitions: transitionsCss,
}

const radiusSubtitles: Record<string, string> = {
  "radius-none": "0px",
  "radius-xs": "2px · micro",
  "radius-sm": "4px (0.25rem)",
  "radius-md": "8px (0.5rem)",
  "radius-lg": "12px (0.75rem)",
  "radius-xl": "16px (1rem)",
  "radius-2xl": "24px (1.5rem)",
  "radius-full": "9999px · pill",
  "radius-card": "12px · card",
  "radius-control": "8px · control",
}

const shadowSubtitles: Record<string, string> = {
  "shadow-card": "var(--shadow-sm) · flat in Ink",
  "shadow-panel": "var(--shadow-md) · flat in Ink",
  "shadow-focus": "Mode-aware focus halo",
  "shadow-none": "Flat / Ink reset",
  "shadow-2xs": "Subtle hairline lift",
  "shadow-xs": "Micro control depth",
  "shadow-sm": "Resting elevation",
  "shadow-md": "Hover & popover",
  "shadow-lg": "Dialog & drawer",
  "shadow-xl": "Floating sheet",
  "shadow-2xl": "Modal peak depth",
}

const borderSubtitles: Record<string, string> = {
  "border-width-hairline": "0.5px · divider",
  "border-width-thin": "1px · default",
  "border-width-medium": "1.5px · emphasis",
  "border-width-thick": "2px · focus ring",
  "border-width-heavy": "3px · high contrast",
  "border-width-surface": "1px · var(--border-width-thin)",
  "border-width-control": "1px · var(--border-width-thin)",
}

const semanticShadowNames = new Set(["shadow-card", "shadow-panel", "shadow-focus"])
const roleBorderNames = new Set(["border-width-surface", "border-width-control"])

const tokens = computed(() => byPrefix(parseTokens(cssBySource[props.source]), props.prefix))

interface TokenGroup {
  key: string
  heading?: string
  gridClass: string
  items: Token[]
}

const groupedGrid = computed<TokenGroup[]>(() => {
  if (props.preview === "radius") {
    return [{ key: "radius", gridClass: "tp-grid tp-grid--5", items: tokens.value }]
  }
  if (props.preview === "shadow") {
    const semantic = tokens.value.filter(token => semanticShadowNames.has(token.name))
    const physical = tokens.value.filter(token => !semanticShadowNames.has(token.name))
    return [
      { key: "shadow-semantic", heading: "Runtime semantic roles", gridClass: "tp-grid tp-grid--3", items: semantic },
      { key: "shadow-physical", heading: "Physical elevation scale", gridClass: "tp-grid tp-grid--4", items: physical },
    ]
  }
  if (props.preview === "border") {
    const physical = tokens.value.filter(token => !roleBorderNames.has(token.name))
    const roles = tokens.value.filter(token => roleBorderNames.has(token.name))
    return [
      { key: "border-physical", heading: "Physical stroke widths", gridClass: "tp-grid tp-grid--5", items: physical },
      { key: "border-roles", heading: "Structure roles", gridClass: "tp-grid tp-grid--2", items: roles },
    ]
  }
  return [{ key: "default", gridClass: "tp-grid tp-grid--auto", items: tokens.value }]
})

function cardSubtitle(token: Token): string {
  if (props.preview === "radius")
    return radiusSubtitles[token.name] ?? token.value
  if (props.preview === "shadow")
    return shadowSubtitles[token.name] ?? token.value
  if (props.preview === "border")
    return borderSubtitles[token.name] ?? token.value
  return token.value
}
</script>

<template>
  <section class="token-section">
    <div v-if="layout === 'grid'" class="tp-groups">
      <div v-for="group in groupedGrid" :key="group.key" class="tp-group">
        <p v-if="group.heading" class="tp-group__heading">{{ group.heading }}</p>
        <div :class="group.gridClass">
          <article
            v-for="token in group.items"
            :key="token.name"
            class="token-card min-w-0 token-preview-card"
            :title="token.value"
          >
            <div
              class="token-preview-stage"
              :style="{ backgroundColor: preview === 'shadow' ? 'var(--surface-canvas)' : 'var(--surface-subtle)' }"
            >
              <div
                v-if="preview === 'spacing'"
                class="h-6 rounded-sm bg-[var(--accent-primary)]"
                :style="{ width: `var(--${token.name})` }"
              />
              <div
                v-else-if="preview === 'radius'"
                class="h-12 w-16 border border-[var(--text-accent)] bg-[var(--accent-primary)]"
                :style="{ borderRadius: `var(--${token.name})` }"
              />
              <div
                v-else-if="preview === 'shadow'"
                class="h-12 w-24 rounded-control border border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
                :style="{ boxShadow: `var(--${token.name})` }"
              />
              <div
                v-else-if="preview === 'border'"
                class="h-12 w-20 rounded-control bg-[var(--surface-elevated)]"
                :style="{ borderWidth: `var(--${token.name})`, borderStyle: 'solid', borderColor: 'var(--text-accent)' }"
              />
              <div v-else class="token-value" translate="no">{{ token.value }}</div>
            </div>

            <div class="min-w-0">
              <div class="token-label" translate="no">--{{ token.name }}</div>
              <div class="token-value tp-sub" :title="token.value">{{ cardSubtitle(token) }}</div>
            </div>
          </article>
        </div>
      </div>
    </div>

    <div v-else class="grid gap-3">
      <article
        v-for="token in tokens"
        :key="token.name"
        class="token-card grid items-center gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_10rem]"
      >
        <div>
          <div class="token-label" translate="no">--{{ token.name }}</div>
          <div class="token-value" translate="no">{{ token.value }}</div>
        </div>

        <div
          class="min-h-16 rounded-control p-3"
          :style="{ backgroundColor: preview === 'shadow' ? 'var(--surface-canvas)' : 'var(--surface-subtle)' }"
        >
          <div
            v-if="preview === 'spacing'"
            class="h-6 rounded-sm bg-[var(--accent-primary)]"
            :style="{ width: `var(--${token.name})` }"
          />
          <div
            v-else-if="preview === 'radius'"
            class="h-12 bg-[var(--accent-primary)]"
            :style="{ borderRadius: `var(--${token.name})` }"
          />
          <div
            v-else-if="preview === 'shadow'"
            class="h-12 rounded-control bg-[var(--surface-elevated)]"
            :style="{ boxShadow: `var(--${token.name})` }"
          />
          <div
            v-else-if="preview === 'border'"
            class="h-12 rounded-control bg-[var(--surface-elevated)]"
            :style="{ borderWidth: `var(--${token.name})`, borderStyle: 'solid', borderColor: 'var(--text-accent)' }"
          />
          <div
            v-else-if="preview === 'motion'"
            class="motion-demo"
          >
            <span
              class="motion-demo__bar"
              :style="{ transitionDuration: `var(--${token.name})` }"
            />
          </div>
          <div
            v-else-if="source === 'transitions'"
            class="transition-demo"
            :style="{ transition: `var(--${token.name})` }"
          >
            <span class="transition-demo__dot" />
          </div>
          <div v-else class="token-value" translate="no">{{ token.value }}</div>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.tp-groups {
  display: grid;
  gap: var(--spacing-5);
}

.tp-group {
  display: grid;
  gap: var(--spacing-2);
}

.tp-group__heading {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.tp-grid {
  display: grid;
  gap: var(--spacing-3);
}

.tp-grid--5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.tp-grid--4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.tp-grid--3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.tp-grid--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.tp-grid--auto {
  grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
}

.token-preview-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-3);
}

.token-preview-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 4.25rem;
  padding: var(--spacing-3);
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
}

.tp-sub {
  margin-top: 0.125rem;
}

.motion-demo {
  display: flex;
  align-items: center;
  height: 3rem;
  padding-inline: var(--spacing-3);
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
}

.motion-demo__bar {
  display: block;
  width: 62%;
  height: var(--spacing-4);
  border-radius: var(--radius-full);
  background: var(--accent-primary);
  transform: translateX(0) scaleX(0.55);
  transform-origin: left center;
  transition-property: transform, opacity;
  transition-timing-function: var(--ease-standard);
  transition-duration: inherit;
}

.motion-demo:hover .motion-demo__bar {
  opacity: var(--opacity-emphasis);
  transform: translateX(1.5rem) scaleX(1);
}

.transition-demo {
  display: flex;
  align-items: center;
  height: 3rem;
  padding-inline: var(--spacing-3);
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  box-shadow: var(--shadow-xs);
}

.transition-demo__dot {
  width: var(--spacing-3);
  height: var(--spacing-3);
  border-radius: var(--radius-full);
  background: var(--accent-primary);
  opacity: var(--opacity-subtle);
  transform: translateX(0) scale(1);
  transition: inherit;
}

.transition-demo:hover {
  background: var(--accent-primary);
  box-shadow: var(--shadow-md);
}

.transition-demo:hover .transition-demo__dot {
  background: var(--text-inverse);
  opacity: 1;
  transform: translateX(2rem) scale(1.2);
}

@media (max-width: 767px) {
  .tp-grid--5,
  .tp-grid--4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .tp-grid--3 {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 479px) {
  .tp-grid--2 {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 359px) {
  .tp-grid--5,
  .tp-grid--4 {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .motion-demo__bar,
  .transition-demo,
  .transition-demo__dot {
    transition: none !important;
  }
}
</style>
