<script setup lang="ts">
interface NextLinkItem {
  kicker: string
  title: string
  to: string
}

const items: NextLinkItem[] = [
  { kicker: "Next · Guide", title: "Theme overview →", to: "/guide/theme-overview" },
  { kicker: "Reference · Tokens", title: "Semantic tokens →", to: "/tokens/semantic" },
]
</script>

<template>
  <div class="next-grid">
    <NuxtLink v-for="item in items" :key="item.to" :to="item.to" class="next-card">
      <span class="next-card__kicker">{{ item.kicker }}</span>
      <span class="next-card__title">{{ item.title }}</span>
    </NuxtLink>
  </div>
</template>
