import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

const packageDir = dirname(dirname(fileURLToPath(import.meta.url)))
const deadlineMs = Number(process.env.THEME_BROWSER_DEADLINE_MS ?? 10000)

function deadline(promise, label, timeout = deadlineMs) {
  let timer
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeout}ms`)), timeout)
    }),
  ]).finally(() => clearTimeout(timer))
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
  if (!binary)
    throw new Error("Theme browser verification requires Chrome/Chromium; set CHROME_PATH when it is not installed in a standard location")
  return binary
}

// Compile independent consumers: showcase CSS must not mask package fallbacks.
export async function verifyUtilityComposition(context) {
  let temporary
  let page
  let failure
  const failures = []
  async function check(label, callback) {
    try {
      await callback()
    }
    catch (error) {
      failures.push(new Error(label, { cause: error }))
    }
  }
  const state = locator => locator.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      width: style.outlineWidth,
      shadow: style.boxShadow,
      focused: element.matches(":focus-visible"),
    }
  })
  const systemColors = () => page.evaluate(() => {
    const reference = document.createElement("button")
    reference.style.cssText = "outline: 2px solid Highlight"
    document.body.append(reference)
    const colors = { outline: getComputedStyle(reference).outlineColor }
    reference.remove()
    return colors
  })
  try {
    temporary = mkdtempSync(join(tmpdir(), "ayingott-utility-browser-"))
    page = await context.newPage()
    await page.setViewportSize({ width: 1280, height: 800 })
    page.setDefaultNavigationTimeout(deadlineMs)
    page.setDefaultTimeout(deadlineMs)
    const input = join(temporary, "input.css")
    const output = join(temporary, "output.css")
    const focuses = ["focus-ring", "focus-ring-inset", "focus-ring-on-accent", "md:focus-ring", "applied-focus"]
    const scrollbars = ["scrollbar-thin", "md:scrollbar-thin", "applied-scrollbar"]
    const roleUtilities = ["shadow-card", "shadow-panel", "shadow-focus", "bg-black/disabled", "scrollbar-none", "[--surface-canvas:rgb(1,2,3)]"]
    writeFileSync(input, `@import "${join(packageDir, "node_modules/tailwindcss/index.css")}" source(none);
@import "${join(packageDir, "src/index.css")}";
@source inline("${[...focuses, ...scrollbars, ...roleUtilities].join(" ")}");
.applied-focus { @apply focus-ring-inset; }
.applied-scrollbar { @apply scrollbar-thin; }
`)
    execFileSync("pnpm", ["exec", "tailwindcss", "-i", input, "-o", output], { cwd: packageDir, stdio: "pipe" })
    const css = readFileSync(output, "utf8")
    // Verify consumer overrides declared BEFORE the package stylesheet beat
    // @layer theme in both Paper and Ink without source-order false positives.
    const precedingOverrideCss = `
      @layer theme, base, components, utilities;
      @layer base {
        :root {
          --surface-canvas: rgb(12, 34, 56);
        }
      }
      :root {
        --accent-primary: rgb(65, 43, 21);
      }
    `
    await page.emulateMedia({ contrast: "no-preference", reducedMotion: "no-preference", forcedColors: "none" })
    for (const dark of [false, true]) {
      const mode = dark ? "Ink (Dark)" : "Paper (Light)"
      await page.setContent(`<style>${precedingOverrideCss}</style><style>${css}</style><body><main><div style="background-color: var(--surface-canvas); color: var(--accent-primary)"></div></main></body>`)
      await page.evaluate((isDark) => {
        document.documentElement.className = isDark ? "dark" : ""
      }, dark)
      await check(`${mode} preceding consumer @layer base and unlayered :root overrides beat @layer theme`, async () => {
        const actual = await page.locator("main > div").evaluate((element) => {
          const style = getComputedStyle(element)
          return {
            surfaceCanvas: style.backgroundColor,
            accentPrimary: style.color,
          }
        })
        assert.equal(actual.surfaceCanvas, "rgb(12, 34, 56)")
        assert.equal(actual.accentPrimary, "rgb(65, 43, 21)")
      })
    }
    for (const dark of [false, true]) {
      const mode = dark ? "Ink (Dark)" : "Paper (Light)"
      await page.setContent(`<style>${css}</style><body><main></main></body>`)
      await page.evaluate((isDark) => {
        document.documentElement.className = isDark ? "dark" : ""
      }, dark)
      // Mode-remapped roles must reach utilities instead of build-time inlined values.
      await page.emulateMedia({ contrast: "no-preference", reducedMotion: "no-preference", forcedColors: "none" })
      await check(`${mode} role utilities`, async () => {
        const actual = await page.locator("main").evaluate((element) => {
          element.innerHTML = ["shadow-card", "shadow-panel", "shadow-focus", "bg-black/disabled"].map(utility => `<div class="${utility}"></div>`).join("")
            + `<div style="box-shadow: var(--shadow-card)"></div><div style="box-shadow: var(--shadow-panel)"></div><div style="box-shadow: var(--shadow-focus)"></div>`
          const styles = [...element.children].map(child => getComputedStyle(child))
          return { card: styles[0].boxShadow, panel: styles[1].boxShadow, focus: styles[2].boxShadow, disabled: styles[3].backgroundColor, cardRole: styles[4].boxShadow, panelRole: styles[5].boxShadow, focusRole: styles[6].boxShadow }
        })
        assert.equal(actual.card, actual.cardRole)
        assert.equal(actual.panel, actual.panelRole)
        assert.equal(actual.focus, actual.focusRole)
        assert.equal(actual.disabled, "oklab(0 0 0 / 0.45)")
      })
      await check(`${mode} same-element dark arbitrary variable utility`, async () => {
        const actual = await page.locator("main").evaluate((element) => {
          element.innerHTML = `<div class="dark [--surface-canvas:rgb(1,2,3)]" style="background-color: var(--surface-canvas)"></div>`
          return getComputedStyle(element.firstElementChild).backgroundColor
        })
        assert.equal(actual, "rgb(1, 2, 3)")
      })
      if (dark) {
        await check("Ink (Dark) --color-syntax-keyword resolves to #d6c2ff", async () => {
          const actual = await page.locator("main").evaluate((element) => {
            element.innerHTML = `<code style="color: var(--color-syntax-keyword)">const</code>`
            return {
              token: getComputedStyle(document.documentElement).getPropertyValue("--color-syntax-keyword").trim().toLowerCase(),
              color: getComputedStyle(element.firstElementChild).color,
            }
          })
          assert.equal(actual.token, "#d6c2ff")
          assert.equal(actual.color, "rgb(214, 194, 255)")
        })
      }
      for (const utility of focuses) {
        await page.locator("main").evaluate((element, utility) => {
          element.innerHTML = `<button class="${utility}">Focus</button>`
        }, utility)
        const button = page.locator("button")
        await page.keyboard.press("Tab")
        for (const contrast of ["no-preference", "more"]) {
          await page.emulateMedia({ contrast, reducedMotion: "no-preference", forcedColors: "none" })
          await check(`${mode} ${utility} contrast=${contrast}`, async () => {
            const actual = await state(button)
            assert.equal(actual.focused, true)
            assert.equal(actual.width, contrast === "more" ? "3px" : "2px")
            if (contrast === "more")
              assert.equal(actual.shadow, "none")
            else
              assert.notEqual(actual.shadow, "none")
          })
        }
        await page.emulateMedia({ contrast: "no-preference", forcedColors: "active" })
        await check(`${mode} ${utility} forced colors`, async () => {
          const expected = await systemColors()
          const actual = await button.evaluate(element => ({ outline: getComputedStyle(element).outlineColor, shadow: getComputedStyle(element).boxShadow }))
          assert.equal(actual.outline, expected.outline)
          assert.equal(actual.shadow, "none")
        })
      }
      await page.emulateMedia({ contrast: "no-preference", reducedMotion: "no-preference", forcedColors: "none" })
      await check(`${mode} opt-in default leaves native scrollbar untouched`, async () => {
        const actual = await page.locator("main").evaluate((element) => {
          element.innerHTML = `<div class="native-box"></div><div class="scrollbar-none"></div>`
          const [nativeStyle, hiddenStyle] = [...element.children].map(child => getComputedStyle(child))
          return {
            nativeWidth: nativeStyle.scrollbarWidth,
            nativeColor: nativeStyle.scrollbarColor,
            hiddenWidth: hiddenStyle.scrollbarWidth,
          }
        })
        assert.equal(actual.nativeWidth, "auto")
        assert.equal(actual.nativeColor, "auto")
        assert.equal(actual.hiddenWidth, "none")
      })
      for (const utility of scrollbars) {
        await page.locator("main").evaluate((element, utility) => {
          element.innerHTML = `<div class="${utility}"></div>`
            + `<div style="scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track)"></div>`
            + `<div style="scrollbar-color: var(--border-strong) var(--scrollbar-track)"></div>`
        }, utility)
        let normalColor
        for (const contrast of ["no-preference", "more"]) {
          await page.emulateMedia({ contrast, reducedMotion: "no-preference", forcedColors: "none" })
          await check(`${mode} ${utility} contrast=${contrast}`, async () => {
            const actual = await page.locator("main").evaluate((element) => {
              const [target, normalRef, strongRef] = [...element.children].map(child => getComputedStyle(child))
              return {
                width: target.scrollbarWidth,
                color: target.scrollbarColor,
                normalRef: normalRef.scrollbarColor,
                strongRef: strongRef.scrollbarColor,
              }
            })
            assert.equal(actual.width, "thin")
            assert.notEqual(actual.color, "auto")
            if (contrast === "more") {
              assert.equal(actual.color, actual.strongRef)
              assert.notEqual(actual.color, normalColor)
            }
            else {
              normalColor = actual.color
              assert.equal(actual.color, actual.normalRef)
            }
          })
        }
        await page.emulateMedia({ contrast: "more", reducedMotion: "no-preference", forcedColors: "active" })
        await check(`${mode} ${utility} forced colors`, async () => {
          const actual = await page.locator("main").evaluate((element) => {
            const [target, normalRef] = element.children
            target.style.forcedColorAdjust = "none"
            normalRef.style.forcedColorAdjust = "none"
            return {
              color: getComputedStyle(target).scrollbarColor,
              normalColor: getComputedStyle(normalRef).scrollbarColor,
            }
          })
          assert.notEqual(actual.normalColor, "auto")
          assert.equal(actual.color, "auto")
        })
      }
    }
    if (failures.length)
      throw new AggregateError(failures, `${failures.length} utility composition checks failed`)
    console.log("package utility browser contract passed: Paper & Ink modes, @layer theme overrides, contrast preferences, focus variants and @apply")
  }
  catch (error) {
    failure = error
  }
  finally {
    const cleanupErrors = []
    if (page) {
      try {
        await deadline(page.close(), "utility browser page close", 3000)
      }
      catch (error) {
        cleanupErrors.push(error)
      }
    }
    if (temporary) {
      try {
        rmSync(temporary, { recursive: true, force: true })
      }
      catch (error) {
        cleanupErrors.push(error)
      }
    }
    if (cleanupErrors.length)
      failure = failure ? new AggregateError([failure, ...cleanupErrors], failure.message) : new AggregateError(cleanupErrors, "utility browser cleanup failed")
  }
  if (failure)
    throw failure
}

async function runStandalone() {
  let browser
  let failure
  try {
    browser = await chromium.launch({
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-background-networking"],
      executablePath: chromeBinary(),
      headless: true,
      timeout: deadlineMs,
    })
    const version = browser.version()
    if (process.env.EXPECTED_CHROME_VERSION)
      assert.equal(version, process.env.EXPECTED_CHROME_VERSION, `expected Chrome ${process.env.EXPECTED_CHROME_VERSION}, received ${version}`)
    const context = await browser.newContext({ colorScheme: "light", reducedMotion: "reduce", viewport: { height: 844, width: 1280 } })
    await verifyUtilityComposition(context)
    console.log(`theme browser contract passed with Chrome ${version}`)
  }
  catch (error) {
    failure = error
  }
  finally {
    if (browser) {
      try {
        await deadline(browser.close(), "theme browser close", 3000)
      }
      catch (error) {
        failure = failure ? new AggregateError([failure, error], failure.message) : error
      }
    }
  }
  if (failure)
    throw failure
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await runStandalone()
