import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import {
  declarationMap,
  exactDeclarations,
  expect,
  expectFailure,
  parseCss,
  propertyMap,
  readSource,
  sameStringSet,
  sha256Json,
  variableMap,
  verifyPair,
  verifyStateMappings,
} from "./theme-contract-helpers.mjs"

const rootDir = dirname(dirname(dirname(fileURLToPath(import.meta.url))))
const contractFile = "docs/spec/brutal-theme-contract.json"
const paperInkContractFile = "docs/spec/paper-ink-theme-contract.json"
const contract = JSON.parse(readFileSync(join(rootDir, contractFile), "utf8"))
const paperInkContract = JSON.parse(readFileSync(join(rootDir, paperInkContractFile), "utf8"))

const requiredDigests = {
  declarations: "455bfd116245b1b73f8f0d6e6a74b65be9656234efa3d6c76c71a839ffdc3415",
  invariants: "a25e8795dae7d967742a8b4c5c55dd4599107331b4695eb9dee726bc1b81c17c",
  interaction: "6278f6ff3b8d69c059fce88684f1e49236cb469573f0f05d729b1e9301ad51e8",
  stateMappings: "c2b34956283e5fb459bed6ac83e0c29b38971f43c4c446904314a3793c684a46",
  legalPairs: "a41d5e58bad21498a00648e9026904f456510c2c82dd00aa11e3dcfa139f7ee9",
}
const requiredDarkPairIds = [
  ...["border-default", "border-strong"].flatMap(role =>
    ["canvas", "panel", "elevated", "subtle", "muted", "selected"].map(background => `${role}-${background}`)),
  ...["primary", "secondary"].flatMap(role =>
    ["panel", "elevated", "subtle", "muted", "selected"].map(background => `${role}-${background}`)),
  ...["success", "warning", "danger", "info"].map(status => `status-${status}-border-canvas`),
  "muted-subtle", "muted-selected", "link-selected", "focus-selected",
].map(pair => `brutal-dark-${pair}`)
const requiredLightSelectedPairIds = [
  ...["primary", "secondary", "muted", "link", "focus"].map(role => `brutal-light-${role}-selected`),
  "brutal-light-link-subtle",
]
const requiredSyntaxPairIds = ["light", "dark"].flatMap(mode =>
  ["code", "canvas"].flatMap(background =>
    ["keyword", "string", "function", "number", "comment", "operator"].map(token => `brutal-${mode}-syntax-${token}-${background}`)))
const requiredDefaultBaseline = {
  sourceSha256: "a4ed8f572c670e7521bd0ec8d0c4a5b3cd349a5d60f61a6c78404759d79fed56",
  compiledSha256: "cb4a9cf8ab3954fdb554a26d4a738ad71ddea0830bdc89f7096a25a5af9b3d6a",
  paperInkContractSha256: "e73002e0e332176baad155409cde11db6cab67629b0b7bb9e9f2d307697daa30",
}

function fileSha256(file) {
  return createHash("sha256").update(readFileSync(join(rootDir, file))).digest("hex")
}

function expectedMode(mode) {
  return { ...contract.commonDeclarations, ...contract.modeDeclarations[mode] }
}

function validateContractShape(value) {
  expect(value.version === 1, "Brutal theme contract version must be 1")
  expect(value.familyClass === "brutal", "Brutal family class must remain brutal")
  expect(value.selectors.light === ".brutal", "Brutal Light selector must remain .brutal")
  expect(value.selectors.dark === ".brutal.dark", "Brutal Dark selector must remain .brutal.dark")
  expect(
    JSON.stringify(value.imports) === JSON.stringify(["@ayingott/theme", "@ayingott/theme/brutal.css"]),
    "Brutal import order drifted",
  )

  const lightKeys = Object.keys(value.modeDeclarations.light)
  const darkKeys = Object.keys(value.modeDeclarations.dark)
  expect(sameStringSet(lightKeys, darkKeys), "Brutal Light/Dark mode declaration sets differ")
  expect(
    !lightKeys.some(key => Object.hasOwn(value.commonDeclarations, key)),
    "Brutal common and mode declarations overlap",
  )

  const requiredPublicRoles = new Set([
    ...Object.keys(paperInkContract.modeDeclarations.paper),
    ...Object.keys(paperInkContract.modeDeclarations.ink),
    ...Object.keys(paperInkContract.readingDeclarations),
    ...Object.keys(paperInkContract.readingModeOverrides.ink),
  ])
  for (const mode of ["light", "dark"]) {
    const declarations = { ...value.commonDeclarations, ...value.modeDeclarations[mode] }
    for (const role of requiredPublicRoles)
      expect(Object.hasOwn(declarations, role), `Missing public semantic role in Brutal ${mode}: --${role}`)
  }

  const pairIds = value.legalPairs.map(pair => pair.id)
  expect(new Set(pairIds).size === pairIds.length, "Duplicate Brutal legal pair id")
  for (const pair of requiredDarkPairIds)
    expect(pairIds.includes(pair), `Missing required Brutal dark pair: ${pair}`)
  for (const pair of requiredLightSelectedPairIds)
    expect(pairIds.includes(pair), `Missing required Brutal light selected pair: ${pair}`)
  for (const pair of requiredSyntaxPairIds)
    expect(pairIds.includes(pair), `Missing required Brutal syntax pair: ${pair}`)
  for (const pair of value.legalPairs) {
    expect(["light", "dark"].includes(pair.mode), `Unsupported Brutal mode in ${pair.id}`)
    expect(["text", "focus", "non-text"].includes(pair.kind), `Unsupported Brutal pair kind in ${pair.id}`)
    expect(pair.minimum === (pair.kind === "text" ? 4.5 : 3), `Invalid minimum in ${pair.id}`)
    if (pair.target !== undefined) {
      expect(typeof pair.target === "number", `Invalid target in ${pair.id}`)
      expect(pair.target >= pair.minimum, `Target below minimum in ${pair.id}`)
    }
  }

  const actualDigests = {
    declarations: sha256Json({
      foundationDeclarations: value.foundationDeclarations,
      commonDeclarations: value.commonDeclarations,
      modeDeclarations: value.modeDeclarations,
      modeProperties: value.modeProperties,
    }),
    invariants: sha256Json(value.invariants),
    interaction: sha256Json(value.interaction),
    stateMappings: sha256Json(value.stateMappings),
    legalPairs: sha256Json(value.legalPairs),
  }
  for (const [name, digest] of Object.entries(requiredDigests)) {
    expect(value.digests[name] === digest, `Brutal ${name} pinned digest drifted`)
    expect(actualDigests[name] === digest, `Brutal ${name} values drifted`)
  }
}

function verifyDefaultBaselinePins(value) {
  for (const [name, digest] of Object.entries(requiredDefaultBaseline))
    expect(value.defaultBaseline[name] === digest, `Default baseline ${name} pin drifted`)
}

function verifyDefaultBaselines() {
  verifyDefaultBaselinePins(contract)
  expect(
    fileSha256(contract.defaultBaseline.source) === contract.defaultBaseline.sourceSha256,
    "Default theme source changed while adding Brutal",
  )
  expect(
    contract.defaultBaseline.compiledInput === "packages/theme/test/smoke.theme-only.css",
    "Default compiled input path drifted",
  )
  expect(
    contract.defaultBaseline.compiledOutput === "packages/theme/test/.tmp/smoke.theme-only.css",
    "Default compiled output path drifted",
  )
  expect(
    existsSync(join(rootDir, contract.defaultBaseline.compiledOutput)),
    "Default compiled output missing; run pnpm smoke first",
  )
  const outputTime = statSync(join(rootDir, contract.defaultBaseline.compiledOutput)).mtimeMs
  const inputs = [
    contract.defaultBaseline.compiledInput,
    ...readdirSync(join(rootDir, "packages/theme/src"), { recursive: true })
      .filter(file => file.endsWith(".css"))
      .map(file => join("packages/theme/src", file)),
  ]
  expect(
    inputs.every(file => statSync(join(rootDir, file)).mtimeMs <= outputTime),
    "Default compiled output is older than theme sources; run pnpm smoke first",
  )
  expect(
    fileSha256(contract.defaultBaseline.compiledOutput) === contract.defaultBaseline.compiledSha256,
    "Default compiled CSS baseline drifted",
  )
  expect(
    fileSha256(paperInkContractFile) === contract.defaultBaseline.paperInkContractSha256,
    "Paper & Ink contract must match the recorded baseline",
  )
}

function verifyEntrySource() {
  const source = readSource(rootDir, contract.sources.entry)
  const root = parseCss(source, contract.sources.entry)
  const imports = root.nodes
    .filter(node => node.type === "atrule" && node.name === "import")
    .map(node => node.params)
  expect(
    JSON.stringify(imports) === JSON.stringify([
      '"./semantic/brutal.css"',
      '"./utilities/pressable.css"',
    ]),
    "Brutal entry import chain drifted",
  )
  const foundations = root.nodes.filter(node => node.type === "rule" && node.selector === ":root")
  expect(foundations.length === 1, "Brutal entry must contain one hard-shadow :root block")
  const utilities = root.nodes.filter(node => node.type === "atrule" && node.name === "utility")
  expect(
    sameStringSet(utilities.map(node => node.params), ["shadow-hard-sm", "shadow-hard-md", "shadow-hard-lg"]),
    "Brutal hard-shadow utility set drifted",
  )
  expect(
    root.nodes.every(node => (node.type === "atrule" && ["import", "utility"].includes(node.name)) || (node.type === "rule" && node.selector === ":root")),
    "Brutal entry contains unsupported syntax",
  )
}

function topLevelRule(root, selector, file) {
  const matches = root.nodes.filter(node => node.type === "rule" && node.selector === selector)
  expect(matches.length === 1, `Expected exactly one ${selector} block in ${file}`)
  return matches[0]
}

function verifySemanticSource(source = readSource(rootDir, contract.sources.semantic)) {
  const root = parseCss(source, contract.sources.semantic)
  const variants = root.nodes.filter(node => node.type === "atrule" && node.name === "custom-variant")
  expect(variants.length === 1, "Expected one Brutal custom variant")
  expect(variants[0].params === "brutal (&:where(.brutal, .brutal *))", "Brutal custom variant drifted")

  const allowedSelectors = new Set(Object.values(contract.selectors))
  const selectors = root.nodes.filter(node => node.type === "rule").map(rule => rule.selector)
  expect(
    selectors.length === allowedSelectors.size && selectors.every(selector => allowedSelectors.has(selector)),
    "Brutal semantic selector set drifted",
  )

  for (const mode of ["light", "dark"]) {
    const selector = contract.selectors[mode]
    const rule = topLevelRule(root, selector, contract.sources.semantic)
    exactDeclarations(`Brutal ${mode}`, declarationMap(rule, `${contract.sources.semantic} ${selector}`), expectedMode(mode))
    const colorScheme = rule.nodes.filter(node => node.type === "decl" && node.prop === "color-scheme")
    expect(colorScheme.length === 1, `Expected exactly one color-scheme in Brutal ${mode}`)
    expect(colorScheme[0].value.trim() === contract.modeProperties[mode]["color-scheme"], `Brutal ${mode} color-scheme drifted`)
  }
}

function shadowNumbers(value) {
  const parts = value.trim().split(/\s+/)
  expect(parts.length >= 4, `Unsupported hard shadow value: ${value}`)
  return parts.slice(0, 3).map((part) => {
    expect(/^-?\d+(?:\.\d+)?(?:px)?$/.test(part), `Unsupported hard shadow length: ${part}`)
    return Number.parseFloat(part)
  })
}

function verifyHardShadowMap(values) {
  for (const [name, value] of Object.entries(values)) {
    if (name === "shadow-hard-color")
      continue
    const [x, y, blur] = shadowNumbers(value)
    expect(x > 0 && y > 0, `Hard shadow offset must be positive in --${name}`)
    expect(blur === contract.invariants.shadowBlurPx, `Hard shadow blur must be 0 in --${name}`)
  }
}

function resolveRawVariable(name, maps, chain = []) {
  expect(!chain.includes(name), `Circular raw CSS variable reference: --${name}`)
  const value = maps.findLast(map => map[name] !== undefined)?.[name]
  expect(value !== undefined, `Missing raw CSS variable: --${name}`)
  const reference = value.match(/^var\(--([A-Za-z0-9_-]+)\)$/)
  return reference ? resolveRawVariable(reference[1], maps, [...chain, name]) : value
}

function verifyStructureValues(mode, maps) {
  for (const role of ["radius-card", "radius-control"]) {
    const value = resolveRawVariable(role, maps)
    expect(value === "0", `Brutal ${mode} --${role} must resolve to 0; received ${value}`)
  }
  for (const role of ["border-width-surface", "border-width-control"]) {
    const value = resolveRawVariable(role, maps)
    const width = Number.parseFloat(value)
    expect(value.endsWith("px") && width >= contract.invariants.borderWidthMinPx, `Brutal ${mode} --${role} must resolve to at least 2px; received ${value}`)
  }
  for (const role of ["shadow-card", "shadow-panel"]) {
    const value = resolveRawVariable(role, maps)
    const [, , blur] = shadowNumbers(value)
    expect(blur === contract.invariants.shadowBlurPx, `Brutal ${mode} --${role} must resolve to zero blur`)
  }
}

function verifyStructure() {
  const hardFoundation = variableMap(rootDir, contract.sources.foundation, ":root")
  exactDeclarations("Brutal hard-shadow foundation", hardFoundation, contract.foundationDeclarations)
  verifyHardShadowMap(hardFoundation)

  const radius = variableMap(rootDir, "packages/theme/src/foundation/radius.css", "@theme static")
  const border = variableMap(rootDir, "packages/theme/src/foundation/border.css", "@theme static")
  for (const mode of ["light", "dark"])
    verifyStructureValues(mode, [radius, border, hardFoundation, expectedMode(mode)])
}

function verifyNoGradients(source, file) {
  const root = parseCss(source, file)
  root.walkDecls((declaration) => {
    expect(!/gradient\(/i.test(declaration.value), `Gradient is forbidden in ${file}: ${declaration.value}`)
  })
}

function directRule(container, selector, label) {
  const matches = (container.nodes ?? []).filter(node => node.type === "rule" && node.selector === selector)
  expect(matches.length === 1, `Expected exactly one interaction rule for ${label}`)
  return matches[0]
}

function normalizeWhitespace(value) {
  return value.replace(/\s+/g, " ").trim()
}

function verifyMotionWindow(value) {
  expect(/^\d+(?:\.\d+)?ms$/.test(value), `Unsupported interaction duration: ${value}`)
  const milliseconds = Number.parseFloat(value)
  expect(
    milliseconds >= contract.invariants.interactionMotionMs.minimum
    && milliseconds <= contract.invariants.interactionMotionMs.maximum,
    `Interaction duration ${milliseconds}ms is outside the contract window`,
  )
}

function verifyDisabledDeclarations(declarations) {
  expect(declarations.transform === contract.interaction.disabledTransform, "Disabled pressable must not move")
  expect(declarations["box-shadow"] === contract.interaction.disabledShadow, "Disabled pressable shadow drifted")
}

function sameSelectorSet(rule, expected) {
  const actual = rule.selectors.map(selector => selector.trim())
  return sameStringSet(actual, expected)
}

function selectorSetRule(container, selectors, label) {
  const matches = (container.nodes ?? []).filter(node => node.type === "rule" && sameSelectorSet(node, selectors))
  expect(matches.length === 1, `Expected exactly one selector set for ${label}`)
  return matches[0]
}

function verifyInteractionSource(source = readSource(rootDir, contract.sources.utility)) {
  const root = parseCss(source, contract.sources.utility)
  const utilities = root.nodes.filter(node => node.type === "atrule" && node.name === "utility" && node.params === contract.interaction.utility)
  expect(utilities.length === 1, "Expected exactly one pressable utility")
  const utility = utilities[0]

  const base = propertyMap(directRule(utility, "&:where(.brutal, .brutal *)", "pressable base"), "pressable base")
  expect(base["box-shadow"] === "var(--shadow-card)", "Pressable base shadow drifted")
  expect(
    normalizeWhitespace(base.transition)
    === `transform ${contract.interaction.duration} var(--ease-standard), box-shadow ${contract.interaction.duration} var(--ease-standard)`,
    "Pressable transition drifted",
  )

  const hover = propertyMap(directRule(
    utility,
    '&:where(.brutal, .brutal *):not(:disabled, [aria-disabled="true"], [data-disabled]):hover',
    "pressable hover",
  ), "pressable hover")
  expect(hover.transform === contract.interaction.hoverTransform, "Pressable hover transform drifted")
  expect(hover["box-shadow"] === contract.interaction.hoverShadow, "Pressable hover shadow drifted")

  const active = propertyMap(directRule(
    utility,
    '&:where(.brutal, .brutal *):not(:disabled, [aria-disabled="true"], [data-disabled]):active',
    "pressable active",
  ), "pressable active")
  expect(active.transform === contract.interaction.activeTransform, "Pressable active transform drifted")
  expect(active["box-shadow"] === contract.interaction.activeShadow, "Pressable active shadow drifted")

  const disabled = propertyMap(directRule(
    utility,
    '&:where(.brutal, .brutal *):is(:disabled, [aria-disabled="true"], [data-disabled])',
    "pressable disabled",
  ), "pressable disabled")
  verifyDisabledDeclarations(disabled)

  const motion = variableMap(rootDir, "packages/theme/src/foundation/motion.css", "@theme static")
  verifyMotionWindow(resolveRawVariable("duration-fast", [motion]))

  const reducedMotion = utility.nodes.filter(node => node.type === "atrule" && node.name === "media" && node.params === "(prefers-reduced-motion: reduce)")
  expect(reducedMotion.length === 1, "Expected one pressable reduced-motion fallback")
  const reducedBase = propertyMap(selectorSetRule(
    reducedMotion[0],
    ["&:where(.brutal, .brutal *)"],
    "pressable reduced-motion base",
  ), "pressable reduced-motion base")
  expect(reducedBase["transition-duration"] === contract.interaction.reducedMotionDuration, "Reduced-motion duration drifted")
  const reducedStates = propertyMap(selectorSetRule(
    reducedMotion[0],
    ['&:where(.brutal, .brutal *):not(:disabled, [aria-disabled="true"], [data-disabled]):is(:hover, :active)'],
    "pressable reduced-motion states",
  ), "pressable reduced-motion states")
  expect(reducedStates.transform === contract.interaction.reducedMotionTransform, "Reduced-motion transform drifted")

  const forcedColors = utility.nodes.filter(node => node.type === "atrule" && node.name === "media" && node.params === "(forced-colors: active)")
  expect(forcedColors.length === 1, "Expected one pressable forced-colors fallback")
  const forcedBase = propertyMap(selectorSetRule(
    forcedColors[0],
    ["&:where(.brutal, .brutal *)"],
    "pressable forced-colors base",
  ), "pressable forced-colors base")
  expect(forcedBase["border-color"] === contract.interaction.forcedColorsBorder, "Forced-colors border drifted")
  expect(forcedBase["box-shadow"] === "4px 4px 0 ButtonText", "Forced-colors shadow must use ButtonText")
  const forcedFocus = propertyMap(selectorSetRule(
    forcedColors[0],
    ["&:where(.brutal, .brutal *):focus-visible"],
    "pressable forced-colors focus",
  ), "pressable forced-colors focus")
  expect(forcedFocus["outline-color"] === contract.interaction.forcedColorsOutline, "Forced-colors focus drifted")
}

function verifyShowcase() {
  const showcaseSource = readSource(rootDir, contract.sources.showcase)
  verifyStateMappings(showcaseSource, contract, contract.sources.showcase)
  verifyNoGradients(showcaseSource, contract.sources.showcase)
  const css = parseCss(showcaseSource, contract.sources.showcase)

  const panel = propertyMap(topLevelRule(css, ".theme-brutal-specimen__panel", contract.sources.showcase), "Brutal showcase panel")
  expect(panel.border === `${contract.showcaseRoles.surfaceBorderWidth} solid var(--border-default)`, "Brutal showcase surface border role drifted")
  expect(panel["border-radius"] === contract.showcaseRoles.surfaceRadius, "Brutal showcase surface radius role drifted")
  expect(panel["box-shadow"] === contract.showcaseRoles.surfaceShadow, "Brutal showcase surface shadow role drifted")

  const action = propertyMap(topLevelRule(css, ".theme-action", contract.sources.showcase), "theme action")
  expect(action.border === `${contract.showcaseRoles.controlBorderWidth} solid`, "Brutal showcase control border role drifted")
  expect(action["border-radius"] === contract.showcaseRoles.controlRadius, "Brutal showcase control radius role drifted")

  const reading = propertyMap(topLevelRule(css, ".theme-brutal-reading", contract.sources.showcase), "Brutal reading specimen")
  expect(reading.color === "var(--reading-fg-muted)", "Brutal reading foreground role drifted")
  expect(reading["font-family"] === "var(--reading-font-body)", "Brutal reading font role drifted")

  const overview = readSource(rootDir, contract.sources.overview)
  expect(overview.includes("<ThemeFamilyMatrix />"), "Theme overview must include the family matrix")
  expect(
    overview.includes('<ThemeReadingSpecimen class="theme-section--reading" />'),
    "Theme overview must bind Reading spacing semantically",
  )
  const readingSection = propertyMap(
    topLevelRule(css, ".theme-section.theme-section--reading", contract.sources.showcase),
    "Reading section spacing",
  )
  expect(readingSection["padding-block"] === "var(--spacing-8) var(--spacing-4)", "Reading section spacing drifted")
  const positionalSections = []
  css.walkRules((rule) => {
    if (rule.selectors.some(selector => selector.includes(".theme-section:nth-child")))
      positionalSections.push(...rule.selectors)
  })
  expect(positionalSections.length === 0, "Theme section spacing must not depend on child position")

  const matrix = readSource(rootDir, "site/.vitepress/theme/components/theme-overview/ThemeFamilyMatrix.vue")
  for (const needle of [
    '<dl class="theme-mode-matrix"',
    '<dt class="theme-mode-matrix__heading">',
    '<dd class="theme-mode-matrix__option">',
    '<span class="theme-mode-matrix__scheme">Light</span>',
    '<span class="theme-mode-matrix__scheme">Dark</span>',
    'data-visual-mode="brutal-light"',
    'data-visual-mode="brutal-dark"',
    'class="theme-brutal-specimen brutal dark"',
    "pressable focus-ring touch-target",
    "theme-status--info",
    "theme-status--success",
    "theme-brutal-reading",
  ]) {
    expect(matrix.includes(needle), `Theme family matrix is missing: ${needle}`)
  }
}

validateContractShape(contract)
verifyDefaultBaselines()
verifyEntrySource()
verifySemanticSource()
verifyStructure()
verifyInteractionSource()
verifyNoGradients(readSource(rootDir, contract.sources.entry), contract.sources.entry)
verifyNoGradients(readSource(rootDir, contract.sources.semantic), contract.sources.semantic)
verifyNoGradients(readSource(rootDir, contract.sources.utility), contract.sources.utility)
verifyShowcase()

function changedSemantic(mode, role, value) {
  const root = parseCss(readSource(rootDir, contract.sources.semantic), contract.sources.semantic)
  const rule = topLevelRule(root, contract.selectors[mode], contract.sources.semantic)
  const declaration = rule.nodes.find(node => node.type === "decl" && node.prop === `--${role}`)
  expect(declaration, `Missing mutation target --${role}`)
  if (value === undefined)
    declaration.remove()
  else
    declaration.value = value
  return root.toString()
}

for (const mode of ["light", "dark"]) {
  expectFailure(
    `${mode} missing depth color`,
    () => verifySemanticSource(changedSemantic(mode, "brutal-shadow")),
    "declaration set drifted",
  )
}
for (const [role, offset] of [["shadow-card", 6], ["shadow-panel", 8]]) {
  expectFailure(
    `dark ${role} bound to text ink`,
    () => verifySemanticSource(changedSemantic("dark", role, `${offset}px ${offset}px 0 var(--brutal-ink)`)),
    `--${role} must be`,
  )
}
expectFailure(
  "selected surface collapsed into muted",
  () => verifySemanticSource(changedSemantic("dark", "accent-soft", expectedMode("dark")["surface-muted"])),
  "--accent-soft must be",
)
for (const [state, oldShadow] of [["hover", "8px 8px 0 var(--brutal-ink)"], ["active", "0 0 0 var(--brutal-ink)"]]) {
  expectFailure(
    `${state} shadow restored to text ink`,
    () => verifyInteractionSource(readSource(rootDir, contract.sources.utility).replace(contract.interaction[`${state}Shadow`], oldShadow)),
    `Pressable ${state} shadow drifted`,
  )
}
expectFailure(
  "forced-colors shadow restored to family depth",
  () => verifyInteractionSource(readSource(rootDir, contract.sources.utility).replace("4px 4px 0 ButtonText", "4px 4px 0 var(--brutal-shadow)")),
  "Forced-colors shadow must use ButtonText",
)
for (const [query, label] of [["(prefers-reduced-motion: reduce)", "reduced-motion"], ["(forced-colors: active)", "forced-colors"]]) {
  expectFailure(
    `${label} fallback detached from utility`,
    () => {
      const root = parseCss(readSource(rootDir, contract.sources.utility), contract.sources.utility)
      const fallbacks = []
      root.walkAtRules("media", rule => {
        if (rule.params === query)
          fallbacks.push(rule)
      })
      for (const fallback of fallbacks)
        root.append(fallback.remove())
      verifyInteractionSource(root.toString())
    },
    `Expected one pressable ${label} fallback`,
  )
}
for (const [ids, message] of [
  [requiredDarkPairIds, "Missing required Brutal dark pair"],
  [requiredLightSelectedPairIds, "Missing required Brutal light selected pair"],
  [requiredSyntaxPairIds, "Missing required Brutal syntax pair"],
]) {
  for (const id of ids) {
    expectFailure(
      `removed ${id}`,
      () => validateContractShape({ ...contract, legalPairs: contract.legalPairs.filter(item => item.id !== id) }),
      message,
    )
  }
}
expectFailure(
  "dark border without contrast headroom",
  () => verifyPair(contract.legalPairs.find(pair => pair.id === "brutal-dark-border-default-muted"), [
    { ...expectedMode("dark"), "border-default": "#8a887e" },
  ]),
  "below target 3.2:1",
)

expectFailure(
  "missing semantic role",
  () => {
    const missing = { ...expectedMode("light") }
    delete missing["surface-panel"]
    exactDeclarations("missing-role fixture", missing, expectedMode("light"))
  },
  "declaration set drifted",
)
expectFailure(
  "wrong semantic declaration",
  () => exactDeclarations("wrong-declaration fixture", { ...expectedMode("light"), "surface-panel": "#000000" }, expectedMode("light")),
  "--surface-panel must be #ffffff",
)
expectFailure(
  "wrong family selector",
  () => validateContractShape({ ...contract, selectors: { ...contract.selectors, light: ".neo" } }),
  "Brutal Light selector must remain .brutal",
)
expectFailure(
  "Light/Dark declaration-set mismatch",
  () => validateContractShape({
    ...contract,
    modeDeclarations: {
      ...contract.modeDeclarations,
      dark: { ...contract.modeDeclarations.dark, extra: "#000000" },
    },
  }),
  "mode declaration sets differ",
)
expectFailure(
  "hard shadow blur",
  () => verifyHardShadowMap({ "shadow-hard-sm": "4px 4px 2px #111111" }),
  "Hard shadow blur must be 0",
)
expectFailure(
  "nonzero radius role",
  () => verifyStructureValues("fixture", [{
    "radius-card": "0.5rem",
    "radius-control": "0",
    "border-width-surface": "3px",
    "border-width-control": "3px",
    "shadow-card": "4px 4px 0 #111111",
    "shadow-panel": "8px 8px 0 #111111",
  }]),
  "--radius-card must resolve to 0",
)
expectFailure(
  "one-pixel border role",
  () => verifyStructureValues("fixture", [{
    "radius-card": "0",
    "radius-control": "0",
    "border-width-surface": "1px",
    "border-width-control": "3px",
    "shadow-card": "4px 4px 0 #111111",
    "shadow-panel": "8px 8px 0 #111111",
  }]),
  "--border-width-surface must resolve to at least 2px",
)
expectFailure(
  "gradient",
  () => verifyNoGradients(".brutal { background: linear-gradient(red, blue); }", "<gradient-fixture>"),
  "Gradient is forbidden",
)
expectFailure(
  "motion over window",
  () => verifyMotionWindow("300ms"),
  "outside the contract window",
)
expectFailure(
  "disabled movement",
  () => verifyDisabledDeclarations({ transform: "translate(1px, 1px)", "box-shadow": contract.interaction.disabledShadow }),
  "Disabled pressable must not move",
)
expectFailure(
  "digest tamper",
  () => validateContractShape({ ...contract, digests: { ...contract.digests, legalPairs: "0".repeat(64) } }),
  "legalPairs pinned digest drifted",
)
expectFailure(
  "default baseline digest tamper",
  () => verifyDefaultBaselinePins({
    ...contract,
    defaultBaseline: { ...contract.defaultBaseline, compiledSha256: "0".repeat(64) },
  }),
  "compiledSha256 pin drifted",
)

const bluePair = contract.legalPairs.find(pair => pair.id === "brutal-sticker-blue")
expect(bluePair !== undefined, "Missing brutal-sticker-blue pair")
expectFailure(
  "blue contrast with pre-deepened blue on paper white",
  () => verifyPair(bluePair, [{ ...expectedMode("light"), "brutal-blue": "#3d5afe", "brutal-sticker-paper": "#fcf6ea" }]),
  "below target 5:1",
)

const lightMutedSelectedPair = contract.legalPairs.find(pair => pair.id === "brutal-light-muted-selected")
expect(lightMutedSelectedPair !== undefined, "Missing brutal-light-muted-selected pair")
expectFailure(
  "light muted text with insufficient contrast on selected surface",
  () => verifyPair(lightMutedSelectedPair, [{ ...expectedMode("light"), "text-muted": "#7b7263" }]),
  "below 4.5:1",
)

const modeMaps = {
  light: [expectedMode("light")],
  dark: [expectedMode("dark")],
}
for (const pair of contract.legalPairs) {
  const ratio = verifyPair(pair, modeMaps[pair.mode])
  console.log(`${pair.id}: ${ratio.toFixed(2)}:1`)
}

console.log("Neo-Brutalism theme contract passed")
