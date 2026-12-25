<script setup lang="ts">
import ThemeInteractionStates from "./ThemeInteractionStates.vue"
import ThemeReadingSpecimen from "./ThemeReadingSpecimen.vue"
</script>

<template>
  <div class="theme-showcase">
    <section class="theme-section theme-section--about" aria-labelledby="about-semantic-tokens">
      <div class="theme-section__heading">
        <h2 id="about-semantic-tokens">About semantic tokens</h2>
      </div>
      <div class="theme-prose">
        <p>Semantic tokens are named values that describe intent, not appearance. They map to CSS custom properties that can be consumed directly in any project, without JavaScript or a framework adapter.</p>
        <p>Paper and Ink give long-form reading, documentation, and tools a calm, high-contrast surface across light and dark modes on the same semantic anatomy.</p>
      </div>
    </section>

    <section class="theme-section theme-modes" data-index="§ 2.0" aria-labelledby="theme-modes">
      <div class="theme-section__heading">
        <h2 id="theme-modes">Paper &amp; Ink modes</h2>
      </div>

      <dl class="theme-mode-matrix" aria-label="Effective theme selectors">
        <div class="theme-mode-matrix__row">
          <dt class="theme-mode-matrix__heading">Paper &amp; Ink</dt>
          <dd class="theme-mode-matrix__option">
            <span class="theme-mode-matrix__scheme">Light</span>
            <span class="theme-mode-matrix__value"><strong>Paper</strong><code>:root</code></span>
          </dd>
          <dd class="theme-mode-matrix__option">
            <span class="theme-mode-matrix__scheme">Dark</span>
            <span class="theme-mode-matrix__value"><strong>Ink</strong><code>.dark</code></span>
          </dd>
        </div>
      </dl>
    </section>

    <ThemeReadingSpecimen class="theme-section--reading" />
    <ThemeInteractionStates />

    <section class="theme-section theme-section--source" data-index="§ 5.0" aria-labelledby="token-source">
      <div class="theme-section__heading">
        <h2 id="token-source">Token source</h2>
      </div>
      <div class="theme-token-source" translate="no">
        <code>@import "tailwindcss";</code>
        <code>@import "@ayingott/theme";</code>
        <span><code>:root</code> activates Paper · <code>.dark</code> activates Ink</span>
      </div>
    </section>

    <section class="theme-field-states" aria-label="Field states">
      <div class="theme-form-row">
        <label class="theme-field">
          <span>Input</span>
          <input class="theme-input" type="text" value="Paper &amp; Ink">
        </label>
        <label class="theme-choice">
          <input type="radio" name="theme-example" checked>
          <span>Selected semantic mode</span>
        </label>
        <button class="theme-action theme-action--primary theme-focus-on-accent" type="button">Accent focus</button>
      </div>
    </section>
  </div>
</template>
