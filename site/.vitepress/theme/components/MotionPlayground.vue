<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue"
import motionCss from "../../../../packages/theme/src/foundation/motion.css?raw"
import transitionsCss from "../../../../packages/theme/src/layers/transitions.css?raw"
import {
  type PlaybackScale,
  formatScaledDuration,
  playbackScale,
  reducedMotionActive,
  setPlaybackScale,
  subscribeReducedMotion,
} from "./motion-playback"
import { byPrefix, parseTokens } from "./token-utils"

const props = defineProps<{
  section: "controls" | "durations" | "roles" | "curves" | "composites" | "patterns"
}>()

const motionTokens = computed(() => parseTokens(motionCss))
const transitionTokens = computed(() => parseTokens(transitionsCss))

const durationMsByName = computed(() => {
  const map = new Map<string, number>()
  for (const token of byPrefix(motionTokens.value, "duration-")) {
    const parsed = Number.parseFloat(token.value)
    map.set(token.name, Number.isFinite(parsed) ? parsed : 0)
  }
  return map
})

const durationNotes: Record<string, string> = {
  "duration-instant": "No transition, instant focus, or reduced-motion reset",
  "duration-fast": "Micro-interaction feedback and regular element exits",
  "duration-normal": "Light fades and large modal or drawer exits",
  "duration-slow": "Surface fill, border, shadow, and entry opacity",
  "duration-relaxed": "Panels, overlays, and card entry reveals",
  "duration-slower": "Controlled height expansion and layout shifts",
}

const physicalDurations = computed(() =>
  byPrefix(motionTokens.value, "duration-").map((token) => ({
    ...token,
    shortName: token.name.replace("duration-", ""),
    ms: durationMsByName.value.get(token.name) ?? 0,
    note: durationNotes[token.name] ?? "",
  })),
)

const roleNotes: Record<string, string> = {
  "motion-duration-feedback": "Click, toggle, micro-interaction feedback, and optional focus transition",
  "motion-duration-exit": "Regular exits (use --duration-normal 180ms for large modals and drawers)",
  "motion-duration-surface": "Card/panel hover fill, border, shadow, and entry opacity transitions",
  "motion-duration-enter": "Panel, overlay, and card entry reveals",
  "motion-duration-layout": "Controlled container height expansion and layout shifts",
}

const semanticRoles = computed(() =>
  byPrefix(transitionTokens.value, "motion-duration-").map((token) => {
    const refMatch = token.value.match(/var\(--([a-z0-9-]+)\)/)
    const physicalName = refMatch ? refMatch[1] : ""
    const ms = durationMsByName.value.get(physicalName) ?? 0
    return {
      ...token,
      shortName: token.name.replace("motion-duration-", ""),
      physicalName,
      ms,
      note: roleNotes[token.name] ?? "",
    }
  }),
)

const curveMeta: Record<string, { role: string, points: [number, number, number, number] }> = {
  "ease-standard": { role: "Color, border, shadow, and routine state changes", points: [0.2, 0, 0, 1] },
  "ease-out-soft": { role: "Entry displacement and calm settle", points: [0.16, 1, 0.3, 1] },
  "ease-in-soft": { role: "Exit acceleration and collapse", points: [0.7, 0, 0.84, 0] },
  "ease-emphasized": { role: "Pop reveals and larger container presentations", points: [0.05, 0.7, 0.1, 1] },
}

const easingCurves = computed(() =>
  byPrefix(motionTokens.value, "ease-").map((token) => {
    const meta = curveMeta[token.name] ?? { role: "", points: [0.2, 0, 0, 1] as [number, number, number, number] }
    const [x1, y1, x2, y2] = meta.points
    const pad = 6
    const span = 26
    const sx = (value: number) => (pad + value * span).toFixed(1)
    const sy = (value: number) => (pad + (1 - value) * span).toFixed(1)
    return {
      ...token,
      role: meta.role,
      compactBezier: token.value.replace("cubic-bezier", ""),
      pathD: `M ${sx(0)} ${sy(0)} C ${sx(x1)} ${sy(y1)}, ${sx(x2)} ${sy(y2)}, ${sx(1)} ${sy(1)}`,
      diag: { x1: sx(0), y1: sy(0), x2: sx(1), y2: sy(1) },
    }
  }),
)

const compositeTransitions = computed(() =>
  byPrefix(transitionTokens.value, "transition-").map((token) => {
    const summaries: Record<string, { durationLabel: string, note: string }> = {
      "transition-interactive": {
        durationLabel: "120ms (--motion-duration-feedback)",
        note: "Immediate control feedback across color, background, border, shadow, and transform.",
      },
      "transition-surface": {
        durationLabel: "260ms (--motion-duration-surface)",
        note: "Card, panel, and container elevation changes across background, border, and shadow.",
      },
      "transition-motion": {
        durationLabel: "260ms opacity / 340ms transform",
        note: "Entry and state reveals only. Closing states must override to --motion-duration-exit (120ms) or --duration-normal (180ms) with --ease-in-soft.",
      },
    }
    return {
      ...token,
      ...(summaries[token.name] ?? { durationLabel: "", note: token.value }),
    }
  }),
)

const namedAnimations = computed(() =>
  byPrefix(motionTokens.value, "animate-").map((token) => {
    const isPop = token.name === "animate-pop-in"
    return {
      ...token,
      ms: isPop ? 340 : 180,
      note: isPop
        ? "Cross-layer reference to --motion-duration-enter (340ms) with --ease-emphasized; updates automatically when :root overrides --motion-duration-enter."
        : "Opacity-only fade using --duration-normal (180ms) and --ease-standard.",
    }
  }),
)

const componentPatterns = [
  {
    title: "Loading & skeleton",
    tag: "1.6s loop (exempt)",
    body: "Flat pure-color surface breathing between --surface-subtle and --surface-muted (no gradient shimmer), plus a 2px --text-accent scaleX progress line. Static in reduced motion.",
  },
  {
    title: "Hover intent tiers",
    tag: "500 / 700 / 900ms",
    body: "Label 500ms / 400ms warm, Card 700ms / 300ms bridge, Preview 900ms / safePolygon. Action menus remain click-only; hover styles sit inside @media (hover: hover).",
  },
  {
    title: "Form validation",
    tag: "340ms / ±3px opt-in",
    body: "Default grid-template-rows height reveal for inline errors. Optional single ±3px submit-only nudge (transform-only, never on input/blur, disabled in reduced motion).",
  },
  {
    title: "List insert / remove",
    tag: "≤ 520ms total",
    body: "Overlapping 260ms height expand + delayed fade on insert (380ms total); 120ms fade-out then 260ms collapse on remove (380ms total). Never chain 260ms + 340ms.",
  },
  {
    title: "View / content switch",
    tag: "260ms · 6px rise",
    body: "Explicit --motion-duration-surface (260ms) with 6px vertical rise (do not reuse --transition-motion). Outgoing view fades opacity-only in 120ms with zero displacement.",
  },
  {
    title: "Drag & drop reorder",
    tag: "1:1 track",
    body: "Zero transform transition while dragging for 1:1 pointer tracking; drop settle and interruptible sibling displacement run at 260ms with --ease-out-soft (no keyframes).",
  },
] as const

const referenceScales: Array<{ value: PlaybackScale, label: string }> = [
  { value: 1, label: "1×" },
  { value: 0.75, label: "0.75×" },
]

const debugScales: Array<{ value: PlaybackScale, label: string }> = [
  { value: 2, label: "2×" },
  { value: 4, label: "4×" },
  { value: 10, label: "10×" },
]

const activeDurations = ref<Record<string, boolean>>({})
const activeRoles = ref<Record<string, boolean>>({})
const curvesRaced = ref(false)
const activeComposites = ref<Record<string, boolean>>({})
const animKeys = ref<Record<string, number>>({})
const playingAnims = ref<Record<string, boolean>>({})

const timers = new Map<string, ReturnType<typeof setTimeout>>()
let unsubscribeReducedMotion: (() => void) | undefined

function scheduleReset(key: string, delayMs: number, callback: () => void) {
  const existing = timers.get(key)
  if (existing !== undefined)
    clearTimeout(existing)
  timers.set(key, setTimeout(() => {
    timers.delete(key)
    callback()
  }, delayMs))
}

function triggerDuration(name: string, ms: number) {
  activeDurations.value = { ...activeDurations.value, [name]: !activeDurations.value[name] }
  if (!reducedMotionActive.value && activeDurations.value[name]) {
    const scaled = Math.round(ms * playbackScale.value)
    scheduleReset(`dur:${name}`, scaled + 450, () => {
      activeDurations.value = { ...activeDurations.value, [name]: false }
    })
  }
}

function playAllDurations() {
  const next: Record<string, boolean> = {}
  for (const token of physicalDurations.value) {
    next[token.name] = true
    if (!reducedMotionActive.value) {
      const scaled = Math.round(token.ms * playbackScale.value)
      scheduleReset(`dur:${token.name}`, scaled + 450, () => {
        activeDurations.value = { ...activeDurations.value, [token.name]: false }
      })
    }
  }
  activeDurations.value = next
}

function triggerRole(name: string, ms: number) {
  activeRoles.value = { ...activeRoles.value, [name]: !activeRoles.value[name] }
  if (!reducedMotionActive.value && activeRoles.value[name]) {
    const scaled = Math.round(ms * playbackScale.value)
    scheduleReset(`role:${name}`, scaled + 450, () => {
      activeRoles.value = { ...activeRoles.value, [name]: false }
    })
  }
}

function playAllRoles() {
  const next: Record<string, boolean> = {}
  for (const role of semanticRoles.value) {
    next[role.name] = true
    if (!reducedMotionActive.value) {
      const scaled = Math.round(role.ms * playbackScale.value)
      scheduleReset(`role:${role.name}`, scaled + 450, () => {
        activeRoles.value = { ...activeRoles.value, [role.name]: false }
      })
    }
  }
  activeRoles.value = next
}

function toggleCurvesRace() {
  curvesRaced.value = !curvesRaced.value
}

function toggleComposite(name: string) {
  activeComposites.value = { ...activeComposites.value, [name]: !activeComposites.value[name] }
}

async function replayAnimation(name: string) {
  playingAnims.value = { ...playingAnims.value, [name]: false }
  animKeys.value = { ...animKeys.value, [name]: (animKeys.value[name] ?? 0) + 1 }
  await nextTick()
  playingAnims.value = { ...playingAnims.value, [name]: true }
}

const scaleStyle = computed(() => ({
  "--mp-scale": String(reducedMotionActive.value ? 1 : playbackScale.value),
}))

const raceButtonLabel = computed(() =>
  `Race 4 curves (${formatScaledDuration(340, reducedMotionActive.value ? 1 : playbackScale.value)})`,
)

onMounted(() => {
  unsubscribeReducedMotion = subscribeReducedMotion()
})

onBeforeUnmount(() => {
  unsubscribeReducedMotion?.()
  for (const timer of timers.values())
    clearTimeout(timer)
  timers.clear()
})
</script>

<template>
  <div class="mp-root" :style="scaleStyle" :data-motion-section="section">
    <!-- Global two-group playback speed bar -->
    <section v-if="section === 'controls'" class="mp-controls" aria-label="Motion preview speed controls">
      <div class="mp-controls__groups">
        <div class="mp-speed-cluster">
          <span class="mp-speed-label">Reference <span class="mp-speed-sub">(consumer override preview)</span></span>
          <div class="mp-speed-group" role="group" aria-label="Reference playback speed">
            <button
              v-for="option in referenceScales"
              :key="option.value"
              type="button"
              class="mp-speed-btn"
              :class="{ 'is-active': playbackScale === option.value }"
              :aria-pressed="playbackScale === option.value"
              :disabled="reducedMotionActive"
              :data-scale="option.value"
              @click="setPlaybackScale(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
        </div>

        <div class="mp-speed-cluster mp-speed-cluster--debug">
          <span class="mp-speed-label">
            <span class="mp-debug-tag">Debug</span>
            <span>Slow-motion inspection</span>
          </span>
          <div class="mp-speed-group mp-speed-group--debug" role="group" aria-label="Debug slow-motion playback speed">
            <button
              v-for="option in debugScales"
              :key="option.value"
              type="button"
              class="mp-speed-btn mp-speed-btn--debug"
              :class="{ 'is-active': playbackScale === option.value }"
              :aria-pressed="playbackScale === option.value"
              :disabled="reducedMotionActive"
              :data-scale="option.value"
              @click="setPlaybackScale(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
        </div>
      </div>

      <p v-if="reducedMotionActive" class="mp-controls__notice" role="status" data-reduced-motion-notice>
        <code>prefers-reduced-motion: reduce</code> is active — playback transitions clamp to <code>0s</code>, displacement is disabled, and speed scaling is paused.
      </p>
      <p v-else class="mp-controls__hint" data-scale-summary>
        <template v-if="playbackScale === 1">
          Playing at shipped <code>1×</code> timing across all demos below. <code>0.75×</code> illustrates a faster consumer override; debug slow-mo is never persisted.
        </template>
        <template v-else>
          Preview scaled to <code>{{ playbackScale }}×</code> (e.g. <code>{{ formatScaledDuration(340, playbackScale) }}</code> for <code>--duration-relaxed</code>). Preview-only — not a shipped package token.
        </template>
      </p>
    </section>

    <!-- 1. Six physical durations -->
    <section v-else-if="section === 'durations'" class="mp-section">
      <div class="mp-bar">
        <span class="mp-bar__meta">Click any step or play all simultaneously</span>
        <button type="button" class="mp-action-btn" data-play-durations @click="playAllDurations">
          Play all 6 durations
        </button>
      </div>

      <div class="mp-dur-grid">
        <button
          v-for="token in physicalDurations"
          :key="token.name"
          type="button"
          class="mp-dur-card"
          :data-duration-token="token.name"
          @click="triggerDuration(token.name, token.ms)"
        >
          <div class="mp-dur-head">
            <span class="mp-dur-ms" data-duration-label translate="no">{{ formatScaledDuration(token.ms, reducedMotionActive ? 1 : playbackScale) }}</span>
            <span class="mp-dur-short" translate="no">{{ token.shortName }}</span>
          </div>
          <div class="mp-track" aria-hidden="true">
            <span
              class="mp-dur-fill"
              :class="{ 'is-playing': activeDurations[token.name] }"
              :style="{ '--mp-dur': `var(--${token.name})` }"
            />
          </div>
          <div class="mp-tok-code" translate="no">--{{ token.name }}</div>
          <div class="mp-note">{{ token.note }}</div>
        </button>
      </div>
    </section>

    <!-- 2. Five :root semantic duration roles -->
    <section v-else-if="section === 'roles'" class="mp-section">
      <div class="mp-bar">
        <span class="mp-bar__meta">Five <code>:root</code> semantic roles from <code>layers/transitions.css</code></span>
        <button type="button" class="mp-action-btn" data-play-roles @click="playAllRoles">
          Play all 5 roles
        </button>
      </div>

      <div class="mp-role-grid">
        <button
          v-for="role in semanticRoles"
          :key="role.name"
          type="button"
          class="mp-role-card"
          :data-role-token="role.name"
          @click="triggerRole(role.name, role.ms)"
        >
          <div class="mp-role-head">
            <span class="mp-tok-code" translate="no">--{{ role.name }}</span>
            <span class="mp-role-ms" translate="no">{{ formatScaledDuration(role.ms, reducedMotionActive ? 1 : playbackScale) }}</span>
          </div>
          <div class="mp-role-map" translate="no">→ --{{ role.physicalName }}</div>
          <div class="mp-track" aria-hidden="true">
            <span
              class="mp-role-fill"
              :class="{ 'is-playing': activeRoles[role.name] }"
              :style="{ '--mp-dur': `var(--${role.name})` }"
            />
          </div>
          <div class="mp-note">{{ role.note }}</div>
        </button>
      </div>
    </section>

    <!-- 3. Four bezier easing curves + container-query race rail -->
    <section v-else-if="section === 'curves'" class="mp-section">
      <div class="mp-bar">
        <span class="mp-bar__meta">Four shipped curves — no springs, no bounce</span>
        <button type="button" class="mp-action-btn mp-action-btn--primary" data-race-curves @click="toggleCurvesRace">
          {{ raceButtonLabel }}
        </button>
      </div>

      <div class="mp-curve-list">
        <article
          v-for="curve in easingCurves"
          :key="curve.name"
          class="mp-curve-row"
          :data-curve-token="curve.name"
        >
          <svg class="mp-curve-svg" viewBox="0 0 38 38" aria-hidden="true">
            <line
              :x1="curve.diag.x1"
              :y1="curve.diag.y1"
              :x2="curve.diag.x2"
              :y2="curve.diag.y2"
              stroke="currentColor"
              stroke-opacity="0.2"
              stroke-dasharray="2 2"
            />
            <path
              :d="curve.pathD"
              fill="none"
              stroke="var(--text-accent)"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>

          <div class="mp-curve-meta min-w-0">
            <div class="mp-tok-code" translate="no">--{{ curve.name }}</div>
            <div class="mp-curve-bez" translate="no">{{ curve.compactBezier }}</div>
          </div>

          <div class="mp-race-rail" aria-hidden="true">
            <div class="mp-race-lane">
              <span
                class="mp-race-dot"
                :class="{ 'is-raced': curvesRaced }"
                :style="{ '--mp-ease': `var(--${curve.name})` }"
              />
            </div>
          </div>

          <div class="mp-note mp-curve-use">{{ curve.role }}</div>
        </article>
      </div>
    </section>

    <!-- 4. Composite transitions (3) & named animations (2) -->
    <section v-else-if="section === 'composites'" class="mp-section">
      <div class="mp-comp-grid">
        <article
          v-for="item in compositeTransitions"
          :key="item.name"
          class="mp-comp-card"
          :data-composite-token="item.name"
        >
          <div class="mp-comp-top">
            <div class="min-w-0">
              <div class="mp-tok-code" translate="no">--{{ item.name }}</div>
              <div class="mp-comp-sub" translate="no">{{ item.durationLabel }}</div>
            </div>
            <button
              type="button"
              class="mp-action-btn"
              :data-play-composite="item.name"
              @click="toggleComposite(item.name)"
            >
              {{ item.name === "transition-motion" ? (activeComposites[item.name] ? "Exit (120ms)" : "Enter (340ms)") : "Toggle state" }}
            </button>
          </div>

          <div class="mp-comp-stage">
            <div
              class="mp-comp-box"
              :class="[
                `mp-comp-box--${item.name.replace('transition-', '')}`,
                { 'is-active': activeComposites[item.name] },
              ]"
            >
              <span v-if="item.name === 'transition-interactive'">Interactive control</span>
              <span v-else-if="item.name === 'transition-surface'">Elevated card surface</span>
              <span v-else>{{ activeComposites[item.name] ? "Entered · 340ms" : "Closed · 120ms exit" }}</span>
            </div>
          </div>

          <p class="mp-note">{{ item.note }}</p>
        </article>
      </div>

      <div class="mp-anim-grid">
        <article
          v-for="anim in namedAnimations"
          :key="anim.name"
          class="mp-comp-card"
          :data-animate-token="anim.name"
        >
          <div class="mp-comp-top">
            <div class="min-w-0">
              <div class="mp-tok-code" translate="no">--{{ anim.name }}</div>
              <div class="mp-comp-sub" translate="no">{{ formatScaledDuration(anim.ms, reducedMotionActive ? 1 : playbackScale) }}</div>
            </div>
            <button
              type="button"
              class="mp-action-btn"
              :data-play-animate="anim.name"
              @click="replayAnimation(anim.name)"
            >
              Replay
            </button>
          </div>

          <div class="mp-comp-stage">
            <div
              :key="`${anim.name}-${animKeys[anim.name] ?? 0}`"
              class="mp-anim-box"
              :class="[
                anim.name === 'animate-pop-in' ? 'mp-anim-box--pop' : 'mp-anim-box--fade',
                { 'is-playing': playingAnims[anim.name] },
              ]"
            >
              {{ anim.name === "animate-pop-in" ? "Pop-in specimen" : "Fade-in specimen" }}
            </div>
          </div>

          <p class="mp-note">{{ anim.note }}</p>
        </article>
      </div>
    </section>

    <!-- 5. Six component motion patterns (spec reference) -->
    <section v-else-if="section === 'patterns'" class="mp-section">
      <div class="mp-pattern-grid">
        <article
          v-for="pattern in componentPatterns"
          :key="pattern.title"
          class="mp-pattern-card"
        >
          <div class="mp-pattern-head">
            <h3 class="mp-pattern-title">{{ pattern.title }}</h3>
            <span class="mp-pattern-tag" translate="no">{{ pattern.tag }}</span>
          </div>
          <p class="mp-note">{{ pattern.body }}</p>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.mp-root {
  --mp-scale: 1;
}

.mp-section {
  display: grid;
  gap: var(--spacing-3);
  margin-block: var(--spacing-4) var(--spacing-6);
}

.mp-controls {
  display: grid;
  gap: var(--spacing-3);
  margin-block: var(--spacing-4) var(--spacing-6);
  padding: var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-panel);
}

.mp-controls__groups {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-3);
}

.mp-speed-cluster {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  min-width: 0;
}

.mp-speed-label {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-secondary);
}

.mp-speed-sub {
  font-weight: var(--font-weight-regular);
  color: var(--text-muted);
}

.mp-debug-tag {
  display: inline-flex;
  align-items: center;
  padding: 0 var(--spacing-2);
  border-radius: var(--radius-sm);
  border: var(--border-width-surface) dashed var(--text-accent);
  background: var(--accent-soft);
  color: var(--text-accent);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
}

.mp-speed-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-1);
  padding: var(--spacing-1);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
}

.mp-speed-group--debug {
  border-style: dashed;
  border-color: var(--border-strong);
}

.mp-speed-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-3);
  border: var(--border-width-control) solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.mp-speed-btn:hover:not(:disabled) {
  color: var(--text-primary);
  background: var(--surface-subtle);
}

.mp-speed-btn.is-active {
  background: var(--surface-elevated);
  border-color: var(--border-default);
  color: var(--text-primary);
  font-weight: var(--font-weight-bold);
  box-shadow: var(--shadow-card);
}

.mp-speed-btn--debug.is-active {
  background: var(--accent-soft);
  border-color: var(--text-accent);
  color: var(--text-accent);
}

.mp-speed-btn:disabled {
  color: var(--text-muted);
  background: var(--surface-muted);
  cursor: not-allowed;
}

.mp-controls__hint,
.mp-controls__notice {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.mp-controls__notice {
  padding: var(--spacing-2) var(--spacing-3);
  border-radius: var(--radius-sm);
  border: var(--border-width-surface) solid var(--status-info-border);
  background: var(--status-info-bg);
  color: var(--status-info-fg);
}

.mp-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mp-bar__meta {
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.mp-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-4);
  border: var(--border-width-control) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.mp-action-btn:hover {
  border-color: var(--border-strong);
  background: var(--surface-subtle);
}

.mp-action-btn--primary {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
}

.mp-action-btn--primary:hover {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  color: var(--accent-contrast-hover);
}

.mp-speed-btn:focus-visible,
.mp-action-btn:focus-visible,
.mp-dur-card:focus-visible,
.mp-role-card:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.mp-dur-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--spacing-3);
}

.mp-dur-card,
.mp-role-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  min-width: 0;
  min-height: var(--touch-target-min);
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.mp-dur-card:hover,
.mp-role-card:hover {
  border-color: var(--border-strong);
}

.mp-dur-head,
.mp-role-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mp-dur-ms,
.mp-role-ms {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  color: var(--text-accent);
}

.mp-dur-short,
.mp-role-map {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.mp-track {
  height: 0.375rem;
  border-radius: var(--radius-full);
  background: var(--surface-subtle);
  overflow: hidden;
}

.mp-dur-fill,
.mp-role-fill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: var(--radius-full);
  background: var(--text-accent);
  transform-origin: left center;
  transform: scaleX(0.18);
  transition-property: transform;
  transition-duration: calc(var(--mp-dur, 0ms) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mp-dur-fill.is-playing,
.mp-role-fill.is-playing {
  transform: scaleX(1);
}

.mp-role-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(11.5rem, 1fr));
  gap: var(--spacing-3);
}

.mp-tok-code {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.mp-note {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.mp-curve-list {
  display: grid;
  gap: var(--spacing-2);
}

.mp-curve-row {
  display: grid;
  grid-template-columns: 2.5rem minmax(8.5rem, 0.95fr) minmax(7rem, 1.1fr) minmax(0, 0.95fr);
  align-items: center;
  gap: var(--spacing-3);
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.mp-curve-svg {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: var(--radius-sm);
  background: var(--surface-panel);
  border: var(--border-width-surface) solid var(--border-subtle);
  color: var(--text-primary);
}

.mp-curve-bez {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
  overflow-wrap: anywhere;
}

.mp-race-rail {
  min-width: 0;
  padding: 0.25rem;
  border-radius: var(--radius-full);
  background: var(--surface-panel);
  border: var(--border-width-surface) solid var(--border-subtle);
}

.mp-race-lane {
  container-type: inline-size;
  width: 100%;
  height: 1.125rem;
}

.mp-race-dot {
  display: block;
  width: 1.125rem;
  height: 1.125rem;
  border-radius: var(--radius-full);
  background: var(--accent-primary);
  border: 2px solid var(--text-accent);
  transform: translateX(0);
  transition-property: transform;
  transition-duration: calc(var(--duration-relaxed) * var(--mp-scale, 1));
  transition-timing-function: var(--mp-ease, var(--ease-standard));
}

.mp-race-dot.is-raced {
  transform: translateX(calc(100cqw - 100%));
}

.mp-comp-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--spacing-3);
}

.mp-anim-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--spacing-3);
  margin-top: var(--spacing-2);
}

.mp-comp-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  min-width: 0;
  padding: var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.mp-comp-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mp-comp-sub {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.mp-comp-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 4.5rem;
  padding: var(--spacing-3);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
  border: var(--border-width-surface) solid var(--border-subtle);
}

.mp-comp-box,
.mp-anim-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-2) var(--spacing-4);
  border-radius: var(--radius-control);
  border: var(--border-width-control) solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
}

.mp-comp-box--interactive {
  transition-property: color, background-color, border-color, box-shadow, transform;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mp-comp-box--interactive.is-active {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
  transform: translateY(-1px);
}

.mp-comp-box--surface {
  box-shadow: var(--shadow-card);
  transition-property: background-color, border-color, box-shadow;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mp-comp-box--surface.is-active {
  background: var(--accent-soft);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-panel);
}

.mp-comp-box--motion {
  opacity: 0.45;
  transform: translateY(6px);
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mp-comp-box--motion.is-active {
  opacity: 1;
  transform: translateY(0);
  transition-property: opacity, transform;
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard), var(--ease-out-soft);
}

.mp-anim-box--fade.is-playing {
  animation-name: ayingott-fade-in;
  animation-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  animation-timing-function: var(--ease-standard);
  animation-fill-mode: both;
}

.mp-anim-box--pop.is-playing {
  animation-name: ayingott-pop-in;
  animation-duration: calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  animation-timing-function: var(--ease-emphasized);
  animation-fill-mode: both;
}

.mp-pattern-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--spacing-3);
}

.mp-pattern-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  min-width: 0;
  padding: var(--spacing-3) var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.mp-pattern-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mp-pattern-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.mp-pattern-tag {
  padding: 0 var(--spacing-2);
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--text-accent);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
}

@media (max-width: 639px) {
  .mp-dur-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mp-curve-row {
    grid-template-columns: 1fr;
  }

  .mp-anim-grid,
  .mp-pattern-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 359px) {
  .mp-dur-grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mp-speed-btn,
  .mp-action-btn,
  .mp-dur-card,
  .mp-role-card,
  .mp-dur-fill,
  .mp-role-fill,
  .mp-race-dot,
  .mp-comp-box,
  .mp-comp-box--interactive,
  .mp-comp-box--surface,
  .mp-comp-box--motion {
    transition-duration: 0s !important;
  }

  .mp-anim-box,
  .mp-anim-box--fade.is-playing,
  .mp-anim-box--pop.is-playing {
    animation-duration: 0s !important;
  }

  .mp-race-dot.is-raced,
  .mp-comp-box--interactive.is-active,
  .mp-comp-box--motion,
  .mp-comp-box--motion.is-active {
    transform: none !important;
  }
}
</style>
