import { execFileSync } from "node:child_process"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import postcss from "postcss"

const packageDir = dirname(dirname(fileURLToPath(import.meta.url)))
const tmpDir = mkdtempSync(join(tmpdir(), "ayingott-theme-smoke-"))
const input = join(packageDir, "test", "smoke.package.css")
const output = join(tmpDir, "smoke.css")
const themeOnlyInput = join(packageDir, "test", "smoke.theme-only.css")
const themeOnlyOutput = join(tmpDir, "smoke.theme-only.output.css")
const namespaceInput = join(tmpDir, "smoke.namespaces.css")
const namespaceOutput = join(tmpDir, "smoke.namespaces.output.css")
// README contract: which token namespaces Tailwind turns into utilities.
const generatedUtilities = ["size-icon-md", "border-surface", "border-thick", "opacity-disabled", "ease-standard", "aspect-portrait", "max-w-content", "animate-fade-in", "z-(--z-modal)"]
const variableOnlyUtilities = ["z-modal", "duration-fast", "duration-relaxed", "transition-interactive", "gap-page", "grid-cols-page", "border-style-dashed"]

try {
execFileSync("python3", ["-B", join(packageDir, "test/vendor-wenkai.py")], { stdio: "inherit" })

writeFileSync(namespaceInput, `@import "${join(packageDir, "node_modules/tailwindcss/index.css")}" source(none);
@import "${join(packageDir, "src/index.css")}";

@source inline("${[...generatedUtilities, ...variableOnlyUtilities].join(" ")}");
`)

for (const [fixtureInput, fixtureOutput] of [
  [input, output],
  [themeOnlyInput, themeOnlyOutput],
  [namespaceInput, namespaceOutput],
]) {
  execFileSync("pnpm", ["exec", "tailwindcss", "-i", fixtureInput, "-o", fixtureOutput], {
    cwd: packageDir,
    stdio: "inherit",
  })
}

const css = readFileSync(output, "utf8")
const themeOnlyCss = readFileSync(themeOnlyOutput, "utf8")
const compiled = postcss.parse(css, { from: output })
const fontFaces = []
const fontSource = postcss.parse(readFileSync(join(packageDir, "src/fonts.css"), "utf8"))
const fontNotices = readFileSync(join(packageDir, "THIRD_PARTY_NOTICES.md"), "utf8")
fontSource.walkAtRules("font-face", rule => {
  const face = Object.fromEntries(rule.nodes.filter(node => node.type === "decl").map(node => [node.prop, node.value]))
  fontFaces.push(face)
  const asset = face.src?.match(/url\("\.\/(fonts\/[^\"]+\.woff2)"\)/)?.[1]
  if (!asset)
    throw new Error(`Bundled font must reference a relative WOFF2 asset: ${face.src}`)
  const bytes = readFileSync(join(packageDir, "src", asset))
  const hash = createHash("sha256").update(bytes).digest("hex")
  if (bytes.toString("ascii", 0, 4) !== "wOF2" || !fontNotices.includes(hash))
    throw new Error(`Invalid WOFF2 or missing checksum in notices: ${asset}`)
})
const parseUnicodeRanges = (value) => value.split(",").map(range => {
  const [start, end = start] = range.trim().replace(/^U\+/i, "").split("-")
  return [Number.parseInt(start, 16), Number.parseInt(end, 16)]
})
const rangesOverlap = (left, right) => left.some(([aStart, aEnd]) =>
  right.some(([bStart, bEnd]) => aStart <= bEnd && bStart <= aEnd))

const wenkaiFamily = '"LXGW WenKai Opt-In"'
const wenkaiFaces = fontFaces.filter(face => face["font-family"] === wenkaiFamily)
if (wenkaiFaces.length !== 2)
  throw new Error("WenKai must expose exactly Regular and Medium")
const wenkaiRangesByWeight = new Map()
for (const weight of ["400", "500"]) {
  const face = wenkaiFaces.find(face => face["font-weight"] === weight)
  if (!face || face["font-display"] !== "swap" || face["font-style"] !== "normal" || !face.src.includes(`lxgw-wenkai-${weight}-normal.woff2`))
    throw new Error(`WenKai ${weight} must use its corresponding normal face with swap loading`)
  const ranges = parseUnicodeRanges(face["unicode-range"])
  wenkaiRangesByWeight.set(weight, ranges)
  const includes = character => ranges.some(([start, end]) => character.codePointAt(0) >= start && character.codePointAt(0) <= end)
  if (![..."霞鹜文楷中文繁體，。！？"].every(includes) || [..."ABCxyz0123"].some(includes))
    throw new Error(`WenKai ${weight} ranges must cover Chinese without replacing Latin`)
  if (["\uFE0E", "\uFE0F"].some(includes))
    throw new Error(`WenKai ${weight} must exclude emoji/text presentation selectors`)
}
const wenkaiAllRanges = [...wenkaiRangesByWeight.values()].flat()
const nonWenkaiFacesByFamily = new Map()
for (const face of fontFaces) {
  if (face["font-family"] === wenkaiFamily)
    continue
  const ranges = parseUnicodeRanges(face["unicode-range"])
  if (rangesOverlap(ranges, wenkaiAllRanges))
    throw new Error(`Non-WenKai face ${face["font-family"]} (${face.src}) must not overlap WenKai CJK unicode-range`)
  const group = nonWenkaiFacesByFamily.get(face["font-family"]) ?? []
  for (const prev of group) {
    if (prev["font-weight"] === face["font-weight"] && rangesOverlap(prev.ranges, ranges))
      throw new Error(`Subsets of ${face["font-family"]} must have disjoint unicode-ranges`)
  }
  group.push({ ...face, ranges })
  nonWenkaiFacesByFamily.set(face["font-family"], group)
}
// An unscoped family name like "LXGW WenKai" would match a locally installed full WenKai when fonts.css is not loaded.
const typographyPath = join(packageDir, "src/foundation/typography.css")
const typographyAst = postcss.parse(readFileSync(typographyPath, "utf8"), { from: typographyPath })
const fontRoleDecls = new Map()
typographyAst.walkDecls(/^--font-(display|sans|reading|mono)$/, decl => {
  const list = fontRoleDecls.get(decl.prop) ?? []
  list.push(decl.value.trim())
  fontRoleDecls.set(decl.prop, list)
})
for (const role of ["display", "sans", "reading", "mono"]) {
  const prop = `--font-${role}`
  const values = fontRoleDecls.get(prop) ?? []
  if (values.length !== 1)
    throw new Error(`${prop} must be declared once in typography.css; found ${values.length}`)
  const families = values[0].split(",").map(token => token.trim()).filter(Boolean)
  const wenkaiTokens = families.filter(token => /lxgw|wenkai/i.test(token))
  if (wenkaiTokens.length !== 1 || !families.includes(wenkaiFamily) || wenkaiTokens.some(token => token !== wenkaiFamily))
    throw new Error(`${prop} must reference only the opt-in WenKai family ${wenkaiFamily} once; received ${JSON.stringify(families)}`)
}
function verifyWenKaiLicense(notices) {
  const text = notices.match(/```text\r?\n([\s\S]*?)\r?\n```/)?.[1] ?? ""
  const normalized = text.replaceAll("\r\n", "\n").split("\n").map(line => line.trimEnd()).join("\n").trim()
  // Complete v1.522 OFL.txt, including both copyright notices; normalize only
  // line endings and trailing whitespace, not the license wording.
  const digest = createHash("sha256").update(normalized).digest("hex")
  if (digest !== "56d993776ca24f083170c9b88bbafb6ad6f835abdf27d20df86aea18531a205b")
    throw new Error("WenKai must retain the complete upstream OFL text")
}
verifyWenKaiLicense(fontNotices)
verifyWenKaiLicense(fontNotices.replaceAll("\n", "\r\n"))
for (const incomplete of [
  fontNotices.replace(/\nPREAMBLE[\s\S]*?\n```/, "\n```"),
  fontNotices.replace("1) Neither the Font Software nor any of its individual components,", ""),
]) {
  assert.throws(() => verifyWenKaiLicense(incomplete), /complete upstream OFL text/)
}

for (const [utility, properties] of [
  ["touch-target", ["min-width", "min-height"]],
  ["touch-target-inline", ["min-height"]],
]) {
  const rules = []
  compiled.walkRules(`.${utility}`, rule => rules.push(rule))
  if (rules.length !== 1)
    throw new Error(`Expected one compiled .${utility} rule`)
  for (const property of properties) {
    const declarations = rules[0].nodes.filter(node => node.type === "decl" && node.prop === property)
    if (declarations.length !== 1 || declarations[0].value !== "var(--touch-target-min)")
      throw new Error(`Compiled .${utility} must constrain ${property} with --touch-target-min`)
  }
}
// The pinned theme-only baseline has no utilities layer, so utility behavior is
// asserted on the package build, which imports Tailwind.
function compiledRuleText(selector) {
  const rules = []
  compiled.walkRules(selector, rule => rules.push(rule))
  if (rules.length !== 1)
    throw new Error(`Expected one compiled ${selector} rule`)
  return rules[0].toString().replace(/\s+/g, " ")
}
function compiledRulesText(selector) {
  const rules = []
  compiled.walkRules(selector, rule => rules.push(rule))
  if (rules.length === 0)
    throw new Error(`Expected at least one compiled ${selector} rule`)
  return rules.map(rule => rule.toString().replace(/\s+/g, " ")).join(" ")
}
const namespaceSelectors = new Set()
postcss.parse(readFileSync(namespaceOutput, "utf8")).walkRules(rule => namespaceSelectors.add(rule.selector))
const utilitySelector = utility => `.${utility.replace(/[^\w-]/g, character => `\\${character}`)}`
for (const utility of generatedUtilities) {
  if (!namespaceSelectors.has(utilitySelector(utility)))
    throw new Error(`Expected token namespace utility .${utility}`)
}
for (const utility of variableOnlyUtilities) {
  if (namespaceSelectors.has(utilitySelector(utility)))
    throw new Error(`.${utility} must stay variable-only, or update the README namespace contract`)
}
const darkUtility = compiledRuleText(".dark\\:bg-lavender-300")
if (!darkUtility.includes("&:where(.dark, .dark *)") || darkUtility.includes("prefers-color-scheme"))
  throw new Error("dark: variant must follow the .dark class, not prefers-color-scheme")
// Chromium forces these values in forced-colors mode, so the browser contract
// cannot observe a missing fallback; keep the authored fallbacks pinned here.
for (const [utility, fallbacks] of [
  ["focus-ring", [
    "@media (prefers-contrast: more) { outline-width: 3px; box-shadow: none; }",
    "@media (forced-colors: active) { outline-color: Highlight; box-shadow: none; }",
  ]],
  ["focus-ring-inset", [
    "@media (prefers-contrast: more) { outline-width: 3px; box-shadow: none; }",
    "@media (forced-colors: active) { outline-color: Highlight; box-shadow: none; }",
  ]],
  ["focus-ring-on-accent", [
    "@media (prefers-contrast: more) { outline-width: 3px; box-shadow: none; }",
    "@media (forced-colors: active) { outline-color: Highlight; box-shadow: none; }",
  ]],
]) {
  const text = compiledRuleText(`.${utility}`)
  for (const fallback of fallbacks) {
    if (!text.includes(fallback))
      throw new Error(`Compiled .${utility} must keep fallback: ${fallback}`)
  }
}

const scrollbarThinText = compiledRulesText(".scrollbar-thin")
for (const fragment of [
  "scrollbar-width: thin;",
  "scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);",
  "@media (prefers-contrast: more) { scrollbar-color: var(--border-strong) var(--scrollbar-track); }",
  "@media (forced-colors: active) { scrollbar-color: auto; }",
  "@supports not (scrollbar-color: auto)",
  "&::-webkit-scrollbar { width: 6px; height: 6px; }",
  "&::-webkit-scrollbar-track { background: var(--scrollbar-track); }",
  "&::-webkit-scrollbar-thumb { border-radius: var(--radius-full); background: var(--scrollbar-thumb); @media (prefers-contrast: more) { background: var(--border-strong); } }",
  "&::-webkit-scrollbar-thumb:hover { background: var(--scrollbar-thumb-hover); @media (prefers-contrast: more) { background: var(--border-strong); } }",
]) {
  if (!scrollbarThinText.includes(fragment))
    throw new Error(`Compiled .scrollbar-thin must keep: ${fragment}`)
}
const scrollbarNoneText = compiledRulesText(".scrollbar-none")
for (const fragment of [
  "scrollbar-width: none;",
  "@supports not (scrollbar-width: none) { &::-webkit-scrollbar { display: none; } }",
]) {
  if (!scrollbarNoneText.includes(fragment))
    throw new Error(`Compiled .scrollbar-none must keep: ${fragment}`)
}

const themeOnlyAst = postcss.parse(themeOnlyCss, { from: themeOnlyOutput })

function enclosingLayerPath(node) {
  const layers = []
  let cursor = node.parent
  while (cursor && cursor.type !== "root") {
    if (cursor.type === "atrule" && cursor.name === "layer" && cursor.params.trim())
      layers.unshift(cursor.params.trim())
    cursor = cursor.parent
  }
  return layers.join(".")
}

function resolveLayerOrder(ast) {
  const order = []
  const seen = new Set()
  const record = (name) => {
    if (name && !seen.has(name)) {
      seen.add(name)
      order.push(name)
    }
  }
  ast.walkAtRules("layer", (atRule) => {
    if (atRule.parent?.type !== "root")
      return
    if (!atRule.nodes) {
      for (const name of atRule.params.split(",").map(part => part.trim()).filter(Boolean))
        record(name)
    }
    else {
      record(atRule.params.trim())
    }
  })
  return order
}

function assertCompiledThemeLayering(ast, label) {
  let hasThemeRoot = false
  let hasThemeDark = false
  let hasBaseLayer = false
  ast.walkAtRules("layer", (atRule) => {
    if (atRule.parent?.type === "root" && atRule.nodes && atRule.params.trim() === "base")
      hasBaseLayer = true
  })
  ast.walkRules((rule) => {
    const selectors = rule.selectors.map(selector => selector.trim())
    const targetsThemeRootOrDark = selectors.some(selector => selector === ":root" || selector === ":host" || selector === ".dark")
    if (!targetsThemeRootOrDark)
      return
    const hasCustomProp = rule.nodes?.some(node => node.type === "decl" && node.prop.startsWith("--"))
    const layer = enclosingLayerPath(rule)
    if (hasCustomProp && layer !== "theme")
      throw new Error(`${label}: custom-property rule ${rule.selector} leaked outside @layer theme (found layer=${layer || "<unlayered>"})`)
    if (layer === "")
      throw new Error(`${label}: unlayered ${rule.selector} rule is not allowed`)
    if (layer === "theme") {
      if (selectors.includes(":root"))
        hasThemeRoot = true
      if (selectors.includes(".dark"))
        hasThemeDark = true
    }
  })
  if (!hasThemeRoot || !hasThemeDark)
    throw new Error(`${label}: @layer theme must contain both :root and .dark rules (root=${hasThemeRoot}, dark=${hasThemeDark})`)
  if (hasBaseLayer) {
    const order = resolveLayerOrder(ast)
    const themeIndex = order.indexOf("theme")
    const baseIndex = order.indexOf("base")
    if (themeIndex === -1 || baseIndex === -1 || themeIndex >= baseIndex)
      throw new Error(`${label}: @layer theme must precede @layer base; resolved order=${JSON.stringify(order)}`)
  }
}

assertCompiledThemeLayering(compiled, "smoke.css")
assertCompiledThemeLayering(themeOnlyAst, "smoke.theme-only.output.css")

const syntaxKeywordDecls = []
themeOnlyAst.walkDecls("--color-syntax-keyword", (decl) => {
  const rule = decl.parent
  const layer = enclosingLayerPath(rule)
  syntaxKeywordDecls.push({
    layer,
    selectors: rule.selectors.map(selector => selector.trim()),
    value: decl.value.trim().toLowerCase(),
  })
})
if (syntaxKeywordDecls.length < 2 || syntaxKeywordDecls.some(entry => entry.layer !== "theme"))
  throw new Error(`theme-only --color-syntax-keyword declarations must all reside in @layer theme; received ${JSON.stringify(syntaxKeywordDecls)}`)
const lastSyntaxRootIndex = syntaxKeywordDecls.findLastIndex(entry => entry.selectors.includes(":root"))
const darkSyntaxIndex = syntaxKeywordDecls.findLastIndex(entry => entry.selectors.includes(".dark"))
if (
  lastSyntaxRootIndex === -1
  || darkSyntaxIndex === -1
  || darkSyntaxIndex <= lastSyntaxRootIndex
  || syntaxKeywordDecls[darkSyntaxIndex].value !== "#d6c2ff"
) {
  throw new Error(`theme-only .dark --color-syntax-keyword must follow :root/:host inside @layer theme with #d6c2ff; received ${JSON.stringify(syntaxKeywordDecls)}`)
}

const motionEnterDecls = []
themeOnlyAst.walkRules(":root", rule => {
  if (enclosingLayerPath(rule) !== "theme")
    return
  for (const node of rule.nodes) {
    if (node.type === "decl" && node.prop === "--motion-duration-enter")
      motionEnterDecls.push(node.value.trim())
  }
})
if (motionEnterDecls.length !== 1 || motionEnterDecls[0] !== "var(--duration-relaxed)")
  throw new Error(`Compiled @layer theme :root must preserve --motion-duration-enter: var(--duration-relaxed); received ${JSON.stringify(motionEnterDecls)}`)

const parseCss = (file) => {
  const fullPath = join(packageDir, file)
  return postcss.parse(readFileSync(fullPath, "utf8"), { from: fullPath })
}

function topLevelScope(decl) {
  const parent = decl.parent
  if (!parent)
    return null
  if (parent.type === "atrule" && parent.name === "theme" && parent.parent?.type === "root")
    return `@theme ${parent.params.trim()}`.trim()
  if (
    parent.type === "rule"
    && parent.parent?.type === "atrule"
    && parent.parent.name === "layer"
    && parent.parent.params.trim() === "theme"
    && parent.parent.parent?.type === "root"
  ) {
    return `@layer theme ${parent.selector.trim()}`
  }
  return null
}

{
  const scopeSample = postcss.parse(`
    @theme static { --a: 1; }
    @layer theme {
      :root { --b: 2; }
      .dark { --c: 3; }
    }
    :root { --d: 4; }
    .dark { --e: 5; }
    @layer base { :root { --f: 6; } }
  `)
  const scopes = {}
  scopeSample.walkDecls(decl => {
    scopes[decl.prop] = topLevelScope(decl)
  })
  assert.deepEqual(scopes, {
    "--a": "@theme static",
    "--b": "@layer theme :root",
    "--c": "@layer theme .dark",
    "--d": null,
    "--e": null,
    "--f": null,
  })
}

function isDarkScoped(decl) {
  let node = decl.parent
  while (node && node.type !== "root") {
    if (node.type === "rule" && node.selectors.every(selector => /^\.dark(?=$|[\s.:[#>,+~])/.test(selector.trim())))
      return true
    node = node.parent
  }
  return false
}

function skipQuotedString(text, start) {
  const quote = text[start]
  let cursor = start + 1
  while (cursor < text.length) {
    if (text[cursor] === "\\") {
      cursor += 2
      continue
    }
    if (text[cursor] === quote)
      return cursor + 1
    cursor += 1
  }
  return cursor
}

function extractVarRefs(value) {
  const refs = []
  let index = 0
  while (index < value.length) {
    const ch = value[index]
    if (ch === '"' || ch === "'") {
      index = skipQuotedString(value, index)
      continue
    }
    if (
      value.slice(index, index + 4).toLowerCase() === "var("
      && (index === 0 || !/[A-Za-z0-9_-]/.test(value[index - 1]))
    ) {
      const startArgs = index + 4
      let depth = 1
      let cursor = startArgs
      let commaIndex = -1
      while (cursor < value.length && depth > 0) {
        const current = value[cursor]
        if (current === '"' || current === "'") {
          cursor = skipQuotedString(value, cursor)
          continue
        }
        if (current === "(") {
          depth += 1
        }
        else if (current === ")") {
          depth -= 1
          if (depth === 0)
            break
        }
        else if (current === "," && depth === 1 && commaIndex === -1) {
          commaIndex = cursor
        }
        cursor += 1
      }
      if (depth !== 0)
        throw new Error(`Unbalanced var() expression in CSS value: ${value}`)
      const rawName = (commaIndex === -1 ? value.slice(startArgs, cursor) : value.slice(startArgs, commaIndex)).trim()
      if (!rawName.startsWith("--") || rawName.length <= 2)
        throw new Error(`Invalid var() target in CSS value: ${value}`)
      refs.push(rawName.slice(2))
      if (commaIndex !== -1)
        refs.push(...extractVarRefs(value.slice(commaIndex + 1, cursor)))
      index = cursor + 1
      continue
    }
    index += 1
  }
  return refs
}

assert.deepEqual(
  extractVarRefs("var(--outer, var(--inner, rgb(22 22 21 / 0.1))) max(var(--a), var(--b, ')'))"),
  ["outer", "inner", "a", "b"],
)
assert.throws(() => extractVarRefs("var(--unclosed, rgb(1 2 3)"), /Unbalanced var\(\)/)

const readCssVars = (file) => {
  const vars = []
  parseCss(file).walkDecls(decl => {
    if (decl.prop.startsWith("--"))
      vars.push(decl.prop.slice(2))
  })
  return vars
}

const readCssVarMap = (file, scopes = ["@theme static", "@layer theme :root"]) => {
  const allowed = new Set(scopes)
  const vars = {}
  parseCss(file).walkDecls(decl => {
    if (!decl.prop.startsWith("--"))
      return
    const scope = topLevelScope(decl)
    if (!scope || !allowed.has(scope))
      return
    vars[decl.prop.slice(2)] = decl.value.trim()
  })
  return vars
}

const listCssFiles = (dir) => readdirSync(join(packageDir, dir))
  .filter((file) => file.endsWith(".css"))
  .map((file) => `${dir}/${file}`)

const tokenSourceFiles = [
  ...listCssFiles("src/foundation"),
  ...listCssFiles("src/layers"),
  ...listCssFiles("src/semantic"),
]
const staticScanFiles = [
  ...tokenSourceFiles,
  ...listCssFiles("src/utilities"),
  "src/base.css",
]

const paperDeclared = new Set()
const darkDeclared = []
const unknownVarScopes = []
const allDeclared = new Set()
const varReferences = []

for (const file of staticScanFiles) {
  parseCss(file).walkDecls(decl => {
    if (decl.prop.startsWith("--")) {
      const name = decl.prop.slice(2)
      allDeclared.add(name)
      const scope = topLevelScope(decl)
      if (scope === "@theme static" || scope === "@layer theme :root")
        paperDeclared.add(name)
      else if (scope === "@layer theme .dark")
        darkDeclared.push({ file, name })
      else
        unknownVarScopes.push({ file, prop: decl.prop, parent: decl.parent?.selector ?? decl.parent?.name ?? "<unknown>" })
    }
    for (const ref of extractVarRefs(decl.value)) {
      varReferences.push({ file, prop: decl.prop, ref, dark: isDarkScoped(decl) })
    }
  })
}

const danglingVarRefs = varReferences.filter(({ ref }) => !allDeclared.has(ref))
const missingPaperBaselineRefs = varReferences.filter(({ ref, dark }) => !dark && allDeclared.has(ref) && !paperDeclared.has(ref))
const darkOnlyKeys = darkDeclared.filter(({ name }) => !paperDeclared.has(name))

const missingTokenVars = [...new Set(tokenSourceFiles.flatMap(readCssVars))]
  .filter((token) => !css.includes(`--${token}:`))

const requiredOutput = [
  ["lavender utility", ".bg-lavender-500"],
  ["display font utility", ".font-display"],
  ["sans font utility", ".font-sans"],
  ["reading font utility", ".font-reading"],
  ["mono font utility", ".font-mono"],
  ["card radius utility", ".rounded-card"],
  ["card shadow utility", ".shadow-card"],
  ["focus shadow utility", ".shadow-focus"],
  ["focus ring utility", ".focus-ring"],
  ["focus ring on accent utility", ".focus-ring-on-accent"],
  ["touch target utility", ".touch-target"],
  ["scrollbar thin utility", ".scrollbar-thin"],
  ["scrollbar none utility", ".scrollbar-none"],
  ["surface semantic var", "--surface-canvas"],
  ["text semantic var", "--text-primary"],
  ["text accent hover semantic var", "--text-accent-hover"],
  ["scrim semantic var", "--scrim"],
  ["reading foreground var", "--reading-fg"],
  ["reading link var", "--reading-link"],
  ["reading measure var", "--reading-measure"],
  ["reading letter spacing var", "--reading-letter-spacing"],
  ["reading code font size var", "--reading-code-font-size"],
  ["reading focus var", "--reading-focus"],
  ["focus on accent var", "--focus-ring-on-accent-color"],
  ["success status foreground var", "--status-success-fg"],
  ["warning status background var", "--status-warning-bg"],
  ["danger status border var", "--status-danger-border"],
  ["info status foreground var", "--status-info-fg"],
  ["scrollbar thumb semantic var", "--scrollbar-thumb"],
  ["scrollbar thumb hover semantic var", "--scrollbar-thumb-hover"],
  ["scrollbar track semantic var", "--scrollbar-track"],
  ["surface border role var", "--border-width-surface"],
  ["control border role var", "--border-width-control"],
  ["dark selector", ".dark"],
  ["increased contrast override", "@media (prefers-contrast: more)"],
  ["forced colors override", "@media (forced-colors: active)"],
  ["forced colors focus", "Highlight"],
  ["forced colors link", "LinkText"],
  ["font face", "@font-face"],
  ["Source Sans 3 latin font", "source-sans-3-latin-wght-normal.woff2"],
  ["Source Sans 3 latin-ext font", "source-sans-3-latin-ext-wght-normal.woff2"],
  ["Paper Mono latin font", "paper-mono-latin-wght-normal.woff2"],
  ["Paper Mono extra font", "paper-mono-extra-wght-normal.woff2"],
  ["LXGW WenKai regular font", "lxgw-wenkai-400-normal.woff2"],
  ["LXGW WenKai medium font", "lxgw-wenkai-500-normal.woff2"],
]

const missing = requiredOutput.filter(([, needle]) => !css.includes(needle))
const forbiddenPackageOutput = [
  ["package-level reduced motion override", "@media (prefers-reduced-motion: reduce)"],
].filter(([, needle]) => css.includes(needle))
const forbiddenThemeOnlyOutput = [
  ["font-face declaration", "@font-face"],
  ["bundled font asset", ".woff2"],
  ["package-level reduced motion override", "@media (prefers-reduced-motion: reduce)"],
  ["global scrollbar-width rule", "scrollbar-width"],
  ["global scrollbar-color rule", "scrollbar-color"],
].filter(([, needle]) => themeOnlyCss.includes(needle))

const requiredFiles = [
  "src/index.css",
  "src/fonts.css",
  "src/fonts/source-sans-3-latin-wght-normal.woff2",
  "src/fonts/source-sans-3-latin-ext-wght-normal.woff2",
  "src/fonts/paper-mono-latin-wght-normal.woff2",
  "src/fonts/paper-mono-extra-wght-normal.woff2",
  "src/fonts/lxgw-wenkai-400-normal.woff2",
  "src/fonts/lxgw-wenkai-500-normal.woff2",
  "THIRD_PARTY_NOTICES.md",
].filter((file) => !existsSync(join(packageDir, file)))

function srgbToLinear(channel) {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(hex) {
  const normalized = hex.replace("#", "")
  const red = Number.parseInt(normalized.slice(0, 2), 16)
  const green = Number.parseInt(normalized.slice(2, 4), 16)
  const blue = Number.parseInt(normalized.slice(4, 6), 16)
  return 0.2126 * srgbToLinear(red) + 0.7152 * srgbToLinear(green) + 0.0722 * srgbToLinear(blue)
}

function contrastRatio(foreground, background) {
  const foregroundLuminance = relativeLuminance(foreground)
  const backgroundLuminance = relativeLuminance(background)
  const lighter = Math.max(foregroundLuminance, backgroundLuminance)
  const darker = Math.min(foregroundLuminance, backgroundLuminance)
  return (lighter + 0.05) / (darker + 0.05)
}

function resolveVar(name, maps, seen = new Set()) {
  if (seen.has(name))
    throw new Error(`Circular CSS var reference: ${[...seen, name].join(" -> ")}`)
  seen.add(name)

  const value = maps.findLast((map) => map[name] !== undefined)?.[name]
  if (!value)
    throw new Error(`Missing CSS var: --${name}`)

  const reference = value.match(/^var\(--([A-Za-z0-9_-]+)\)$/)
  return reference ? resolveVar(reference[1], maps, seen) : value
}

for (const [name, value] of Object.entries(readCssVarMap("src/foundation/spacing.css"))) {
  const step = name.match(/^spacing-(\d+)(-5)?$/)
  const expected = name === "spacing-px" ? "1px" : step && `${(Number(step[1]) + (step[2] ? 0.5 : 0)) * 0.25}rem`
  if (!expected)
    throw new Error(`--${name} is not a 0.25rem step-scale spacing token`)
  if (value !== expected && !(expected === "0rem" && value === "0"))
    throw new Error(`--${name} must follow the 0.25rem step scale: expected ${expected}, received ${value}`)
}
const zLayers = ["base", "raised", "sticky", "header", "overlay", "modal", "popover", "tooltip", "toast"]
const zIndex = readCssVarMap("src/layers/z-index.css")
const zValues = zLayers.map(layer => Number(zIndex[`z-${layer}`]))
if (Object.keys(zIndex).join() !== zLayers.map(layer => `z-${layer}`).join()
  || zValues.some((value, index) => !Number.isInteger(value) || (index > 0 && value <= zValues[index - 1])))
  throw new Error(`z-index layers must stay strictly ordered: ${zLayers.join(" < ")}`)

function verifyTouchTargetMinimum(source, file) {
  const ast = postcss.parse(source, { from: file })
  const unlayeredRoots = ast.nodes.filter(node => node.type === "rule" && node.selectors.length === 1 && node.selectors[0].trim() === ":root")
  assert.equal(unlayeredRoots.length, 0, `Expected :root in ${file} to be wrapped in @layer theme, not unlayered`)
  const themeLayers = ast.nodes.filter(node => node.type === "atrule" && node.name === "layer" && node.params.trim() === "theme")
  const roots = themeLayers.flatMap(layer =>
    (layer.nodes ?? []).filter(node => node.type === "rule" && node.selectors.length === 1 && node.selectors[0].trim() === ":root"),
  )
  const minimums = roots.flatMap(rule =>
    (rule.nodes ?? []).filter(node => node.type === "decl" && node.prop === "--touch-target-min"),
  )
  assert.equal(minimums.length, 1, `Expected exactly one CSS declaration --touch-target-min in ${file}`)
  assert.equal(minimums[0].value.trim(), "2.75rem", `Expected --touch-target-min: 2.75rem; received ${minimums[0].value.trim()}`)
  assert.equal(Boolean(minimums[0].important), false, "Expected --touch-target-min important=false")
}
assert.throws(
  () => verifyTouchTargetMinimum(":root { --touch-target-min: 2.75rem; }", "<unlayered-touch-target-fixture>"),
  /to be wrapped in @layer theme, not unlayered/,
)
assert.throws(
  () => verifyTouchTargetMinimum("@layer theme { :root {} }", "<missing-touch-target-fixture>"),
  /Expected exactly one CSS declaration --touch-target-min/,
)
assert.throws(
  () => verifyTouchTargetMinimum("@layer theme { :root { --touch-target-min: 2rem; } }", "<under-44-touch-target-fixture>"),
  /Expected --touch-target-min: 2\.75rem/,
)
verifyTouchTargetMinimum(readFileSync(join(packageDir, "src/layers/touch-target.css"), "utf8"), "src/layers/touch-target.css")

const foundationMaps = [
  readCssVarMap("src/foundation/colors.css", ["@theme static"]),
  readCssVarMap("src/foundation/typography.css", ["@theme static"]),
]
const lightMaps = [
  ...foundationMaps,
  readCssVarMap("src/semantic/light.css", ["@layer theme :root"]),
  readCssVarMap("src/semantic/reading.css", ["@layer theme :root"]),
]
const darkMaps = [
  ...foundationMaps,
  readCssVarMap("src/semantic/light.css", ["@layer theme :root"]),
  readCssVarMap("src/semantic/reading.css", ["@layer theme :root"]),
  readCssVarMap("src/semantic/dark.css", ["@layer theme .dark"]),
]
const lightTextAccentHover = resolveVar("text-accent-hover", lightMaps)
const darkTextAccentHover = resolveVar("text-accent-hover", darkMaps)
const lightReadingLinkHover = resolveVar("reading-link-hover", lightMaps)
const darkReadingLinkHover = resolveVar("reading-link-hover", darkMaps)
assert.equal(lightTextAccentHover, resolveVar("color-lavender-800", foundationMaps))
assert.equal(darkTextAccentHover, resolveVar("color-lavender-200", foundationMaps))
assert.equal(lightReadingLinkHover, lightTextAccentHover)
assert.equal(darkReadingLinkHover, darkTextAccentHover)
assert.notEqual(lightTextAccentHover, darkTextAccentHover)
const hoverSurfaces = ["surface-canvas", "surface-panel", "surface-elevated", "surface-subtle"]
const contrastChecks = [
  ["reading foreground light", resolveVar("reading-fg", lightMaps), resolveVar("reading-bg", lightMaps)],
  ["reading muted foreground light", resolveVar("reading-fg-muted", lightMaps), resolveVar("reading-bg", lightMaps)],
  ["reading link light", resolveVar("reading-link", lightMaps), resolveVar("reading-bg", lightMaps)],
  ["reading link hover light", lightReadingLinkHover, resolveVar("reading-bg", lightMaps)],
  ["reading code foreground light", resolveVar("reading-code-fg", lightMaps), resolveVar("reading-code-bg", lightMaps)],
  ["reading foreground dark", resolveVar("reading-fg", darkMaps), resolveVar("reading-bg", darkMaps)],
  ["reading muted foreground dark", resolveVar("reading-fg-muted", darkMaps), resolveVar("reading-bg", darkMaps)],
  ["reading link dark", resolveVar("reading-link", darkMaps), resolveVar("reading-bg", darkMaps)],
  ["reading link hover dark", darkReadingLinkHover, resolveVar("reading-bg", darkMaps)],
  ["reading code foreground dark", resolveVar("reading-code-fg", darkMaps), resolveVar("reading-code-bg", darkMaps)],
  ...hoverSurfaces.map(surface => [`text-accent-hover on ${surface} light`, lightTextAccentHover, resolveVar(surface, lightMaps)]),
  ...hoverSurfaces.map(surface => [`text-accent-hover on ${surface} dark`, darkTextAccentHover, resolveVar(surface, darkMaps)]),
  ["text-inverse on text-accent light", resolveVar("text-inverse", lightMaps), resolveVar("text-accent", lightMaps)],
  ["text-inverse on text-accent dark", resolveVar("text-inverse", darkMaps), resolveVar("text-accent", darkMaps)],
]
const contrastFailures = contrastChecks
  .map(([label, foreground, background]) => [label, foreground, background, contrastRatio(foreground, background)])
  .filter(([, , , ratio]) => ratio < 4.5)

if (
  missing.length
  || missingTokenVars.length
  || unknownVarScopes.length
  || danglingVarRefs.length
  || missingPaperBaselineRefs.length
  || darkOnlyKeys.length
  || requiredFiles.length
  || forbiddenPackageOutput.length
  || forbiddenThemeOnlyOutput.length
  || contrastFailures.length
) {
  for (const [label, needle] of missing) {
    console.error(`Missing ${label}: ${needle}`)
  }
  for (const token of missingTokenVars) {
    console.error(`Missing token CSS variable: --${token}`)
  }
  for (const { file, prop, parent } of unknownVarScopes) {
    console.error(`CSS variable declared outside @theme static or @layer theme (:root / .dark) in ${file}: ${prop} (in ${parent})`)
  }
  for (const { file, prop, ref } of danglingVarRefs) {
    console.error(`Dangling CSS variable reference in ${file} (${prop}): --${ref}`)
  }
  for (const { file, prop, ref } of missingPaperBaselineRefs) {
    console.error(`Global CSS variable reference missing from Paper baseline in ${file} (${prop}): --${ref}`)
  }
  for (const { file, name } of darkOnlyKeys) {
    console.error(`.dark declaration missing Paper baseline key in ${file}: --${name}`)
  }
  for (const file of requiredFiles) {
    console.error(`Missing required package file: ${file}`)
  }
  for (const [label, needle] of forbiddenPackageOutput) {
    console.error(`Package build unexpectedly contains ${label}: ${needle}`)
  }
  for (const [label, needle] of forbiddenThemeOnlyOutput) {
    console.error(`Theme-only build unexpectedly contains ${label}: ${needle}`)
  }
  for (const [label, foreground, background, ratio] of contrastFailures) {
    console.error(`Contrast below 4.5:1 for ${label}: ${foreground} on ${background} = ${ratio.toFixed(2)}:1`)
  }
  process.exitCode = 1
}
else {
  console.log("smoke passed")
}
}
finally {
  rmSync(tmpDir, { recursive: true, force: true })
}
