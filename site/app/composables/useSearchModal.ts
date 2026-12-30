export function useSearchModal() {
  const isOpen = useState<boolean>("ayingott-search-open", () => false)
  const drawerOpen = useState<boolean>("ayingott-drawer-open", () => false)

  function open() {
    if (drawerOpen.value)
      drawerOpen.value = false
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  function toggle() {
    if (isOpen.value)
      close()
    else
      open()
  }

  return {
    isOpen,
    open,
    close,
    toggle,
  }
}

export function useMobileDrawer() {
  const isOpen = useState<boolean>("ayingott-drawer-open", () => false)
  const searchOpen = useState<boolean>("ayingott-search-open", () => false)

  function open() {
    if (searchOpen.value)
      searchOpen.value = false
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  return {
    isOpen,
    open,
    close,
  }
}
