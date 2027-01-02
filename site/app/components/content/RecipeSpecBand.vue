<script setup lang="ts">
import { computed } from "vue"

type RecipeName = "card" | "badge" | "button" | "field" | "selection" | "select" | "dialog" | "drawer" | "popover" | "menu" | "toast" | "tabs"

interface TokenLink {
  label: string
  to: string
}

interface SpecNote {
  text: string
  motionLink?: boolean
}

interface NoteSegment {
  text: string
  code: boolean
}

interface RecipeSpec {
  heading: "Usage" | "Behavior and motion"
  tokens: TokenLink[]
  notes: SpecNote[]
}

const props = defineProps<{
  name: RecipeName
}>()

function parseNoteSegments(text: string): NoteSegment[] {
  return text.split(/(`[^`]+`)/g).filter(Boolean).map((part) => {
    if (part.startsWith("`") && part.endsWith("`"))
      return { text: part.slice(1, -1), code: true }
    return { text: part, code: false }
  })
}

const specMap: Record<RecipeName, RecipeSpec> = {
  card: {
    heading: "Usage",
    tokens: [
      { label: "--surface-elevated", to: "/tokens/semantic" },
      { label: "--surface-panel", to: "/tokens/semantic" },
      { label: "--border-default", to: "/tokens/semantic" },
      { label: "--border-subtle", to: "/tokens/semantic" },
      { label: "--radius-card", to: "/tokens/effects" },
      { label: "--shadow-card", to: "/tokens/effects" },
    ],
    notes: [
      { text: "Always pair `--surface-elevated` with `--border-default` so Ink mode stays bounded when `--shadow-card` flattens to `none`." },
      { text: "Use `--surface-panel` and `--border-subtle` for secondary callouts, sidebars, and quiet reading sheets." },
    ],
  },
  badge: {
    heading: "Usage",
    tokens: [
      { label: "--status-success-bg", to: "/tokens/semantic" },
      { label: "--status-success-fg", to: "/tokens/semantic" },
      { label: "--status-warning-bg", to: "/tokens/semantic" },
      { label: "--status-danger-bg", to: "/tokens/semantic" },
      { label: "--status-info-bg", to: "/tokens/semantic" },
      { label: "--accent-soft", to: "/tokens/semantic" },
      { label: "--radius-sm", to: "/tokens/effects" },
    ],
    notes: [
      { text: "Pair matching status `-bg` and `-fg` tokens rather than mixing raw ramps; every status pair clears ≥ 5.3:1 in Paper and Ink." },
      { text: "Use semantic `<kbd>` elements with `--font-mono`, `--text-xs` (12px), `--surface-elevated`, and `--border-default`." },
    ],
  },
  button: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--accent-primary", to: "/tokens/semantic" },
      { label: "--accent-contrast", to: "/tokens/semantic" },
      { label: "--border-strong", to: "/tokens/semantic" },
      { label: "--surface-muted", to: "/tokens/semantic" },
      { label: "--radius-control", to: "/tokens/effects" },
      { label: "focus-ring-on-accent", to: "/utilities/focus-ring" },
      { label: "touch-target", to: "/utilities/touch-target" },
    ],
    notes: [
      { text: "Primary actions pair `--accent-primary` with `--accent-contrast` (6.19:1 Paper / 6.21:1 Ink); pending and disabled states use semantic surfaces (`--accent-soft`, `--surface-muted`, `--border-subtle`, `--text-muted`) instead of lowering opacity." },
      { text: "Hover lifts `-1px`, press compresses to `scale(0.985)`, and async submit cycles spinner → `--status-success-*` saved feedback; transforms and animations disable under `prefers-reduced-motion: reduce`.", motionLink: true },
    ],
  },
  field: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--border-strong", to: "/tokens/semantic" },
      { label: "--surface-canvas", to: "/tokens/semantic" },
      { label: "--status-danger-border", to: "/tokens/semantic" },
      { label: "--status-danger-fg", to: "/tokens/semantic" },
      { label: "--motion-duration-enter", to: "/tokens/motion" },
      { label: "--motion-duration-surface", to: "/tokens/motion" },
      { label: "focus-ring", to: "/utilities/focus-ring" },
      { label: "--touch-target-min", to: "/utilities/touch-target" },
    ],
    notes: [
      { text: "Control borders use `--border-strong` (≥ 3.3:1 across all five surfaces) and bind helper descriptions and errors via `aria-describedby` and `aria-invalid=\"true\"`." },
      { text: "Inline errors expand over 340ms (`--motion-duration-enter`) via `grid-template-rows`; invalid submits trigger an optional 260ms ±3px horizontal nudge that disables under `prefers-reduced-motion: reduce`.", motionLink: true },
    ],
  },
  selection: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--text-accent", to: "/tokens/semantic" },
      { label: "--text-inverse", to: "/tokens/semantic" },
      { label: "--border-strong", to: "/tokens/semantic" },
      { label: "--motion-duration-feedback", to: "/tokens/motion" },
      { label: "--motion-duration-surface", to: "/tokens/motion" },
      { label: "--ease-out-soft", to: "/tokens/motion" },
      { label: "touch-target", to: "/utilities/touch-target" },
    ],
    notes: [
      { text: "Standalone checked indicators use `--text-accent` (≥ 5.8:1 on canvas) with `--text-inverse` marks rather than `--accent-primary`; the 44×24px switch expands its vertical hit area to 44×44px via `::before`." },
      { text: "Switch thumb widens on press over 120ms (`--motion-duration-feedback`) while traveling over 260ms (`--motion-duration-surface`), and checkbox draws an inline SVG checkmark over 120ms; both collapse under reduced motion.", motionLink: true },
    ],
  },
  select: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--surface-canvas", to: "/tokens/semantic" },
      { label: "--surface-elevated", to: "/tokens/semantic" },
      { label: "--surface-subtle", to: "/tokens/semantic" },
      { label: "--border-strong", to: "/tokens/semantic" },
      { label: "--border-default", to: "/tokens/semantic" },
      { label: "--text-accent", to: "/tokens/semantic" },
      { label: "--motion-duration-surface", to: "/tokens/motion" },
      { label: "scrollbar-thin", to: "/utilities/scrollbar" },
      { label: "focus-ring", to: "/utilities/focus-ring" },
    ],
    notes: [
      { text: "Triggers use `--border-strong` on `--surface-canvas`; open listboxes sit on `--surface-elevated` with `--border-default`, neutral `--surface-subtle` highlight rows, and `--text-accent` checkmarks." },
      { text: "Popups enter over 260ms (`--motion-duration-surface`, `--ease-out-soft`) and exit over 120ms (`--motion-duration-exit`, `--ease-in-soft`); reduced motion keeps a 120ms opacity fade.", motionLink: true },
    ],
  },
  dialog: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--surface-elevated", to: "/tokens/semantic" },
      { label: "--border-default", to: "/tokens/semantic" },
      { label: "--scrim", to: "/tokens/semantic" },
      { label: "--radius-card", to: "/tokens/effects" },
      { label: "--shadow-panel", to: "/tokens/effects" },
      { label: "--motion-duration-enter", to: "/tokens/motion" },
      { label: "--duration-normal", to: "/tokens/motion" },
      { label: "focus-ring", to: "/utilities/focus-ring" },
    ],
    notes: [
      { text: "Trap keyboard focus while open, keep `--border-default` on `--surface-elevated` for Ink separation above `--scrim`, and restore focus to the trigger on `Escape`." },
      { text: "Enter runs in 340ms (`--motion-duration-enter`, `--ease-emphasized`) and exit runs in 180ms (`--duration-normal`, `--ease-in-soft`, ≤ 4px travel); reduced motion fades over 120ms.", motionLink: true },
    ],
  },
  drawer: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--surface-elevated", to: "/tokens/semantic" },
      { label: "--border-default", to: "/tokens/semantic" },
      { label: "--scrim", to: "/tokens/semantic" },
      { label: "--shadow-panel", to: "/tokens/effects" },
      { label: "scrollbar-thin", to: "/utilities/scrollbar" },
      { label: "--motion-duration-enter", to: "/tokens/motion" },
      { label: "--duration-normal", to: "/tokens/motion" },
    ],
    notes: [
      { text: "Anchor edge sheets with `--border-default` so Ink surfaces stay separated over `--scrim`, and apply `scrollbar-thin` plus `overscroll-behavior: contain` to the scrolling body." },
      { text: "Enter runs in 340ms (`--motion-duration-enter`, `--ease-emphasized`) and exit runs in 180ms (`--duration-normal`, `--ease-in-soft`); reduced motion strips slide travel and fades over 120ms.", motionLink: true },
    ],
  },
  popover: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--surface-elevated", to: "/tokens/semantic" },
      { label: "--border-default", to: "/tokens/semantic" },
      { label: "--shadow-panel", to: "/tokens/effects" },
      { label: "--shadow-card", to: "/tokens/effects" },
      { label: "--motion-duration-surface", to: "/tokens/motion" },
      { label: "--motion-duration-exit", to: "/tokens/motion" },
      { label: "--ease-in-soft", to: "/tokens/motion" },
    ],
    notes: [
      { text: "Tooltips stay non-inverted across Paper and Ink, wait 500ms on hover dwell, transition over 120ms (`--duration-fast`), and never contain interactive controls." },
      { text: "Popovers reveal in 260ms (`--motion-duration-surface`) and exit in 120ms (`--motion-duration-exit`, `--ease-in-soft`); reduced motion keeps a 120ms opacity fade.", motionLink: true },
    ],
  },
  menu: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--surface-elevated", to: "/tokens/semantic" },
      { label: "--surface-subtle", to: "/tokens/semantic" },
      { label: "--border-default", to: "/tokens/semantic" },
      { label: "--status-danger-fg", to: "/tokens/semantic" },
      { label: "--status-danger-bg", to: "/tokens/semantic" },
      { label: "--text-accent", to: "/tokens/semantic" },
      { label: "--shadow-panel", to: "/tokens/effects" },
      { label: "--motion-duration-surface", to: "/tokens/motion" },
      { label: "focus-ring", to: "/utilities/focus-ring" },
    ],
    notes: [
      { text: "Command menus use neutral `--surface-subtle` for highlighted rows, quiet `--font-mono` shortcut caps, `--text-accent` checkmarks, and paired `--status-danger-fg` / `--status-danger-bg` for destructive actions." },
      { text: "Menu panels reveal in 260ms (`--motion-duration-surface`) and exit in 120ms (`--motion-duration-exit`, `--ease-in-soft`); reduced motion removes vertical translation.", motionLink: true },
    ],
  },
  toast: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--surface-elevated", to: "/tokens/semantic" },
      { label: "--status-success-border", to: "/tokens/semantic" },
      { label: "--status-warning-border", to: "/tokens/semantic" },
      { label: "--status-danger-border", to: "/tokens/semantic" },
      { label: "--z-toast", to: "/tokens/effects" },
      { label: "--shadow-panel", to: "/tokens/effects" },
      { label: "--motion-duration-enter", to: "/tokens/motion" },
      { label: "--motion-duration-exit", to: "/tokens/motion" },
      { label: "touch-target", to: "/utilities/touch-target" },
    ],
    notes: [
      { text: "Keep notification bodies on `--surface-elevated` and reserve semantic `--status-*` pairs for the icon chip and perimeter border so long descriptions stay readable across Paper and Ink." },
      { text: "Toasts enter in 340ms (`--motion-duration-enter`, `--ease-emphasized`), exit in 120ms (`--motion-duration-exit`, `--ease-in-soft`), pause timers on hover/focus, and degrade to a 120ms fade under reduced motion.", motionLink: true },
    ],
  },
  tabs: {
    heading: "Behavior and motion",
    tokens: [
      { label: "--text-accent", to: "/tokens/semantic" },
      { label: "--text-primary", to: "/tokens/semantic" },
      { label: "--text-muted", to: "/tokens/semantic" },
      { label: "--border-subtle", to: "/tokens/semantic" },
      { label: "--motion-duration-surface", to: "/tokens/motion" },
      { label: "focus-ring-inset", to: "/utilities/focus-ring" },
      { label: "--touch-target-min", to: "/utilities/touch-target" },
    ],
    notes: [
      { text: "Use roving tabindex so the tablist is a single `Tab` stop, `ArrowLeft` / `ArrowRight` navigate triggers, and `focus-ring-inset` prevents clipping inside overflow rails." },
      { text: "The 2px active underline uses `--text-accent` (≥ 5.8:1 on canvas), and panels enter with a 260ms (`--motion-duration-surface`) 6px vertical settle that degrades to a 120ms opacity fade under reduced motion.", motionLink: true },
    ],
  },
}

const spec = computed(() => specMap[props.name])
const parsedNotes = computed(() =>
  spec.value.notes.map(note => ({
    segments: parseNoteSegments(note.text),
    motionLink: note.motionLink,
    key: note.text,
  })),
)
</script>

<template>
  <section class="rs-spec-band" aria-label="Tokens and behavior specification">
    <div class="rs-spec-col">
      <h2 class="rs-spec-heading">Tokens</h2>
      <div class="rs-token-links">
        <NuxtLink
          v-for="token in spec.tokens"
          :key="token.label"
          :to="token.to"
          class="rs-token-link"
        >
          {{ token.label }}
        </NuxtLink>
      </div>
    </div>

    <div class="rs-spec-col">
      <h2 class="rs-spec-heading">{{ spec.heading }}</h2>
      <ul class="rs-spec-list">
        <li v-for="note in parsedNotes" :key="note.key">
          <template v-for="(seg, idx) in note.segments" :key="idx">
            <code v-if="seg.code" class="rs-inline-code">{{ seg.text }}</code>
            <template v-else>{{ seg.text }}</template>
          </template>
          <template v-if="note.motionLink">
            See <NuxtLink to="/tokens/motion">Motion</NuxtLink>.
          </template>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.rs-spec-band {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 32px;
  margin-top: 40px;
}

.rs-spec-col {
  min-width: 0;
}

.rs-spec-heading {
  margin: 0 0 12px !important;
  padding: 0 !important;
  font-family: var(--font-display);
  font-size: var(--text-base);
  line-height: 24px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.rs-token-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0 16px;
}

.rs-token-link {
  display: inline-flex;
  align-items: center;
  min-height: var(--touch-target-min);
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 20px;
  color: var(--text-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
  overflow-wrap: anywhere;
  transition: color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .rs-token-link:hover {
    color: var(--text-accent-hover);
  }
}

.rs-spec-list {
  list-style: none !important;
  margin: 0 !important;
  padding: 0 !important;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: var(--text-sm);
  line-height: 1.65;
  color: var(--text-secondary);
}

.rs-spec-list li {
  margin: 0 !important;
}

.rs-inline-code {
  display: inline-block;
  max-width: 100%;
  vertical-align: baseline;
  font-family: var(--font-mono);
  font-size: max(12px, 0.875em);
  line-height: 1.4;
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

@media (max-width: 767px) {
  .rs-spec-band {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rs-token-link {
    transition-duration: 0s;
  }
}
</style>
