<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue"
import MotionRecipeDisclosure from "./MotionRecipeDisclosure.vue"
import {
  formatScaledDuration,
  playbackScale,
  reducedMotionActive,
  subscribeReducedMotion,
} from "./motion-playback"

const activeTimers = new Set<ReturnType<typeof setTimeout>>()
const activeFrames = new Set<number>()
let unsubscribeReducedMotion: (() => void) | undefined

function schedule(delayMs: number, callback: () => void) {
  const id = setTimeout(() => {
    activeTimers.delete(id)
    callback()
  }, delayMs)
  activeTimers.add(id)
  return id
}

function cancelTimer(id: ReturnType<typeof setTimeout> | undefined) {
  if (id !== undefined) {
    clearTimeout(id)
    activeTimers.delete(id)
  }
}

function nextFrame(callback: () => void) {
  if (typeof requestAnimationFrame !== "function") {
    callback()
    return
  }
  const id = requestAnimationFrame(() => {
    activeFrames.delete(id)
    callback()
  })
  activeFrames.add(id)
}

const effectiveScale = computed(() => (reducedMotionActive.value ? 1 : playbackScale.value))
const scaleStyle = computed(() => ({ "--mp-scale": String(effectiveScale.value) }))

// 1. Tactile controls
const primaryPressCount = ref(0)
const secondaryActive = ref(false)
const paperSwitchOn = ref(true)
const linkClicks = ref(0)

// 2. Surface elevation
const surfaceElevated = ref(false)

// 3. Overlay asymmetric reveal (Popover)
type OverlayState = "closed" | "entering" | "open" | "closing"
const popoverState = ref<OverlayState>("closed")
let popoverTimer: ReturnType<typeof setTimeout> | undefined

function openPopover() {
  cancelTimer(popoverTimer)
  popoverTimer = undefined
  if (reducedMotionActive.value) {
    popoverState.value = "open"
    return
  }
  popoverState.value = "entering"
  nextFrame(() => {
    nextFrame(() => {
      if (popoverState.value === "entering")
        popoverState.value = "open"
    })
  })
}

function closePopover() {
  cancelTimer(popoverTimer)
  popoverTimer = undefined
  if (popoverState.value === "closed")
    return
  if (reducedMotionActive.value) {
    popoverState.value = "closed"
    return
  }
  popoverState.value = "closing"
  const exitMs = Math.round(120 * playbackScale.value)
  popoverTimer = schedule(exitMs, () => {
    popoverTimer = undefined
    popoverState.value = "closed"
  })
}

function togglePopover() {
  if (popoverState.value === "open" || popoverState.value === "entering")
    closePopover()
  else
    openPopover()
}

function onPopoverKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && popoverState.value !== "closed") {
    event.preventDefault()
    closePopover()
  }
}

const popoverStateLabel = computed(() => {
  if (popoverState.value === "open")
    return `open · ${formatScaledDuration(340, effectiveScale.value)} enter`
  if (popoverState.value === "entering")
    return `entering · ${formatScaledDuration(340, effectiveScale.value)}`
  if (popoverState.value === "closing")
    return `closing · ${formatScaledDuration(120, effectiveScale.value)} exit`
  return "closed"
})

// 4. Accordion disclosure
const accordionItems = [
  {
    id: "grid-rows",
    title: "Why use grid-template-rows instead of max-height?",
    body: "Grid track interpolation measures the intrinsic content height without guessing an arbitrary max-height ceiling, keeping the 420ms expand and 180ms collapse pace consistent regardless of copy length.",
  },
  {
    id: "asymmetric-close",
    title: "Why collapse faster (180ms) than expand (420ms)?",
    body: "Opening reveals new reading context and benefits from a calm ease-out settle; collapsing clears space the user is already finished with and exits briskly via --ease-in-soft.",
  },
] as const

const openAccordions = ref<Record<string, boolean>>({
  "grid-rows": false,
  "asymmetric-close": false,
})

function toggleAccordion(id: string) {
  openAccordions.value = {
    ...openAccordions.value,
    [id]: !openAccordions.value[id],
  }
}

// 5. Stacked toast notifications (max 3, <= 520ms choreography cap)
interface ToastItem {
  id: number
  tone: "success" | "info" | "warning"
  badge: string
  message: string
  staggerMs: number
  state: "entering" | "open" | "closing"
}

const toastTemplates: Array<{ tone: ToastItem["tone"], badge: string, message: string }> = [
  { tone: "success", badge: "Saved", message: "Theme tokens synced to preview." },
  { tone: "info", badge: "Note", message: "Stagger cap keeps total entry ≤ 520ms." },
  { tone: "warning", badge: "Draft", message: "Font import stays opt-in for consumers." },
]

let nextToastId = 1
const toasts = ref<ToastItem[]>([])

function createToast(staggerMs: number): ToastItem {
  const template = toastTemplates[(nextToastId - 1) % toastTemplates.length]
  const id = nextToastId++
  return {
    id,
    tone: template.tone,
    badge: template.badge,
    message: template.message,
    staggerMs,
    state: reducedMotionActive.value ? "open" : "entering",
  }
}

async function pushToast(staggerMs = 0) {
  const activeCount = toasts.value.filter(item => item.state !== "closing").length
  if (activeCount >= 3) {
    const oldest = toasts.value.find(item => item.state !== "closing")
    if (oldest)
      dismissToast(oldest.id)
  }
  const item = createToast(staggerMs)
  toasts.value = [...toasts.value, item].slice(-3)
  if (!reducedMotionActive.value) {
    await nextTick()
    nextFrame(() => {
      nextFrame(() => {
        toasts.value = toasts.value.map(entry =>
          entry.id === item.id && entry.state === "entering"
            ? { ...entry, state: "open" }
            : entry,
        )
      })
    })
  }
}

async function stackThreeToasts() {
  toasts.value = []
  // 0ms, 40ms, 80ms stagger + 340ms enter = 420ms <= 520ms cap
  const batch = [0, 40, 80].map(staggerMs => createToast(staggerMs))
  toasts.value = batch
  if (!reducedMotionActive.value) {
    await nextTick()
    nextFrame(() => {
      nextFrame(() => {
        const ids = new Set(batch.map(entry => entry.id))
        toasts.value = toasts.value.map(entry =>
          ids.has(entry.id) && entry.state === "entering"
            ? { ...entry, state: "open" }
            : entry,
        )
      })
    })
  }
}

function dismissToast(id: number) {
  const target = toasts.value.find(item => item.id === id)
  if (!target || target.state === "closing")
    return
  if (reducedMotionActive.value) {
    toasts.value = toasts.value.filter(item => item.id !== id)
    return
  }
  toasts.value = toasts.value.map(item =>
    item.id === id ? { ...item, state: "closing" } : item,
  )
  const exitMs = Math.round(120 * playbackScale.value)
  schedule(exitMs, () => {
    toasts.value = toasts.value.filter(item => item.id !== id)
  })
}

// Pure CSS recipes (only declared @ayingott/theme tokens)
const recipes = {
  tactile: `.tactile-btn {
  border: var(--border-width-control) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  color: var(--text-primary);
  transition: var(--transition-interactive);
}
.tactile-btn:active {
  transform: translateY(1px);
}
.tactile-switch-thumb {
  transition: transform var(--motion-duration-surface) var(--ease-out-soft);
}
.tactile-switch[aria-checked="true"] .tactile-switch-thumb {
  transform: translateX(20px);
}
.tactile-link {
  color: var(--text-accent);
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: border-color var(--motion-duration-feedback) var(--ease-standard);
}
@media (hover: hover) {
  .tactile-link:hover {
    border-bottom-color: var(--text-accent);
  }
}
@media (prefers-reduced-motion: reduce) {
  .tactile-btn,
  .tactile-switch-thumb,
  .tactile-link {
    transition-duration: var(--duration-instant);
  }
  .tactile-btn:active {
    transform: none;
  }
}`,
  elevation: `.paper-card {
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  transition: var(--transition-surface);
}
@media (hover: hover) {
  .paper-card:hover {
    border-color: var(--border-strong);
    box-shadow: var(--shadow-panel);
  }
}
.paper-card[data-active="true"] {
  background: var(--surface-subtle);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-panel);
}
/* In Ink (.dark), --shadow-card and --shadow-panel stay flat (--shadow-none). */
@media (prefers-reduced-motion: reduce) {
  .paper-card {
    transition-duration: var(--duration-instant);
  }
}`,
  popover: `.popover-panel {
  z-index: var(--z-popover);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  opacity: 0;
  transform: translateY(6px);
  transition: var(--transition-motion);
}
.popover-panel[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
}
.popover-panel[data-state="closing"] {
  opacity: 0;
  transform: translateY(0);
  transition-property: opacity;
  transition-duration: var(--motion-duration-exit);
  transition-timing-function: var(--ease-in-soft);
}
@media (prefers-reduced-motion: reduce) {
  .popover-panel,
  .popover-panel[data-state="open"],
  .popover-panel[data-state="closing"] {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}`,
  accordion: `.disclosure-panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--duration-normal) var(--ease-in-soft);
}
.disclosure-panel[data-open="true"] {
  grid-template-rows: 1fr;
  transition: grid-template-rows var(--motion-duration-layout) var(--ease-out-soft);
}
.disclosure-inner {
  overflow: hidden;
}
.disclosure-chevron {
  transition: transform var(--duration-normal) var(--ease-in-soft);
}
.disclosure-trigger[aria-expanded="true"] .disclosure-chevron {
  transform: rotate(180deg);
  transition: transform var(--motion-duration-layout) var(--ease-out-soft);
}
@media (prefers-reduced-motion: reduce) {
  .disclosure-panel,
  .disclosure-panel[data-open="true"],
  .disclosure-chevron,
  .disclosure-trigger[aria-expanded="true"] .disclosure-chevron {
    transition-duration: var(--duration-instant);
  }
}`,
  toast: `.toast-card {
  z-index: var(--z-toast);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  opacity: 0;
  transform: translateY(6px);
  transition: var(--transition-motion);
}
/* 3 items: 0ms / 40ms / 80ms delay + 340ms enter = 420ms <= 520ms cap */
.toast-card[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
}
.toast-card[data-state="closing"] {
  opacity: 0;
  transform: translateY(0);
  transition-property: opacity;
  transition-duration: var(--motion-duration-exit);
  transition-timing-function: var(--ease-in-soft);
}
@media (prefers-reduced-motion: reduce) {
  .toast-card,
  .toast-card[data-state="open"],
  .toast-card[data-state="closing"] {
    transform: none;
    transition-delay: var(--duration-instant);
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}`,
}

onMounted(() => {
  unsubscribeReducedMotion = subscribeReducedMotion()
})

onBeforeUnmount(() => {
  unsubscribeReducedMotion?.()
  for (const timer of activeTimers)
    clearTimeout(timer)
  activeTimers.clear()
  if (typeof cancelAnimationFrame === "function") {
    for (const frame of activeFrames)
      cancelAnimationFrame(frame)
  }
  activeFrames.clear()
})
</script>

<template>
  <div class="mmd-root" :style="scaleStyle" data-motion-micro-demos>
    <!-- 1. Tactile controls -->
    <article class="mmd-card" data-micro-demo="tactile">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">Tactile controls</h3>
          <p class="mmd-desc">
            Button press feedback at <code>120ms</code> (<code>--motion-duration-feedback</code>), paper switch thumb glide at <code>260ms</code> (<code>--motion-duration-surface</code>), and restrained link underline.
          </p>
        </div>
        <span class="mmd-tag" translate="no">120ms / 260ms</span>
      </div>

      <div class="mmd-stage mmd-tactile-row">
        <button
          type="button"
          class="mmd-btn mmd-btn--primary"
          data-tactile-primary
          @click="primaryPressCount += 1"
        >
          {{ primaryPressCount > 0 ? `Saved (${primaryPressCount})` : "Save draft" }}
        </button>

        <button
          type="button"
          class="mmd-btn"
          :class="{ 'is-selected': secondaryActive }"
          :aria-pressed="secondaryActive"
          data-tactile-secondary
          @click="secondaryActive = !secondaryActive"
        >
          {{ secondaryActive ? "Pinned" : "Pin note" }}
        </button>

        <button
          type="button"
          role="switch"
          class="mmd-switch"
          :aria-checked="paperSwitchOn"
          data-tactile-switch
          @click="paperSwitchOn = !paperSwitchOn"
        >
          <span class="mmd-switch-track" aria-hidden="true">
            <span class="mmd-switch-thumb" />
          </span>
          <span class="mmd-switch-label">{{ paperSwitchOn ? "Auto-save on" : "Auto-save off" }}</span>
        </button>

        <a
          href="#micro-tactile-link"
          class="mmd-link"
          data-tactile-link
          @click.prevent="linkClicks += 1"
        >
          Read motion spec{{ linkClicks > 0 ? ` (${linkClicks})` : "" }}
        </a>
      </div>

      <MotionRecipeDisclosure id="micro-tactile" :recipe="recipes.tactile" />
    </article>

    <!-- 2. Surface elevation -->
    <article class="mmd-card" data-micro-demo="elevation">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">Surface elevation</h3>
          <p class="mmd-desc">
            <code>--transition-surface</code> (<code>260ms</code>) shifts fill, hairline border, and warm Paper shadow. In Ink mode, card and panel shadows remain flat and elevation reads through surface steps and <code>--border-strong</code>.
          </p>
        </div>
        <span class="mmd-tag" translate="no">260ms · flat in Ink</span>
      </div>

      <div class="mmd-stage">
        <div class="mmd-elev-wrap">
          <div class="mmd-elev-card" :data-active="surfaceElevated ? 'true' : 'false'" data-elevation-card>
            <div class="mmd-elev-copy">
              <strong class="mmd-elev-title">Paper &amp; Ink surface card</strong>
              <p class="mmd-elev-meta">
                State: <code>{{ surfaceElevated ? "active (--surface-subtle · --shadow-panel)" : "resting (--surface-elevated · --shadow-card)" }}</code>
              </p>
            </div>
            <button
              type="button"
              class="mmd-btn"
              :aria-pressed="surfaceElevated"
              data-elevation-toggle
              @click="surfaceElevated = !surfaceElevated"
            >
              {{ surfaceElevated ? "Return to rest" : "Activate surface" }}
            </button>
          </div>
        </div>
      </div>

      <MotionRecipeDisclosure id="micro-elevation" :recipe="recipes.elevation" />
    </article>

    <!-- 3. Overlay asymmetric reveal -->
    <article class="mmd-card" data-micro-demo="popover" @keydown="onPopoverKeydown">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">Overlay asymmetric reveal</h3>
          <p class="mmd-desc">
            Enters calmly at <code>340ms</code> (<code>--motion-duration-enter</code> + <code>6px</code> lift) and dismisses via <code>[data-state="closing"]</code> at <code>120ms</code> (<code>--motion-duration-exit</code>) with opacity-only fade.
          </p>
        </div>
        <span class="mmd-tag" translate="no" data-popover-status>{{ popoverStateLabel }}</span>
      </div>

      <div class="mmd-stage mmd-popover-stage">
        <div class="mmd-popover-anchor">
          <button
            type="button"
            class="mmd-btn mmd-btn--primary"
            :aria-expanded="popoverState === 'open' || popoverState === 'entering'"
            aria-controls="micro-popover-panel"
            data-popover-toggle
            @click="togglePopover"
          >
            {{ popoverState === "open" || popoverState === "entering" ? "Close popover" : "Open popover" }}
          </button>

          <div
            v-if="popoverState !== 'closed'"
            id="micro-popover-panel"
            role="region"
            aria-label="Asymmetric overlay preview"
            class="mmd-popover-panel"
            :data-state="popoverState"
            data-popover-panel
          >
            <div class="mmd-popover-head">
              <strong class="mmd-popover-title">Export CSS tokens</strong>
              <button
                type="button"
                class="mmd-btn mmd-btn--compact"
                aria-label="Dismiss popover"
                data-popover-close
                @click="closePopover"
              >
                Close
              </button>
            </div>
            <p class="mmd-popover-body">
              Closing switches to <code>data-state="closing"</code> so exit runs opacity-only in <code>120ms</code> without reversing the <code>340ms</code> entrance lift.
            </p>
          </div>
        </div>
      </div>

      <MotionRecipeDisclosure id="micro-popover" :recipe="recipes.popover" />
    </article>

    <!-- 4. Accordion disclosure -->
    <article class="mmd-card" data-micro-demo="accordion">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">Accordion disclosure</h3>
          <p class="mmd-desc">
            Controlled height exception using <code>grid-template-rows: 0fr → 1fr</code> (<code>420ms</code> <code>--motion-duration-layout</code> + <code>--ease-out-soft</code> open, <code>180ms</code> <code>--ease-in-soft</code> close) with zero layout snap.
          </p>
        </div>
        <span class="mmd-tag" translate="no">420ms / 180ms</span>
      </div>

      <div class="mmd-stage mmd-acc-list">
        <div v-for="item in accordionItems" :key="item.id" class="mmd-acc-item">
          <button
            type="button"
            class="mmd-acc-trigger"
            :aria-expanded="Boolean(openAccordions[item.id])"
            :aria-controls="`acc-body-${item.id}`"
            :data-accordion-trigger="item.id"
            @click="toggleAccordion(item.id)"
          >
            <span class="mmd-acc-label">{{ item.title }}</span>
            <svg
              class="mmd-acc-chevron"
              :class="{ 'is-open': openAccordions[item.id] }"
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 6l4 4 4-4"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>

          <div
            :id="`acc-body-${item.id}`"
            class="mmd-acc-panel"
            :data-open="openAccordions[item.id] ? 'true' : 'false'"
            :data-accordion-panel="item.id"
          >
            <div class="mmd-acc-inner">
              <p class="mmd-acc-copy">{{ item.body }}</p>
            </div>
          </div>
        </div>
      </div>

      <MotionRecipeDisclosure id="micro-accordion" :recipe="recipes.accordion" />
    </article>

    <!-- 5. Stacked toast notifications -->
    <article class="mmd-card" data-micro-demo="toast">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">Stacked toast notifications</h3>
          <p class="mmd-desc">
            Up to 3 paper-bordered notices (hairline frame + status pill, no left stripe). Staggered delays (<code>0 / 40 / 80ms</code>) plus <code>340ms</code> entry stay at <code>420ms ≤ 520ms</code>; dismissal fades opacity-only in <code>120ms</code>.
          </p>
        </div>
        <span class="mmd-tag" translate="no">≤ 420ms · max 3</span>
      </div>

      <div class="mmd-stage mmd-toast-stage">
        <div class="mmd-toast-actions">
          <button
            type="button"
            class="mmd-btn mmd-btn--primary"
            data-toast-trigger
            @click="pushToast(0)"
          >
            Push toast
          </button>
          <button
            type="button"
            class="mmd-btn"
            data-toast-stack
            @click="stackThreeToasts"
          >
            Stack 3 (staggered)
          </button>
        </div>

        <div class="mmd-toast-stack" role="status" aria-live="polite" data-toast-list>
          <p v-if="toasts.length === 0" class="mmd-toast-empty">
            No active toasts — trigger one or stack three to inspect entry stagger and <code>120ms</code> exit.
          </p>
          <div
            v-for="toast in toasts"
            :key="toast.id"
            class="mmd-toast-item"
            :data-state="toast.state"
            :style="{ '--toast-delay': `${toast.staggerMs}ms` }"
            data-toast-item
          >
            <span class="mmd-toast-pill" :class="`mmd-toast-pill--${toast.tone}`">
              {{ toast.badge }}
            </span>
            <p class="mmd-toast-msg">{{ toast.message }}</p>
            <button
              type="button"
              class="mmd-btn mmd-btn--compact"
              :aria-label="`Dismiss ${toast.badge} notification`"
              data-toast-dismiss
              @click="dismissToast(toast.id)"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>

      <MotionRecipeDisclosure id="micro-toast" :recipe="recipes.toast" />
    </article>
  </div>
</template>

<style scoped>
.mmd-root {
  --mp-scale: 1;
  display: grid;
  gap: var(--spacing-4);
  margin-block: var(--spacing-4) var(--spacing-6);
  min-width: 0;
}

.mmd-root code {
  font-family: var(--font-mono);
  font-size: 1em;
  line-height: inherit;
  padding: 0.0625rem var(--spacing-1);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-primary);
  transition: none;
}

.mmd-card {
  display: grid;
  gap: var(--spacing-3);
  min-width: 0;
  padding: var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.mmd-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mmd-title {
  margin: 0 0 var(--spacing-1);
  font-family: var(--font-display);
  font-size: var(--text-base);
  line-height: var(--text-base--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.mmd-desc {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.mmd-tag {
  flex: none;
  padding: var(--spacing-0-5) var(--spacing-2);
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--text-accent);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-variant-numeric: tabular-nums;
}

.mmd-stage {
  min-width: 0;
  padding: var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
}

.mmd-btn {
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
  cursor: pointer;
  touch-action: manipulation;
  transition-property: color, background-color, border-color, box-shadow, transform;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mmd-btn--compact {
  padding-inline: var(--spacing-3);
}

@media (hover: hover) {
  .mmd-btn:hover {
    border-color: var(--border-strong);
    background: var(--surface-subtle);
  }
}

.mmd-btn:active {
  transform: translateY(1px);
}

.mmd-btn.is-selected {
  border-color: var(--text-accent);
  background: var(--accent-soft);
  color: var(--text-accent);
}

.mmd-btn--primary {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
}

@media (hover: hover) {
  .mmd-btn--primary:hover {
    background: var(--accent-primary-hover);
    border-color: var(--accent-primary-hover);
    color: var(--accent-contrast-hover);
  }
}

.mmd-btn--primary:active {
  background: var(--accent-primary-active);
  border-color: var(--accent-primary-active);
  color: var(--accent-contrast-active);
}

.mmd-btn:focus-visible,
.mmd-switch:focus-visible,
.mmd-link:focus-visible,
.mmd-acc-trigger:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

/* 1. Tactile controls */
.mmd-tactile-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-3);
}

.mmd-switch {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-2);
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: var(--spacing-1) var(--spacing-2);
  border: var(--border-width-control) solid transparent;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  touch-action: manipulation;
}

.mmd-switch-track {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 2.75rem;
  height: 1.5rem;
  padding: 2px;
  border: var(--border-width-control) solid var(--border-strong);
  border-radius: var(--radius-full);
  background: var(--surface-subtle);
  transition-property: background-color, border-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mmd-switch[aria-checked="true"] .mmd-switch-track {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
}

.mmd-switch-thumb {
  width: 1.125rem;
  height: 1.125rem;
  border-radius: var(--radius-full);
  background: var(--surface-elevated);
  border: var(--border-width-surface) solid var(--border-default);
  transform: translateX(0);
  transition-property: transform;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mmd-switch[aria-checked="true"] .mmd-switch-thumb {
  transform: translateX(1.25rem);
  border-color: transparent;
}

.mmd-switch-label {
  color: var(--text-secondary);
}

.mmd-link {
  display: inline-flex;
  align-items: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-1);
  color: var(--text-accent);
  text-decoration: none;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  position: relative;
  transition-property: color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mmd-link::after {
  content: "";
  position: absolute;
  left: var(--spacing-1);
  right: var(--spacing-1);
  bottom: 0.625rem;
  height: 1px;
  background: currentColor;
  opacity: 0.25;
  transform: scaleX(0.35);
  transform-origin: left center;
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

@media (hover: hover) {
  .mmd-link:hover {
    color: var(--reading-link-hover);
  }

  .mmd-link:hover::after {
    opacity: 1;
    transform: scaleX(1);
  }
}

.mmd-link:focus-visible::after {
  opacity: 1;
  transform: scaleX(1);
}

/* 2. Surface elevation */
.mmd-elev-wrap {
  display: grid;
  min-width: 0;
}

.mmd-elev-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-3);
  padding: var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  transition-property: background-color, border-color, box-shadow;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

@media (hover: hover) {
  .mmd-elev-card:hover {
    border-color: var(--border-strong);
    box-shadow: var(--shadow-panel);
  }
}

.mmd-elev-card[data-active="true"] {
  background: var(--surface-subtle);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-panel);
}

.mmd-elev-copy {
  display: grid;
  gap: var(--spacing-1);
  min-width: 0;
}

.mmd-elev-title {
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-primary);
}

.mmd-elev-meta {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

/* 3. Overlay asymmetric reveal */
.mmd-popover-stage {
  min-height: 9.5rem;
}

.mmd-popover-anchor {
  display: grid;
  justify-items: start;
  gap: var(--spacing-3);
}

.mmd-popover-panel {
  width: 100%;
  max-width: 24rem;
  padding: var(--spacing-3) var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  opacity: 0;
  transform: translateY(6px);
  transition-property: opacity, transform;
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard), var(--ease-out-soft);
}

.mmd-popover-panel[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
}

.mmd-popover-panel[data-state="closing"] {
  opacity: 0;
  transform: translateY(0);
  transition-property: opacity;
  transition-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mmd-popover-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  margin-bottom: var(--spacing-2);
}

.mmd-popover-title {
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-primary);
}

.mmd-popover-body {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

/* 4. Accordion disclosure */
.mmd-acc-list {
  display: grid;
  gap: var(--spacing-2);
}

.mmd-acc-item {
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  overflow: hidden;
}

.mmd-acc-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-3);
  width: 100%;
  min-height: var(--touch-target-min);
  padding: var(--spacing-2) var(--spacing-3);
  border: 0;
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  text-align: left;
  cursor: pointer;
  touch-action: manipulation;
}

@media (hover: hover) {
  .mmd-acc-trigger:hover {
    background: var(--surface-subtle);
  }
}

.mmd-acc-label {
  min-width: 0;
}

.mmd-acc-chevron {
  flex: none;
  color: var(--text-muted);
  transition-property: transform;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mmd-acc-chevron.is-open {
  transform: rotate(180deg);
  transition-duration: calc(var(--motion-duration-layout) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mmd-acc-panel {
  display: grid;
  grid-template-rows: 0fr;
  transition-property: grid-template-rows;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mmd-acc-panel[data-open="true"] {
  grid-template-rows: 1fr;
  transition-duration: calc(var(--motion-duration-layout) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mmd-acc-inner {
  overflow: hidden;
  min-width: 0;
}

.mmd-acc-copy {
  margin: 0;
  padding: 0 var(--spacing-3) var(--spacing-3);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

/* 5. Stacked toast notifications */
.mmd-toast-stage {
  display: grid;
  gap: var(--spacing-3);
}

.mmd-toast-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
}

.mmd-toast-stack {
  display: grid;
  gap: var(--spacing-2);
  min-height: 3.5rem;
}

.mmd-toast-empty {
  margin: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) dashed var(--border-default);
  border-radius: var(--radius-control);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.mmd-toast-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  padding: var(--spacing-2) var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  opacity: 0;
  transform: translateY(6px);
  transition-property: opacity, transform;
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard), var(--ease-out-soft);
  transition-delay: calc(var(--toast-delay, 0ms) * var(--mp-scale, 1));
}

.mmd-toast-item[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
}

.mmd-toast-item[data-state="closing"] {
  opacity: 0;
  transform: translateY(0);
  transition-property: opacity;
  transition-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
  transition-delay: 0ms;
}

.mmd-toast-pill {
  display: inline-flex;
  align-items: center;
  padding: var(--spacing-0-5) var(--spacing-2);
  border-radius: var(--radius-sm);
  border: var(--border-width-surface) solid;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
}

.mmd-toast-pill--success {
  color: var(--status-success-fg);
  background: var(--status-success-bg);
  border-color: var(--status-success-border);
}

.mmd-toast-pill--info {
  color: var(--status-info-fg);
  background: var(--status-info-bg);
  border-color: var(--status-info-border);
}

.mmd-toast-pill--warning {
  color: var(--status-warning-fg);
  background: var(--status-warning-bg);
  border-color: var(--status-warning-border);
}

.mmd-toast-msg {
  margin: 0;
  flex: 1 1 10rem;
  min-width: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-primary);
}

@media (prefers-reduced-motion: reduce) {
  .mmd-btn,
  .mmd-switch-track,
  .mmd-switch-thumb,
  .mmd-link,
  .mmd-link::after,
  .mmd-elev-card,
  .mmd-popover-panel,
  .mmd-popover-panel[data-state="open"],
  .mmd-popover-panel[data-state="closing"],
  .mmd-acc-chevron,
  .mmd-acc-chevron.is-open,
  .mmd-acc-panel,
  .mmd-acc-panel[data-open="true"],
  .mmd-toast-item,
  .mmd-toast-item[data-state="open"],
  .mmd-toast-item[data-state="closing"] {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }

  .mmd-btn:active,
  .mmd-popover-panel,
  .mmd-popover-panel[data-state="open"],
  .mmd-popover-panel[data-state="closing"],
  .mmd-toast-item,
  .mmd-toast-item[data-state="open"],
  .mmd-toast-item[data-state="closing"] {
    transform: none !important;
  }
}
</style>
