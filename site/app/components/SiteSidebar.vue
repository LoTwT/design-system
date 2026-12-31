<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { docsSidebarGroups, recipesSidebarGroups } from "~/utils/navigation"

type SidebarIndicatorMotion = "none" | "slide"

const route = useRoute()

const isRecipesSection = computed(() => route.path.startsWith("/recipes"))
const activeGroups = computed(() => (isRecipesSection.value ? recipesSidebarGroups : docsSidebarGroups))

const sidebarEl = ref<HTMLElement | null>(null)
const contentEl = ref<HTMLDivElement | null>(null)
const indicatorEl = ref<HTMLSpanElement | null>(null)

const sectionKey = ref(0)
const sectionAnimated = ref(false)
const indicatorReady = ref(false)
const indicatorVisible = ref(false)
const indicatorMotion = ref<SidebarIndicatorMotion>("none")
const indicatorRect = ref({ x: 0, y: 0, width: 0, height: 0 })

const indicatorStyle = computed(() => ({
  transform: `translate3d(${indicatorRect.value.x}px, ${indicatorRect.value.y}px, 0)`,
  width: `${indicatorRect.value.width}px`,
  height: `${indicatorRect.value.height}px`,
}))

let lastSectionIsRecipes = isRecipesSection.value
let resizeObserver: ResizeObserver | null = null
let observedContentEl: HTMLDivElement | null = null
let rafId: number | null = null
let syncRunId = 0
let unmounted = false

function isCurrent(path: string): boolean {
  const normalized = route.path.replace(/\/$/, "") || "/"
  return normalized === path
}

function cancelScheduledFrame() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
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

function observeContent() {
  if (!resizeObserver)
    return
  if (observedContentEl && observedContentEl !== contentEl.value) {
    resizeObserver.unobserve(observedContentEl)
    observedContentEl = null
  }
  if (contentEl.value && observedContentEl !== contentEl.value) {
    resizeObserver.observe(contentEl.value)
    observedContentEl = contentEl.value
  }
}

function measureActiveLink(): { x: number, y: number, width: number, height: number, el: HTMLElement } | null {
  const content = contentEl.value
  if (!content)
    return null
  const contentRect = content.getBoundingClientRect()
  if (contentRect.width <= 0)
    return null
  const active = content.querySelector<HTMLElement>('.nav-link[data-active="true"]')
  if (!active)
    return null
  const activeRect = active.getBoundingClientRect()
  if (activeRect.width <= 0 || activeRect.height <= 0)
    return null
  return {
    x: activeRect.left - contentRect.left,
    y: activeRect.top - contentRect.top,
    width: activeRect.width,
    height: activeRect.height,
    el: active,
  }
}

async function syncIndicator(mode: "initial" | "same-section" | "section-switch" | "resize") {
  if (mode === "resize") {
    observeContent()
    const target = measureActiveLink()
    if (!target) {
      if (!contentEl.value?.querySelector('.nav-link[data-active="true"]') && indicatorReady.value) {
        syncRunId += 1
        cancelScheduledFrame()
        indicatorMotion.value = "none"
        indicatorVisible.value = false
        indicatorReady.value = false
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
  }

  const runId = ++syncRunId
  cancelScheduledFrame()

  if (mode === "same-section" || mode === "section-switch") {
    await nextTick()
    if (unmounted || runId !== syncRunId)
      return
  }

  observeContent()

  if (mode === "section-switch" && sidebarEl.value) {
    sidebarEl.value.scrollTop = 0
  }

  const target = measureActiveLink()

  if (!target) {
    indicatorMotion.value = "none"
    indicatorVisible.value = false
    indicatorReady.value = false
    return
  }

  const shouldSlide = mode === "same-section" && indicatorReady.value && indicatorVisible.value
  if (shouldSlide) {
    indicatorMotion.value = "slide"
    indicatorRect.value = { x: target.x, y: target.y, width: target.width, height: target.height }
    indicatorVisible.value = true
    indicatorReady.value = true
    return
  }

  // Initial mount, cross-section switch, resize, or first activation:
  // snap directly to target with zero fly-in, then enable slide transitions on the next paint.
  indicatorMotion.value = "none"
  indicatorRect.value = { x: target.x, y: target.y, width: target.width, height: target.height }
  indicatorVisible.value = true
  indicatorReady.value = true

  if (mode === "section-switch") {
    target.el.scrollIntoView({ block: "nearest" })
  }

  await nextTick()
  if (unmounted || runId !== syncRunId)
    return
  void indicatorEl.value?.offsetWidth
  scheduleAfterPaint(runId, () => {
    indicatorMotion.value = "slide"
  })
}

function handleResize() {
  void syncIndicator("resize")
}

onMounted(() => {
  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      void syncIndicator("resize")
    })
    if (sidebarEl.value)
      resizeObserver.observe(sidebarEl.value)
    observeContent()
  }

  window.addEventListener("resize", handleResize, { passive: true })

  void syncIndicator("initial")

  if (typeof document !== "undefined" && document.fonts && document.fonts.status !== "loaded") {
    void document.fonts.ready.then(() => {
      if (!unmounted)
        void syncIndicator("resize")
    })
  }
})

watch(() => route.path, () => {
  const nextIsRecipes = isRecipesSection.value
  if (nextIsRecipes !== lastSectionIsRecipes) {
    lastSectionIsRecipes = nextIsRecipes
    indicatorMotion.value = "none"
    sectionAnimated.value = true
    sectionKey.value += 1
    void syncIndicator("section-switch")
    return
  }

  sectionAnimated.value = false
  void syncIndicator("same-section")
})

onBeforeUnmount(() => {
  unmounted = true
  syncRunId += 1
  cancelScheduledFrame()
  resizeObserver?.disconnect()
  resizeObserver = null
  observedContentEl = null
  window.removeEventListener("resize", handleResize)
})
</script>

<template>
  <aside
    ref="sidebarEl"
    class="docs-sidebar scrollbar-thin"
    :aria-label="isRecipesSection ? 'Recipes navigation' : 'Documentation navigation'"
    :data-indicator-ready="indicatorReady ? 'true' : 'false'"
  >
    <div
      :key="sectionKey"
      ref="contentEl"
      class="docs-sidebar__content"
      :data-section-enter="sectionAnimated ? 'true' : undefined"
    >
      <span
        ref="indicatorEl"
        class="docs-sidebar__indicator"
        aria-hidden="true"
        :data-visible="indicatorVisible ? 'true' : 'false'"
        :data-motion="indicatorMotion"
        :style="indicatorStyle"
      />
      <div v-for="group in activeGroups" :key="group.label" class="nav-group">
        <div class="nav-group__label">{{ group.label }}</div>
        <ul class="nav-list">
          <li v-for="item in group.items" :key="item.to">
            <NuxtLink
              :to="item.to"
              class="nav-link"
              :data-active="isCurrent(item.to) ? 'true' : 'false'"
              :aria-current="isCurrent(item.to) ? 'page' : undefined"
            >
              {{ item.label }}
            </NuxtLink>
          </li>
        </ul>
      </div>
    </div>
  </aside>
</template>
