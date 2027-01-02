<script setup lang="ts">
type SpecimenId = "card" | "badge" | "button" | "field" | "selection" | "select" | "dialog" | "drawer" | "popover" | "menu" | "toast" | "tabs"

interface GalleryItem {
  id: SpecimenId
  name: string
  kind: "Pure CSS" | "Interactive"
  to: string
}

const galleryItems: GalleryItem[] = [
  { id: "card", name: "Card & surface", kind: "Pure CSS", to: "/recipes/card" },
  { id: "badge", name: "Badge & kbd", kind: "Pure CSS", to: "/recipes/badge" },
  { id: "button", name: "Button", kind: "Interactive", to: "/recipes/button" },
  { id: "field", name: "Field & input", kind: "Interactive", to: "/recipes/field" },
  { id: "selection", name: "Selection controls", kind: "Interactive", to: "/recipes/selection" },
  { id: "select", name: "Select", kind: "Interactive", to: "/recipes/select" },
  { id: "dialog", name: "Dialog", kind: "Interactive", to: "/recipes/dialog" },
  { id: "drawer", name: "Drawer", kind: "Interactive", to: "/recipes/drawer" },
  { id: "popover", name: "Popover & tooltip", kind: "Interactive", to: "/recipes/popover" },
  { id: "menu", name: "Menu", kind: "Interactive", to: "/recipes/menu" },
  { id: "toast", name: "Toast", kind: "Interactive", to: "/recipes/toast" },
  { id: "tabs", name: "Tabs", kind: "Interactive", to: "/recipes/tabs" },
]
</script>

<template>
  <div class="rc-root">
    <!-- Part 1 (Top · How recipes work) -->
    <section class="rc-guide" aria-labelledby="rc-guide-heading">
      <h2 id="rc-guide-heading" class="rc-heading">How recipes work</h2>
      <ol class="rc-steps">
        <li class="rc-step">
          <div class="rc-step__head">
            <span class="rc-step__num">01</span>
            <span class="rc-step__title">Copy CSS or Vue SFC</span>
          </div>
          <p class="rc-step__desc">
            Every page exposes a framework-agnostic <strong>Tokens &amp; CSS</strong> tab and a
            self-contained Vue SFC with explicit imports.
          </p>
        </li>
        <li class="rc-step">
          <div class="rc-step__head">
            <span class="rc-step__num">02</span>
            <span class="rc-step__title">Pure CSS vs headless</span>
          </div>
          <p class="rc-step__desc">
            Card and Badge require zero JavaScript; interactive Forms and Overlays pair tokens with
            headless primitives and <code class="inline-code">prefers-reduced-motion</code> fallbacks.
          </p>
        </li>
        <li class="rc-step">
          <div class="rc-step__head">
            <span class="rc-step__num">03</span>
            <span class="rc-step__title">Bring any framework</span>
          </div>
          <p class="rc-step__desc">
            Using React, Solid, Svelte, or plain HTML? Follow the four integration invariants in
            <NuxtLink to="/recipes/other-frameworks" class="rc-inline-link">Other frameworks</NuxtLink>.
          </p>
        </li>
      </ol>
    </section>

    <!-- Part 2 (Bottom · 3x3 Visual Gallery) -->
    <section class="rc-gallery-section" aria-labelledby="rc-gallery-heading">
      <div class="rc-gallery-head">
        <h2 id="rc-gallery-heading" class="rc-heading">Component gallery</h2>
        <span class="rc-gallery-meta">12 patterns · Paper &amp; Ink</span>
      </div>

      <div class="rc-gallery">
        <NuxtLink
          v-for="item in galleryItems"
          :key="item.to"
          :to="item.to"
          class="rg-card"
        >
          <div class="rg-stage" aria-hidden="true">
            <!-- 1. Card & surface -->
            <div v-if="item.id === 'card'" class="sp-card-stack">
              <div class="sp-card-back" />
              <div class="sp-card-front">
                <span class="sp-line sp-line--title" />
                <span class="sp-line sp-line--body" />
                <span class="sp-line sp-line--short" />
              </div>
            </div>

            <!-- 2. Badge & kbd -->
            <div v-else-if="item.id === 'badge'" class="sp-badge-wrap">
              <span class="sp-pill sp-pill--ok">Verified</span>
              <span class="sp-pill sp-pill--warn">Beta</span>
              <span class="sp-kbd"><span class="kbd-glyph">⌘</span>K</span>
            </div>

            <!-- 3. Button -->
            <div v-else-if="item.id === 'button'" class="sp-btn-row">
              <span class="sp-btn sp-btn--primary">Publish</span>
              <span class="sp-btn sp-btn--secondary">Draft</span>
            </div>

            <!-- 4. Field & input -->
            <div v-else-if="item.id === 'field'" class="sp-field">
              <span class="sp-line sp-line--label" />
              <div class="sp-input">
                <span class="sp-input__bar" />
              </div>
              <div class="sp-err-row">
                <span class="sp-err-dot" />
                <span class="sp-err-bar" />
              </div>
            </div>

            <!-- 5. Checkbox, radio & switch -->
            <div v-else-if="item.id === 'selection'" class="sp-sel-row">
              <span class="sp-chk">
                <svg viewBox="0 0 14 14" width="11" height="11" fill="none">
                  <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
              <span class="sp-rad"><span class="sp-rad__dot" /></span>
              <span class="sp-sw"><span class="sp-sw__thumb" /></span>
            </div>

            <!-- 6. Select -->
            <div v-else-if="item.id === 'select'" class="sp-select-wrap">
              <div class="sp-select-trig">
                <span class="sp-line sp-line--short" />
                <span class="sp-caret" />
              </div>
              <div class="sp-select-list">
                <div class="sp-select-row sp-select-row--active">
                  <span class="sp-line sp-line--short" />
                  <span class="sp-select-check" />
                </div>
                <div class="sp-select-row">
                  <span class="sp-line sp-line--body" />
                </div>
              </div>
            </div>

            <!-- 7. Dialog -->
            <div v-else-if="item.id === 'dialog'" class="sp-scrim">
              <div class="sp-modal">
                <span class="sp-line sp-line--title" />
                <span class="sp-line sp-line--body" />
                <div class="sp-modal__acts">
                  <span class="sp-mini-act sp-mini-act--sec" />
                  <span class="sp-mini-act sp-mini-act--pri" />
                </div>
              </div>
            </div>

            <!-- 8. Drawer -->
            <div v-else-if="item.id === 'drawer'" class="sp-scrim sp-scrim--drawer">
              <div class="sp-sheet">
                <span class="sp-line sp-line--title" />
                <span class="sp-sheet-row" />
                <span class="sp-sheet-row" />
              </div>
            </div>

            <!-- 9. Popover & tooltip -->
            <div v-else-if="item.id === 'popover'" class="sp-pop-wrap">
              <div class="sp-pop-top">
                <span class="sp-pop-trig" />
                <span class="sp-tip-chip" />
              </div>
              <div class="sp-pop-card">
                <span class="sp-line sp-line--title" />
                <span class="sp-line sp-line--short" />
              </div>
            </div>

            <!-- 10. Menu -->
            <div v-else-if="item.id === 'menu'" class="sp-menu-card">
              <div class="sp-menu-row sp-menu-row--active">
                <span class="sp-line sp-line--short" />
                <span class="sp-menu-kbd" />
              </div>
              <div class="sp-menu-row">
                <span class="sp-line sp-line--body" />
              </div>
              <span class="sp-menu-div" />
              <div class="sp-menu-row sp-menu-row--danger">
                <span class="sp-menu-danger-bar" />
              </div>
            </div>

            <!-- 11. Toast -->
            <div v-else-if="item.id === 'toast'" class="sp-toast-stack">
              <div class="sp-toast-back" />
              <div class="sp-toast-front">
                <span class="sp-toast-dot" />
                <div class="sp-toast-lines">
                  <span class="sp-line sp-line--title" />
                  <span class="sp-line sp-line--short" />
                </div>
                <span class="sp-toast-act" />
              </div>
            </div>

            <!-- 12. Tabs -->
            <div v-else-if="item.id === 'tabs'" class="sp-tabs">
              <div class="sp-tabs__rail">
                <span class="sp-tab-item sp-tab-item--active" />
                <span class="sp-tab-item" />
                <span class="sp-tab-item" />
              </div>
              <span class="sp-line sp-line--body" />
              <span class="sp-line sp-line--short" />
            </div>
          </div>

          <div class="rg-foot">
            <span class="rg-name">{{ item.name }}</span>
            <span class="rg-kind">{{ item.kind }}</span>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.rc-root {
  display: flex;
  flex-direction: column;
  gap: 44px;
  margin-top: 8px;
}

.rc-heading {
  margin: 0 !important;
  padding: 0 !important;
  font-family: var(--font-display);
  font-size: var(--text-xl);
  line-height: 26px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

/* Part 1: Compact borderless numbered guide rows */
.rc-steps {
  list-style: none;
  margin: 16px 0 0 !important;
  padding: 0 !important;
  border-top: 1px solid var(--border-subtle);
}

.rc-step {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  gap: 8px 24px;
  align-items: baseline;
  margin: 0 !important;
  padding: 16px 0;
  border-bottom: 1px solid var(--border-subtle);
}

.rc-step__head {
  display: inline-flex;
  align-items: baseline;
  gap: 12px;
}

.rc-step__num {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
}

.rc-step__title {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: 22px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.rc-step__desc {
  margin: 0 !important;
  font-size: var(--text-sm) !important;
  line-height: 1.65 !important;
  color: var(--text-secondary) !important;
}

.rc-inline-link {
  color: var(--text-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* Part 2: 3x3 Visual Specimen Gallery (borderless footer, zero nested boxes) */
.rc-gallery-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.rc-gallery-meta {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.rc-gallery {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px 16px;
}

.rg-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-radius: var(--radius-card);
  text-decoration: none !important;
  transition: transform var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .rg-card:hover {
    transform: translateY(-2px);
  }
}

.rg-card:hover .rg-stage {
  border-color: var(--border-strong);
}

.rg-card:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 4px;
  box-shadow: var(--focus-ring-shadow);
}

.rg-stage {
  height: 128px;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  pointer-events: none;
  user-select: none;
  transition: border-color var(--duration-fast) var(--ease-standard);
}

.rg-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: var(--touch-target-min);
  padding: 4px 2px;
}

.rg-name {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: 20px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.rg-kind {
  flex: none;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-muted);
}

/* Pure-CSS schematic visual specimens */
.sp-line {
  display: block;
  height: 6px;
  border-radius: var(--radius-xs);
  background: var(--border-default);
}

.sp-line--title {
  width: 56%;
  height: 7px;
  background: var(--text-primary);
  opacity: 0.72;
}

.sp-line--label {
  width: 44%;
  height: 6px;
  background: var(--text-secondary);
  opacity: 0.65;
}

.sp-line--body {
  width: 88%;
}

.sp-line--short {
  width: 64%;
}

/* 1. Card & surface */
.sp-card-stack {
  position: relative;
  width: 148px;
  height: 76px;
}

.sp-card-back {
  position: absolute;
  top: 0;
  right: 0;
  width: 124px;
  height: 58px;
  border-radius: var(--radius-control);
  border: 1px solid var(--border-subtle);
  background: var(--surface-subtle);
}

.sp-card-front {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 132px;
  padding: 12px;
  border-radius: var(--radius-control);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 7px;
}

/* 2. Badge & kbd */
.sp-badge-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.sp-pill {
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: var(--font-weight-medium);
}

.sp-pill--ok {
  background: var(--status-success-bg);
  color: var(--status-success-fg);
}

.sp-pill--warn {
  background: var(--status-warning-bg);
  color: var(--status-warning-fg);
}

.sp-kbd {
  padding: 3px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 16px;
  color: var(--text-secondary);
}

/* 3. Button */
.sp-btn-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sp-btn {
  padding: 6px 12px;
  border-radius: var(--radius-control);
  font-family: var(--font-display);
  font-size: var(--text-xs);
  line-height: 16px;
  font-weight: var(--font-weight-medium);
}

.sp-btn--primary {
  background: var(--accent-primary);
  color: var(--accent-contrast);
}

.sp-btn--secondary {
  border: 1px solid var(--border-strong);
  background: var(--surface-elevated);
  color: var(--text-primary);
}

/* 4. Field & input */
.sp-field {
  width: 156px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sp-input {
  height: 30px;
  padding: 0 10px;
  border-radius: var(--radius-control);
  border: 1px solid var(--status-danger-border);
  background: var(--surface-canvas);
  display: flex;
  align-items: center;
}

.sp-input__bar {
  width: 68%;
  height: 6px;
  border-radius: var(--radius-xs);
  background: var(--text-muted);
  opacity: 0.55;
}

.sp-err-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.sp-err-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background: var(--status-danger-fg);
  flex: none;
}

.sp-err-bar {
  width: 56%;
  height: 5px;
  border-radius: var(--radius-xs);
  background: var(--status-danger-fg);
  opacity: 0.72;
}

/* 5. Selection */
.sp-sel-row {
  display: flex;
  align-items: center;
  gap: 14px;
}

.sp-chk {
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm);
  background: var(--text-accent);
  color: var(--text-inverse);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.sp-rad {
  width: 20px;
  height: 20px;
  border-radius: var(--radius-full);
  border: 2px solid var(--text-accent);
  background: var(--surface-canvas);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.sp-rad__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  background: var(--text-accent);
}

.sp-sw {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: var(--radius-full);
  background: var(--text-accent);
}

.sp-sw__thumb {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 16px;
  height: 16px;
  border-radius: var(--radius-full);
  background: var(--text-inverse);
}

/* 7 & 8. Dialog & Drawer (lightened scrim so row 3 stays balanced in Paper) */
.sp-scrim {
  width: 164px;
  height: 84px;
  border-radius: var(--radius-control);
  background: color-mix(in srgb, var(--scrim) 55%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px;
  overflow: hidden;
}

.sp-scrim--drawer {
  justify-content: flex-end;
  padding: 0;
}

.sp-modal {
  width: 124px;
  padding: 10px 12px;
  border-radius: var(--radius-control);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sp-modal__acts {
  margin-top: 4px;
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}

.sp-mini-act {
  width: 28px;
  height: 12px;
  border-radius: var(--radius-xs);
}

.sp-mini-act--sec {
  border: 1px solid var(--border-strong);
  background: var(--surface-canvas);
}

.sp-mini-act--pri {
  background: var(--accent-primary);
}

.sp-sheet {
  width: 82px;
  height: 100%;
  padding: 10px;
  border-left: 1px solid var(--border-default);
  background: var(--surface-elevated);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sp-sheet-row {
  height: 14px;
  border-bottom: 1px solid var(--border-subtle);
}

/* 9. Popover & tooltip */
.sp-pop-wrap {
  width: 148px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.sp-pop-top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sp-pop-trig {
  width: 56px;
  height: 18px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--surface-elevated);
}

.sp-tip-chip {
  width: 44px;
  height: 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.sp-pop-card {
  width: 140px;
  padding: 10px 12px;
  border-radius: var(--radius-control);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* 6. Select */
.sp-select-wrap {
  width: 148px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.sp-select-trig {
  height: 22px;
  padding: 0 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--surface-canvas);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sp-caret {
  width: 6px;
  height: 6px;
  border-right: 1.5px solid var(--text-muted);
  border-bottom: 1.5px solid var(--text-muted);
  transform: rotate(45deg) translateY(-1px);
}

.sp-select-list {
  padding: 4px;
  border-radius: var(--radius-control);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.sp-select-row {
  height: 18px;
  padding: 0 6px;
  border-radius: var(--radius-xs);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sp-select-row--active {
  background: var(--surface-subtle);
}

.sp-select-check {
  width: 7px;
  height: 4px;
  border-left: 1.5px solid var(--text-accent);
  border-bottom: 1.5px solid var(--text-accent);
  transform: rotate(-45deg) translateY(-1px);
}

/* 10. Menu */
.sp-menu-card {
  width: 144px;
  padding: 5px;
  border-radius: var(--radius-control);
  border: 1px solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.sp-menu-row {
  height: 18px;
  padding: 0 6px;
  border-radius: var(--radius-xs);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sp-menu-row--active {
  background: var(--surface-subtle);
}

.sp-menu-row--danger {
  background: var(--status-danger-bg);
}

.sp-menu-kbd {
  width: 18px;
  height: 10px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--surface-panel);
}

.sp-menu-div {
  height: 1px;
  margin: 2px 0;
  background: var(--border-subtle);
}

.sp-menu-danger-bar {
  width: 58%;
  height: 5px;
  border-radius: var(--radius-xs);
  background: var(--status-danger-fg);
  opacity: 0.78;
}

/* 11. Toast */
.sp-toast-stack {
  position: relative;
  width: 158px;
  height: 56px;
  display: flex;
  align-items: flex-end;
}

.sp-toast-back {
  position: absolute;
  top: 0;
  left: 10px;
  right: 10px;
  height: 36px;
  border-radius: var(--radius-control);
  border: 1px solid var(--border-subtle);
  background: var(--surface-panel);
}

.sp-toast-front {
  position: relative;
  width: 100%;
  padding: 9px 10px;
  border-radius: var(--radius-control);
  border: 1px solid var(--status-success-border);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  display: flex;
  align-items: center;
  gap: 8px;
}

.sp-toast-dot {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  background: var(--status-success-bg);
  border: 1px solid var(--status-success-border);
}

.sp-toast-lines {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sp-toast-act {
  width: 22px;
  height: 10px;
  flex-shrink: 0;
  border-radius: var(--radius-xs);
  background: var(--text-accent);
  opacity: 0.78;
}

/* 12. Tabs */
.sp-tabs {
  width: 156px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sp-tabs__rail {
  display: flex;
  gap: 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--border-subtle);
}

.sp-tab-item {
  position: relative;
  width: 34px;
  height: 6px;
  border-radius: var(--radius-xs);
  background: var(--border-default);
}

.sp-tab-item--active {
  background: var(--text-primary);
  opacity: 0.78;
}

.sp-tab-item--active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -7px;
  height: 2px;
  background: var(--text-accent);
}

@media (max-width: 899px) {
  .rc-gallery {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .rc-step {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
  }
}

@media (max-width: 639px) and (min-width: 360px) {
  .rc-gallery {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 12px;
  }

  .rg-stage {
    height: 108px;
    padding: 10px;
    overflow: hidden;
  }

  .rg-stage > * {
    transform: scale(0.76);
    transform-origin: center;
  }

  .rg-foot {
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 2px;
  }
}

@media (max-width: 359px) {
  .rc-gallery {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rg-card,
  .rg-stage {
    transition-duration: 0s;
  }

  .rg-card:hover {
    transform: none;
  }
}
</style>
