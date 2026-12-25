<script setup lang="ts">
import { withBase } from "vitepress"
import { onBeforeUnmount, ref } from "vue"

const cssSnippet = [
  '@import "tailwindcss";',
  "/* Optional bilingual font stack */",
  '@import "@ayingott/theme/fonts.css";',
  '@import "@ayingott/theme";',
].join("\n")

const copied = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | undefined

async function copySnippet() {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(cssSnippet)
    }
    else if (typeof document !== "undefined") {
      const textarea = document.createElement("textarea")
      textarea.value = cssSnippet
      textarea.setAttribute("readonly", "")
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      document.body.append(textarea)
      textarea.select()
      document.execCommand("copy")
      textarea.remove()
    }
    copied.value = true
    if (resetTimer !== undefined)
      clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      copied.value = false
    }, 1500)
  }
  catch {
    copied.value = false
  }
}

onBeforeUnmount(() => {
  if (resetTimer !== undefined)
    clearTimeout(resetTimer)
})
</script>

<template>
  <div class="home-landing">
    <section class="home-hero" aria-labelledby="home-hero-title">
      <div class="home-hero__copy">
        <p class="home-hero__kicker" translate="no">@ayingott/theme</p>
        <h1 id="home-hero-title" class="home-hero__title">Ayingott Design System</h1>
        <p class="home-hero__subtitle">
          Framework-agnostic, CSS-first Tailwind CSS v4 tokens for long-form reading, documentation, and calm Paper &amp; Ink interfaces.
        </p>
        <div class="home-hero__actions">
          <a class="home-action home-action--primary" :href="withBase('/guide/theme-overview')">
            Explore Paper &amp; Ink
          </a>
          <a class="home-action home-action--secondary" :href="withBase('/tokens/semantic')">
            Explore tokens
          </a>
        </div>
      </div>

      <div class="home-code" aria-label="CSS setup snippet">
        <div class="home-code__head">
          <span class="home-code__file" translate="no">app.css</span>
          <button
            class="home-code__copy"
            type="button"
            aria-label="Copy app.css import snippet"
            @click="copySnippet"
          >
            {{ copied ? "Copied" : "Copy" }}
          </button>
        </div>
        <pre class="home-code__body" translate="no"><code><span class="home-code__kw">@import</span> <span class="home-code__str">"tailwindcss"</span>;
<span class="home-code__cmt">/* Optional bilingual font stack */</span>
<span class="home-code__kw">@import</span> <span class="home-code__str">"@ayingott/theme/fonts.css"</span>;
<span class="home-code__kw">@import</span> <span class="home-code__str">"@ayingott/theme"</span>;</code></pre>
        <div class="home-code__foot" translate="no">
          <span>pnpm add @ayingott/theme tailwindcss</span>
          <span>CSS-first</span>
        </div>
        <span class="home-sr-only" aria-live="polite">{{ copied ? "Copied app.css snippet to clipboard." : "" }}</span>
      </div>
    </section>

    <section class="home-entries" aria-label="Design system highlights">
      <article class="home-entry">
        <h2 class="home-entry__title">Paper &amp; Ink semantics</h2>
        <p class="home-entry__desc">
          Runtime semantic variables adapt surfaces, contrast-verified text, borders, focus rings, and status roles between Paper (<code>:root</code>) and Ink (<code>.dark</code>).
        </p>
        <a class="home-entry__link" :href="withBase('/tokens/semantic')">Browse tokens →</a>
      </article>

      <article class="home-entry">
        <h2 class="home-entry__title">Calm motion</h2>
        <p class="home-entry__desc">
          Six physical durations, five semantic duration roles, and four spring-free easing curves governed by an explicit 520ms choreography cap.
        </p>
        <a class="home-entry__link" :href="withBase('/tokens/motion')">Explore motion →</a>
      </article>

      <article class="home-entry">
        <h2 class="home-entry__title">Opt-in typography</h2>
        <p class="home-entry__desc">
          Bricolage Grotesque, Space Mono, Literata, and original LXGW WenKai packaged cleanly through a separate <code>fonts.css</code> entry.
        </p>
        <a class="home-entry__link" :href="withBase('/tokens/typography')">Inspect typography →</a>
      </article>
    </section>

    <footer class="home-foot">
      <span>@ayingott/theme — four public entries, zero runtime JS.</span>
      <span class="home-foot__meta" translate="no">Tailwind CSS v4</span>
    </footer>
  </div>
</template>

<style scoped>
.home-landing {
  max-width: 1060px;
  margin: 0 auto;
  padding: clamp(2.5rem, 6vw, 4.75rem) clamp(1rem, 4vw, 2rem) 3rem;
  display: flex;
  flex-direction: column;
  gap: clamp(2.75rem, 5vw, 4.25rem);
}

.home-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: clamp(1.75rem, 4vw, 3rem);
  align-items: center;
}

.home-hero__copy {
  min-width: 0;
}

.home-hero__kicker {
  margin: 0 0 var(--spacing-3);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  letter-spacing: var(--tracking-wide);
  color: var(--text-accent);
}

.home-hero__title {
  margin: 0 0 var(--spacing-4);
  font-family: var(--font-display);
  font-size: clamp(2.125rem, 5vw, var(--text-5xl));
  line-height: var(--text-5xl--line-height);
  letter-spacing: var(--tracking-tight);
  font-weight: var(--font-weight-bold);
  color: var(--text-primary);
}

.home-hero__subtitle {
  margin: 0 0 var(--spacing-7);
  max-width: 44ch;
  font-size: var(--text-md);
  line-height: var(--text-md--line-height);
  color: var(--text-secondary);
}

.home-hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-3);
}

.home-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-5);
  padding-block: var(--spacing-2);
  border: var(--border-width-control) solid transparent;
  border-radius: var(--radius-control);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  line-height: var(--text-sm--line-height);
  text-decoration: none;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.home-action--primary {
  color: var(--accent-contrast);
  background: var(--accent-primary);
  border-color: var(--accent-primary);
}

.home-action--primary:hover {
  color: var(--accent-contrast-hover);
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
}

.home-action--primary:active {
  color: var(--accent-contrast-active);
  background: var(--accent-primary-active);
  border-color: var(--accent-primary-active);
}

.home-action--secondary {
  color: var(--text-primary);
  background: var(--surface-elevated);
  border-color: var(--border-default);
}

.home-action--secondary:hover {
  border-color: var(--border-strong);
  background: var(--surface-subtle);
}

.home-action:focus-visible,
.home-code__copy:focus-visible,
.home-entry__link:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.home-code {
  min-width: 0;
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.home-code__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-3);
  padding: var(--spacing-1) var(--spacing-2) var(--spacing-1) var(--spacing-4);
  background: var(--surface-panel);
  border-bottom: 1px solid var(--border-subtle);
}

.home-code__file {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.home-code__copy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-3);
  border: var(--border-width-control) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  cursor: pointer;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.home-code__copy:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.home-code__body {
  margin: 0;
  padding: var(--spacing-5);
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  line-height: 1.75;
  color: var(--text-primary);
}

.home-code__body code {
  font-family: inherit;
  font-size: inherit;
  background: transparent;
  padding: 0;
}

.home-code__kw {
  color: var(--color-syntax-keyword);
}

.home-code__str {
  color: var(--color-syntax-string);
}

.home-code__cmt {
  color: var(--color-syntax-comment);
}

.home-code__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2) var(--spacing-4);
  padding: var(--spacing-3) var(--spacing-4);
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-panel);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.home-entries {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--spacing-8);
  padding-top: var(--spacing-8);
  border-top: 1px solid var(--border-subtle);
}

.home-entry {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  min-width: 0;
}

.home-entry__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-base);
  line-height: var(--text-base--line-height);
  font-weight: var(--font-weight-bold);
  color: var(--text-primary);
}

.home-entry__desc {
  margin: 0;
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-secondary);
}

.home-entry__desc code {
  padding: 0.1rem 0.35rem;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-primary);
}

.home-entry__link {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  min-height: var(--touch-target-min);
  margin-top: var(--spacing-1);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--text-accent);
  text-decoration: none;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.home-entry__link:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.home-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2) var(--spacing-4);
  padding-top: var(--spacing-5);
  border-top: 1px solid var(--border-subtle);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.home-foot__meta {
  font-family: var(--font-mono);
}

.home-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 959px) {
  .home-hero {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 767px) {
  .home-entries {
    grid-template-columns: 1fr;
    gap: var(--spacing-6);
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-action,
  .home-code__copy,
  .home-entry__link {
    transition-duration: 0s;
  }
}
</style>
