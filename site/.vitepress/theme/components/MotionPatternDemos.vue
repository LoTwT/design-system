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

// ---------------------------------------------------------------------------
// 1. Loading & Skeleton
// ---------------------------------------------------------------------------
const isLoading = ref(true)
const progressMode = ref<"indeterminate" | "determinate">("indeterminate")
const determinateProgress = ref(0.45)

function toggleLoading() {
  isLoading.value = !isLoading.value
}

function setProgressMode(mode: "indeterminate" | "determinate") {
  progressMode.value = mode
}

function stepProgress() {
  const next = determinateProgress.value >= 1 ? 0.25 : Math.min(1, Number((determinateProgress.value + 0.25).toFixed(2)))
  determinateProgress.value = next
}

// ---------------------------------------------------------------------------
// 2. Hover Intent Tiers (Label / Card / Preview)
// ---------------------------------------------------------------------------
const labelTools = [
  { id: "bold", short: "B", label: "Bold · ⌘B" },
  { id: "italic", short: "I", label: "Italic · ⌘I" },
  { id: "code", short: "</>", label: "Inline code · ⌘E" },
] as const

const activeLabelId = ref<string | null>(null)
const labelWarm = ref(false)
const labelPointerSuppressed = ref(false)
const labelStatus = ref("Idle · 500ms cold open")
let labelOpenTimer: ReturnType<typeof setTimeout> | undefined
let labelWarmTimer: ReturnType<typeof setTimeout> | undefined

function onLabelEnter(id: string) {
  labelPointerSuppressed.value = false
  cancelTimer(labelOpenTimer)
  cancelTimer(labelWarmTimer)
  if (labelWarm.value || reducedMotionActive.value) {
    activeLabelId.value = id
    labelWarm.value = true
    labelStatus.value = reducedMotionActive.value ? "Reduced motion · 0ms" : "Warm group · 0ms instant switch"
    return
  }
  const delay = Math.round(500 * playbackScale.value)
  labelStatus.value = `Waiting ${formatScaledDuration(500, effectiveScale.value)}…`
  labelOpenTimer = schedule(delay, () => {
    activeLabelId.value = id
    labelWarm.value = true
    labelStatus.value = "Open · warm window active (400ms)"
  })
}

function onLabelLeave() {
  labelPointerSuppressed.value = false
  cancelTimer(labelOpenTimer)
  activeLabelId.value = null
  if (labelWarm.value) {
    const warmMs = Math.round(400 * playbackScale.value)
    labelStatus.value = `Warm window (${formatScaledDuration(400, effectiveScale.value)})`
    cancelTimer(labelWarmTimer)
    labelWarmTimer = schedule(warmMs, () => {
      labelWarm.value = false
      labelStatus.value = "Idle · 500ms cold open"
    })
  }
  else {
    labelStatus.value = "Idle · 500ms cold open"
  }
}

function onLabelFocus(id: string, event: FocusEvent) {
  if (labelPointerSuppressed.value)
    return
  const el = event.currentTarget as HTMLElement | null
  if (el && !el.matches(":focus-visible"))
    return
  cancelTimer(labelOpenTimer)
  activeLabelId.value = id
  labelStatus.value = "Keyboard focus · 0ms immediate"
}

function onLabelBlur() {
  labelPointerSuppressed.value = false
  cancelTimer(labelOpenTimer)
  activeLabelId.value = null
  labelStatus.value = "Idle · 500ms cold open"
}

function onLabelPress() {
  labelPointerSuppressed.value = true
  cancelTimer(labelOpenTimer)
  activeLabelId.value = null
  labelStatus.value = "Pressed · hidden until pointer leaves"
}

// Card tier (700ms open, 300ms close buffer + invisible bridge)
const hoverCardOpen = ref(false)
let cardOpenTimer: ReturnType<typeof setTimeout> | undefined
let cardCloseTimer: ReturnType<typeof setTimeout> | undefined

function onCardEnter() {
  cancelTimer(cardCloseTimer)
  if (hoverCardOpen.value)
    return
  cancelTimer(cardOpenTimer)
  const delay = reducedMotionActive.value ? 0 : Math.round(700 * playbackScale.value)
  cardOpenTimer = schedule(delay, () => {
    hoverCardOpen.value = true
  })
}

function onCardLeave() {
  cancelTimer(cardOpenTimer)
  cancelTimer(cardCloseTimer)
  const delay = reducedMotionActive.value ? 0 : Math.round(300 * playbackScale.value)
  cardCloseTimer = schedule(delay, () => {
    hoverCardOpen.value = false
  })
}

function toggleHoverCard() {
  cancelTimer(cardOpenTimer)
  cancelTimer(cardCloseTimer)
  hoverCardOpen.value = !hoverCardOpen.value
}

function closeHoverCard() {
  cancelTimer(cardOpenTimer)
  cancelTimer(cardCloseTimer)
  hoverCardOpen.value = false
}

// Preview tier (900ms open, 400ms close buffer)
const previewRows = [
  {
    id: "motion-spec",
    title: "paper-ink-motion.md",
    meta: "6 durations · 4 curves",
    summary: "Defines six physical durations, five :root semantic roles, and the ≤ 520ms choreography cap.",
  },
  {
    id: "transitions-css",
    title: "transitions.css",
    meta: "5 :root roles · 3 composites",
    summary: "Keeps --motion-duration-* runtime variables on :root so consumer overrides cascade cleanly.",
  },
] as const

const activePreviewId = ref<string | null>(null)
let previewOpenTimer: ReturnType<typeof setTimeout> | undefined
let previewCloseTimer: ReturnType<typeof setTimeout> | undefined

function onPreviewEnter(id: string) {
  cancelTimer(previewCloseTimer)
  cancelTimer(previewOpenTimer)
  const delay = reducedMotionActive.value ? 0 : Math.round(900 * playbackScale.value)
  previewOpenTimer = schedule(delay, () => {
    activePreviewId.value = id
  })
}

function onPreviewLeave() {
  cancelTimer(previewOpenTimer)
  cancelTimer(previewCloseTimer)
  const delay = reducedMotionActive.value ? 0 : Math.round(400 * playbackScale.value)
  previewCloseTimer = schedule(delay, () => {
    activePreviewId.value = null
  })
}

function togglePreviewRow(id: string) {
  cancelTimer(previewOpenTimer)
  cancelTimer(previewCloseTimer)
  activePreviewId.value = activePreviewId.value === id ? null : id
}

function onHoverTiersKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    activeLabelId.value = null
    closeHoverCard()
    cancelTimer(previewOpenTimer)
    cancelTimer(previewCloseTimer)
    activePreviewId.value = null
  }
}

const activePreviewItem = computed(() =>
  previewRows.find(row => row.id === activePreviewId.value) ?? null,
)

// ---------------------------------------------------------------------------
// 3. Form Validation (smooth expand + opt-in submit-only ±3px nudge)
// ---------------------------------------------------------------------------
const fieldValue = ref("Invalid Slug!")
const fieldError = ref(false)
const fieldNudging = ref(false)
let nudgeTimer: ReturnType<typeof setTimeout> | undefined

const isFieldValid = computed(() => /^[a-z0-9-]+$/.test(fieldValue.value.trim()) && fieldValue.value.trim().length >= 3)

function onFieldInput() {
  // Never trigger nudge on input; clear error once value becomes valid.
  if (fieldError.value && isFieldValid.value)
    fieldError.value = false
}

function triggerValidateSmooth() {
  cancelTimer(nudgeTimer)
  fieldNudging.value = false
  if (isFieldValid.value) {
    fieldValue.value = "Invalid Slug!"
  }
  fieldError.value = true
}

function triggerSubmitInvalidNudge() {
  cancelTimer(nudgeTimer)
  if (isFieldValid.value) {
    fieldValue.value = "Invalid Slug!"
  }
  fieldError.value = true
  fieldNudging.value = false
  nextFrame(() => {
    nextFrame(() => {
      fieldNudging.value = true
      const nudgeMs = Math.round(260 * effectiveScale.value) + 40
      nudgeTimer = schedule(nudgeMs, () => {
        fieldNudging.value = false
      })
    })
  })
}

function resetFormDemo() {
  cancelTimer(nudgeTimer)
  fieldNudging.value = false
  fieldError.value = false
  fieldValue.value = "Invalid Slug!"
}

// ---------------------------------------------------------------------------
// 4. List Insert / Remove (<= 520ms)
// ---------------------------------------------------------------------------
interface ListItem {
  id: number
  title: string
  tag: string
  state: "entering" | "idle" | "leaving"
}

const seedItems: Array<{ title: string, tag: string }> = [
  { title: "Foundation duration tokens", tag: "120–420ms" },
  { title: "Semantic duration roles", tag: ":root" },
  { title: "Component motion guardrails", tag: "≤ 520ms" },
]

const extraItems: Array<{ title: string, tag: string }> = [
  { title: "Asymmetric overlay exit", tag: "120ms" },
  { title: "Flat Ink surface elevation", tag: "260ms" },
  { title: "Reduced-motion fallback", tag: "0s" },
]

let nextListId = 1
const listItems = ref<ListItem[]>(
  seedItems.map(item => ({ id: nextListId++, ...item, state: "idle" })),
)

async function addListItem() {
  const sample = extraItems[(nextListId - 1) % extraItems.length]
  const id = nextListId++
  const item: ListItem = {
    id,
    title: `${sample.title} #${id}`,
    tag: sample.tag,
    state: reducedMotionActive.value ? "idle" : "entering",
  }
  listItems.value = [item, ...listItems.value]
  if (!reducedMotionActive.value) {
    await nextTick()
    nextFrame(() => {
      nextFrame(() => {
        listItems.value = listItems.value.map(entry =>
          entry.id === id && entry.state === "entering" ? { ...entry, state: "idle" } : entry,
        )
      })
    })
  }
}

function removeListItem(id: number) {
  const target = listItems.value.find(item => item.id === id)
  if (!target || target.state === "leaving")
    return
  if (reducedMotionActive.value) {
    listItems.value = listItems.value.filter(item => item.id !== id)
    return
  }
  listItems.value = listItems.value.map(item =>
    item.id === id ? { ...item, state: "leaving" } : item,
  )
  // 120ms fade-out + 260ms height collapse = 380ms <= 520ms
  const totalMs = Math.round(380 * playbackScale.value)
  schedule(totalMs, () => {
    listItems.value = listItems.value.filter(item => item.id !== id)
  })
}

function resetListItems() {
  listItems.value = seedItems.map(item => ({ id: nextListId++, ...item, state: "idle" }))
}

// ---------------------------------------------------------------------------
// 5. View Switch (260ms · 6px rise; 120ms opacity-only exit)
// ---------------------------------------------------------------------------
type ViewTabId = "overview" | "tokens" | "specs"

const viewTabs: Array<{
  id: ViewTabId
  label: string
  heading: string
  body: string
  metric: string
}> = [
  {
    id: "overview",
    label: "Overview",
    heading: "Explicit 260ms surface pace",
    body: "View transitions explicitly bind opacity and transform to --motion-duration-surface (260ms) rather than reusing --transition-motion (340ms), keeping tab switching responsive.",
    metric: "Enter 260ms · 6px rise",
  },
  {
    id: "tokens",
    label: "Tokens",
    heading: "Asymmetric opacity-only exit",
    body: "The outgoing pane fades purely on opacity in --motion-duration-exit (120ms) with zero translation so cross-fading text stays grounded.",
    metric: "Exit 120ms · 0px shift",
  },
  {
    id: "specs",
    label: "Specs",
    heading: "Stable container height",
    body: "Both panes share a fixed grid cell so switching tabs never causes the surrounding document column or scrollbar to jump.",
    metric: "Reduced motion · 0px",
  },
]

const activeViewId = ref<ViewTabId>("overview")
const leavingViewId = ref<ViewTabId | null>(null)
const enteringViewId = ref<ViewTabId | null>(null)
let viewExitTimer: ReturnType<typeof setTimeout> | undefined

function selectViewTab(nextId: ViewTabId) {
  if (nextId === activeViewId.value)
    return
  cancelTimer(viewExitTimer)
  const prevId = activeViewId.value
  activeViewId.value = nextId

  if (reducedMotionActive.value) {
    leavingViewId.value = null
    enteringViewId.value = null
    return
  }

  leavingViewId.value = prevId
  enteringViewId.value = nextId
  nextFrame(() => {
    nextFrame(() => {
      if (enteringViewId.value === nextId)
        enteringViewId.value = null
    })
  })

  const exitMs = Math.round(120 * playbackScale.value)
  viewExitTimer = schedule(exitMs, () => {
    if (leavingViewId.value === prevId)
      leavingViewId.value = null
  })
}

function viewPaneState(id: ViewTabId): "entering" | "active" | "leaving" | "hidden" {
  if (id === activeViewId.value)
    return enteringViewId.value === id ? "entering" : "active"
  if (id === leavingViewId.value)
    return "leaving"
  return "hidden"
}

// ---------------------------------------------------------------------------
// 6. Drag & Drop Reorder (1:1 pointer track + interruptible sibling shift + keyboard buttons)
// ---------------------------------------------------------------------------
interface SortableItem {
  id: string
  label: string
  role: string
}

const dndItems = ref<SortableItem[]>([
  { id: "foundation", label: "Foundation tokens", role: "motion.css" },
  { id: "roles", label: "Semantic duration roles", role: "transitions.css" },
  { id: "composites", label: "Composite transitions", role: "260ms / 340ms" },
  { id: "reduced", label: "Reduced-motion fallback", role: "0s / opacity" },
])

const dndListEl = ref<HTMLElement | null>(null)
const dragIndex = ref<number | null>(null)
const targetIndex = ref<number | null>(null)
const dragOffsetY = ref(0)
const dragStride = ref(64)
const dragStartClientY = ref(0)
const dragPointerId = ref<number | null>(null)
const dragStatus = ref("Drag a row or use Move up / Move down buttons")

// CSS-only FLIP state for keyboard moves & drop settle (never sets inline el.style.transition)
const flipShifts = ref<Record<string, number>>({})
const flipSnapping = ref(false)

function measureRowStride(): number {
  const container = dndListEl.value
  if (!container)
    return 64
  const rows = container.querySelectorAll<HTMLElement>("[data-dnd-item]")
  if (rows.length >= 2) {
    const r0 = rows[0].getBoundingClientRect()
    const r1 = rows[1].getBoundingClientRect()
    const stride = r1.top - r0.top
    if (stride > 0)
      return stride
  }
  if (rows.length === 1)
    return rows[0].getBoundingClientRect().height + 8
  return 64
}

function startPointerDrag(index: number, event: PointerEvent) {
  // Ignore clicks originating from the keyboard up/down action buttons
  if ((event.target as HTMLElement | null)?.closest("button"))
    return
  if (event.button !== 0 && event.pointerType === "mouse")
    return

  const rowEl = event.currentTarget as HTMLElement | null
  dragStride.value = measureRowStride()
  dragIndex.value = index
  targetIndex.value = index
  dragOffsetY.value = 0
  dragStartClientY.value = event.clientY
  dragPointerId.value = event.pointerId
  dragStatus.value = `Dragging "${dndItems.value[index].label}" (1:1 pointer track)`
  rowEl?.setPointerCapture?.(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  if (dragIndex.value === null || event.pointerId !== dragPointerId.value)
    return
  const deltaY = event.clientY - dragStartClientY.value
  const minDelta = -dragIndex.value * dragStride.value
  const maxDelta = (dndItems.value.length - 1 - dragIndex.value) * dragStride.value
  const clamped = Math.max(minDelta, Math.min(maxDelta, deltaY))
  dragOffsetY.value = clamped

  const stepShift = Math.round(clamped / dragStride.value)
  const nextTarget = Math.max(0, Math.min(dndItems.value.length - 1, dragIndex.value + stepShift))
  targetIndex.value = nextTarget
}

async function finishPointerDrag(event: PointerEvent) {
  if (dragIndex.value === null || event.pointerId !== dragPointerId.value)
    return
  const from = dragIndex.value
  const to = targetIndex.value ?? from
  const residualOffset = dragOffsetY.value - (to - from) * dragStride.value
  const movedId = dndItems.value[from]?.id

  dragIndex.value = null
  targetIndex.value = null
  dragOffsetY.value = 0
  dragPointerId.value = null

  if (from !== to) {
    const next = [...dndItems.value]
    const [removed] = next.splice(from, 1)
    next.splice(to, 0, removed)
    dndItems.value = next
    dragStatus.value = `Moved "${removed.label}" to position ${to + 1}`
  }
  else {
    dragStatus.value = `Returned "${dndItems.value[from]?.label}" to position ${from + 1}`
  }

  if (!reducedMotionActive.value && movedId && Math.abs(residualOffset) > 0.5) {
    flipSnapping.value = true
    flipShifts.value = { [movedId]: residualOffset }
    await nextTick()
    nextFrame(() => {
      nextFrame(() => {
        flipSnapping.value = false
        flipShifts.value = {}
      })
    })
  }
}

async function moveDndItem(index: number, delta: -1 | 1) {
  const nextIndex = index + delta
  if (nextIndex < 0 || nextIndex >= dndItems.value.length)
    return

  const stride = measureRowStride()
  const moving = dndItems.value[index]
  const displaced = dndItems.value[nextIndex]

  const next = [...dndItems.value]
  next[index] = displaced
  next[nextIndex] = moving
  dndItems.value = next
  dragStatus.value = `Moved "${moving.label}" to position ${nextIndex + 1}`

  if (!reducedMotionActive.value) {
    flipSnapping.value = true
    flipShifts.value = {
      [moving.id]: -delta * stride,
      [displaced.id]: delta * stride,
    }
    await nextTick()
    nextFrame(() => {
      nextFrame(() => {
        flipSnapping.value = false
        flipShifts.value = {}
      })
    })
  }
}

function itemShiftY(index: number, id: string): number {
  if (dragIndex.value !== null && targetIndex.value !== null) {
    if (index === dragIndex.value)
      return dragOffsetY.value
    if (dragIndex.value < targetIndex.value && index > dragIndex.value && index <= targetIndex.value)
      return -dragStride.value
    if (dragIndex.value > targetIndex.value && index >= targetIndex.value && index < dragIndex.value)
      return dragStride.value
    return 0
  }
  return flipShifts.value[id] ?? 0
}

// ---------------------------------------------------------------------------
// Pure CSS recipes (only declared @ayingott/theme tokens)
// ---------------------------------------------------------------------------
const recipes = {
  loading: `@keyframes skeleton-breathe {
  0%, 100% { background-color: var(--surface-subtle); }
  50% { background-color: var(--surface-muted); }
}
.skeleton {
  background-color: var(--surface-subtle);
  border-radius: var(--radius-sm);
  animation: skeleton-breathe 1.6s var(--ease-standard) infinite;
}
.top-progress {
  height: 2px;
  overflow: hidden;
  background-color: var(--surface-subtle);
}
.top-progress-bar {
  height: 100%;
  background-color: var(--text-accent);
  transform-origin: left center;
  transition: transform var(--motion-duration-enter) var(--ease-out-soft);
}
@keyframes progress-indeterminate {
  0% { transform: translateX(-35%) scaleX(0.35); }
  50% { transform: translateX(30%) scaleX(0.45); }
  100% { transform: translateX(100%) scaleX(0.25); }
}
.top-progress-bar[data-state="indeterminate"] {
  transition: none;
  animation: progress-indeterminate 1.6s var(--ease-standard) infinite;
}
@media (prefers-reduced-motion: reduce) {
  .skeleton { animation: none; }
  .top-progress-bar { transition-duration: var(--duration-instant); }
  .top-progress-bar[data-state="indeterminate"] {
    animation: none;
    transform: scaleX(1);
  }
}`,
  hoverIntent: `.hover-label {
  z-index: var(--z-tooltip);
  opacity: 0;
  transform: translateY(2px);
  transition:
    opacity var(--motion-duration-feedback) var(--ease-in-soft),
    transform var(--motion-duration-feedback) var(--ease-in-soft);
}
.hover-label[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-feedback) var(--ease-out-soft),
    transform var(--motion-duration-feedback) var(--ease-out-soft);
}
.hover-card {
  z-index: var(--z-popover);
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity var(--motion-duration-exit) var(--ease-in-soft),
    transform var(--motion-duration-exit) var(--ease-in-soft);
}
.hover-card[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-out-soft),
    transform var(--motion-duration-surface) var(--ease-out-soft);
}
.hover-preview {
  z-index: var(--z-popover);
  opacity: 0;
  transform: translateY(6px);
  transition:
    opacity var(--duration-normal) var(--ease-in-soft),
    transform var(--duration-normal) var(--ease-in-soft);
}
.hover-preview[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-standard),
    transform var(--motion-duration-enter) var(--ease-out-soft);
}
@media (prefers-reduced-motion: reduce) {
  .hover-label, .hover-label[data-state="open"],
  .hover-card, .hover-card[data-state="open"],
  .hover-preview, .hover-preview[data-state="open"] {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}`,
  formValidation: `.field-input {
  border: var(--border-width-control) solid var(--border-strong);
  transition: border-color var(--motion-duration-feedback) var(--ease-standard);
}
.field-input[aria-invalid="true"] {
  border-color: var(--status-danger-border);
}
.field-error-region {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--motion-duration-enter) var(--ease-emphasized);
}
.field-error-region[data-open="true"] {
  grid-template-rows: 1fr;
}
.field-error-inner {
  overflow: hidden;
  opacity: 0;
  color: var(--status-danger-fg);
  transition: opacity var(--motion-duration-exit) var(--ease-in-soft);
}
.field-error-region[data-open="true"] .field-error-inner {
  opacity: 1;
  transition: opacity var(--motion-duration-surface) var(--ease-standard);
}
@keyframes field-nudge {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-3px); }
  55% { transform: translateX(3px); }
  80% { transform: translateX(-1.5px); }
}
.field-input[data-submit-error="true"] {
  animation: field-nudge var(--motion-duration-surface) var(--ease-standard) 1;
}
@media (prefers-reduced-motion: reduce) {
  .field-error-region,
  .field-error-inner,
  .field-error-region[data-open="true"] .field-error-inner {
    transition-duration: var(--duration-instant);
  }
  .field-input[data-submit-error="true"] { animation: none; }
}`,
  listCrud: `.list-row {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows var(--motion-duration-surface) var(--ease-out-soft);
}
.list-row-content {
  overflow: hidden;
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-standard) var(--duration-fast),
    transform var(--motion-duration-surface) var(--ease-out-soft) var(--duration-fast);
}
.list-row[data-state="entering"] {
  grid-template-rows: 0fr;
}
.list-row[data-state="entering"] .list-row-content {
  opacity: 0;
  transform: translateY(-4px);
}
.list-row[data-state="leaving"] {
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--motion-duration-surface) var(--ease-standard) var(--motion-duration-exit);
}
.list-row[data-state="leaving"] .list-row-content {
  opacity: 0;
  transform: translateY(-4px);
  transition:
    opacity var(--motion-duration-exit) var(--ease-in-soft),
    transform var(--motion-duration-exit) var(--ease-in-soft);
}
@media (prefers-reduced-motion: reduce) {
  .list-row, .list-row[data-state="leaving"] {
    transition-duration: var(--duration-instant);
    transition-delay: var(--duration-instant);
  }
  .list-row-content,
  .list-row[data-state="entering"] .list-row-content,
  .list-row[data-state="leaving"] .list-row-content {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}`,
  viewSwitch: `/* Explicitly uses --motion-duration-surface (260ms), not --transition-motion. */
.view-pane[data-state="entering"] {
  opacity: 0;
  transform: translateY(6px);
}
.view-pane[data-state="active"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-out-soft),
    transform var(--motion-duration-surface) var(--ease-out-soft);
}
.view-pane[data-state="leaving"] {
  opacity: 0;
  transform: none;
  transition: opacity var(--motion-duration-exit) var(--ease-in-soft);
}
@media (prefers-reduced-motion: reduce) {
  .view-pane[data-state="entering"],
  .view-pane[data-state="active"],
  .view-pane[data-state="leaving"] {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}`,
  dragDrop: `.sortable-item {
  border: var(--border-width-surface) solid var(--border-default);
  background-color: var(--surface-elevated);
  transition:
    transform var(--motion-duration-surface) var(--ease-out-soft),
    box-shadow var(--motion-duration-feedback) var(--ease-standard),
    border-color var(--motion-duration-feedback) var(--ease-standard);
}
.sortable-item[data-dragging="true"] {
  z-index: var(--z-popover);
  box-shadow: var(--shadow-lg);
  /* Zero transform transition while dragging for 1:1 pointer tracking */
  transition:
    box-shadow var(--motion-duration-feedback) var(--ease-standard),
    border-color var(--motion-duration-feedback) var(--ease-standard);
}
.dark .sortable-item[data-dragging="true"] {
  border-color: var(--border-strong);
}
.sortable-item-body {
  transition: transform var(--motion-duration-feedback) var(--ease-out-soft);
}
.sortable-item[data-dragging="true"] .sortable-item-body {
  transform: scale(1.018);
}
.sortable-drop-slot {
  background-color: var(--accent-soft);
  border: var(--border-width-control) var(--border-style-dashed) var(--border-strong);
  border-radius: var(--radius-card);
}
@media (prefers-reduced-motion: reduce) {
  .sortable-item,
  .sortable-item[data-dragging="true"],
  .sortable-item-body {
    transition-duration: var(--duration-instant);
  }
  .sortable-item[data-dragging="true"] .sortable-item-body {
    transform: none;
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
  <div class="mpd-root" :style="scaleStyle" data-motion-pattern-demos>
    <!-- 1. Loading & Skeleton -->
    <article class="mpd-card" data-pattern-demo="loading">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">1. Loading &amp; skeleton</h3>
          <p class="mpd-desc">
            Pure-color surface breathing between <code>--surface-subtle</code> and <code>--surface-muted</code> (<code>1.6s</code> loop, zero gradient shimmer) plus a top <code>2px</code> solid <code>--text-accent</code> progress line.
          </p>
        </div>
        <span class="mpd-tag" translate="no">1.6s loop (exempt)</span>
      </div>

      <div class="mpd-toolbar">
        <button
          type="button"
          class="mpd-btn mpd-btn--primary"
          :aria-pressed="isLoading"
          data-skeleton-toggle
          @click="toggleLoading"
        >
          {{ isLoading ? "Loading: On" : "Loading: Off" }}
        </button>

        <div class="mpd-seg" role="group" aria-label="Progress line mode">
          <button
            type="button"
            class="mpd-seg-btn"
            :class="{ 'is-active': progressMode === 'indeterminate' }"
            :aria-pressed="progressMode === 'indeterminate'"
            data-progress-mode="indeterminate"
            @click="setProgressMode('indeterminate')"
          >
            Indeterminate
          </button>
          <button
            type="button"
            class="mpd-seg-btn"
            :class="{ 'is-active': progressMode === 'determinate' }"
            :aria-pressed="progressMode === 'determinate'"
            data-progress-mode="determinate"
            @click="setProgressMode('determinate')"
          >
            Determinate
          </button>
        </div>

        <button
          v-if="progressMode === 'determinate'"
          type="button"
          class="mpd-btn"
          data-progress-step
          @click="stepProgress"
        >
          Advance ({{ Math.round(determinateProgress * 100) }}%)
        </button>
      </div>

      <div class="mpd-stage mpd-loading-stage">
        <div class="mpd-loading-shell">
          <div
            class="mpd-progress-track"
            role="progressbar"
            :aria-label="progressMode === 'indeterminate' ? 'Loading content' : 'Loading progress'"
            :aria-valuenow="progressMode === 'determinate' ? Math.round(determinateProgress * 100) : undefined"
            :aria-valuemin="progressMode === 'determinate' ? 0 : undefined"
            :aria-valuemax="progressMode === 'determinate' ? 100 : undefined"
          >
            <div
              class="mpd-progress-bar"
              :data-state="isLoading ? progressMode : 'idle'"
              :style="{ '--mpd-progress': String(isLoading ? determinateProgress : 0) }"
              data-progress-bar
            />
          </div>

          <div v-if="isLoading" class="mpd-skeleton-body" data-skeleton-active="true" aria-live="polite">
            <div class="mpd-skeleton-row">
              <div class="mpd-skeleton mpd-skeleton--avatar" />
              <div class="mpd-skeleton-lines">
                <div class="mpd-skeleton mpd-skeleton--title" />
                <div class="mpd-skeleton mpd-skeleton--sub" />
              </div>
            </div>
            <div class="mpd-skeleton mpd-skeleton--line" />
            <div class="mpd-skeleton mpd-skeleton--line mpd-skeleton--short" />
          </div>

          <div v-else class="mpd-loaded-body" data-skeleton-active="false" aria-live="polite">
            <strong class="mpd-loaded-title">Paper &amp; Ink release summary</strong>
            <p class="mpd-loaded-copy">
              Content settled cleanly without gradient shimmer. Under <code>prefers-reduced-motion: reduce</code>, skeleton breathing stops and the indeterminate line renders as a static <code>100%</code> <code>--text-accent</code> strip.
            </p>
          </div>
        </div>
      </div>

      <MotionRecipeDisclosure id="pattern-loading" :recipe="recipes.loading" />
    </article>

    <!-- 2. Hover Intent Tiers -->
    <article class="mpd-card" data-pattern-demo="hover-intent" @keydown="onHoverTiersKeydown">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">2. Hover intent tiers</h3>
          <p class="mpd-desc">
            Three delay tiers scale with content weight. Intent timers and safe corridors are managed by the consumer or headless library; CSS tokens own the entry and exit transitions.
          </p>
        </div>
        <span class="mpd-tag" translate="no">500 / 700 / 900ms</span>
      </div>

      <div class="mpd-stage mpd-hover-grid">
        <!-- Tier 1: Label -->
        <div class="mpd-tier" data-hover-tier="label">
          <div class="mpd-tier-head">
            <strong class="mpd-tier-name">Label</strong>
            <span class="mpd-tier-meta" translate="no">{{ labelStatus }}</span>
          </div>
          <div class="mpd-label-toolbar" role="toolbar" aria-label="Label hover intent toolbar">
            <button
              v-for="tool in labelTools"
              :key="tool.id"
              type="button"
              class="mpd-btn mpd-btn--icon"
              :aria-describedby="activeLabelId === tool.id ? 'hover-tier-tooltip' : undefined"
              :data-label-tool="tool.id"
              @pointerenter="onLabelEnter(tool.id)"
              @pointerleave="onLabelLeave"
              @focus="onLabelFocus(tool.id, $event)"
              @blur="onLabelBlur"
              @pointerdown="onLabelPress"
            >
              {{ tool.short }}
            </button>
          </div>
          <div class="mpd-tooltip-slot">
            <div
              id="hover-tier-tooltip"
              role="tooltip"
              class="mpd-hover-label"
              :data-state="activeLabelId ? 'open' : 'closed'"
              data-hover-label-popup
            >
              {{ labelTools.find(t => t.id === activeLabelId)?.label ?? "Hover 500ms or Tab to focus" }}
            </div>
          </div>
        </div>

        <!-- Tier 2: Card -->
        <div class="mpd-tier" data-hover-tier="card">
          <div class="mpd-tier-head">
            <strong class="mpd-tier-name">Card</strong>
            <span class="mpd-tier-meta" translate="no">700ms open · 300ms bridge</span>
          </div>
          <div
            class="mpd-card-anchor"
            @pointerenter="onCardEnter"
            @pointerleave="onCardLeave"
          >
            <button
              type="button"
              class="mpd-btn"
              :aria-expanded="hoverCardOpen"
              aria-controls="hover-tier-card"
              data-hover-card-trigger
              @click="toggleHoverCard"
            >
              @ayingott/theme
            </button>

            <div class="mpd-card-bridge" aria-hidden="true" />

            <div
              id="hover-tier-card"
              class="mpd-hover-card"
              :data-state="hoverCardOpen ? 'open' : 'closed'"
              :aria-hidden="!hoverCardOpen"
              data-hover-card-popup
            >
              <strong class="mpd-hover-card-title">Paper &amp; Ink theme package</strong>
              <p class="mpd-hover-card-copy">
                Zero-JS Tailwind CSS v4 tokens. Press Escape or click trigger to close.
              </p>
            </div>
          </div>
        </div>

        <!-- Tier 3: Preview -->
        <div class="mpd-tier" data-hover-tier="preview">
          <div class="mpd-tier-head">
            <strong class="mpd-tier-name">Preview</strong>
            <span class="mpd-tier-meta" translate="no">900ms dwell · pass-through safe</span>
          </div>
          <div class="mpd-preview-list" @pointerleave="onPreviewLeave">
            <button
              v-for="row in previewRows"
              :key="row.id"
              type="button"
              class="mpd-preview-row"
              :class="{ 'is-active': activePreviewId === row.id }"
              :aria-expanded="activePreviewId === row.id"
              :data-hover-preview-row="row.id"
              @pointerenter="onPreviewEnter(row.id)"
              @click="togglePreviewRow(row.id)"
            >
              <span class="mpd-preview-row-title" translate="no">{{ row.title }}</span>
              <span class="mpd-preview-row-meta" translate="no">{{ row.meta }}</span>
            </button>
          </div>
          <div
            class="mpd-hover-preview"
            :data-state="activePreviewItem ? 'open' : 'closed'"
            :aria-hidden="!activePreviewItem"
            data-hover-preview-popup
          >
            <strong class="mpd-hover-card-title" translate="no">{{ activePreviewItem?.title ?? "Preview pane" }}</strong>
            <p class="mpd-hover-card-copy">
              {{ activePreviewItem?.summary ?? "Dwell 900ms (or click a row) to open the 340ms preview card." }}
            </p>
          </div>
        </div>

        <div class="mpd-mapping">
          <p class="mpd-mapping-note">
            <strong>Headless library mapping</strong> (timers owned by consumer/library, CSS handles entry/exit):
          </p>
          <ul class="mpd-mapping-list">
            <li><strong>Label</strong>: Radix / Reka UI <code>TooltipProvider</code> (<code>delayDuration: 500</code>, <code>skipDelayDuration: 400</code>) · Floating UI <code>useDelayGroup</code></li>
            <li><strong>Card</strong>: Radix / Reka UI <code>HoverCard</code> (<code>openDelay: 700</code>, <code>closeDelay: 300</code>) · Floating UI <code>safePolygon()</code></li>
            <li><strong>Preview</strong>: Radix / Reka UI <code>HoverCard</code> (<code>openDelay: 900</code>, <code>closeDelay: 400</code>) · Floating UI <code>safePolygon()</code></li>
          </ul>
        </div>
      </div>

      <MotionRecipeDisclosure id="pattern-hover-intent" :recipe="recipes.hoverIntent" />
    </article>

    <!-- 3. Form Validation -->
    <article class="mpd-card" data-pattern-demo="form-validation">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">3. Form validation</h3>
          <p class="mpd-desc">
            Default mode expands inline errors smoothly via <code>grid-template-rows</code> (<code>340ms</code>). Optional submit-only <code>±3px</code> horizontal nudge is transform-only, never fires on input/blur, and is disabled under reduced motion.
          </p>
        </div>
        <span class="mpd-tag" translate="no">340ms / ±3px opt-in</span>
      </div>

      <div class="mpd-stage mpd-form-stage">
        <div class="mpd-field">
          <label class="mpd-field-label" for="motion-demo-slug">Package slug (lowercase letters and hyphens)</label>
          <input
            id="motion-demo-slug"
            v-model="fieldValue"
            type="text"
            class="mpd-input"
            :aria-invalid="fieldError ? 'true' : 'false'"
            :aria-describedby="fieldError ? 'motion-demo-slug-error' : undefined"
            :data-submit-error="fieldNudging ? 'true' : 'false'"
            data-form-input
            @input="onFieldInput"
          >
          <div
            id="motion-demo-slug-error"
            class="mpd-error-region"
            :data-open="fieldError ? 'true' : 'false'"
            role="alert"
            data-form-error-region
          >
            <div class="mpd-error-inner">
              <p class="mpd-error-copy">
                Use at least 3 lowercase letters, digits, or hyphens (for example <code>paper-ink</code>).
              </p>
            </div>
          </div>
        </div>

        <div class="mpd-toolbar">
          <button
            type="button"
            class="mpd-btn mpd-btn--primary"
            data-form-validate
            @click="triggerValidateSmooth"
          >
            Validate (smooth expand)
          </button>
          <button
            type="button"
            class="mpd-btn"
            data-form-submit-invalid
            @click="triggerSubmitInvalidNudge"
          >
            Submit invalid (±3px nudge)
          </button>
          <button
            type="button"
            class="mpd-btn"
            data-form-reset
            @click="resetFormDemo"
          >
            Reset
          </button>
        </div>
      </div>

      <MotionRecipeDisclosure id="pattern-form-validation" :recipe="recipes.formValidation" />
    </article>

    <!-- 4. List Insert / Remove -->
    <article class="mpd-card" data-pattern-demo="list-crud">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">4. List insert / remove</h3>
          <p class="mpd-desc">
            Insert overlaps <code>260ms</code> height expand with delayed fade (<code>120 + 260 = 380ms ≤ 520ms</code>). Remove fades content in <code>120ms</code> then collapses height in <code>260ms</code> (<code>380ms</code>).
          </p>
        </div>
        <span class="mpd-tag" translate="no">380ms ≤ 520ms</span>
      </div>

      <div class="mpd-stage mpd-list-stage">
        <div class="mpd-toolbar">
          <button type="button" class="mpd-btn mpd-btn--primary" data-list-add @click="addListItem">
            Add item
          </button>
          <button type="button" class="mpd-btn" data-list-reset @click="resetListItems">
            Reset list
          </button>
        </div>

        <div class="mpd-list" data-list-container>
          <p v-if="listItems.length === 0" class="mpd-empty">
            List is empty — add an item or reset to the default set.
          </p>
          <div
            v-for="item in listItems"
            :key="item.id"
            class="mpd-list-row"
            :data-state="item.state"
            data-list-item
          >
            <div class="mpd-list-row-content">
              <div class="mpd-list-card">
                <div class="mpd-list-meta min-w-0">
                  <span class="mpd-list-title">{{ item.title }}</span>
                  <span class="mpd-list-badge" translate="no">{{ item.tag }}</span>
                </div>
                <button
                  type="button"
                  class="mpd-btn mpd-btn--compact"
                  :aria-label="`Remove ${item.title}`"
                  data-list-remove
                  @click="removeListItem(item.id)"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <MotionRecipeDisclosure id="pattern-list-crud" :recipe="recipes.listCrud" />
    </article>

    <!-- 5. View Switch -->
    <article class="mpd-card" data-pattern-demo="view-switch">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">5. View / content switch</h3>
          <p class="mpd-desc">
            Incoming view explicitly uses <code>260ms</code> (<code>--motion-duration-surface</code>) with a <code>6px</code> rise (never <code>--transition-motion</code>); outgoing view fades opacity-only in <code>120ms</code> with stable container height.
          </p>
        </div>
        <span class="mpd-tag" translate="no">260ms · 6px rise</span>
      </div>

      <div class="mpd-stage mpd-view-stage">
        <div class="mpd-tablist" role="tablist" aria-label="View switch demo tabs">
          <button
            v-for="tab in viewTabs"
            :key="tab.id"
            type="button"
            role="tab"
            class="mpd-tab"
            :class="{ 'is-active': activeViewId === tab.id }"
            :aria-selected="activeViewId === tab.id"
            :aria-controls="`view-pane-${tab.id}`"
            :data-view-tab="tab.id"
            @click="selectViewTab(tab.id)"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="mpd-view-viewport">
          <section
            v-for="tab in viewTabs"
            :id="`view-pane-${tab.id}`"
            :key="tab.id"
            role="tabpanel"
            class="mpd-view-pane"
            :data-state="viewPaneState(tab.id)"
            :aria-hidden="activeViewId !== tab.id"
            :data-view-pane="tab.id"
          >
            <div class="mpd-view-pane-head">
              <strong class="mpd-view-pane-title">{{ tab.heading }}</strong>
              <span class="mpd-tag" translate="no">{{ tab.metric }}</span>
            </div>
            <p class="mpd-view-pane-copy">{{ tab.body }}</p>
          </section>
        </div>
      </div>

      <MotionRecipeDisclosure id="pattern-view-switch" :recipe="recipes.viewSwitch" />
    </article>

    <!-- 6. Drag & Drop Reorder -->
    <article class="mpd-card" data-pattern-demo="drag-drop">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">6. Drag &amp; drop reorder</h3>
          <p class="mpd-desc">
            Dragged row disables <code>transform</code> transition for <code>1:1</code> pointer tracking while siblings yield with interruptible <code>260ms</code> transitions (no keyframes). Keyboard buttons mirror the same reorder.
          </p>
        </div>
        <span class="mpd-tag" translate="no">1:1 track · 260ms shift</span>
      </div>

      <div class="mpd-stage mpd-dnd-stage">
        <p class="mpd-dnd-status" role="status" aria-live="polite" data-dnd-status>
          {{ dragStatus }}
        </p>

        <div ref="dndListEl" class="mpd-dnd-list" data-dnd-list>
          <div
            v-if="dragIndex !== null && targetIndex !== null"
            class="mpd-dnd-slot"
            :style="{ '--dnd-slot-y': `${targetIndex * dragStride}px`, '--dnd-slot-h': `${Math.max(48, dragStride - 8)}px` }"
            aria-hidden="true"
          />

          <div
            v-for="(item, index) in dndItems"
            :key="item.id"
            class="mpd-dnd-item"
            :data-dnd-item="item.id"
            :data-dragging="dragIndex === index ? 'true' : 'false'"
            :data-flip-snap="flipSnapping ? 'true' : 'false'"
            :style="{ '--dnd-y': `${itemShiftY(index, item.id)}px` }"
            @pointerdown="startPointerDrag(index, $event)"
            @pointermove="onPointerMove"
            @pointerup="finishPointerDrag"
            @pointercancel="finishPointerDrag"
          >
            <div class="mpd-dnd-body">
              <span class="mpd-dnd-grip" aria-hidden="true" title="Drag to reorder">⋮⋮</span>
              <div class="mpd-dnd-copy min-w-0">
                <span class="mpd-dnd-label" data-dnd-label>{{ item.label }}</span>
                <span class="mpd-dnd-role" translate="no">{{ item.role }}</span>
              </div>
              <div class="mpd-dnd-actions">
                <button
                  type="button"
                  class="mpd-btn mpd-btn--icon"
                  :disabled="index === 0"
                  :aria-label="`Move ${item.label} up`"
                  :data-dnd-up="item.id"
                  @click="moveDndItem(index, -1)"
                >
                  ↑
                </button>
                <button
                  type="button"
                  class="mpd-btn mpd-btn--icon"
                  :disabled="index === dndItems.length - 1"
                  :aria-label="`Move ${item.label} down`"
                  :data-dnd-down="item.id"
                  @click="moveDndItem(index, 1)"
                >
                  ↓
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <MotionRecipeDisclosure id="pattern-drag-drop" :recipe="recipes.dragDrop" />
    </article>
  </div>
</template>

<style scoped>
.mpd-root {
  --mp-scale: 1;
  display: grid;
  gap: var(--spacing-4);
  margin-block: var(--spacing-4) var(--spacing-6);
  min-width: 0;
}

.mpd-root code {
  font-family: var(--font-mono);
  font-size: 1em;
  line-height: inherit;
  padding: 0.0625rem var(--spacing-1);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-primary);
  transition: none;
}

.mpd-root .mpd-error-copy code {
  background: transparent;
  color: inherit;
}

.mpd-card {
  display: grid;
  gap: var(--spacing-3);
  min-width: 0;
  padding: var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.mpd-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mpd-title {
  margin: 0 0 var(--spacing-1);
  font-family: var(--font-display);
  font-size: var(--text-base);
  line-height: var(--text-base--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.mpd-desc {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.mpd-tag {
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

.mpd-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
}

.mpd-stage {
  min-width: 0;
  padding: var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
}

.mpd-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-3);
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

.mpd-btn--compact {
  padding-inline: var(--spacing-3);
}

.mpd-btn--icon {
  padding-inline: var(--spacing-2);
  font-family: var(--font-mono);
}

.mpd-btn--primary {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
}

@media (hover: hover) {
  .mpd-btn:hover:not(:disabled) {
    border-color: var(--border-strong);
    background: var(--surface-subtle);
  }

  .mpd-btn--primary:hover:not(:disabled) {
    background: var(--accent-primary-hover);
    border-color: var(--accent-primary-hover);
    color: var(--accent-contrast-hover);
  }
}

.mpd-btn:disabled {
  color: var(--text-muted);
  background: var(--surface-muted);
  border-color: var(--border-subtle);
  cursor: not-allowed;
}

.mpd-seg {
  display: inline-flex;
  flex-wrap: wrap;
  gap: var(--spacing-1);
  padding: var(--spacing-1);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
}

.mpd-seg-btn {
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
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  touch-action: manipulation;
  transition-property: color, background-color, border-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mpd-seg-btn.is-active {
  background: var(--surface-elevated);
  border-color: var(--border-default);
  color: var(--text-primary);
  box-shadow: var(--shadow-card);
}

.mpd-btn:focus-visible,
.mpd-seg-btn:focus-visible,
.mpd-preview-row:focus-visible,
.mpd-input:focus-visible,
.mpd-tab:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

/* ---------------------------------------------------------------------------
   1. Loading & Skeleton
   --------------------------------------------------------------------------- */
.mpd-loading-stage {
  padding: 0;
  overflow: hidden;
}

.mpd-loading-shell {
  display: grid;
  background: var(--surface-elevated);
}

.mpd-progress-track {
  position: relative;
  height: 2px;
  overflow: hidden;
  background: var(--surface-subtle);
}

@keyframes mpd-progress-indeterminate {
  0% {
    transform: translateX(-35%) scaleX(0.35);
  }
  50% {
    transform: translateX(30%) scaleX(0.45);
  }
  100% {
    transform: translateX(100%) scaleX(0.25);
  }
}

.mpd-progress-bar {
  width: 100%;
  height: 100%;
  background: var(--text-accent);
  transform-origin: left center;
  transform: scaleX(var(--mpd-progress, 0));
  transition-property: transform;
  transition-duration: calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mpd-progress-bar[data-state="indeterminate"] {
  transition-duration: 0s;
  animation-name: mpd-progress-indeterminate;
  animation-duration: calc(1.6s * var(--mp-scale, 1));
  animation-timing-function: var(--ease-standard);
  animation-iteration-count: infinite;
}

@keyframes mpd-skeleton-breathe {
  0%, 100% {
    background-color: var(--surface-subtle);
  }
  50% {
    background-color: var(--surface-muted);
  }
}

.mpd-skeleton-body,
.mpd-loaded-body {
  display: grid;
  gap: var(--spacing-3);
  padding: var(--spacing-4);
  min-height: 7.5rem;
}

.mpd-skeleton-row {
  display: flex;
  align-items: center;
  gap: var(--spacing-3);
}

.mpd-skeleton-lines {
  display: grid;
  gap: var(--spacing-2);
  flex: 1 1 auto;
  min-width: 0;
}

.mpd-skeleton {
  background-color: var(--surface-subtle);
  border-radius: var(--radius-sm);
  animation-name: mpd-skeleton-breathe;
  animation-duration: calc(1.6s * var(--mp-scale, 1));
  animation-timing-function: var(--ease-standard);
  animation-iteration-count: infinite;
}

.mpd-skeleton--avatar {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: var(--radius-full);
  flex: none;
}

.mpd-skeleton--title {
  height: 0.875rem;
  width: 55%;
}

.mpd-skeleton--sub {
  height: 0.75rem;
  width: 35%;
}

.mpd-skeleton--line {
  height: 0.75rem;
  width: 100%;
}

.mpd-skeleton--short {
  width: 72%;
}

.mpd-loaded-title {
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-primary);
}

.mpd-loaded-copy {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

/* ---------------------------------------------------------------------------
   2. Hover Intent Tiers
   --------------------------------------------------------------------------- */
.mpd-hover-grid {
  display: grid;
  gap: var(--spacing-3);
}

.mpd-tier {
  display: grid;
  gap: var(--spacing-2);
  min-width: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
}

.mpd-tier-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mpd-tier-name {
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-primary);
}

.mpd-tier-meta {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.mpd-label-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
}

.mpd-tooltip-slot {
  min-height: 2rem;
  display: flex;
  align-items: center;
}

.mpd-hover-label {
  display: inline-flex;
  align-items: center;
  padding: var(--spacing-1) var(--spacing-2-5);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--surface-panel);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  opacity: 0.4;
  transform: translateY(2px);
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mpd-hover-label[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  border-color: var(--text-accent);
  background: var(--accent-soft);
  color: var(--text-accent);
  transition-timing-function: var(--ease-out-soft);
}

.mpd-card-anchor {
  display: grid;
  justify-items: start;
}

.mpd-card-bridge {
  width: 100%;
  height: var(--spacing-2);
}

.mpd-hover-card {
  width: 100%;
  max-width: 22rem;
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-panel);
  box-shadow: var(--shadow-panel);
  opacity: 0.35;
  transform: translateY(4px);
  pointer-events: none;
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mpd-hover-card[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mpd-hover-card-title {
  display: block;
  margin-bottom: var(--spacing-1);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-primary);
}

.mpd-hover-card-copy {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.mpd-preview-list {
  display: grid;
  gap: var(--spacing-2);
}

.mpd-preview-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  width: 100%;
  min-height: var(--touch-target-min);
  padding: var(--spacing-2) var(--spacing-3);
  border: var(--border-width-control) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
  touch-action: manipulation;
  transition-property: border-color, background-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

@media (hover: hover) {
  .mpd-preview-row:hover {
    border-color: var(--border-strong);
    background: var(--surface-subtle);
  }
}

.mpd-preview-row.is-active {
  border-color: var(--text-accent);
  background: var(--accent-soft);
}

.mpd-preview-row-title {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
}

.mpd-preview-row-meta {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.mpd-hover-preview {
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-panel);
  box-shadow: var(--shadow-panel);
  opacity: 0.35;
  transform: translateY(6px);
  transition-property: opacity, transform;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mpd-hover-preview[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard), var(--ease-out-soft);
}

.mpd-mapping {
  display: grid;
  gap: var(--spacing-2);
  padding: var(--spacing-3);
  border: var(--border-width-surface) dashed var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-panel);
}

.mpd-mapping-note {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.mpd-mapping-list {
  list-style: none;
  margin: 0;
  padding-left: 0;
  display: grid;
  gap: var(--spacing-1);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.mpd-mapping-list li + li {
  margin-top: 0;
}

/* ---------------------------------------------------------------------------
   3. Form Validation
   --------------------------------------------------------------------------- */
.mpd-form-stage {
  display: grid;
  gap: var(--spacing-3);
}

.mpd-field {
  display: grid;
  gap: var(--spacing-1-5);
  min-width: 0;
}

.mpd-field-label {
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-secondary);
}

@keyframes mpd-field-nudge {
  0%, 100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-3px);
  }
  55% {
    transform: translateX(3px);
  }
  80% {
    transform: translateX(-1.5px);
  }
}

.mpd-input {
  width: 100%;
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-3);
  border: var(--border-width-control) solid var(--border-strong);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  transition-property: border-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mpd-input[aria-invalid="true"] {
  border-color: var(--status-danger-border);
}

.mpd-input[data-submit-error="true"] {
  animation-name: mpd-field-nudge;
  animation-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  animation-timing-function: var(--ease-standard);
  animation-iteration-count: 1;
}

.mpd-error-region {
  display: grid;
  grid-template-rows: 0fr;
  transition-property: grid-template-rows;
  transition-duration: calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-emphasized);
}

.mpd-error-region[data-open="true"] {
  grid-template-rows: 1fr;
}

.mpd-error-inner {
  overflow: hidden;
  opacity: 0;
  transition-property: opacity;
  transition-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mpd-error-region[data-open="true"] .mpd-error-inner {
  opacity: 1;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mpd-error-copy {
  margin: 0;
  padding-top: var(--spacing-1);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--status-danger-fg);
}

/* ---------------------------------------------------------------------------
   4. List Insert / Remove
   --------------------------------------------------------------------------- */
.mpd-list-stage {
  display: grid;
  gap: var(--spacing-3);
}

.mpd-list {
  display: grid;
  gap: var(--spacing-2);
}

.mpd-empty {
  margin: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) dashed var(--border-default);
  border-radius: var(--radius-control);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.mpd-list-row {
  display: grid;
  grid-template-rows: 1fr;
  transition-property: grid-template-rows;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mpd-list-row-content {
  overflow: hidden;
  opacity: 1;
  transform: translateY(0);
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard), var(--ease-out-soft);
  transition-delay: calc(var(--duration-fast) * var(--mp-scale, 1));
}

.mpd-list-row[data-state="entering"] {
  grid-template-rows: 0fr;
}

.mpd-list-row[data-state="entering"] .mpd-list-row-content {
  opacity: 0;
  transform: translateY(-4px);
}

.mpd-list-row[data-state="leaving"] {
  grid-template-rows: 0fr;
  transition-property: grid-template-rows;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
  transition-delay: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
}

.mpd-list-row[data-state="leaving"] .mpd-list-row-content {
  opacity: 0;
  transform: translateY(-4px);
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
  transition-delay: 0ms;
}

.mpd-list-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  padding: var(--spacing-2) var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
}

.mpd-list-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
}

.mpd-list-title {
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.mpd-list-badge {
  padding: 0 var(--spacing-2);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
}

/* ---------------------------------------------------------------------------
   5. View Switch
   --------------------------------------------------------------------------- */
.mpd-view-stage {
  display: grid;
  gap: var(--spacing-3);
}

.mpd-tablist {
  display: inline-flex;
  flex-wrap: wrap;
  gap: var(--spacing-1);
  padding: var(--spacing-1);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-panel);
  justify-self: start;
}

.mpd-tab {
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
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  touch-action: manipulation;
  transition-property: color, background-color, border-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mpd-tab.is-active {
  background: var(--surface-elevated);
  border-color: var(--border-default);
  color: var(--text-primary);
  box-shadow: var(--shadow-card);
}

.mpd-view-viewport {
  display: grid;
  min-height: 7.5rem;
}

.mpd-view-pane {
  grid-area: 1 / 1;
  display: grid;
  align-content: start;
  gap: var(--spacing-2);
  padding: var(--spacing-3) var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
}

.mpd-view-pane[data-state="hidden"] {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

.mpd-view-pane[data-state="entering"] {
  opacity: 0;
  transform: translateY(6px);
}

.mpd-view-pane[data-state="active"] {
  opacity: 1;
  transform: translateY(0);
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mpd-view-pane[data-state="leaving"] {
  opacity: 0;
  transform: none;
  pointer-events: none;
  transition-property: opacity;
  transition-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mpd-view-pane-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mpd-view-pane-title {
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-primary);
}

.mpd-view-pane-copy {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

/* ---------------------------------------------------------------------------
   6. Drag & Drop Reorder
   --------------------------------------------------------------------------- */
.mpd-dnd-stage {
  display: grid;
  gap: var(--spacing-3);
}

.mpd-dnd-status {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.mpd-dnd-list {
  position: relative;
  display: grid;
  gap: var(--spacing-2);
}

.mpd-dnd-slot {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: var(--dnd-slot-h, 56px);
  transform: translateY(var(--dnd-slot-y, 0px));
  background: var(--accent-soft);
  border: var(--border-width-control) var(--border-style-dashed) var(--border-strong);
  border-radius: var(--radius-card);
  pointer-events: none;
  transition-property: transform;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mpd-dnd-item {
  position: relative;
  z-index: 1;
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  transform: translateY(var(--dnd-y, 0px));
  cursor: grab;
  user-select: none;
  touch-action: none;
  transition-property: transform, box-shadow, border-color;
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-feedback) * var(--mp-scale, 1)),
    calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft), var(--ease-standard), var(--ease-standard);
}

.mpd-dnd-item[data-flip-snap="true"] {
  transition-duration: 0s !important;
}

.mpd-dnd-item[data-dragging="true"] {
  z-index: var(--z-popover);
  cursor: grabbing;
  box-shadow: var(--shadow-lg);
  transition-property: box-shadow, border-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.dark .mpd-dnd-item[data-dragging="true"] {
  border-color: var(--border-strong);
}

.mpd-dnd-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  padding: var(--spacing-2) var(--spacing-3);
  transition-property: transform;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mpd-dnd-item[data-dragging="true"] .mpd-dnd-body {
  transform: scale(1.018);
}

.mpd-dnd-grip {
  flex: none;
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  letter-spacing: -0.05em;
}

.mpd-dnd-copy {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--spacing-1) var(--spacing-2);
  flex: 1 1 8rem;
}

.mpd-dnd-label {
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.mpd-dnd-role {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.mpd-dnd-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
}

/* ---------------------------------------------------------------------------
   Reduced motion guardrails
   --------------------------------------------------------------------------- */
@media (prefers-reduced-motion: reduce) {
  .mpd-btn,
  .mpd-seg-btn,
  .mpd-progress-bar,
  .mpd-hover-label,
  .mpd-hover-label[data-state="open"],
  .mpd-hover-card,
  .mpd-hover-card[data-state="open"],
  .mpd-preview-row,
  .mpd-hover-preview,
  .mpd-hover-preview[data-state="open"],
  .mpd-input,
  .mpd-error-region,
  .mpd-error-inner,
  .mpd-error-region[data-open="true"] .mpd-error-inner,
  .mpd-list-row,
  .mpd-list-row[data-state="leaving"],
  .mpd-list-row-content,
  .mpd-list-row[data-state="leaving"] .mpd-list-row-content,
  .mpd-tab,
  .mpd-view-pane,
  .mpd-view-pane[data-state="active"],
  .mpd-view-pane[data-state="leaving"],
  .mpd-dnd-slot,
  .mpd-dnd-item,
  .mpd-dnd-item[data-dragging="true"],
  .mpd-dnd-body {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }

  .mpd-skeleton,
  .mpd-progress-bar[data-state="indeterminate"],
  .mpd-input[data-submit-error="true"] {
    animation: none !important;
    animation-duration: 0s !important;
  }

  .mpd-progress-bar[data-state="indeterminate"] {
    transform: scaleX(1) !important;
  }

  .mpd-hover-label,
  .mpd-hover-label[data-state="open"],
  .mpd-hover-card,
  .mpd-hover-card[data-state="open"],
  .mpd-hover-preview,
  .mpd-hover-preview[data-state="open"],
  .mpd-list-row-content,
  .mpd-list-row[data-state="entering"] .mpd-list-row-content,
  .mpd-list-row[data-state="leaving"] .mpd-list-row-content,
  .mpd-view-pane[data-state="entering"],
  .mpd-view-pane[data-state="active"],
  .mpd-view-pane[data-state="leaving"],
  .mpd-dnd-item[data-dragging="true"] .mpd-dnd-body {
    transform: none !important;
  }
}
</style>
