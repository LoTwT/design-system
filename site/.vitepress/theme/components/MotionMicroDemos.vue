<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import MotionRecipeDisclosure from "./MotionRecipeDisclosure.vue"
import {
  activeMotionTab,
  formatScaledDuration,
  playbackScale,
  reducedMotionActive,
  subscribeReducedMotion,
} from "./motion-playback"

const activeTimers = new Set<ReturnType<typeof setTimeout>>()
const activeFrames = new Set<number>()
const isMounted = ref(false)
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

// ---------------------------------------------------------------------------
// 1. Buttons & async state feedback
// ---------------------------------------------------------------------------
const publishState = ref<"idle" | "loading" | "saved">("idle")
const copyBtnState = ref<"idle" | "saved">("idle")
const ghostCount = ref(0)
const linkClicks = ref(0)
let publishTimer: ReturnType<typeof setTimeout> | undefined
let copyBtnTimer: ReturnType<typeof setTimeout> | undefined

function triggerPublish() {
  if (publishState.value === "loading")
    return
  cancelTimer(publishTimer)
  publishState.value = "loading"
  const loadMs = reducedMotionActive.value ? 220 : Math.round(620 * Math.min(effectiveScale.value, 2))
  publishTimer = schedule(loadMs, () => {
    publishState.value = "saved"
    publishTimer = schedule(1500, () => {
      publishState.value = "idle"
    })
  })
}

function triggerCopyBtn() {
  cancelTimer(copyBtnTimer)
  copyBtnState.value = "saved"
  copyBtnTimer = schedule(1300, () => {
    copyBtnState.value = "idle"
  })
}

// ---------------------------------------------------------------------------
// 2. Sliding segmented tabs (260ms --ease-out-soft thumb glide)
// ---------------------------------------------------------------------------
type MicroTabId = "scale" | "curves" | "a11y"

const microTabs: Array<{ id: MicroTabId, label: string, body: string }> = [
  {
    id: "scale",
    label: "Scale",
    body: "Six physical steps (0 / 120 / 180 / 260 / 340 / 420ms) preserve V0 compatibility while adding relaxed 340ms for calm entry settle.",
  },
  {
    id: "curves",
    label: "Curves",
    body: "Four spring-free curves split responsibilities cleanly across routine state shifts, calm entry settle, fast exit collapse, and emphasized reveals.",
  },
  {
    id: "a11y",
    label: "A11y",
    body: "Focus rings stay immediate at 120ms feedback; prefers-reduced-motion removes displacement and clamps transitions to 0s without hiding state changes.",
  },
]

const activeMicroTab = ref<MicroTabId>("scale")
const microTabPanelKey = ref(0)
const microTabListEl = ref<HTMLElement | null>(null)
const microThumbX = ref(0)
const microThumbW = ref(0)
const microThumbReady = ref(false)
let microTabResizeObserver: ResizeObserver | undefined

function syncMicroThumb() {
  const container = microTabListEl.value
  if (!container)
    return
  const btn = container.querySelector<HTMLElement>(`[data-micro-tab="${activeMicroTab.value}"]`)
  if (!btn || btn.offsetWidth === 0)
    return
  microThumbX.value = btn.offsetLeft - 4
  microThumbW.value = btn.offsetWidth
}

function selectMicroTab(id: MicroTabId) {
  if (id === activeMicroTab.value)
    return
  activeMicroTab.value = id
  microTabPanelKey.value += 1
  nextTick(syncMicroThumb)
}

watch(activeMotionTab, (tab) => {
  if (tab === "micro") {
    nextTick(() => {
      syncMicroThumb()
      nextFrame(() => {
        syncMicroThumb()
        microThumbReady.value = true
      })
    })
  }
})

const microThumbStyle = computed(() => ({
  "--tab-x": `${microThumbX.value}px`,
  "--tab-w": `${microThumbW.value}px`,
}))

const activeMicroTabCopy = computed(() =>
  microTabs.find(t => t.id === activeMicroTab.value)?.body ?? microTabs[0].body,
)

// ---------------------------------------------------------------------------
// 3. Morphing switch & SVG path checkmark
// ---------------------------------------------------------------------------
const paperSwitchOn = ref(true)
const checkDrawOn = ref(true)

// ---------------------------------------------------------------------------
// 4. Surface elevation & unified-border Accordion (420ms / 180ms)
// ---------------------------------------------------------------------------
const surfaceElevated = ref(false)

const accordionItems = [
  {
    id: "grid-rows",
    title: "Why use grid-template-rows instead of max-height?",
    body: "Grid track interpolation measures intrinsic content height without guessing a ceiling, keeping 420ms expand and 180ms collapse consistent across copy lengths.",
  },
  {
    id: "asymmetric-close",
    title: "Why collapse faster (180ms) than expand (420ms)?",
    body: "Opening reveals new reading context via --motion-duration-layout (420ms); collapsing clears finished content briskly at 180ms via --ease-in-soft.",
  },
] as const

const openAccordions = ref<Record<string, boolean>>({
  "grid-rows": false,
  "asymmetric-close": true,
})

function toggleAccordion(id: string) {
  openAccordions.value = {
    ...openAccordions.value,
    [id]: !openAccordions.value[id],
  }
}

// ---------------------------------------------------------------------------
// 5. Overlays: Floating Popover + Modal (340ms) + Side Drawer (420ms)
// ---------------------------------------------------------------------------
type OverlayState = "closed" | "entering" | "open" | "closing"
const popoverState = ref<OverlayState>("closed")
const popoverAnchorEl = ref<HTMLElement | null>(null)
let popoverTimer: ReturnType<typeof setTimeout> | undefined

const modalOpen = ref(false)
const drawerOpen = ref(false)
const modalTriggerEl = ref<HTMLButtonElement | null>(null)
const drawerTriggerEl = ref<HTMLButtonElement | null>(null)
const modalDialogEl = ref<HTMLElement | null>(null)
const drawerPanelEl = ref<HTMLElement | null>(null)

function getFocusable(container: HTMLElement | null): HTMLElement[] {
  if (!container)
    return []
  return [...container.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )]
}

async function openModal() {
  modalOpen.value = true
  await nextTick()
  getFocusable(modalDialogEl.value)[0]?.focus()
}

async function closeModal() {
  if (!modalOpen.value)
    return
  modalOpen.value = false
  await nextTick()
  modalTriggerEl.value?.focus()
}

async function openDrawer() {
  drawerOpen.value = true
  await nextTick()
  getFocusable(drawerPanelEl.value)[0]?.focus()
}

async function closeDrawer() {
  if (!drawerOpen.value)
    return
  drawerOpen.value = false
  await nextTick()
  drawerTriggerEl.value?.focus()
}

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

function handleDocumentClick(event: MouseEvent) {
  if (popoverState.value === "closed")
    return
  const anchor = popoverAnchorEl.value
  if (anchor && !anchor.contains(event.target as Node | null))
    closePopover()
}

function handleDocumentKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    if (popoverState.value !== "closed")
      closePopover()
    if (modalOpen.value)
      closeModal()
    if (drawerOpen.value)
      closeDrawer()
    return
  }

  if (event.key === "Tab" && (modalOpen.value || drawerOpen.value)) {
    const container = modalOpen.value ? modalDialogEl.value : drawerPanelEl.value
    const focusable = getFocusable(container)
    if (!container || focusable.length === 0)
      return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (event.shiftKey) {
      if (active === first || !container.contains(active)) {
        event.preventDefault()
        last.focus()
      }
    }
    else if (active === last || !container.contains(active)) {
      event.preventDefault()
      first.focus()
    }
  }
}

const popoverStateLabel = computed(() => {
  if (popoverState.value === "open")
    return `open · ${formatScaledDuration(340, effectiveScale.value)}`
  if (popoverState.value === "entering")
    return `entering · ${formatScaledDuration(340, effectiveScale.value)}`
  if (popoverState.value === "closing")
    return `closing · ${formatScaledDuration(120, effectiveScale.value)}`
  return "340ms / 420ms in"
})

// ---------------------------------------------------------------------------
// 6. Stacked toasts (max 3) & 7-item stagger cap (<= 180ms delay + 340ms <= 520ms)
// ---------------------------------------------------------------------------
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

const staggerItems = [
  { tag: "01 · 0ms", title: "feedback (120ms)", delay: 0, capped: false },
  { tag: "02 · 35ms", title: "exit (120–180ms)", delay: 35, capped: false },
  { tag: "03 · 70ms", title: "surface (260ms)", delay: 70, capped: false },
  { tag: "04 · 105ms", title: "enter (340ms)", delay: 105, capped: false },
  { tag: "05 · 140ms", title: "layout (420ms)", delay: 140, capped: false },
  { tag: "06 · 175ms cap", title: "capped flush", delay: 175, capped: true },
  { tag: "07 · 175ms cap", title: "175 + 340 ≤ 520ms", delay: 175, capped: true },
] as const

const staggerMode = ref<"idle" | "entering" | "exiting">("idle")
const staggerRunKey = ref(0)

function playStagger(mode: "entering" | "exiting") {
  staggerMode.value = "idle"
  staggerRunKey.value += 1
  nextTick(() => {
    nextFrame(() => {
      staggerMode.value = mode
    })
  })
}

// ---------------------------------------------------------------------------
// Pure CSS recipes (only declared @ayingott/theme tokens)
// ---------------------------------------------------------------------------
const recipes = {
  tactile: `.tactile-btn {
  border: var(--border-width-control) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  color: var(--text-primary);
  box-shadow: var(--shadow-card);
  transition: var(--transition-interactive);
}
@media (hover: hover) {
  .tactile-btn:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-panel);
  }
}
.tactile-btn:active {
  transform: translateY(0.5px) scale(0.985);
  box-shadow: var(--shadow-card);
}
.tactile-link {
  color: var(--text-accent);
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: border-color var(--motion-duration-feedback) var(--ease-standard);
}
@media (hover: hover) {
  .tactile-link:hover {
    color: var(--reading-link-hover);
    border-bottom-color: currentColor;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tactile-btn,
  .tactile-link {
    transition-duration: var(--duration-instant);
  }
  .tactile-btn:hover,
  .tactile-btn:active {
    transform: none;
  }
}`,
  slidingTabs: `.tabs-rail {
  position: relative;
  display: inline-grid;
  grid-auto-flow: column;
  padding: var(--spacing-1);
  border-radius: var(--radius-control);
  background: var(--surface-panel);
  border: var(--border-width-surface) solid var(--border-subtle);
}
.tabs-thumb {
  position: absolute;
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  border: var(--border-width-surface) solid var(--border-subtle);
  box-shadow: var(--shadow-card);
  transition:
    transform var(--motion-duration-surface) var(--ease-out-soft),
    width var(--motion-duration-surface) var(--ease-out-soft);
}
@media (prefers-reduced-motion: reduce) {
  .tabs-thumb {
    transition-duration: var(--duration-instant);
  }
}`,
  switchCheck: `.paper-switch {
  border: var(--border-width-control) solid var(--border-strong);
  border-radius: var(--radius-full);
  background: var(--surface-subtle);
  transition: var(--transition-interactive);
}
.paper-switch[aria-checked="true"] {
  background: var(--accent-primary);
  border-color: var(--text-accent);
}
.paper-switch-knob {
  width: 18px;
  height: 18px;
  border-radius: var(--radius-full);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  transition:
    transform var(--motion-duration-surface) var(--ease-out-soft),
    width var(--motion-duration-feedback) var(--ease-standard);
}
.paper-switch:active .paper-switch-knob {
  width: 22px;
}
.paper-switch[aria-checked="true"] .paper-switch-knob {
  transform: translateX(18px);
}
.paper-switch[aria-checked="true"]:active .paper-switch-knob {
  transform: translateX(14px);
}
.check-path {
  stroke-dasharray: 20;
  stroke-dashoffset: 20;
  transition: stroke-dashoffset var(--motion-duration-surface) var(--ease-out-soft);
}
.check-btn[aria-pressed="true"] .check-path {
  stroke-dashoffset: 0;
}
@media (prefers-reduced-motion: reduce) {
  .paper-switch,
  .paper-switch-knob,
  .check-path {
    transition-duration: var(--duration-instant);
  }
}`,
  elevationAccordion: `.paper-card {
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  transition:
    transform var(--motion-duration-surface) var(--ease-out-soft),
    background-color var(--motion-duration-surface) var(--ease-standard),
    border-color var(--motion-duration-surface) var(--ease-standard),
    box-shadow var(--motion-duration-surface) var(--ease-standard);
}
@media (hover: hover) {
  .paper-card:hover {
    transform: translateY(-2px);
    border-color: var(--border-strong);
    box-shadow: var(--shadow-panel);
  }
}
.paper-card:active {
  transform: translateY(0);
  box-shadow: var(--shadow-card);
}
.disclosure-panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--duration-normal) var(--ease-in-soft);
}
.disclosure-panel[data-open="true"] {
  grid-template-rows: 1fr;
  transition: grid-template-rows var(--motion-duration-layout) var(--ease-out-soft);
}
@media (prefers-reduced-motion: reduce) {
  .paper-card,
  .disclosure-panel,
  .disclosure-panel[data-open="true"] {
    transition-duration: var(--duration-instant);
    transform: none;
  }
}`,
  popover: `.popover-panel {
  position: absolute;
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
.modal-dialog {
  z-index: var(--z-modal);
  transition:
    opacity var(--motion-duration-surface) var(--ease-out-soft),
    transform var(--motion-duration-enter) var(--ease-emphasized);
}
.modal-dialog[data-state="closing"] {
  transition-duration: var(--duration-normal);
  transition-timing-function: var(--ease-in-soft);
}
.side-drawer {
  z-index: var(--z-modal);
  transition: transform var(--motion-duration-layout) var(--ease-emphasized);
}
.side-drawer[data-state="closing"] {
  transition-duration: var(--duration-normal);
  transition-timing-function: var(--ease-in-soft);
}
@media (prefers-reduced-motion: reduce) {
  .popover-panel,
  .popover-panel[data-state="open"],
  .popover-panel[data-state="closing"],
  .modal-dialog,
  .modal-dialog[data-state="closing"],
  .side-drawer,
  .side-drawer[data-state="closing"] {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}`,
  toast: `.toast-card {
  z-index: var(--z-toast);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  opacity: 0;
  transform: translateY(-6px);
  transition: var(--transition-motion);
}
/* 7-item stagger cap: 35ms/step capped at 175ms + 340ms enter <= 520ms */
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
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}`,
}

onMounted(() => {
  isMounted.value = true
  unsubscribeReducedMotion = subscribeReducedMotion()
  document.addEventListener("click", handleDocumentClick)
  document.addEventListener("keydown", handleDocumentKeydown)
  nextTick(() => {
    syncMicroThumb()
    nextFrame(() => {
      syncMicroThumb()
      microThumbReady.value = true
    })
  })
  if (typeof ResizeObserver !== "undefined" && microTabListEl.value) {
    microTabResizeObserver = new ResizeObserver(() => syncMicroThumb())
    microTabResizeObserver.observe(microTabListEl.value)
  }
})

onBeforeUnmount(() => {
  unsubscribeReducedMotion?.()
  document.removeEventListener("click", handleDocumentClick)
  document.removeEventListener("keydown", handleDocumentKeydown)
  microTabResizeObserver?.disconnect()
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
    <!-- 1. Buttons & async state feedback -->
    <article class="mmd-card" data-micro-demo="tactile">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">1. Buttons &amp; async state feedback</h3>
          <p class="mmd-desc">
            Hover lifts <code>-1px</code> with <code>--shadow-card → --shadow-panel</code> (flat in Ink); active presses <code>0.5px</code> / <code>0.985</code> at <code>120ms</code> with fixed-width async state shifts.
          </p>
        </div>
        <span class="mmd-tag" translate="no">feedback · 120ms</span>
      </div>

      <div class="mmd-stage mmd-tactile-row">
        <button
          type="button"
          class="mmd-btn mmd-btn--primary mmd-btn--publish"
          :data-state="publishState"
          data-tactile-primary
          @click="triggerPublish"
        >
          <span v-if="publishState === 'loading'" class="mmd-spinner" aria-hidden="true" />
          <span>{{ publishState === "loading" ? "Publishing…" : publishState === "saved" ? "✓ Published" : "Publish" }}</span>
        </button>

        <button
          type="button"
          class="mmd-btn mmd-btn--copy"
          :data-state="copyBtnState"
          data-tactile-secondary
          @click="triggerCopyBtn"
        >
          {{ copyBtnState === "saved" ? "✓ Copied" : "Copy token" }}
        </button>

        <button
          type="button"
          class="mmd-btn mmd-btn--ghost"
          data-tactile-ghost
          @click="ghostCount += 1"
        >
          Cancel{{ ghostCount > 0 ? ` (${ghostCount})` : "" }}
        </button>

        <a
          href="#micro-tactile-link"
          class="mmd-link"
          data-tactile-link
          @click.prevent="linkClicks += 1"
        >
          Read spec{{ linkClicks > 0 ? ` (${linkClicks})` : "" }}
        </a>
      </div>

      <MotionRecipeDisclosure id="micro-tactile" :recipe="recipes.tactile" />
    </article>

    <!-- 2. Sliding segmented tabs -->
    <article class="mmd-card" data-micro-demo="sliding-tabs">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">2. Sliding segmented tabs</h3>
          <p class="mmd-desc">
            Elevated <code>.pi-tabs-thumb</code> glides across width and offset at <code>260ms</code> <code>--ease-out-soft</code> (interruptible on rapid clicks), paired with a <code>4px</code> panel reveal.
          </p>
        </div>
        <span class="mmd-tag" translate="no">surface · 260ms</span>
      </div>

      <div class="mmd-stage mmd-tabs-stage">
        <div ref="microTabListEl" class="pi-tabs" role="tablist" aria-label="Sliding segmented tabs demo">
          <span
            class="pi-tabs-thumb"
            :class="{ 'is-ready': microThumbReady }"
            :style="microThumbStyle"
            aria-hidden="true"
          />
          <button
            v-for="tab in microTabs"
            :key="tab.id"
            type="button"
            role="tab"
            class="pi-tab"
            :aria-selected="activeMicroTab === tab.id"
            :data-micro-tab="tab.id"
            @click="selectMicroTab(tab.id)"
          >
            {{ tab.label }}
          </button>
        </div>

        <div
          :key="microTabPanelKey"
          class="mmd-tabs-panel"
          :class="{ 'is-entering': microTabPanelKey > 0 }"
          data-micro-tab-panel
        >
          <p class="mmd-tabs-copy">{{ activeMicroTabCopy }}</p>
        </div>
      </div>

      <MotionRecipeDisclosure id="micro-sliding-tabs" :recipe="recipes.slidingTabs" />
    </article>

    <!-- 3. Morphing switch & SVG checkmark -->
    <article class="mmd-card" data-micro-demo="switch-check">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">3. Morphing switch &amp; SVG checkmark</h3>
          <p class="mmd-desc">
            Switch knob stretches <code>18px → 22px</code> on press (with <code>-4px</code> right-anchor offset when checked) and <code>--text-accent</code> border; checkbox draws its SVG stroke in <code>260ms</code>.
          </p>
        </div>
        <span class="mmd-tag" translate="no">120ms / 260ms</span>
      </div>

      <div class="mmd-stage mmd-switch-stage">
        <div class="mmd-micro-row">
          <div class="min-w-0">
            <strong class="mmd-row-title">Long-form reading rhythm</strong>
            <p class="mmd-row-meta">Press and hold to feel the <code>18px → 22px</code> knob morph</p>
          </div>
          <button
            type="button"
            role="switch"
            class="mmd-switch"
            :aria-checked="paperSwitchOn"
            aria-label="Long-form reading rhythm"
            data-tactile-switch
            @click="paperSwitchOn = !paperSwitchOn"
          >
            <span class="mmd-switch-track" aria-hidden="true">
              <span class="mmd-switch-thumb" />
            </span>
          </button>
        </div>

        <div class="mmd-micro-row">
          <button
            type="button"
            class="mmd-check-btn"
            :aria-pressed="checkDrawOn"
            data-tactile-checkbox
            @click="checkDrawOn = !checkDrawOn"
          >
            <span class="mmd-check-box" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path class="mmd-check-path" d="M2.5 7.5L5.6 10.5L11.5 3.8" />
              </svg>
            </span>
            <span class="mmd-check-label">Paper &amp; Ink contrast verified (≥ 4.5:1)</span>
          </button>
        </div>
      </div>

      <MotionRecipeDisclosure id="micro-switch-check" :recipe="recipes.switchCheck" />
    </article>

    <!-- 4. Surface elevation & Accordion (420ms / 180ms) -->
    <article class="mmd-card" data-micro-demo="elevation">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">4. Surface elevation &amp; accordion</h3>
          <p class="mmd-desc">
            Hover lifts card <code>-2px</code> at <code>260ms</code> (flat in Ink) and settles on press; accordion expands via <code>grid-template-rows</code> at <code>420ms</code> (<code>--motion-duration-layout</code>) and closes in <code>180ms</code>.
          </p>
        </div>
        <span class="mmd-tag" translate="no">260ms · 420 / 180ms</span>
      </div>

      <div class="mmd-stage mmd-elev-acc-stage">
        <div class="mmd-elev-card" :data-active="surfaceElevated ? 'true' : 'false'" data-elevation-card>
          <div class="mmd-elev-copy">
            <strong class="mmd-row-title">Paper &amp; Ink surface card</strong>
            <p class="mmd-row-meta">
              <code>{{ surfaceElevated ? "active (--surface-subtle)" : "resting (--surface-elevated)" }}</code>
            </p>
          </div>
          <button
            type="button"
            class="mmd-btn mmd-btn--compact"
            :aria-pressed="surfaceElevated"
            data-elevation-toggle
            @click="surfaceElevated = !surfaceElevated"
          >
            {{ surfaceElevated ? "Rest" : "Elevate" }}
          </button>
        </div>

        <div class="mmd-acc" data-micro-demo="accordion">
          <div
            v-for="item in accordionItems"
            :key="item.id"
            class="mmd-acc-item"
            :data-open="openAccordions[item.id] ? 'true' : 'false'"
          >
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
                  stroke-width="1.6"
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
      </div>

      <MotionRecipeDisclosure id="micro-elevation" :recipe="recipes.elevationAccordion" />
    </article>

    <!-- 5. Overlays: Floating Popover + Modal (340ms) + Side Drawer (420ms) -->
    <article class="mmd-card mmd-card--overlay" data-micro-demo="popover">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">5. Floating popover, modal &amp; drawer</h3>
          <p class="mmd-desc">
            Popover floats with <code>[data-state="closing"]</code> <code>120ms</code> opacity exit (outside click closes); Modal enters at <code>340ms</code> <code>--ease-emphasized</code>; Drawer slides in at <code>420ms</code> <code>--motion-duration-layout</code>.
          </p>
        </div>
        <span class="mmd-tag" translate="no" data-popover-status>{{ popoverStateLabel }}</span>
      </div>

      <div class="mmd-stage mmd-overlay-stage">
        <div class="mmd-tactile-row">
          <div ref="popoverAnchorEl" class="mmd-popover-anchor">
            <button
              type="button"
              class="mmd-btn mmd-btn--primary"
              :aria-expanded="popoverState === 'open' || popoverState === 'entering'"
              aria-controls="micro-popover-panel"
              data-popover-toggle
              @click.stop="togglePopover"
            >
              {{ popoverState === "open" || popoverState === "entering" ? "Close popover" : "Popover · 340ms" }}
            </button>

            <div
              v-if="popoverState !== 'closed'"
              id="micro-popover-panel"
              role="dialog"
              aria-label="Asymmetric overlay preview"
              class="mmd-popover-panel"
              :data-state="popoverState"
              data-popover-panel
            >
              <div class="mmd-popover-head">
                <strong class="mmd-row-title">Anchored popover</strong>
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
                Enters in <code>340ms</code> with <code>6px</code> lift; closes via <code>[data-state="closing"]</code> opacity-only in <code>120ms</code>.
              </p>
            </div>
          </div>

          <button
            ref="modalTriggerEl"
            type="button"
            class="mmd-btn"
            data-modal-open
            @click="openModal"
          >
            Modal · 340ms
          </button>

          <button
            ref="drawerTriggerEl"
            type="button"
            class="mmd-btn"
            data-drawer-open
            @click="openDrawer"
          >
            Drawer · 420ms
          </button>
        </div>

        <p class="mmd-overlay-hint">
          All three surfaces close on <code>Escape</code> or backdrop click, use pure translucent scrims (zero <code>backdrop-filter</code>), and clamp to <code>0s</code> without displacement in reduced motion.
        </p>
      </div>

      <MotionRecipeDisclosure id="micro-popover" :recipe="recipes.popover" />
    </article>

    <!-- 6. Stacked Toasts & 7-Item Stagger Cap -->
    <article class="mmd-card" data-micro-demo="toast">
      <div class="mmd-head">
        <div class="min-w-0">
          <h3 class="mmd-title">6. Stacked toasts &amp; 7-item stagger cap</h3>
          <p class="mmd-desc">
            Right-aligned paper toasts (max <code>3</code>, hairline frame, no left stripe, <code>120ms</code> exit) paired with a <code>7</code>-item stagger list capped at <code>175ms</code> delay (<code>≤ 520ms</code>) vs <code>0ms</code> unified exit.
          </p>
        </div>
        <span class="mmd-tag" translate="no">cap ≤ 520ms</span>
      </div>

      <div class="mmd-stage mmd-toast-stage">
        <div class="mmd-toast-actions">
          <button type="button" class="mmd-btn mmd-btn--primary" data-toast-trigger @click="pushToast(0)">
            Push toast
          </button>
          <button type="button" class="mmd-btn" data-toast-stack @click="stackThreeToasts">
            Stack 3
          </button>
        </div>

        <div class="mmd-toast-stack" role="status" aria-live="polite" data-toast-list>
          <p v-if="toasts.length === 0" class="mmd-toast-empty">
            Trigger a toast or stack three right-aligned floating cards.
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

        <div class="mmd-stagger-block">
          <div class="mmd-stagger-head">
            <span class="mmd-row-meta">7-item cap: <code>35ms × 5 → 175ms</code> flush</span>
            <div class="mmd-toast-actions">
              <button type="button" class="mmd-btn mmd-btn--compact" data-stagger-enter @click="playStagger('entering')">
                Stagger in
              </button>
              <button type="button" class="mmd-btn mmd-btn--compact" data-stagger-exit @click="playStagger('exiting')">
                Unified exit
              </button>
            </div>
          </div>

          <div :key="staggerRunKey" class="mmd-stagger-list" data-stagger-list>
            <div
              v-for="row in staggerItems"
              :key="row.tag"
              class="mmd-stagger-row"
              :class="{
                'is-entering': staggerMode === 'entering',
                'is-exiting': staggerMode === 'exiting',
              }"
              :style="{ '--stagger-delay': `${row.delay}ms` }"
              data-stagger-item
            >
              <span class="mmd-stagger-pill" :class="{ 'is-capped': row.capped }" translate="no">{{ row.tag }}</span>
              <span class="mmd-stagger-title">{{ row.title }}</span>
            </div>
          </div>
        </div>
      </div>

      <MotionRecipeDisclosure id="micro-toast" :recipe="recipes.toast" />
    </article>

    <!-- Teleported Modal & Drawer (preserving --mp-scale and scoped attributes) -->
    <Teleport v-if="isMounted" to="body">
      <div
        class="mmd-modal-backdrop"
        :style="scaleStyle"
        :data-open="modalOpen ? 'true' : 'false'"
        :aria-hidden="!modalOpen"
        :inert="!modalOpen"
        data-modal-backdrop
        @click.self="closeModal"
      >
        <div
          ref="modalDialogEl"
          class="mmd-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mmd-modal-title"
          data-modal-dialog
        >
          <h3 id="mmd-modal-title" class="mmd-title">Paper &amp; Ink modal (340ms)</h3>
          <p class="mmd-modal-copy">
            Enters via <code>--motion-duration-enter</code> (<code>340ms</code>) and <code>--ease-emphasized</code>; closes in <code>180ms</code> (<code>--duration-normal</code>) with pure translucent scrim and zero blur.
          </p>
          <div class="mmd-modal-actions">
            <button type="button" class="mmd-btn mmd-btn--ghost" data-modal-close @click="closeModal">
              Close
            </button>
            <button type="button" class="mmd-btn mmd-btn--primary" @click="closeModal">
              Confirm
            </button>
          </div>
        </div>
      </div>

      <div
        class="mmd-drawer-backdrop"
        :style="scaleStyle"
        :data-open="drawerOpen ? 'true' : 'false'"
        :aria-hidden="!drawerOpen"
        :inert="!drawerOpen"
        data-drawer-backdrop
        @click.self="closeDrawer"
      >
        <div
          ref="drawerPanelEl"
          class="mmd-drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mmd-drawer-title"
          data-drawer-panel
        >
          <div class="mmd-drawer-head">
            <div>
              <span class="mmd-tag" translate="no">layout · 420ms</span>
              <h3 id="mmd-drawer-title" class="mmd-title mmd-drawer-title">Side drawer</h3>
            </div>
            <button type="button" class="mmd-btn mmd-btn--compact" data-drawer-close @click="closeDrawer">
              Close
            </button>
          </div>
          <p class="mmd-modal-copy">
            Full-height edge travel uses <code>--motion-duration-layout</code> (<code>420ms</code>) with <code>--ease-emphasized</code> on open and <code>180ms</code> <code>--ease-in-soft</code> on dismiss.
          </p>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.mmd-root {
  --mp-scale: 1;
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--spacing-4);
  margin-block: var(--spacing-4) var(--spacing-6);
  min-width: 0;
}

@media (min-width: 960px) {
  .mmd-root {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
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
  position: relative;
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

.mmd-card--overlay:has([data-popover-panel]) {
  z-index: 30;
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
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
}

.mmd-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-2);
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-4);
  border: var(--border-width-control) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  color: var(--text-primary);
  box-shadow: var(--shadow-card);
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

.mmd-btn--publish {
  min-width: 7.75rem;
}

.mmd-btn--copy {
  min-width: 7rem;
}

@media (hover: hover) {
  .mmd-btn:hover {
    border-color: var(--border-strong);
    background: var(--surface-subtle);
    transform: translateY(-1px);
    box-shadow: var(--shadow-panel);
  }
}

.mmd-btn:active {
  transform: translateY(0.5px) scale(0.985);
  box-shadow: var(--shadow-card);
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

.mmd-btn--ghost {
  border-color: transparent;
  background: transparent;
  box-shadow: none;
  color: var(--text-secondary);
}

@media (hover: hover) {
  .mmd-btn--ghost:hover {
    border-color: transparent;
    background: var(--surface-subtle);
    color: var(--text-primary);
    transform: none;
    box-shadow: none;
  }
}

.mmd-btn--ghost:active {
  transform: scale(0.98);
  box-shadow: none;
}

.mmd-btn[data-state="saved"] {
  background: var(--status-success-bg);
  border-color: var(--status-success-border);
  color: var(--status-success-fg);
}

@keyframes mmd-spin {
  to {
    transform: rotate(360deg);
  }
}

.mmd-spinner {
  width: 0.875rem;
  height: 0.875rem;
  border-radius: var(--radius-full);
  border: 2px solid currentColor;
  border-right-color: transparent;
  animation-name: mmd-spin;
  animation-duration: calc(680ms * var(--mp-scale, 1));
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.mmd-btn:focus-visible,
.pi-tab:focus-visible,
.mmd-switch:focus-visible,
.mmd-check-btn:focus-visible,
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
  gap: var(--spacing-2);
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

/* 2. Sliding segmented tabs */
.mmd-tabs-stage {
  display: grid;
  gap: var(--spacing-3);
}

.pi-tabs {
  position: relative;
  display: inline-grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(var(--touch-target-min), auto);
  padding: 4px;
  border-radius: var(--radius-control);
  background: var(--surface-panel);
  border: var(--border-width-surface) solid var(--border-default);
  justify-self: start;
  max-width: 100%;
}

.pi-tabs-thumb {
  position: absolute;
  top: 4px;
  left: 4px;
  height: calc(100% - 8px);
  width: var(--tab-w, 0px);
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  border: var(--border-width-surface) solid var(--border-subtle);
  box-shadow: var(--shadow-card);
  transform: translateX(var(--tab-x, 0px));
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
  cursor: pointer;
  touch-action: manipulation;
  transition-property: color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.pi-tab[aria-selected="true"] {
  color: var(--text-primary);
}

@keyframes mmd-panel-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.mmd-tabs-panel {
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
}

.mmd-tabs-panel.is-entering {
  animation-name: mmd-panel-in;
  animation-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  animation-timing-function: var(--ease-out-soft);
  animation-fill-mode: both;
}

.mmd-tabs-copy {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

/* 3. Morphing switch & SVG checkmark */
.mmd-switch-stage {
  display: grid;
  gap: var(--spacing-2);
}

.mmd-micro-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  padding: var(--spacing-2) var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
}

.mmd-row-title {
  display: block;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.mmd-row-meta {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.mmd-switch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  cursor: pointer;
  touch-action: manipulation;
}

.mmd-switch-track {
  position: relative;
  display: inline-block;
  width: 42px;
  height: 24px;
  border: var(--border-width-control) solid var(--border-strong);
  border-radius: var(--radius-full);
  background: var(--surface-subtle);
  transition-property: background-color, border-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mmd-switch[aria-checked="true"] .mmd-switch-track {
  background: var(--accent-primary);
  border-color: var(--text-accent);
}

.mmd-switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  border-radius: var(--radius-full);
  background: var(--surface-elevated);
  border: var(--border-width-surface) solid var(--border-subtle);
  box-shadow: var(--shadow-card);
  transform: translateX(0);
  transition-property: transform, width;
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft), var(--ease-standard);
}

.mmd-switch:active .mmd-switch-thumb {
  width: 22px;
}

.mmd-switch[aria-checked="true"] .mmd-switch-thumb {
  transform: translateX(18px);
}

.mmd-switch[aria-checked="true"]:active .mmd-switch-thumb {
  transform: translateX(14px);
}

.mmd-check-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-2);
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: var(--spacing-1) var(--spacing-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  text-align: left;
  cursor: pointer;
  touch-action: manipulation;
}

.mmd-check-box {
  width: 20px;
  height: 20px;
  flex: none;
  border-radius: 5px;
  border: 1.5px solid var(--border-strong);
  background: var(--surface-canvas);
  display: grid;
  place-items: center;
  transition-property: background-color, border-color, transform;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mmd-check-btn:active .mmd-check-box {
  transform: scale(0.92);
}

.mmd-check-btn[aria-pressed="true"] .mmd-check-box {
  background: var(--accent-primary);
  border-color: var(--text-accent);
}

.mmd-check-path {
  stroke: var(--accent-contrast);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 20;
  stroke-dashoffset: 20;
  transition-property: stroke-dashoffset;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mmd-check-btn[aria-pressed="true"] .mmd-check-path {
  stroke-dashoffset: 0;
}

.mmd-check-label {
  min-width: 0;
}

/* 4. Surface elevation & unified-border Accordion */
.mmd-elev-acc-stage {
  display: grid;
  gap: var(--spacing-3);
}

.mmd-elev-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  transition-property: transform, background-color, border-color, box-shadow;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft), var(--ease-standard), var(--ease-standard), var(--ease-standard);
}

@media (hover: hover) {
  .mmd-elev-card:hover {
    transform: translateY(-2px);
    border-color: var(--border-strong);
    box-shadow: var(--shadow-panel);
  }
}

.mmd-elev-card:active {
  transform: translateY(0);
  box-shadow: var(--shadow-card);
}

.mmd-elev-card[data-active="true"] {
  background: var(--surface-subtle);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-panel);
}

.mmd-elev-copy {
  display: grid;
  gap: var(--spacing-0-5);
  min-width: 0;
}

.mmd-acc {
  display: grid;
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  overflow: hidden;
}

.mmd-acc-item + .mmd-acc-item {
  border-top: var(--border-width-surface) solid var(--border-subtle);
}

.mmd-acc-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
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
  transition-property: background-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

@media (hover: hover) {
  .mmd-acc-trigger:hover {
    background: var(--surface-panel);
  }
}

.mmd-acc-label {
  min-width: 0;
}

.mmd-acc-chevron {
  flex: none;
  color: var(--text-muted);
  transition-property: transform, color;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mmd-acc-chevron.is-open {
  transform: rotate(180deg);
  color: var(--text-accent);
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
  opacity: 0;
  transform: translateY(-4px);
  transition-property: opacity, transform;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mmd-acc-panel[data-open="true"] .mmd-acc-copy {
  opacity: 1;
  transform: translateY(0);
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

/* 5. Floating Popover + Modal + Drawer */
.mmd-overlay-stage {
  display: grid;
  gap: var(--spacing-3);
}

.mmd-popover-anchor {
  position: relative;
  display: inline-block;
}

.mmd-popover-panel {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: var(--z-popover);
  width: min(17.5rem, calc(100vw - 6rem));
  padding: var(--spacing-3);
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
  pointer-events: none;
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

.mmd-popover-body,
.mmd-overlay-hint {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

/* Teleported Modal & Drawer */
.mmd-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: grid;
  place-items: center;
  padding: var(--spacing-4);
  background: rgb(22 22 21 / 0.36);
  opacity: 0;
  pointer-events: none;
  transition-property: opacity;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.dark .mmd-modal-backdrop,
.dark .mmd-drawer-backdrop {
  background: rgb(10 10 14 / 0.64);
}

.mmd-modal-backdrop[data-open="true"] {
  opacity: 1;
  pointer-events: auto;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mmd-modal {
  width: min(26rem, 100%);
  padding: var(--spacing-5);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  opacity: 0;
  transform: translateY(4px) scale(0.975);
  transition-property: opacity, transform;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mmd-modal-backdrop[data-open="true"] .mmd-modal {
  opacity: 1;
  transform: translateY(0) scale(1);
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft), var(--ease-emphasized);
}

.mmd-modal-copy {
  margin: 0 0 var(--spacing-4);
  font-size: var(--text-xs);
  line-height: var(--leading-relaxed);
  color: var(--text-secondary);
}

.mmd-modal-copy code {
  font-family: var(--font-mono);
  font-size: 1em;
  padding: 0.0625rem var(--spacing-1);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-primary);
  transition: none;
}

.mmd-modal-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--spacing-2);
}

.mmd-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  justify-content: flex-end;
  background: rgb(22 22 21 / 0.36);
  opacity: 0;
  pointer-events: none;
  transition-property: opacity;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mmd-drawer-backdrop[data-open="true"] {
  opacity: 1;
  pointer-events: auto;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mmd-drawer {
  width: min(22rem, 90vw);
  height: 100%;
  padding: var(--spacing-5);
  border-left: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  transform: translateX(100%);
  transition-property: transform;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mmd-drawer-backdrop[data-open="true"] .mmd-drawer {
  transform: translateX(0);
  transition-duration: calc(var(--motion-duration-layout) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-emphasized);
}

.mmd-drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-2);
  margin-bottom: var(--spacing-3);
}

.mmd-drawer-title {
  margin-top: var(--spacing-1);
}

/* 6. Stacked Toasts & 7-Item Stagger Cap */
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
  width: 100%;
  max-width: 21rem;
  margin-inline-start: auto;
}

.mmd-toast-empty {
  margin: 0;
  padding: var(--spacing-2) var(--spacing-3);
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
  box-shadow: var(--shadow-panel);
  opacity: 0;
  transform: translateY(-6px);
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
  flex: 1 1 8rem;
  min-width: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-primary);
}

.mmd-stagger-block {
  display: grid;
  gap: var(--spacing-2);
  border-top: var(--border-width-surface) solid var(--border-subtle);
  padding-top: var(--spacing-3);
}

.mmd-stagger-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mmd-stagger-list {
  display: grid;
  gap: var(--spacing-1);
}

@keyframes mmd-stagger-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes mmd-stagger-out {
  from {
    opacity: 1;
    transform: translateY(0);
  }
  to {
    opacity: 0;
    transform: translateY(-3px);
  }
}

.mmd-stagger-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  padding: var(--spacing-1) var(--spacing-2);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
}

.mmd-stagger-row.is-entering {
  animation-name: mmd-stagger-in;
  animation-duration: calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  animation-timing-function: var(--ease-out-soft);
  animation-delay: calc(var(--stagger-delay, 0ms) * var(--mp-scale, 1));
  animation-fill-mode: both;
}

.mmd-stagger-row.is-exiting {
  animation-name: mmd-stagger-out;
  animation-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  animation-timing-function: var(--ease-in-soft);
  animation-delay: 0ms;
  animation-fill-mode: both;
}

.mmd-stagger-pill {
  flex: none;
  padding: 0 var(--spacing-1-5);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-variant-numeric: tabular-nums;
}

.mmd-stagger-pill.is-capped {
  background: var(--accent-soft);
  color: var(--text-accent);
}

.mmd-stagger-title {
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

@media (prefers-reduced-motion: reduce) {
  .mmd-btn,
  .pi-tabs-thumb,
  .pi-tabs-thumb.is-ready,
  .pi-tab,
  .mmd-switch-track,
  .mmd-switch-thumb,
  .mmd-check-box,
  .mmd-check-path,
  .mmd-link,
  .mmd-link::after,
  .mmd-elev-card,
  .mmd-acc-trigger,
  .mmd-acc-chevron,
  .mmd-acc-chevron.is-open,
  .mmd-acc-panel,
  .mmd-acc-panel[data-open="true"],
  .mmd-acc-copy,
  .mmd-acc-panel[data-open="true"] .mmd-acc-copy,
  .mmd-popover-panel,
  .mmd-popover-panel[data-state="open"],
  .mmd-popover-panel[data-state="closing"],
  .mmd-modal-backdrop,
  .mmd-modal,
  .mmd-modal-backdrop[data-open="true"] .mmd-modal,
  .mmd-drawer-backdrop,
  .mmd-drawer,
  .mmd-drawer-backdrop[data-open="true"] .mmd-drawer,
  .mmd-toast-item,
  .mmd-toast-item[data-state="open"],
  .mmd-toast-item[data-state="closing"] {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }

  .mmd-spinner,
  .mmd-tabs-panel.is-entering,
  .mmd-stagger-row.is-entering,
  .mmd-stagger-row.is-exiting {
    animation: none !important;
    animation-duration: 0s !important;
  }

  .mmd-btn:hover,
  .mmd-btn:active,
  .mmd-check-btn:active .mmd-check-box,
  .mmd-elev-card:hover,
  .mmd-elev-card:active,
  .mmd-acc-copy,
  .mmd-acc-panel[data-open="true"] .mmd-acc-copy,
  .mmd-popover-panel,
  .mmd-popover-panel[data-state="open"],
  .mmd-popover-panel[data-state="closing"],
  .mmd-modal,
  .mmd-modal-backdrop[data-open="true"] .mmd-modal,
  .mmd-drawer,
  .mmd-drawer-backdrop[data-open="true"] .mmd-drawer,
  .mmd-toast-item,
  .mmd-toast-item[data-state="open"],
  .mmd-toast-item[data-state="closing"] {
    transform: none !important;
  }
}
</style>
