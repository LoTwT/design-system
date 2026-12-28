import { nextTick, ref } from "vue"

export type PlaybackScale = 1 | 0.75 | 2 | 4
export type MotionTabId = "tokens" | "micro" | "patterns"

export const playbackScale = ref<PlaybackScale>(1)
export const reducedMotionActive = ref(false)
export const activeMotionTab = ref<MotionTabId>("tokens")

let subscriberCount = 0
let mediaQuery: MediaQueryList | undefined
let hashSubscriberCount = 0

function handleMediaChange(event: MediaQueryListEvent) {
  reducedMotionActive.value = event.matches
  if (event.matches)
    playbackScale.value = 1
}

export function subscribeReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function")
    return () => {}

  if (subscriberCount === 0) {
    playbackScale.value = 1
    mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    reducedMotionActive.value = mediaQuery.matches
    mediaQuery.addEventListener("change", handleMediaChange)
  }
  subscriberCount += 1

  return () => {
    subscriberCount = Math.max(0, subscriberCount - 1)
    if (subscriberCount === 0) {
      mediaQuery?.removeEventListener("change", handleMediaChange)
      mediaQuery = undefined
      playbackScale.value = 1
    }
  }
}

export function setPlaybackScale(scale: PlaybackScale) {
  if (reducedMotionActive.value)
    return
  playbackScale.value = scale
}

export function setActiveMotionTab(tab: MotionTabId) {
  activeMotionTab.value = tab
}

export function resolveMotionTabFromHash(rawHash: string): MotionTabId | null {
  const normalized = rawHash.replace(/^#/, "").trim().toLowerCase()
  if (!normalized)
    return null
  if (
    normalized === "micro"
    || normalized === "micro-interactions-overlays"
    || normalized.startsWith("micro-")
  ) {
    return "micro"
  }
  if (
    normalized === "patterns"
    || normalized === "component-motion-patterns"
    || normalized.startsWith("pattern-")
  ) {
    return "patterns"
  }
  if (
    normalized === "tokens"
    || normalized === "physical-durations"
    || normalized === "semantic-duration-roles"
    || normalized === "easing-curves"
    || normalized === "composite-transitions-named-animations"
    || normalized === "guardrails-reduced-motion"
  ) {
    return "tokens"
  }
  return null
}

function syncTabAndScroll(hash: string, scrollIntoView: boolean) {
  const matched = resolveMotionTabFromHash(hash)
  if (!matched)
    return
  activeMotionTab.value = matched
  if (!scrollIntoView || typeof document === "undefined")
    return
  const id = hash.replace(/^#/, "")
  if (!id)
    return
  nextTick(() => {
    const target = document.getElementById(id)
    if (target)
      target.scrollIntoView({ behavior: "auto", block: "start" })
  })
}

function handleHashChange() {
  if (typeof window === "undefined")
    return
  syncTabAndScroll(window.location.hash, true)
}

function handleOutlineClick(event: MouseEvent) {
  const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>("a[href^='#']")
  if (!anchor)
    return
  const href = anchor.getAttribute("href") ?? ""
  const matched = resolveMotionTabFromHash(href)
  if (matched)
    syncTabAndScroll(href, true)
}

export function subscribeMotionTabHash() {
  if (typeof window === "undefined")
    return () => {}

  if (hashSubscriberCount === 0) {
    const initial = resolveMotionTabFromHash(window.location.hash)
    activeMotionTab.value = initial ?? "tokens"
    if (initial)
      syncTabAndScroll(window.location.hash, false)
    window.addEventListener("hashchange", handleHashChange)
    document.addEventListener("click", handleOutlineClick, true)
  }
  hashSubscriberCount += 1

  return () => {
    hashSubscriberCount = Math.max(0, hashSubscriberCount - 1)
    if (hashSubscriberCount === 0) {
      window.removeEventListener("hashchange", handleHashChange)
      document.removeEventListener("click", handleOutlineClick, true)
      activeMotionTab.value = "tokens"
    }
  }
}

export function formatScaledDuration(ms: number, scale: number): string {
  if (scale === 1 || ms === 0)
    return `${ms}ms`
  const scaled = Math.round(ms * scale)
  return `${ms}ms → ${scaled}ms`
}
