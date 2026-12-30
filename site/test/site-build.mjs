import { existsSync, readFileSync, readdirSync } from "node:fs"
import { createServer } from "node:http"
import { dirname, extname, join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

const rootDir = dirname(dirname(dirname(fileURLToPath(import.meta.url))))
const distDir = join(rootDir, "site/.output/public")
const deadlineMs = Number(process.env.THEME_BROWSER_DEADLINE_MS ?? 10000)

const expectedRoutes = [
  "index.html",
  "404.html",
  "fonts.html",
  "guide/getting-started.html",
  "guide/theme-overview.html",
  "guide/package-contract.html",
  "tokens/semantic.html",
  "tokens/colors.html",
  "tokens/typography.html",
  "tokens/spacing.html",
  "tokens/effects.html",
  "tokens/motion.html",
  "utilities/focus-ring.html",
  "utilities/scrollbar.html",
  "utilities/touch-target.html",
  "recipes.html",
  "recipes/other-frameworks.html",
  "recipes/card.html",
  "recipes/badge.html",
  "recipes/button.html",
  "recipes/field.html",
  "recipes/selection.html",
  "recipes/dialog.html",
  "recipes/drawer.html",
  "recipes/popover.html",
  "recipes/tabs.html",
]

const interactiveRecipeHtmlFiles = new Set([
  "recipes.html",
  "recipes/button.html",
  "recipes/field.html",
  "recipes/selection.html",
  "recipes/dialog.html",
  "recipes/drawer.html",
  "recipes/popover.html",
  "recipes/tabs.html",
])

const cjkPattern = /[\u2E80-\u9FFF\uF900-\uFAFF\u3000-\u303F\uFF00-\uFFEF]/

function expect(condition, message) {
  if (!condition)
    throw new Error(message)
}

function deadline(promise, label, timeout = deadlineMs) {
  let timer
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeout}ms`)), timeout)
    }),
  ]).finally(() => clearTimeout(timer))
}

function htmlFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = join(directory, entry.name)
    return entry.isDirectory() ? htmlFiles(file) : entry.isFile() && file.endsWith(".html") ? [file] : []
  })
}

function chromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ]
  const binary = candidates.find(candidate => candidate && existsSync(candidate))
  expect(binary, "Site browser verification requires Chrome/Chromium; set CHROME_PATH when it is not installed in a standard location")
  return binary
}

function staticServer() {
  return createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, "http://site.test").pathname)
    let file = join(distDir, pathname === "/" ? "index.html" : pathname.slice(1))
    if (!extname(file))
      file += ".html"
    if (relative(distDir, file).startsWith("..")) {
      response.writeHead(403).end()
      return
    }
    try {
      const content = readFileSync(file)
      const types = {
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
      }
      response.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(content)
    }
    catch {
      const notFound = join(distDir, "404.html")
      if (existsSync(notFound)) {
        response.writeHead(404, { "content-type": "text/html; charset=utf-8" }).end(readFileSync(notFound))
      }
      else {
        response.writeHead(404).end()
      }
    }
  })
}

async function closeServer(server) {
  if (!server.listening)
    return
  const closed = new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  server.closeAllConnections()
  await deadline(closed, "static server close", 2000)
}

function verifyStaticOutput() {
  expect(existsSync(distDir), `Site output directory missing: ${relative(rootDir, distDir)}`)

  for (const routeFile of expectedRoutes) {
    const fullPath = join(distDir, routeFile)
    expect(existsSync(fullPath), `Expected prerendered route file missing: ${routeFile}`)
  }

  const rootManifest = JSON.parse(readFileSync(join(rootDir, "package.json"), "utf8"))
  const siteManifest = JSON.parse(readFileSync(join(rootDir, "site/package.json"), "utf8"))
  const themeManifest = JSON.parse(readFileSync(join(rootDir, "packages/theme/package.json"), "utf8"))
  const exactVersionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/
  const uiSdkVueVersion = siteManifest.dependencies?.["@ui-sdk/vue"]
  const uiSdkCoreVersion = siteManifest.dependencies?.["@ui-sdk/core"]
  expect(typeof uiSdkVueVersion === "string" && exactVersionPattern.test(uiSdkVueVersion), `site/package.json must pin @ui-sdk/vue to an exact version; got ${uiSdkVueVersion}`)
  expect(typeof uiSdkCoreVersion === "string" && exactVersionPattern.test(uiSdkCoreVersion), `site/package.json must pin @ui-sdk/core to an exact version; got ${uiSdkCoreVersion}`)
  expect(uiSdkVueVersion === uiSdkCoreVersion, `site/package.json must pin @ui-sdk/vue and @ui-sdk/core to the same version; got ${uiSdkVueVersion} vs ${uiSdkCoreVersion}`)
  expect(!JSON.stringify(rootManifest).includes("ui-sdk"), "root package.json must never depend on or reference ui-sdk")
  expect(!JSON.stringify(themeManifest).includes("ui-sdk"), "packages/theme/package.json must never depend on or reference ui-sdk")

  const searchPath = join(distDir, "search.json")
  expect(existsSync(searchPath), "Expected prerendered search.json missing")
  const searchRaw = readFileSync(searchPath, "utf8")
  expect(!cjkPattern.test(searchRaw), "search.json must not contain CJK glyphs so opening ⌘K never downloads WenKai")
  expect(!/ui-sdk/i.test(searchRaw), "search.json must not mention ui-sdk")
  const searchEntries = JSON.parse(searchRaw)
  expect(Array.isArray(searchEntries) && searchEntries.length >= 24, `search.json must index all 24 doc and recipe pages; found ${searchEntries.length}`)

  const indexHtml = readFileSync(join(distDir, "index.html"), "utf8")
  expect(!cjkPattern.test(indexHtml), "Homepage index.html must contain zero CJK characters")
  expect(!/ui-sdk/i.test(indexHtml), "Homepage index.html must contain zero ui-sdk references")
  expect(!indexHtml.includes("uiSdkVersion"), "Homepage index.html runtimeConfig must not serialize uiSdkVersion")
  expect(
    indexHtml.includes("appearance-icon--sun") && indexHtml.includes("appearance-icon--moon"),
    "Prerendered HTML must ship stacked Sun and Moon icons for zero-flash dark hydration",
  )

  const generatedFiles = htmlFiles(distDir)
  expect(generatedFiles.length >= expectedRoutes.length, `Expected at least ${expectedRoutes.length} HTML files, found ${generatedFiles.length}`)
  for (const file of generatedFiles) {
    const label = relative(rootDir, file)
    const relFromDist = relative(distDir, file).replaceAll("\\", "/")
    const html = readFileSync(file, "utf8")
    const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]
    expect(head !== undefined, `${label} must render a document head`)
    expect(!/<style\b/i.test(html), `${label} must not render any inline <style> block`)
    expect(head.includes("/lo.svg") && head.includes("/lo-white.svg"), `${label} must declare light and dark SVG favicons`)
    if (interactiveRecipeHtmlFiles.has(relFromDist)) {
      expect(html.includes("data-recipe-boundary"), `${label} must render the RecipeBoundaryBanner`)
      expect(html.includes(`@ui-sdk/vue@${uiSdkVueVersion}`), `${label} must declare exact @ui-sdk/vue@${uiSdkVueVersion}`)
    }
    else {
      expect(!/ui-sdk/i.test(html), `${label} must contain zero ui-sdk references`)
    }
    if (relFromDist !== "fonts.html")
      expect(!cjkPattern.test(html), `${label} must contain zero CJK characters so WenKai is never downloaded`)
  }
}

async function verifyBrowserBehavior() {
  const server = staticServer()
  let browser
  let context
  let failure
  try {
    await deadline(new Promise((resolve, reject) => server.listen(0, "127.0.0.1").once("listening", resolve).once("error", reject)), "static server listen")
    browser = await chromium.launch({
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-background-networking"],
      executablePath: chromeBinary(),
      headless: true,
      timeout: deadlineMs,
    })
    const version = browser.version()
    if (process.env.EXPECTED_CHROME_VERSION)
      expect(version === process.env.EXPECTED_CHROME_VERSION, `expected Chrome ${process.env.EXPECTED_CHROME_VERSION}, received ${version}`)

    context = await browser.newContext({ colorScheme: "light", reducedMotion: "reduce", viewport: { height: 844, width: 1280 } })
    const page = await context.newPage()
    page.setDefaultNavigationTimeout(deadlineMs)
    page.setDefaultTimeout(deadlineMs)

    const origin = `http://127.0.0.1:${server.address().port}`
    const pageErrors = []
    const failedResponses = []
    const wenkaiRequests = []
    page.on("pageerror", error => pageErrors.push(error.message))
    page.on("response", (res) => {
      const url = res.url()
      if (res.status() >= 400 && !url.endsWith("/does-not-exist"))
        failedResponses.push(`${res.status()} ${url}`)
      if (url.includes("lxgw-wenkai"))
        wenkaiRequests.push(url)
    })

    // 1. Homepage: zero WenKai, Paper <-> Ink persistence without flash, ⌘K search without WenKai
    await page.goto(`${origin}/`)
    await page.evaluate(() => document.fonts.ready)
    expect(wenkaiRequests.length === 0, `Homepage must not request WenKai fonts; requested: ${wenkaiRequests.join(", ")}`)
    expect(await page.evaluate(() => !document.documentElement.classList.contains("dark")), "Homepage must default to Paper (light) mode")

    await page.locator("[data-search-trigger]").click()
    await page.locator("[data-search-dialog][open]").waitFor({ state: "visible" })
    const cmdkInputShadow = await page.locator(".cmdk-input-row").evaluate(el => getComputedStyle(el).boxShadow)
    expect(cmdkInputShadow === "none", `⌘K search input separator must stay subtle without purple focus bar; got ${cmdkInputShadow}`)
    await page.locator("[data-search-dialog] input").fill("e")
    await page.locator("[data-search-dialog] [role='option']").first().waitFor({ state: "visible" })
    await page.keyboard.press("ArrowUp")
    const cmdkScrolled = await page.locator(".cmdk-results").evaluate(el => ({
      scrollTop: el.scrollTop,
      scrollable: el.scrollHeight > el.clientHeight,
    }))
    if (cmdkScrolled.scrollable)
      expect(cmdkScrolled.scrollTop > 0, `⌘K ArrowUp to last item must scroll results list into view; got scrollTop=${cmdkScrolled.scrollTop}`)
    await page.locator("[data-search-dialog] input").fill("semantic")
    await page.locator("[data-search-dialog] [role='option']").first().waitFor({ state: "visible" })
    expect(wenkaiRequests.length === 0, `Opening ⌘K search must not request WenKai fonts; requested: ${wenkaiRequests.join(", ")}`)
    await page.keyboard.press("Escape")

    await page.locator("[data-appearance-toggle]").click()
    await page.waitForFunction(() => document.documentElement.classList.contains("dark"))
    await page.reload()
    const reloadedInkState = await page.evaluate(() => {
      const sun = getComputedStyle(document.querySelector("[data-appearance-toggle] .appearance-icon--sun"))
      const moon = getComputedStyle(document.querySelector("[data-appearance-toggle] .appearance-icon--moon"))
      return {
        isDark: document.documentElement.classList.contains("dark"),
        sunOpacity: sun.opacity,
        moonOpacity: moon.opacity,
      }
    })
    expect(
      reloadedInkState.isDark && reloadedInkState.sunOpacity === "1" && reloadedInkState.moonOpacity === "0",
      `Ink appearance and dual-icon state must persist across reloads without flash; got ${JSON.stringify(reloadedInkState)}`,
    )
    await page.locator("[data-appearance-toggle]").click()
    await page.waitForFunction(() => !document.documentElement.classList.contains("dark"))

    // 1b. Shell motion, dual-icon Paper/Ink toggle, and high-contrast / forced-colors fallbacks
    await page.goto(`${origin}/guide/getting-started`)
    await page.evaluate(() => document.fonts.ready)
    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })
    const reducedShell = await page.evaluate(() => {
      const durations = selector =>
        getComputedStyle(document.querySelector(selector)).transitionDuration.split(", ").map(item => item.trim())
      const sun = getComputedStyle(document.querySelector("[data-appearance-toggle] .appearance-icon--sun"))
      const moon = getComputedStyle(document.querySelector("[data-appearance-toggle] .appearance-icon--moon"))
      return {
        iconBtn: durations("[data-appearance-toggle]"),
        navLink: durations(".nav-link"),
        nextCard: durations(".next-card"),
        sunDuration: sun.transitionDuration.split(", ").map(item => item.trim()),
        moonDuration: moon.transitionDuration.split(", ").map(item => item.trim()),
        sunTransform: sun.transform,
        moonTransform: moon.transform,
      }
    })
    expect(
      [
        reducedShell.iconBtn,
        reducedShell.navLink,
        reducedShell.nextCard,
        reducedShell.sunDuration,
        reducedShell.moonDuration,
      ].every(list => list.every(value => value === "0s"))
      && reducedShell.sunTransform === "none"
      && reducedShell.moonTransform === "none",
      `prefers-reduced-motion: reduce must zero shell control and appearance icon transitions; got ${JSON.stringify(reducedShell)}`,
    )

    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "no-preference" })
    const paperBeforeToggle = await page.evaluate(async () => {
      const transitionInfo = (selector) => {
        const style = getComputedStyle(document.querySelector(selector))
        return {
          durations: style.transitionDuration.split(", ").map(item => item.trim()),
          properties: style.transitionProperty.split(", ").map(item => item.trim()),
        }
      }
      const toggle = document.querySelector("[data-appearance-toggle]")
      await Promise.all(toggle.getAnimations({ subtree: true }).map(anim => anim.finished.catch(() => {})))
      const stackRect = toggle.querySelector(".appearance-icon-stack").getBoundingClientRect()
      const sunEl = toggle.querySelector(".appearance-icon--sun")
      const moonEl = toggle.querySelector(".appearance-icon--moon")
      const sunRect = sunEl.getBoundingClientRect()
      const moonRect = moonEl.getBoundingClientRect()
      const sun = getComputedStyle(sunEl)
      const moon = getComputedStyle(moonEl)
      const body = getComputedStyle(document.body)
      return {
        iconBtn: transitionInfo("[data-appearance-toggle]"),
        searchBtn: transitionInfo(".search-btn"),
        topNavLink: transitionInfo(".top-nav a"),
        navLink: transitionInfo(".nav-link"),
        nextCard: transitionInfo(".next-card"),
        stackWidth: Math.round(stackRect.width),
        stackHeight: Math.round(stackRect.height),
        centersAligned:
          Math.abs((sunRect.left + sunRect.width / 2) - (moonRect.left + moonRect.width / 2)) < 0.5
          && Math.abs((sunRect.top + sunRect.height / 2) - (moonRect.top + moonRect.height / 2)) < 0.5,
        iconDuration: sun.transitionDuration.split(", ").map(item => item.trim()),
        sunOpacity: sun.opacity,
        moonOpacity: moon.opacity,
        sunTransform: sun.transform,
        moonTransform: moon.transform,
        htmlTransition: getComputedStyle(document.documentElement).transitionDuration,
        bodyTransition: body.transitionDuration,
        bodyBg: body.backgroundColor,
        bodyFg: body.color,
      }
    })
    expect(
      [
        paperBeforeToggle.iconBtn.durations,
        paperBeforeToggle.searchBtn.durations,
        paperBeforeToggle.topNavLink.durations,
        paperBeforeToggle.navLink.durations,
        paperBeforeToggle.nextCard.durations,
      ].every(list => list.every(value => value === "0.12s"))
      && [
        paperBeforeToggle.iconBtn.properties,
        paperBeforeToggle.searchBtn.properties,
        paperBeforeToggle.nextCard.properties,
      ].every(props => props.includes("color") && props.includes("background-color") && props.includes("border-color"))
      && paperBeforeToggle.navLink.properties.includes("color")
      && paperBeforeToggle.navLink.properties.includes("background-color")
      && paperBeforeToggle.topNavLink.properties.length === 1
      && paperBeforeToggle.topNavLink.properties[0] === "color"
      && paperBeforeToggle.iconDuration.every(value => value === "0.18s"),
      `prefers-reduced-motion: no-preference must preserve shell transition durations and properties (including .next-card background/border); got ${JSON.stringify(paperBeforeToggle)}`,
    )
    expect(
      paperBeforeToggle.stackWidth === 18
      && paperBeforeToggle.stackHeight === 18
      && paperBeforeToggle.centersAligned
      && paperBeforeToggle.moonOpacity === "1"
      && paperBeforeToggle.sunOpacity === "0"
      && paperBeforeToggle.sunTransform !== "none"
      && paperBeforeToggle.sunTransform !== paperBeforeToggle.moonTransform,
      `Paper mode must stack 18x18 Moon (visible) and rotated/scaled Sun (hidden) in one cell; got ${JSON.stringify(paperBeforeToggle)}`,
    )

    await page.locator("[data-appearance-toggle]").click()
    const inkImmediate = await page.evaluate(async () => {
      const body = getComputedStyle(document.body)
      const immediateBg = body.backgroundColor
      const immediateFg = body.color
      const toggle = document.querySelector("[data-appearance-toggle]")
      await Promise.all(toggle.getAnimations({ subtree: true }).map(anim => anim.finished.catch(() => {})))
      const sun = getComputedStyle(toggle.querySelector(".appearance-icon--sun"))
      const moon = getComputedStyle(toggle.querySelector(".appearance-icon--moon"))
      return {
        isDark: document.documentElement.classList.contains("dark"),
        immediateBg,
        immediateFg,
        sunOpacity: sun.opacity,
        moonOpacity: moon.opacity,
        sunTransform: sun.transform,
        moonTransform: moon.transform,
      }
    })
    expect(
      inkImmediate.isDark
      && paperBeforeToggle.htmlTransition === "0s"
      && paperBeforeToggle.bodyTransition === "0s"
      && inkImmediate.immediateBg !== paperBeforeToggle.bodyBg
      && inkImmediate.immediateFg !== paperBeforeToggle.bodyFg,
      `Paper <-> Ink page canvas and text colors must switch instantaneously without page-wide transition; got ${JSON.stringify({ paperBeforeToggle, inkImmediate })}`,
    )
    expect(
      inkImmediate.sunOpacity === "1"
      && inkImmediate.moonOpacity === "0"
      && inkImmediate.moonTransform !== "none"
      && inkImmediate.moonTransform !== inkImmediate.sunTransform,
      `Ink mode must settle on Sun visible and rotated/scaled Moon hidden; got ${JSON.stringify(inkImmediate)}`,
    )

    await page.locator("[data-appearance-toggle]").click()
    await page.evaluate(async () => {
      const toggle = document.querySelector("[data-appearance-toggle]")
      await Promise.all(toggle.getAnimations({ subtree: true }).map(anim => anim.finished.catch(() => {})))
    })

    await page.keyboard.press("Tab")
    await page.locator("[data-appearance-toggle]").focus()
    const normalA11yBaseline = await page.evaluate(() => {
      const topNav = getComputedStyle(document.querySelector('.top-nav a[data-active="true"]'))
      const activeNav = getComputedStyle(document.querySelector('.nav-link[data-active="true"]'))
      const toggleEl = document.querySelector("[data-appearance-toggle]")
      const toggleStyle = getComputedStyle(toggleEl)
      return {
        topNavDecorationLine: topNav.textDecorationLine,
        activeNavOutlineStyle: activeNav.outlineStyle,
        toggleFocusVisible: toggleEl.matches(":focus-visible"),
        toggleOutlineWidth: toggleStyle.outlineWidth,
        toggleBoxShadow: toggleStyle.boxShadow,
      }
    })
    expect(
      !normalA11yBaseline.topNavDecorationLine.includes("underline")
      && normalA11yBaseline.activeNavOutlineStyle === "none"
      && normalA11yBaseline.toggleFocusVisible
      && normalA11yBaseline.toggleOutlineWidth === "2px"
      && normalA11yBaseline.toggleBoxShadow !== "none",
      `Baseline focus-visible and active nav state unexpected before contrast/forced-colors; got ${JSON.stringify(normalA11yBaseline)}`,
    )

    await page.emulateMedia({ colorScheme: "light", contrast: "more", forcedColors: "none", reducedMotion: "no-preference" })
    const moreContrastToggle = await page.evaluate(() => {
      const toggleEl = document.querySelector("[data-appearance-toggle]")
      const style = getComputedStyle(toggleEl)
      return {
        focusVisible: toggleEl.matches(":focus-visible"),
        outlineWidth: style.outlineWidth,
        boxShadow: style.boxShadow,
      }
    })
    await page.locator("[data-search-trigger]").focus()
    const moreContrastSearch = await page.evaluate(() => {
      const searchEl = document.querySelector("[data-search-trigger]")
      const style = getComputedStyle(searchEl)
      return {
        focusVisible: searchEl.matches(":focus-visible"),
        outlineWidth: style.outlineWidth,
        boxShadow: style.boxShadow,
      }
    })
    expect(
      moreContrastToggle.focusVisible
      && moreContrastToggle.outlineWidth === "3px"
      && moreContrastToggle.boxShadow === "none"
      && moreContrastSearch.focusVisible
      && moreContrastSearch.outlineWidth === "3px"
      && moreContrastSearch.boxShadow === "none",
      `prefers-contrast: more must thicken unlayered :focus-visible outlines to 3px and strip box-shadow; got ${JSON.stringify({ moreContrastToggle, moreContrastSearch })}`,
    )

    await page.locator("[data-appearance-toggle]").focus()
    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "active", reducedMotion: "no-preference" })
    const forcedA11y = await page.evaluate(() => {
      const probe = document.createElement("button")
      probe.style.cssText = "outline: 2px solid Highlight"
      document.body.append(probe)
      const highlightColor = getComputedStyle(probe).outlineColor
      probe.remove()

      const topNav = getComputedStyle(document.querySelector('.top-nav a[data-active="true"]'))
      const activeNavEl = document.querySelector('.nav-link[data-active="true"]')
      const activeNav = getComputedStyle(activeNavEl)
      const toggleEl = document.querySelector("[data-appearance-toggle]")
      const toggleStyle = getComputedStyle(toggleEl)
      return {
        highlightColor,
        topNavDecorationLine: topNav.textDecorationLine,
        activeNavFocused: activeNavEl.matches(":focus-visible"),
        activeNavOutlineStyle: activeNav.outlineStyle,
        activeNavOutlineWidth: activeNav.outlineWidth,
        activeNavOutlineOffset: activeNav.outlineOffset,
        activeNavOutlineColor: activeNav.outlineColor,
        toggleFocusVisible: toggleEl.matches(":focus-visible"),
        toggleOutlineWidth: toggleStyle.outlineWidth,
        toggleOutlineColor: toggleStyle.outlineColor,
        toggleBoxShadow: toggleStyle.boxShadow,
      }
    })
    expect(
      forcedA11y.topNavDecorationLine.includes("underline")
      && !forcedA11y.activeNavFocused
      && forcedA11y.activeNavOutlineStyle === "solid"
      && forcedA11y.activeNavOutlineWidth === "1px"
      && forcedA11y.activeNavOutlineOffset === "-1px"
      && forcedA11y.activeNavOutlineColor === forcedA11y.highlightColor,
      `forced-colors: active must render underline on .top-nav a[data-active="true"] and 1px Highlight outline on unfocused .nav-link[data-active="true"]; got ${JSON.stringify(forcedA11y)}`,
    )
    expect(
      forcedA11y.toggleFocusVisible
      && forcedA11y.toggleOutlineWidth === "2px"
      && forcedA11y.toggleBoxShadow === "none"
      && forcedA11y.toggleOutlineColor === forcedA11y.highlightColor,
      `forced-colors: active must strip box-shadow and use 2px Highlight outline on .icon-btn:focus-visible; got ${JSON.stringify(forcedA11y)}`,
    )

    await page.locator('.nav-link[data-active="true"]').focus()
    const forcedFocusedActiveNav = await page.evaluate(() => {
      const activeNavEl = document.querySelector('.nav-link[data-active="true"]')
      const style = getComputedStyle(activeNavEl)
      return {
        focusVisible: activeNavEl.matches(":focus-visible"),
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        outlineOffset: style.outlineOffset,
        outlineColor: style.outlineColor,
        boxShadow: style.boxShadow,
      }
    })
    expect(
      forcedFocusedActiveNav.focusVisible
      && forcedFocusedActiveNav.outlineStyle === "solid"
      && forcedFocusedActiveNav.outlineWidth === "2px"
      && forcedFocusedActiveNav.outlineOffset === "2px"
      && forcedFocusedActiveNav.outlineColor === forcedA11y.highlightColor
      && forcedFocusedActiveNav.boxShadow === "none",
      `forced-colors: active must preserve 2px/2px-offset Highlight focus ring when .nav-link[data-active="true"] is focused; got ${JSON.stringify(forcedFocusedActiveNav)}`,
    )

    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })

    // Responsive overflow across all routes (1280px, 768px, 375px) + 320px homepage + mobile drawer
    const allLiveRoutes = [
      "/",
      "/guide/getting-started",
      "/guide/theme-overview",
      "/guide/package-contract",
      "/tokens/semantic",
      "/tokens/colors",
      "/tokens/typography",
      "/tokens/spacing",
      "/tokens/effects",
      "/tokens/motion",
      "/utilities/focus-ring",
      "/utilities/scrollbar",
      "/utilities/touch-target",
      "/recipes",
      "/recipes/other-frameworks",
      "/recipes/card",
      "/recipes/badge",
      "/recipes/button",
      "/recipes/field",
      "/recipes/selection",
      "/recipes/dialog",
      "/recipes/drawer",
      "/recipes/popover",
      "/recipes/tabs",
      "/fonts",
    ]
    for (const width of [1280, 768, 375]) {
      await page.setViewportSize({ height: 844, width })
      for (const route of allLiveRoutes) {
        if (route === "/fonts")
          continue // Tested below after verifying zero WenKai on Latin routes
        await page.goto(`${origin}${route}`)
        const layout = await page.evaluate(() => ({
          client: document.documentElement.clientWidth,
          scroll: document.documentElement.scrollWidth,
        }))
        expect(layout.scroll <= layout.client, `${route} overflowed at ${width}px (${layout.scroll}px > ${layout.client}px)`)
      }
    }
    expect(wenkaiRequests.length === 0, `Latin docs routes must not request WenKai fonts; requested: ${wenkaiRequests.join(", ")}`)

    await page.setViewportSize({ height: 844, width: 320 })
    const narrowRoutes = [
      "/",
      "/tokens/semantic",
      "/guide/package-contract",
      "/tokens/motion",
      "/tokens/typography",
      "/recipes",
      "/recipes/other-frameworks",
      "/recipes/card",
      "/recipes/badge",
      "/recipes/button",
      "/recipes/field",
      "/recipes/selection",
      "/recipes/dialog",
      "/recipes/drawer",
      "/recipes/popover",
      "/recipes/tabs",
    ]
    for (const narrowRoute of narrowRoutes) {
      await page.goto(`${origin}${narrowRoute}`)
      const layout320 = await page.evaluate(() => ({
        client: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      }))
      expect(layout320.scroll <= layout320.client, `${narrowRoute} overflowed at 320px (${layout320.scroll}px > ${layout320.client}px)`)
    }

    await page.setViewportSize({ height: 844, width: 375 })
    await page.locator("[data-drawer-trigger]").click()
    await page.locator("[data-mobile-drawer][open]").waitFor({ state: "visible" })
    const scrollLock = await page.evaluate(() => ({
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
      bodyOverflow: getComputedStyle(document.body).overflow,
      scrollBefore: window.scrollY,
    }))
    await page.mouse.move(340, 420)
    await page.mouse.wheel(0, 600)
    const scrollAfter = await page.evaluate(() => window.scrollY)
    expect(scrollLock.htmlOverflow === "hidden" && scrollLock.bodyOverflow === "hidden", `Opening mobile drawer must lock background scroll; got ${JSON.stringify(scrollLock)}`)
    expect(scrollAfter === scrollLock.scrollBefore, `Background page scrolled while mobile drawer was open (${scrollLock.scrollBefore} -> ${scrollAfter})`)
    await page.keyboard.press("Escape")
    const overflowRestored = await page.evaluate(() => getComputedStyle(document.documentElement).overflow)
    expect(overflowRestored !== "hidden", `Closing mobile drawer must restore document scroll; got ${overflowRestored}`)
    await page.setViewportSize({ height: 844, width: 1280 })

    // 2. Semantic tokens & Colors (verifies MDC block rendering, live Paper/Ink values, and all 105 foundation colors)
    await page.goto(`${origin}/tokens/semantic`)
    await page.evaluate(() => document.fonts.ready)
    const semanticCount = await page.locator("[data-semantic-token]").count()
    expect(semanticCount >= 35, `Semantic tokens page must render all semantic tokens; found ${semanticCount}`)
    expect(await page.locator('[data-semantic-token="scrim"]').count() === 1, "Semantic page must render --scrim")
    expect(await page.locator('[data-semantic-token="text-accent-hover"]').count() === 1, "Semantic page must render --text-accent-hover")

    await page.goto(`${origin}/tokens/colors`)
    await page.evaluate(() => document.fonts.ready)
    const colorHeadings = await page.locator("article h2").count()
    const colorChips = await page.locator("article button.chip").count()
    expect(colorHeadings >= 4 && colorChips >= 105, `Colors page must render all 4 palette sections and >= 105 swatches; found ${colorHeadings} headings and ${colorChips} chips`)

    // 3. Motion tabs (nested MDC :::motion-tab-panel)
    await page.goto(`${origin}/tokens/motion`)
    await page.evaluate(() => document.fonts.ready)
    const microTab = page.getByRole("tab", { name: /micro/i })
    await microTab.click()
    await page.locator("[data-motion-tab='micro'], .mmd-root").first().waitFor({ state: "visible" })
    const patternsTab = page.getByRole("tab", { name: /patterns/i })
    await patternsTab.click()
    await page.locator("[data-motion-tab='patterns'], .mpd-root").first().waitFor({ state: "visible" })

    // 4. Utilities: scrollbar computed styles + touch targets
    await page.goto(`${origin}/utilities/scrollbar`)
    await page.evaluate(() => document.fonts.ready)
    const sb = await page.evaluate(() => {
      const nativePane = document.querySelector('[data-scrollbar-pane="native"]')
      const thinPane = document.querySelector('[data-scrollbar-pane="thin"]')
      const nonePane = document.querySelector('[data-scrollbar-pane="none"]')
      return {
        nativeWidth: nativePane ? getComputedStyle(nativePane).scrollbarWidth : null,
        thinWidth: thinPane ? getComputedStyle(thinPane).scrollbarWidth : null,
        thinColor: thinPane ? getComputedStyle(thinPane).scrollbarColor : null,
        noneWidth: nonePane ? getComputedStyle(nonePane).scrollbarWidth : null,
        thinOverflows: thinPane ? thinPane.scrollHeight > thinPane.clientHeight : false,
      }
    })
    expect(sb.nativeWidth === "auto", `Native scrollbar pane must stay auto; got ${sb.nativeWidth}`)
    expect(sb.thinWidth === "thin" && sb.thinColor !== "auto" && sb.thinOverflows, `scrollbar-thin pane failed: ${JSON.stringify(sb)}`)
    expect(sb.noneWidth === "none", `scrollbar-none pane must compute to none; got ${sb.noneWidth}`)

    await page.goto(`${origin}/utilities/touch-target`)
    const touchRect = await page.locator(".touch-target").first().boundingBox()
    expect(touchRect && touchRect.width >= 44 && touchRect.height >= 44, `touch-target must measure >= 44x44; got ${JSON.stringify(touchRect)}`)

    // 5. Theme overview
    await page.goto(`${origin}/guide/theme-overview`)
    expect(await page.locator('[data-mode-card="paper"]').getAttribute("data-active") === "true", "Theme overview must highlight Paper in light mode")
    await page.locator("[data-appearance-toggle]").click()
    expect(await page.locator('[data-mode-card="ink"]').getAttribute("data-active") === "true", "Theme overview must highlight Ink in dark mode")
    await page.locator("[data-appearance-toggle]").click()

    // 5b. Recipes interactive verification (dual-tab ARIA + keyboard + non-overlapping Copy, Dialog, Drawer, Tabs)
    await page.goto(`${origin}/recipes/dialog`)
    await page.locator("[data-recipe-boundary]").waitFor({ state: "visible" })
    const cssTab = page.locator(".rs-tablist [role='tab']").first()
    const vueTab = page.locator(".rs-tablist [role='tab']").nth(1)
    expect(await cssTab.getAttribute("tabindex") === "0" && await vueTab.getAttribute("tabindex") === "-1", "RecipeShowcase tablist must use roving tabindex")
    await cssTab.focus()
    await page.keyboard.press("ArrowRight")
    expect(await vueTab.getAttribute("aria-selected") === "true" && await vueTab.getAttribute("tabindex") === "0", "ArrowRight on RecipeShowcase tablist must activate and focus Vue tab")
    const panelAria = await page.locator(".rs-code-surface").evaluate((el) => {
      const copyRect = el.querySelector(".rs-copy")?.getBoundingClientRect()
      const preRect = el.querySelector("pre")?.getBoundingClientRect()
      return {
        labelledBy: el.getAttribute("aria-labelledby"),
        role: el.getAttribute("role"),
        nonOverlapping: Boolean(copyRect && preRect && copyRect.bottom <= preRect.top + 1),
      }
    })
    expect(panelAria.role === "tabpanel" && panelAria.labelledBy === "rs-tab-dialog-vue", `RecipeShowcase panel ARIA mismatch: ${JSON.stringify(panelAria)}`)
    expect(panelAria.nonOverlapping, "RecipeShowcase Copy button must sit above <pre> without overlapping source code")
    const dialogCodeText = await page.locator(".rs-code-surface").innerText()
    expect(dialogCodeText.includes("@ui-sdk/vue/dialog"), "Dialog recipe Vue tab must display verbatim @ui-sdk/vue/dialog source")
    await page.keyboard.press("Home")
    expect(await cssTab.getAttribute("aria-selected") === "true", "Home on RecipeShowcase tablist must return to Tokens & CSS tab")
    await page.getByRole("button", { name: "Open modal dialog" }).click()
    await page.locator('[data-slot="dialog-content"]').waitFor({ state: "visible" })
    await page.keyboard.press("Escape")
    await page.locator('[data-slot="dialog-content"]').waitFor({ state: "hidden" })

    await page.goto(`${origin}/recipes/drawer`)
    await page.getByRole("button", { name: "Open side drawer" }).click()
    await page.locator('[data-slot="drawer-content"]').waitFor({ state: "visible" })
    await page.keyboard.press("Escape")
    await page.locator('[data-slot="drawer-content"]').waitFor({ state: "hidden" })

    await page.goto(`${origin}/recipes/tabs`)
    await page.getByRole("tab", { name: "Reading layer" }).click()
    const readingPanelText = await page.locator('[data-slot="tabs-panel"]:not([hidden])').innerText()
    expect(readingPanelText.includes("65ch"), `Tabs recipe must switch to Reading layer panel; got ${readingPanelText}`)

    await page.goto(`${origin}/recipes/other-frameworks`)
    const invariantRows = await page.locator(".invariant-row").evaluateAll(rows =>
      rows.map(row => ({
        children: [...row.children].map(child => child.className),
        strayTextNodes: [...row.childNodes].filter(node => node.nodeType === 3 && node.textContent?.trim()).length,
      })),
    )
    expect(
      invariantRows.length === 4 && invariantRows.every(row =>
        row.children.length === 2
        && row.children[0] === "invariant-head"
        && row.children[1] === "invariant-desc"
        && row.strayTextNodes === 0,
      ),
      `/recipes/other-frameworks invariant rows must preserve 2-column head/desc structure; got ${JSON.stringify(invariantRows)}`,
    )

    // Re-verify zero WenKai requests after all interactive tabs, drawers, recipes, and Latin doc pages
    expect(wenkaiRequests.length === 0, `Interactive Latin routes must not request WenKai before /fonts; requested: ${wenkaiRequests.join(", ")}`)

    // 6. Bundled fonts (/fonts): loads real WenKai 400 & 500 only on CJK routes + responsive 375px check
    await page.goto(`${origin}/fonts`)
    await page.evaluate(() => document.fonts.ready)
    expect(wenkaiRequests.some(url => url.includes("lxgw-wenkai-400")), "Fonts page must load LXGW WenKai 400")
    expect(wenkaiRequests.some(url => url.includes("lxgw-wenkai-500")), "Fonts page must load LXGW WenKai 500")
    await page.setViewportSize({ height: 844, width: 375 })
    const fonts375 = await page.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
    }))
    expect(fonts375.scroll <= fonts375.client, `/fonts overflowed at 375px (${fonts375.scroll}px > ${fonts375.client}px)`)
    await page.setViewportSize({ height: 844, width: 1280 })

    // 7. Static 404 page
    await page.goto(`${origin}/does-not-exist`)
    const bodyText = await page.locator("main").innerText()
    expect(bodyText.includes("404") && bodyText.includes("Page not found"), `Static 404 page missing expected copy: ${bodyText}`)

    expect(pageErrors.length === 0, `Browser page errors encountered: ${pageErrors.join("; ")}`)
    expect(failedResponses.length === 0, `Unexpected HTTP >= 400 responses: ${failedResponses.join("; ")}`)

    console.log(`site browser contract passed with Chrome ${version}`)
  }
  catch (error) {
    failure = error
  }
  finally {
    const cleanupErrors = []
    const steps = [
      ["static server cleanup", () => closeServer(server)],
      ["browser context cleanup", () => context?.close()],
      ["browser process cleanup", () => browser?.close()],
    ]
    for (const [label, cleanup] of steps) {
      try {
        await deadline(Promise.resolve(cleanup()), label, deadlineMs)
      }
      catch (error) {
        cleanupErrors.push(error)
      }
    }
    if (cleanupErrors.length)
      failure = failure ? new AggregateError([failure, ...cleanupErrors], failure.message) : new AggregateError(cleanupErrors, "browser cleanup failed")
  }
  if (failure)
    throw failure
}

verifyStaticOutput()
if (process.argv.includes("--browser"))
  await verifyBrowserBehavior()

console.log("site build contract passed")
