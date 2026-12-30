<script lang="ts">
declare const __UI_SDK_VERSION__: string
</script>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  pureCss?: boolean
}>(), {
  pureCss: false,
})

const uiSdkVersion = __UI_SDK_VERSION__
</script>

<template>
  <p
    v-if="props.pureCss"
    class="recipe-boundary"
    data-pure-css-boundary
  >
    Tokens from <code class="inline-code">@ayingott/theme</code> (CSS only) · no headless dependency.
  </p>
  <p
    v-else
    class="recipe-boundary"
    data-recipe-boundary
  >
    Tokens from <code class="inline-code">@ayingott/theme</code> (CSS only) · interactive demos use
    <code class="inline-code">@ui-sdk/vue@{{ uiSdkVersion }}</code> (beta API).
  </p>
</template>

<style scoped>
.recipe-boundary {
  margin: -24px 0 32px !important;
  font-size: 13px !important;
  line-height: 1.6 !important;
  color: var(--text-muted) !important;
}
</style>
