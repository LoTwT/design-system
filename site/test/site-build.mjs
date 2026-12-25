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
  await page.goto(`${origin}/guide/theme-overview`)
  await page.evaluate(() => document.fonts.ready)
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

    for (const width of [768, 769, 1024]) {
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

    await page.goto(`${origin}/tokens/semantic`)
    await page.evaluate(() => {
      document.documentElement.classList.add("dark")
    })
    const paperSwatch = page.locator(".token-section").first().locator(".token-card > div").first()
    const paperSwatchColor = await paperSwatch.evaluate(element => getComputedStyle(element).backgroundColor)
    expect(paperSwatchColor === "rgb(248, 248, 247)", `Paper swatch must retain its source color under Ink; received ${paperSwatchColor}`)

    await page.evaluate(() => {
      document.documentElement.classList.remove("dark")
    })
    const inkPreviewColors = await page.locator(".semantic-dark-preview").evaluate((element) => {
      const style = getComputedStyle(element)
      return { background: style.backgroundColor, foreground: style.color }
    })
    expect(inkPreviewColors.background === "rgb(19, 19, 24)", `Ink preview must retain its dark background under Paper; received ${inkPreviewColors.background}`)
    expect(inkPreviewColors.foreground === "rgb(232, 231, 236)", `Ink preview text must retain its light foreground under Paper; received ${inkPreviewColors.foreground}`)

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
    try {
      const computedMotion = await page.evaluate(() => {
        document.documentElement.classList.remove("dark")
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
    }
    finally {
      await page.emulateMedia({ reducedMotion: "reduce" })
    }

    const motionSpecimenDurations = await page.locator(".motion-demo__bar").evaluateAll(elements =>
      elements.map(element => getComputedStyle(element).transitionDuration),
    )
    expect(motionSpecimenDurations.length === 11, `Effects page must render 6 duration + 5 motion-duration role previews; received ${motionSpecimenDurations.length}`)
    expect(motionSpecimenDurations.every(isZero), `All motion duration and role specimens must compute to zero duration under reduced motion; received ${JSON.stringify(motionSpecimenDurations)}`)

    const transitionDurations = await page.locator(".transition-demo").first().evaluate((element) => {
      const dot = element.querySelector(".transition-demo__dot")
      return {
        container: getComputedStyle(element).transitionDuration,
        dot: getComputedStyle(dot).transitionDuration,
      }
    })
    expect(isZero(transitionDurations.container) && isZero(transitionDurations.dot), "Transition specimens must compute to zero duration under reduced motion")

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
