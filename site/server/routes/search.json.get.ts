import { queryCollection } from "@nuxt/content/server"

interface SearchEntry {
  title: string
  path: string
  group: string
  description: string
  keywords: string
}

// Strip CJK code points from search index snippets so opening ⌘K or searching
// English routes never triggers the 7.65 MiB LXGW WenKai font download.
function stripCjk(input: string): string {
  return input
    .replace(/[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function groupForPath(path: string): string {
  if (path.startsWith("/tokens"))
    return "Tokens"
  if (path.startsWith("/utilities"))
    return "Utilities"
  if (path.startsWith("/recipes"))
    return "Recipes"
  return "Guide"
}

function collectText(node: unknown, out: string[]): void {
  if (typeof node === "string") {
    out.push(node)
    return
  }
  if (Array.isArray(node)) {
    for (const item of node)
      collectText(item, out)
    return
  }
  if (node && typeof node === "object" && "value" in node) {
    collectText((node as { value: unknown }).value, out)
  }
}

export default defineEventHandler(async (event) => {
  const docs = await queryCollection(event, "docs").all()
  const entries: SearchEntry[] = []

  for (const doc of docs) {
    const rawParts: string[] = []
    if (doc.body && typeof doc.body === "object" && "value" in doc.body) {
      collectText((doc.body as { value: unknown }).value, rawParts)
    }
    const text = stripCjk(rawParts.join(" "))
    const tokens = [...new Set([...text.matchAll(/--[a-z][a-z0-9-]*/g)].map(m => m[0]))]
    const cleanTitle = stripCjk(doc.title || doc.path)
    const cleanDesc = stripCjk(doc.description || "")
    const snippet = text.slice(0, 600)

    entries.push({
      title: cleanTitle,
      path: doc.path,
      group: doc.section || groupForPath(doc.path),
      description: cleanDesc,
      keywords: [cleanTitle, cleanDesc, doc.path, ...tokens, snippet].filter(Boolean).join(" "),
    })
  }

  entries.sort((a, b) => a.path.localeCompare(b.path))
  return entries
})
