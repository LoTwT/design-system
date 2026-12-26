import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs"
import { createServer } from "node:http"
import { dirname, extname, join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"
import { verifyUtilityComposition } from "../../packages/theme/test/utility-browser.mjs"

const rootDir = dirname(dirname(dirname(fileURLToPath(import.meta.url))))
const distDir = join(rootDir, "site/.vitepress/dist")
const deadlineMs = Number(process.env.THEME_BROWSER_DEADLINE_MS ?? 10000)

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
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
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
      const types = { ".css": "text/css", ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2" }
      response.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file))
    }
    catch {
      response.writeHead(404).end()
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

async function focusByTab(page, locator, label, maximumTabs = 24) {
  for (let index = 0; index < maximumTabs; index++) {
    await page.keyboard.press("Tab")
    if (await locator.evaluate(element => document.activeElement === element))
      return
  }
  throw new Error(`${label} must be reachable by keyboard Tab navigation`)
}

async function verifyThemeOverview(page, origin) {
  await page.setViewportSize({ height: 844, width: 1280 })
  await page.goto(`${origin}/guide/theme-overview`)
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => {
    document.documentElement.classList.remove("dark")
  })

  const overviewModeCheck = await page.evaluate(() => {
    const matrix = document.querySelector(".theme-mode-matrix")
    const paperCard = document.querySelector('[data-mode-card="paper"]')
    const inkCard = document.querySelector('[data-mode-card="ink"]')
    return {
      hasMatrix: matrix !== null,
      paperTag: paperCard?.tagName ?? null,
      inkTag: inkCard?.tagName ?? null,
      paperActive: paperCard?.getAttribute("data-active"),
      inkActive: inkCard?.getAttribute("data-active"),
    }
  })
  expect(!overviewModeCheck.hasMatrix, "Theme overview must remove .theme-mode-matrix")
  expect(
    overviewModeCheck.paperTag !== "BUTTON" && overviewModeCheck.inkTag !== "BUTTON",
    "Theme overview mode indicators must be read-only elements, not buttons",
  )
  expect(
    overviewModeCheck.paperActive === "true" && overviewModeCheck.inkActive === "false",
    `Theme overview must highlight Paper by default; received ${JSON.stringify(overviewModeCheck)}`,
  )

  const appearanceSwitch = page.locator(".VPSwitchAppearance:visible")
  await appearanceSwitch.click()
  await page.waitForFunction(() => document.documentElement.classList.contains("dark"))
  const inkState = await page.evaluate(() => ({
    paper: document.querySelector('[data-mode-card="paper"]')?.getAttribute("data-active"),
    ink: document.querySelector('[data-mode-card="ink"]')?.getAttribute("data-active"),
  }))
  expect(
    inkState.paper === "false" && inkState.ink === "true",
    `Theme overview mode indicator must sync to Ink when appearance switch is clicked; received ${JSON.stringify(inkState)}`,
  )
  await appearanceSwitch.click()
  await page.waitForFunction(() => !document.documentElement.classList.contains("dark"))

  const overviewGeometry1280 = await page.evaluate(() => {
    const content = document.querySelector(".theme-overview-page .content-container")?.getBoundingClientRect()
    const aside = document.querySelector(".theme-overview-page .aside-container")?.getBoundingClientRect()
    const sidebar = document.querySelector(".VPSidebar")?.getBoundingClientRect()
    const pageIndex = document.querySelector(".theme-page-index")?.getBoundingClientRect()
    return {
      contentRight: content?.right ?? 0,
      asideLeft: aside?.left ?? 0,
      sidebarRight: sidebar?.right ?? 0,
      pageIndexLeft: pageIndex?.left ?? 0,
    }
  })
  expect(
    overviewGeometry1280.asideLeft > overviewGeometry1280.contentRight,
    `Theme overview content-container must leave positive gap before aside-container at 1280px; received ${JSON.stringify(overviewGeometry1280)}`,
  )
  expect(
    overviewGeometry1280.pageIndexLeft >= overviewGeometry1280.sidebarRight,
    `Theme overview § 1.0 index must not cross sidebar boundary at 1280px; received ${JSON.stringify(overviewGeometry1280)}`,
  )

  for (const width of [960, 1024]) {
    await page.setViewportSize({ height: 844, width })
    const overviewMid = await page.evaluate(() => {
      const content = document.querySelector(".theme-overview-page .content-container")?.getBoundingClientRect()
      const sidebar = document.querySelector(".VPSidebar")?.getBoundingClientRect()
      const pageIndex = document.querySelector(".theme-page-index")?.getBoundingClientRect()
      return {
        viewportWidth: window.innerWidth,
        contentRight: content?.right ?? 0,
        sidebarRight: sidebar?.right ?? 0,
        pageIndexLeft: pageIndex?.left ?? 0,
      }
    })
    expect(
      overviewMid.contentRight < overviewMid.viewportWidth - 16,
      `Theme overview content-container must leave >16px right margin at ${width}px; received ${JSON.stringify(overviewMid)}`,
    )
    expect(
      overviewMid.pageIndexLeft >= overviewMid.sidebarRight,
      `Theme overview § 1.0 index must not cross sidebar boundary at ${width}px; received ${JSON.stringify(overviewMid)}`,
    )
  }

  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ height: 844, width })
    for (const dark of [false, true]) {
      await page.evaluate((isDark) => {
        document.documentElement.classList.toggle("dark", isDark)
      }, dark)
      const layout = await page.evaluate(() => {
        const root = document.documentElement
        const controls = [...document.querySelectorAll(".theme-showcase button, .theme-input, .theme-choice")]
        const undersized = controls.filter((element) => {
          const rect = element.getBoundingClientRect()
          return rect.width < 44 || rect.height < 44
        }).map(element => element.className)
        return { client: root.clientWidth, scroll: root.scrollWidth, undersized, controlCount: controls.length }
      })
      expect(layout.scroll <= layout.client, `${dark ? "Ink" : "Paper"} overview overflows at ${width}px`)
      expect(layout.controlCount > 0 && layout.undersized.length === 0, `Undersized overview targets at ${width}px: ${layout.undersized.join(", ")}`)

      const input = page.locator(".theme-input")
      await focusByTab(page, input, "overview input", 128)
      const focus = await input.evaluate((element) => {
        const style = getComputedStyle(element)
        const reference = document.createElement("span")
        reference.style.color = "var(--focus-ring-color)"
        element.after(reference)
        const expectedColor = getComputedStyle(reference).color
        reference.remove()
        return {
          visible: element.matches(":focus-visible"),
          outlineColor: style.outlineColor,
          expectedColor,
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          shadow: style.boxShadow,
        }
      })
      expect(
        focus.visible
        && focus.outlineColor === focus.expectedColor
        && focus.outlineStyle === "solid"
        && focus.outlineWidth === "2px"
        && focus.shadow !== "none",
        `Overview keyboard focus drifted in ${dark ? "Ink" : "Paper"}: ${JSON.stringify(focus)}`,
      )
    }
  }
}

async function verifyWenKaiFonts(context, origin) {
  const page = await context.newPage()
  const session = await context.newCDPSession(page)
  const failedFonts = []
  const requestedFonts = new Set()
  page.on("request", (request) => {
    if (request.url().includes("lxgw-wenkai-"))
      requestedFonts.add(request.url())
  })
  page.on("response", (response) => {
    if (response.url().includes("lxgw-wenkai-") && !response.ok())
      failedFonts.push(`${response.status()} ${response.url()}`)
  })
  try {
    await page.goto(`${origin}/`)
    await deadline(page.evaluate(() => document.fonts.ready), "Latin font specimens load")
    expect(requestedFonts.size === 0, "Latin-only homepage must not download WenKai")
    // Exercise non-CJK text before any Chinese page can warm the font cache.
    for (const weight of [400, 500]) {
      await page.evaluate((weight) => {
        const sample = document.createElement("p")
        sample.id = "wenkai-emoji-probe"
        sample.style.cssText = `font-family: var(--font-sans); font-weight: ${weight}`
        sample.textContent = "Hello ❤️ ☀️ ✈︎ 1️⃣ 📦"
        document.body.append(sample)
      }, weight)
      await deadline(page.evaluate(() => document.fonts.ready), `Emoji ${weight} fonts settle`, 30000)
      expect(requestedFonts.size === 0, `English with emoji at ${weight} must not download WenKai: ${[...requestedFonts].join(", ")}`)
      await page.locator("#wenkai-emoji-probe").evaluate(element => element.remove())
    }
    await page.goto(`${origin}/fonts`)
    await deadline(page.evaluate(() => document.fonts.ready), "WenKai fonts load", 30000)
    expect(failedFonts.length === 0, `WenKai font requests failed: ${failedFonts.join(", ")}`)
    expect(requestedFonts.size === 2, `Chinese specimens must request both WenKai assets: ${[...requestedFonts].join(", ")}`)
    await session.send("DOM.enable")
    await session.send("CSS.enable")
    const { root } = await session.send("DOM.getDocument")
    async function platformFonts(selector) {
      const { nodeId } = await session.send("DOM.querySelector", { nodeId: root.nodeId, selector })
      expect(nodeId, `Missing font specimen: ${selector}`)
      const { fonts } = await session.send("CSS.getPlatformFontsForNode", { nodeId })
      return fonts.filter(font => font.glyphCount > 0)
    }
    for (const [weight, style] of [[400, "Regular"], [500, "Medium"]]) {
      const selector = `[data-wenkai-weight="${weight}"]`
      const fonts = await platformFonts(`${selector} [data-wenkai-glyphs]`)
      expect(fonts.length === 1 && fonts[0].isCustomFont && fonts[0].postScriptName === `LXGWWenKai-${style}`,
        `WenKai ${weight} must render its real bundled ${style} face: ${JSON.stringify(fonts)}`)
      const computed = await page.locator(selector).evaluate((element) => {
        const style = getComputedStyle(element)
        return { weight: style.fontWeight, synthesis: style.fontSynthesis }
      })
      expect(computed.weight === String(weight) && computed.synthesis === "none", `WenKai ${weight} specimen must use its real weight without synthesis`)
    }
    for (const [role, family] of [["display", "Bricolage Grotesque"], ["sans", null], ["mono", "Space Mono"], ["reading", "Literata"]]) {
      const chinese = await platformFonts(`[data-font-chinese="${role}"]`)
      expect(chinese.length === 1 && chinese[0].isCustomFont && chinese[0].postScriptName === "LXGWWenKai-Regular",
        `${role} Chinese must use bundled WenKai: ${JSON.stringify(chinese)}`)
      const latin = await platformFonts(`[data-font-latin="${role}"]`)
      // Variable faces can report an instance name, e.g. "Bricolage Grotesque
      // 96pt ExtraBold", instead of the authored CSS family name.
      expect(latin.length > 0 && latin.every(font => family ? font.isCustomFont && font.postScriptName.startsWith(family.replaceAll(" ", "")) : !font.isCustomFont),
        `${role} Latin must retain ${family ?? "the system font"}: ${JSON.stringify(latin)}`)
    }
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ height: 844, width })
      const layout = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }))
      expect(layout.scroll <= layout.client, `Fonts page overflows at ${width}px: ${JSON.stringify(layout)}`)
      if (process.env.THEME_BROWSER_ARTIFACT_DIR) {
        mkdirSync(process.env.THEME_BROWSER_ARTIFACT_DIR, { recursive: true })
        await page.screenshot({ path: join(process.env.THEME_BROWSER_ARTIFACT_DIR, `wenkai-${width}.png`), fullPage: true })
      }
    }
    console.log("WenKai browser checks passed: emoji avoids CJK downloads, real 400/500, CJK/Latin roles, responsive specimens")
  }
  finally {
    await session.detach()
    await page.close()
  }
}

async function verifyBrowserBehavior() {
  const server = staticServer()
  let browser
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
    const context = await browser.newContext({ colorScheme: "light", reducedMotion: "reduce", viewport: { height: 844, width: 1280 } })
    const page = await context.newPage()
    await verifyUtilityComposition(context)
    page.setDefaultNavigationTimeout(deadlineMs)
    page.setDefaultTimeout(deadlineMs)
    const origin = `http://127.0.0.1:${server.address().port}`
    await verifyWenKaiFonts(context, origin)

    const isZero = value => value.split(",").every(duration => Number.parseFloat(duration) === 0)

    await page.goto(`${origin}/`)
    await page.waitForFunction(() => !document.documentElement.classList.contains("dark"))
    const appearanceSwitch = page.locator(".VPSwitchAppearance:visible")
    await appearanceSwitch.click()
    await page.waitForFunction(() => document.documentElement.classList.contains("dark"))
    const appearanceDuration = await appearanceSwitch.evaluate(element => getComputedStyle(element).transitionDuration)
    expect(isZero(appearanceDuration), `Appearance switch must compute to zero duration under reduced motion; received ${appearanceDuration}`)
    await appearanceSwitch.click()
    await page.waitForFunction(() => !document.documentElement.classList.contains("dark"))

    await page.setViewportSize({ height: 844, width: 390 })
    await page.goto(`${origin}/guide/getting-started`)
    await page.locator(".VPNavBarHamburger").click()
    await page.locator(".VPSwitchAppearance:visible").click()
    await page.waitForFunction(() => document.documentElement.classList.contains("dark"))
    await page.locator(".VPSwitchAppearance:visible").click()
    await page.waitForFunction(() => !document.documentElement.classList.contains("dark"))

    for (const width of [320, 390, 768, 769, 1024, 1280]) {
      await page.setViewportSize({ height: 844, width })
      await page.goto(`${origin}/`)
      // Measure only after webfonts settle; fallback-font metrics differ across platforms.
      await page.evaluate(() => document.fonts.ready)
      const viewportWidth = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }))
      expect(viewportWidth.scroll <= viewportWidth.client, `Homepage must not overflow at ${width}px; received ${viewportWidth.scroll}px content in ${viewportWidth.client}px viewport`)
    }

    // The nav title link must fit the fixed sidebar-width title box; the
    // pinned font size and slot padding are the mechanism,
    // this layout invariant is what they protect.
    for (const width of [960, 1280]) {
      await page.setViewportSize({ height: 844, width })
      await page.goto(`${origin}/guide/getting-started`)
      await page.evaluate(() => document.fonts.ready)
      const titleLink = await page.evaluate(() => {
        const link = document.querySelector(".VPNavBarTitle a.title")
        return link === null ? null : { client: link.clientWidth, scroll: link.scrollWidth }
      })
      expect(titleLink !== null, `Nav title link must render at ${width}px`)
      expect(titleLink.scroll <= titleLink.client, `Nav title must fit the fixed title box at ${width}px; scrollWidth ${titleLink.scroll} exceeds clientWidth ${titleLink.client}`)
    }

    await page.setViewportSize({ height: 844, width: 320 })
    await page.goto(`${origin}/tokens/typography`)
    await page.evaluate(() => document.fonts.ready)
    const typographyWidth = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }))
    expect(typographyWidth.scroll <= typographyWidth.client, `Typography page must not overflow at 320px; received ${typographyWidth.scroll}px content in ${typographyWidth.client}px viewport`)

    await page.setViewportSize({ height: 844, width: 1280 })
    await page.goto(`${origin}/tokens/semantic`)
    await page.evaluate(() => {
      document.documentElement.classList.remove("dark")
    })
    await page.waitForFunction(() =>
      document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.textContent?.trim() === "#f8f8f7",
    )
    const paperSemantic = await page.evaluate(() => {
      const canvasSwatch = document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-swatch]')
      const canvasValue = document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.textContent?.trim()
      const borderSubtleValue = document.querySelector('[data-semantic-token="border-subtle"] [data-semantic-value]')?.textContent?.trim()
      return {
        canvasBg: canvasSwatch ? getComputedStyle(canvasSwatch).backgroundColor : null,
        canvasValue,
        borderSubtleValue,
      }
    })
    expect(paperSemantic.canvasBg === "rgb(248, 248, 247)", `Paper --surface-canvas swatch must compute to rgb(248, 248, 247); received ${paperSemantic.canvasBg}`)
    expect(paperSemantic.canvasValue === "#f8f8f7", `Paper --surface-canvas must display #f8f8f7; received ${paperSemantic.canvasValue}`)
    expect(
      paperSemantic.borderSubtleValue !== "#161615" && Boolean(paperSemantic.borderSubtleValue?.includes("/")),
      `Paper --border-subtle must preserve translucent alpha; received ${paperSemantic.borderSubtleValue}`,
    )

    await page.evaluate(() => {
      document.documentElement.classList.add("dark")
    })
    await page.waitForFunction(() =>
      document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.textContent?.trim() === "#131318",
    )
    const inkSemantic = await page.evaluate(() => {
      const canvasSwatch = document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-swatch]')
      const canvasValue = document.querySelector('[data-semantic-token="surface-canvas"] [data-semantic-value]')?.textContent?.trim()
      const borderSubtleValue = document.querySelector('[data-semantic-token="border-subtle"] [data-semantic-value]')?.textContent?.trim()
      return {
        canvasBg: canvasSwatch ? getComputedStyle(canvasSwatch).backgroundColor : null,
        canvasValue,
        borderSubtleValue,
      }
    })
    expect(inkSemantic.canvasBg === "rgb(19, 19, 24)", `Ink --surface-canvas swatch must flip to rgb(19, 19, 24); received ${inkSemantic.canvasBg}`)
    expect(inkSemantic.canvasValue === "#131318", `Ink --surface-canvas must display #131318; received ${inkSemantic.canvasValue}`)
    expect(
      inkSemantic.borderSubtleValue !== "#e8e7ec" && Boolean(inkSemantic.borderSubtleValue?.includes("/")),
      `Ink --border-subtle must preserve translucent alpha; received ${inkSemantic.borderSubtleValue}`,
    )

    await page.evaluate(() => {
      document.documentElement.classList.remove("dark")
    })
    for (const width of [1280, 320]) {
      await page.setViewportSize({ height: 844, width })
      const semanticLayout = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }))
      expect(semanticLayout.scroll <= semanticLayout.client, `Semantic page must not overflow at ${width}px; received ${semanticLayout.scroll}px in ${semanticLayout.client}px`)
    }

    await page.setViewportSize({ height: 844, width: 1280 })
    await page.goto(`${origin}/tokens/effects`)
    for (const name of ["border-width-surface", "border-width-control"]) {
      const sample = page.locator(".token-card").filter({ has: page.locator(".token-label", { hasText: `--${name}` }) }).locator(".h-12")
      const width = await sample.evaluate(element => getComputedStyle(element).borderTopWidth)
      expect(width === "1px", `${name} preview must compute to 1px; received ${width}`)
    }

    for (const dark of [false, true]) {
      const result = await page.evaluate((isDark) => {
        document.documentElement.classList.toggle("dark", isDark)
        const target = document.createElement("button")
        target.className = "touch-target"
        target.textContent = "X"
        const link = document.createElement("a")
        link.className = "touch-target-inline"
        link.style.display = "inline-flex"
        link.textContent = "X"
        document.body.append(target, link)
        const targetRect = target.getBoundingClientRect()
        const linkRect = link.getBoundingClientRect()
        const result = { width: targetRect.width, height: targetRect.height, linkHeight: linkRect.height }
        target.remove()
        link.remove()
        return result
      }, dark)
      expect(result.width >= 44 && result.height >= 44, `touch-target must render at least 44×44 in ${dark ? "Ink" : "Paper"}; received ${result.width}×${result.height}`)
      expect(result.linkHeight >= 44, "touch-target-inline must render at least 44px high with consumer inline-flex layout")
    }

    await page.emulateMedia({ reducedMotion: "no-preference" })
    const motionErrors = []
    const onConsole = (message) => {
      if (message.type() === "error")
        motionErrors.push(`console.error: ${message.text()}`)
    }
    const onPageError = (error) => {
      motionErrors.push(`pageerror: ${error.message}`)
    }
    page.on("console", onConsole)
    page.on("pageerror", onPageError)
    try {
      await page.goto(`${origin}/tokens/motion`)
      await page.evaluate(() => {
        document.documentElement.classList.remove("dark")
      })
      const computedMotion = await page.evaluate(() => {
        const interactive = document.createElement("div")
        interactive.style.transition = "var(--transition-interactive)"
        const surface = document.createElement("div")
        surface.style.transition = "var(--transition-surface)"
        const motion = document.createElement("div")
        motion.style.transition = "var(--transition-motion)"
        const pop = document.createElement("div")
        pop.style.animation = "var(--animate-pop-in)"
        document.body.append(interactive, surface, motion, pop)
        const result = {
          interactive: getComputedStyle(interactive).transitionDuration,
          surface: getComputedStyle(surface).transitionDuration,
          motion: getComputedStyle(motion).transitionDuration,
          popIn: getComputedStyle(pop).animationDuration,
        }
        interactive.remove()
        surface.remove()
        motion.remove()
        pop.remove()
        return result
      })
      const parseSeconds = value => value.split(",").map(part => Number.parseFloat(part))
      const allEqualSeconds = (value, expected) => parseSeconds(value).every(seconds => seconds === expected)
      expect(allEqualSeconds(computedMotion.interactive, 0.12), `--transition-interactive must compute to 0.12s; received ${computedMotion.interactive}`)
      expect(allEqualSeconds(computedMotion.surface, 0.26), `--transition-surface must compute to 0.26s; received ${computedMotion.surface}`)
      expect(JSON.stringify(parseSeconds(computedMotion.motion)) === JSON.stringify([0.26, 0.34]), `--transition-motion must compute to 0.26s, 0.34s; received ${computedMotion.motion}`)
      expect(allEqualSeconds(computedMotion.popIn, 0.34), `--animate-pop-in must compute to 0.34s; received ${computedMotion.popIn}`)

      const motionCounts = await page.evaluate(() => ({
        tabs: [...document.querySelectorAll("[data-motion-tab]")].map(el => el.getAttribute("data-motion-tab")),
        scales: [...document.querySelectorAll("[data-scale]")].map(el => el.getAttribute("data-scale")),
        controlsHeight: document.querySelector("[data-motion-controls]")?.getBoundingClientRect().height ?? 0,
        contentWidth: document.querySelector(".VPDoc .content-container")?.clientWidth ?? 0,
        durations: document.querySelectorAll("[data-duration-token]").length,
        roles: document.querySelectorAll("[data-role-token]").length,
        curves: document.querySelectorAll("[data-curve-token]").length,
        composites: document.querySelectorAll("[data-composite-token]").length,
        animations: document.querySelectorAll("[data-animate-token]").length,
      }))
      expect(
        JSON.stringify(motionCounts.tabs) === JSON.stringify(["tokens", "micro", "patterns"]),
        `Motion page must expose 3 section tabs (tokens/micro/patterns); received ${JSON.stringify(motionCounts.tabs)}`,
      )
      expect(
        JSON.stringify(motionCounts.scales) === JSON.stringify(["1", "0.75", "2", "4"]),
        `Motion page must expose 1x/0.75x/2x/4x speed buttons; received ${JSON.stringify(motionCounts.scales)}`,
      )
      expect(
        motionCounts.controlsHeight > 0 && motionCounts.controlsHeight <= 48,
        `Motion sticky control bar height at 1280px must be <= 48px; received ${motionCounts.controlsHeight}px`,
      )
      expect(
        motionCounts.contentWidth >= 700,
        `Widened VPDoc content-container net width at 1280px must be >= 700px; received ${motionCounts.contentWidth}px`,
      )
      expect(
        motionCounts.durations === 6
        && motionCounts.roles === 5
        && motionCounts.curves === 4
        && motionCounts.composites === 3
        && motionCounts.animations === 2,
        `Motion page must render 6 durations, 5 roles, 4 curves, 3 composites, 2 animations; received ${JSON.stringify(motionCounts)}`,
      )

      const relaxedLabelBefore = await page.locator('[data-duration-token="duration-relaxed"] [data-duration-label]').textContent()
      const relaxedDurBefore = await page.locator('[data-duration-token="duration-relaxed"] .mp-dur-fill').evaluate(el => getComputedStyle(el).transitionDuration)
      expect(relaxedLabelBefore?.trim() === "340ms", `1x relaxed label must be 340ms; received ${relaxedLabelBefore}`)
      expect(Math.abs(Number.parseFloat(relaxedDurBefore) - 0.34) < 0.01, `1x relaxed transitionDuration must be 0.34s; received ${relaxedDurBefore}`)

      await page.locator('[data-play-animate="animate-fade-in"]').click()
      await page.locator('[data-play-animate="animate-pop-in"]').click()
      await page.waitForFunction(() => document.querySelectorAll(".mp-anim-box.is-playing").length === 2)
      const animDurations1x = await page.evaluate(() => ({
        fadeIn: getComputedStyle(document.querySelector('[data-animate-token="animate-fade-in"] .mp-anim-box.is-playing')).animationDuration,
        popIn: getComputedStyle(document.querySelector('[data-animate-token="animate-pop-in"] .mp-anim-box.is-playing')).animationDuration,
      }))
      expect(Math.abs(Number.parseFloat(animDurations1x.fadeIn) - 0.18) < 0.01, `1x animate-fade-in must compute to 0.18s; received ${animDurations1x.fadeIn}`)
      expect(Math.abs(Number.parseFloat(animDurations1x.popIn) - 0.34) < 0.01, `1x animate-pop-in must compute to 0.34s; received ${animDurations1x.popIn}`)

      await page.locator('[data-scale="4"]').click()
      const relaxedLabelAfter = await page.locator('[data-duration-token="duration-relaxed"] [data-duration-label]').textContent()
      const relaxedDurAfter = await page.locator('[data-duration-token="duration-relaxed"] .mp-dur-fill').evaluate(el => getComputedStyle(el).transitionDuration)
      const curveDotDurAfter = await page.locator(".mp-race-dot").first().evaluate(el => getComputedStyle(el).transitionDuration)
      const animDurations4x = await page.evaluate(() => ({
        fadeIn: getComputedStyle(document.querySelector('[data-animate-token="animate-fade-in"] .mp-anim-box.is-playing')).animationDuration,
        popIn: getComputedStyle(document.querySelector('[data-animate-token="animate-pop-in"] .mp-anim-box.is-playing')).animationDuration,
      }))
      expect(relaxedLabelAfter?.trim() === "340ms → 1360ms", `4x relaxed label must show 340ms → 1360ms; received ${relaxedLabelAfter}`)
      expect(Math.abs(Number.parseFloat(relaxedDurAfter) - 1.36) < 0.01, `4x relaxed transitionDuration must compute to 1.36s; received ${relaxedDurAfter}`)
      expect(Math.abs(Number.parseFloat(curveDotDurAfter) - 1.36) < 0.01, `4x curve dot transitionDuration must compute to 1.36s; received ${curveDotDurAfter}`)
      expect(Math.abs(Number.parseFloat(animDurations4x.fadeIn) - 0.72) < 0.01, `4x animate-fade-in must compute to 0.72s; received ${animDurations4x.fadeIn}`)
      expect(Math.abs(Number.parseFloat(animDurations4x.popIn) - 1.36) < 0.01, `4x animate-pop-in must compute to 1.36s; received ${animDurations4x.popIn}`)

      // Switch to Tab 2: Micro & Overlays
      await page.locator('[data-motion-tab="micro"]').click()
      await page.waitForFunction(() => !document.querySelector('[data-motion-tabpanel="micro"]')?.hasAttribute("hidden"))

      // Inspect Popover asymmetric [data-state="closing"] transition at 4x (480ms window) before resetting to 1x.
      await page.locator("[data-popover-toggle]").click()
      await page.waitForFunction(() => document.querySelector("[data-popover-panel]")?.getAttribute("data-state") === "open")
      await page.locator("[data-popover-close]").click()
      await page.waitForFunction(() => document.querySelector("[data-popover-panel]")?.getAttribute("data-state") === "closing")
      const popoverClosing = await page.locator("[data-popover-panel]").evaluate((el) => {
        const style = getComputedStyle(el)
        return { property: style.transitionProperty, duration: style.transitionDuration }
      })
      expect(
        popoverClosing.property === "opacity" && Math.abs(Number.parseFloat(popoverClosing.duration) - 0.48) < 0.01,
        `Popover closing state must override to opacity-only 480ms at 4x; received ${JSON.stringify(popoverClosing)}`,
      )
      await page.waitForFunction(() => document.querySelector("[data-popover-panel]") === null)

      // Reset playback scale to 1x before testing remaining micro & component pattern interactions.
      await page.locator('[data-scale="1"]').click()

      // Tactile async button, sliding segmented tabs, switch + SVG checkmark
      await page.locator("[data-tactile-secondary]").click()
      await page.waitForFunction(() => document.querySelector("[data-tactile-secondary]")?.getAttribute("data-state") === "saved")

      await page.locator('[data-micro-tab="curves"]').click()
      const microTabSelected = await page.locator('[data-micro-tab="curves"]').getAttribute("aria-selected")
      expect(microTabSelected === "true", `Sliding segmented tab must select curves; received ${microTabSelected}`)

      await page.locator("[data-tactile-checkbox]").click()
      const checkPressed = await page.locator("[data-tactile-checkbox]").getAttribute("aria-pressed")
      expect(checkPressed === "false", `SVG checkmark button must toggle aria-pressed; received ${checkPressed}`)
      await page.locator("[data-tactile-checkbox]").click()

      await page.locator('[data-accordion-trigger="grid-rows"]').click()
      const accordionState = await page.locator('[data-accordion-panel="grid-rows"]').evaluate(el => ({
        open: el.getAttribute("data-open"),
        duration: getComputedStyle(el).transitionDuration,
      }))
      expect(
        accordionState.open === "true" && Math.abs(Number.parseFloat(accordionState.duration) - 0.42) < 0.01,
        `Accordion panel must open at 420ms (--motion-duration-layout); received ${JSON.stringify(accordionState)}`,
      )

      // Modal (340ms) and Side Drawer (420ms): closed inert, focus moves inside on open, traps Tab, restores to trigger on Escape
      const closedOverlaysInert = await page.evaluate(() => ({
        modal: document.querySelector("[data-modal-backdrop]")?.hasAttribute("inert"),
        drawer: document.querySelector("[data-drawer-backdrop]")?.hasAttribute("inert"),
      }))
      expect(
        closedOverlaysInert.modal === true && closedOverlaysInert.drawer === true,
        `Closed modal and drawer backdrops must be inert; received ${JSON.stringify(closedOverlaysInert)}`,
      )

      await page.locator("[data-modal-open]").click()
      await page.waitForFunction(() => document.querySelector("[data-modal-backdrop]")?.getAttribute("data-open") === "true")
      const modalOpenFocus = await page.evaluate(() => ({
        backdropInert: document.querySelector("[data-modal-backdrop]")?.hasAttribute("inert"),
        focusInside: Boolean(document.querySelector("[data-modal-dialog]")?.contains(document.activeElement)),
      }))
      expect(
        modalOpenFocus.backdropInert === false && modalOpenFocus.focusInside === true,
        `Opening modal must clear inert and move focus inside dialog; received ${JSON.stringify(modalOpenFocus)}`,
      )
      await page.keyboard.press("Tab")
      await page.keyboard.press("Tab")
      const modalFocusTrapped = await page.evaluate(() =>
        Boolean(document.querySelector("[data-modal-dialog]")?.contains(document.activeElement)),
      )
      expect(modalFocusTrapped, "Tab navigation must remain trapped inside open modal dialog")
      await page.keyboard.press("Escape")
      await page.waitForFunction(() => document.querySelector("[data-modal-backdrop]")?.getAttribute("data-open") === "false")
      const modalClosedFocus = await page.evaluate(() => ({
        backdropInert: document.querySelector("[data-modal-backdrop]")?.hasAttribute("inert"),
        restoredToTrigger: document.activeElement === document.querySelector("[data-modal-open]"),
      }))
      expect(
        modalClosedFocus.backdropInert === true && modalClosedFocus.restoredToTrigger === true,
        `Escape closing modal must restore inert and focus back to trigger; received ${JSON.stringify(modalClosedFocus)}`,
      )

      await page.locator("[data-drawer-open]").click()
      await page.waitForFunction(() => document.querySelector("[data-drawer-backdrop]")?.getAttribute("data-open") === "true")
      const drawerOpenFocus = await page.evaluate(() => ({
        backdropInert: document.querySelector("[data-drawer-backdrop]")?.hasAttribute("inert"),
        focusInside: Boolean(document.querySelector("[data-drawer-panel]")?.contains(document.activeElement)),
      }))
      expect(
        drawerOpenFocus.backdropInert === false && drawerOpenFocus.focusInside === true,
        `Opening drawer must clear inert and move focus inside drawer; received ${JSON.stringify(drawerOpenFocus)}`,
      )
      await page.keyboard.press("Escape")
      await page.waitForFunction(() => document.querySelector("[data-drawer-backdrop]")?.getAttribute("data-open") === "false")
      const drawerClosedFocus = await page.evaluate(() => ({
        backdropInert: document.querySelector("[data-drawer-backdrop]")?.hasAttribute("inert"),
        restoredToTrigger: document.activeElement === document.querySelector("[data-drawer-open]"),
      }))
      expect(
        drawerClosedFocus.backdropInert === true && drawerClosedFocus.restoredToTrigger === true,
        `Escape closing drawer must restore inert and focus back to trigger; received ${JSON.stringify(drawerClosedFocus)}`,
      )

      // Toast notifications stay capped at max 3 items + 7-item stagger cap
      await page.locator("[data-toast-stack]").click()
      await page.waitForFunction(() => document.querySelectorAll("[data-toast-item]").length === 3)
      await page.locator("[data-toast-trigger]").click()
      const toastCountCapped = await page.locator("[data-toast-item]").count()
      expect(toastCountCapped <= 3, `Stacked toasts must stay capped at <= 3; received ${toastCountCapped}`)
      while (await page.locator("[data-toast-dismiss]").count() > 0) {
        await page.locator("[data-toast-dismiss]").first().click()
        await page.waitForTimeout(160)
      }
      await page.waitForFunction(() => document.querySelectorAll("[data-toast-item]").length === 0)

      const staggerItemCount = await page.locator("[data-stagger-item]").count()
      expect(staggerItemCount === 7, `Stagger cap demo must render 7 rows; received ${staggerItemCount}`)
      await page.locator("[data-stagger-enter]").click()

      // Expand & copy at least one CSS recipe
      await page.locator('[data-recipe-toggle="micro-tactile"]').click()
      const recipeExpanded = await page.locator('[data-recipe-toggle="micro-tactile"]').getAttribute("aria-expanded")
      expect(recipeExpanded === "true", `CSS recipe disclosure must expand; received ${recipeExpanded}`)
      await page.locator('[data-recipe-copy="micro-tactile"]').click()

      // Check touch targets (>= 44x44) and inline code inside Tab 2 (Micro & Overlays)
      const microChecks = await page.evaluate(() => {
        const controls = [...document.querySelectorAll("[data-motion-micro-demos] button, [data-motion-micro-demos] a")]
        const undersizedTargets = controls
          .filter((el) => {
            const rect = el.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44)
          })
          .map(el => `${el.tagName}:${el.className}:${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`)
        const codes = [...document.querySelectorAll("[data-motion-micro-demos] code")]
        const undersizedCode = codes.filter(el => Number.parseFloat(getComputedStyle(el).fontSize) < 12).map(el => el.textContent?.trim())
        const transitioningCode = codes.filter(el => getComputedStyle(el).transitionDuration.split(",").some(d => Number.parseFloat(d) !== 0)).map(el => el.textContent?.trim())
        return { undersizedTargets, undersizedCode, transitioningCode, codeCount: codes.length }
      })
      expect(microChecks.undersizedTargets.length === 0, `Micro demo controls must be >= 44x44; undersized: ${microChecks.undersizedTargets.join(", ")}`)
      expect(microChecks.codeCount > 0 && microChecks.undersizedCode.length === 0 && microChecks.transitioningCode.length === 0, `Micro inline code must be >= 12px with 0s transition; received ${JSON.stringify(microChecks)}`)

      // Switch to Tab 3: Component Patterns
      await page.locator('[data-motion-tab="patterns"]').click()
      await page.waitForFunction(() => !document.querySelector('[data-motion-tabpanel="patterns"]')?.hasAttribute("hidden"))

      // Regression: all 3 Hover Intent popups must have opacity === "0" when closed, and HoverCard must be inert
      const closedHoverOpacities = await page.evaluate(() => ({
        label: getComputedStyle(document.querySelector("[data-hover-label-popup]")).opacity,
        card: getComputedStyle(document.querySelector("[data-hover-card-popup]")).opacity,
        cardInert: document.querySelector("[data-hover-card-popup]")?.hasAttribute("inert"),
        preview: getComputedStyle(document.querySelector("[data-hover-preview-popup]")).opacity,
      }))
      expect(
        closedHoverOpacities.label === "0"
        && closedHoverOpacities.card === "0"
        && closedHoverOpacities.cardInert === true
        && closedHoverOpacities.preview === "0",
        `Closed Hover Intent popups must have opacity 0 and HoverCard must be inert; received ${JSON.stringify(closedHoverOpacities)}`,
      )

      // 6 component motion patterns: independent Top Progress Bar & Flat Skeleton zones, Hover Label click & Card copy, Form invalid nudge, List zero-gap add/remove, View Switch, Drag & Drop FLIP, Ink border & Demo reorder
      const loadingZonesSeparation = await page.evaluate(() => ({
        progressHasBar: document.querySelector('[data-loading-zone="progress"] [data-progress-bar]') !== null,
        progressHasStatic: document.querySelector('[data-loading-zone="progress"] [data-progress-static-content]') !== null,
        progressHasSkeleton: document.querySelector('[data-loading-zone="progress"] .mpd-skeleton') !== null,
        skeletonHasSkeleton: document.querySelector('[data-loading-zone="skeleton"] [data-skeleton-active="true"]') !== null,
        skeletonHasBar: document.querySelector('[data-loading-zone="skeleton"] [data-progress-bar]') !== null,
      }))
      expect(
        loadingZonesSeparation.progressHasBar
        && loadingZonesSeparation.progressHasStatic
        && !loadingZonesSeparation.progressHasSkeleton
        && loadingZonesSeparation.skeletonHasSkeleton
        && !loadingZonesSeparation.skeletonHasBar,
        `Top progress bar and flat skeleton must be separated into two independent zones; received ${JSON.stringify(loadingZonesSeparation)}`,
      )

      // Exercise Zone A (Top progress bar) independently
      await page.locator('[data-progress-mode="determinate"]').click()
      await page.waitForFunction(() => document.querySelector('[data-loading-zone="progress"] [data-progress-bar]')?.getAttribute("data-state") === "determinate")
      await page.locator("[data-progress-step]").click()
      await page.locator('[data-progress-mode="indeterminate"]').click()
      await page.locator("[data-progress-toggle]").click()
      await page.waitForFunction(() => document.querySelector('[data-loading-zone="progress"] [data-progress-bar]')?.getAttribute("data-state") === "idle")
      await page.locator("[data-progress-toggle]").click()
      await page.waitForFunction(() => document.querySelector('[data-loading-zone="progress"] [data-progress-bar]')?.getAttribute("data-state") === "indeterminate")

      // Exercise Zone B (Flat paper skeleton) independently
      await page.locator("[data-skeleton-toggle]").click()
      await page.waitForFunction(() => document.querySelector('[data-loading-zone="skeleton"] [data-skeleton-active="false"]') !== null)
      await page.locator("[data-skeleton-toggle]").click()
      await page.waitForFunction(() => document.querySelector('[data-loading-zone="skeleton"] [data-skeleton-active="true"]') !== null)

      // Mouse click on Label toolbar button must keep tooltip hidden
      await page.locator('[data-label-tool="bold"]').click()
      const labelAfterMouseClick = await page.locator("[data-hover-label-popup]").getAttribute("data-state")
      expect(
        labelAfterMouseClick === "closed",
        `Mouse click on Label toolbar trigger must keep tooltip hidden; received ${labelAfterMouseClick}`,
      )

      await page.locator("[data-hover-card-trigger]").click()
      const hoverCardState = await page.locator("[data-hover-card-popup]").getAttribute("data-state")
      expect(hoverCardState === "open", `Hover card trigger click must open card; received ${hoverCardState}`)
      await page.locator("[data-hover-card-copy]").click()
      await page.waitForFunction(() => document.querySelector("[data-hover-card-copy]")?.getAttribute("data-copied") === "true")
      await page.keyboard.press("Escape")
      const hoverCardClosed = await page.locator("[data-hover-card-popup]").getAttribute("data-state")
      expect(hoverCardClosed === "closed", `Escape must close hover card; received ${hoverCardClosed}`)

      await page.locator("[data-form-submit-invalid]").click()
      await page.waitForFunction(() => document.querySelector("[data-form-input]")?.getAttribute("data-submit-error") === "true")
      const formInvalidState = await page.evaluate(() => {
        const input = document.querySelector("[data-form-input]")
        const style = input ? getComputedStyle(input) : null
        return {
          ariaInvalid: input?.getAttribute("aria-invalid"),
          errorOpen: document.querySelector("[data-form-error-region]")?.getAttribute("data-open"),
          animationName: style?.animationName,
          animationDuration: style?.animationDuration,
        }
      })
      expect(
        formInvalidState.ariaInvalid === "true"
        && formInvalidState.errorOpen === "true"
        && formInvalidState.animationName !== "none"
        && Math.abs(Number.parseFloat(formInvalidState.animationDuration ?? "0") - 0.26) < 0.01,
        `Invalid form submit must show inline error and trigger 260ms nudge animation; received ${JSON.stringify(formInvalidState)}`,
      )

      const listGap = await page.locator("[data-list-container]").evaluate(el => getComputedStyle(el).rowGap)
      expect(listGap === "0px" || listGap === "normal", `List container must use 0px gap so inner padding collapses cleanly; received ${listGap}`)
      const listCountBefore = await page.locator("[data-list-item]").count()
      await page.locator("[data-list-add]").click()
      await page.waitForFunction(expected => document.querySelectorAll("[data-list-item]").length === expected, listCountBefore + 1)
      await page.locator("[data-list-remove]").first().click()
      await page.waitForFunction(expected => document.querySelectorAll("[data-list-item]").length === expected, listCountBefore)

      await page.locator('[data-view-tab="tokens"]').click()
      await page.waitForFunction(() => document.querySelector('[data-view-pane="tokens"]')?.getAttribute("data-state") === "active")

      const dndBefore = await page.locator("[data-dnd-item]").evaluateAll(els => els.map(el => el.getAttribute("data-dnd-item")))
      await page.locator('[data-dnd-up="roles"]').click()
      await page.waitForFunction(() => {
        const el = document.querySelector('[data-dnd-item="roles"]')
        return Boolean(el && el.getAnimations().some(anim => "transitionProperty" in anim && anim.transitionProperty === "transform"))
      })
      const dndAfter = await page.locator("[data-dnd-item]").evaluateAll(els => els.map(el => el.getAttribute("data-dnd-item")))
      expect(
        dndBefore[1] === "roles" && dndAfter[0] === "roles",
        `Drag & drop move-up button must reorder roles to index 0 with active FLIP transform transition; before=${JSON.stringify(dndBefore)}, after=${JSON.stringify(dndAfter)}`,
      )

      // Verify Ink (.dark) active drag border resolves to --border-strong
      await page.evaluate(() => {
        document.documentElement.classList.add("dark")
      })
      const firstDndItem = page.locator("[data-dnd-item]").first()
      await firstDndItem.scrollIntoViewIfNeeded()
      const dragBox = await firstDndItem.boundingBox()
      expect(dragBox !== null, "DnD item must have a bounding box")
      await page.mouse.move(dragBox.x + 24, dragBox.y + dragBox.height / 2)
      await page.mouse.down()
      try {
        await page.mouse.move(dragBox.x + 24, dragBox.y + dragBox.height / 2 + 20)
        await page.waitForFunction(() => document.querySelector('[data-dnd-item][data-dragging="true"]') !== null)
        await page.waitForFunction(() => {
          const dragging = document.querySelector('[data-dnd-item][data-dragging="true"]')
          if (!dragging)
            return false
          const ref = document.createElement("span")
          ref.style.color = "var(--border-strong)"
          document.body.append(ref)
          const expected = getComputedStyle(ref).color
          ref.remove()
          return getComputedStyle(dragging).borderTopColor === expected
        })
        const inkDragBorder = await page.evaluate(() => {
          const dragging = document.querySelector('[data-dnd-item][data-dragging="true"]')
          const ref = document.createElement("span")
          ref.style.color = "var(--border-strong)"
          document.body.append(ref)
          const expected = getComputedStyle(ref).color
          ref.remove()
          return {
            actual: dragging ? getComputedStyle(dragging).borderTopColor : null,
            expected,
          }
        })
        expect(
          inkDragBorder.actual === inkDragBorder.expected,
          `Ink dragging item must use --border-strong border; received ${JSON.stringify(inkDragBorder)}`,
        )
      }
      finally {
        await page.mouse.up()
        await page.evaluate(() => {
          document.documentElement.classList.remove("dark")
        })
      }

      // Demo reorder button automatically reorders the first item to index 2
      const firstIdBeforeDemo = await page.locator("[data-dnd-item]").first().getAttribute("data-dnd-item")
      await page.locator("[data-dnd-demo]").click()
      await page.waitForFunction(
        expectedId => document.querySelectorAll("[data-dnd-item]")[2]?.getAttribute("data-dnd-item") === expectedId,
        firstIdBeforeDemo,
      )

      // Check touch targets (>= 44x44) and inline code inside Tab 3 (Component Patterns)
      const patternChecks = await page.evaluate(() => {
        const controls = [...document.querySelectorAll("[data-motion-pattern-demos] button, [data-motion-pattern-demos] input")]
        const undersizedTargets = controls
          .filter((el) => {
            const rect = el.getBoundingClientRect()
            return rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44)
          })
          .map(el => `${el.tagName}:${el.className}:${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`)
        const codes = [...document.querySelectorAll("[data-motion-pattern-demos] code")]
        const undersizedCode = codes.filter(el => Number.parseFloat(getComputedStyle(el).fontSize) < 12).map(el => el.textContent?.trim())
        const transitioningCode = codes.filter(el => getComputedStyle(el).transitionDuration.split(",").some(d => Number.parseFloat(d) !== 0)).map(el => el.textContent?.trim())
        return { undersizedTargets, undersizedCode, transitioningCode, codeCount: codes.length }
      })
      expect(patternChecks.undersizedTargets.length === 0, `Pattern demo controls must be >= 44x44; undersized: ${patternChecks.undersizedTargets.join(", ")}`)
      expect(patternChecks.codeCount > 0 && patternChecks.undersizedCode.length === 0 && patternChecks.transitioningCode.length === 0, `Pattern inline code must be >= 12px with 0s transition; received ${JSON.stringify(patternChecks)}`)

      // Hash / TOC linkage automatically switches active tab
      await page.evaluate(() => {
        window.location.hash = "#micro-interactions-overlays"
      })
      await page.waitForFunction(() => document.querySelector('[data-motion-tab="micro"]')?.getAttribute("aria-selected") === "true")
      await page.evaluate(() => {
        window.location.hash = "#component-motion-patterns"
      })
      await page.waitForFunction(() => document.querySelector('[data-motion-tab="patterns"]')?.getAttribute("aria-selected") === "true")

      // Verify all 3 tabs have zero horizontal overflow at 1280px and 320px
      for (const tab of ["tokens", "micro", "patterns"]) {
        await page.locator(`[data-motion-tab="${tab}"]`).click()
        await page.waitForFunction(target => !document.querySelector(`[data-motion-tabpanel="${target}"]`)?.hasAttribute("hidden"), tab)
        for (const width of [1280, 320]) {
          await page.setViewportSize({ height: 844, width })
          const motionLayout = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }))
          expect(motionLayout.scroll <= motionLayout.client, `Motion page tab "${tab}" must not overflow at ${width}px; received ${motionLayout.scroll}px in ${motionLayout.client}px`)
        }
      }
      await page.locator('[data-motion-tab="tokens"]').click()
      expect(motionErrors.length === 0, `Motion page interactions produced errors: ${motionErrors.join("; ")}`)
    }
    finally {
      page.off("console", onConsole)
      page.off("pageerror", onPageError)
      await page.emulateMedia({ reducedMotion: "reduce" })
    }

    await page.setViewportSize({ height: 844, width: 1280 })
    const scaleButtonsDisabled = await page.locator("[data-scale]").evaluateAll(elements =>
      elements.every(element => element.disabled),
    )
    expect(scaleButtonsDisabled, "Speed scale buttons must be disabled under prefers-reduced-motion: reduce")
    expect(await page.locator("[data-reduced-motion-notice]").isVisible(), "Reduced motion notice must render under prefers-reduced-motion: reduce")

    // Tab 1 (Tokens & Curves) under reduced motion
    await page.locator('[data-motion-tab="tokens"]').click()
    await page.locator("[data-play-durations]").click()
    await page.locator("[data-play-roles]").click()
    await page.locator("[data-race-curves]").click()
    for (const button of await page.locator("[data-play-composite]").all())
      await button.click()
    await page.locator('[data-play-animate="animate-fade-in"]').click()
    await page.locator('[data-play-animate="animate-pop-in"]').click()
    await page.waitForFunction(() =>
      document.querySelectorAll(".mp-comp-box.is-active").length === 3
      && document.querySelectorAll(".mp-anim-box.is-playing").length === 2,
    )
    const reducedMotionDurations = await page.evaluate(() => {
      const transitions = [...document.querySelectorAll(".mp-dur-fill, .mp-role-fill, .mp-race-dot, .mp-comp-box")].map(
        element => getComputedStyle(element).transitionDuration,
      )
      const animations = [...document.querySelectorAll(".mp-anim-box.is-playing")].map(
        element => getComputedStyle(element).animationDuration,
      )
      return { transitions, animations }
    })
    expect(
      reducedMotionDurations.transitions.length === 18 && reducedMotionDurations.transitions.every(isZero),
      `All motion specimens must compute to 0s transition under reduced motion; received ${JSON.stringify(reducedMotionDurations.transitions)}`,
    )
    expect(
      reducedMotionDurations.animations.length === 2 && reducedMotionDurations.animations.every(isZero),
      `All active animation specimens must compute to 0s under reduced motion; received ${JSON.stringify(reducedMotionDurations.animations)}`,
    )

    // Tab 2 (Micro & Overlays) under reduced motion
    await page.locator('[data-motion-tab="micro"]').click()
    await page.waitForFunction(() => !document.querySelector('[data-motion-tabpanel="micro"]')?.hasAttribute("hidden"))
    await page.locator("[data-popover-toggle]").click()
    await page.waitForFunction(() => document.querySelector("[data-popover-panel]")?.getAttribute("data-state") === "open")
    await page.locator("[data-toast-trigger]").click()
    await page.waitForFunction(() => document.querySelectorAll("[data-toast-item]").length >= 1)
    await page.locator("[data-stagger-enter]").click()
    await page.locator("[data-modal-open]").click()
    await page.waitForFunction(() => document.querySelector("[data-modal-backdrop]")?.getAttribute("data-open") === "true")
    const reducedMicro = await page.evaluate(() => {
      const transitionSelectors = [
        "[data-motion-micro-demos] .mmd-elev-card",
        "[data-motion-micro-demos] .mmd-acc-panel",
        "[data-popover-panel]",
        "[data-toast-item]",
        "[data-modal-backdrop]",
        "[data-modal-dialog]",
        "[data-drawer-panel]",
      ]
      const transitions = transitionSelectors.flatMap(sel =>
        [...document.querySelectorAll(sel)].map(el => ({ sel, dur: getComputedStyle(el).transitionDuration })),
      )
      const transforms = ["[data-popover-panel]", "[data-toast-item]", "[data-modal-dialog]", "[data-drawer-panel]"].flatMap(sel =>
        [...document.querySelectorAll(sel)].map(el => ({ sel, transform: getComputedStyle(el).transform })),
      )
      const staggerAnims = [...document.querySelectorAll("[data-stagger-item]")].map(el => getComputedStyle(el).animationName)
      return { transitions, transforms, staggerAnims }
    })
    await page.locator("[data-modal-close]").click()
    expect(
      reducedMicro.transitions.length > 0 && reducedMicro.transitions.every(entry => isZero(entry.dur)),
      `Active micro/overlay transitions must compute to 0s under reduced motion; received ${JSON.stringify(reducedMicro.transitions)}`,
    )
    expect(
      reducedMicro.transforms.length > 0
      && reducedMicro.transforms.every(entry => entry.transform === "none" || entry.transform === "matrix(1, 0, 0, 1, 0, 0)"),
      `Active micro/overlay elements must have zero displacement/scale under reduced motion; received ${JSON.stringify(reducedMicro.transforms)}`,
    )
    expect(
      reducedMicro.staggerAnims.every(name => name === "none"),
      `Stagger items must disable keyframe animation under reduced motion; received ${JSON.stringify(reducedMicro.staggerAnims)}`,
    )

    // Tab 3 (Component Patterns) under reduced motion
    await page.locator('[data-motion-tab="patterns"]').click()
    await page.waitForFunction(() => !document.querySelector('[data-motion-tabpanel="patterns"]')?.hasAttribute("hidden"))
    await page.locator("[data-hover-card-trigger]").click()
    await page.locator('[data-hover-preview-row="motion-spec"]').click()
    await page.locator("[data-form-submit-invalid]").click()
    await page.waitForFunction(() => document.querySelector("[data-form-input]")?.getAttribute("data-submit-error") === "true")
    const reducedFormNudge = await page.evaluate(() => {
      const formInput = document.querySelector("[data-form-input]")
      const style = formInput ? getComputedStyle(formInput) : null
      return {
        attr: formInput?.getAttribute("data-submit-error"),
        anim: style?.animationName ?? null,
        dur: style?.animationDuration ?? "",
      }
    })
    expect(
      reducedFormNudge.attr === "true" && reducedFormNudge.anim === "none" && isZero(reducedFormNudge.dur),
      `Form submit nudge must stay disabled via CSS under reduced motion when data-submit-error="true"; received ${JSON.stringify(reducedFormNudge)}`,
    )

    const reduceListBefore = await page.locator("[data-list-item]").count()
    await page.locator("[data-list-add]").click()
    await page.waitForFunction(expected => document.querySelectorAll("[data-list-item]").length === expected, reduceListBefore + 1)

    const reduceDndItem = page.locator("[data-dnd-item]").first()
    await reduceDndItem.scrollIntoViewIfNeeded()
    const reduceDragBox = await reduceDndItem.boundingBox()
    expect(reduceDragBox !== null, "DnD item must have a bounding box in reduced motion")
    await page.mouse.move(reduceDragBox.x + 24, reduceDragBox.y + reduceDragBox.height / 2)
    await page.mouse.down()
    let reducedNewDemos
    try {
      await page.mouse.move(reduceDragBox.x + 24, reduceDragBox.y + reduceDragBox.height / 2 + 24)
      await page.waitForFunction(() => document.querySelector('[data-dnd-item][data-dragging="true"]') !== null)
      reducedNewDemos = await page.evaluate(() => {
        const selectors = [
          "[data-hover-card-popup]",
          "[data-hover-preview-popup]",
          "[data-motion-pattern-demos] .mpd-error-region",
          "[data-list-item]",
          "[data-list-item] .mpd-list-row-content",
          "[data-motion-pattern-demos] .mpd-view-pane[data-state='active']",
          "[data-dnd-item]",
          "[data-dnd-item][data-dragging='true'] .mpd-dnd-body",
        ]
        const transitions = selectors.flatMap(sel =>
          [...document.querySelectorAll(sel)].map(el => ({ sel, dur: getComputedStyle(el).transitionDuration })),
        )
        const noDisplacementSelectors = [
          "[data-hover-card-popup]",
          "[data-hover-preview-popup]",
          "[data-list-item] .mpd-list-row-content",
          "[data-motion-pattern-demos] .mpd-view-pane[data-state='active']",
          "[data-dnd-item][data-dragging='true'] .mpd-dnd-body",
        ]
        const transforms = noDisplacementSelectors.flatMap(sel =>
          [...document.querySelectorAll(sel)].map(el => ({ sel, transform: getComputedStyle(el).transform })),
        )
        const skeleton = document.querySelector('[data-loading-zone="skeleton"] .mpd-skeleton')
        const progress = document.querySelector('[data-loading-zone="progress"] [data-progress-bar]')
        return {
          transitions,
          transforms,
          skeletonAnim: skeleton ? getComputedStyle(skeleton).animationName : null,
          progressAnim: progress ? getComputedStyle(progress).animationName : null,
          progressTransform: progress ? getComputedStyle(progress).transform : null,
        }
      })
    }
    finally {
      await page.mouse.up()
    }

    expect(
      reducedNewDemos.transitions.length > 0 && reducedNewDemos.transitions.every(entry => isZero(entry.dur)),
      `All active pattern transitions must compute to 0s under reduced motion; received ${JSON.stringify(reducedNewDemos.transitions)}`,
    )
    expect(
      reducedNewDemos.transforms.length > 0
      && reducedNewDemos.transforms.every(entry => entry.transform === "none" || entry.transform === "matrix(1, 0, 0, 1, 0, 0)"),
      `Active reduced-motion pattern demos must have zero displacement/scale; received ${JSON.stringify(reducedNewDemos.transforms)}`,
    )
    expect(
      reducedNewDemos.skeletonAnim === "none",
      `Skeleton breathing animation must stop under reduced motion; received ${reducedNewDemos.skeletonAnim}`,
    )
    expect(
      reducedNewDemos.progressAnim === "none" && reducedNewDemos.progressTransform === "matrix(1, 0, 0, 1, 0, 0)",
      `Indeterminate progress bar must stop animation and degrade to static 100% bar under reduced motion; received ${JSON.stringify(reducedNewDemos)}`,
    )
    await page.locator("[data-list-remove]").first().click()
    await page.waitForFunction(expected => document.querySelectorAll("[data-list-item]").length === expected, reduceListBefore)

    await page.setViewportSize({ height: 844, width: 1280 })
    for (const dark of [false, true]) {
      await page.goto(`${origin}/utilities/focus-ring`)
      await page.evaluate((isDark) => {
        document.documentElement.classList.toggle("dark", isDark)
      }, dark)
      for (const [utility, expectedOffset, colorVar] of [
        ["focus-ring", "2px", "--focus-ring-color"],
        ["focus-ring-inset", "-2px", "--focus-ring-color"],
        ["focus-ring-on-accent", "-4px", "--focus-ring-on-accent-color"],
      ]) {
        const button = page.locator(`.theme-action.${utility}`).first()
        await focusByTab(page, button, utility, 64)
        for (const contrast of ["no-preference", "more"]) {
          await page.emulateMedia({ contrast })
          const focus = await button.evaluate((element, colorVar) => {
            const style = getComputedStyle(element)
            const reference = document.createElement("span")
            reference.style.color = `var(${colorVar})`
            element.append(reference)
            const color = getComputedStyle(reference).color
            reference.remove()
            return {
              visible: element.matches(":focus-visible"),
              outlineColor: style.outlineColor,
              outlineStyle: style.outlineStyle,
              outlineWidth: style.outlineWidth,
              offset: style.outlineOffset,
              shadow: style.boxShadow,
              color,
            }
          }, colorVar)
          const width = contrast === "more" ? "3px" : "2px"
          expect(
            focus.visible
            && focus.outlineColor === focus.color
            && focus.outlineStyle === "solid"
            && focus.outlineWidth === width
            && focus.offset === expectedOffset,
            `${utility} demo must render its semantic keyboard outline with contrast=${contrast}; received ${JSON.stringify(focus)}`,
          )
          expect(contrast === "more" ? focus.shadow === "none" : focus.shadow !== "none", `${utility} demo shadow must follow contrast=${contrast}`)
        }
      }
    }

    await page.emulateMedia({ contrast: "no-preference" })
    await page.goto(`${origin}/utilities/scrollbar`)
    await page.evaluate(() => document.fonts.ready)
    for (const dark of [false, true]) {
      const mode = dark ? "Ink" : "Paper"
      await page.evaluate((isDark) => {
        document.documentElement.classList.toggle("dark", isDark)
      }, dark)
      const expectedThumbText = dark ? "rgb(232 231 236 / 24%)" : "rgb(22 22 21 / 22%)"
      await page.waitForFunction(
        expected => document.querySelector('[data-scrollbar-token="scrollbar-thumb"] [data-scrollbar-value]')?.textContent?.trim() === expected,
        expectedThumbText,
      )
      const scrollbarState = await page.evaluate(() => {
        const nativePane = document.querySelector('[data-scrollbar-pane="native"]')
        const thinPane = document.querySelector('[data-scrollbar-pane="thin"]')
        const nonePane = document.querySelector('[data-scrollbar-pane="none"]')
        const thinTrack = document.querySelector('[data-scrollbar-track="thin"]')
        const noneTrack = document.querySelector('[data-scrollbar-track="none"]')
        const ref = document.createElement("div")
        ref.style.scrollbarColor = "var(--scrollbar-thumb) var(--scrollbar-track)"
        document.body.append(ref)
        const expectedColor = getComputedStyle(ref).scrollbarColor
        ref.remove()
        const controls = [...document.querySelectorAll("[data-scrollbar-demo] button")]
        const undersizedControls = controls.filter((el) => {
          const rect = el.getBoundingClientRect()
          return rect.width < 44 || rect.height < 44
        }).length
        return {
          modeLabel: document.querySelector("[data-scrollbar-mode]")?.textContent?.trim(),
          trackVal: document.querySelector('[data-scrollbar-token="scrollbar-track"] [data-scrollbar-value]')?.textContent?.trim(),
          expectedColor,
          nativeWidth: nativePane ? getComputedStyle(nativePane).scrollbarWidth : null,
          nativeColor: nativePane ? getComputedStyle(nativePane).scrollbarColor : null,
          nativeOverflowsY: nativePane ? nativePane.scrollHeight > nativePane.clientHeight : false,
          thinWidth: thinPane ? getComputedStyle(thinPane).scrollbarWidth : null,
          thinColor: thinPane ? getComputedStyle(thinPane).scrollbarColor : null,
          thinOverflowsY: thinPane ? thinPane.scrollHeight > thinPane.clientHeight : false,
          noneWidth: nonePane ? getComputedStyle(nonePane).scrollbarWidth : null,
          noneOverflowsY: nonePane ? nonePane.scrollHeight > nonePane.clientHeight : false,
          thinTrackWidth: thinTrack ? getComputedStyle(thinTrack).scrollbarWidth : null,
          thinTrackColor: thinTrack ? getComputedStyle(thinTrack).scrollbarColor : null,
          thinTrackOverflowsX: thinTrack ? thinTrack.scrollWidth > thinTrack.clientWidth : false,
          noneTrackWidth: noneTrack ? getComputedStyle(noneTrack).scrollbarWidth : null,
          noneTrackOverflowsX: noneTrack ? noneTrack.scrollWidth > noneTrack.clientWidth : false,
          undersizedControls,
          controlCount: controls.length,
        }
      })
      expect(scrollbarState.modeLabel === (dark ? "Ink (Dark)" : "Paper (Light)"), `Scrollbar demo mode label drifted in ${mode}: ${JSON.stringify(scrollbarState)}`)
      expect(scrollbarState.trackVal === "transparent", `Scrollbar demo track readout must show transparent in ${mode}; received ${scrollbarState.trackVal}`)
      expect(
        scrollbarState.nativeWidth === "auto"
        && scrollbarState.nativeColor === "auto"
        && scrollbarState.nativeOverflowsY,
        `Scrollbar native pane must stay untouched and overflow vertically in ${mode}: ${JSON.stringify(scrollbarState)}`,
      )
      expect(
        scrollbarState.thinWidth === "thin"
        && scrollbarState.thinColor === scrollbarState.expectedColor
        && scrollbarState.thinColor !== "auto"
        && scrollbarState.thinOverflowsY
        && scrollbarState.thinTrackWidth === "thin"
        && scrollbarState.thinTrackColor === scrollbarState.expectedColor
        && scrollbarState.thinTrackOverflowsX,
        `Scrollbar thin demo must apply thin width, mode-aware color, and overflow in ${mode}: ${JSON.stringify(scrollbarState)}`,
      )
      expect(
        scrollbarState.noneWidth === "none"
        && scrollbarState.noneOverflowsY
        && scrollbarState.noneTrackWidth === "none"
        && scrollbarState.noneTrackOverflowsX,
        `Scrollbar none demo must hide scrollbar while preserving scroll overflow in ${mode}: ${JSON.stringify(scrollbarState)}`,
      )
      expect(
        scrollbarState.controlCount > 0 && scrollbarState.undersizedControls === 0,
        `Scrollbar demo buttons must be >= 44x44 in ${mode}: ${JSON.stringify(scrollbarState)}`,
      )
    }
    await page.evaluate(() => {
      document.documentElement.classList.remove("dark")
    })
    for (const width of [1280, 320]) {
      await page.setViewportSize({ height: 844, width })
      const scrollbarLayout = await page.evaluate(() => ({
        client: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      }))
      expect(
        scrollbarLayout.scroll <= scrollbarLayout.client,
        `Scrollbar page must not overflow at ${width}px; received ${scrollbarLayout.scroll}px in ${scrollbarLayout.client}px`,
      )
    }

    await verifyThemeOverview(page, origin)
    console.log(`site browser contract passed with Chrome ${version}`)
  }
  catch (error) {
    failure = error
  }
  finally {
    const cleanupErrors = []
    for (const cleanup of [() => browser?.close(), () => closeServer(server)]) {
      try {
        await deadline(Promise.resolve(cleanup()), "browser resource cleanup", 3000)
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

const generatedFiles = htmlFiles(distDir)
expect(generatedFiles.length > 0, "Site build must emit HTML")
for (const file of generatedFiles) {
  const label = relative(rootDir, file)
  const html = readFileSync(file, "utf8")
  const head = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1]
  expect(head !== undefined, `${label} must render a document head`)
  expect(!/<style\b/i.test(html), `${label} must not render an author-style block`)
}
if (process.argv.includes("--browser"))
  await verifyBrowserBehavior()

console.log("site build contract passed")
