<script lang="ts">
type DocEnterMode = "none" | "slide" | "fade"

let hasHydratedDocPage = false
let lastRenderedDocPath: string | null = null
let pendingPopState = false
let pendingNavDecision: { path: string, mode: Exclude<DocEnterMode, "none"> } | null = null
let docNavTrackerInstalled = false
</script>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue"

definePageMeta({
  layout: "docs",
})

function normalizeDocPath(path: string): string {
  return path.replace(/\/$/, "") || "/"
}

const route = useRoute()
const router = useRouter()
const normalizedPath = computed(() => normalizeDocPath(route.path))

const { data: doc } = await useAsyncData(
  () => `doc-${normalizedPath.value}`,
  () => queryCollection("docs").path(normalizedPath.value).first(),
  { watch: [normalizedPath] },
)

if (!doc.value) {
  throw createError({
    statusCode: 404,
    statusMessage: "Page not found",
    fatal: true,
  })
}

function consumeEnterMode(targetPath: string): Exclude<DocEnterMode, "none"> {
  const decision = pendingNavDecision?.path === targetPath ? pendingNavDecision.mode : null
  pendingNavDecision = null
  const skipVerticalShift
    = decision === "fade"
      || (decision === null && (pendingPopState || Boolean(route.hash)))
  return skipVerticalShift ? "fade" : "slide"
}

const enterKey = ref(0)
const enterMode = ref<DocEnterMode>("none")

if (import.meta.client) {
  const initialDocPath = normalizeDocPath(doc.value.path ?? normalizedPath.value)
  if (hasHydratedDocPage && initialDocPath !== lastRenderedDocPath) {
    enterMode.value = consumeEnterMode(initialDocPath)
    lastRenderedDocPath = initialDocPath
  }

  onMounted(() => {
    if (!docNavTrackerInstalled) {
      docNavTrackerInstalled = true
      window.addEventListener("popstate", () => {
        pendingPopState = true
      }, { capture: true })

      router.beforeResolve((to, from) => {
        const toPath = normalizeDocPath(to.path)
        const fromPath = normalizeDocPath(from.path)
        if (toPath !== fromPath) {
          const skipVerticalShift = pendingPopState || Boolean(to.hash)
          pendingNavDecision = {
            path: toPath,
            mode: skipVerticalShift ? "fade" : "slide",
          }
          if (toPath === "/") {
            lastRenderedDocPath = null
          }
        }
      })

      router.afterEach(() => {
        pendingPopState = false
      })

      router.onError(() => {
        pendingPopState = false
        pendingNavDecision = null
      })
    }

    hasHydratedDocPage = true
    lastRenderedDocPath = normalizeDocPath(doc.value?.path ?? normalizedPath.value)
  })

  watch(
    [normalizedPath, () => (doc.value?.path ? normalizeDocPath(doc.value.path) : null)],
    ([targetPath, readyDocPath]) => {
      if (!hasHydratedDocPage || !readyDocPath || readyDocPath !== targetPath || readyDocPath === lastRenderedDocPath)
        return

      lastRenderedDocPath = readyDocPath
      enterMode.value = consumeEnterMode(targetPath)
      enterKey.value += 1
    },
  )
}

useSeoMeta({
  title: () => `${doc.value?.title ?? "Documentation"} — Ayingott Design System`,
  description: () => doc.value?.description ?? "Paper & Ink CSS-first design system documentation.",
})
</script>

<template>
  <article
    v-if="doc"
    :key="enterKey"
    class="doc-prose"
    :data-enter="enterMode !== 'none' ? enterMode : undefined"
  >
    <ContentRenderer :value="doc" />
  </article>
</template>
