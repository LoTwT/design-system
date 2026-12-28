<script setup lang="ts">
definePageMeta({
  layout: "docs",
})

const route = useRoute()
const normalizedPath = computed(() => route.path.replace(/\/$/, "") || "/")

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

useSeoMeta({
  title: () => `${doc.value?.title ?? "Documentation"} — Ayingott Design System`,
  description: () => doc.value?.description ?? "Paper & Ink CSS-first design system documentation.",
})
</script>

<template>
  <article v-if="doc" class="doc-prose">
    <ContentRenderer :value="doc" />
  </article>
</template>
