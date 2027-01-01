<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import motionCss from "../../../../packages/theme/src/foundation/motion.css?raw"
import transitionsCss from "../../../../packages/theme/src/layers/transitions.css?raw"
import {
  type MotionTabId,
  type PlaybackScale,
  activeMotionTab,
  formatScaledDuration,
  playbackScale,
  reducedMotionActive,
  setActiveMotionTab,
  setPlaybackScale,
  subscribeMotionTabHash,
  subscribeReducedMotion,
} from "./motion-playback"
import { byPrefix, parseTokens } from "./token-utils"

const props = defineProps<{
  section: "controls" | "durations" | "roles" | "curves" | "composites"
}>()

type PulsePhase = "idle" | "reset" | "playing" | "returning"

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

const durationMeta: Record<string, { note: string, ratio: string }> = {
  "duration-instant": { note: "Reset / 0ms", ratio: "—" },
  "duration-fast": { note: "Feedback / exit", ratio: "—" },
  "duration-normal": { note: "Large exit", ratio: "1.50×" },
  "duration-slow": { note: "Surface calm", ratio: "1.44×" },
  "duration-relaxed": { note: "Entry settle", ratio: "1.31×" },
  "duration-slower": { note: "Layout shift", ratio: "1.24×" },
}

const physicalDurations = computed(() =>
  byPrefix(motionTokens.value, "duration-").map((token) => {
    const meta = durationMeta[token.name] ?? { note: "", ratio: "—" }
    return {
      ...token,
      shortName: token.name.replace("duration-", ""),
      ms: durationMsByName.value.get(token.name) ?? 0,
      note: meta.note,
      ratio: meta.ratio,
      isRelaxed: token.name === "duration-relaxed",
    }
  }),
)

const roleNotes: Record<string, string> = {
  "motion-duration-feedback": "Click, toggle, micro-interaction",
  "motion-duration-exit": "Regular exits (180ms large)",
  "motion-duration-surface": "Surface fill, border, shadow",
  "motion-duration-enter": "Panel, overlay, card reveal",
  "motion-duration-layout": "Height expand & layout shift",
}

const semanticRoles = computed(() =>
  byPrefix(transitionTokens.value, "motion-duration-").map((token) => {
    const refMatch = token.value.match(/var\(--([a-z0-9-]+)\)/)
    const physicalName = refMatch?.[1] ?? ""
    const ms = durationMsByName.value.get(physicalName) ?? 0
    return {
      ...token,
      shortName: token.name.replace("motion-duration-", ""),
      physicalName,
      physicalShort: physicalName.replace("duration-", ""),
      ms,
      note: roleNotes[token.name] ?? "",
    }
  }),
)

const curveOrder = ["ease-standard", "ease-out-soft", "ease-in-soft", "ease-emphasized"]

const curveMeta: Record<string, { role: string, points: [number, number, number, number] }> = {
  "ease-standard": { role: "Color, border, shadow & state shifts", points: [0.2, 0, 0, 1] },
  "ease-out-soft": { role: "Entry displacement & calm settle", points: [0.16, 1, 0.3, 1] },
  "ease-in-soft": { role: "Exit acceleration & collapse", points: [0.7, 0, 0.84, 0] },
  "ease-emphasized": { role: "Pop reveals & large containers", points: [0.05, 0.7, 0.1, 1] },
}

const easingCurves = computed(() => {
  const parsed = byPrefix(motionTokens.value, "ease-")
  const ordered = [...parsed].sort((a, b) => {
    const ai = curveOrder.indexOf(a.name)
    const bi = curveOrder.indexOf(b.name)
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
  })
  return ordered.map((token) => {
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
      start: { x: sx(0), y: sy(0) },
      end: { x: sx(1), y: sy(1) },
    }
  })
})

const compositeTransitions = computed(() =>
  byPrefix(transitionTokens.value, "transition-").map((token) => {
    const summaries: Record<string, { durationLabel: string, note: string }> = {
      "transition-interactive": {
        durationLabel: "120ms · feedback",
        note: "Immediate control feedback across color, fill, border, shadow, and transform.",
      },
      "transition-surface": {
        durationLabel: "260ms · surface",
        note: "Card and panel elevation shifts across background, border, and shadow.",
      },
      "transition-motion": {
        durationLabel: "260ms opacity / 340ms transform",
        note: "Entry only; closing overrides to --motion-duration-exit (120ms) with --ease-in-soft.",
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
        ? "References --motion-duration-enter (340ms) with --ease-emphasized so :root overrides cascade together."
        : "Opacity-only fade using --duration-normal (180ms) and --ease-standard.",
    }
  }),
)

const referenceScales: Array<{ value: PlaybackScale, label: string }> = [
  { value: 1, label: "1×" },
  { value: 0.75, label: "0.75×" },
]

const debugScales: Array<{ value: PlaybackScale, label: string }> = [
  { value: 2, label: "2×" },
  { value: 4, label: "4×" },
]

const motionTabs: Array<{ id: MotionTabId, label: string }> = [
  { id: "tokens", label: "Tokens & Curves" },
  { id: "micro", label: "Micro & Overlays" },
  { id: "patterns", label: "Component Patterns" },
]

const tabListEl = ref<HTMLElement | null>(null)
const tabThumbX = ref(0)
const tabThumbW = ref(0)
const tabThumbReady = ref(false)
let tabResizeObserver: ResizeObserver | undefined
let unsubscribeTabHash: (() => void) | undefined

function syncTabThumb() {
  const container = tabListEl.value
  if (!container)
    return
  const activeBtn = container.querySelector<HTMLElement>(`[data-motion-tab="${activeMotionTab.value}"]`)
  if (!activeBtn)
    return
  tabThumbX.value = activeBtn.offsetLeft
  tabThumbW.value = activeBtn.offsetWidth
}

function selectMotionTab(tab: MotionTabId) {
  setActiveMotionTab(tab)
  nextTick(syncTabThumb)
}

watch(activeMotionTab, () => {
  nextTick(syncTabThumb)
})

const tabThumbStyle = computed(() => ({
  "--thumb-x": `${tabThumbX.value}px`,
  "--thumb-w": `${tabThumbW.value}px`,
}))

const durationPhases = ref<Record<string, PulsePhase>>({})
const rolePhases = ref<Record<string, PulsePhase>>({})
const curveRacedMap = ref<Record<string, boolean>>({})
const activeComposites = ref<Record<string, boolean>>({})
const animKeys = ref<Record<string, number>>({})
const playingAnims = ref<Record<string, boolean>>({})

const timers = new Map<string, ReturnType<typeof setTimeout>>()
const rafs = new Map<string, number>()
let unsubscribeReducedMotion: (() => void) | undefined

function clearPending(key: string) {
  const existingTimer = timers.get(key)
  if (existingTimer !== undefined) {
    clearTimeout(existingTimer)
    timers.delete(key)
  }
  const existingRaf = rafs.get(key)
  if (existingRaf !== undefined) {
    cancelAnimationFrame(existingRaf)
    rafs.delete(key)
  }
}

function scheduleTimer(key: string, delayMs: number, callback: () => void) {
  clearPending(key)
  timers.set(key, setTimeout(() => {
    timers.delete(key)
    callback()
  }, delayMs))
}

function runPulse(
  mapRef: typeof durationPhases,
  keyPrefix: string,
  name: string,
  ms: number,
) {
  const key = `${keyPrefix}:${name}`
  clearPending(key)

  if (reducedMotionActive.value) {
    mapRef.value = { ...mapRef.value, [name]: "playing" }
    scheduleTimer(key, 350, () => {
      mapRef.value = { ...mapRef.value, [name]: "idle" }
    })
    return
  }

  mapRef.value = { ...mapRef.value, [name]: "reset" }
  const firstFrame = requestAnimationFrame(() => {
    const secondFrame = requestAnimationFrame(() => {
      rafs.delete(key)
      mapRef.value = { ...mapRef.value, [name]: "playing" }
      const scaled = Math.round(ms * playbackScale.value)
      scheduleTimer(key, scaled + 320, () => {
        mapRef.value = { ...mapRef.value, [name]: "returning" }
        scheduleTimer(key, 200, () => {
          mapRef.value = { ...mapRef.value, [name]: "idle" }
        })
      })
    })
    rafs.set(key, secondFrame)
  })
  rafs.set(key, firstFrame)
}

function triggerDuration(name: string, ms: number) {
  runPulse(durationPhases, "dur", name, ms)
}

function playAllDurations() {
  for (const token of physicalDurations.value)
    runPulse(durationPhases, "dur", token.name, token.ms)
}

function triggerRole(name: string, ms: number) {
  runPulse(rolePhases, "role", name, ms)
}

function playAllRoles() {
  for (const role of semanticRoles.value)
    runPulse(rolePhases, "role", role.name, role.ms)
}

function phaseClass(phase: PulsePhase | undefined) {
  if (phase === "reset")
    return "is-reset"
  if (phase === "playing")
    return "is-playing"
  if (phase === "returning")
    return "is-returning"
  return ""
}

function raceAllCurves() {
  const allAtEnd = easingCurves.value.every(curve => curveRacedMap.value[curve.name])
  const nextState = !allAtEnd
  const next: Record<string, boolean> = {}
  for (const curve of easingCurves.value)
    next[curve.name] = nextState
  curveRacedMap.value = next
}

function resetCurves() {
  const next: Record<string, boolean> = {}
  for (const curve of easingCurves.value)
    next[curve.name] = false
  curveRacedMap.value = next
}

function toggleSoloCurve(name: string) {
  curveRacedMap.value = {
    ...curveRacedMap.value,
    [name]: !curveRacedMap.value[name],
  }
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
  if (props.section === "controls") {
    unsubscribeTabHash = subscribeMotionTabHash()
    nextTick(() => {
      syncTabThumb()
      requestAnimationFrame(() => {
        tabThumbReady.value = true
      })
    })
    if (typeof ResizeObserver !== "undefined" && tabListEl.value) {
      tabResizeObserver = new ResizeObserver(() => syncTabThumb())
      tabResizeObserver.observe(tabListEl.value)
    }
    if (typeof document !== "undefined" && document.fonts && document.fonts.status !== "loaded") {
      void document.fonts.ready.then(() => {
        syncTabThumb()
      })
    }
  }
})

onBeforeUnmount(() => {
  unsubscribeReducedMotion?.()
  unsubscribeTabHash?.()
  tabResizeObserver?.disconnect()
  for (const timer of timers.values())
    clearTimeout(timer)
  timers.clear()
  for (const frame of rafs.values())
    cancelAnimationFrame(frame)
  rafs.clear()
})
</script>

<template>
  <div
    class="mp-root"
    :class="{ 'mp-root--controls': section === 'controls' }"
    :style="scaleStyle"
    :data-motion-section="section"
  >
    <!-- Unified single-row sticky bar (<= 48px at 1280px): 3-Tab slider + speed capsule -->
    <section v-if="section === 'controls'" class="mp-controls-wrap" aria-label="Motion navigation and playback speed">
      <div class="mp-controls-bar" data-motion-controls>
        <div
          ref="tabListEl"
          class="pi-tabs"
          role="tablist"
          aria-label="Motion showcase sections"
        >
          <span
            class="pi-tabs-thumb"
            :class="{ 'is-ready': tabThumbReady }"
            :style="tabThumbStyle"
            aria-hidden="true"
          />
          <button
            v-for="tab in motionTabs"
            :id="`motion-tab-${tab.id}`"
            :key="tab.id"
            type="button"
            role="tab"
            class="pi-tab"
            :aria-selected="activeMotionTab === tab.id"
            :aria-controls="`motion-tabpanel-${tab.id}`"
            :data-motion-tab="tab.id"
            @click="selectMotionTab(tab.id)"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="mp-speed-capsule" role="group" aria-label="Comparison playback speed">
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
          <span class="mp-speed-divider" aria-hidden="true" />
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

      <p v-if="reducedMotionActive" class="mp-controls__notice" role="status" data-reduced-motion-notice>
        <code>prefers-reduced-motion: reduce</code> active — playback clamped to <code>0s</code> and scaling disabled.
      </p>
    </section>

    <!-- 1. Six physical durations (6x1 desktop strip) -->
    <section v-else-if="section === 'durations'" class="mp-section">
      <div class="mp-bar">
        <span class="mp-bar__meta">Click any step to pulse, or play all 6 simultaneously</span>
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
          :class="{ 'is-relaxed': token.isRelaxed }"
          :data-duration-token="token.name"
          @click="triggerDuration(token.name, token.ms)"
        >
          <div class="mp-dur-head">
            <span class="mp-dur-ms" data-duration-label translate="no">{{ formatScaledDuration(token.ms, reducedMotionActive ? 1 : playbackScale) }}</span>
            <span class="mp-dur-ratio" translate="no">{{ token.ratio }}</span>
          </div>
          <div class="mp-track" aria-hidden="true">
            <span
              class="mp-dur-fill"
              :class="phaseClass(durationPhases[token.name])"
              :style="{ '--mp-dur': `var(--${token.name})` }"
            />
          </div>
          <div class="mp-tok-code" translate="no">{{ token.shortName }}</div>
          <div class="mp-note">{{ token.note }}</div>
        </button>
      </div>
    </section>

    <!-- 2. Five :root semantic duration roles (5x1 desktop strip) -->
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
            <span class="mp-tok-code" translate="no">{{ role.shortName }}</span>
            <span class="mp-role-ms" translate="no">{{ formatScaledDuration(role.ms, reducedMotionActive ? 1 : playbackScale) }}</span>
          </div>
          <div class="mp-role-map" translate="no">{{ role.physicalShort }} · --{{ role.name }}</div>
          <div class="mp-track" aria-hidden="true">
            <span
              class="mp-role-fill"
              :class="phaseClass(rolePhases[role.name])"
              :style="{ '--mp-dur': `var(--${role.name})` }"
            />
          </div>
          <div class="mp-note">{{ role.note }}</div>
        </button>
      </div>
    </section>

    <!-- 3. Four bezier easing curves + solo playback + Race/Reset -->
    <section v-else-if="section === 'curves'" class="mp-section">
      <div class="mp-bar">
        <span class="mp-bar__meta">Click any row to solo-preview, or race all 4 curves together</span>
        <div class="mp-bar__actions">
          <button type="button" class="mp-action-btn" data-reset-curves @click="resetCurves">
            Reset
          </button>
          <button type="button" class="mp-action-btn mp-action-btn--primary" data-race-curves @click="raceAllCurves">
            {{ raceButtonLabel }}
          </button>
        </div>
      </div>

      <div class="mp-curve-list">
        <div
          v-for="curve in easingCurves"
          :key="curve.name"
          class="mp-curve-row"
          role="button"
          tabindex="0"
          :aria-label="`Preview ${curve.name} easing curve`"
          :data-curve-token="curve.name"
          @click="toggleSoloCurve(curve.name)"
          @keydown.enter.prevent="toggleSoloCurve(curve.name)"
          @keydown.space.prevent="toggleSoloCurve(curve.name)"
        >
          <svg class="mp-curve-svg" viewBox="0 0 38 38" aria-hidden="true">
            <line
              :x1="curve.start.x"
              :y1="curve.start.y"
              :x2="curve.end.x"
              :y2="curve.end.y"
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
            <circle :cx="curve.start.x" :cy="curve.start.y" r="2.2" fill="var(--text-accent)" />
            <circle :cx="curve.end.x" :cy="curve.end.y" r="2.2" fill="var(--text-accent)" />
          </svg>

          <div class="mp-curve-meta min-w-0">
            <div class="mp-tok-code" translate="no">--{{ curve.name }}</div>
            <div class="mp-curve-bez" translate="no">{{ curve.compactBezier }}</div>
          </div>

          <div class="mp-race-rail" aria-hidden="true">
            <div class="mp-race-lane">
              <span
                class="mp-race-dot"
                :class="{ 'is-raced': curveRacedMap[curve.name] }"
                :style="{ '--mp-ease': `var(--${curve.name})` }"
              />
            </div>
          </div>

          <div class="mp-note mp-curve-use">{{ curve.role }}</div>
        </div>
      </div>
    </section>

    <!-- 4. Composite transitions (3x1) & named animations (2x1) -->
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
              {{ item.name === "transition-motion" ? (activeComposites[item.name] ? "Exit" : "Enter") : "Toggle" }}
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
              <span v-if="item.name === 'transition-interactive'">Interactive</span>
              <span v-else-if="item.name === 'transition-surface'">Surface card</span>
              <span v-else>{{ activeComposites[item.name] ? "Entered · 340ms" : "Closed · 120ms" }}</span>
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
  </div>
</template>

<style scoped>
.mp-root {
  --mp-scale: 1;
  min-width: 0;
  max-width: 100%;
}

.mp-root code {
  font-family: var(--font-mono);
  font-size: 1em;
  line-height: inherit;
  padding: 0.0625rem var(--spacing-1);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-primary);
  transition: none;
}

.mp-root .mp-controls__notice code {
  background: transparent;
  color: inherit;
}

.mp-root--controls {
  margin-block: var(--spacing-3) var(--spacing-5);
}

@media (min-width: 960px) {
  .mp-root--controls {
    position: sticky;
    top: calc(var(--site-header-height, 60px) + 0.5rem);
    z-index: 20;
  }
}

.mp-section {
  display: grid;
  gap: var(--spacing-3);
  margin-block: var(--spacing-4) var(--spacing-6);
}

.mp-controls-wrap {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--spacing-2);
  min-width: 0;
}

.mp-controls-bar {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  min-width: 0;
  max-width: 100%;
  padding: 0 var(--spacing-2);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-panel);
  box-shadow: var(--shadow-card);
}

.pi-tabs {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  scrollbar-width: none;
}

.pi-tabs::-webkit-scrollbar {
  display: none;
}

.pi-tabs-thumb {
  position: absolute;
  top: 4px;
  left: 0;
  height: calc(100% - 8px);
  width: var(--thumb-w, 0px);
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  border: var(--border-width-surface) solid var(--border-default);
  box-shadow: var(--shadow-card);
  transform: translateX(var(--thumb-x, 0px));
  pointer-events: none;
  transition-duration: 0s;
}

.pi-tabs-thumb.is-ready {
  transition-property: transform, width;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.pi-tab {
  position: relative;
  z-index: 1;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-3);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  cursor: pointer;
  touch-action: manipulation;
  transition-property: color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.pi-tab[aria-selected="true"] {
  color: var(--text-primary);
}

@media (hover: hover) {
  .pi-tab:hover {
    color: var(--text-primary);
  }
}

.mp-speed-capsule {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

.mp-speed-divider {
  width: 1px;
  height: 1.125rem;
  margin-inline: 2px;
  background: var(--border-default);
}

.mp-speed-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-2);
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
}

.mp-speed-btn--debug.is-active {
  background: var(--accent-soft);
  border-color: var(--text-accent);
  border-style: dashed;
  color: var(--text-accent);
}

.mp-speed-btn:disabled {
  color: var(--text-muted);
  background: var(--surface-muted);
  cursor: not-allowed;
}

@media (max-width: 767px) {
  .mp-controls-bar {
    flex-wrap: wrap;
    padding: var(--spacing-1) var(--spacing-2);
  }

  .pi-tabs {
    width: 100%;
    overflow-x: auto;
  }

  .mp-speed-capsule {
    width: 100%;
    flex-wrap: wrap;
    justify-content: flex-start;
  }
}

.mp-controls__notice {
  margin: 0;
  padding: var(--spacing-2) var(--spacing-3);
  border-radius: var(--radius-sm);
  border: var(--border-width-surface) solid var(--status-info-border);
  background: var(--status-info-bg);
  color: var(--status-info-fg);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
}

.mp-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mp-bar__actions {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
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

.mp-action-btn--primary:active {
  background: var(--accent-primary-active);
  border-color: var(--accent-primary-active);
  color: var(--accent-contrast-active);
}

.pi-tab:focus-visible,
.mp-speed-btn:focus-visible,
.mp-action-btn:focus-visible,
.mp-dur-card:focus-visible,
.mp-role-card:focus-visible,
.mp-curve-row:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.mp-dur-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--spacing-2);
}

.mp-role-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--spacing-2);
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

.mp-dur-card.is-relaxed {
  border-color: var(--text-accent);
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
  gap: var(--spacing-1);
}

.mp-dur-ms,
.mp-role-ms {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  color: var(--text-accent);
}

.mp-dur-ratio,
.mp-role-map {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
  overflow-wrap: anywhere;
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

.mp-dur-fill.is-reset,
.mp-role-fill.is-reset {
  transform: scaleX(0.12);
  transition-duration: 0s;
}

.mp-dur-fill.is-playing,
.mp-role-fill.is-playing {
  transform: scaleX(1);
  transition-duration: calc(var(--mp-dur, 0ms) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mp-dur-fill.is-returning,
.mp-role-fill.is-returning {
  transform: scaleX(0.18);
  transition-duration: var(--duration-normal);
  transition-timing-function: var(--ease-standard);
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
  grid-template-columns: 2.5rem minmax(9.5rem, 0.95fr) minmax(8rem, 1.15fr) minmax(0, 0.95fr);
  align-items: center;
  gap: var(--spacing-3);
  min-height: var(--touch-target-min);
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  cursor: pointer;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.mp-curve-row:hover {
  border-color: var(--border-strong);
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
  position: relative;
  min-width: 0;
  padding: 0.25rem;
  border-radius: var(--radius-full);
  background: var(--surface-panel);
  border: var(--border-width-surface) solid var(--border-subtle);
}

.mp-race-rail::before {
  position: absolute;
  inset-block-start: 50%;
  inset-inline: 0.5rem;
  height: 1px;
  background: var(--border-default);
  content: "";
  pointer-events: none;
}

.mp-race-lane {
  position: relative;
  container-type: inline-size;
  width: 100%;
  height: 1.125rem;
}

.mp-race-dot {
  position: relative;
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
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
  min-height: 4.25rem;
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
  padding: var(--spacing-2) var(--spacing-3);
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

@media (max-width: 767px) {
  .mp-dur-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .mp-role-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mp-comp-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 639px) {
  .mp-curve-row {
    grid-template-columns: 1fr;
  }

  .mp-anim-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 479px) {
  .mp-dur-grid,
  .mp-role-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 359px) {
  .mp-dur-grid,
  .mp-role-grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pi-tabs-thumb,
  .pi-tabs-thumb.is-ready,
  .pi-tab,
  .mp-speed-btn,
  .mp-action-btn,
  .mp-dur-card,
  .mp-role-card,
  .mp-curve-row,
  .mp-dur-fill,
  .mp-dur-fill.is-reset,
  .mp-dur-fill.is-playing,
  .mp-dur-fill.is-returning,
  .mp-role-fill,
  .mp-role-fill.is-reset,
  .mp-role-fill.is-playing,
  .mp-role-fill.is-returning,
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
