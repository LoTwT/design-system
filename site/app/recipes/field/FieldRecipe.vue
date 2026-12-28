<script setup lang="ts">
import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/vue/field"
import { Input } from "@ui-sdk/vue/input"
import { computed, ref } from "vue"

const namespace = ref("@ayingott/theme")
const fontPath = ref("fonts/missing.woff2")

const isFontPathInvalid = computed(() => !fontPath.value.startsWith("/"))
</script>

<template>
  <div class="pi-field-grid">
    <Field name="namespace" class="pi-field">
      <FieldLabel class="pi-field__label">Theme namespace</FieldLabel>
      <Input v-model="namespace" class="pi-field__input focus-ring" />
      <FieldDescription class="pi-field__desc">
        Imported after Tailwind CSS v4 in your main stylesheet.
      </FieldDescription>
    </Field>

    <Field name="fontPath" :invalid="isFontPathInvalid" class="pi-field">
      <FieldLabel class="pi-field__label">Custom font preload path</FieldLabel>
      <Input v-model="fontPath" class="pi-field__input focus-ring" />
      <FieldError v-if="isFontPathInvalid" class="pi-field__err">
        Path must start with a leading slash (e.g. /fonts/wenkai.woff2).
      </FieldError>
      <FieldDescription v-else class="pi-field__desc">
        Valid root-relative preload path.
      </FieldDescription>
    </Field>
  </div>
</template>

<style>
.pi-field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--spacing-4);
}

.pi-field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.pi-field__label {
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
}

.pi-field__input {
  width: 100%;
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-3);
  border-radius: var(--radius-control);
  border: var(--border-width-control) solid var(--border-strong);
  background: var(--surface-canvas);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  transition: var(--transition-interactive);
}

.pi-field__input::placeholder {
  color: var(--text-muted);
}

.pi-field__input[data-invalid],
.pi-field__input[aria-invalid="true"] {
  border-color: var(--status-danger-border);
}

.pi-field__desc {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.pi-field__err {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--status-danger-fg);
}

@media (max-width: 639px) {
  .pi-field-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pi-field__input {
    transition-duration: 0s;
  }
}
</style>
