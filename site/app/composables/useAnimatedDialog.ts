import type { Ref } from "vue"
import { onBeforeUnmount, onMounted, ref, watch } from "vue"

export type DialogMotionState = "closed" | "entering" | "open" | "closing"

export interface UseAnimatedDialogOptions {
  isOpen: Ref<boolean>
  close: () => void
  dialogEl: Ref<HTMLDialogElement | null>
  panelEl: Ref<HTMLElement | null>
  onBeforeOpen?: () => void
  onAfterOpen?: () => void
}

interface AnimatedDialogController {
  isNativeOpen: () => boolean
  forceCloseForHandoff: () => HTMLElement | null
}

const EXIT_FALLBACK_MS = 220

const activeDialogControllers = new Set<AnimatedDialogController>()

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

  function restoreTriggerFocus(savedTrigger: HTMLElement | null, dialog: HTMLDialogElement | null) {
    if (typeof document === "undefined" || !savedTrigger)
      return
    if (
      savedTrigger.isConnected
      && savedTrigger.getClientRects().length > 0
      && (document.activeElement === document.body
        || document.activeElement === document.documentElement
        || (dialog ? dialog.contains(document.activeElement) : false))
    ) {
      savedTrigger.focus({ preventScroll: true })
    }
  }

  function forceCloseForHandoff(): HTMLElement | null {
    const dialog = dialogEl.value
    const savedTrigger = triggerEl
    triggerEl = null
    runId += 1
    clearPending()
    setState("closed")
    if (dialog?.open)
      dialog.close()
    if (isOpen.value)
      close()
    return savedTrigger
  }

  const controller: AnimatedDialogController = {
    isNativeOpen: () => Boolean(dialogEl.value?.open),
    forceCloseForHandoff,
  }

  onMounted(() => {
    activeDialogControllers.add(controller)
  })

  function closeOtherOpenDialogs(): { occurred: boolean, trigger: HTMLElement | null } {
    let occurred = false
    let inheritedTrigger: HTMLElement | null = null
    for (const other of activeDialogControllers) {
      if (other !== controller && other.isNativeOpen()) {
        const otherTrigger = other.forceCloseForHandoff()
        if (!occurred) {
          occurred = true
          inheritedTrigger = otherTrigger
        }
      }
    }
    return { occurred, trigger: inheritedTrigger }
  }

  function captureTrigger(handoff: { occurred: boolean, trigger: HTMLElement | null }) {
    if (handoff.occurred) {
      triggerEl = handoff.trigger
      return
    }
    if (typeof document === "undefined") {
      triggerEl = null
      return
    }
    const active = document.activeElement
    if (
      active instanceof HTMLElement
      && active !== document.body
      && active !== document.documentElement
      && !active.closest("dialog")
    ) {
      triggerEl = active
    }
    else {
      triggerEl = null
    }
  }

  function closeNativeAndRestoreFocus(dialog: HTMLDialogElement) {
    const savedTrigger = triggerEl
    triggerEl = null

    if (dialog.open)
      dialog.close()

    restoreTriggerFocus(savedTrigger, dialog)
  }

  watch(isOpen, (open) => {
    const dialog = dialogEl.value
    if (!dialog)
      return

    const currentRun = ++runId
    clearPending()

    if (open) {
      const handoff = closeOtherOpenDialogs()
      onBeforeOpen?.()

      if (dialog.open) {
        setState("open")
        onAfterOpen?.()
        return
      }

      captureTrigger(handoff)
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

    if (!dialog.open || state.value === "entering") {
      setState("closed")
      closeNativeAndRestoreFocus(dialog)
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

  function handleCancel(event: Event) {
    if (isOpen.value && event.cancelable) {
      event.preventDefault()
      close()
      return
    }
    runId += 1
    clearPending()
    setState("closed")
  }

  function handleNativeForceClose() {
    const dialog = dialogEl.value
    if (dialog?.open)
      return
    const savedTrigger = triggerEl
    triggerEl = null
    runId += 1
    clearPending()
    setState("closed")
    if (isOpen.value)
      close()
    restoreTriggerFocus(savedTrigger, dialog)
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === dialogEl.value)
      close()
  }

  onBeforeUnmount(() => {
    activeDialogControllers.delete(controller)
    triggerEl = null
    runId += 1
    clearPending()
  })

  return {
    state,
    handleCancel,
    handleNativeForceClose,
    handleBackdropClick,
  }
}
