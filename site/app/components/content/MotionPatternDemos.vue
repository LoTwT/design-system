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
// 1. Loading & Skeleton (two independent patterns)
// ---------------------------------------------------------------------------
const progressActive = ref(true)
const progressMode = ref<"indeterminate" | "determinate">("indeterminate")
const determinateProgress = ref(0.45)
const isLoading = ref(true)

function toggleProgressActive() {
  progressActive.value = !progressActive.value
}

function setProgressMode(mode: "indeterminate" | "determinate") {
  progressMode.value = mode
  progressActive.value = true
}

function stepProgress() {
  progressActive.value = true
  const next = determinateProgress.value >= 1 ? 0.25 : Math.min(1, Number((determinateProgress.value + 0.25).toFixed(2)))
  determinateProgress.value = next
}

function toggleLoading() {
  isLoading.value = !isLoading.value
}

// ---------------------------------------------------------------------------
// 2. Hover Intent Tiers (Label / Card / Preview — true floating overlays)
// ---------------------------------------------------------------------------
const labelTools = [
  { id: "bold", short: "B", label: "Bold · ⌘B" },
  { id: "italic", short: "I", label: "Italic · ⌘I" },
  { id: "code", short: "</>", label: "Inline code · ⌘E" },
] as const

const labelToolbarEl = ref<HTMLElement | null>(null)
const labelBubbleEl = ref<HTMLElement | null>(null)
const activeLabelId = ref<string | null>(null)
const lastLabelText = ref("Bold · ⌘B")
const labelBubbleX = ref(0)
const labelBubbleSnap = ref(false)
const labelWarm = ref(false)
const labelPointerSuppressed = ref(false)
const labelStatus = ref("Cold · 500ms delay")
let labelOpenTimer: ReturnType<typeof setTimeout> | undefined
let labelWarmTimer: ReturnType<typeof setTimeout> | undefined

function positionLabelBubble(id: string, snapFirst: boolean) {
  const tool = labelTools.find(t => t.id === id)
  if (tool)
    lastLabelText.value = tool.label
  const toolbar = labelToolbarEl.value
  const bubble = labelBubbleEl.value
  const btn = toolbar?.querySelector<HTMLElement>(`[data-label-tool="${id}"]`)
  if (!toolbar || !btn)
    return
  nextTick(() => {
    const bubbleWidth = bubble?.offsetWidth ?? 96
    const rawX = Math.round(btn.offsetLeft + btn.offsetWidth / 2 - bubbleWidth / 2)
    const maxX = Math.max(0, toolbar.clientWidth - bubbleWidth)
    const clampedX = Math.max(0, Math.min(maxX, rawX))
    if (snapFirst && !reducedMotionActive.value) {
      labelBubbleSnap.value = true
      labelBubbleX.value = clampedX
      nextFrame(() => {
        labelBubbleSnap.value = false
        activeLabelId.value = id
      })
    }
    else {
      labelBubbleX.value = clampedX
      activeLabelId.value = id
    }
  })
}

function onLabelEnter(id: string) {
  labelPointerSuppressed.value = false
  cancelTimer(labelOpenTimer)
  cancelTimer(labelWarmTimer)
  const alreadyOpen = activeLabelId.value !== null
  if (alreadyOpen || labelWarm.value || reducedMotionActive.value) {
    positionLabelBubble(id, !alreadyOpen)
    labelWarm.value = true
    labelStatus.value = reducedMotionActive.value
      ? "Reduced motion · 0ms"
      : alreadyOpen
        ? "Warm glide · 0ms switch"
        : "Warm window · 0ms"
    return
  }
  const delay = Math.round(500 * playbackScale.value)
  labelStatus.value = `Waiting ${formatScaledDuration(500, effectiveScale.value)}…`
  labelOpenTimer = schedule(delay, () => {
    positionLabelBubble(id, true)
    labelWarm.value = true
    labelStatus.value = "Open · 400ms warm window"
  })
}

function onLabelToolbarLeave() {
  labelPointerSuppressed.value = false
  cancelTimer(labelOpenTimer)
  activeLabelId.value = null
  if (labelWarm.value) {
    const warmMs = Math.round(400 * playbackScale.value)
    labelStatus.value = `Warm (${formatScaledDuration(400, effectiveScale.value)})`
    cancelTimer(labelWarmTimer)
    labelWarmTimer = schedule(warmMs, () => {
      labelWarm.value = false
      labelStatus.value = "Cold · 500ms delay"
    })
  }
  else {
    labelStatus.value = "Cold · 500ms delay"
  }
}

function onLabelFocus(id: string, event: FocusEvent) {
  if (labelPointerSuppressed.value)
    return
  const el = event.currentTarget as HTMLElement | null
  if (el && !el.matches(":focus-visible"))
    return
  cancelTimer(labelOpenTimer)
  positionLabelBubble(id, true)
  labelStatus.value = "Keyboard focus · 0ms"
}

function onLabelBlur() {
  labelPointerSuppressed.value = false
  cancelTimer(labelOpenTimer)
  activeLabelId.value = null
  labelStatus.value = "Cold · 500ms delay"
}

function onLabelPress() {
  labelPointerSuppressed.value = true
  cancelTimer(labelOpenTimer)
  activeLabelId.value = null
  labelStatus.value = "Pressed · hidden until leave"
}

// Card tier (700ms open, 300ms close grace + 8px invisible ::before bridge + Copy package button)
const hoverCardOpen = ref(false)
const hoverCardCopied = ref(false)
let cardOpenTimer: ReturnType<typeof setTimeout> | undefined
let cardCloseTimer: ReturnType<typeof setTimeout> | undefined
let cardCopyTimer: ReturnType<typeof setTimeout> | undefined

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

async function copyHoverCardPackage() {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText)
      await navigator.clipboard.writeText("@ayingott/theme")
  }
  catch {
    // Non-blocking fallback when clipboard permission is unavailable
  }
  hoverCardCopied.value = true
  cancelTimer(cardCopyTimer)
  cardCopyTimer = schedule(1300, () => {
    hoverCardCopied.value = false
  })
}

// Preview tier (900ms open, 400ms close grace, true floating overlay)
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
const lastPreviewId = ref<string>("motion-spec")
let previewOpenTimer: ReturnType<typeof setTimeout> | undefined
let previewCloseTimer: ReturnType<typeof setTimeout> | undefined

function onPreviewEnter(id: string) {
  cancelTimer(previewCloseTimer)
  cancelTimer(previewOpenTimer)
  const delay = reducedMotionActive.value ? 0 : Math.round(900 * playbackScale.value)
  previewOpenTimer = schedule(delay, () => {
    lastPreviewId.value = id
    activePreviewId.value = id
  })
}

function onPreviewContainerLeave() {
  cancelTimer(previewOpenTimer)
  cancelTimer(previewCloseTimer)
  const delay = reducedMotionActive.value ? 0 : Math.round(400 * playbackScale.value)
  previewCloseTimer = schedule(delay, () => {
    activePreviewId.value = null
  })
}

function onPreviewCardEnter() {
  cancelTimer(previewCloseTimer)
}

function togglePreviewRow(id: string) {
  cancelTimer(previewOpenTimer)
  cancelTimer(previewCloseTimer)
  if (activePreviewId.value === id) {
    activePreviewId.value = null
  }
  else {
    lastPreviewId.value = id
    activePreviewId.value = id
  }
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

const displayedPreviewItem = computed(() =>
  previewRows.find(row => row.id === (activePreviewId.value ?? lastPreviewId.value)) ?? previewRows[0],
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
  if (fieldError.value && isFieldValid.value)
    fieldError.value = false
}

function triggerValidateSmooth() {
  cancelTimer(nudgeTimer)
  fieldNudging.value = false
  if (isFieldValid.value)
    fieldValue.value = "Invalid Slug!"
  fieldError.value = true
}

function triggerSubmitInvalidNudge() {
  cancelTimer(nudgeTimer)
  if (isFieldValid.value)
    fieldValue.value = "Invalid Slug!"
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
// 4. List Insert / Remove (<= 520ms, zero end-frame gap jump)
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
  const sample = extraItems[(nextListId - 1) % extraItems.length] ?? extraItems[0]!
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
  const totalMs = Math.round(380 * playbackScale.value)
  schedule(totalMs, () => {
    listItems.value = listItems.value.filter(item => item.id !== id)
  })
}

function resetListItems() {
  listItems.value = seedItems.map(item => ({ id: nextListId++, ...item, state: "idle" }))
}

// ---------------------------------------------------------------------------
// 5. View Switch (Left vertical nav + fixed stacked viewport, 260ms · 6px)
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
    body: "View transitions bind opacity and transform to --motion-duration-surface (260ms) instead of --transition-motion (340ms), keeping tab navigation crisp.",
    metric: "260ms · 6px",
  },
  {
    id: "tokens",
    label: "Tokens",
    heading: "Asymmetric opacity-only exit",
    body: "The outgoing pane fades purely on opacity in --motion-duration-exit (120ms) with zero translation so cross-fading text stays grounded.",
    metric: "120ms · 0px",
  },
  {
    id: "specs",
    label: "Specs",
    heading: "Stable container height",
    body: "Both panes share a fixed grid cell so switching views never shifts surrounding content or scrollbars.",
    metric: "Reduced · 0px",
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
// 6. Drag & Drop Reorder (1:1 pointer track + keyboard FLIP + Demo reorder)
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
const dndDemoRunning = ref(false)
const dndDemoLifted = ref(false)
const dragStatus = ref("Drag a row, use ↑ / ↓, or run Demo reorder")

const flipShifts = ref<Record<string, number>>({})
const flipSnapping = ref(false)

function measureRowStride(): number {
  const container = dndListEl.value
  if (!container)
    return 64
  const rows = container.querySelectorAll<HTMLElement>("[data-dnd-item]")
  const row0 = rows[0]
  const row1 = rows[1]
  if (row0 && row1) {
    const r0 = row0.getBoundingClientRect()
    const r1 = row1.getBoundingClientRect()
    const stride = r1.top - r0.top
    if (stride > 0)
      return stride
  }
  if (row0)
    return row0.getBoundingClientRect().height + 8
  return 64
}

function startPointerDrag(index: number, event: PointerEvent) {
  if (dndDemoRunning.value)
    return
  if ((event.target as HTMLElement | null)?.closest("button"))
    return
  if (event.button !== 0 && event.pointerType === "mouse")
    return
  const activeItem = dndItems.value[index]
  if (!activeItem)
    return

  const rowEl = event.currentTarget as HTMLElement | null
  dragStride.value = measureRowStride()
  dragIndex.value = index
  targetIndex.value = index
  dragOffsetY.value = 0
  dragStartClientY.value = event.clientY
  dragPointerId.value = event.pointerId
  dragStatus.value = `Dragging "${activeItem.label}" (1:1 pointer track)`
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
    if (removed) {
      next.splice(to, 0, removed)
      dndItems.value = next
      dragStatus.value = `Moved "${removed.label}" to position ${to + 1}`
    }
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
  if (dndDemoRunning.value)
    return
  const nextIndex = index + delta
  if (nextIndex < 0 || nextIndex >= dndItems.value.length)
    return

  const stride = measureRowStride()
  const moving = dndItems.value[index]
  const displaced = dndItems.value[nextIndex]
  if (!moving || !displaced)
    return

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

function runDndDemo() {
  if (dndDemoRunning.value || dragIndex.value !== null || dndItems.value.length < 3)
    return
  const moved = dndItems.value[0]
  if (!moved)
    return
  if (reducedMotionActive.value) {
    const next = [...dndItems.value]
    const [first] = next.splice(0, 1)
    if (first) {
      next.splice(2, 0, first)
      dndItems.value = next
      dragStatus.value = `Demo moved "${moved.label}" to position 3`
    }
    return
  }

  const stride = measureRowStride()
  dragStride.value = stride
  dndDemoRunning.value = true
  dndDemoLifted.value = true
  dragIndex.value = 0
  targetIndex.value = 0
  dragOffsetY.value = -3
  dragStatus.value = `Demo: lifting "${moved.label}"…`

  const s = effectiveScale.value
  schedule(Math.round(220 * s), () => {
    targetIndex.value = 1
    dragOffsetY.value = stride
  })
  schedule(Math.round(500 * s), () => {
    targetIndex.value = 2
    dragOffsetY.value = stride * 2
  })
  schedule(Math.round(800 * s), () => {
    dndDemoLifted.value = false
  })
  schedule(Math.round(1060 * s), () => {
    const next = [...dndItems.value]
    const [first] = next.splice(0, 1)
    if (first) {
      next.splice(2, 0, first)
      dndItems.value = next
    }
    dragIndex.value = null
    targetIndex.value = null
    dragOffsetY.value = 0
    dndDemoRunning.value = false
    dragStatus.value = `Demo settled "${moved.label}" at position 3`
  })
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
  loading: `/* Choose per scenario: top progress bar (route/refresh) OR flat skeleton (first load). */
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
@keyframes skeleton-breathe {
  0%, 100% { background-color: var(--surface-subtle); }
  50% { background-color: var(--surface-muted); }
}
.skeleton {
  background-color: var(--surface-subtle);
  border-radius: var(--radius-sm);
  animation: skeleton-breathe 1.6s var(--ease-standard) infinite;
}
.loaded-content {
  animation: ayingott-fade-in var(--motion-duration-enter) var(--ease-out-soft) both;
}
@media (prefers-reduced-motion: reduce) {
  .skeleton, .loaded-content { animation: none; }
  .top-progress-bar { transition-duration: var(--duration-instant); }
  .top-progress-bar[data-state="indeterminate"] {
    animation: none;
    transform: scaleX(1);
  }
}`,
  hoverIntent: `.hover-label {
  position: absolute;
  z-index: var(--z-tooltip);
  background: var(--text-primary);
  color: var(--text-inverse);
  opacity: 0;
  pointer-events: none;
  transform: translateY(2px);
  transition:
    opacity var(--motion-duration-feedback) var(--ease-in-soft),
    transform var(--motion-duration-feedback) var(--ease-out-soft);
}
.hover-label[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
}
.hover-card {
  position: absolute;
  z-index: var(--z-popover);
  opacity: 0;
  pointer-events: none;
  transform: translateY(-4px);
  transition:
    opacity var(--motion-duration-exit) var(--ease-in-soft),
    transform var(--motion-duration-exit) var(--ease-in-soft);
}
.hover-card::before {
  content: "";
  position: absolute;
  left: 0; right: 0; top: -10px; height: 10px;
}
.hover-card[data-state="open"] {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-out-soft),
    transform var(--motion-duration-surface) var(--ease-out-soft);
}
@media (prefers-reduced-motion: reduce) {
  .hover-label, .hover-label[data-state="open"],
  .hover-card, .hover-card[data-state="open"] {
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
  transform: translateY(-3px);
  color: var(--status-danger-fg);
  transition:
    opacity var(--motion-duration-exit) var(--ease-in-soft),
    transform var(--motion-duration-exit) var(--ease-in-soft);
}
.field-error-region[data-open="true"] .field-error-inner {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-out-soft),
    transform var(--motion-duration-surface) var(--ease-out-soft);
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
    transform: none;
  }
  .field-input[data-submit-error="true"] { animation: none; }
}`,
  listCrud: `.list-stack {
  display: grid;
  gap: 0;
}
.list-row {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows var(--motion-duration-surface) var(--ease-out-soft);
}
.list-row-content {
  overflow: hidden;
  padding-bottom: var(--spacing-2);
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
  opacity: 0;
  transition:
    transform var(--motion-duration-surface) var(--ease-out-soft),
    opacity var(--motion-duration-feedback) var(--ease-standard);
}
.sortable-drop-slot[data-visible="true"] {
  opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
  .sortable-item,
  .sortable-item[data-dragging="true"],
  .sortable-item-body,
  .sortable-drop-slot {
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
    <!-- 1. Loading & Skeleton (two independent loading zones) -->
    <article class="mpd-card" data-pattern-demo="loading">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">1. Loading &amp; skeleton</h3>
          <p class="mpd-desc">
            Two independent loading patterns — choose per scenario instead of pairing them. Use the top <code>2px</code> line for route/refresh over live content, or the flat skeleton for first-load space reservation.
          </p>
        </div>
        <span class="mpd-tag" translate="no">1.6s / 340ms</span>
      </div>

      <div class="mpd-stage mpd-loading-zones">
        <!-- Zone A: Top progress bar (route / refresh over live content) -->
        <section class="mpd-loading-zone" data-loading-zone="progress" aria-label="Top progress bar pattern">
          <div class="mpd-zone-head">
            <strong class="mpd-tier-name">Top progress bar</strong>
            <span class="mpd-tier-meta" translate="no">Route / refresh</span>
          </div>

          <div class="mpd-toolbar">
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
              v-if="progressMode === 'indeterminate'"
              type="button"
              class="mpd-btn mpd-btn--compact"
              :aria-pressed="progressActive"
              data-progress-toggle
              @click="toggleProgressActive"
            >
              {{ progressActive ? "Active: On" : "Active: Off" }}
            </button>

            <button
              v-else
              type="button"
              class="mpd-btn mpd-btn--compact"
              data-progress-step
              @click="stepProgress"
            >
              +25% ({{ Math.round(determinateProgress * 100) }}%)
            </button>
          </div>

          <div class="mpd-loading-shell">
            <div
              class="mpd-progress-track"
              role="progressbar"
              :aria-label="progressMode === 'indeterminate' ? 'Route transition progress' : 'Determinate progress'"
              :aria-valuenow="progressMode === 'determinate' && progressActive ? Math.round(determinateProgress * 100) : undefined"
              :aria-valuemin="progressMode === 'determinate' ? 0 : undefined"
              :aria-valuemax="progressMode === 'determinate' ? 100 : undefined"
            >
              <div
                class="mpd-progress-bar"
                :data-state="progressActive ? progressMode : 'idle'"
                :style="{ '--mpd-progress': String(progressActive ? determinateProgress : 0) }"
                data-progress-bar
              />
            </div>

            <div class="mpd-progress-body" data-progress-static-content>
              <strong class="mpd-loaded-title">Live document stays readable</strong>
              <p class="mpd-loaded-copy">
                The <code>2px</code> <code>--text-accent</code> line signals background navigation without replacing existing content. Reduced motion renders a static <code>100%</code> bar.
              </p>
            </div>
          </div>
        </section>

        <!-- Zone B: Flat paper skeleton (first-load content placeholder) -->
        <section class="mpd-loading-zone" data-loading-zone="skeleton" aria-label="Flat paper skeleton pattern">
          <div class="mpd-zone-head">
            <div class="min-w-0">
              <strong class="mpd-tier-name">Flat paper skeleton</strong>
              <span class="mpd-tier-meta" translate="no">First-load placeholder</span>
            </div>
            <button
              type="button"
              class="mpd-btn mpd-btn--primary mpd-btn--compact"
              :aria-pressed="isLoading"
              data-skeleton-toggle
              @click="toggleLoading"
            >
              {{ isLoading ? "Loading: On" : "Loading: Off" }}
            </button>
          </div>

          <div class="mpd-loading-shell">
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
                Arrives via <code>340ms</code> <code>--ease-out-soft</code> fade takeover with zero gradient shimmer; reduced motion stops the <code>1.6s</code> breathing loop.
              </p>
            </div>
          </div>
        </section>
      </div>

      <MotionRecipeDisclosure id="pattern-loading" :recipe="recipes.loading" />
    </article>

    <!-- 2. Hover Intent Tiers (true floating popups — opacity: 0 when closed) -->
    <article class="mpd-card mpd-card--hover" data-pattern-demo="hover-intent" @keydown="onHoverTiersKeydown">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">2. Hover intent tiers</h3>
          <p class="mpd-desc">
            True floating popups (<code>opacity: 0</code> when closed): inverted Label glides in-place across <code>400ms</code> warm groups; HoverCard bridges an <code>8px</code> gap; Preview waits <code>900ms</code>.
          </p>
        </div>
        <span class="mpd-tag" translate="no">500 / 700 / 900ms</span>
      </div>

      <div class="mpd-stage mpd-hover-grid">
        <!-- Tier 1: Label (inverted bubble gliding above active button) -->
        <div class="mpd-tier" data-hover-tier="label">
          <div class="mpd-tier-head">
            <strong class="mpd-tier-name">Label (500ms · 400ms warm)</strong>
            <span class="mpd-tier-meta" translate="no">{{ labelStatus }}</span>
          </div>

          <div
            ref="labelToolbarEl"
            class="mpd-label-toolbar"
            role="toolbar"
            aria-label="Label hover intent toolbar"
            @pointerleave="onLabelToolbarLeave"
          >
            <span
              ref="labelBubbleEl"
              id="hover-tier-tooltip"
              role="tooltip"
              class="mpd-hover-label"
              :class="{ 'is-snap': labelBubbleSnap }"
              :data-state="activeLabelId ? 'open' : 'closed'"
              :style="{ '--tip-x': `${labelBubbleX}px` }"
              data-hover-label-popup
            >
              {{ lastLabelText }}
            </span>

            <button
              v-for="tool in labelTools"
              :key="tool.id"
              type="button"
              class="mpd-btn mpd-btn--icon"
              :aria-describedby="activeLabelId === tool.id ? 'hover-tier-tooltip' : undefined"
              :data-label-tool="tool.id"
              @pointerenter="onLabelEnter(tool.id)"
              @focus="onLabelFocus(tool.id, $event)"
              @blur="onLabelBlur"
              @pointerdown="onLabelPress"
            >
              {{ tool.short }}
            </button>
          </div>
        </div>

        <!-- Tier 2: HoverCard (700ms / 300ms grace / 8px ::before bridge + Copy package) -->
        <div class="mpd-tier" data-hover-tier="card">
          <div class="mpd-tier-head">
            <strong class="mpd-tier-name">Card (700ms · 300ms bridge)</strong>
            <span class="mpd-tier-meta" translate="no">click or dwell</span>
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

            <div
              id="hover-tier-card"
              class="mpd-hover-card"
              :data-state="hoverCardOpen ? 'open' : 'closed'"
              :aria-hidden="!hoverCardOpen"
              :inert="!hoverCardOpen"
              data-hover-card-popup
            >
              <strong class="mpd-hover-card-title">@ayingott/theme</strong>
              <p class="mpd-hover-card-copy">
                Zero-JS Tailwind v4 tokens. Cross the <code>8px</code> bridge to copy without dropping focus.
              </p>
              <button
                type="button"
                class="mpd-btn mpd-btn--compact mpd-hc-copy-btn"
                :data-copied="hoverCardCopied ? 'true' : 'false'"
                data-hover-card-copy
                @click="copyHoverCardPackage"
              >
                {{ hoverCardCopied ? "✓ Copied" : "Copy package" }}
              </button>
            </div>
          </div>
        </div>

        <!-- Tier 3: Preview (900ms dwell, floating overlay) -->
        <div
          class="mpd-tier mpd-tier--preview"
          data-hover-tier="preview"
          @pointerleave="onPreviewContainerLeave"
        >
          <div class="mpd-tier-head">
            <strong class="mpd-tier-name">Preview (900ms dwell)</strong>
            <span class="mpd-tier-meta" translate="no">pass-through safe</span>
          </div>

          <div class="mpd-preview-anchor">
            <div class="mpd-preview-list">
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
              :data-state="activePreviewId ? 'open' : 'closed'"
              :aria-hidden="!activePreviewId"
              data-hover-preview-popup
              @pointerenter="onPreviewCardEnter"
            >
              <strong class="mpd-hover-card-title" translate="no">{{ displayedPreviewItem.title }}</strong>
              <p class="mpd-hover-card-copy">{{ displayedPreviewItem.summary }}</p>
            </div>
          </div>
        </div>

        <!-- Compact 3-row headless mapping micro-list -->
        <div class="mpd-mapping">
          <p class="mpd-mapping-note">
            <strong>Timers owned by consumer / headless library</strong>; CSS owns entry &amp; exit:
          </p>
          <ul class="mpd-mapping-list">
            <li><strong>Label</strong>: Radix/Reka <code>TooltipProvider</code> <code>500 / 400ms</code> · Floating UI <code>useDelayGroup</code></li>
            <li><strong>Card</strong>: Radix/Reka <code>HoverCard</code> <code>700 / 300ms</code> · Floating UI <code>safePolygon()</code></li>
            <li><strong>Preview</strong>: Radix/Reka <code>HoverCard</code> <code>900 / 400ms</code> · Floating UI <code>safePolygon()</code></li>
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
            Default expands inline error via <code>grid-template-rows</code> (<code>340ms</code> + <code>-3px → 0</code> settle). Optional submit-only <code>±3px</code> horizontal nudge is disabled in reduced motion.
          </p>
        </div>
        <span class="mpd-tag" translate="no">340ms / ±3px</span>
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
          <button type="button" class="mpd-btn mpd-btn--primary" data-form-validate @click="triggerValidateSmooth">
            Validate (expand)
          </button>
          <button type="button" class="mpd-btn" data-form-submit-invalid @click="triggerSubmitInvalidNudge">
            Submit invalid (±3px)
          </button>
          <button type="button" class="mpd-btn" data-form-reset @click="resetFormDemo">
            Reset
          </button>
        </div>
      </div>

      <MotionRecipeDisclosure id="pattern-form-validation" :recipe="recipes.formValidation" />
    </article>

    <!-- 4. List Insert / Remove (zero 8px jump via inner padding-bottom) -->
    <article class="mpd-card" data-pattern-demo="list-crud">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">4. List insert / remove</h3>
          <p class="mpd-desc">
            Insert overlaps <code>260ms</code> expand + delayed fade (<code>380ms ≤ 520ms</code>); remove fades in <code>120ms</code> then collapses inner spacing with row height so DOM unmount never jumps.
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

    <!-- 5. View Switch (left compact vertical nav + fixed stacked right viewport) -->
    <article class="mpd-card" data-pattern-demo="view-switch">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">5. View / content switch</h3>
          <p class="mpd-desc">
            Left vertical view switcher paired with a fixed-height viewport: incoming pane uses <code>260ms</code> + <code>6px</code> rise (not <code>--transition-motion</code>); outgoing fades opacity-only in <code>120ms</code>.
          </p>
        </div>
        <span class="mpd-tag" translate="no">260ms · 6px</span>
      </div>

      <div class="mpd-stage mpd-view-shell">
        <nav class="mpd-view-nav" role="tablist" aria-orientation="vertical" aria-label="View switch demo tabs">
          <button
            v-for="tab in viewTabs"
            :key="tab.id"
            type="button"
            role="tab"
            class="mpd-view-nav-btn"
            :class="{ 'is-active': activeViewId === tab.id }"
            :aria-selected="activeViewId === tab.id"
            :aria-controls="`view-pane-${tab.id}`"
            :data-view-tab="tab.id"
            @click="selectViewTab(tab.id)"
          >
            {{ tab.label }}
          </button>
        </nav>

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

    <!-- 6. Drag & Drop Reorder (1:1 pointer + keyboard ↑/↓ FLIP + Demo reorder) -->
    <article class="mpd-card" data-pattern-demo="drag-drop">
      <div class="mpd-head">
        <div class="min-w-0">
          <h3 class="mpd-title">6. Drag &amp; drop reorder</h3>
          <p class="mpd-desc">
            Dragged row tracks <code>1:1</code> while siblings yield via interruptible <code>260ms</code> transitions (no keyframes). Try pointer drag, <code>↑ / ↓</code> keys, or one-click auto demo.
          </p>
        </div>
        <button
          type="button"
          class="mpd-btn mpd-btn--compact"
          :disabled="dndDemoRunning"
          data-dnd-demo
          @click="runDndDemo"
        >
          {{ dndDemoRunning ? "Running…" : "Demo reorder" }}
        </button>
      </div>

      <div class="mpd-stage mpd-dnd-stage">
        <p class="mpd-dnd-status" role="status" aria-live="polite" data-dnd-status>
          {{ dragStatus }}
        </p>

        <div ref="dndListEl" class="mpd-dnd-list" data-dnd-list>
          <div
            class="mpd-dnd-slot"
            :data-visible="dragIndex !== null && targetIndex !== null ? 'true' : 'false'"
            :style="{
              '--dnd-slot-y': `${(targetIndex ?? 0) * dragStride}px`,
              '--dnd-slot-h': `${Math.max(48, dragStride - 8)}px`,
            }"
            aria-hidden="true"
            data-dnd-slot
          />

          <div
            v-for="(item, index) in dndItems"
            :key="item.id"
            class="mpd-dnd-item"
            :data-dnd-item="item.id"
            :data-dragging="(dragIndex === index && (!dndDemoRunning || dndDemoLifted)) ? 'true' : 'false'"
            :data-demo-glide="dndDemoRunning && dragIndex === index ? 'true' : 'false'"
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
                  :disabled="index === 0 || dndDemoRunning"
                  :aria-label="`Move ${item.label} up`"
                  :data-dnd-up="item.id"
                  @click="moveDndItem(index, -1)"
                >
                  ↑
                </button>
                <button
                  type="button"
                  class="mpd-btn mpd-btn--icon"
                  :disabled="index === dndItems.length - 1 || dndDemoRunning"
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
  grid-template-columns: 1fr;
  gap: var(--spacing-4);
  margin-block: var(--spacing-4) var(--spacing-6);
  min-width: 0;
}

@media (min-width: 960px) {
  .mpd-root {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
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

.mpd-card--hover:has([data-state="open"]) {
  z-index: 30;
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
  padding: var(--spacing-3);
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
  padding: 2px;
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
  padding-inline: var(--spacing-2-5);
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
.mpd-view-nav-btn:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

/* ---------------------------------------------------------------------------
   1. Loading & Skeleton (two independent zones)
   --------------------------------------------------------------------------- */
.mpd-loading-zones {
  display: grid;
  gap: var(--spacing-3);
}

.mpd-loading-zone {
  display: grid;
  gap: var(--spacing-2);
  min-width: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-panel);
}

.mpd-zone-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
}

.mpd-zone-head > div {
  display: grid;
  gap: 2px;
}

.mpd-loading-shell {
  display: grid;
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  overflow: hidden;
}

.mpd-progress-body {
  display: grid;
  gap: var(--spacing-1);
  padding: var(--spacing-3);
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

@keyframes mpd-loaded-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.mpd-skeleton-body,
.mpd-loaded-body {
  display: grid;
  gap: var(--spacing-2);
  padding: var(--spacing-3);
  min-height: 6.25rem;
}

.mpd-loaded-body {
  animation-name: mpd-loaded-fade;
  animation-duration: calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  animation-timing-function: var(--ease-out-soft);
  animation-fill-mode: both;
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
   2. Hover Intent Tiers (true floating overlays: opacity 0 when closed)
   --------------------------------------------------------------------------- */
.mpd-hover-grid {
  display: grid;
  gap: var(--spacing-2);
}

.mpd-tier {
  position: relative;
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
  gap: var(--spacing-1);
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
  position: relative;
  display: inline-flex;
  flex-wrap: wrap;
  gap: var(--spacing-1);
  padding: var(--spacing-1);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
  justify-self: start;
}

.mpd-hover-label {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  z-index: var(--z-tooltip);
  padding: var(--spacing-1) var(--spacing-2-5);
  border-radius: var(--radius-sm);
  background: var(--text-primary);
  color: var(--text-inverse);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transform: translate3d(var(--tip-x, 0px), 2px, 0);
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft), var(--ease-out-soft);
}

.mpd-hover-label.is-snap {
  transition-duration: 0s !important;
}

.mpd-hover-label[data-state="open"] {
  opacity: 1;
  transform: translate3d(var(--tip-x, 0px), 0, 0);
  transition-timing-function: var(--ease-out-soft), var(--ease-out-soft);
}

.mpd-card-anchor {
  position: relative;
  display: inline-block;
  justify-self: start;
}

.mpd-hover-card {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: var(--z-popover);
  width: min(16.5rem, calc(100vw - 6rem));
  display: grid;
  gap: var(--spacing-2);
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  opacity: 0;
  transform: translateY(-4px);
  pointer-events: none;
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

/* Invisible 8px hover bridge covering the gap between trigger and card */
.mpd-hover-card::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: -10px;
  height: 10px;
}

.mpd-hover-card[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mpd-hc-copy-btn {
  justify-self: start;
}

.mpd-hc-copy-btn[data-copied="true"] {
  border-color: var(--status-success-border);
  background: var(--status-success-bg);
  color: var(--status-success-fg);
}

.mpd-hover-card-title {
  display: block;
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

.mpd-preview-anchor {
  position: relative;
}

.mpd-preview-list {
  display: grid;
  gap: var(--spacing-1-5);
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
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: var(--z-popover);
  display: grid;
  gap: var(--spacing-1);
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  opacity: 0;
  transform: translateY(6px);
  pointer-events: none;
  transition-property: opacity, transform;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mpd-hover-preview::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: -10px;
  height: 10px;
}

.mpd-hover-preview[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard), var(--ease-out-soft);
}

.mpd-mapping {
  display: grid;
  gap: var(--spacing-1);
  padding: var(--spacing-2) var(--spacing-3);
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
  transform: translateY(-3px);
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-exit) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
}

.mpd-error-region[data-open="true"] .mpd-error-inner {
  opacity: 1;
  transform: translateY(0);
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mpd-error-copy {
  margin: 0;
  padding-top: var(--spacing-1);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--status-danger-fg);
}

/* ---------------------------------------------------------------------------
   4. List Insert / Remove (gap: 0, inner padding-bottom collapses cleanly)
   --------------------------------------------------------------------------- */
.mpd-list-stage {
  display: grid;
  gap: var(--spacing-3);
}

.mpd-list {
  display: grid;
  gap: 0;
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
  padding-bottom: var(--spacing-2);
  opacity: 1;
  transform: translateY(0);
  transition-property: opacity, transform;
  transition-duration: calc(var(--motion-duration-surface) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard), var(--ease-out-soft);
  transition-delay: calc(var(--duration-fast) * var(--mp-scale, 1));
}

.mpd-list-row:last-child .mpd-list-row-content {
  padding-bottom: 0;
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
  gap: var(--spacing-1-5);
}

.mpd-list-title {
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.mpd-list-badge {
  padding: 0 var(--spacing-1-5);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
}

/* ---------------------------------------------------------------------------
   5. View Switch (Left vertical nav + fixed stacked right viewport)
   --------------------------------------------------------------------------- */
.mpd-view-shell {
  display: grid;
  grid-template-columns: 6.75rem minmax(0, 1fr);
  gap: var(--spacing-3);
  align-items: start;
}

@media (max-width: 479px) {
  .mpd-view-shell {
    grid-template-columns: 1fr;
  }
}

.mpd-view-nav {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
}

.mpd-view-nav-btn {
  display: inline-flex;
  align-items: center;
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
  font-weight: var(--font-weight-medium);
  text-align: left;
  cursor: pointer;
  touch-action: manipulation;
  transition-property: color, background-color, border-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

@media (hover: hover) {
  .mpd-view-nav-btn:hover {
    background: var(--surface-subtle);
    color: var(--text-primary);
  }
}

.mpd-view-nav-btn.is-active {
  background: var(--accent-soft);
  border-color: var(--border-subtle);
  color: var(--text-accent);
  font-weight: var(--font-weight-semibold);
}

.mpd-view-viewport {
  display: grid;
  min-height: 9rem;
  min-width: 0;
}

.mpd-view-pane {
  grid-area: 1 / 1;
  display: grid;
  align-content: start;
  gap: var(--spacing-2);
  padding: var(--spacing-3);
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
  gap: var(--spacing-1);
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
   6. Drag & Drop Reorder (1:1 pointer + keyboard FLIP + Demo reorder)
   --------------------------------------------------------------------------- */
.mpd-dnd-stage {
  display: grid;
  gap: var(--spacing-2);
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
  opacity: 0;
  pointer-events: none;
  transition-property: transform, opacity;
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft), var(--ease-standard);
}

.mpd-dnd-slot[data-visible="true"] {
  opacity: 1;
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

/* Auto-demo glides smoothly at 260ms while keeping pointer drags strictly 1:1 */
.mpd-dnd-item[data-demo-glide="true"] {
  transition-property: transform, box-shadow, border-color;
  transition-duration:
    calc(var(--motion-duration-surface) * var(--mp-scale, 1)),
    calc(var(--motion-duration-feedback) * var(--mp-scale, 1)),
    calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft), var(--ease-standard), var(--ease-standard);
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
  flex: 1 1 6rem;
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
  .mpd-view-nav-btn,
  .mpd-view-pane,
  .mpd-view-pane[data-state="active"],
  .mpd-view-pane[data-state="leaving"],
  .mpd-dnd-slot,
  .mpd-dnd-item,
  .mpd-dnd-item[data-dragging="true"],
  .mpd-dnd-item[data-demo-glide="true"],
  .mpd-dnd-body {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }

  .mpd-skeleton,
  .mpd-loaded-body,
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
  .mpd-error-inner,
  .mpd-error-region[data-open="true"] .mpd-error-inner,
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
