<script setup lang="ts">
import { Button } from "@ui-sdk/vue/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/vue/field"
import { Input } from "@ui-sdk/vue/input"
import { computed, onBeforeUnmount, ref } from "vue"

const namespace = ref("@ayingott/theme")
const fontPath = ref("fonts/missing.woff2")
const nudging = ref(false)
let nudgeTimer: ReturnType<typeof setTimeout> | undefined

const isFontPathInvalid = computed(() => !fontPath.value.startsWith("/"))

function submitForm() {
  if (!isFontPathInvalid.value)
    return
  nudging.value = false
  if (nudgeTimer)
    clearTimeout(nudgeTimer)
  requestAnimationFrame(() => {
    nudging.value = true
    nudgeTimer = setTimeout(() => {
      nudging.value = false
    }, 300)
  })
}

onBeforeUnmount(() => {
  if (nudgeTimer)
    clearTimeout(nudgeTimer)
})
</script>

<template>
  <form class="pi-field-form" @submit.prevent="submitForm">
    <div class="pi-field-grid">
      <Field name="namespace" class="pi-field">
        <FieldLabel class="pi-field__label">Theme package</FieldLabel>
        <Input v-model="namespace" class="pi-field__input focus-ring" />
        <FieldDescription class="pi-field__desc">
          Imported after Tailwind CSS v4 in your main stylesheet.
        </FieldDescription>
      </Field>

      <Field name="fontPath" :invalid="isFontPathInvalid" class="pi-field">
        <FieldLabel class="pi-field__label">Custom font preload path</FieldLabel>
        <Input
          v-model="fontPath"
          class="pi-field__input focus-ring"
          :data-submit-error="nudging ? 'true' : undefined"
        />
        <div class="pi-field__err-region" :data-open="isFontPathInvalid ? 'true' : 'false'">
          <div class="pi-field__err-inner">
            <FieldError class="pi-field__err">
              Path must start with a leading slash (e.g. /fonts/wenkai.woff2).
            </FieldError>
          </div>
        </div>
        <FieldDescription v-if="!isFontPathInvalid" class="pi-field__desc">
          Valid root-relative preload path.
        </FieldDescription>
      </Field>
    </div>

    <div class="pi-field-actions">
      <Button type="submit" class="pi-field-submit touch-target focus-ring">
        Validate
      </Button>
    </div>
  </form>
</template>

<style>
.pi-field-form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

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
  transition: border-color var(--motion-duration-feedback) var(--ease-standard);
}

.pi-field__input::placeholder {
  color: var(--text-muted);
}

.pi-field__input[data-invalid],
.pi-field__input[aria-invalid="true"] {
  border-color: var(--status-danger-border);
}

/* Smooth inline error expand (340ms) + opt-in submit-only ±3px nudge */
.pi-field__err-region {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--motion-duration-enter) var(--ease-emphasized);
}

.pi-field__err-region[data-open="true"] {
  grid-template-rows: 1fr;
}

.pi-field__err-inner {
  overflow: hidden;
  opacity: 0;
  transition: opacity var(--motion-duration-exit) var(--ease-in-soft);
}

.pi-field__err-region[data-open="true"] .pi-field__err-inner {
  opacity: 1;
  transition: opacity var(--motion-duration-surface) var(--ease-standard);
}

@keyframes pi-field-nudge {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-3px);
  }
  55% {
    transform: translateX(3px);
  }
  80% {
    transform: translateX(-1.5px);
  }
}

.pi-field__input[data-submit-error="true"] {
  animation: pi-field-nudge var(--motion-duration-surface) var(--ease-standard) 1;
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

.pi-field-actions {
  display: flex;
  justify-content: flex-start;
}

.pi-field-submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-4);
  border-radius: var(--radius-control);
  border: var(--border-width-control) solid var(--border-strong);
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.pi-field-submit:hover {
  background: var(--surface-subtle);
}

@media (max-width: 639px) {
  .pi-field-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pi-field__input,
  .pi-field__err-region,
  .pi-field__err-inner,
  .pi-field__err-region[data-open="true"] .pi-field__err-inner,
  .pi-field-submit {
    transition-duration: var(--duration-instant);
  }

  .pi-field__input[data-submit-error="true"] {
    animation: none;
  }
}
</style>
