import { ref } from "vue"

export type PlaybackScale = 1 | 0.75 | 2 | 4 | 10

export const playbackScale = ref<PlaybackScale>(1)
export const reducedMotionActive = ref(false)

let subscriberCount = 0
let mediaQuery: MediaQueryList | undefined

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

export function formatScaledDuration(ms: number, scale: number): string {
  if (scale === 1 || ms === 0)
    return `${ms}ms`
  const scaled = Math.round(ms * scale)
  return `${ms}ms → ${scaled}ms`
}
