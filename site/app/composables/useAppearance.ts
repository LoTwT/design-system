import { onBeforeUnmount, onMounted } from "vue"

const STORAGE_KEY = "ayingott-appearance"

export function useAppearance() {
  const isDark = useState<boolean>("ayingott-appearance-dark", () => false)

  function syncFromDom() {
    if (typeof document === "undefined")
      return
    isDark.value = document.documentElement.classList.contains("dark")
  }

  function setDark(next: boolean) {
    isDark.value = next
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", next)
    }
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light")
    }
    catch {
      // Ignore storage access failures in restricted browsing modes.
    }
  }

  function toggle() {
    setDark(!isDark.value)
  }

  if (import.meta.client) {
    let observer: MutationObserver | undefined
    onMounted(() => {
      syncFromDom()
      observer = new MutationObserver(syncFromDom)
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      })
    })
    onBeforeUnmount(() => {
      observer?.disconnect()
    })
  }

  return {
    isDark,
    setDark,
    toggle,
  }
}
