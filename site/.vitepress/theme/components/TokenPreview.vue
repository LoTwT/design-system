<script setup lang="ts">
import { computed } from "vue"
import borderCss from "../../../../packages/theme/src/foundation/border.css?raw"
import motionCss from "../../../../packages/theme/src/foundation/motion.css?raw"
import radiusCss from "../../../../packages/theme/src/foundation/radius.css?raw"
import shadowCss from "../../../../packages/theme/src/foundation/shadow.css?raw"
import sizingCss from "../../../../packages/theme/src/foundation/sizing.css?raw"
import spacingCss from "../../../../packages/theme/src/foundation/spacing.css?raw"
import transitionsCss from "../../../../packages/theme/src/layers/transitions.css?raw"
import { byPrefix, parseTokens } from "./token-utils"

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

const tokens = computed(() => byPrefix(parseTokens(cssBySource[props.source]), props.prefix))
</script>

<template>
  <section class="token-section">
    <div :class="layout === 'grid' ? 'token-preview-grid' : 'grid gap-3'">
      <article
        v-for="token in tokens"
        :key="token.name"
        class="token-card min-w-0"
        :class="layout === 'grid' ? 'token-preview-card' : 'grid items-center gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_10rem]'"
      >
        <div
          v-if="layout === 'grid'"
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
            class="h-12 w-20 border border-[var(--text-accent)] bg-[var(--accent-primary)]"
            :style="{ borderRadius: `var(--${token.name})` }"
          />
          <div
            v-else-if="preview === 'shadow'"
            class="h-12 w-24 rounded-control border border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
            :style="{ boxShadow: `var(--${token.name})` }"
          />
          <div
            v-else-if="preview === 'border'"
            class="h-12 w-24 rounded-control bg-[var(--surface-elevated)]"
            :style="{ borderWidth: `var(--${token.name})`, borderStyle: 'solid', borderColor: 'var(--text-accent)' }"
          />
          <div
            v-else-if="preview === 'motion'"
            class="motion-demo w-full"
          >
            <span
              class="motion-demo__bar"
              :style="{ transitionDuration: `var(--${token.name})` }"
            />
          </div>
          <div
            v-else-if="source === 'transitions'"
            class="transition-demo w-full"
            :style="{ transition: `var(--${token.name})` }"
          >
            <span class="transition-demo__dot" />
          </div>
          <div v-else class="token-value" translate="no">{{ token.value }}</div>
        </div>

        <div class="min-w-0">
          <div class="token-label" translate="no">--{{ token.name }}</div>
          <div class="token-value" translate="no">{{ token.value }}</div>
        </div>

        <div
          v-if="layout !== 'grid'"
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
.token-preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
  gap: var(--spacing-3);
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
  min-height: 4.5rem;
  padding: var(--spacing-3);
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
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

@media (prefers-reduced-motion: reduce) {
  .motion-demo__bar,
  .transition-demo,
  .transition-demo__dot {
    transition: none !important;
  }
}
</style>
