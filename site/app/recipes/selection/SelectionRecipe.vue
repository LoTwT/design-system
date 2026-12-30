<script setup lang="ts">
import { Checkbox, CheckboxIndicator } from "@ui-sdk/vue/checkbox"
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/vue/radio"
import { Switch, SwitchThumb } from "@ui-sdk/vue/switch"
import { ref } from "vue"

const includeFonts = ref(true)
const modePreset = ref("paper")
const emailDigests = ref(false)
</script>

<template>
  <div class="pi-selection-stage">
    <div class="pi-selection-row">
      <label class="pi-choice-label">
        <Checkbox v-model="includeFonts" class="pi-checkbox focus-ring">
          <CheckboxIndicator class="pi-checkbox__ind">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
              <path class="pi-checkbox__path" d="M3 8.5L6.5 12L13 4.5" />
            </svg>
          </CheckboxIndicator>
        </Checkbox>
        <span>Include opt-in fonts.css</span>
      </label>

      <label class="pi-choice-label">
        <Switch v-model="emailDigests" class="pi-switch focus-ring">
          <SwitchThumb class="pi-switch__thumb" />
        </Switch>
        <span>Email digests</span>
      </label>
    </div>

    <RadioGroup v-model="modePreset" class="pi-radio-group" aria-label="Preferred default theme">
      <label class="pi-choice-label">
        <Radio value="paper" class="pi-radio focus-ring">
          <RadioIndicator class="pi-radio__dot" />
        </Radio>
        <span>Paper (Light)</span>
      </label>
      <label class="pi-choice-label">
        <Radio value="ink" class="pi-radio focus-ring">
          <RadioIndicator class="pi-radio__dot" />
        </Radio>
        <span>Ink (Dark)</span>
      </label>
      <label class="pi-choice-label">
        <Radio value="system" class="pi-radio focus-ring">
          <RadioIndicator class="pi-radio__dot" />
        </Radio>
        <span>System</span>
      </label>
    </RadioGroup>
  </div>
</template>

<style>
.pi-selection-stage {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.pi-selection-row,
.pi-radio-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-5);
}

.pi-choice-label {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-3);
  min-height: var(--touch-target-min);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-primary);
  cursor: pointer;
}

.pi-checkbox {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border-radius: var(--radius-sm);
  border: var(--border-width-control) solid var(--border-strong);
  background: var(--surface-canvas);
  color: var(--text-inverse);
  flex: none;
  cursor: pointer;
  transition:
    background-color var(--motion-duration-feedback) var(--ease-standard),
    border-color var(--motion-duration-feedback) var(--ease-standard),
    transform var(--motion-duration-feedback) var(--ease-standard);
}

.pi-checkbox:active {
  transform: scale(0.92);
}

.pi-checkbox[data-checked] {
  border-color: var(--text-accent);
  background: var(--text-accent);
}

.pi-checkbox__ind {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

@keyframes pi-check-draw {
  from {
    stroke-dashoffset: 20;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.pi-checkbox__path {
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 20;
  stroke-dashoffset: 0;
}

.pi-checkbox[data-checked] .pi-checkbox__path {
  animation: pi-check-draw var(--motion-duration-feedback) var(--ease-out-soft) both;
}

.pi-radio {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border-radius: var(--radius-full);
  border: var(--border-width-control) solid var(--border-strong);
  background: var(--surface-canvas);
  flex: none;
  cursor: pointer;
  transition: var(--transition-interactive);
}

.pi-radio[data-checked] {
  border-color: var(--text-accent);
}

.pi-radio__dot {
  width: 10px;
  height: 10px;
  border-radius: var(--radius-full);
  background: var(--text-accent);
}

.pi-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 44px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-full);
  background: var(--border-strong);
  flex: none;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color var(--motion-duration-feedback) var(--ease-standard);
}

.pi-switch::before {
  content: "";
  position: absolute;
  inset: -10px 0;
}

.pi-switch[data-checked] {
  background: var(--text-accent);
}

.pi-switch__thumb {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 16px;
  height: 16px;
  border-radius: var(--radius-full);
  background: var(--text-inverse);
  transition-property: transform, width;
  transition-duration: var(--motion-duration-surface), var(--motion-duration-feedback);
  transition-timing-function: var(--ease-out-soft), var(--ease-standard);
}

.pi-switch:active .pi-switch__thumb {
  width: 20px;
}

.pi-switch__thumb[data-checked] {
  transform: translateX(20px);
}

.pi-switch:active .pi-switch__thumb[data-checked] {
  transform: translateX(16px);
}

@media (prefers-reduced-motion: reduce) {
  .pi-checkbox,
  .pi-radio,
  .pi-switch,
  .pi-switch__thumb {
    transition-duration: 0s;
  }

  .pi-checkbox:active {
    transform: none;
  }

  .pi-checkbox[data-checked] .pi-checkbox__path {
    animation: none;
  }

  .pi-switch:active .pi-switch__thumb {
    width: 16px;
  }

  .pi-switch:active .pi-switch__thumb[data-checked] {
    transform: translateX(20px);
  }
}
</style>
