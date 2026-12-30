import type { Ref } from "vue"
import { onBeforeUnmount, ref, watch } from "vue"

export type DialogMotionState = "closed" | "entering" | "open" | "closing"

export interface UseAnimatedDialogOptions {
  isOpen: Ref<boolean>
  close: () => void
  dialogEl: Ref<HTMLDialogElement | null>
  panelEl: Ref<HTMLElement | null>
  onBeforeOpen?: () => void
  onAfterOpen?: () => void
}

const EXIT_FALLBACK_MS = 220

let lastExternalTrigger: WeakRef<HTMLElement> | null = null

export function useAnimatedDialog(options: UseAnimatedDialogOptions) {
  const { isOpen, close, dialogEl, panelEl, onBeforeOpen, onAfterOpen } = options
  const state = ref<DialogMotionState>("closed")

  let runId = 0
  let rafId: number | null = null
  let closeTimer: ReturnType<typeof setTimeout> | null = null
  let triggerEl: HTMLElement | null = null

  function clearPending() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    if (closeTimer !== null) {
      clearTimeout(closeTimer)
      closeTimer = null
    }
  }

  function setState(next: DialogMotionState) {
    state.value = next
    if (dialogEl.value)
      dialogEl.value.dataset.state = next
  }

  function captureTrigger() {
    if (typeof document === "undefined")
      return
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== document.body && active !== document.documentElement) {
      if (!active.closest("dialog")) {
        lastExternalTrigger = new WeakRef(active)
        triggerEl = active
      }
      else {
        triggerEl = lastExternalTrigger?.deref() ?? null
      }
    }
    else {
      triggerEl = null
    }
  }

  function closeNativeAndRestoreFocus(dialog: HTMLDialogElement) {
    const savedTrigger = triggerEl
    triggerEl = null

    const activeBeforeClose = typeof document !== "undefined" && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
    const activeInOtherDialog = Boolean(
      activeBeforeClose
      && !dialog.contains(activeBeforeClose)
      && activeBeforeClose.closest("dialog[open]"),
    )

    if (dialog.open)
      dialog.close()

    if (typeof document === "undefined")
      return

    if (activeInOtherDialog && activeBeforeClose && activeBeforeClose.isConnected) {
      if (document.activeElement !== activeBeforeClose)
        activeBeforeClose.focus({ preventScroll: true })
      return
    }

    if (
      savedTrigger
      && savedTrigger.isConnected
      && savedTrigger.getClientRects().length > 0
      && (document.activeElement === document.body
        || document.activeElement === document.documentElement
        || dialog.contains(document.activeElement))
    ) {
      savedTrigger.focus({ preventScroll: true })
    }
  }

  watch(isOpen, (open) => {
    const dialog = dialogEl.value
    if (!dialog)
      return

    const currentRun = ++runId
    clearPending()

    if (open) {
      onBeforeOpen?.()

      if (dialog.open) {
        setState("open")
        onAfterOpen?.()
        return
      }

      captureTrigger()
      setState("entering")
      dialog.showModal()
      void dialog.offsetWidth
      if (panelEl.value)
        void panelEl.value.offsetWidth

      rafId = requestAnimationFrame(() => {
        rafId = null
        if (currentRun !== runId || !isOpen.value || !dialog.open)
          return
        setState("open")
        onAfterOpen?.()
      })
      return
    }

    if (!dialog.open) {
      setState("closed")
      triggerEl = null
      return
    }

    setState("closing")
    void dialog.offsetWidth
    const panel = panelEl.value
    if (panel)
      void panel.offsetWidth

    const animations = [
      ...new Set([
        ...(panel ? panel.getAnimations() : []),
        ...dialog.getAnimations(),
      ]),
    ]

    let settled = false
    const finalizeClose = () => {
      if (settled)
        return
      settled = true
      if (closeTimer !== null) {
        clearTimeout(closeTimer)
        closeTimer = null
      }
      if (currentRun !== runId || isOpen.value)
        return
      setState("closed")
      closeNativeAndRestoreFocus(dialog)
    }

    closeTimer = setTimeout(finalizeClose, EXIT_FALLBACK_MS)
    void Promise.allSettled(animations.map(animation => animation.finished)).then(finalizeClose)
  })

  function handleNativeForceClose() {
    const dialog = dialogEl.value
    if (dialog?.open)
      return
    runId += 1
    clearPending()
    setState("closed")
    triggerEl = null
    if (isOpen.value)
      close()
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === dialogEl.value)
      close()
  }

  onBeforeUnmount(() => {
    runId += 1
    clearPending()
  })

  return {
    state,
    handleNativeForceClose,
    handleBackdropClick,
  }
}
