<script setup lang="ts">
import { Search } from "@lucide/vue"
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { suggestedSearchItems } from "~/utils/navigation"

interface SearchEntry {
  title: string
  path: string
  group: string
  description: string
  keywords: string
}

const router = useRouter()
const { isOpen, close, toggle } = useSearchModal()

const dialogEl = ref<HTMLDialogElement | null>(null)
const panelEl = ref<HTMLDivElement | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)
const resultsEl = ref<HTMLDivElement | null>(null)
const query = ref("")
const activeIndex = ref(0)
const entries = ref<SearchEntry[]>([])
const loaded = ref(false)

let lastPointerX = -1
let lastPointerY = -1

async function ensureIndex() {
  if (loaded.value)
    return
  try {
    const data = await $fetch<SearchEntry[]>("/search.json")
    entries.value = Array.isArray(data) ? data : []
    loaded.value = true
  }
  catch {
    entries.value = []
  }
}

const {
  state: dialogState,
  handleCancel,
  handleNativeForceClose,
  handleBackdropClick,
} = useAnimatedDialog({
  isOpen,
  close,
  dialogEl,
  panelEl,
  onBeforeOpen() {
    query.value = ""
    activeIndex.value = 0
    lastPointerX = -1
    lastPointerY = -1
    void ensureIndex()
  },
  onAfterOpen() {
    void nextTick(() => {
      if (typeof document !== "undefined" && document.activeElement !== inputEl.value)
        inputEl.value?.focus({ preventScroll: true })
    })
  },
})

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) {
    return suggestedSearchItems.map(item => ({
      title: item.title,
      path: item.path,
      group: "Suggested",
    }))
  }
  const terms = q.split(/\s+/).filter(Boolean)
  return entries.value
    .filter((entry) => {
      const haystack = `${entry.title} ${entry.path} ${entry.keywords}`.toLowerCase()
      return terms.every(term => haystack.includes(term))
    })
    .slice(0, 12)
    .map(entry => ({
      title: entry.title,
      path: entry.path,
      group: entry.group,
    }))
})

const groupedResults = computed(() => {
  const map = new Map<string, Array<{ title: string, path: string, index: number }>>()
  results.value.forEach((item, index) => {
    const bucket = map.get(item.group) ?? []
    bucket.push({ title: item.title, path: item.path, index })
    map.set(item.group, bucket)
  })
  return [...map.entries()]
})

watch(query, () => {
  activeIndex.value = 0
})

watch(activeIndex, async () => {
  if (!isOpen.value)
    return
  await nextTick()
  const activeOption = resultsEl.value?.querySelector<HTMLElement>("[data-active='true']")
  activeOption?.scrollIntoView({ block: "nearest" })
})

function handleRowMouseMove(index: number, event: MouseEvent) {
  if (event.clientX === lastPointerX && event.clientY === lastPointerY)
    return
  lastPointerX = event.clientX
  lastPointerY = event.clientY
  if (activeIndex.value !== index)
    activeIndex.value = index
}

async function selectPath(path: string) {
  close()
  await router.push(path)
}

function handleInputKeydown(event: KeyboardEvent) {
  if (event.key === "ArrowDown") {
    event.preventDefault()
    if (results.value.length > 0)
      activeIndex.value = (activeIndex.value + 1) % results.value.length
  }
  else if (event.key === "ArrowUp") {
    event.preventDefault()
    if (results.value.length > 0)
      activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length
  }
  else if (event.key === "Enter") {
    const selected = results.value[activeIndex.value]
    if (selected) {
      event.preventDefault()
      selectPath(selected.path)
    }
  }
}

function handleGlobalKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault()
    toggle()
  }
}

function highlightTitle(title: string): Array<{ text: string, match: boolean }> {
  const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0)
    return [{ text: title, match: false }]
  const escaped = terms
    .slice()
    .sort((a, b) => b.length - a.length)
    .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi")
  const parts = title.split(pattern).filter(Boolean)
  return parts.map(part => ({
    text: part,
    match: terms.some(term => part.toLowerCase() === term),
  }))
}

onMounted(() => {
  window.addEventListener("keydown", handleGlobalKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleGlobalKeydown)
})
</script>

<template>
  <dialog
    ref="dialogEl"
    class="cmdk-dialog"
    aria-label="Search documentation"
    data-search-dialog
    :data-state="dialogState"
    @cancel="handleCancel"
    @close="handleNativeForceClose"
    @click="handleBackdropClick"
  >
    <div ref="panelEl" class="cmdk-panel">
      <div class="cmdk-input-row">
        <Search :size="18" class="cmdk-icon" aria-hidden="true" />
        <input
          ref="inputEl"
          v-model="query"
          type="text"
          autocomplete="off"
          spellcheck="false"
          class="cmdk-input"
          placeholder="Search tokens, guides, utilities"
          aria-label="Search documentation"
          @keydown="handleInputKeydown"
        >
        <button type="button" class="cmdk-esc" aria-label="Close search" @click="close">
          <span class="kbd">Esc</span>
        </button>
      </div>

      <div ref="resultsEl" class="cmdk-results scrollbar-thin" role="listbox" aria-label="Search results">
        <template v-if="groupedResults.length > 0">
          <div v-for="[group, items] in groupedResults" :key="group" class="cmdk-group">
            <div class="cmdk-group-label">{{ group }}</div>
            <button
              v-for="item in items"
              :key="item.path"
              type="button"
              role="option"
              class="cmdk-row"
              :aria-selected="activeIndex === item.index"
              :data-active="activeIndex === item.index ? 'true' : 'false'"
              @mousemove="handleRowMouseMove(item.index, $event)"
              @click="selectPath(item.path)"
            >
              <span class="cmdk-title">
                <template v-for="(seg, segIdx) in highlightTitle(item.title)" :key="segIdx">
                  <span v-if="seg.match" class="cmdk-mark">{{ seg.text }}</span>
                  <template v-else>{{ seg.text }}</template>
                </template>
              </span>
              <span class="cmdk-path" translate="no">{{ item.path }}</span>
            </button>
          </div>
        </template>
        <div v-else class="cmdk-empty">
          No results for "{{ query.trim() }}".
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.cmdk-dialog {
  margin: 88px auto auto;
  padding: 0;
  border: 0;
  background: transparent;
  width: min(560px, calc(100vw - 32px));
  max-width: none;
  color: var(--text-primary);
  overflow: visible;
  overscroll-behavior: contain;
  touch-action: none;
}

.cmdk-dialog::backdrop {
  background: var(--scrim, rgb(22 22 21 / 0.36));
  opacity: 0;
  transition: opacity var(--motion-duration-surface) var(--ease-standard);
}

.cmdk-dialog[data-state="open"]::backdrop {
  opacity: 1;
}

.cmdk-dialog[data-state="closing"]::backdrop {
  opacity: 0;
  transition: opacity var(--duration-normal) var(--ease-in-soft);
}

.cmdk-panel {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  overflow: hidden;
  opacity: 0;
  transform: translateY(8px) scale(0.98);
  transition:
    opacity var(--motion-duration-surface) var(--ease-standard),
    transform var(--motion-duration-enter) var(--ease-emphasized);
}

.cmdk-dialog[data-state="open"] .cmdk-panel {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.cmdk-dialog[data-state="closing"] .cmdk-panel {
  opacity: 0;
  transform: translateY(4px) scale(0.985);
  pointer-events: none;
  transition:
    opacity var(--duration-normal) var(--ease-in-soft),
    transform var(--duration-normal) var(--ease-in-soft);
}

.cmdk-input-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 0 18px;
  border-bottom: 1px solid var(--border-subtle);
  color: var(--text-muted);
}

.cmdk-icon {
  flex: none;
}

.cmdk-input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 15px;
  outline: none;
}

.cmdk-input::placeholder {
  color: var(--text-muted);
}

.cmdk-esc {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  margin-right: -10px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  cursor: pointer;
  touch-action: manipulation;
}

.cmdk-esc .kbd {
  transition:
    color var(--motion-duration-feedback) var(--ease-standard),
    border-color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .cmdk-esc:hover .kbd {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.cmdk-esc:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.cmdk-mark {
  color: var(--text-accent);
  font-weight: var(--font-weight-semibold);
}

.cmdk-results {
  padding: 12px;
  max-height: min(440px, 60vh);
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
}

.cmdk-group + .cmdk-group {
  margin-top: 8px;
}

.cmdk-group-label {
  padding: 8px 12px 4px;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-muted);
}

.cmdk-row {
  width: 100%;
  min-height: var(--touch-target-min);
  padding: 8px 12px;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  text-align: left;
  cursor: pointer;
}

.cmdk-row[data-active="true"] {
  background: var(--accent-soft);
}

.cmdk-row:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: -2px;
}

.cmdk-title {
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
}

.cmdk-path {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
  white-space: nowrap;
}

.cmdk-empty {
  padding: 32px 16px;
  text-align: center;
  font-size: var(--text-sm);
  color: var(--text-muted);
}

@media (max-width: 767px) {
  .cmdk-input {
    font-size: 16px;
  }
}

@media (prefers-contrast: more) {
  .cmdk-esc:focus-visible,
  .cmdk-row:focus-visible {
    outline-width: 3px;
    box-shadow: none;
  }
}

@media (forced-colors: active) {
  .cmdk-row[data-active="true"]:not(:focus-visible) {
    outline: 1px solid Highlight;
    outline-offset: -1px;
  }

  .cmdk-esc:focus-visible,
  .cmdk-row:focus-visible {
    outline-color: Highlight;
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cmdk-dialog::backdrop,
  .cmdk-dialog[data-state="open"]::backdrop,
  .cmdk-dialog[data-state="closing"]::backdrop {
    transition: opacity var(--duration-fast) var(--ease-standard);
  }

  .cmdk-panel,
  .cmdk-dialog[data-state="open"] .cmdk-panel,
  .cmdk-dialog[data-state="closing"] .cmdk-panel {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }

  .cmdk-esc .kbd {
    transition-duration: 0s;
  }
}
</style>
