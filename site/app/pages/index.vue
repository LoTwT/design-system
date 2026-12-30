<script setup lang="ts">
import { ArrowRight, Check, Copy } from "@lucide/vue"
import { computed, ref } from "vue"
import { copyTextToClipboard } from "~/utils/clipboard"

useSeoMeta({
  title: "Ayingott Design System",
  description: "Framework-agnostic, CSS-first design tokens for Tailwind v4.",
})

const config = useRuntimeConfig()
const { isDark } = useAppearance()

const installStatus = ref<"idle" | "copied" | "unavailable">("idle")
const cssStatus = ref<"idle" | "copied" | "unavailable">("idle")
const saved = ref(false)
const optInFonts = ref(true)
const reducedMotion = ref(false)
const pkgScope = ref("@ayingott/theme")
const themeEntry = ref("@ayingott/theme/fonts.css")

const installCommand = "pnpm add @ayingott/theme tailwindcss"
const cssSnippet = `@import "tailwindcss";
/* Optional bundled webfonts (opt-in) */
@import "@ayingott/theme/fonts.css";
@import "@ayingott/theme";`

const swatches = computed(() => isDark.value
  ? [
      { role: "--surface-canvas", hex: "#131318" },
      { role: "--surface-muted", hex: "#36363d" },
      { role: "--border-strong", hex: "#8a8790" },
      { role: "--accent-soft", hex: "#2c2644" },
      { role: "--accent-primary", hex: "#66569d" },
      { role: "--text-accent", hex: "#c7b6f5" },
    ]
  : [
      { role: "--surface-canvas", hex: "#f8f8f7" },
      { role: "--surface-muted", hex: "#e2e1e0" },
      { role: "--border-strong", hex: "#7a7874" },
      { role: "--accent-soft", hex: "#eee8ff" },
      { role: "--accent-primary", hex: "#c7b6f5" },
      { role: "--text-accent", hex: "#66569d" },
    ])

async function copyText(text: string, which: "install" | "css") {
  const ok = await copyTextToClipboard(text)
  const flag = which === "install" ? installStatus : cssStatus
  flag.value = ok ? "copied" : "unavailable"
  setTimeout(() => {
    flag.value = "idle"
  }, 1400)
}

function resetDemo() {
  pkgScope.value = "@ayingott/theme"
  themeEntry.value = "@ayingott/theme/fonts.css"
  optInFonts.value = true
  reducedMotion.value = false
  saved.value = false
}

function saveDemo() {
  saved.value = true
  setTimeout(() => {
    saved.value = false
  }, 1400)
}
</script>

<template>
  <div class="home-page">
    <SiteHeader :borderless="true" />

    <main class="landing">
      <section class="hero">
        <h1 class="hero-title">Ayingott Design System</h1>
        <p class="hero-sub">Framework-agnostic, CSS-first design tokens for Tailwind v4.</p>
        <div class="hero-actions">
          <NuxtLink to="/guide/getting-started" class="btn-primary">Get started</NuxtLink>
          <NuxtLink to="/tokens/semantic" class="btn-secondary">Explore tokens</NuxtLink>
        </div>
      </section>

      <!-- Module 1 · Option B: Unboxed 3x2 Swatches (Optically Lowered) + Flat Code Panel -->
      <section class="setup-focal" aria-label="Live Paper and Ink palette and installation">
        <div class="swatch-strip" aria-label="Active semantic surfaces and accents">
          <div v-for="item in swatches" :key="item.role" class="sw-item">
            <div class="sw-well" :style="{ background: `var(${item.role})` }" />
            <div class="sw-meta">
              <span class="sw-role" translate="no">{{ item.role }}</span>
              <span class="sw-hex" translate="no">{{ item.hex }}</span>
            </div>
          </div>
        </div>

        <div class="setup-panel">
          <div class="setup-panel__bar">
            <button
              type="button"
              class="install-cmd"
              :aria-label="installStatus === 'copied' ? 'Install command copied' : installStatus === 'unavailable' ? 'Copy unavailable' : 'Copy install command'"
              @click="copyText(installCommand, 'install')"
            >
              <span translate="no">{{ installStatus === "copied" ? "Copied" : installStatus === "unavailable" ? "Unavailable" : installCommand }}</span>
              <Check v-if="installStatus === 'copied'" :size="14" class="cmd-icon" aria-hidden="true" />
              <Copy v-else :size="14" class="cmd-icon" aria-hidden="true" />
            </button>
            <span class="setup-card__meta" translate="no">@layer theme</span>
          </div>
          <div class="setup-panel__body">
            <button
              type="button"
              class="panel-copy"
              :aria-label="cssStatus === 'copied' ? 'CSS snippet copied' : cssStatus === 'unavailable' ? 'Copy unavailable' : 'Copy CSS snippet'"
              @click="copyText(cssSnippet, 'css')"
            >
              {{ cssStatus === "copied" ? "Copied" : cssStatus === "unavailable" ? "Unavailable" : "Copy" }}
            </button>
            <span class="sr-only" aria-live="polite">
              {{ installStatus === "copied" || cssStatus === "copied" ? "Copied to clipboard" : installStatus === "unavailable" || cssStatus === "unavailable" ? "Copy unavailable" : "" }}
            </span>
            <pre class="panel-pre" translate="no"><code><span class="tk-kw">@import</span> <span class="tk-str">"tailwindcss"</span><span class="tk-op">;</span>
<span class="tk-com">/* Optional bundled webfonts (opt-in) */</span>
<span class="tk-kw">@import</span> <span class="tk-str">"@ayingott/theme/fonts.css"</span><span class="tk-op">;</span>
<span class="tk-kw">@import</span> <span class="tk-str">"@ayingott/theme"</span><span class="tk-op">;</span></code></pre>
          </div>
        </div>
      </section>

      <!-- Module 2 · Long-Form Reading Spread -->
      <section class="section-stack" aria-label="Long-form reading layer">
        <div class="section-head">
          <div>
            <h2 class="section-title">Built for long-form reading</h2>
            <p class="section-copy">
              A dedicated <code class="inline-code">--reading-*</code> layer pairs Literata and unicode-ranged LXGW WenKai at <code class="inline-code">65ch</code>. Fonts stay opt-in so English routes never load CJK.
            </p>
          </div>
          <NuxtLink to="/tokens/typography" class="band-link">
            <span>Inspect typography</span>
            <ArrowRight :size="15" aria-hidden="true" />
          </NuxtLink>
        </div>

        <div class="reading-spread">
          <article class="reading-article">
            <div class="reading-meta">Priya Mehta · 4 min read · --reading-measure: 65ch</div>
            <h3 class="reading-h3">Notes on typographic stillness</h3>
            <p class="reading-p">
              Long-form interfaces read best when surfaces step quietly from canvas to elevated paper without gradients or glass blur. Every semantic role flips on a single <code class="inline-code">.dark</code> class so component styles stay concise across light Paper and dark Ink modes.
            </p>
            <p class="reading-p">
              Keep body links underlined in both modes, calibrate <NuxtLink to="/tokens/semantic">semantic contrast</NuxtLink> to WCAG AA, and scale inline monospace to <code class="inline-code">0.9375em</code> so code sits cleanly on the serif baseline.
            </p>
          </article>
        </div>
      </section>

      <!-- Module 3 · Composed Semantic Controls Stage -->
      <section class="section-stack" aria-label="Semantic interface controls">
        <div class="section-head">
          <div>
            <h2 class="section-title">Semantic tokens in practice</h2>
            <p class="section-copy">
              Surfaces, hairline borders, focus rings, and status roles compose cleanly across forms and overlays. Use them in plain CSS with zero runtime JavaScript, or pair them with headless primitives.
            </p>
          </div>
          <NuxtLink to="/recipes" class="band-link">
            <span>Browse recipes</span>
            <ArrowRight :size="15" aria-hidden="true" />
          </NuxtLink>
        </div>

        <div class="controls-stage">
          <div class="controls-body">
            <div class="controls-col">
              <div class="field">
                <label for="pkg-scope">Package</label>
                <input id="pkg-scope" v-model="pkgScope" type="text">
              </div>
              <div class="field">
                <label for="theme-entry">CSS entry</label>
                <input id="theme-entry" v-model="themeEntry" type="text">
              </div>
            </div>

            <div class="controls-col">
              <div class="pref-row">
                <div>
                  <div class="pref-row__title">Opt-in bundled webfonts</div>
                  <div class="pref-row__sub">Load Bricolage Grotesque, Literata, Space Mono, and unicode-ranged WenKai.</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="optInFonts"
                  class="switch"
                  aria-label="Opt-in bundled webfonts"
                  @click="optInFonts = !optInFonts"
                >
                  <span class="switch__thumb" />
                </button>
              </div>
              <div class="pref-row">
                <div>
                  <div class="pref-row__title">Component-level reduced motion</div>
                  <div class="pref-row__sub">Drop translation offsets and fade opacity over <code class="inline-code">120ms</code>.</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="reducedMotion"
                  class="switch"
                  aria-label="Component-level reduced motion"
                  @click="reducedMotion = !reducedMotion"
                >
                  <span class="switch__thumb" />
                </button>
              </div>
            </div>
          </div>

          <div class="controls-foot">
            <div class="status-group">
              <span class="status-pill status-pill--success">Contrast verified · WCAG AA</span>
              <span class="status-pill status-pill--info">@layer theme cascade</span>
            </div>
            <div class="panel-actions">
              <button type="button" class="btn-secondary" @click="resetDemo">Reset</button>
              <button type="button" class="btn-primary" @click="saveDemo">
                {{ saved ? "Saved" : "Save changes" }}
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer class="home-footer">
        <span translate="no">@ayingott/theme · v{{ config.public.themeVersion }} · MIT</span>
        <nav class="footer-links" aria-label="Footer">
          <NuxtLink to="/guide/getting-started">Guide</NuxtLink>
          <NuxtLink to="/tokens/semantic">Tokens</NuxtLink>
          <NuxtLink to="/utilities/focus-ring">Utilities</NuxtLink>
          <NuxtLink to="/recipes">Recipes</NuxtLink>
          <a href="https://github.com/LoTwT/design-system" target="_blank" rel="noreferrer">GitHub</a>
        </nav>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.landing {
  max-width: 1024px;
  margin: 0 auto;
  padding: 0 32px 64px;
}

.hero {
  padding: 80px 0 56px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.hero-title {
  margin: 0 0 16px;
  font-family: var(--font-display);
  font-size: var(--text-6xl);
  line-height: var(--text-6xl--line-height);
  letter-spacing: -0.035em;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.hero-sub {
  max-width: 60ch;
  margin: 0 0 32px;
  font-size: var(--text-lg);
  line-height: 1.55;
  color: var(--text-secondary);
  text-wrap: balance;
}

.hero-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

/* Module 1 · Option B */
.setup-focal {
  padding-bottom: 64px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr);
  gap: 28px;
  align-items: start;
}

.swatch-strip {
  padding-top: 16px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 12px;
}

.sw-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.sw-well {
  height: 52px;
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
}

.sw-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 2px;
  min-width: 0;
}

.sw-role {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  letter-spacing: -0.03em;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.sw-hex {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.setup-panel {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 224px;
  min-width: 0;
}

.setup-panel__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--border-subtle);
  flex-wrap: wrap;
}

.install-cmd {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: var(--touch-target-min);
  max-width: 100%;
  padding: 0 12px;
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  border: var(--border-width-surface) solid var(--border-subtle);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: 20px;
  color: var(--text-primary);
  cursor: pointer;
  overflow-x: auto;
  white-space: nowrap;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

@media (hover: hover) {
  .install-cmd:hover {
    border-color: var(--border-strong);
  }
}

.install-cmd:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.cmd-icon {
  color: var(--text-muted);
  flex: none;
}

.setup-card__meta {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
  white-space: nowrap;
}

.setup-panel__body {
  position: relative;
  flex: 1;
  padding: 20px 24px;
  display: flex;
  align-items: center;
}

.panel-pre {
  margin: 0;
  padding-right: 76px;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.8;
  color: var(--reading-code-fg);
}

.tk-kw { color: var(--color-syntax-keyword); }
.tk-str { color: var(--color-syntax-string); }
.tk-com { color: var(--color-syntax-comment); }
.tk-op { color: var(--color-syntax-operator); }

.panel-copy {
  position: absolute;
  top: 12px;
  right: 12px;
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

.setup-panel__body:focus-within .panel-copy,
.panel-copy:focus-visible {
  opacity: 1;
}

@media (hover: hover) {
  .setup-panel__body:hover .panel-copy {
    opacity: 1;
  }

  .panel-copy:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }
}

.panel-copy:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

/* Shared Stacked Section Structure */
.section-stack {
  padding: 64px 0;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
}

.section-title {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.section-copy {
  margin: 0;
  font-size: 15px;
  line-height: 1.65;
  color: var(--text-secondary);
  max-width: 66ch;
}

.band-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: var(--touch-target-min);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--text-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
  white-space: nowrap;
  flex-shrink: 0;
  transition: color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .band-link:hover {
    color: var(--text-accent-hover);
  }
}

.band-link:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
  border-radius: var(--radius-xs);
}

/* Module 2 · Long-Form Reading Spread */
.reading-spread {
  border-radius: var(--radius-xl);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  padding: 48px 64px;
}

.reading-article {
  max-width: var(--reading-measure);
  margin: 0 auto;
}

.reading-meta {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  margin-bottom: 16px;
}

.reading-h3 {
  font-family: var(--reading-font-heading);
  font-size: var(--reading-scale-h1);
  line-height: 1.22;
  letter-spacing: -0.015em;
  font-weight: var(--font-weight-semibold);
  color: var(--reading-fg);
  margin: 0 0 16px;
}

.reading-p {
  font-family: var(--reading-font-body);
  font-size: var(--reading-font-size);
  line-height: var(--reading-line-height);
  color: var(--reading-fg-muted);
  margin: 0 0 16px;
}

.reading-p:last-child {
  margin-bottom: 0;
}

.reading-p a {
  color: var(--reading-link);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
  transition: color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .reading-p a:hover {
    color: var(--reading-link-hover);
  }
}

.reading-article .inline-code {
  font-family: var(--reading-font-mono);
  font-size: var(--reading-code-font-size);
  color: var(--reading-code-fg);
  background: var(--reading-code-bg);
}

/* Module 3 · Composed Semantic Controls Stage */
.controls-stage {
  border-radius: var(--radius-xl);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  overflow: hidden;
}

.controls-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}

.controls-col {
  padding: 32px 36px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.controls-col + .controls-col {
  border-left: 1px solid var(--border-subtle);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field label {
  font-size: 13px;
  line-height: 20px;
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
}

.field input {
  width: 100%;
  min-height: var(--touch-target-min);
  padding: 0 12px;
  border-radius: var(--radius-control);
  border: var(--border-width-control) solid var(--border-strong);
  background: var(--surface-canvas);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 13px;
  transition: var(--transition-interactive);
}

.field input:focus-visible {
  border-color: var(--focus-ring-color);
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.pref-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 4px 0;
}

.pref-row + .pref-row {
  padding-top: 20px;
  border-top: 1px solid var(--border-subtle);
}

.pref-row__title {
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
  margin-bottom: 4px;
}

.pref-row__sub {
  font-size: 13px;
  line-height: 20px;
  color: var(--text-muted);
}

.switch {
  position: relative;
  width: 44px;
  height: 24px;
  border-radius: var(--radius-full);
  border: 0;
  background: var(--border-strong);
  flex-shrink: 0;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color var(--duration-normal) var(--ease-standard);
}

.switch::before {
  content: "";
  position: absolute;
  inset: -10px 0;
}

.switch[aria-checked="true"] {
  background: var(--text-accent);
}

.switch:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.switch__thumb {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 16px;
  height: 16px;
  border-radius: var(--radius-full);
  background: var(--text-inverse);
  transition: transform var(--duration-normal) var(--ease-emphasized);
}

.switch[aria-checked="true"] .switch__thumb {
  transform: translateX(20px);
}

.controls-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 16px 36px;
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-panel);
}

.status-group {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.status-pill {
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-medium);
}

.status-pill--success {
  background: var(--status-success-bg);
  color: var(--status-success-fg);
}

.status-pill--info {
  background: var(--status-info-bg);
  color: var(--status-info-fg);
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.home-footer {
  padding-top: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 13px;
  line-height: 20px;
  color: var(--text-muted);
}

.footer-links {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.footer-links a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: 0 6px;
  border-radius: var(--radius-control);
  color: var(--text-secondary);
  text-decoration: none;
  transition: color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .footer-links a:hover {
    color: var(--text-primary);
  }
}

@media (hover: none) {
  .panel-copy {
    opacity: 1;
  }
}

@media (max-width: 899px) {
  .setup-focal,
  .controls-body {
    grid-template-columns: minmax(0, 1fr);
  }

  .swatch-strip {
    padding-top: 0;
  }

  .controls-col + .controls-col {
    border-left: 0;
    border-top: 1px solid var(--border-subtle);
  }

  .section-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .reading-spread {
    padding: 32px 24px;
  }
}

@media (max-width: 639px) {
  .landing {
    padding: 0 20px 48px;
  }

  .hero {
    padding: 48px 0 40px;
  }

  .hero-title {
    font-size: 38px;
    line-height: 1.1;
  }

  .swatch-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .controls-col,
  .controls-foot {
    padding: 24px 20px;
  }
}

@media (prefers-contrast: more) {
  .install-cmd:focus-visible,
  .panel-copy:focus-visible,
  .band-link:focus-visible,
  .field input:focus-visible,
  .switch:focus-visible {
    outline-width: 3px;
    box-shadow: none;
  }
}

@media (forced-colors: active) {
  .install-cmd:focus-visible,
  .panel-copy:focus-visible,
  .band-link:focus-visible,
  .field input:focus-visible,
  .switch:focus-visible {
    outline-color: Highlight;
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .install-cmd,
  .panel-copy,
  .band-link,
  .reading-p a,
  .field input,
  .switch,
  .switch__thumb,
  .footer-links a {
    transition-duration: 0s;
  }
}
</style>
