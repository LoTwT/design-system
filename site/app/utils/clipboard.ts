export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    }
    catch {
      // Fall through to execCommand fallback in restricted contexts.
    }
  }
  if (typeof document === "undefined")
    return false
  const textarea = document.createElement("textarea")
  textarea.value = text
  textarea.setAttribute("readonly", "")
  textarea.style.position = "fixed"
  textarea.style.top = "-9999px"
  document.body.appendChild(textarea)
  textarea.select()
  try {
    return document.execCommand("copy")
  }
  catch {
    return false
  }
  finally {
    document.body.removeChild(textarea)
  }
}
