<script setup lang="ts">
interface RecipeCard {
  name: string
  tag: string
  desc: string
  to: string
}

interface RecipeSection {
  title: string
  sub: string
  items: RecipeCard[]
}

const sections: RecipeSection[] = [
  {
    title: "Pure CSS (2)",
    sub: "Zero JS · Any framework",
    items: [
      {
        name: "Card & surface",
        tag: "CSS only",
        desc: "Elevated panels, hairline dividers, and automatic Paper/Ink shadow flattening.",
        to: "/recipes/card",
      },
      {
        name: "Badge & kbd",
        tag: "CSS only",
        desc: "Status pills, neutral tags, and monospace keyboard shortcut caps.",
        to: "/recipes/badge",
      },
    ],
  },
  {
    title: "Forms (3)",
    sub: "Headless behavior + semantic states",
    items: [
      {
        name: "Button",
        tag: "Primary · Secondary · Ghost",
        desc: "44px touch targets, focus-ring-on-accent, and async pending feedback.",
        to: "/recipes/button",
      },
      {
        name: "Field & input",
        tag: "Label · Description · Error",
        desc: "Accessible label associations, error states, and calibrated focus shadows.",
        to: "/recipes/field",
      },
      {
        name: "Checkbox, radio & switch",
        tag: "Selection controls",
        desc: "High-contrast checked states using --text-accent and 180ms travel.",
        to: "/recipes/selection",
      },
    ],
  },
  {
    title: "Overlays & structure (4)",
    sub: "Focus trap · Scrim · Reduced motion",
    items: [
      {
        name: "Dialog",
        tag: "Includes AlertDialog",
        desc: "Centered modal over var(--scrim) with 340ms enter and 180ms exit choreography.",
        to: "/recipes/dialog",
      },
      {
        name: "Drawer",
        tag: "Side sheet",
        desc: "Edge-anchored panel with scrollbar-thin body and keyboard Escape return.",
        to: "/recipes/drawer",
      },
      {
        name: "Popover & tooltip",
        tag: "Floating surface",
        desc: "260ms surface reveal anchored cleanly over canvas and panel backgrounds.",
        to: "/recipes/popover",
      },
      {
        name: "Tabs",
        tag: "Underline indicator",
        desc: "Roving tabindex keyboard navigation with 2px --text-accent active indicator.",
        to: "/recipes/tabs",
      },
    ],
  },
]
</script>

<template>
  <div class="rc-root">
    <section v-for="section in sections" :key="section.title" class="rc-section">
      <div class="rc-head">
        <h2>{{ section.title }}</h2>
        <span class="rc-sub">{{ section.sub }}</span>
      </div>
      <div class="rc-grid">
        <NuxtLink v-for="item in section.items" :key="item.to" :to="item.to" class="r-card">
          <div class="r-card__top">
            <span class="r-card__name">{{ item.name }}</span>
            <span class="r-card__tag">{{ item.tag }}</span>
          </div>
          <p class="r-card__desc">{{ item.desc }}</p>
        </NuxtLink>
      </div>
    </section>

    <section class="rc-section">
      <div class="rc-head">
        <h2>Other frameworks</h2>
        <span class="rc-sub">React · Solid · Svelte · Plain HTML</span>
      </div>
      <NuxtLink to="/recipes/other-frameworks" class="r-card">
        <div class="r-card__top">
          <span class="r-card__name">Using with other frameworks →</span>
          <span class="r-card__tag">Framework-agnostic</span>
        </div>
        <p class="r-card__desc">
          Four integration invariants and the CSS @layer template for pairing @ayingott/theme with any headless library or plain HTML.
        </p>
      </NuxtLink>
    </section>
  </div>
</template>

<style scoped>
.rc-root {
  display: flex;
  flex-direction: column;
  gap: 48px;
  margin-top: 8px;
}

.rc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.rc-head h2 {
  margin: 0 !important;
  padding: 0 !important;
  font-family: var(--font-display);
  font-size: var(--text-xl);
  line-height: 26px;
  font-weight: var(--font-weight-semibold);
}

.rc-sub {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.rc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.r-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 20px 24px;
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  text-decoration: none !important;
  transition: var(--transition-interactive);
}

.r-card:hover {
  border-color: var(--border-strong);
  background: var(--surface-elevated);
}

.r-card:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.r-card__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.r-card__name {
  font-family: var(--font-display);
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.r-card__tag {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.r-card__desc {
  margin: 0 !important;
  font-size: 13px !important;
  line-height: 1.6 !important;
  color: var(--text-secondary) !important;
}

@media (max-width: 639px) {
  .rc-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .r-card {
    transition-duration: 0s;
  }
}
</style>
