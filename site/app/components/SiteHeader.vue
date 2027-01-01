<script setup lang="ts">
import { Menu, Moon, Search, Sun } from "@lucide/vue"
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { topNavItems } from "~/utils/navigation"

defineProps<{
  borderless?: boolean
}>()

interface HeaderIndicatorSnapshot {
  path: string
  x: number
  y: number
  width: number
  height: number
  visible: boolean
  handoff?: "fade-in" | "fade-out"
}

type IndicatorMotion = "none" | "fade" | "slide"

const route = useRoute()
const { isDark, toggle } = useAppearance()
const { open: openSearch } = useSearchModal()
const { open: openDrawer } = useMobileDrawer()

const topNavEl = ref<HTMLElement | null>(null)
const indicatorEl = ref<HTMLSpanElement | null>(null)
const indicatorReady = ref(lastHeaderIndicator !== null)
const indicatorRect = ref({ x: 0, y: 0, width: 0, height: 0 })
const indicatorVisible = ref(false)
const indicatorMotion = ref<IndicatorMotion>("none")

const indicatorStyle = computed(() => ({
  transform: `translate3d(${indicatorRect.value.x}px, ${indicatorRect.value.y}px, 0)`,
  width: `${indicatorRect.value.width}px`,
  height: `${indicatorRect.value.height}px`,
}))

let resizeObserver: ResizeObserver | null = null
let rafId: number | null = null
let syncRunId = 0
let unmounted = false

function cancelScheduledFrame() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

function measureActiveLink(): { x: number, y: number, width: number, height: number } | null {
  const nav = topNavEl.value
  if (!nav)
    return null
  const navRect = nav.getBoundingClientRect()
  if (navRect.width <= 0)
    return null
  const active = nav.querySelector<HTMLElement>('a[data-active="true"]')
  if (!active)
    return null
  const activeRect = active.getBoundingClientRect()
  if (activeRect.width <= 0 || activeRect.height <= 0)
    return null
  return {
    x: activeRect.left - navRect.left,
    y: activeRect.top - navRect.top,
    width: activeRect.width,
    height: activeRect.height,
  }
}

function saveSnapshot(snapshot: HeaderIndicatorSnapshot) {
  lastHeaderIndicator = snapshot
}

function scheduleAfterPaint(runId: number, callback: () => void) {
  cancelScheduledFrame()
  rafId = requestAnimationFrame(() => {
    rafId = null
    if (unmounted || runId !== syncRunId)
      return
    callback()
  })
}

async function syncIndicator(mode: "initial" | "route" | "resize") {
  const currentPath = route.path.replace(/\/$/, "") || "/"

  if (mode === "resize") {
    const target = measureActiveLink()
    if (!target) {
      if (!topNavEl.value?.querySelector('a[data-active="true"]') && indicatorVisible.value) {
        syncRunId += 1
        cancelScheduledFrame()
        indicatorMotion.value = "none"
        indicatorVisible.value = false
        indicatorReady.value = true
        saveSnapshot({
          path: currentPath,
          ...indicatorRect.value,
          visible: false,
        })
      }
      return
    }
    const coordsUnchanged
      = Math.abs(target.x - indicatorRect.value.x) <= 0.25
        && Math.abs(target.y - indicatorRect.value.y) <= 0.25
        && Math.abs(target.width - indicatorRect.value.width) <= 0.25
        && Math.abs(target.height - indicatorRect.value.height) <= 0.25
    if (coordsUnchanged && ((indicatorReady.value && indicatorVisible.value) || rafId !== null))
      return

    const runId = ++syncRunId
    cancelScheduledFrame()
    indicatorMotion.value = "none"
    indicatorRect.value = target
    indicatorVisible.value = true
    indicatorReady.value = true
    saveSnapshot({ path: currentPath, ...target, visible: true })
    await nextTick()
    if (unmounted || runId !== syncRunId)
      return
    void indicatorEl.value?.offsetWidth
    scheduleAfterPaint(runId, () => {
      indicatorMotion.value = "slide"
    })
    return
  }

  const runId = ++syncRunId
  cancelScheduledFrame()

  if (mode === "route") {
    await nextTick()
    if (unmounted || runId !== syncRunId)
      return
  }

  const target = measureActiveLink()

  if (mode === "initial") {
    const previous = lastHeaderIndicator
    indicatorReady.value = true
    if (target) {
      const enteringFromInactive
        = previous !== null
          && (!previous.visible || (previous.path === currentPath && previous.handoff === "fade-in"))

      if (enteringFromInactive) {
        // Returning from a route without an active top-nav item (e.g. `/` or 404):
        // snap to target position first, then fade in without sliding from x=0 or stale position.
        indicatorMotion.value = "none"
        indicatorRect.value = target
        indicatorVisible.value = false
        saveSnapshot({ path: currentPath, ...target, visible: true })
        await nextTick()
        if (unmounted || runId !== syncRunId)
          return
        void indicatorEl.value?.offsetWidth
        scheduleAfterPaint(runId, () => {
          indicatorMotion.value = "fade"
          indicatorVisible.value = true
        })
        return
      }

      // Cold mount or remount from another active route: snap directly into place, zero fly-in.
      indicatorMotion.value = "none"
      indicatorRect.value = target
      indicatorVisible.value = true
      saveSnapshot({ path: currentPath, ...target, visible: true })
      await nextTick()
      if (unmounted || runId !== syncRunId)
        return
      void indicatorEl.value?.offsetWidth
      scheduleAfterPaint(runId, () => {
        indicatorMotion.value = "slide"
      })
      return
    }

    // No active link on this route (e.g. `/` or 404).
    const leavingActive
      = previous !== null
        && (previous.visible || (previous.path === currentPath && previous.handoff === "fade-out"))
        && previous.width > 0
        && previous.height > 0

    if (leavingActive && topNavEl.value && topNavEl.value.getBoundingClientRect().width > 0) {
      indicatorMotion.value = "none"
      indicatorRect.value = {
        x: previous.x,
        y: previous.y,
        width: previous.width,
        height: previous.height,
      }
      indicatorVisible.value = true
      saveSnapshot({
        path: currentPath,
        x: previous.x,
        y: previous.y,
        width: previous.width,
        height: previous.height,
        visible: false,
      })
      await nextTick()
      if (unmounted || runId !== syncRunId)
        return
      void indicatorEl.value?.offsetWidth
      scheduleAfterPaint(runId, () => {
        indicatorMotion.value = "slide"
        indicatorVisible.value = false
      })
      return
    }

    indicatorMotion.value = "none"
    indicatorVisible.value = false
    saveSnapshot({ path: currentPath, ...indicatorRect.value, visible: false })
    return
  }

  // mode === "route" within the same mounted SiteHeader instance
  const wasVisible = indicatorVisible.value
  if (!target) {
    if (wasVisible) {
      indicatorMotion.value = "slide"
      indicatorVisible.value = false
      saveSnapshot({
        path: currentPath,
        ...indicatorRect.value,
        visible: false,
        handoff: "fade-out",
      })
      return
    }
    saveSnapshot({ path: currentPath, ...indicatorRect.value, visible: false })
    return
  }

  if (wasVisible) {
    indicatorMotion.value = "slide"
    indicatorRect.value = target
    indicatorVisible.value = true
    indicatorReady.value = true
    saveSnapshot({ path: currentPath, ...target, visible: true })
    return
  }

  // Re-entering an active route from inactive state within the same instance:
  // snap position while hidden, then fade in without sliding.
  indicatorMotion.value = "none"
  indicatorRect.value = target
  indicatorVisible.value = false
  indicatorReady.value = true
  saveSnapshot({
    path: currentPath,
    ...target,
    visible: true,
    handoff: "fade-in",
  })
  await nextTick()
  if (unmounted || runId !== syncRunId)
    return
  void indicatorEl.value?.offsetWidth
  scheduleAfterPaint(runId, () => {
    indicatorMotion.value = "fade"
    indicatorVisible.value = true
  })
}

function handleResize() {
  void syncIndicator("resize")
}

onMounted(() => {
  void syncIndicator("initial")

  if (typeof ResizeObserver !== "undefined" && topNavEl.value) {
    resizeObserver = new ResizeObserver(() => {
      void syncIndicator("resize")
    })
    resizeObserver.observe(topNavEl.value)
  }

  window.addEventListener("resize", handleResize, { passive: true })

  if (typeof document !== "undefined" && document.fonts && document.fonts.status !== "loaded") {
    void document.fonts.ready.then(() => {
      if (!unmounted)
        void syncIndicator("resize")
    })
  }
})

watch(() => route.path, () => {
  void syncIndicator("route")
})

onBeforeUnmount(() => {
  unmounted = true
  syncRunId += 1
  cancelScheduledFrame()
  resizeObserver?.disconnect()
  resizeObserver = null
  window.removeEventListener("resize", handleResize)
})
</script>

<script lang="ts">
let lastHeaderIndicator: {
  path: string
  x: number
  y: number
  width: number
  height: number
  visible: boolean
  handoff?: "fade-in" | "fade-out"
} | null = null
</script>

<template>
  <header class="site-header" :class="{ 'site-header--borderless': borderless }">
    <div class="site-header__inner">
      <div class="site-header__left">
        <button
          type="button"
          class="icon-btn site-header__mobile-menu"
          aria-label="Open navigation"
          data-drawer-trigger
          @click="openDrawer"
        >
          <Menu :size="18" aria-hidden="true" />
        </button>

        <NuxtLink to="/" class="brand-mark">
          <span class="brand-wordmark">Ayingott</span>
        </NuxtLink>

        <nav
          ref="topNavEl"
          class="top-nav"
          aria-label="Primary"
          :data-indicator-ready="indicatorReady ? 'true' : 'false'"
        >
          <span
            ref="indicatorEl"
            class="top-nav__indicator"
            aria-hidden="true"
            :data-visible="indicatorVisible ? 'true' : 'false'"
            :data-motion="indicatorMotion"
            :style="indicatorStyle"
          />
          <NuxtLink
            v-for="item in topNavItems"
            :key="item.to"
            :to="item.to"
            :data-active="item.match(route.path) ? 'true' : 'false'"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>
      </div>

      <div class="site-header__right">
        <button
          type="button"
          class="search-btn"
          aria-label="Search documentation"
          data-search-trigger
          @click="openSearch"
        >
          <Search :size="15" aria-hidden="true" />
          <span class="search-btn__label">Search</span>
          <span class="kbd search-btn__kbd"><span class="kbd-glyph">⌘</span>K</span>
        </button>

        <button
          type="button"
          class="icon-btn"
          aria-label="Toggle Paper and Ink appearance"
          :aria-pressed="isDark"
          data-appearance-toggle
          @click="toggle($event)"
        >
          <span class="appearance-icon-stack" aria-hidden="true">
            <Sun :size="18" class="appearance-icon appearance-icon--sun" aria-hidden="true" />
            <Moon :size="18" class="appearance-icon appearance-icon--moon" aria-hidden="true" />
          </span>
        </button>
      </div>
    </div>
  </header>
</template>
