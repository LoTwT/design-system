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
const { isOpen, open, close } = useSearchModal()

const dialogEl = ref<HTMLDialogElement | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)
const resultsEl = ref<HTMLDivElement | null>(null)
const query = ref("")
const activeIndex = ref(0)
const entries = ref<SearchEntry[]>([])
const loaded = ref(false)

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

watch(isOpen, async (val) => {
  const dialog = dialogEl.value
  if (!dialog)
    return
  if (val) {
    query.value = ""
    activeIndex.value = 0
    ensureIndex()
    if (!dialog.open)
      dialog.showModal()
    await nextTick()
    inputEl.value?.focus()
  }
  else if (dialog.open) {
    dialog.close()
  }
})

function handleDialogClose() {
  if (isOpen.value)
    close()
}

function handleBackdropClick(event: MouseEvent) {
  if (event.target === dialogEl.value)
    close()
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
  else if (event.key === "Escape") {
    event.preventDefault()
    close()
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
    if (isOpen.value)
      close()
    else
      open()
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
    @close="handleDialogClose"
    @click="handleBackdropClick"
  >
    <div class="cmdk-panel">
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
              @mouseenter="activeIndex = item.index"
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
}

.cmdk-panel {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  overflow: hidden;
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

.cmdk-esc:hover .kbd {
  border-color: var(--border-strong);
  color: var(--text-primary);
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

.cmdk-row[data-active="true"],
.cmdk-row:hover {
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
</style>
