<script setup lang="ts">
import { computed } from "vue"
import typographyCss from "../../../../packages/theme/src/foundation/typography.css?raw"
import { parseTokens } from "./token-utils"

const sampleCopy: Record<string, { text: string, family: string, weight?: number }> = {
  "text-7xl": { text: "Paper & Ink", family: "var(--font-display)", weight: 600 },
  "text-6xl": { text: "Paper & Ink", family: "var(--font-display)", weight: 600 },
  "text-5xl": { text: "Paper & Ink", family: "var(--font-display)", weight: 600 },
  "text-4xl": { text: "Editorial display", family: "var(--font-display)", weight: 600 },
  "text-3xl": { text: "Section heading", family: "var(--font-display)", weight: 600 },
  "text-2xl": { text: "Subheading hierarchy", family: "var(--font-display)", weight: 600 },
  "text-xl": { text: "Card title and subheading", family: "var(--font-display)", weight: 600 },
  "text-lg": { text: "Reading body (--reading-font-size + --leading-reading)", family: "var(--font-reading)" },
  "text-md": { text: "Intermediate UI body step (1.0625rem / 1.625rem)", family: "var(--font-sans)" },
  "text-base": { text: "Default UI body prose and control labels", family: "var(--font-sans)" },
  "text-sm": { text: "Secondary descriptions, navigation links, buttons", family: "var(--font-sans)" },
  "text-xs": { text: "TABULAR METADATA · #C7B6F5 · 120MS", family: "var(--font-mono)" },
  "text-2xs": { text: "RESTRICTED MICRO LABEL (10PX)", family: "var(--font-mono)" },
}

const textTokens = computed(() => {
  const tokens = parseTokens(typographyCss)
  const lineHeights = new Map(
    tokens
      .filter(token => token.name.endsWith("--line-height"))
      .map(token => [token.name.replace("--line-height", ""), token.value]),
  )

  return tokens
    .filter(token => token.name.startsWith("text-") && !token.name.endsWith("--line-height"))
    .reverse()
    .map((token) => {
      const meta = sampleCopy[token.name] ?? { text: "Ayingott Design System", family: "var(--font-sans)" }
      return {
        ...token,
        lineHeight: lineHeights.get(token.name) ?? "normal",
        sample: meta.text,
        family: meta.family,
        weight: meta.weight ?? 400,
      }
    })
})
</script>

<template>
  <div class="scale-wrap">
    <div class="scale-list">
      <div v-for="token in textTokens" :key="token.name" class="scale-row">
        <span class="scale-tok" translate="no">--{{ token.name }}</span>
        <span class="scale-spec" translate="no">{{ token.value }} / {{ token.lineHeight }}</span>
        <span
          class="scale-sample"
          :style="{
            fontFamily: token.family,
            fontSize: `var(--${token.name})`,
            lineHeight: token.lineHeight,
            fontWeight: token.weight,
          }"
        >{{ token.sample }}</span>
      </div>
    </div>

    <div class="reading-block">
      <div class="reading-head">
        <h3>Reading layer specimen</h3>
        <span class="reading-sub" translate="no">--reading-measure: 65ch · 18px / 1.7 · code 0.9375em</span>
      </div>
      <article class="reading-sheet">
        <h4>Optical balance between reading prose and monospace code</h4>
        <p>
          Paper Mono carries a wider advance and taller x-height (0.509) than Source Sans 3 (0.478). Setting <code>--reading-code-font-size: 0.9375em</code> inside <code>--font-reading</code> brings inline tokens such as <code>@layer theme</code> visually level with reading prose.
        </p>
        <p>
          Use <code>text-wrap: balance</code> on short display headings and <code>tabular-nums</code> on numeric readouts so counters and hex values stay aligned.
        </p>
      </article>
    </div>
  </div>
</template>

<style scoped>
.scale-wrap {
  margin: 16px 0 32px;
}

.scale-list {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--border-subtle);
}

.scale-row {
  display: grid;
  grid-template-columns: 120px 150px minmax(0, 1fr);
  gap: 16px;
  align-items: baseline;
  padding: 16px 0;
  border-bottom: 1px solid var(--border-subtle);
}

.scale-tok {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-accent);
}

.scale-spec {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

/* No overflow:hidden so tight display line-heights (1.0..1.1) never clip descenders */
.scale-sample {
  color: var(--text-primary);
  padding-block: 4px;
  min-width: 0;
  overflow-wrap: break-word;
}

.reading-block {
  margin-top: 36px;
}

.reading-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.reading-head h3 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.reading-sub {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.reading-sheet {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  padding: 36px 40px;
}

.reading-sheet h4 {
  margin: 0 0 16px;
  font-family: var(--reading-font-heading);
  font-size: var(--reading-scale-h2);
  line-height: 1.25;
  font-weight: var(--font-weight-semibold);
  color: var(--reading-fg);
}

.reading-sheet p {
  font-family: var(--reading-font-body);
  font-size: var(--reading-font-size);
  line-height: var(--reading-line-height);
  color: var(--reading-fg-muted);
  max-width: var(--reading-measure);
  margin: 0 0 16px;
}

.reading-sheet p:last-child {
  margin-bottom: 0;
}

.reading-sheet code {
  font-family: var(--reading-font-mono);
  font-size: var(--reading-code-font-size);
  background: var(--reading-code-bg);
  color: var(--reading-code-fg);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
}

@media (max-width: 767px) {
  .scale-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
  }

  .reading-sheet {
    padding: 24px 20px;
  }
}
</style>
