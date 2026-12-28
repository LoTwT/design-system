<script setup lang="ts">
import ThemeIcon from "./ThemeIcon.vue"
import ThemeStatusRoles from "./ThemeStatusRoles.vue"
</script>

<template>
  <section class="theme-section" data-index="§ 3.0" aria-labelledby="interaction-states">
    <div class="theme-section__heading">
      <h2 id="interaction-states">Interaction states</h2>
    </div>

    <div class="theme-state-grid">
      <article class="theme-state">
        <h3>Primary action</h3>
        <button class="theme-action theme-action--primary" type="button">Primary action</button>
      </article>

      <article class="theme-state">
        <h3>Disabled</h3>
        <button class="theme-action" type="button" disabled>Disabled</button>
      </article>

      <article class="theme-state">
        <h3>Inline link</h3>
        <NuxtLink class="theme-inline-link" to="/tokens/semantic">Inline link</NuxtLink>
      </article>

      <article class="theme-state">
        <h3>Focused element</h3>
        <button class="theme-action theme-focus-preview" type="button">Focused element</button>
      </article>

      <article class="theme-state theme-state--saved">
        <ThemeIcon name="circle-check" />
        <div class="theme-state__copy">
          <h3>Saved</h3>
          <p>All changes saved.</p>
        </div>
      </article>
    </div>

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

    <div class="theme-status-block">
      <h3>Status roles</h3>
      <ThemeStatusRoles />
    </div>
  </section>
</template>
