import { nextTick, onBeforeUnmount, onMounted } from "vue"

const STORAGE_KEY = "ayingott-appearance"
const THEME_TRANSITION_ATTR = "data-theme-transition"
const DEFAULT_TRANSITION_DURATION_MS = 420
const MAX_TRANSITION_DURATION_MS = 520
const DEFAULT_TRANSITION_EASING = "cubic-bezier(0.05, 0.7, 0.1, 1)"

let activeTransitionId = 0

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function parseCssDurationMs(raw: string): number | null {
  const value = raw.trim()
  if (!value)
    return null
  const msMatch = value.match(/^((?:\d+(?:\.\d+)?|\.\d+))ms$/i)
  if (msMatch) {
    const ms = Number.parseFloat(msMatch[1]!)
    return Number.isFinite(ms) && ms > 0 ? ms : null
  }
  const sMatch = value.match(/^((?:\d+(?:\.\d+)?|\.\d+))s$/i)
  if (sMatch) {
    const ms = Number.parseFloat(sMatch[1]!) * 1000
    return Number.isFinite(ms) && ms > 0 ? ms : null
  }
  return null
}

function readTransitionTiming(): { duration: number, easing: string } {
  const style = window.getComputedStyle(document.documentElement)
  const parsedDuration
    = parseCssDurationMs(style.getPropertyValue("--motion-duration-layout"))
      ?? parseCssDurationMs(style.getPropertyValue("--motion-duration-enter"))
  const duration
    = parsedDuration !== null
      ? Math.min(parsedDuration, MAX_TRANSITION_DURATION_MS)
      : DEFAULT_TRANSITION_DURATION_MS
  const easing = style.getPropertyValue("--ease-emphasized").trim() || DEFAULT_TRANSITION_EASING
  return { duration, easing }
}

function resolveElementCenter(el: Element | null | undefined): { x: number, y: number } | null {
  if (!el || typeof el.getBoundingClientRect !== "function")
    return null
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 && rect.height <= 0)
    return null
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  }
}

function resolveTransitionOrigin(event?: MouseEvent): { x: number, y: number } {
  // Real pointer clicks carry detail > 0 or non-zero client coordinates; keyboard Enter/Space
  // on <button> synthesizes a click with detail === 0 and (0, 0) coordinates.
  const hasPointerCoords
    = event != null
      && Number.isFinite(event.clientX)
      && Number.isFinite(event.clientY)
      && (event.detail > 0 || event.clientX !== 0 || event.clientY !== 0)

  if (hasPointerCoords) {
    return { x: event.clientX, y: event.clientY }
  }

  const targetButton
    = (event?.currentTarget instanceof Element ? event.currentTarget : null)
      ?? (event?.target instanceof Element ? event.target.closest("button") : null)
      ?? document.querySelector("[data-appearance-toggle]")

  const center = resolveElementCenter(targetButton)
  if (center)
    return center

  return {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  }
}

export function useAppearance() {
  const isDark = useState<boolean>("ayingott-appearance-dark", () => false)

  function syncFromDom() {
    if (typeof document === "undefined")
      return
    isDark.value = document.documentElement.classList.contains("dark")
  }

  function setDark(next: boolean) {
    isDark.value = next
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", next)
    }
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light")
    }
    catch {
      // Ignore storage access failures in restricted browsing modes.
    }
  }

  function toggle(event?: MouseEvent) {
    if (
      typeof document === "undefined"
      || typeof window === "undefined"
      || typeof document.startViewTransition !== "function"
      || prefersReducedMotion()
    ) {
      setDark(!isDark.value)
      return
    }

    const { x, y } = resolveTransitionOrigin(event)
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )
    const { duration, easing } = readTransitionTiming()

    const root = document.documentElement
    const transitionId = ++activeTransitionId
    root.setAttribute(THEME_TRANSITION_ATTR, "true")

    let transition: ViewTransition
    try {
      transition = document.startViewTransition(async () => {
        setDark(!isDark.value)
        // Flush both immediate renders and deferred probe watchers (e.g. SemanticRoleGrid /
        // ScrollbarDemo `watch(isDark, async () => { await nextTick(); measure() })`)
        // before View Transitions captures the `::view-transition-new(root)` snapshot.
        await nextTick()
        await Promise.resolve()
        await nextTick()
      })
    }
    catch {
      if (activeTransitionId === transitionId)
        root.removeAttribute(THEME_TRANSITION_ATTR)
      setDark(!isDark.value)
      return
    }

    transition.updateCallbackDone.catch(() => {})

    transition.ready
      .then(() => {
        if (activeTransitionId !== transitionId)
          return
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration,
            easing,
            fill: "both",
            pseudoElement: "::view-transition-new(root)",
          },
        )
      })
      .catch(() => {})

    transition.finished
      .catch(() => {})
      .finally(() => {
        if (activeTransitionId === transitionId)
          root.removeAttribute(THEME_TRANSITION_ATTR)
      })
  }

  if (import.meta.client) {
    let observer: MutationObserver | undefined
    onMounted(() => {
      syncFromDom()
      observer = new MutationObserver(syncFromDom)
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      })
    })
    onBeforeUnmount(() => {
      observer?.disconnect()
    })
  }

  return {
    isDark,
    setDark,
    toggle,
  }
}
