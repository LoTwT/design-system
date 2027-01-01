<script setup lang="ts">
import type { NuxtError } from "#app"

const props = defineProps<{
  error: NuxtError
}>()

const statusCode = computed(() => props.error?.statusCode || 404)

useSeoMeta({
  title: `${statusCode.value} — Ayingott Design System`,
})
</script>

<template>
  <div class="error-page">
    <SiteHeader />
    <main class="error-stage">
      <div class="error-code" translate="no">{{ statusCode }}</div>
      <h1 class="error-title">Page not found</h1>
      <p class="error-desc">
        This route does not match any document in the site. Return home or press <code class="inline-code"><span class="kbd-glyph">⌘</span>K</code> to jump to a token or guide.
      </p>
      <div class="error-actions">
        <NuxtLink to="/" class="btn-primary">Return home</NuxtLink>
        <NuxtLink to="/tokens/semantic" class="quiet-link">Semantic tokens</NuxtLink>
        <NuxtLink to="/guide/getting-started" class="quiet-link">Getting started</NuxtLink>
      </div>
    </main>
    <SearchModal />
    <MobileDrawer />
  </div>
</template>

<style scoped>
.error-stage {
  max-width: 560px;
  margin: 0 auto;
  padding: 112px 32px 96px;
}

.error-code {
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 20px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  margin-bottom: 12px;
}

.error-title {
  margin: 0 0 12px;
  font-family: var(--font-display);
  font-size: var(--text-4xl);
  line-height: 1.15;
  letter-spacing: -0.025em;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.error-desc {
  margin: 0 0 32px;
  font-size: var(--text-base);
  line-height: 1.65;
  color: var(--text-secondary);
}

.error-actions {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.quiet-link {
  display: inline-flex;
  align-items: center;
  min-height: var(--touch-target-min);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-secondary);
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .quiet-link:hover {
    color: var(--text-primary);
  }
}

@media (prefers-reduced-motion: reduce) {
  .quiet-link {
    transition-duration: 0s;
  }
}
</style>
