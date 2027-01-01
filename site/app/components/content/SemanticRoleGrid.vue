<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"

defineProps<{
  section: "surfaces-scrim" | "accent-pairing" | "additional-groups"
}>()

const { isDark } = useAppearance()
const probeEl = ref<HTMLSpanElement | null>(null)
const isMounted = ref(false)
const resolved = ref<Record<string, string>>({})
let observer: MutationObserver | undefined

const staticTokenDefaults: Record<string, { paper: string, ink: string }> = {
  "surface-canvas": { paper: "#f8f8f7", ink: "#131318" },
  "surface-panel": { paper: "#f3f2f1", ink: "#1a191f" },
  "surface-elevated": { paper: "#fdfcfb", ink: "#222127" },
  "surface-subtle": { paper: "#eeeeed", ink: "#2b2a30" },
  "surface-muted": { paper: "#e2e1e0", ink: "#36363d" },
  "scrim": { paper: "rgb(22 22 21 / 36%)", ink: "rgb(10 10 14 / 64%)" },
  "accent-primary": { paper: "#c7b6f5", ink: "#66569d" },
  "accent-soft": { paper: "#eee8ff", ink: "#2c2644" },
  "text-accent": { paper: "#66569d", ink: "#c7b6f5" },
  "text-primary": { paper: "#161615", ink: "#e8e7ec" },
  "text-secondary": { paper: "#4e4d4b", ink: "#cacad0" },
  "text-muted": { paper: "#646361", ink: "#a4a3ac" },
  "text-accent-hover": { paper: "#51457c", ink: "#ded4ff" },
  "text-inverse": { paper: "#fdfcfb", ink: "#161615" },
  "border-subtle": { paper: "rgb(22 22 21 / 10%)", ink: "rgb(232 231 236 / 10%)" },
  "border-default": { paper: "rgb(22 22 21 / 16%)", ink: "rgb(232 231 236 / 22%)" },
  "border-strong": { paper: "#7a7874", ink: "#8a8790" },
  "focus-ring-color": { paper: "#66569d", ink: "#c7b6f5" },
  "focus-ring-on-accent-color": { paper: "#251f3a", ink: "#ffffff" },
  "scrollbar-thumb": { paper: "rgb(22 22 21 / 22%)", ink: "rgb(232 231 236 / 24%)" },
  "scrollbar-thumb-hover": { paper: "rgb(22 22 21 / 36%)", ink: "rgb(232 231 236 / 38%)" },
  "scrollbar-track": { paper: "transparent", ink: "transparent" },
}

const colorTokenNames = Object.keys(staticTokenDefaults)

const surfaceCells = [
  { name: "surface-canvas", desc: "Page ground" },
  { name: "surface-panel", desc: "Sidebar & sheets" },
  { name: "surface-elevated", desc: "Cards & dialogs" },
  { name: "surface-subtle", desc: "Inline code & hover" },
  { name: "surface-muted", desc: "Tracks & wells" },
  { name: "scrim", desc: "Overlay backdrop", isScrim: true },
] as const

const textBorderRows = [
  { name: "text-primary", desc: "Primary headings and body copy", kind: "aa" as const },
  { name: "text-secondary", desc: "Descriptions and supporting labels", kind: "aa" as const },
  { name: "text-muted", desc: "Metadata, captions, and hex readouts", kind: "aa" as const },
  { name: "text-accent", desc: "Links, active states, and UI indicators", kind: "aa" as const },
  { name: "text-accent-hover", desc: "Hovered inline links and accent text", kind: "aa" as const },
  { name: "text-inverse", desc: "Text and checkmarks on --text-accent fills", kind: "inverse" as const },
  { name: "border-subtle", desc: "Hairline dividers and quiet wells", kind: "line" as const },
  { name: "border-default", desc: "Card and panel containers", kind: "line" as const },
  { name: "border-strong", desc: "Input outlines (>= 3:1 non-text contrast)", kind: "line" as const },
]

const statusFamilies = [
  { key: "success", label: "Success" },
  { key: "warning", label: "Warning" },
  { key: "danger", label: "Danger" },
  { key: "info", label: "Info" },
] as const

function formatComputedColor(raw: string): string {
  const trimmed = raw.trim()
  const commaMatch = trimmed.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d*\.?\d+))?\s*\)$/i)
  const spaceMatch = trimmed.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)(?:\s*\/\s*(\d*\.?\d+%?))?\s*\)$/i)
  const match = commaMatch ?? spaceMatch
  if (!match)
    return trimmed || "—"

  const r = Math.round(Number(match[1]))
  const g = Math.round(Number(match[2]))
  const b = Math.round(Number(match[3]))
  const rawAlpha = match[4]
  let alpha = 1
  if (rawAlpha !== undefined) {
    alpha = rawAlpha.endsWith("%")
      ? Number.parseFloat(rawAlpha) / 100
      : Number.parseFloat(rawAlpha)
  }

  if (Number.isFinite(alpha) && alpha === 0 && r === 0 && g === 0 && b === 0)
    return "transparent"

  if (Number.isFinite(alpha) && alpha < 0.999) {
    const pct = Math.round(alpha * 100)
    return `rgb(${r} ${g} ${b} / ${pct}%)`
  }

  return `#${[r, g, b].map(channel => channel.toString(16).padStart(2, "0")).join("")}`
}

function measure() {
  const probe = probeEl.value
  if (!probe || typeof window === "undefined")
    return
  const next: Record<string, string> = {}
  for (const name of colorTokenNames) {
    probe.style.color = `var(--${name})`
    next[name] = formatComputedColor(window.getComputedStyle(probe).color)
  }
  probe.style.color = ""
  resolved.value = next
}

function val(name: string): string {
  return resolved.value[name] ?? staticTokenDefaults[name]?.paper ?? "—"
}

function paperDefault(name: string): string {
  return staticTokenDefaults[name]?.paper ?? "—"
}

function inkDefault(name: string): string {
  return staticTokenDefaults[name]?.ink ?? "—"
}

watch(isDark, async () => {
  await nextTick()
  measure()
})

onMounted(() => {
  measure()
  isMounted.value = true
  observer = new MutationObserver(measure)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>

<template>
  <div class="sem-block">
    <span ref="probeEl" class="sem-probe" aria-hidden="true" />

    <!-- Section 1: Surfaces & scrim 3x2 flat hairline matrix -->
    <div v-if="section === 'surfaces-scrim'" class="token-matrix">
      <div
        v-for="cell in surfaceCells"
        :key="cell.name"
        class="token-cell"
        :data-semantic-token="cell.name"
      >
        <div
          v-if="'isScrim' in cell && cell.isScrim"
          class="swatch-well swatch-scrim"
          data-semantic-swatch
        />
        <div
          v-else
          class="swatch-well"
          data-semantic-swatch
          :style="{ background: `var(--${cell.name})` }"
        />
        <div>
          <div class="token-name" translate="no">--{{ cell.name }}</div>
          <div class="token-row">
            <span>{{ cell.desc }}</span>
            <span v-if="isMounted" class="token-val" data-semantic-value translate="no">{{ val(cell.name) }}</span>
            <span v-else class="token-val" data-semantic-value translate="no">
              <span class="only-paper">{{ paperDefault(cell.name) }}</span>
              <span class="only-ink">{{ inkDefault(cell.name) }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Section 2: Accent & contrast pairing 3-col flat matrix + Contrast rule -->
    <template v-else-if="section === 'accent-pairing'">
      <div class="token-matrix">
        <div class="token-cell" data-semantic-token="accent-primary">
          <div class="accent-sample" style="background: var(--accent-primary); color: var(--accent-contrast);">
            --accent-contrast on primary
          </div>
          <div>
            <div class="token-name" translate="no">--accent-primary</div>
            <div class="token-row">
              <span>
                <span class="only-paper">On primary: 6.19:1 AA</span>
                <span class="only-ink">On primary: 6.21:1 AA</span>
              </span>
              <span v-if="isMounted" class="token-val" data-semantic-value translate="no">{{ val("accent-primary") }}</span>
              <span v-else class="token-val" data-semantic-value translate="no">
                <span class="only-paper">{{ paperDefault("accent-primary") }}</span>
                <span class="only-ink">{{ inkDefault("accent-primary") }}</span>
              </span>
            </div>
          </div>
        </div>

        <div class="token-cell" data-semantic-token="accent-soft">
          <div class="accent-sample" style="background: var(--accent-soft); color: var(--text-accent);">
            --text-accent on soft
          </div>
          <div>
            <div class="token-name" translate="no">--accent-soft</div>
            <div class="token-row">
              <span>Active pill &amp; tint</span>
              <span v-if="isMounted" class="token-val" data-semantic-value translate="no">{{ val("accent-soft") }}</span>
              <span v-else class="token-val" data-semantic-value translate="no">
                <span class="only-paper">{{ paperDefault("accent-soft") }}</span>
                <span class="only-ink">{{ inkDefault("accent-soft") }}</span>
              </span>
            </div>
          </div>
        </div>

        <div class="token-cell" data-semantic-token="text-accent">
          <div class="accent-sample" style="background: var(--surface-canvas); color: var(--text-accent);">
            Links &amp; indicators
          </div>
          <div>
            <div class="token-name" translate="no">--text-accent</div>
            <div class="token-row">
              <span>Text &amp; UI indicator (&gt;= 3:1)</span>
              <span v-if="isMounted" class="token-val" data-semantic-value translate="no">{{ val("text-accent") }}</span>
              <span v-else class="token-val" data-semantic-value translate="no">
                <span class="only-paper">{{ paperDefault("text-accent") }}</span>
                <span class="only-ink">{{ inkDefault("text-accent") }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="role-note">
        <strong>Contrast rule:</strong> Pair <code class="inline-code">--accent-primary</code> with <code class="inline-code">--accent-contrast</code> for filled buttons. On Paper canvas, <code class="inline-code">--accent-primary</code> alone is ~1.7:1, so standalone indicators (switches, checkboxes, bars) and links must use <code class="inline-code">--text-accent</code>.
      </div>
    </template>

    <!-- Section 3: Option 1 grouped live specimen rows + Option 2 live color dots -->
    <template v-else>
      <div class="sub-group">
        <div class="sub-label">Text &amp; borders (9)</div>
        <div class="spec-table">
          <div
            v-for="row in textBorderRows"
            :key="row.name"
            class="spec-row"
            :data-semantic-token="row.name"
          >
            <span
              v-if="row.kind === 'aa'"
              class="sample-aa"
              :style="{ color: `var(--${row.name})` }"
            >Aa</span>
            <span
              v-else-if="row.kind === 'inverse'"
              class="sample-aa"
              style="background: var(--text-accent); color: var(--text-inverse); border-color: transparent;"
            >Aa</span>
            <span v-else class="sample-line">
              <i :style="{ borderColor: `var(--${row.name})` }" />
            </span>

            <span class="tok-code" translate="no">
              <i class="dot" data-semantic-swatch :style="{ background: `var(--${row.name})` }" />
              --{{ row.name }}
            </span>
            <span class="tok-desc">{{ row.desc }}</span>
            <span v-if="isMounted" class="tok-val" data-semantic-value translate="no">{{ val(row.name) }}</span>
            <span v-else class="tok-val" data-semantic-value translate="no">
              <span class="only-paper">{{ paperDefault(row.name) }}</span>
              <span class="only-ink">{{ inkDefault(row.name) }}</span>
            </span>
          </div>
        </div>
      </div>

      <div class="sub-group">
        <div class="sub-label">Status roles (16)</div>
        <div class="spec-table">
          <div v-for="family in statusFamilies" :key="family.key" class="status-row">
            <span
              class="st-badge"
              :style="{
                background: `var(--status-${family.key}-bg)`,
                color: `var(--status-${family.key}-fg)`,
                borderColor: `var(--status-${family.key}-border)`,
              }"
            >{{ family.label }}</span>
            <div class="chip-wrap">
              <span
                v-for="suffix in ['', '-fg', '-bg', '-border']"
                :key="suffix"
                class="tok-pill"
                :data-semantic-token="`status-${family.key}${suffix}`"
                translate="no"
              >
                <i class="dot" data-semantic-swatch :style="{ background: `var(--status-${family.key}${suffix})` }" />
                --status-{{ family.key }}{{ suffix }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="sub-group">
        <div class="sub-label">Focus, scrollbar &amp; reading highlights</div>
        <div class="spec-table">
          <div class="spec-row" data-semantic-token="focus-ring-color">
            <span class="sample-aa" style="outline: 2px solid var(--focus-ring-color); outline-offset: -3px;">::</span>
            <span class="tok-code" translate="no">
              <i class="dot" data-semantic-swatch style="background: var(--focus-ring-color);" />
              --focus-ring-color
            </span>
            <span class="tok-desc">Keyboard :focus-visible outline color on neutral surfaces</span>
            <span v-if="isMounted" class="tok-val" data-semantic-value translate="no">{{ val("focus-ring-color") }}</span>
            <span v-else class="tok-val" data-semantic-value translate="no">
              <span class="only-paper">{{ paperDefault("focus-ring-color") }}</span>
              <span class="only-ink">{{ inkDefault("focus-ring-color") }}</span>
            </span>
          </div>
          <div class="spec-row" data-semantic-token="focus-ring-on-accent-color">
            <span class="sample-aa" style="background: var(--accent-primary); color: var(--accent-contrast); outline: 2px solid var(--focus-ring-on-accent-color); outline-offset: -4px; border-color: transparent;">::</span>
            <span class="tok-code" translate="no">
              <i class="dot" data-semantic-swatch style="background: var(--focus-ring-on-accent-color);" />
              --focus-ring-on-accent-color
            </span>
            <span class="tok-desc">Keyboard :focus-visible outline color on accent fills</span>
            <span v-if="isMounted" class="tok-val" data-semantic-value translate="no">{{ val("focus-ring-on-accent-color") }}</span>
            <span v-else class="tok-val" data-semantic-value translate="no">
              <span class="only-paper">{{ paperDefault("focus-ring-on-accent-color") }}</span>
              <span class="only-ink">{{ inkDefault("focus-ring-on-accent-color") }}</span>
            </span>
          </div>
          <div class="spec-row" data-semantic-token="scrollbar-thumb">
            <span class="sample-line"><i style="border-top-width: 6px; border-radius: 99px; border-color: var(--scrollbar-thumb);" /></span>
            <span class="tok-code" translate="no">
              <i class="dot" data-semantic-swatch style="background: var(--scrollbar-thumb);" />
              --scrollbar-thumb
            </span>
            <span class="tok-desc">Resting thumb color for opt-in .scrollbar-thin</span>
            <span v-if="isMounted" class="tok-val" data-semantic-value translate="no">{{ val("scrollbar-thumb") }}</span>
            <span v-else class="tok-val" data-semantic-value translate="no">
              <span class="only-paper">{{ paperDefault("scrollbar-thumb") }}</span>
              <span class="only-ink">{{ inkDefault("scrollbar-thumb") }}</span>
            </span>
          </div>
          <div class="spec-row" data-semantic-token="scrollbar-track">
            <span class="sample-line"><i style="border-top-width: 6px; border-radius: 99px; border-color: var(--border-subtle);" /></span>
            <span class="tok-code" translate="no">
              <i class="dot" data-semantic-swatch style="background: var(--scrollbar-track);" />
              --scrollbar-track
            </span>
            <span class="tok-desc">Scrollbar track background (transparent by default)</span>
            <span v-if="isMounted" class="tok-val" data-semantic-value translate="no">{{ val("scrollbar-track") }}</span>
            <span v-else class="tok-val" data-semantic-value translate="no">
              <span class="only-paper">{{ paperDefault("scrollbar-track") }}</span>
              <span class="only-ink">{{ inkDefault("scrollbar-track") }}</span>
            </span>
          </div>
          <div class="spec-row">
            <span class="sample-aa" style="font-family: var(--font-reading);">65</span>
            <span class="tok-code" translate="no">--reading-measure</span>
            <span class="tok-desc">Long-form prose measure (24 reading tokens)</span>
            <span class="tok-val" translate="no">65ch</span>
          </div>
          <div class="spec-row">
            <span class="sample-aa" style="font-family: var(--font-mono); font-size: 12px;">0.94</span>
            <span class="tok-code" translate="no">--reading-code-font-size</span>
            <span class="tok-desc">Optical monospace scale inside reading prose</span>
            <span class="tok-val" translate="no">0.9375em</span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.sem-block {
  margin: 16px 0 28px;
}

.sem-probe {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  visibility: hidden;
  pointer-events: none;
}

.token-matrix {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--border-subtle);
  border-left: 1px solid var(--border-subtle);
}

.token-cell {
  padding: 20px;
  border-right: 1px solid var(--border-subtle);
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--surface-canvas);
  min-width: 0;
}

.token-cell:hover {
  background: var(--surface-panel);
}

.swatch-well {
  height: 56px;
  border-radius: var(--radius-control);
  border: 1px solid var(--border-subtle);
}

.swatch-scrim {
  background-image:
    linear-gradient(45deg, var(--surface-muted) 25%, transparent 25%),
    linear-gradient(-45deg, var(--surface-muted) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, var(--surface-muted) 75%),
    linear-gradient(-45deg, transparent 75%, var(--surface-muted) 75%);
  background-size: 12px 12px;
  background-position: 0 0, 0 6px, 6px -6px, -6px 0;
  position: relative;
  overflow: hidden;
}

.swatch-scrim::after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--scrim);
}

.accent-sample {
  height: 56px;
  border-radius: var(--radius-control);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 12px;
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
  border: 1px solid var(--border-subtle);
  text-align: center;
}

.token-name {
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 18px;
  color: var(--text-primary);
}

.token-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-top: 4px;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.token-val {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.role-note {
  margin-top: 16px;
  border-radius: var(--radius-card);
  border: 1px solid var(--border-subtle);
  background: var(--surface-panel);
  padding: 16px 20px;
  font-size: var(--text-sm);
  line-height: 1.6;
  color: var(--text-secondary);
}

.role-note strong {
  color: var(--text-primary);
}

.sub-group {
  margin-bottom: 28px;
}

.sub-group:last-child {
  margin-bottom: 0;
}

.sub-label {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  margin-bottom: 10px;
}

.spec-table {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--border-subtle);
}

.spec-row {
  display: grid;
  grid-template-columns: 68px 236px minmax(0, 1fr) minmax(136px, auto);
  gap: 16px;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid var(--border-subtle);
}

.sample-aa {
  width: 52px;
  height: 32px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--surface-panel);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: var(--font-weight-semibold);
}

.sample-line {
  width: 52px;
  height: 32px;
  border-radius: var(--radius-sm);
  background: var(--surface-panel);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
}

.sample-line i {
  display: block;
  width: 100%;
  height: 0;
  border-top-width: 2px;
  border-top-style: solid;
}

.tok-code {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-primary);
  white-space: nowrap;
}

.dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: var(--radius-full);
  border: 1px solid var(--border-default);
  flex-shrink: 0;
}

.tok-desc {
  font-size: 13px;
  color: var(--text-secondary);
}

.tok-val {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.status-row {
  display: grid;
  grid-template-columns: 104px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid var(--border-subtle);
}

.st-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-medium);
  width: fit-content;
}

.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tok-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-control);
  border: 1px solid var(--border-subtle);
  background: var(--surface-elevated);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-primary);
  white-space: nowrap;
}

@media (max-width: 899px) {
  .token-matrix {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .spec-row {
    grid-template-columns: 56px minmax(0, 1fr);
    gap: 8px 12px;
  }

  .tok-desc,
  .tok-val {
    grid-column: 2;
    text-align: left;
  }
}

@media (max-width: 639px) {
  .token-matrix {
    grid-template-columns: minmax(0, 1fr);
  }

  .tok-code {
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .status-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
}
</style>
