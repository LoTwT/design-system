import { execFileSync } from "node:child_process"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import postcss from "postcss"

const packageDir = dirname(dirname(fileURLToPath(import.meta.url)))
const rootDir = dirname(dirname(packageDir))
const brutalContract = JSON.parse(readFileSync(join(rootDir, "docs/spec/brutal-theme-contract.json"), "utf8"))
const tmpDir = join(packageDir, "test", ".tmp")
const input = join(packageDir, "test", "smoke.package.css")
const output = join(tmpDir, "smoke.css")
const themeOnlyInput = join(rootDir, brutalContract.defaultBaseline.compiledInput)
const themeOnlyOutput = join(rootDir, brutalContract.defaultBaseline.compiledOutput)
const brutalInput = join(tmpDir, "smoke.brutal.css")
const brutalOutput = join(tmpDir, "smoke.brutal.output.css")
const namespaceInput = join(tmpDir, "smoke.namespaces.css")
const namespaceOutput = join(tmpDir, "smoke.namespaces.output.css")
// README contract: which token namespaces Tailwind turns into utilities.
const generatedUtilities = ["size-icon-md", "border-surface", "border-thick", "opacity-disabled", "ease-standard", "aspect-portrait", "max-w-content", "animate-fade-in", "z-(--z-modal)"]
const variableOnlyUtilities = ["z-modal", "duration-fast", "duration-relaxed", "transition-interactive", "gap-page", "grid-cols-page", "border-style-dashed"]

execFileSync("python3", ["-B", join(packageDir, "test/vendor-wenkai.py")], { stdio: "inherit" })

rmSync(tmpDir, { recursive: true, force: true })
mkdirSync(tmpDir, { recursive: true })
writeFileSync(brutalInput, `@import "tailwindcss";
@import "@ayingott/theme";
@import "@ayingott/theme/brutal.css";

@source inline("pressable shadow-hard-sm shadow-hard-md shadow-hard-lg focus-ring touch-target");
`)
writeFileSync(namespaceInput, `@import "tailwindcss" source(none);
@import "@ayingott/theme";

@source inline("${[...generatedUtilities, ...variableOnlyUtilities].join(" ")}");
`)

for (const [fixtureInput, fixtureOutput] of [
  [input, output],
  [themeOnlyInput, themeOnlyOutput],
  [brutalInput, brutalOutput],
  [namespaceInput, namespaceOutput],
]) {
  execFileSync("pnpm", ["exec", "tailwindcss", "-i", fixtureInput, "-o", fixtureOutput], {
    cwd: packageDir,
    stdio: "inherit",
  })
}

const css = readFileSync(output, "utf8")
const themeOnlyCss = readFileSync(themeOnlyOutput, "utf8")
const brutalCss = readFileSync(brutalOutput, "utf8")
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
const wenkaiFaces = fontFaces.filter(face => face["font-family"] === '"Ayingott WenKai"')
if (wenkaiFaces.length !== 2)
  throw new Error("WenKai must expose exactly Regular and Medium")
for (const weight of ["400", "500"]) {
  const face = wenkaiFaces.find(face => face["font-weight"] === weight)
  if (!face || face["font-display"] !== "swap" || face["font-style"] !== "normal" || !face.src.includes(`lxgw-wenkai-${weight}-normal.woff2`))
    throw new Error(`WenKai ${weight} must use its corresponding normal face with swap loading`)
  const ranges = face["unicode-range"].split(",").map(range => {
    const [start, end = start] = range.trim().replace(/^U\+/i, "").split("-")
    return [Number.parseInt(start, 16), Number.parseInt(end, 16)]
  })
  const includes = character => ranges.some(([start, end]) => character.codePointAt(0) >= start && character.codePointAt(0) <= end)
  if (![..."霞鹜文楷中文繁體，。！？"].every(includes) || [..."ABCxyz0123"].some(includes))
    throw new Error(`WenKai ${weight} ranges must cover Chinese without replacing Latin`)
  if (["\uFE0E", "\uFE0F"].some(includes))
    throw new Error(`WenKai ${weight} must exclude emoji/text presentation selectors`)
}
// A public family name would match a locally installed full WenKai when fonts.css is not loaded.
const typographySource = readFileSync(join(packageDir, "src/foundation/typography.css"), "utf8")
for (const role of ["display", "sans", "reading", "mono"]) {
  const stack = typographySource.match(new RegExp(`--font-${role}:([^;]+);`))?.[1] ?? ""
  if (!stack.includes('"Ayingott WenKai"') || stack.includes("LXGW"))
    throw new Error(`--font-${role} must reference the private WenKai family only`)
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
    "@media (prefers-contrast: more) { outline-width: 3px; box-shadow: var(--focus-ring-contrast-shadow, none); }",
    "@media (forced-colors: active) { outline-color: Highlight; box-shadow: none; }",
  ]],
  ["focus-ring-inset", [
    "@media (prefers-contrast: more) { outline-width: 3px; outline-offset: var(--focus-ring-inset-contrast-offset, -2px); box-shadow: var(--focus-ring-inset-contrast-shadow, none); }",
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

const themeOnlySha256 = createHash("sha256").update(themeOnlyCss).digest("hex")
const requiredThemeOnlySha256 = brutalContract.defaultBaseline.compiledSha256

const motionEnterDecls = []
postcss.parse(themeOnlyCss, { from: themeOnlyOutput }).walkRules(":root", rule => {
  for (const node of rule.nodes) {
    if (node.type === "decl" && node.prop === "--motion-duration-enter")
      motionEnterDecls.push(node.value.trim())
  }
})
if (motionEnterDecls.length !== 1 || motionEnterDecls[0] !== "var(--duration-relaxed)")
  throw new Error(`Compiled :root must preserve --motion-duration-enter: var(--duration-relaxed); received ${JSON.stringify(motionEnterDecls)}`)

const readCssVars = (file) => {
  const source = readFileSync(join(packageDir, file), "utf8")
  return [...source.matchAll(/--([A-Za-z0-9_-]+)\s*:/g)].map((match) => match[1])
}

const readCssVarMap = (file) => {
  const source = readFileSync(join(packageDir, file), "utf8")
  return Object.fromEntries(
    [...source.matchAll(/--([A-Za-z0-9_-]+)\s*:\s*([^;]+);/g)]
      .map((match) => [match[1], match[2].trim()]),
  )
}

const tokenSourceFiles = [
  ...readdirSync(join(packageDir, "src", "foundation")).map((file) => `src/foundation/${file}`),
  ...readdirSync(join(packageDir, "src", "layers")).map((file) => `src/layers/${file}`),
  ...readdirSync(join(packageDir, "src", "semantic"))
    .filter(file => file !== "brutal.css")
    .map(file => `src/semantic/${file}`),
]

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
  ["surface semantic var", "--surface-canvas"],
  ["text semantic var", "--text-primary"],
  ["reading foreground var", "--reading-fg"],
  ["reading link var", "--reading-link"],
  ["reading measure var", "--reading-measure"],
  ["reading letter spacing var", "--reading-letter-spacing"],
  ["reading focus var", "--reading-focus"],
  ["focus on accent var", "--focus-ring-on-accent-color"],
  ["success status foreground var", "--status-success-fg"],
  ["warning status background var", "--status-warning-bg"],
  ["danger status border var", "--status-danger-border"],
  ["info status foreground var", "--status-info-fg"],
  ["surface border role var", "--border-width-surface"],
  ["control border role var", "--border-width-control"],
  ["dark selector", ".dark"],
  ["increased contrast override", "@media (prefers-contrast: more)"],
  ["forced colors override", "@media (forced-colors: active)"],
  ["forced colors focus", "Highlight"],
  ["forced colors link", "LinkText"],
  ["font face", "@font-face"],
  ["Bricolage Grotesque latin font", "bricolage-grotesque-latin-opsz-wght-normal.woff2"],
  ["Bricolage Grotesque latin-ext font", "bricolage-grotesque-latin-ext-opsz-wght-normal.woff2"],
  ["Literata latin font", "literata-latin-opsz-wght-normal.woff2"],
  ["Literata latin-ext font", "literata-latin-ext-opsz-wght-normal.woff2"],
  ["Space Mono regular font", "space-mono-latin-400-normal.woff2"],
  ["Space Mono bold font", "space-mono-latin-700-normal.woff2"],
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
  ["Brutal selector", ".brutal"],
  ["hard shadow token", "--shadow-hard-"],
  ["pressable utility", ".pressable"],
  ["package-level reduced motion override", "@media (prefers-reduced-motion: reduce)"],
].filter(([, needle]) => themeOnlyCss.includes(needle))
const requiredBrutalOutput = [
  ["Brutal Light selector", ".brutal"],
  ["Brutal Dark selector", ".brutal.dark"],
  ["hard shadow token", "--shadow-hard-md"],
  ["hard shadow utility", ".shadow-hard-md"],
  ["surface border role", "--border-width-surface"],
  ["control border role", "--border-width-control"],
  ["pressable utility", ".pressable"],
  ["local reduced motion override", "@media (prefers-reduced-motion: reduce)"],
  ["forced colors override", "@media (forced-colors: active)"],
].filter(([, needle]) => !brutalCss.includes(needle))

const requiredFiles = [
  "src/index.css",
  "src/brutal.css",
  "src/semantic/brutal.css",
  "src/utilities/pressable.css",
  "src/fonts.css",
  "src/fonts/bricolage-grotesque-latin-opsz-wght-normal.woff2",
  "src/fonts/bricolage-grotesque-latin-ext-opsz-wght-normal.woff2",
  "src/fonts/literata-latin-opsz-wght-normal.woff2",
  "src/fonts/literata-latin-ext-opsz-wght-normal.woff2",
  "src/fonts/space-mono-latin-400-normal.woff2",
  "src/fonts/space-mono-latin-700-normal.woff2",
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

const foundationMaps = [
  readCssVarMap("src/foundation/colors.css"),
  readCssVarMap("src/foundation/typography.css"),
]
const lightMaps = [
  ...foundationMaps,
  readCssVarMap("src/semantic/light.css"),
  readCssVarMap("src/semantic/reading.css"),
]
const darkMaps = [
  ...foundationMaps,
  readCssVarMap("src/semantic/light.css"),
  readCssVarMap("src/semantic/dark.css"),
  readCssVarMap("src/semantic/reading.css"),
]
const contrastChecks = [
  ["reading foreground light", resolveVar("reading-fg", lightMaps), resolveVar("reading-bg", lightMaps)],
  ["reading muted foreground light", resolveVar("reading-fg-muted", lightMaps), resolveVar("reading-bg", lightMaps)],
  ["reading link light", resolveVar("reading-link", lightMaps), resolveVar("reading-bg", lightMaps)],
  ["reading code foreground light", resolveVar("reading-code-fg", lightMaps), resolveVar("reading-code-bg", lightMaps)],
  ["reading foreground dark", resolveVar("reading-fg", darkMaps), resolveVar("reading-bg", darkMaps)],
  ["reading muted foreground dark", resolveVar("reading-fg-muted", darkMaps), resolveVar("reading-bg", darkMaps)],
  ["reading link dark", resolveVar("reading-link", darkMaps), resolveVar("reading-bg", darkMaps)],
  ["reading code foreground dark", resolveVar("reading-code-fg", darkMaps), resolveVar("reading-code-bg", darkMaps)],
]
const contrastFailures = contrastChecks
  .map(([label, foreground, background]) => [label, foreground, background, contrastRatio(foreground, background)])
  .filter(([, , , ratio]) => ratio < 4.5)

if (
  missing.length
  || missingTokenVars.length
  || requiredFiles.length
  || forbiddenPackageOutput.length
  || forbiddenThemeOnlyOutput.length
  || requiredBrutalOutput.length
  || themeOnlySha256 !== requiredThemeOnlySha256
) {
  for (const [label, needle] of missing) {
    console.error(`Missing ${label}: ${needle}`)
  }
  for (const token of missingTokenVars) {
    console.error(`Missing token CSS variable: --${token}`)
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
  for (const [label, needle] of requiredBrutalOutput) {
    console.error(`Brutal build is missing ${label}: ${needle}`)
  }
  if (themeOnlySha256 !== requiredThemeOnlySha256)
    console.error(`Default compiled CSS drifted: expected ${requiredThemeOnlySha256}; received ${themeOnlySha256}`)
  for (const [label, foreground, background, ratio] of contrastFailures) {
    console.error(`Reading contrast below 4.5:1 for ${label}: ${foreground} on ${background} = ${ratio.toFixed(2)}:1`)
  }
  process.exit(1)
}

if (contrastFailures.length) {
  for (const [label, foreground, background, ratio] of contrastFailures) {
    console.error(`Reading contrast below 4.5:1 for ${label}: ${foreground} on ${background} = ${ratio.toFixed(2)}:1`)
  }
  process.exit(1)
}

console.log("smoke passed")
