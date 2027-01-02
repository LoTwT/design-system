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
  "recipes/select.html",
  "recipes/dialog.html",
  "recipes/drawer.html",
  "recipes/popover.html",
  "recipes/menu.html",
  "recipes/toast.html",
  "recipes/tabs.html",
]

const interactiveRecipeHtmlFiles = new Set([
  "recipes.html",
  "recipes/button.html",
  "recipes/field.html",
  "recipes/selection.html",
  "recipes/select.html",
  "recipes/dialog.html",
  "recipes/drawer.html",
  "recipes/popover.html",
  "recipes/menu.html",
  "recipes/toast.html",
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
  expect(Array.isArray(searchEntries) && searchEntries.length >= 27, `search.json must index all 27 doc and recipe pages; found ${searchEntries.length}`)

  const indexHtml = readFileSync(join(distDir, "index.html"), "utf8")
  expect(!cjkPattern.test(indexHtml), "Homepage index.html must contain zero CJK characters")
  expect(!/ui-sdk/i.test(indexHtml), "Homepage index.html must contain zero ui-sdk references")
  expect(!indexHtml.includes("uiSdkVersion"), "Homepage index.html runtimeConfig must not serialize uiSdkVersion")
  expect(
    indexHtml.includes("appearance-icon--sun") && indexHtml.includes("appearance-icon--moon"),
    "Prerendered HTML must ship stacked Sun and Moon icons for zero-flash dark hydration",
  )

  const headersPath = join(distDir, "_headers")
  expect(existsSync(headersPath), "Expected Cloudflare Workers Static Assets _headers file in site/.output/public/_headers")
  const headersRaw = readFileSync(headersPath, "utf8")
  expect(
    /^\/_nuxt\/:file\s*\n\s+Cache-Control:\s*public,\s*max-age=31536000,\s*immutable\b/m.test(headersRaw)
    && /^\/_nuxt\/builds\/meta\/:file\s*\n\s+Cache-Control:\s*public,\s*max-age=31536000,\s*immutable\b/m.test(headersRaw)
    && !/^\/_nuxt\/\*\s*$/m.test(headersRaw),
    `_headers must cache hashed /_nuxt/:file and /_nuxt/builds/meta/:file immutably without a blanket /_nuxt/* rule covering latest.json; got:\n${headersRaw}`,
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
    const fontPreloads = (head.match(/<link\b[^>]*>/gi) ?? []).filter(
      tag => /\brel="preload"/i.test(tag) && /\bas="font"/i.test(tag),
    )
    expect(
      fontPreloads.length === 2
      && fontPreloads.some(tag => /source-sans-3-latin-wght-normal\.[^"']+\.woff2/i.test(tag) && /\btype="font\/woff2"/i.test(tag) && /\bcrossorigin\b/i.test(tag))
      && fontPreloads.some(tag => /paper-mono-latin-wght-normal\.[^"']+\.woff2/i.test(tag) && /\btype="font\/woff2"/i.test(tag) && /\bcrossorigin\b/i.test(tag))
      && !fontPreloads.some(tag => /(?:latin-ext|paper-mono-extra|lxgw-wenkai)/i.test(tag)),
      `${label} must preload only source-sans-3-latin and paper-mono-latin WOFF2 with crossorigin; got ${JSON.stringify(fontPreloads)}`,
    )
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
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })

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
      && paperBeforeToggle.topNavLink.properties.includes("color")
      && paperBeforeToggle.topNavLink.properties.includes("background-color")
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
    await page.waitForFunction(() => document.documentElement.classList.contains("dark"))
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
    await page.waitForFunction(() =>
      !document.documentElement.classList.contains("dark")
      && !document.documentElement.hasAttribute("data-theme-transition"),
    )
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

    // 1c. SearchModal & MobileDrawer controlled <dialog> lifecycle, race safety, interactions, and a11y fallbacks
    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "active", reducedMotion: "reduce" })
    await page.keyboard.press("Control+k")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    const forcedCmdkUnfocused = await page.evaluate(() => {
      const row = document.querySelector('.cmdk-row[data-active="true"]')
      const style = getComputedStyle(row)
      return {
        focused: row.matches(":focus-visible"),
        outlineColor: style.outlineColor,
        outlineOffset: style.outlineOffset,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      }
    })
    expect(
      !forcedCmdkUnfocused.focused
      && forcedCmdkUnfocused.outlineStyle === "solid"
      && forcedCmdkUnfocused.outlineWidth === "1px"
      && forcedCmdkUnfocused.outlineOffset === "-1px"
      && forcedCmdkUnfocused.outlineColor === forcedA11y.highlightColor,
      `forced-colors: active must render 1px Highlight outline on unfocused .cmdk-row[data-active="true"]; got ${JSON.stringify(forcedCmdkUnfocused)}`,
    )
    await page.locator('.cmdk-row[data-active="true"]').focus()
    const forcedCmdkFocused = await page.evaluate(() => {
      const row = document.querySelector('.cmdk-row[data-active="true"]')
      const style = getComputedStyle(row)
      return {
        boxShadow: style.boxShadow,
        focusVisible: row.matches(":focus-visible"),
        outlineColor: style.outlineColor,
        outlineOffset: style.outlineOffset,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      }
    })
    expect(
      forcedCmdkFocused.focusVisible
      && forcedCmdkFocused.outlineStyle === "solid"
      && forcedCmdkFocused.outlineWidth === "2px"
      && forcedCmdkFocused.outlineOffset === "-2px"
      && forcedCmdkFocused.outlineColor === forcedA11y.highlightColor
      && forcedCmdkFocused.boxShadow === "none",
      `forced-colors: active must preserve 2px/-2px-offset Highlight focus ring on focused .cmdk-row[data-active="true"]; got ${JSON.stringify(forcedCmdkFocused)}`,
    )
    await page.keyboard.press("Escape")
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })

    await page.setViewportSize({ height: 844, width: 375 })
    await page.locator("[data-drawer-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-mobile-drawer]")?.getAttribute("data-state") === "open")
    await page.keyboard.press("Tab")
    const forcedDrawerUnfocused = await page.evaluate(() => {
      const link = document.querySelector('.drawer-link[data-active="true"]')
      const style = getComputedStyle(link)
      const activeTabIndicator = getComputedStyle(document.querySelector('.drawer-tab[aria-selected="true"]'), "::after")
      return {
        activeTabBarColor: activeTabIndicator.backgroundColor,
        focused: link.matches(":focus-visible"),
        outlineColor: style.outlineColor,
        outlineOffset: style.outlineOffset,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      }
    })
    expect(
      !forcedDrawerUnfocused.focused
      && forcedDrawerUnfocused.activeTabBarColor === forcedA11y.highlightColor
      && forcedDrawerUnfocused.outlineStyle === "solid"
      && forcedDrawerUnfocused.outlineWidth === "1px"
      && forcedDrawerUnfocused.outlineOffset === "-1px"
      && forcedDrawerUnfocused.outlineColor === forcedA11y.highlightColor,
      `forced-colors: active must render Highlight active tab bar and 1px Highlight outline on unfocused .drawer-link[data-active="true"]; got ${JSON.stringify(forcedDrawerUnfocused)}`,
    )
    await page.locator('.drawer-link[data-active="true"]').focus()
    const forcedDrawerFocused = await page.evaluate(() => {
      const link = document.querySelector('.drawer-link[data-active="true"]')
      const style = getComputedStyle(link)
      return {
        boxShadow: style.boxShadow,
        focusVisible: link.matches(":focus-visible"),
        outlineColor: style.outlineColor,
        outlineOffset: style.outlineOffset,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      }
    })
    expect(
      forcedDrawerFocused.focusVisible
      && forcedDrawerFocused.outlineStyle === "solid"
      && forcedDrawerFocused.outlineWidth === "2px"
      && forcedDrawerFocused.outlineOffset === "2px"
      && forcedDrawerFocused.outlineColor === forcedA11y.highlightColor
      && forcedDrawerFocused.boxShadow === "none",
      `forced-colors: active must preserve 2px/2px-offset Highlight focus ring on focused .drawer-link[data-active="true"]; got ${JSON.stringify(forcedDrawerFocused)}`,
    )
    await page.keyboard.press("Escape")
    await page.locator("[data-mobile-drawer]").waitFor({ state: "hidden" })

    await page.emulateMedia({ colorScheme: "light", contrast: "more", forcedColors: "none", reducedMotion: "reduce" })
    await page.locator("[data-drawer-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-mobile-drawer]")?.getAttribute("data-state") === "open")
    await page.keyboard.press("Tab")
    await page.locator(".drawer-mode-btn").focus()
    const moreContrastDrawer = await page.evaluate(() => {
      const btn = document.querySelector(".drawer-mode-btn")
      const style = getComputedStyle(btn)
      return {
        boxShadow: style.boxShadow,
        focusVisible: btn.matches(":focus-visible"),
        outlineWidth: style.outlineWidth,
      }
    })
    expect(
      moreContrastDrawer.focusVisible
      && moreContrastDrawer.outlineWidth === "3px"
      && moreContrastDrawer.boxShadow === "none",
      `prefers-contrast: more must thicken MobileDrawer control :focus-visible outline to 3px without shadow; got ${JSON.stringify(moreContrastDrawer)}`,
    )
    await page.keyboard.press("Escape")
    await page.locator("[data-mobile-drawer]").waitFor({ state: "hidden" })

    await page.setViewportSize({ height: 844, width: 1280 })
    await page.keyboard.press("Control+k")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    await page.keyboard.press("Tab")
    const moreContrastCmdk = await page.evaluate(() =>
      [".cmdk-esc", '.cmdk-row[data-active="true"]'].map((selector) => {
        const el = document.querySelector(selector)
        el.focus()
        const style = getComputedStyle(el)
        return {
          boxShadow: style.boxShadow,
          focusVisible: el.matches(":focus-visible"),
          outlineWidth: style.outlineWidth,
          selector,
        }
      }),
    )
    expect(
      moreContrastCmdk.every(item => item.focusVisible && item.outlineWidth === "3px" && item.boxShadow === "none"),
      `prefers-contrast: more must thicken SearchModal :focus-visible outlines to 3px without shadow; got ${JSON.stringify(moreContrastCmdk)}`,
    )
    await page.keyboard.press("Escape")
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })

    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "no-preference" })

    await page.locator("[data-search-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    const cmdkOpenMotion = await page.evaluate(() => {
      const dialog = document.querySelector("[data-search-dialog]")
      const backdrop = getComputedStyle(dialog, "::backdrop")
      const panel = getComputedStyle(document.querySelector(".cmdk-panel"))
      const kbd = getComputedStyle(document.querySelector(".cmdk-esc .kbd"))
      return {
        backdropDuration: backdrop.transitionDuration,
        backdropFilter: backdrop.backdropFilter,
        htmlOverflow: getComputedStyle(document.documentElement).overflow,
        kbdDurations: kbd.transitionDuration.split(", ").map(v => v.trim()),
        kbdProperties: kbd.transitionProperty.split(", ").map(v => v.trim()),
        panelDurations: panel.transitionDuration.split(", ").map(v => v.trim()),
        panelProperties: panel.transitionProperty.split(", ").map(v => v.trim()),
      }
    })
    expect(
      cmdkOpenMotion.htmlOverflow === "hidden"
      && cmdkOpenMotion.backdropFilter === "none"
      && cmdkOpenMotion.backdropDuration === "0.26s"
      && cmdkOpenMotion.panelProperties.includes("opacity")
      && cmdkOpenMotion.panelProperties.includes("transform")
      && cmdkOpenMotion.panelDurations[0] === "0.26s"
      && cmdkOpenMotion.panelDurations[1] === "0.34s"
      && cmdkOpenMotion.kbdProperties.includes("color")
      && cmdkOpenMotion.kbdProperties.includes("border-color")
      && cmdkOpenMotion.kbdDurations.every(v => v === "0.12s"),
      `SearchModal no-preference entrance transitions unexpected; got ${JSON.stringify(cmdkOpenMotion)}`,
    )

    await page.locator(".cmdk-row").first().hover()
    await page.keyboard.press("ArrowDown")
    const cmdkSingleHighlight = await page.evaluate(() => {
      const rows = [...document.querySelectorAll(".cmdk-row")]
      const highlighted = rows.filter(row => getComputedStyle(row).backgroundColor !== "rgba(0, 0, 0, 0)")
      const firstStyle = getComputedStyle(rows[0])
      return {
        activeRowIndex: rows.findIndex(row => row.getAttribute("data-active") === "true"),
        firstHovered: rows[0].matches(":hover"),
        firstBg: firstStyle.backgroundColor,
        highlightedCount: highlighted.length,
        highlightedIndex: rows.indexOf(highlighted[0]),
        rowDuration: firstStyle.transitionDuration,
      }
    })
    expect(
      cmdkSingleHighlight.firstHovered
      && cmdkSingleHighlight.firstBg === "rgba(0, 0, 0, 0)"
      && cmdkSingleHighlight.activeRowIndex === 1
      && cmdkSingleHighlight.highlightedCount === 1
      && cmdkSingleHighlight.highlightedIndex === 1
      && cmdkSingleHighlight.rowDuration === "0s",
      `SearchModal keyboard navigation must not dual-highlight hovered row and must stay 0s instant; got ${JSON.stringify(cmdkSingleHighlight)}`,
    )

    const baselineCmdkEsc = await page.evaluate(() => {
      const btn = document.querySelector(".cmdk-esc")
      btn.focus()
      const style = getComputedStyle(btn)
      return {
        boxShadow: style.boxShadow,
        focusVisible: btn.matches(":focus-visible"),
        outlineWidth: style.outlineWidth,
      }
    })
    expect(
      baselineCmdkEsc.focusVisible
      && baselineCmdkEsc.outlineWidth === "2px"
      && baselineCmdkEsc.boxShadow !== "none",
      `SearchModal .cmdk-esc baseline :focus-visible must use 2px outline with shadow; got ${JSON.stringify(baselineCmdkEsc)}`,
    )

    await page.keyboard.press("Escape")
    const cmdkClosing = await page.evaluate(() => {
      const dialog = document.querySelector("[data-search-dialog]")
      const backdrop = getComputedStyle(dialog, "::backdrop")
      const panel = getComputedStyle(document.querySelector(".cmdk-panel"))
      return {
        backdropDuration: backdrop.transitionDuration,
        htmlOverflow: getComputedStyle(document.documentElement).overflow,
        open: dialog.open,
        panelDurations: panel.transitionDuration.split(", ").map(v => v.trim()),
        pointerEvents: panel.pointerEvents,
        state: dialog.getAttribute("data-state"),
      }
    })
    expect(
      cmdkClosing.open
      && cmdkClosing.state === "closing"
      && cmdkClosing.pointerEvents === "none"
      && cmdkClosing.backdropDuration === "0.18s"
      && cmdkClosing.panelDurations.every(v => v === "0.18s")
      && cmdkClosing.htmlOverflow === "hidden",
      `SearchModal Escape must transition panel and ::backdrop through 0.18s data-state="closing" before releasing scroll lock; got ${JSON.stringify(cmdkClosing)}`,
    )
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })
    const cmdkClosed = await page.evaluate(() => ({
      activeIsTrigger: document.activeElement?.hasAttribute("data-search-trigger") ?? false,
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
      open: document.querySelector("[data-search-dialog]").open,
      state: document.querySelector("[data-search-dialog]").getAttribute("data-state"),
    }))
    expect(
      !cmdkClosed.open
      && cmdkClosed.state === "closed"
      && cmdkClosed.htmlOverflow !== "hidden"
      && cmdkClosed.activeIsTrigger,
      `SearchModal exit completion must unlock scroll and restore focus to trigger; got ${JSON.stringify(cmdkClosed)}`,
    )

    await page.keyboard.press("Control+k")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    await page.keyboard.press("Escape")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "closing")
    await page.keyboard.press("Control+k")
    await page.waitForTimeout(250)
    const cmdkReopenRace = await page.evaluate(() => {
      const dialog = document.querySelector("[data-search-dialog]")
      return {
        focusOnInput: document.activeElement === dialog.querySelector("input"),
        htmlOverflow: getComputedStyle(document.documentElement).overflow,
        open: dialog.open,
        state: dialog.getAttribute("data-state"),
      }
    })
    expect(
      cmdkReopenRace.open
      && cmdkReopenRace.state === "open"
      && cmdkReopenRace.htmlOverflow === "hidden"
      && cmdkReopenRace.focusOnInput,
      `Fast reopen race (⌘K -> Escape -> ⌘K) must stay open after 250ms; got ${JSON.stringify(cmdkReopenRace)}`,
    )
    await page.keyboard.press("Escape")
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })

    const cmdkEnteringImmediateClose = await page.evaluate(async () => {
      const trigger = document.querySelector("[data-search-trigger]")
      const dialog = document.querySelector("[data-search-dialog]")
      trigger.focus()
      trigger.click()
      await Promise.resolve()
      const duringEntering = {
        open: dialog.open,
        state: dialog.getAttribute("data-state"),
      }
      dialog.querySelector(".cmdk-esc").click()
      await Promise.resolve()
      return {
        afterClose: {
          activeIsTrigger: document.activeElement === trigger,
          htmlOverflow: getComputedStyle(document.documentElement).overflow,
          open: dialog.open,
          state: dialog.getAttribute("data-state"),
        },
        duringEntering,
      }
    })
    expect(
      cmdkEnteringImmediateClose.duringEntering.open
      && cmdkEnteringImmediateClose.duringEntering.state === "entering"
      && !cmdkEnteringImmediateClose.afterClose.open
      && cmdkEnteringImmediateClose.afterClose.state === "closed"
      && cmdkEnteringImmediateClose.afterClose.htmlOverflow !== "hidden"
      && cmdkEnteringImmediateClose.afterClose.activeIsTrigger,
      `Closing dialog during "entering" before rAF must close synchronously without phantom scroll lock; got ${JSON.stringify(cmdkEnteringImmediateClose)}`,
    )

    await page.locator("[data-search-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    await page.keyboard.press("Escape")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "closing")
    await page.keyboard.press("Escape")
    const doubleEscClosed = await page.evaluate(() => {
      const dialog = document.querySelector("[data-search-dialog]")
      return {
        activeIsTrigger: document.activeElement?.hasAttribute("data-search-trigger") ?? false,
        htmlOverflow: getComputedStyle(document.documentElement).overflow,
        open: dialog.open,
        state: dialog.getAttribute("data-state"),
      }
    })
    expect(
      !doubleEscClosed.open
      && doubleEscClosed.state === "closed"
      && doubleEscClosed.htmlOverflow !== "hidden"
      && doubleEscClosed.activeIsTrigger,
      `Chromium double-Escape must force-close immediately, sync data-state="closed", and unlock scroll; got ${JSON.stringify(doubleEscClosed)}`,
    )

    // Exhaust any remaining history user-activation budget, then open synthetically so
    // the very first Escape is uncancelable (cancelable: false) while isOpen === true.
    await page.keyboard.press("Escape")
    await page.evaluate(() => document.querySelector("[data-search-trigger]").click())
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    await page.keyboard.press("Escape")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "closed")
    const uncancelableEscReset = await page.evaluate(() => ({
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
      open: document.querySelector("[data-search-dialog]").open,
      state: document.querySelector("[data-search-dialog]").getAttribute("data-state"),
    }))
    expect(
      !uncancelableEscReset.open
      && uncancelableEscReset.state === "closed"
      && uncancelableEscReset.htmlOverflow !== "hidden",
      `Uncancelable Escape (@close -> handleNativeForceClose) must sync data-state="closed" and unlock scroll; got ${JSON.stringify(uncancelableEscReset)}`,
    )
    await page.keyboard.press("Control+k")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    await page.keyboard.press("Escape")
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })

    await page.setViewportSize({ height: 844, width: 375 })
    await page.locator("[data-drawer-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-mobile-drawer]")?.getAttribute("data-state") === "open")
    const drawerInitialOpen = await page.evaluate(() => {
      const drawer = document.querySelector("[data-mobile-drawer]")
      const backdrop = getComputedStyle(drawer, "::backdrop")
      const sheet = getComputedStyle(document.querySelector(".drawer-sheet"))
      const tab = getComputedStyle(document.querySelector(".drawer-tab"))
      const link = getComputedStyle(document.querySelector(".drawer-link"))
      const modeBtn = document.querySelector(".drawer-mode-btn")
      const modeStyle = getComputedStyle(modeBtn)
      const stackRect = modeBtn.querySelector(".appearance-icon-stack").getBoundingClientRect()
      const sunEl = modeBtn.querySelector(".appearance-icon--sun")
      const moonEl = modeBtn.querySelector(".appearance-icon--moon")
      const sunRect = sunEl.getBoundingClientRect()
      const moonRect = moonEl.getBoundingClientRect()
      const section = document.querySelector(".drawer-section")
      return {
        backdropDuration: backdrop.transitionDuration,
        backdropFilter: backdrop.backdropFilter,
        centersAligned:
          Math.abs((sunRect.left + sunRect.width / 2) - (moonRect.left + moonRect.width / 2)) < 0.5
          && Math.abs((sunRect.top + sunRect.height / 2) - (moonRect.top + moonRect.height / 2)) < 0.5,
        linkDurations: link.transitionDuration.split(", ").map(v => v.trim()),
        modeDurations: modeStyle.transitionDuration.split(", ").map(v => v.trim()),
        moonOpacity: getComputedStyle(moonEl).opacity,
        sectionAnimationName: getComputedStyle(section).animationName,
        sectionTabEnter: section.getAttribute("data-tab-enter"),
        sheetDurations: sheet.transitionDuration.split(", ").map(v => v.trim()),
        stackHeight: Math.round(stackRect.height),
        stackWidth: Math.round(stackRect.width),
        sunOpacity: getComputedStyle(sunEl).opacity,
        tabDurations: tab.transitionDuration.split(", ").map(v => v.trim()),
      }
    })
    expect(
      drawerInitialOpen.backdropFilter === "none"
      && drawerInitialOpen.backdropDuration === "0.26s"
      && drawerInitialOpen.sheetDurations[0] === "0.26s"
      && drawerInitialOpen.sheetDurations[1] === "0.34s"
      && drawerInitialOpen.tabDurations.every(v => v === "0.12s")
      && drawerInitialOpen.linkDurations.every(v => v === "0.12s")
      && drawerInitialOpen.modeDurations.every(v => v === "0.12s")
      && drawerInitialOpen.stackWidth === 16
      && drawerInitialOpen.stackHeight === 16
      && drawerInitialOpen.centersAligned
      && drawerInitialOpen.moonOpacity === "1"
      && drawerInitialOpen.sunOpacity === "0"
      && drawerInitialOpen.sectionTabEnter === null
      && drawerInitialOpen.sectionAnimationName === "none",
      `MobileDrawer initial open motion, dual-icon stack, or suppressed initial tab animation unexpected; got ${JSON.stringify(drawerInitialOpen)}`,
    )

    await page.locator("#drawer-tab-recipes").click()
    const drawerTabSwitch = await page.evaluate(() => {
      const section = document.querySelector(".drawer-section")
      const style = getComputedStyle(section)
      return {
        animationDuration: style.animationDuration,
        animationName: style.animationName,
        tabEnter: section.getAttribute("data-tab-enter"),
      }
    })
    expect(
      drawerTabSwitch.tabEnter === "true"
      && drawerTabSwitch.animationDuration === "0.26s"
      && drawerTabSwitch.animationName !== "none",
      `MobileDrawer switching tabs while open must trigger 260ms list entrance animation; got ${JSON.stringify(drawerTabSwitch)}`,
    )

    await page.keyboard.press("Escape")
    const drawerClosing = await page.evaluate(() => {
      const drawer = document.querySelector("[data-mobile-drawer]")
      const backdrop = getComputedStyle(drawer, "::backdrop")
      const sheet = getComputedStyle(document.querySelector(".drawer-sheet"))
      return {
        backdropDuration: backdrop.transitionDuration,
        htmlOverflow: getComputedStyle(document.documentElement).overflow,
        open: drawer.open,
        pointerEvents: sheet.pointerEvents,
        sheetDurations: sheet.transitionDuration.split(", ").map(v => v.trim()),
        state: drawer.getAttribute("data-state"),
      }
    })
    expect(
      drawerClosing.open
      && drawerClosing.state === "closing"
      && drawerClosing.pointerEvents === "none"
      && drawerClosing.backdropDuration === "0.18s"
      && drawerClosing.sheetDurations.every(v => v === "0.18s")
      && drawerClosing.htmlOverflow === "hidden",
      `MobileDrawer Escape must transition sheet and ::backdrop through 0.18s data-state="closing" before releasing scroll lock; got ${JSON.stringify(drawerClosing)}`,
    )
    await page.locator("[data-mobile-drawer]").waitFor({ state: "hidden" })
    const drawerClosed = await page.evaluate(() => ({
      activeIsTrigger: document.activeElement?.hasAttribute("data-drawer-trigger") ?? false,
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
      open: document.querySelector("[data-mobile-drawer]").open,
      state: document.querySelector("[data-mobile-drawer]").getAttribute("data-state"),
    }))
    expect(
      !drawerClosed.open
      && drawerClosed.state === "closed"
      && drawerClosed.htmlOverflow !== "hidden"
      && drawerClosed.activeIsTrigger,
      `MobileDrawer exit completion must unlock scroll and restore focus to trigger; got ${JSON.stringify(drawerClosed)}`,
    )

    await page.locator("[data-drawer-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-mobile-drawer]")?.getAttribute("data-state") === "open")
    expect(
      await page.locator(".drawer-section").getAttribute("data-tab-enter") === null,
      "Reopening MobileDrawer must not replay tab-switch entrance animation",
    )
    await page.keyboard.press("Control+k")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    const drawerToSearchMutex = await page.evaluate(() => {
      const searchDialog = document.querySelector("[data-search-dialog]")
      const drawerDialog = document.querySelector("[data-mobile-drawer]")
      return {
        drawerOpen: drawerDialog.open,
        drawerState: drawerDialog.getAttribute("data-state"),
        focusOnSearchInput: document.activeElement === searchDialog.querySelector("input"),
        openDialogCount: document.querySelectorAll("dialog[open]").length,
        searchOpen: searchDialog.open,
      }
    })
    expect(
      drawerToSearchMutex.openDialogCount === 1
      && drawerToSearchMutex.searchOpen
      && !drawerToSearchMutex.drawerOpen
      && drawerToSearchMutex.drawerState === "closed"
      && drawerToSearchMutex.focusOnSearchInput,
      `Opening SearchModal while MobileDrawer is open must close MobileDrawer synchronously without dual Top Layer dialogs; got ${JSON.stringify(drawerToSearchMutex)}`,
    )

    await page.evaluate(() => document.querySelector("[data-drawer-trigger]").click())
    await page.waitForFunction(() => document.querySelector("[data-mobile-drawer]")?.getAttribute("data-state") === "open")
    const searchToDrawerMutex = await page.evaluate(() => {
      const searchDialog = document.querySelector("[data-search-dialog]")
      const drawerDialog = document.querySelector("[data-mobile-drawer]")
      return {
        drawerOpen: drawerDialog.open,
        openDialogCount: document.querySelectorAll("dialog[open]").length,
        searchOpen: searchDialog.open,
        searchState: searchDialog.getAttribute("data-state"),
      }
    })
    expect(
      searchToDrawerMutex.openDialogCount === 1
      && searchToDrawerMutex.drawerOpen
      && !searchToDrawerMutex.searchOpen
      && searchToDrawerMutex.searchState === "closed",
      `Opening MobileDrawer while SearchModal is open must close SearchModal synchronously; got ${JSON.stringify(searchToDrawerMutex)}`,
    )

    await page.keyboard.press("Control+k")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    const pingPongSearchBack = await page.evaluate(() => {
      const searchDialog = document.querySelector("[data-search-dialog]")
      const drawerDialog = document.querySelector("[data-mobile-drawer]")
      const panelRect = searchDialog.querySelector(".cmdk-panel").getBoundingClientRect()
      const hitEl = document.elementFromPoint(
        panelRect.left + panelRect.width / 2,
        panelRect.top + panelRect.height / 2,
      )
      return {
        centerHitInsideSearch: Boolean(hitEl && searchDialog.contains(hitEl)),
        drawerOpen: drawerDialog.open,
        drawerState: drawerDialog.getAttribute("data-state"),
        focusOnSearchInput: document.activeElement === searchDialog.querySelector("input"),
        openDialogCount: document.querySelectorAll("dialog[open]").length,
        searchOpen: searchDialog.open,
      }
    })
    expect(
      pingPongSearchBack.openDialogCount === 1
      && pingPongSearchBack.searchOpen
      && !pingPongSearchBack.drawerOpen
      && pingPongSearchBack.drawerState === "closed"
      && pingPongSearchBack.focusOnSearchInput
      && pingPongSearchBack.centerHitInsideSearch,
      `Rapid Search -> Drawer -> Search switch must keep SearchModal topmost, interactive, and focused; got ${JSON.stringify(pingPongSearchBack)}`,
    )
    await page.keyboard.press("Escape")
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })

    await page.locator("[data-search-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    await page.keyboard.press("Escape")
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur()
    })
    await page.keyboard.press("Control+k")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    await page.evaluate(() => document.querySelector("[data-drawer-trigger]").click())
    await page.waitForFunction(() => document.querySelector("[data-mobile-drawer]")?.getAttribute("data-state") === "open")
    await page.keyboard.press("Escape")
    await page.locator("[data-mobile-drawer]").waitFor({ state: "hidden" })
    const postUntriggeredHandoffFocus = await page.evaluate(() => ({
      activeIsBody: document.activeElement === document.body,
      activeIsStaleSearchTrigger: document.activeElement?.hasAttribute("data-search-trigger") ?? false,
    }))
    expect(
      postUntriggeredHandoffFocus.activeIsBody && !postUntriggeredHandoffFocus.activeIsStaleSearchTrigger,
      `Cross-dialog switch after untriggered Ctrl+K open must not restore stale focus from an earlier session; got ${JSON.stringify(postUntriggeredHandoffFocus)}`,
    )

    await page.keyboard.press("Control+k")
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    await page.locator("[data-search-dialog] input").fill("colors")
    await page.locator(".cmdk-row", { hasText: "/tokens/colors" }).click()
    await page.waitForFunction(() => window.location.pathname === "/tokens/colors")
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })
    const searchNavClose = await page.evaluate(() => {
      const dialog = document.querySelector("[data-search-dialog]")
      return {
        htmlOverflow: getComputedStyle(document.documentElement).overflow,
        open: dialog.open,
        pathname: window.location.pathname,
        state: dialog.getAttribute("data-state"),
      }
    })
    expect(
      searchNavClose.pathname === "/tokens/colors"
      && !searchNavClose.open
      && searchNavClose.state === "closed"
      && searchNavClose.htmlOverflow !== "hidden",
      `Clicking .cmdk-row route navigation must close SearchModal and unlock scroll; got ${JSON.stringify(searchNavClose)}`,
    )

    await page.locator("[data-drawer-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-mobile-drawer]")?.getAttribute("data-state") === "open")
    await page.locator('.drawer-link[href="/guide/getting-started"]').click()
    await page.waitForFunction(() => window.location.pathname === "/guide/getting-started")
    await page.locator("[data-mobile-drawer]").waitFor({ state: "hidden" })
    const drawerNavClose = await page.evaluate(() => {
      const drawer = document.querySelector("[data-mobile-drawer]")
      return {
        htmlOverflow: getComputedStyle(document.documentElement).overflow,
        open: drawer.open,
        pathname: window.location.pathname,
        state: drawer.getAttribute("data-state"),
      }
    })
    expect(
      drawerNavClose.pathname === "/guide/getting-started"
      && !drawerNavClose.open
      && drawerNavClose.state === "closed"
      && drawerNavClose.htmlOverflow !== "hidden",
      `Clicking .drawer-link route navigation must close MobileDrawer and unlock scroll; got ${JSON.stringify(drawerNavClose)}`,
    )

    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })
    await page.setViewportSize({ height: 844, width: 1280 })
    await page.locator("[data-search-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-search-dialog]")?.getAttribute("data-state") === "open")
    const reducedCmdk = await page.evaluate(async () => {
      const dialog = document.querySelector("[data-search-dialog]")
      const backdrop = getComputedStyle(dialog, "::backdrop")
      const panelEl = document.querySelector(".cmdk-panel")
      const panel = getComputedStyle(panelEl)
      const kbd = getComputedStyle(document.querySelector(".cmdk-esc .kbd"))
      const snapshot = {
        backdropDuration: backdrop.transitionDuration,
        backdropProperty: backdrop.transitionProperty,
        kbdDurations: kbd.transitionDuration.split(", ").map(v => v.trim()),
        panelDuration: panel.transitionDuration,
        panelProperty: panel.transitionProperty,
        panelTransform: panel.transform,
      }
      await Promise.all(dialog.getAnimations({ subtree: true }).map(anim => anim.finished.catch(() => {})))
      return snapshot
    })
    expect(
      reducedCmdk.backdropProperty === "opacity"
      && reducedCmdk.backdropDuration === "0.12s"
      && reducedCmdk.panelTransform === "none"
      && reducedCmdk.panelProperty === "opacity"
      && reducedCmdk.panelDuration === "0.12s"
      && reducedCmdk.kbdDurations.every(v => v === "0s"),
      `prefers-reduced-motion: reduce must degrade SearchModal panel and ::backdrop to 0.12s opacity fade with transform: none; got ${JSON.stringify(reducedCmdk)}`,
    )
    await page.keyboard.press("Escape")
    const reducedCmdkClosing = await page.evaluate(() => {
      const dialog = document.querySelector("[data-search-dialog]")
      return {
        backdropDuration: getComputedStyle(dialog, "::backdrop").transitionDuration,
        panelDuration: getComputedStyle(document.querySelector(".cmdk-panel")).transitionDuration,
        state: dialog.getAttribute("data-state"),
      }
    })
    expect(
      reducedCmdkClosing.state === "closing"
      && reducedCmdkClosing.backdropDuration === "0.12s"
      && reducedCmdkClosing.panelDuration === "0.12s",
      `prefers-reduced-motion: reduce SearchModal closing must keep 0.12s fade on panel and ::backdrop; got ${JSON.stringify(reducedCmdkClosing)}`,
    )
    await page.locator("[data-search-dialog]").waitFor({ state: "hidden" })
    const reducedCmdkClosed = await page.evaluate(() => ({
      activeIsTrigger: document.activeElement?.hasAttribute("data-search-trigger") ?? false,
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
    }))
    expect(
      reducedCmdkClosed.htmlOverflow !== "hidden" && reducedCmdkClosed.activeIsTrigger,
      `prefers-reduced-motion: reduce SearchModal Escape must unlock scroll and restore focus; got ${JSON.stringify(reducedCmdkClosed)}`,
    )

    await page.setViewportSize({ height: 844, width: 375 })
    await page.locator("[data-drawer-trigger]").click()
    await page.waitForFunction(() => document.querySelector("[data-mobile-drawer]")?.getAttribute("data-state") === "open")
    await page.locator("#drawer-tab-recipes").click()
    const reducedDrawer = await page.evaluate(async () => {
      const drawer = document.querySelector("[data-mobile-drawer]")
      const backdrop = getComputedStyle(drawer, "::backdrop")
      const sheet = getComputedStyle(document.querySelector(".drawer-sheet"))
      const section = getComputedStyle(document.querySelector(".drawer-section"))
      const durations = selector => getComputedStyle(document.querySelector(selector)).transitionDuration.split(", ").map(v => v.trim())
      const snapshot = {
        backdropDuration: backdrop.transitionDuration,
        backdropProperty: backdrop.transitionProperty,
        linkDurations: durations(".drawer-link"),
        modeDurations: durations(".drawer-mode-btn"),
        sectionAnimationDuration: section.animationDuration,
        sectionTransform: section.transform,
        sheetDuration: sheet.transitionDuration,
        sheetProperty: sheet.transitionProperty,
        sheetTransform: sheet.transform,
        tabDurations: durations(".drawer-tab"),
      }
      await Promise.all(drawer.getAnimations({ subtree: true }).map(anim => anim.finished.catch(() => {})))
      return snapshot
    })
    expect(
      reducedDrawer.backdropProperty === "opacity"
      && reducedDrawer.backdropDuration === "0.12s"
      && reducedDrawer.sheetTransform === "none"
      && reducedDrawer.sheetProperty === "opacity"
      && reducedDrawer.sheetDuration === "0.12s"
      && reducedDrawer.sectionAnimationDuration === "0.12s"
      && reducedDrawer.sectionTransform === "none"
      && [reducedDrawer.tabDurations, reducedDrawer.linkDurations, reducedDrawer.modeDurations].every(list => list.every(v => v === "0s")),
      `prefers-reduced-motion: reduce must degrade MobileDrawer sheet, ::backdrop, and tab switch to 0.12s opacity fade with transform: none; got ${JSON.stringify(reducedDrawer)}`,
    )
    await page.keyboard.press("Escape")
    const reducedDrawerClosing = await page.evaluate(() => {
      const drawer = document.querySelector("[data-mobile-drawer]")
      return {
        backdropDuration: getComputedStyle(drawer, "::backdrop").transitionDuration,
        sheetDuration: getComputedStyle(document.querySelector(".drawer-sheet")).transitionDuration,
        state: drawer.getAttribute("data-state"),
      }
    })
    expect(
      reducedDrawerClosing.state === "closing"
      && reducedDrawerClosing.backdropDuration === "0.12s"
      && reducedDrawerClosing.sheetDuration === "0.12s",
      `prefers-reduced-motion: reduce MobileDrawer closing must keep 0.12s fade on sheet and ::backdrop; got ${JSON.stringify(reducedDrawerClosing)}`,
    )
    await page.locator("[data-mobile-drawer]").waitFor({ state: "hidden" })
    const reducedDrawerClosed = await page.evaluate(() => ({
      activeIsTrigger: document.activeElement?.hasAttribute("data-drawer-trigger") ?? false,
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
    }))
    expect(
      reducedDrawerClosed.htmlOverflow !== "hidden" && reducedDrawerClosed.activeIsTrigger,
      `prefers-reduced-motion: reduce MobileDrawer Escape must unlock scroll and restore focus; got ${JSON.stringify(reducedDrawerClosed)}`,
    )

    // 1d. Homepage & RecipeShowcase scoped :focus-visible contrast / forced-colors fallbacks
    const readFocusedStyles = (selectors, withHighlight = false) =>
      page.evaluate(({ list, probeHighlight }) => {
        let highlightColor = null
        if (probeHighlight) {
          const probe = document.createElement("button")
          probe.style.cssText = "outline: 2px solid Highlight"
          document.body.append(probe)
          highlightColor = getComputedStyle(probe).outlineColor
          probe.remove()
        }
        const items = Object.fromEntries(list.map((selector) => {
          const el = document.querySelector(selector)
          el.focus()
          const style = getComputedStyle(el)
          return [selector, {
            borderColor: style.borderColor,
            boxShadow: style.boxShadow,
            focusVisible: el.matches(":focus-visible"),
            opacity: style.opacity,
            outlineColor: style.outlineColor,
            outlineStyle: style.outlineStyle,
            outlineWidth: style.outlineWidth,
          }]
        }))
        return { highlightColor, items }
      }, { list: selectors, probeHighlight: withHighlight })

    await page.setViewportSize({ height: 844, width: 1280 })
    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })
    await page.goto(`${origin}/`)
    await page.evaluate(() => document.fonts.ready)
    const homeFocusSelectors = [".install-cmd", ".panel-copy", ".band-link", ".switch", ".field input"]
    const homeUnfocused = await page.evaluate(() => ({
      inputBorderColor: getComputedStyle(document.querySelector(".field input")).borderColor,
      panelCopyOpacity: getComputedStyle(document.querySelector(".panel-copy")).opacity,
    }))
    await page.keyboard.press("Tab")
    const homeBaseFocus = await readFocusedStyles(homeFocusSelectors)
    expect(
      homeUnfocused.panelCopyOpacity === "0"
      && homeFocusSelectors.every((selector) => {
        const item = homeBaseFocus.items[selector]
        return item.focusVisible && item.outlineStyle === "solid" && item.outlineWidth === "2px" && item.boxShadow !== "none"
      })
      && homeBaseFocus.items[".panel-copy"].opacity === "1"
      && homeBaseFocus.items[".field input"].borderColor === homeBaseFocus.items[".field input"].outlineColor
      && homeBaseFocus.items[".field input"].borderColor !== homeUnfocused.inputBorderColor,
      `Homepage scoped :focus-visible baseline unexpected; got ${JSON.stringify({ homeUnfocused, homeBaseFocus })}`,
    )

    await page.emulateMedia({ colorScheme: "light", contrast: "more", forcedColors: "none", reducedMotion: "reduce" })
    const homeMoreFocus = await readFocusedStyles(homeFocusSelectors)
    expect(
      homeFocusSelectors.every((selector) => {
        const item = homeMoreFocus.items[selector]
        return item.focusVisible && item.outlineWidth === "3px" && item.boxShadow === "none"
      })
      && homeMoreFocus.items[".panel-copy"].opacity === "1"
      && homeMoreFocus.items[".field input"].borderColor === homeMoreFocus.items[".field input"].outlineColor
      && homeMoreFocus.items[".field input"].borderColor !== homeUnfocused.inputBorderColor,
      `Homepage prefers-contrast: more must thicken scoped :focus-visible outlines to 3px without shadow while preserving .panel-copy opacity and .field input border-color; got ${JSON.stringify(homeMoreFocus)}`,
    )

    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "active", reducedMotion: "reduce" })
    const homeForcedFocus = await readFocusedStyles(homeFocusSelectors, true)
    expect(
      homeForcedFocus.highlightColor !== homeBaseFocus.items[".install-cmd"].outlineColor
      && homeFocusSelectors.every((selector) => {
        const item = homeForcedFocus.items[selector]
        return item.focusVisible && item.outlineWidth === "2px" && item.outlineColor === homeForcedFocus.highlightColor && item.boxShadow === "none"
      })
      && homeForcedFocus.items[".panel-copy"].opacity === "1",
      `Homepage forced-colors: active must apply Highlight outline without shadow on scoped :focus-visible controls while keeping .panel-copy visible; got ${JSON.stringify(homeForcedFocus)}`,
    )

    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })
    await page.goto(`${origin}/recipes/button`)
    await page.locator('[data-recipe-showcase="button"]').waitFor({ state: "visible" })
    const showcaseFocusSelectors = [".rs-tab", ".rs-copy"]
    await page.keyboard.press("Tab")
    const rsBaseFocus = await readFocusedStyles(showcaseFocusSelectors)
    expect(
      rsBaseFocus.items[".rs-tab"].focusVisible
      && rsBaseFocus.items[".rs-tab"].outlineStyle === "solid"
      && rsBaseFocus.items[".rs-tab"].outlineWidth === "2px"
      && rsBaseFocus.items[".rs-copy"].focusVisible
      && rsBaseFocus.items[".rs-copy"].outlineWidth === "2px"
      && rsBaseFocus.items[".rs-copy"].boxShadow !== "none",
      `RecipeShowcase scoped :focus-visible baseline unexpected; got ${JSON.stringify(rsBaseFocus)}`,
    )

    await page.emulateMedia({ colorScheme: "light", contrast: "more", forcedColors: "none", reducedMotion: "reduce" })
    const rsMoreFocus = await readFocusedStyles(showcaseFocusSelectors)
    expect(
      showcaseFocusSelectors.every((selector) => {
        const item = rsMoreFocus.items[selector]
        return item.focusVisible && item.outlineWidth === "3px" && item.boxShadow === "none"
      }),
      `RecipeShowcase prefers-contrast: more must thicken .rs-tab and .rs-copy :focus-visible outlines to 3px without shadow; got ${JSON.stringify(rsMoreFocus)}`,
    )

    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "active", reducedMotion: "reduce" })
    const rsForcedFocus = await readFocusedStyles(showcaseFocusSelectors, true)
    expect(
      rsForcedFocus.highlightColor !== rsBaseFocus.items[".rs-copy"].outlineColor
      && showcaseFocusSelectors.every((selector) => {
        const item = rsForcedFocus.items[selector]
        return item.focusVisible && item.outlineWidth === "2px" && item.outlineColor === rsForcedFocus.highlightColor && item.boxShadow === "none"
      }),
      `RecipeShowcase forced-colors: active must apply Highlight outline without shadow on .rs-tab and .rs-copy :focus-visible; got ${JSON.stringify(rsForcedFocus)}`,
    )

    await page.setViewportSize({ height: 844, width: 1280 })
    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })

    // 1e. Top-nav underline, desktop sidebar pill + section entrance, and doc prose motion
    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "no-preference" })
    try {
      const readKeyframesRule = name => page.evaluate((targetName) => {
        const collect = (rules) => {
          for (const rule of rules) {
            if (typeof CSSKeyframesRule !== "undefined" && rule instanceof CSSKeyframesRule && rule.name === targetName) {
              return [...rule.cssRules].map(frame => ({
                keyText: frame.keyText,
                transform: frame.style.transform || "",
              }))
            }
            if ("cssRules" in rule && rule.cssRules) {
              const found = collect(rule.cssRules)
              if (found)
                return found
            }
          }
          return null
        }
        for (const sheet of document.styleSheets) {
          let rules
          try {
            rules = sheet.cssRules
          }
          catch {
            continue
          }
          const found = collect(rules)
          if (found)
            return found
        }
        return null
      }, name)

      // Cold load on "/" followed by first client navigation into a doc page must trigger 260ms + 6px doc-prose slide entrance
      await page.goto(`${origin}/`)
      await page.evaluate(() => document.fonts.ready)
      await page.locator('.top-nav a[href="/guide/getting-started"]').click()
      await page.waitForFunction(() =>
        window.location.pathname === "/guide/getting-started"
        && document.querySelector("article.doc-prose h1")?.textContent?.trim() === "Getting started"
        && document.querySelector("article.doc-prose")?.getAttribute("data-enter") === "slide",
      )
      const coldHomeToDoc = await page.evaluate(async () => {
        const prose = document.querySelector("article.doc-prose")
        const style = getComputedStyle(prose)
        await Promise.all(prose.getAnimations().map(a => a.finished.catch(() => {})))
        return {
          animationDuration: style.animationDuration,
          animationName: style.animationName,
          enter: prose.getAttribute("data-enter"),
        }
      })
      const docProseInKeyframes = await readKeyframesRule("doc-prose-in")
      const docProseFadeKeyframes = await readKeyframesRule("doc-prose-fade")
      const sidebarSectionInKeyframes = await readKeyframesRule("sidebar-section-in")
      const docProseInHas6px = Array.isArray(docProseInKeyframes)
        && docProseInKeyframes.some(frame => /translateY\(\s*6px\s*\)/i.test(frame.transform))
      const docProseFadeIsOpacityOnly = Array.isArray(docProseFadeKeyframes)
        && docProseFadeKeyframes.every(frame => !frame.transform || frame.transform === "none")
      const sidebarSectionInHas6px = Array.isArray(sidebarSectionInKeyframes)
        && sidebarSectionInKeyframes.some(frame => /translateY\(\s*6px\s*\)/i.test(frame.transform))
      expect(
        coldHomeToDoc.enter === "slide"
        && coldHomeToDoc.animationName === "doc-prose-in"
        && coldHomeToDoc.animationDuration === "0.26s"
        && docProseInHas6px,
        `Cold load "/" followed by first doc navigation must trigger 0.26s 6px doc-prose-in entrance; got ${JSON.stringify({ coldHomeToDoc, docProseInKeyframes })}`,
      )

      // Cold load on /tokens/semantic (non-zero x in top-nav and non-zero y in sidebar):
      // indicators snap into place without flying in from origin, and neither sidebar section nor doc prose animates.
      await page.goto(`${origin}/tokens/semantic`)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForFunction(() =>
        document.querySelector(".top-nav")?.getAttribute("data-indicator-ready") === "true"
        && document.querySelector(".top-nav__indicator")?.getAttribute("data-motion") === "slide"
        && document.querySelector(".docs-sidebar")?.getAttribute("data-indicator-ready") === "true"
        && document.querySelector(".docs-sidebar__indicator")?.getAttribute("data-motion") === "slide",
      )
      const initialNavState = await page.evaluate(() => {
        const topInd = document.querySelector(".top-nav__indicator")
        const topActive = document.querySelector('.top-nav a[data-active="true"]')
        const topIndRect = topInd.getBoundingClientRect()
        const topActiveRect = topActive.getBoundingClientRect()
        const topIndStyle = getComputedStyle(topInd)
        const topActiveStyle = getComputedStyle(topActive)
        const topIndMatrix = new DOMMatrix(topIndStyle.transform)

        const sideInd = document.querySelector(".docs-sidebar__indicator")
        const sideActive = document.querySelector('.docs-sidebar .nav-link[data-active="true"]')
        const sideIndRect = sideInd.getBoundingClientRect()
        const sideActiveRect = sideActive.getBoundingClientRect()
        const sideIndStyle = getComputedStyle(sideInd)
        const sideActiveStyle = getComputedStyle(sideActive)
        const sideContent = document.querySelector(".docs-sidebar__content")
        const prose = document.querySelector("article.doc-prose")

        return {
          proseAnimationName: getComputedStyle(prose).animationName,
          proseEnter: prose.getAttribute("data-enter"),
          sideActiveBg: sideActiveStyle.backgroundColor,
          sideContentAnimationName: getComputedStyle(sideContent).animationName,
          sideContentEnter: sideContent.getAttribute("data-section-enter"),
          sideIndAligned:
            Math.abs(sideIndRect.left - sideActiveRect.left) <= 1
            && Math.abs(sideIndRect.top - sideActiveRect.top) <= 1
            && Math.abs(sideIndRect.width - sideActiveRect.width) <= 1
            && Math.abs(sideIndRect.height - sideActiveRect.height) <= 1,
          sideIndBg: sideIndStyle.backgroundColor,
          sideIndDurations: sideIndStyle.transitionDuration.split(", ").map(v => v.trim()),
          sideIndOpacity: sideIndStyle.opacity,
          sideIndRunningTransformAnims: sideInd.getAnimations().filter(a => a.transitionProperty === "transform").length,
          sideIndTopOffset: sideIndRect.top - document.querySelector(".docs-sidebar__content").getBoundingClientRect().top,
          topActiveBg: topActiveStyle.backgroundColor,
          topIndAligned:
            Math.abs(topIndRect.left - topActiveRect.left) <= 1
            && Math.abs(topIndRect.top - topActiveRect.top) <= 1
            && Math.abs(topIndRect.width - topActiveRect.width) <= 1
            && Math.abs(topIndRect.height - topActiveRect.height) <= 1
            && Math.round(topIndRect.height) === 34,
          topIndAriaHidden: topInd.getAttribute("aria-hidden"),
          topIndBg: topIndStyle.backgroundColor,
          topIndBorderRadius: topIndStyle.borderRadius,
          topIndDurations: topIndStyle.transitionDuration.split(", ").map(v => v.trim()),
          topIndLeftOffset: topIndRect.left - document.querySelector(".top-nav").getBoundingClientRect().left,
          topIndOpacity: topIndStyle.opacity,
          topIndRunningTransformAnims: topInd.getAnimations().filter(a => a.transitionProperty === "transform").length,
          topIndScaleX: topIndMatrix.m11,
        }
      })
      expect(
        initialNavState.topIndAriaHidden === "true"
        && initialNavState.topIndOpacity === "1"
        && initialNavState.topIndLeftOffset > 40
        && initialNavState.topIndAligned
        && initialNavState.topIndScaleX === 1
        && initialNavState.topIndBorderRadius === "8px"
        && initialNavState.topIndBg !== "rgba(0, 0, 0, 0)"
        && initialNavState.topActiveBg === "rgba(0, 0, 0, 0)"
        && initialNavState.topIndRunningTransformAnims === 0
        && initialNavState.topIndDurations.every(v => v === "0.26s")
        && initialNavState.sideIndOpacity === "1"
        && initialNavState.sideIndTopOffset > 100
        && initialNavState.sideIndAligned
        && initialNavState.sideIndRunningTransformAnims === 0
        && initialNavState.sideIndDurations.every(v => v === "0.26s")
        && initialNavState.sideIndBg !== "rgba(0, 0, 0, 0)"
        && initialNavState.sideActiveBg === "rgba(0, 0, 0, 0)"
        && initialNavState.sideContentEnter === null
        && initialNavState.sideContentAnimationName === "none"
        && initialNavState.proseEnter === null
        && initialNavState.proseAnimationName === "none",
        `Initial hydration on /tokens/semantic must snap indicators without fly-in, keep active nav-link bg transparent, and suppress initial entrance animations; got ${JSON.stringify(initialNavState)}`,
      )

      // Same-section nav (/tokens/semantic -> /tokens/motion):
      // sidebar pill slides 0.26s, sidebar section does NOT replay, doc prose plays 0.26s slide-in with 6px translateY.
      await page.locator('.docs-sidebar a[href="/tokens/motion"]').click()
      await page.waitForFunction(() =>
        window.location.pathname === "/tokens/motion"
        && Boolean(document.querySelector('.docs-sidebar a[href="/tokens/motion"][data-active="true"]'))
        && document.querySelector("article.doc-prose")?.getAttribute("data-enter") === "slide",
      )
      const sameSectionMotion = await page.evaluate(async () => {
        const sideInd = document.querySelector(".docs-sidebar__indicator")
        const sideContent = document.querySelector(".docs-sidebar__content")
        const prose = document.querySelector("article.doc-prose")
        const proseStyle = getComputedStyle(prose)
        const proseAnims = prose.getAnimations()
        const sideIndDurations = getComputedStyle(sideInd).transitionDuration.split(", ").map(v => v.trim())
        const sideIndMotion = sideInd.getAttribute("data-motion")
        const sideContentEnter = sideContent.getAttribute("data-section-enter")
        const sideContentAnimName = getComputedStyle(sideContent).animationName

        await Promise.all([
          ...sideInd.getAnimations().map(a => a.finished.catch(() => {})),
          ...proseAnims.map(a => a.finished.catch(() => {})),
        ])

        const sideActive = document.querySelector('.docs-sidebar .nav-link[data-active="true"]')
        const sideIndRect = sideInd.getBoundingClientRect()
        const sideActiveRect = sideActive.getBoundingClientRect()
        return {
          proseAnimationDuration: proseStyle.animationDuration,
          proseAnimationName: proseStyle.animationName,
          proseEnter: prose.getAttribute("data-enter"),
          sideActiveBg: getComputedStyle(sideActive).backgroundColor,
          sideContentAnimName,
          sideContentEnter,
          sideIndAligned:
            Math.abs(sideIndRect.left - sideActiveRect.left) <= 1
            && Math.abs(sideIndRect.top - sideActiveRect.top) <= 1
            && Math.abs(sideIndRect.width - sideActiveRect.width) <= 1
            && Math.abs(sideIndRect.height - sideActiveRect.height) <= 1,
          sideIndDurations,
          sideIndMotion,
        }
      })
      expect(
        sameSectionMotion.sideIndMotion === "slide"
        && sameSectionMotion.sideIndDurations.every(v => v === "0.26s")
        && sameSectionMotion.sideIndAligned
        && sameSectionMotion.sideActiveBg === "rgba(0, 0, 0, 0)"
        && sameSectionMotion.sideContentEnter === null
        && sameSectionMotion.sideContentAnimName === "none"
        && sameSectionMotion.proseEnter === "slide"
        && sameSectionMotion.proseAnimationName === "doc-prose-in"
        && sameSectionMotion.proseAnimationDuration === "0.26s"
        && docProseInHas6px,
        `Same-section navigation must slide sidebar pill 0.26s without replaying section entrance and play 0.26s 6px doc-prose entry; got ${JSON.stringify({ docProseInKeyframes, sameSectionMotion })}`,
      )

      // Sidebar scroll lockstep: scrolling .docs-sidebar keeps shared pill aligned with active nav-link
      await page.setViewportSize({ height: 420, width: 1280 })
      const sidebarScrollLockstep = await page.evaluate(() => {
        const sidebar = document.querySelector(".docs-sidebar")
        sidebar.scrollTop = 120
        const sideIndRect = document.querySelector(".docs-sidebar__indicator").getBoundingClientRect()
        const sideActiveRect = document.querySelector('.docs-sidebar .nav-link[data-active="true"]').getBoundingClientRect()
        return {
          aligned:
            Math.abs(sideIndRect.top - sideActiveRect.top) <= 1
            && Math.abs(sideIndRect.left - sideActiveRect.left) <= 1,
          scrollTop: sidebar.scrollTop,
        }
      })
      expect(
        sidebarScrollLockstep.scrollTop > 0 && sidebarScrollLockstep.aligned,
        `Desktop sidebar pill must remain locked to active .nav-link during sidebar scroll; got ${JSON.stringify(sidebarScrollLockstep)}`,
      )
      await page.setViewportSize({ height: 844, width: 1280 })

      // Cross-page #hash anchor jump (/tokens/motion -> /guide/getting-started#reduced-motion):
      // doc prose skips 6px vertical shift (uses 0.12s opacity fade), top-nav indicator slides 0.26s to Guide.
      await page.locator('article.doc-prose a[href="/guide/getting-started#reduced-motion"]').click()
      await page.waitForFunction(() =>
        window.location.pathname === "/guide/getting-started"
        && window.location.hash === "#reduced-motion"
        && Boolean(document.querySelector('.top-nav a[href="/guide/getting-started"][data-active="true"]'))
        && document.querySelector("article.doc-prose h1")?.textContent?.trim() === "Getting started",
      )
      const hashNavMotion = await page.evaluate(async () => {
        const prose = document.querySelector("article.doc-prose")
        const proseStyle = getComputedStyle(prose)
        const proseAnims = prose.getAnimations()
        const topInd = document.querySelector(".top-nav__indicator")
        const topIndDurations = getComputedStyle(topInd).transitionDuration.split(", ").map(v => v.trim())
        await Promise.all([
          ...topInd.getAnimations().map(a => a.finished.catch(() => {})),
          ...proseAnims.map(a => a.finished.catch(() => {})),
        ])
        const topIndRect = topInd.getBoundingClientRect()
        const topActiveRect = document.querySelector('.top-nav a[data-active="true"]').getBoundingClientRect()
        return {
          proseAnimationDuration: proseStyle.animationDuration,
          proseAnimationName: proseStyle.animationName,
          proseEnter: prose.getAttribute("data-enter"),
          proseTransform: proseStyle.transform,
          topIndAligned:
            Math.abs(topIndRect.left - topActiveRect.left) <= 1
            && Math.abs(topIndRect.top - topActiveRect.top) <= 1
            && Math.abs(topIndRect.width - topActiveRect.width) <= 1
            && Math.abs(topIndRect.height - topActiveRect.height) <= 1,
          topIndDurations,
        }
      })
      expect(
        hashNavMotion.proseEnter === "fade"
        && hashNavMotion.proseAnimationName === "doc-prose-fade"
        && hashNavMotion.proseAnimationDuration === "0.12s"
        && hashNavMotion.proseTransform === "none"
        && docProseFadeIsOpacityOnly
        && hashNavMotion.topIndDurations.every(v => v === "0.26s")
        && hashNavMotion.topIndAligned,
        `Cross-page #hash navigation must skip 6px vertical shift on doc prose and slide top-nav indicator 0.26s; got ${JSON.stringify({ docProseFadeKeyframes, hashNavMotion })}`,
      )

      // Same-path #hash change must NOT replay doc prose entrance animation
      const samePathHashResult = await page.evaluate(() => {
        const prose = document.querySelector("article.doc-prose")
        window.__samePathHashState = { prose, starts: 0 }
        window.__samePathHashListener = (event) => {
          if (event.target === prose)
            window.__samePathHashState.starts += 1
        }
        document.addEventListener("animationstart", window.__samePathHashListener, true)
        return Boolean(document.querySelector('h2#status-roles a'))
      })
      expect(samePathHashResult, "Expected #status-roles heading anchor on /guide/getting-started")
      await page.locator('h2#status-roles a').click()
      await page.waitForFunction(() => window.location.hash === "#status-roles")
      await page.waitForTimeout(50)
      const samePathHashAfter = await page.evaluate(() => {
        document.removeEventListener("animationstart", window.__samePathHashListener, true)
        const sameNode = document.querySelector("article.doc-prose") === window.__samePathHashState.prose
        const starts = window.__samePathHashState.starts
        delete window.__samePathHashListener
        delete window.__samePathHashState
        return { sameNode, starts }
      })
      expect(
        samePathHashAfter.sameNode && samePathHashAfter.starts === 0,
        `Same-path #hash change must not remount or replay doc prose entrance animation; got ${JSON.stringify(samePathHashAfter)}`,
      )

      // Browser Back (popstate) to a hash-free route must skip 6px vertical shift on doc prose
      await page.locator('.docs-sidebar a[href="/tokens/semantic"]').click()
      await page.waitForFunction(() =>
        window.location.pathname === "/tokens/semantic"
        && window.location.hash === ""
        && Boolean(document.querySelector('.docs-sidebar a[href="/tokens/semantic"][data-active="true"]'))
        && document.querySelector("article.doc-prose h1")?.textContent?.trim() === "Semantic tokens"
        && document.querySelector("article.doc-prose")?.getAttribute("data-enter") === "slide",
      )
      await page.evaluate(async () => {
        const prose = document.querySelector("article.doc-prose")
        await Promise.all(prose.getAnimations().map(a => a.finished.catch(() => {})))
      })
      await page.locator('.docs-sidebar a[href="/tokens/typography"]').click()
      await page.waitForFunction(() =>
        window.location.pathname === "/tokens/typography"
        && Boolean(document.querySelector('.docs-sidebar a[href="/tokens/typography"][data-active="true"]'))
        && document.querySelector("article.doc-prose h1")?.textContent?.trim() === "Typography"
        && document.querySelector("article.doc-prose")?.getAttribute("data-enter") === "slide",
      )
      await page.evaluate(async () => {
        const prose = document.querySelector("article.doc-prose")
        await Promise.all(prose.getAnimations().map(a => a.finished.catch(() => {})))
      })
      await page.goBack()
      await page.waitForFunction(() =>
        window.location.pathname === "/tokens/semantic"
        && Boolean(document.querySelector('.docs-sidebar a[href="/tokens/semantic"][data-active="true"]'))
        && document.querySelector("article.doc-prose h1")?.textContent?.trim() === "Semantic tokens",
      )
      const popStateMotion = await page.evaluate(async () => {
        const prose = document.querySelector("article.doc-prose")
        const style = getComputedStyle(prose)
        const anims = prose.getAnimations()
        await Promise.all(anims.map(a => a.finished.catch(() => {})))
        return {
          animationDuration: style.animationDuration,
          animationName: style.animationName,
          enter: prose.getAttribute("data-enter"),
          hash: window.location.hash,
          transform: style.transform,
        }
      })
      expect(
        popStateMotion.hash === ""
        && popStateMotion.enter === "fade"
        && popStateMotion.animationName === "doc-prose-fade"
        && popStateMotion.animationDuration === "0.12s"
        && popStateMotion.transform === "none"
        && docProseFadeIsOpacityOnly,
        `Browser Back (popstate) to a hash-free route must skip 6px vertical shift and use 0.12s opacity fade; got ${JSON.stringify({ docProseFadeKeyframes, popStateMotion })}`,
      )

      // Cross-section switch (Docs -> Recipes):
      // top-nav indicator slides 0.26s to Recipes, sidebar group container plays 0.26s 6px entrance,
      // sidebar pill snaps without long-distance slide, and subsequent same-section Recipes nav slides to /recipes/selection without replaying section entrance.
      await page.locator('.top-nav a[href="/recipes"]').click()
      await page.waitForFunction(() =>
        window.location.pathname === "/recipes"
        && Boolean(document.querySelector('.top-nav a[href="/recipes"][data-active="true"]'))
        && Boolean(document.querySelector('.docs-sidebar a[href="/recipes"][data-active="true"]'))
        && document.querySelector(".docs-sidebar__content")?.getAttribute("data-section-enter") === "true",
      )
      const crossSectionMotion = await page.evaluate(async () => {
        const topInd = document.querySelector(".top-nav__indicator")
        const sideContent = document.querySelector(".docs-sidebar__content")
        const sideInd = document.querySelector(".docs-sidebar__indicator")
        const sideContentStyle = getComputedStyle(sideContent)
        const sideContentAnims = sideContent.getAnimations()
        const sideIndRunningTransformAnims = sideInd.getAnimations().filter(a => a.transitionProperty === "transform").length
        const topIndDurations = getComputedStyle(topInd).transitionDuration.split(", ").map(v => v.trim())

        await Promise.all([
          ...topInd.getAnimations().map(a => a.finished.catch(() => {})),
          ...sideContentAnims.map(a => a.finished.catch(() => {})),
        ])

        const topIndRect = topInd.getBoundingClientRect()
        const topActiveRect = document.querySelector('.top-nav a[data-active="true"]').getBoundingClientRect()
        const sideIndRect = sideInd.getBoundingClientRect()
        const sideActive = document.querySelector('.docs-sidebar .nav-link[data-active="true"]')
        const sideActiveRect = sideActive.getBoundingClientRect()
        return {
          sideActiveBg: getComputedStyle(sideActive).backgroundColor,
          sideContentDuration: sideContentStyle.animationDuration,
          sideContentEnter: sideContent.getAttribute("data-section-enter"),
          sideContentName: sideContentStyle.animationName,
          sideIndAligned:
            Math.abs(sideIndRect.left - sideActiveRect.left) <= 1
            && Math.abs(sideIndRect.top - sideActiveRect.top) <= 1
            && Math.abs(sideIndRect.width - sideActiveRect.width) <= 1
            && Math.abs(sideIndRect.height - sideActiveRect.height) <= 1,
          sideIndRunningTransformAnims,
          sideIndTop: sideIndRect.top,
          topIndAligned:
            Math.abs(topIndRect.left - topActiveRect.left) <= 1
            && Math.abs(topIndRect.top - topActiveRect.top) <= 1
            && Math.abs(topIndRect.width - topActiveRect.width) <= 1
            && Math.abs(topIndRect.height - topActiveRect.height) <= 1,
          topIndDurations,
        }
      })
      expect(
        crossSectionMotion.topIndDurations.every(v => v === "0.26s")
        && crossSectionMotion.topIndAligned
        && crossSectionMotion.sideContentEnter === "true"
        && crossSectionMotion.sideContentName === "sidebar-section-in"
        && crossSectionMotion.sideContentDuration === "0.26s"
        && sidebarSectionInHas6px
        && crossSectionMotion.sideIndRunningTransformAnims === 0
        && crossSectionMotion.sideIndAligned
        && crossSectionMotion.sideActiveBg === "rgba(0, 0, 0, 0)",
        `Docs -> Recipes switch must slide top-nav indicator 0.26s, animate sidebar section 0.26s with 6px translateY, and snap sidebar pill; got ${JSON.stringify({ crossSectionMotion, sidebarSectionInKeyframes })}`,
      )

      await page.waitForFunction(() => document.querySelector(".docs-sidebar__indicator")?.getAttribute("data-motion") === "slide")
      await page.locator('.docs-sidebar a[href="/recipes/selection"]').click()
      await page.waitForFunction(() => {
        const active = document.querySelector('.docs-sidebar a[href="/recipes/selection"][data-active="true"]')
        const content = document.querySelector(".docs-sidebar__content")
        const sideInd = document.querySelector(".docs-sidebar__indicator")
        if (!active || !content || !sideInd || window.location.pathname !== "/recipes/selection")
          return false
        if (document.querySelector("article.doc-prose h1")?.textContent?.trim() !== "Checkbox, radio & switch")
          return false
        const targetY = active.getBoundingClientRect().top - content.getBoundingClientRect().top
        const inlineY = new DOMMatrix(sideInd.style.transform).m42
        return Math.abs(inlineY - targetY) <= 1
      })
      const recipesSameSection = await page.evaluate(async () => {
        const sideInd = document.querySelector(".docs-sidebar__indicator")
        const sideContent = document.querySelector(".docs-sidebar__content")
        await Promise.all(sideInd.getAnimations().map(a => a.finished.catch(() => {})))
        const sideIndRect = sideInd.getBoundingClientRect()
        const sideActive = document.querySelector('.docs-sidebar .nav-link[data-active="true"]')
        const sideActiveRect = sideActive.getBoundingClientRect()
        const sideIndMatrix = new DOMMatrix(getComputedStyle(sideInd).transform)
        return {
          activeHref: sideActive.getAttribute("href"),
          sideActiveHeight: sideActiveRect.height,
          sideContentAnimName: getComputedStyle(sideContent).animationName,
          sideContentEnter: sideContent.getAttribute("data-section-enter"),
          sideIndAligned:
            Math.abs(sideIndRect.left - sideActiveRect.left) <= 1
            && Math.abs(sideIndRect.top - sideActiveRect.top) <= 1
            && Math.abs(sideIndRect.width - sideActiveRect.width) <= 1
            && Math.abs(sideIndRect.height - sideActiveRect.height) <= 1,
          sideIndScaleY: sideIndMatrix.m22,
          sideIndStyleHeight: Number.parseFloat(sideInd.style.height),
          sideIndTop: sideIndRect.top,
        }
      })
      expect(
        recipesSameSection.activeHref === "/recipes/selection"
        && recipesSameSection.sideContentEnter === null
        && recipesSameSection.sideContentAnimName === "none"
        && recipesSameSection.sideIndAligned
        && recipesSameSection.sideIndTop > crossSectionMotion.sideIndTop + 100
        && Math.abs(recipesSameSection.sideIndStyleHeight - recipesSameSection.sideActiveHeight) <= 1
        && recipesSameSection.sideIndScaleY === 1,
        `Same-section Recipes nav must activate /recipes/selection, slide pill to target with exact height and no scaleY distortion, and skip section entrance replay; got ${JSON.stringify({ overviewTop: crossSectionMotion.sideIndTop, recipesSameSection })}`,
      )

      // Navigate to Homepage `/` (no active top-nav item) -> indicator fades out to opacity 0;
      // then re-enter `/tokens/semantic` -> indicator fades in directly at Tokens without sliding from x=0 or Recipes.
      await page.locator(".site-header .brand-mark").click()
      await page.waitForFunction(() =>
        window.location.pathname === "/"
        && Boolean(document.querySelector(".home-page"))
        && document.querySelector(".top-nav__indicator")?.getAttribute("data-visible") === "false",
      )
      const homeHiddenIndicator = await page.evaluate(async () => {
        const ind = document.querySelector(".top-nav__indicator")
        await Promise.all(ind.getAnimations().map(a => a.finished.catch(() => {})))
        return {
          opacity: getComputedStyle(ind).opacity,
          visible: ind.getAttribute("data-visible"),
        }
      })
      expect(
        homeHiddenIndicator.visible === "false" && homeHiddenIndicator.opacity === "0",
        `Top-nav indicator must hide (opacity: 0) on homepage "/"; got ${JSON.stringify(homeHiddenIndicator)}`,
      )

      await page.locator('.top-nav a[href="/tokens/semantic"]').click()
      await page.waitForFunction(() =>
        window.location.pathname === "/tokens/semantic"
        && Boolean(document.querySelector(".docs-sidebar"))
        && Boolean(document.querySelector('.top-nav a[href="/tokens/semantic"][data-active="true"]'))
        && document.querySelector(".top-nav__indicator")?.getAttribute("data-visible") === "true",
      )
      const reenterFromHome = await page.evaluate(async () => {
        const ind = document.querySelector(".top-nav__indicator")
        const style = getComputedStyle(ind)
        const motion = ind.getAttribute("data-motion")
        const runningTransformAnims = ind.getAnimations().filter(a => a.transitionProperty === "transform").length
        const transitionProps = style.transitionProperty.split(", ").map(v => v.trim())
        const indRectImmediate = ind.getBoundingClientRect()
        const activeRect = document.querySelector('.top-nav a[data-active="true"]').getBoundingClientRect()
        await Promise.all(ind.getAnimations().map(a => a.finished.catch(() => {})))
        return {
          alignedImmediately:
            Math.abs(indRectImmediate.left - activeRect.left) <= 1
            && Math.abs(indRectImmediate.top - activeRect.top) <= 1
            && Math.abs(indRectImmediate.width - activeRect.width) <= 1
            && Math.abs(indRectImmediate.height - activeRect.height) <= 1,
          motion,
          opacitySettled: getComputedStyle(ind).opacity,
          runningTransformAnims,
          transitionProps,
        }
      })
      expect(
        reenterFromHome.motion === "fade"
        && reenterFromHome.transitionProps.length === 1
        && reenterFromHome.transitionProps[0] === "opacity"
        && reenterFromHome.runningTransformAnims === 0
        && reenterFromHome.alignedImmediately
        && reenterFromHome.opacitySettled === "1",
        `Re-entering active route from "/" must fade in directly at target position without transform slide; got ${JSON.stringify(reenterFromHome)}`,
      )

      // Doc page -> 404 route -> click error.vue link back to the same doc page must trigger 260ms + 6px doc-prose slide entrance
      await page.evaluate(async () => {
        const prose = document.querySelector("article.doc-prose")
        if (prose)
          await Promise.all(prose.getAnimations().map(a => a.finished.catch(() => {})))
        const router = document.querySelector("#__nuxt")?.__vue_app__?.config?.globalProperties?.$router
        if (!router)
          throw new Error("Nuxt router instance unavailable on #__nuxt")
        await router.push("/does-not-exist")
      })
      await page.waitForFunction(() =>
        window.location.pathname === "/does-not-exist"
        && Boolean(document.querySelector(".error-page"))
        && Boolean(document.querySelector('.error-actions a[href="/tokens/semantic"]')),
      )
      await page.locator('.error-actions a[href="/tokens/semantic"]').click()
      await page.waitForFunction(() =>
        window.location.pathname === "/tokens/semantic"
        && document.querySelector("article.doc-prose h1")?.textContent?.trim() === "Semantic tokens"
        && document.querySelector("article.doc-prose")?.getAttribute("data-enter") === "slide",
      )
      const returnFrom404Motion = await page.evaluate(async () => {
        const prose = document.querySelector("article.doc-prose")
        const style = getComputedStyle(prose)
        await Promise.all(prose.getAnimations().map(a => a.finished.catch(() => {})))
        return {
          animationDuration: style.animationDuration,
          animationName: style.animationName,
          enter: prose.getAttribute("data-enter"),
        }
      })
      expect(
        returnFrom404Motion.enter === "slide"
        && returnFrom404Motion.animationName === "doc-prose-in"
        && returnFrom404Motion.animationDuration === "0.26s"
        && docProseInHas6px,
        `Returning to the same doc page from 404 error.vue must trigger 0.26s 6px doc-prose-in slide entrance; got ${JSON.stringify(returnFrom404Motion)}`,
      )

      // prefers-reduced-motion: reduce -> indicators 0s, sidebar section & doc prose degrade to 0.12s opacity-only fade
      await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })
      await page.locator('.top-nav a[href="/recipes"]').click()
      await page.waitForFunction(() =>
        window.location.pathname === "/recipes"
        && Boolean(document.querySelector('.docs-sidebar a[href="/recipes"][data-active="true"]'))
        && document.querySelector(".docs-sidebar__content")?.getAttribute("data-section-enter") === "true"
        && document.querySelector("article.doc-prose")?.getAttribute("data-enter") === "slide",
      )
      const reducedNavMotion = await page.evaluate(async () => {
        const topInd = document.querySelector(".top-nav__indicator")
        const sideInd = document.querySelector(".docs-sidebar__indicator")
        const sideContent = document.querySelector(".docs-sidebar__content")
        const prose = document.querySelector("article.doc-prose")
        const sideContentStyle = getComputedStyle(sideContent)
        const proseStyle = getComputedStyle(prose)
        const sideContentAnims = sideContent.getAnimations()
        const proseAnims = prose.getAnimations()
        const snapshot = {
          proseDuration: proseStyle.animationDuration,
          proseName: proseStyle.animationName,
          proseTransform: proseStyle.transform,
          sideContentDuration: sideContentStyle.animationDuration,
          sideContentName: sideContentStyle.animationName,
          sideContentTransform: sideContentStyle.transform,
          sideIndDurations: getComputedStyle(sideInd).transitionDuration.split(", ").map(v => v.trim()),
          topIndDurations: getComputedStyle(topInd).transitionDuration.split(", ").map(v => v.trim()),
        }
        await Promise.all([
          ...sideContentAnims.map(a => a.finished.catch(() => {})),
          ...proseAnims.map(a => a.finished.catch(() => {})),
        ])
        return snapshot
      })
      expect(
        reducedNavMotion.topIndDurations.every(v => v === "0s")
        && reducedNavMotion.sideIndDurations.every(v => v === "0s")
        && reducedNavMotion.sideContentName === "sidebar-section-fade"
        && reducedNavMotion.sideContentDuration === "0.12s"
        && reducedNavMotion.sideContentTransform === "none"
        && reducedNavMotion.proseName === "doc-prose-fade"
        && reducedNavMotion.proseDuration === "0.12s"
        && reducedNavMotion.proseTransform === "none",
        `prefers-reduced-motion: reduce must zero indicator transitions and degrade section/prose animations to 0.12s opacity fade; got ${JSON.stringify(reducedNavMotion)}`,
      )

      // forced-colors: active -> hide decorative indicators, preserve top-nav underline and sidebar Highlight outlines
      await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "active", reducedMotion: "no-preference" })
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement)
          document.activeElement.blur()
      })
      const forcedNavIndicators = await page.evaluate(() => {
        const probe = document.createElement("button")
        probe.style.cssText = "outline: 2px solid Highlight"
        document.body.append(probe)
        const highlightColor = getComputedStyle(probe).outlineColor
        probe.remove()

        const topInd = getComputedStyle(document.querySelector(".top-nav__indicator"))
        const topActive = getComputedStyle(document.querySelector('.top-nav a[data-active="true"]'))
        const sideInd = getComputedStyle(document.querySelector(".docs-sidebar__indicator"))
        const sideActiveEl = document.querySelector('.docs-sidebar .nav-link[data-active="true"]')
        const sideActive = getComputedStyle(sideActiveEl)
        return {
          highlightColor,
          sideActiveBg: sideActive.backgroundColor,
          sideActiveFocused: sideActiveEl.matches(":focus-visible"),
          sideActiveOutlineColor: sideActive.outlineColor,
          sideActiveOutlineOffset: sideActive.outlineOffset,
          sideActiveOutlineStyle: sideActive.outlineStyle,
          sideActiveOutlineWidth: sideActive.outlineWidth,
          sideIndDisplay: sideInd.display,
          topActiveDecorationLine: topActive.textDecorationLine,
          topIndDisplay: topInd.display,
        }
      })
      expect(
        forcedNavIndicators.topIndDisplay === "none"
        && forcedNavIndicators.topActiveDecorationLine.includes("underline")
        && forcedNavIndicators.sideIndDisplay === "none"
        && forcedNavIndicators.sideActiveBg !== "rgba(0, 0, 0, 0)"
        && !forcedNavIndicators.sideActiveFocused
        && forcedNavIndicators.sideActiveOutlineStyle === "solid"
        && forcedNavIndicators.sideActiveOutlineWidth === "1px"
        && forcedNavIndicators.sideActiveOutlineOffset === "-1px"
        && forcedNavIndicators.sideActiveOutlineColor === forcedNavIndicators.highlightColor,
        `forced-colors: active must hide decorative indicators and preserve top-nav underline + 1px Highlight sidebar outline; got ${JSON.stringify(forcedNavIndicators)}`,
      )
    }
    finally {
      await page.setViewportSize({ height: 844, width: 1280 })
      await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })
    }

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
      "/recipes/select",
      "/recipes/dialog",
      "/recipes/drawer",
      "/recipes/popover",
      "/recipes/menu",
      "/recipes/toast",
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
      "/recipes/select",
      "/recipes/dialog",
      "/recipes/drawer",
      "/recipes/popover",
      "/recipes/menu",
      "/recipes/toast",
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
    await page.locator("[data-mobile-drawer]").waitFor({ state: "hidden" })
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

    // 2b. Paper <-> Ink circular View Transition, live probe snapshot sync, rapid clicks, and reduced-motion / fallback
    await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "no-preference" })
    try {
      const paperBaseline = await page.evaluate(() => {
        const origStartVT = document.startViewTransition
        const origStartVTDesc = Object.getOwnPropertyDescriptor(document, "startViewTransition")
        const origAnimate = document.documentElement.animate
        const origAnimateDesc = Object.getOwnPropertyDescriptor(document.documentElement, "animate")
        const spy = {
          animations: [],
          lastFinished: Promise.resolve(),
          probeAtCallbackDone: [],
          pseudoStyles: [],
          startCalls: 0,
          unhandledRejections: [],
          restore() {
            window.removeEventListener("unhandledrejection", onUnhandled)
            if (origAnimateDesc)
              Object.defineProperty(document.documentElement, "animate", origAnimateDesc)
            else
              delete document.documentElement.animate
            if (origStartVTDesc)
              Object.defineProperty(document, "startViewTransition", origStartVTDesc)
            else
              delete document.startViewTransition
          },
        }
        const onUnhandled = (event) => {
          spy.unhandledRejections.push(String(event.reason))
        }
        window.addEventListener("unhandledrejection", onUnhandled)

        document.startViewTransition = function (...args) {
          spy.startCalls += 1
          const vt = origStartVT.apply(this, args)
          spy.lastFinished = vt.finished.catch(() => {})
          vt.updateCallbackDone.then(() => {
            const val = document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.textContent?.trim() ?? null
            spy.probeAtCallbackDone.push({
              attrActive: document.documentElement.getAttribute("data-theme-transition") === "true",
              bodyTransition: getComputedStyle(document.body).transitionDuration,
              htmlTransition: getComputedStyle(document.documentElement).transitionDuration,
              isDark: document.documentElement.classList.contains("dark"),
              surfaceCanvas: val,
            })
          }).catch(() => {})
          return vt
        }

        document.documentElement.animate = function (keyframes, options) {
          if (options && typeof options === "object" && options.pseudoElement === "::view-transition-new(root)") {
            const oldPseudo = getComputedStyle(document.documentElement, "::view-transition-old(root)")
            const newPseudo = getComputedStyle(document.documentElement, "::view-transition-new(root)")
            spy.pseudoStyles.push({
              attrActive: document.documentElement.getAttribute("data-theme-transition") === "true",
              newAnimationName: newPseudo.animationName,
              newMixBlendMode: newPseudo.mixBlendMode,
              newZIndex: Number(newPseudo.zIndex),
              oldAnimationName: oldPseudo.animationName,
              oldMixBlendMode: oldPseudo.mixBlendMode,
              oldZIndex: Number(oldPseudo.zIndex),
            })
            spy.animations.push({
              clipPath: Array.isArray(keyframes?.clipPath) ? [...keyframes.clipPath] : null,
              duration: options.duration,
              easing: options.easing,
              pseudoElement: options.pseudoElement,
            })
          }
          return origAnimate.call(this, keyframes, options)
        }

        window.__themeVtSpy = spy
        const btnRect = document.querySelector("[data-appearance-toggle]").getBoundingClientRect()
        return {
          btnRect: { height: btnRect.height, left: btnRect.left, top: btnRect.top, width: btnRect.width },
          easeEmphasized: getComputedStyle(document.documentElement).getPropertyValue("--ease-emphasized").trim(),
          innerHeight: window.innerHeight,
          innerWidth: window.innerWidth,
          surfaceCanvas: document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.textContent?.trim() ?? null,
        }
      })

      const parseCircle = (value) => {
        const match = typeof value === "string"
          ? value.match(/^circle\(\s*([\d.]+)px\s+at\s+([\d.]+)px\s+([\d.]+)px\s*\)$/)
          : null
        return match
          ? { r: Number(match[1]), x: Number(match[2]), y: Number(match[3]) }
          : null
      }

      const parseBezier = (value) => {
        const match = typeof value === "string"
          ? value.match(/^cubic-bezier\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/)
          : null
        return match ? match.slice(1).map(Number) : null
      }

      // Pointer click: triggers View Transition from click coordinates inside button + live probe updated before snapshot
      await page.locator("[data-appearance-toggle]").click()
      const pointerResult = await page.evaluate(async () => {
        await window.__themeVtSpy.lastFinished
        await new Promise(resolve => setTimeout(resolve, 0))
        return {
          animation: window.__themeVtSpy.animations.at(-1) ?? null,
          attrAfter: document.documentElement.hasAttribute("data-theme-transition"),
          isDark: document.documentElement.classList.contains("dark"),
          probeAtCallbackDone: window.__themeVtSpy.probeAtCallbackDone.at(-1) ?? null,
          probeAfter: document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.textContent?.trim() ?? null,
          pseudoStyle: window.__themeVtSpy.pseudoStyles.at(-1) ?? null,
          startCalls: window.__themeVtSpy.startCalls,
        }
      })
      const ptrStart = parseCircle(pointerResult.animation?.clipPath?.[0])
      const ptrEnd = parseCircle(pointerResult.animation?.clipPath?.[1])
      const ptrBezier = parseBezier(pointerResult.animation?.easing)
      const ptrExpectedRadius = ptrStart
        ? Math.hypot(
            Math.max(ptrStart.x, paperBaseline.innerWidth - ptrStart.x),
            Math.max(ptrStart.y, paperBaseline.innerHeight - ptrStart.y),
          )
        : Number.NaN
      expect(
        pointerResult.startCalls === 1
        && pointerResult.isDark
        && !pointerResult.attrAfter
        && pointerResult.animation?.pseudoElement === "::view-transition-new(root)"
        && pointerResult.animation?.duration >= 340
        && pointerResult.animation?.duration <= 520
        && pointerResult.animation?.easing === paperBaseline.easeEmphasized
        && JSON.stringify(ptrBezier) === JSON.stringify([0.05, 0.7, 0.1, 1])
        && ptrStart !== null && ptrEnd !== null
        && ptrStart.r === 0
        && ptrStart.x === ptrEnd.x && ptrStart.y === ptrEnd.y
        && ptrStart.x >= paperBaseline.btnRect.left - 1 && ptrStart.x <= paperBaseline.btnRect.left + paperBaseline.btnRect.width + 1
        && ptrStart.y >= paperBaseline.btnRect.top - 1 && ptrStart.y <= paperBaseline.btnRect.top + paperBaseline.btnRect.height + 1
        && (ptrStart.x > 10 || ptrStart.y > 10)
        && Math.abs(ptrEnd.r - ptrExpectedRadius) <= 1,
        `Pointer theme toggle must run circular ::view-transition-new(root) reveal from toggle button; got ${JSON.stringify({ paperBaseline, pointerResult })}`,
      )
      expect(
        pointerResult.pseudoStyle?.attrActive === true
        && pointerResult.pseudoStyle?.oldAnimationName === "none"
        && pointerResult.pseudoStyle?.newAnimationName === "none"
        && pointerResult.pseudoStyle?.oldMixBlendMode === "normal"
        && pointerResult.pseudoStyle?.newMixBlendMode === "normal"
        && pointerResult.pseudoStyle?.newZIndex > pointerResult.pseudoStyle?.oldZIndex,
        `Theme View Transition CSS must disable default cross-fade and stack new(root) above old(root); got ${JSON.stringify(pointerResult.pseudoStyle)}`,
      )
      expect(
        pointerResult.probeAtCallbackDone?.isDark === true
        && pointerResult.probeAtCallbackDone?.htmlTransition === "0s"
        && pointerResult.probeAtCallbackDone?.bodyTransition === "0s"
        && pointerResult.probeAtCallbackDone?.surfaceCanvas !== paperBaseline.surfaceCanvas
        && pointerResult.probeAtCallbackDone?.surfaceCanvas === pointerResult.probeAfter,
        `Semantic live probe must reflect Ink color before View Transition snapshot without page-wide color transition; got ${JSON.stringify({ paperBaseline, pointerResult })}`,
      )

      // Keyboard Enter and Space: must resolve button geometric center, never (0, 0)
      const btnCenterX = paperBaseline.btnRect.left + paperBaseline.btnRect.width / 2
      const btnCenterY = paperBaseline.btnRect.top + paperBaseline.btnRect.height / 2
      await page.locator("[data-appearance-toggle]").focus()
      for (const key of ["Enter", "Space"]) {
        const callsBefore = await page.evaluate(() => window.__themeVtSpy.startCalls)
        await page.keyboard.press(key)
        const keyResult = await page.evaluate(async () => {
          await window.__themeVtSpy.lastFinished
          await new Promise(resolve => setTimeout(resolve, 0))
          return {
            animation: window.__themeVtSpy.animations.at(-1) ?? null,
            attrAfter: document.documentElement.hasAttribute("data-theme-transition"),
            probeAtCallbackDone: window.__themeVtSpy.probeAtCallbackDone.at(-1) ?? null,
            startCalls: window.__themeVtSpy.startCalls,
          }
        })
        const keyStart = parseCircle(keyResult.animation?.clipPath?.[0])
        const keyEnd = parseCircle(keyResult.animation?.clipPath?.[1])
        expect(
          keyResult.startCalls === callsBefore + 1
          && !keyResult.attrAfter
          && keyStart !== null && keyEnd !== null
          && Math.abs(keyStart.x - btnCenterX) <= 1
          && Math.abs(keyStart.y - btnCenterY) <= 1
          && keyStart.x === keyEnd.x && keyStart.y === keyEnd.y
          && (keyStart.x > 10 || keyStart.y > 10),
          `Keyboard ${key} theme toggle must originate from button center (${btnCenterX}, ${btnCenterY}), not (0, 0); got ${JSON.stringify(keyResult)}`,
        )
      }

      // Rapid consecutive toggles: no unhandled rejections and consistent final state (currently Ink -> 3 rapid clicks -> Paper)
      await page.evaluate(() => {
        const btn = document.querySelector("[data-appearance-toggle]")
        btn.click()
        btn.click()
        btn.click()
      })
      await page.waitForFunction(() => !document.documentElement.hasAttribute("data-theme-transition"))
      const rapidResult = await page.evaluate(async () => {
        await window.__themeVtSpy.lastFinished
        return {
          ariaPressed: document.querySelector("[data-appearance-toggle]")?.getAttribute("aria-pressed"),
          attrAfter: document.documentElement.hasAttribute("data-theme-transition"),
          isDark: document.documentElement.classList.contains("dark"),
          probeAfter: document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.textContent?.trim() ?? null,
          storage: localStorage.getItem("ayingott-appearance"),
          unhandledRejections: [...window.__themeVtSpy.unhandledRejections],
        }
      })
      expect(
        rapidResult.unhandledRejections.length === 0
        && !rapidResult.attrAfter
        && !rapidResult.isDark
        && rapidResult.storage === "light"
        && rapidResult.ariaPressed === "false"
        && rapidResult.probeAfter === paperBaseline.surfaceCanvas,
        `Rapid consecutive theme toggles must not produce unhandled rejections or state drift; got ${JSON.stringify(rapidResult)}`,
      )

      // Mid-flight interruption (~120ms into 420ms View Transition): zero unhandled rejections and consistent final state
      const midInterruptBefore = await page.evaluate(() => ({
        calls: window.__themeVtSpy.startCalls,
        isDark: document.documentElement.classList.contains("dark"),
      }))
      await page.locator("[data-appearance-toggle]").click()
      await page.waitForFunction(() => document.documentElement.getAttribute("data-theme-transition") === "true")
      await page.waitForTimeout(120)
      const midFlightActive = await page.evaluate(() => document.documentElement.getAttribute("data-theme-transition") === "true")
      await page.locator("[data-appearance-toggle]").click()
      await page.waitForFunction(() => !document.documentElement.hasAttribute("data-theme-transition"))
      const midInterruptResult = await page.evaluate(async () => {
        await window.__themeVtSpy.lastFinished
        await new Promise(resolve => setTimeout(resolve, 0))
        return {
          ariaPressed: document.querySelector("[data-appearance-toggle]")?.getAttribute("aria-pressed"),
          attrAfter: document.documentElement.hasAttribute("data-theme-transition"),
          isDark: document.documentElement.classList.contains("dark"),
          probeAfter: document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.textContent?.trim() ?? null,
          startCalls: window.__themeVtSpy.startCalls,
          storage: localStorage.getItem("ayingott-appearance"),
          unhandledRejections: [...window.__themeVtSpy.unhandledRejections],
        }
      })
      expect(
        midFlightActive
        && midInterruptResult.startCalls === midInterruptBefore.calls + 2
        && midInterruptResult.unhandledRejections.length === 0
        && !midInterruptResult.attrAfter
        && midInterruptResult.isDark === midInterruptBefore.isDark
        && midInterruptResult.storage === (midInterruptResult.isDark ? "dark" : "light")
        && midInterruptResult.ariaPressed === String(midInterruptResult.isDark)
        && midInterruptResult.probeAfter === paperBaseline.surfaceCanvas,
        `Mid-flight (~120ms) interruption of 420ms theme View Transition must not produce unhandled rejections or state drift; got ${JSON.stringify({ midFlightActive, midInterruptBefore, midInterruptResult })}`,
      )

      // 375px MobileDrawer keyboard toggle: circular reveal must originate from .drawer-mode-btn center, not (0, 0)
      await page.setViewportSize({ height: 844, width: 375 })
      await page.locator("[data-drawer-trigger]").click()
      await page.waitForFunction(() => document.querySelector("[data-mobile-drawer]")?.getAttribute("data-state") === "open")
      const drawerModeInfo = await page.evaluate(async () => {
        const drawer = document.querySelector("[data-mobile-drawer]")
        await Promise.all(drawer.getAnimations({ subtree: true }).map(anim => anim.finished.catch(() => {})))
        const btn = drawer.querySelector(".drawer-mode-btn")
        const rect = btn.getBoundingClientRect()
        return {
          callsBefore: window.__themeVtSpy.startCalls,
          centerX: rect.left + rect.width / 2,
          centerY: rect.top + rect.height / 2,
        }
      })
      await page.locator(".drawer-mode-btn").focus()
      await page.keyboard.press("Enter")
      const drawerKeyResult = await page.evaluate(async () => {
        await window.__themeVtSpy.lastFinished
        await new Promise(resolve => setTimeout(resolve, 0))
        return {
          animation: window.__themeVtSpy.animations.at(-1) ?? null,
          ariaPressed: document.querySelector(".drawer-mode-btn")?.getAttribute("aria-pressed"),
          attrAfter: document.documentElement.hasAttribute("data-theme-transition"),
          isDark: document.documentElement.classList.contains("dark"),
          startCalls: window.__themeVtSpy.startCalls,
        }
      })
      const drawerStart = parseCircle(drawerKeyResult.animation?.clipPath?.[0])
      const drawerEnd = parseCircle(drawerKeyResult.animation?.clipPath?.[1])
      expect(
        drawerKeyResult.startCalls === drawerModeInfo.callsBefore + 1
        && drawerKeyResult.isDark
        && drawerKeyResult.ariaPressed === "true"
        && !drawerKeyResult.attrAfter
        && drawerStart !== null && drawerEnd !== null
        && Math.abs(drawerStart.x - drawerModeInfo.centerX) <= 1
        && Math.abs(drawerStart.y - drawerModeInfo.centerY) <= 1
        && drawerStart.x === drawerEnd.x && drawerStart.y === drawerEnd.y
        && (drawerStart.x > 10 || drawerStart.y > 10),
        `375px MobileDrawer keyboard .drawer-mode-btn toggle must originate from button center (${drawerModeInfo.centerX}, ${drawerModeInfo.centerY}), not (0, 0); got ${JSON.stringify({ drawerModeInfo, drawerKeyResult })}`,
      )
      await page.keyboard.press("Enter")
      await page.evaluate(async () => {
        await window.__themeVtSpy.lastFinished
        await new Promise(resolve => setTimeout(resolve, 0))
      })
      await page.keyboard.press("Escape")
      await page.locator("[data-mobile-drawer]").waitFor({ state: "hidden" })
      await page.setViewportSize({ height: 844, width: 1280 })

      // CSS duration token parsing: leading-dot minified <time>, 0ms fallback to --motion-duration-enter, and <= 520ms cap
      const durationCases = [
        { expected: 300, label: "leading-dot .3s override", value: ".3s" },
        { expected: 340, label: "0ms fallback to --motion-duration-enter (.34s)", value: "0ms" },
        { expected: 520, label: "900ms clamped to <= 520ms cap", value: "900ms" },
        { expected: 420, label: "restored default --motion-duration-layout (.42s)", value: null },
      ]
      for (const item of durationCases) {
        await page.evaluate((nextVal) => {
          if (nextVal === null)
            document.documentElement.style.removeProperty("--motion-duration-layout")
          else
            document.documentElement.style.setProperty("--motion-duration-layout", nextVal)
        }, item.value)
        await page.locator("[data-appearance-toggle]").click()
        const observedDuration = await page.evaluate(async () => {
          await window.__themeVtSpy.lastFinished
          await new Promise(resolve => setTimeout(resolve, 0))
          return window.__themeVtSpy.animations.at(-1)?.duration ?? null
        })
        expect(
          observedDuration === item.expected,
          `Theme View Transition duration for ${item.label} must equal ${item.expected}ms; got ${observedDuration}`,
        )
      }

      // prefers-reduced-motion: reduce must skip startViewTransition and toggle instantaneously
      await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })
      const reducedCallsBefore = await page.evaluate(() => window.__themeVtSpy.startCalls)
      await page.locator("[data-appearance-toggle]").click()
      const reducedToggle = await page.evaluate(() => ({
        ariaPressed: document.querySelector("[data-appearance-toggle]")?.getAttribute("aria-pressed"),
        attrAfter: document.documentElement.hasAttribute("data-theme-transition"),
        isDark: document.documentElement.classList.contains("dark"),
        startCalls: window.__themeVtSpy.startCalls,
        storage: localStorage.getItem("ayingott-appearance"),
      }))
      expect(
        reducedToggle.startCalls === reducedCallsBefore
        && reducedToggle.isDark
        && reducedToggle.storage === "dark"
        && reducedToggle.ariaPressed === "true"
        && !reducedToggle.attrAfter,
        `prefers-reduced-motion: reduce must bypass startViewTransition and toggle instantaneously; got ${JSON.stringify(reducedToggle)}`,
      )
      await page.locator("[data-appearance-toggle]").click()
      expect(
        await page.evaluate(expectedCalls => !document.documentElement.classList.contains("dark") && window.__themeVtSpy.startCalls === expectedCalls, reducedCallsBefore),
        "Returning to Paper under prefers-reduced-motion: reduce must also bypass startViewTransition",
      )

      // Unsupported browser fallback (missing document.startViewTransition) under no-preference
      await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "no-preference" })
      await page.evaluate(() => {
        Object.defineProperty(document, "startViewTransition", { configurable: true, value: undefined, writable: true })
      })
      await page.locator("[data-appearance-toggle]").click()
      const fallbackToInk = await page.evaluate(() => ({
        ariaPressed: document.querySelector("[data-appearance-toggle]")?.getAttribute("aria-pressed"),
        attrAfter: document.documentElement.hasAttribute("data-theme-transition"),
        isDark: document.documentElement.classList.contains("dark"),
        storage: localStorage.getItem("ayingott-appearance"),
      }))
      expect(
        fallbackToInk.isDark
        && fallbackToInk.storage === "dark"
        && fallbackToInk.ariaPressed === "true"
        && !fallbackToInk.attrAfter,
        `Missing document.startViewTransition must fall back to instant Ink toggle; got ${JSON.stringify(fallbackToInk)}`,
      )
      await page.locator("[data-appearance-toggle]").click()
      const fallbackToPaper = await page.evaluate(() => ({
        ariaPressed: document.querySelector("[data-appearance-toggle]")?.getAttribute("aria-pressed"),
        isDark: document.documentElement.classList.contains("dark"),
        storage: localStorage.getItem("ayingott-appearance"),
      }))
      expect(
        !fallbackToPaper.isDark && fallbackToPaper.storage === "light" && fallbackToPaper.ariaPressed === "false",
        `Missing document.startViewTransition must fall back to instant Paper toggle; got ${JSON.stringify(fallbackToPaper)}`,
      )
    }
    finally {
      await page.evaluate(() => {
        document.documentElement.style.removeProperty("--motion-duration-layout")
        window.__themeVtSpy?.restore()
        delete window.__themeVtSpy
      })
      await page.setViewportSize({ height: 844, width: 1280 })
      await page.emulateMedia({ colorScheme: "light", contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" })
    }
    expect(
      await page.evaluate(() => Object.prototype.hasOwnProperty.call(document.documentElement, "animate") === false),
      "Theme View Transition spy.restore() must remove shadowed own property document.documentElement.animate",
    )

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
    await page.waitForFunction(() => document.querySelector('[data-mode-card="paper"]')?.getAttribute("data-active") === "true")
    await page.locator("[data-appearance-toggle]").click()
    await page.waitForFunction(() => document.querySelector('[data-mode-card="ink"]')?.getAttribute("data-active") === "true")
    await page.locator("[data-appearance-toggle]").click()
    await page.waitForFunction(() => document.querySelector('[data-mode-card="paper"]')?.getAttribute("data-active") === "true")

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

    await page.goto(`${origin}/recipes/select`)
    await page.locator("[data-recipe-boundary]").waitFor({ state: "visible" })
    await page.locator(".pi-select-trigger").click()
    await page.locator('[data-slot="select-content"]').waitFor({ state: "visible" })
    await page.getByRole("option", { name: /Canvas - Page backdrop/i }).click()
    await page.locator('[data-slot="select-content"]').waitFor({ state: "hidden" })
    const selectNote = await page.locator(".pi-select-note").innerText()
    expect(selectNote.includes("Selected value: canvas"), `Select recipe must update selected value; got ${selectNote}`)

    await page.goto(`${origin}/recipes/menu`)
    await page.locator("[data-recipe-boundary]").waitFor({ state: "visible" })
    await page.getByRole("button", { name: /Token actions/i }).click()
    await page.locator('[data-slot="menu-content"]').waitFor({ state: "visible" })
    await page.getByRole("menuitemcheckbox", { name: /Show WCAG contrast ratios/i }).click()
    expect(await page.locator('[data-slot="menu-content"]').isVisible(), "MenuCheckboxItem with close-on-select=false must keep menu open")
    await page.getByRole("menuitem", { name: /Reset overrides/i }).click()
    await page.locator('[data-slot="menu-content"]').waitFor({ state: "hidden" })
    const menuNote = await page.locator(".pi-menu-note").innerText()
    expect(
      menuNote.includes("Reset local overrides") && menuNote.includes("Contrast ratios: off"),
      `Menu recipe must update action and checkbox state; got ${menuNote}`,
    )

    await page.goto(`${origin}/recipes/toast`)
    await page.locator("[data-recipe-boundary]").waitFor({ state: "visible" })
    await page.getByRole("button", { name: "Success toast" }).click()
    const successToast = page.locator('.pi-toast-item[data-type="success"]').first()
    await successToast.waitFor({ state: "visible" })
    expect((await successToast.innerText()).includes("Theme contract verified"), "Success toast must render expected title")
    await successToast.getByRole("button", { name: "Undo" }).click()
    await successToast.waitFor({ state: "hidden" })
    const toastNoteAfterUndo = await page.locator(".pi-toast-note").innerText()
    expect(toastNoteAfterUndo.includes("Action clicked: Undo"), `Toast Undo action must update status note; got ${toastNoteAfterUndo}`)
    await page.getByRole("button", { name: "Warning toast" }).click()
    const warningToast = page.locator('.pi-toast-item[data-type="warning"]').first()
    await warningToast.waitFor({ state: "visible" })
    await page.keyboard.press("F6")
    await page.keyboard.press("Escape")
    await warningToast.waitFor({ state: "hidden" })
    await page.getByRole("button", { name: "Error toast" }).click()
    const errorToast = page.locator('.pi-toast-item[data-type="error"]').first()
    await errorToast.waitFor({ state: "visible" })
    await page.getByRole("button", { name: "Dismiss all" }).click()
    await errorToast.waitFor({ state: "hidden" })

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

    // 8. Font payload budget (zero paper-mono-extra / latin-ext on standard Latin routes) & cold/warm CLS bounds
    const cleanFontRoutes = [
      "/",
      "/guide/getting-started",
      "/tokens/semantic",
      "/tokens/typography",
      "/utilities/scrollbar",
      "/recipes",
      "/does-not-exist",
    ]
    const cleanFontContext = await browser.newContext({ colorScheme: "light", viewport: { height: 844, width: 1280 } })
    try {
      const cleanPage = await cleanFontContext.newPage()
      cleanPage.setDefaultNavigationTimeout(deadlineMs)
      cleanPage.setDefaultTimeout(deadlineMs)
      const unexpectedFonts = []
      cleanPage.on("response", (res) => {
        const url = res.url()
        if (/(?:paper-mono-extra|source-sans-3-latin-ext|lxgw-wenkai)/.test(url))
          unexpectedFonts.push(url)
      })
      for (const routePath of cleanFontRoutes) {
        await cleanPage.goto(`${origin}${routePath}`)
        await cleanPage.evaluate(() => document.fonts.ready)
      }
      expect(
        unexpectedFonts.length === 0,
        `Standard Latin routes must not fetch paper-mono-extra, latin-ext, or wenkai; got ${unexpectedFonts.join(", ")}`,
      )
    }
    finally {
      await cleanFontContext.close()
    }

    const coldClsRoutes = [
      "/",
      "/tokens/typography",
      "/tokens/motion",
      "/tokens/effects",
      "/utilities/touch-target",
      "/recipes/field",
      "/tokens/semantic",
    ]
    for (const routePath of coldClsRoutes) {
      const clsContext = await browser.newContext({ colorScheme: "light", viewport: { height: 844, width: 1280 } })
      try {
        const clsPage = await clsContext.newPage()
        clsPage.setDefaultNavigationTimeout(deadlineMs)
        clsPage.setDefaultTimeout(deadlineMs)
        // Delay WOFF2 slightly on cold load so fallback metrics paint before swap
        await clsPage.route("**/*.woff2", async (route) => {
          await new Promise(resolve => setTimeout(resolve, 60))
          await route.continue()
        })
        await clsPage.addInitScript(() => {
          window.__clsTotal = 0
          try {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (!entry.hadRecentInput)
                  window.__clsTotal += entry.value
              }
            }).observe({ type: "layout-shift", buffered: true })
          }
          catch {}
        })
        await clsPage.goto(`${origin}${routePath}`, { waitUntil: "networkidle" })
        await clsPage.evaluate(() => document.fonts.ready)
        await clsPage.waitForTimeout(120)
        const clsTotal = await clsPage.evaluate(() => window.__clsTotal)
        expect(
          clsTotal < 0.03,
          `Cold-load CLS on ${routePath} with delayed WOFF2 must stay < 0.03; got ${clsTotal.toFixed(5)}`,
        )
      }
      finally {
        await clsContext.close()
      }
    }

    // Warm /tokens/semantic check: zero CLS from SSR placeholder expansion
    const warmSemanticContext = await browser.newContext({ colorScheme: "light", viewport: { height: 844, width: 1280 } })
    try {
      const semPage = await warmSemanticContext.newPage()
      semPage.setDefaultNavigationTimeout(deadlineMs)
      semPage.setDefaultTimeout(deadlineMs)
      await semPage.goto(`${origin}/tokens/semantic`, { waitUntil: "networkidle" })
      await semPage.evaluate(() => document.fonts.ready)
      await semPage.addInitScript(() => {
        window.__clsTotal = 0
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput)
                window.__clsTotal += entry.value
            }
          }).observe({ type: "layout-shift", buffered: true })
        }
        catch {}
      })
      await semPage.reload({ waitUntil: "networkidle" })
      await semPage.evaluate(() => document.fonts.ready)
      await semPage.waitForTimeout(120)
      const warmCls = await semPage.evaluate(() => window.__clsTotal)
      expect(warmCls < 0.001, `Warm reload CLS on /tokens/semantic must stay < 0.001; got ${warmCls.toFixed(5)}`)
    }
    finally {
      await warmSemanticContext.close()
    }

    // 9. Pre-hydration Ink SSR verification (synchronous head boot script runs; Vue JS chunks aborted)
    const inkSsrContext = await browser.newContext({ colorScheme: "dark", viewport: { height: 844, width: 1280 } })
    try {
      const inkPage = await inkSsrContext.newPage()
      inkPage.setDefaultNavigationTimeout(deadlineMs)
      inkPage.setDefaultTimeout(deadlineMs)
      await inkPage.route("**/_nuxt/*.js", route => route.abort())

      await inkPage.goto(`${origin}/`, { waitUntil: "domcontentloaded" })
      await inkPage.waitForLoadState("load")
      const homeInk = await inkPage.evaluate(() => ({
        isDark: document.documentElement.classList.contains("dark"),
        swatchText: document.querySelector(".swatch-strip")?.innerText ?? "",
      }))
      expect(
        homeInk.isDark && homeInk.swatchText.includes("#131318") && !homeInk.swatchText.includes("#f8f8f7"),
        `Pre-hydration Ink homepage must render Ink hex values without Paper flash; got ${JSON.stringify(homeInk)}`,
      )

      await inkPage.goto(`${origin}/tokens/semantic`, { waitUntil: "domcontentloaded" })
      await inkPage.waitForLoadState("load")
      const semInk = await inkPage.evaluate(() => ({
        canvasVal: document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.innerText?.trim() ?? "",
        scrimVal: document.querySelector('[data-semantic-token="scrim"] [data-semantic-value]')?.innerText?.trim() ?? "",
        accentText: document.querySelector('[data-semantic-token="accent-primary"]')?.innerText ?? "",
        hasPlaceholderDash: [...document.querySelectorAll("[data-semantic-value]")].some(el => el.innerText.trim() === "—"),
      }))
      expect(
        semInk.canvasVal === "#131318"
        && semInk.scrimVal === "rgb(10 10 14 / 64%)"
        && semInk.accentText.includes("On primary: 6.21:1 AA")
        && !semInk.accentText.includes("6.19:1")
        && !semInk.hasPlaceholderDash,
        `Pre-hydration Ink /tokens/semantic must render Ink token values with zero "—" placeholders; got ${JSON.stringify(semInk)}`,
      )

      await inkPage.goto(`${origin}/guide/theme-overview`, { waitUntil: "domcontentloaded" })
      await inkPage.waitForLoadState("load")
      const overviewInk = await inkPage.evaluate(() => {
        const paperCard = document.querySelector('[data-mode-card="paper"]')
        const inkCard = document.querySelector('[data-mode-card="ink"]')
        return {
          paperTag: paperCard?.querySelector(".mode-plate__tag")?.innerText?.trim() ?? "",
          inkTag: inkCard?.querySelector(".mode-plate__tag")?.innerText?.trim() ?? "",
          paperBorder: paperCard ? getComputedStyle(paperCard).borderColor : "",
          paperAccent: paperCard?.querySelector(".chip-soft") ? getComputedStyle(paperCard.querySelector(".chip-soft")).color : "",
          inkBorder: inkCard ? getComputedStyle(inkCard).borderColor : "",
          inkAccent: inkCard?.querySelector(".chip-soft") ? getComputedStyle(inkCard.querySelector(".chip-soft")).color : "",
        }
      })
      expect(
        overviewInk.inkTag === "Active · #131318"
        && overviewInk.paperTag === "#f8f8f7 · warm neutral"
        && overviewInk.inkAccent !== ""
        && overviewInk.inkBorder === overviewInk.inkAccent
        && overviewInk.paperBorder !== overviewInk.paperAccent,
        `Pre-hydration Ink /guide/theme-overview must highlight Ink card with --text-accent without Paper flash; got ${JSON.stringify(overviewInk)}`,
      )

      await inkPage.goto(`${origin}/utilities/scrollbar`, { waitUntil: "domcontentloaded" })
      await inkPage.waitForLoadState("load")
      const sbInk = await inkPage.evaluate(() => ({
        thumb: document.querySelector('[data-scrollbar-token="scrollbar-thumb"] [data-scrollbar-value]')?.innerText?.trim() ?? "",
        hover: document.querySelector('[data-scrollbar-token="scrollbar-thumb-hover"] [data-scrollbar-value]')?.innerText?.trim() ?? "",
      }))
      expect(
        sbInk.thumb === "rgb(232 231 236 / 24%)" && sbInk.hover === "rgb(232 231 236 / 38%)",
        `Pre-hydration Ink /utilities/scrollbar must render Ink rgba values without Paper flash; got ${JSON.stringify(sbInk)}`,
      )
    }
    finally {
      await inkSsrContext.close()
    }

    const paperSsrContext = await browser.newContext({ colorScheme: "light", viewport: { height: 844, width: 1280 } })
    try {
      const paperPage = await paperSsrContext.newPage()
      paperPage.setDefaultNavigationTimeout(deadlineMs)
      paperPage.setDefaultTimeout(deadlineMs)
      await paperPage.route("**/_nuxt/*.js", route => route.abort())
      await paperPage.goto(`${origin}/guide/theme-overview`, { waitUntil: "domcontentloaded" })
      await paperPage.waitForLoadState("load")
      const overviewPaper = await paperPage.evaluate(() => {
        const paperCard = document.querySelector('[data-mode-card="paper"]')
        const inkCard = document.querySelector('[data-mode-card="ink"]')
        return {
          paperTag: paperCard?.querySelector(".mode-plate__tag")?.innerText?.trim() ?? "",
          inkTag: inkCard?.querySelector(".mode-plate__tag")?.innerText?.trim() ?? "",
          paperBorder: paperCard ? getComputedStyle(paperCard).borderColor : "",
          paperAccent: paperCard?.querySelector(".chip-soft") ? getComputedStyle(paperCard.querySelector(".chip-soft")).color : "",
          inkBorder: inkCard ? getComputedStyle(inkCard).borderColor : "",
          inkAccent: inkCard?.querySelector(".chip-soft") ? getComputedStyle(inkCard.querySelector(".chip-soft")).color : "",
        }
      })
      expect(
        overviewPaper.paperTag === "Active · #f8f8f7"
        && overviewPaper.inkTag === "#131318 · cool deep ink"
        && overviewPaper.paperAccent !== ""
        && overviewPaper.paperBorder === overviewPaper.paperAccent
        && overviewPaper.inkBorder !== overviewPaper.inkAccent,
        `Pre-hydration Paper /guide/theme-overview must highlight Paper card with --text-accent; got ${JSON.stringify(overviewPaper)}`,
      )
    }
    finally {
      await paperSsrContext.close()
    }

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
