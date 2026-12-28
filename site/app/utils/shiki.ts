import type { Highlighter } from "shiki"
import { createCssVariablesTheme, createHighlighter } from "shiki"

const ayingottShikiTheme = createCssVariablesTheme({
  name: "ayingott",
  variablePrefix: "--shiki-",
  variableDefaults: {},
  fontStyle: true,
})

const supportedLangs = [
  "css",
  "html",
  "json",
  "bash",
  "sh",
  "ts",
  "tsx",
  "js",
  "vue",
  "markdown",
] as const

const langAliases: Record<string, string> = {
  shell: "bash",
  zsh: "bash",
  console: "bash",
  typescript: "ts",
  javascript: "js",
  txt: "text",
  plaintext: "text",
  md: "markdown",
}

let highlighterPromise: Promise<Highlighter> | undefined

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: [ayingottShikiTheme],
      langs: [...supportedLangs],
    })
  }
  return highlighterPromise
}

export async function highlightCode(code: string, rawLang?: string): Promise<string> {
  const normalized = (rawLang || "text").trim().toLowerCase()
  const mapped = langAliases[normalized] ?? normalized
  const lang = (supportedLangs as readonly string[]).includes(mapped) ? mapped : "text"
  const highlighter = await getHighlighter()
  return highlighter.codeToHtml(code.replace(/\n$/, ""), {
    lang,
    theme: "ayingott",
  })
}
