import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const packageDir = dirname(dirname(fileURLToPath(import.meta.url)))

// Compile independent consumers: showcase CSS must not mask package fallbacks.
export async function verifyUtilityComposition(context) {
  const temporary = mkdtempSync(join(tmpdir(), "ayingott-utility-browser-"))
  const page = await context.newPage()
  await page.setViewportSize({ width: 1280, height: 800 })
  page.setDefaultTimeout(10000)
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
    reference.style.cssText = "outline: 2px solid Highlight; border: 3px solid ButtonText"
    document.body.append(reference)
    const style = getComputedStyle(reference)
    const colors = { outline: style.outlineColor, border: style.borderTopColor }
    reference.remove()
    return colors
  })
  try {
    const input = join(temporary, "input.css")
    const output = join(temporary, "output.css")
    const focuses = ["focus-ring", "focus-ring-inset", "focus-ring-on-accent", "md:focus-ring", "applied-focus"]
    const roleUtilities = ["shadow-card", "shadow-panel", "shadow-focus", "bg-black/disabled"]
    writeFileSync(input, `@import "${join(packageDir, "node_modules/tailwindcss/index.css")}" source(none);
@import "${join(packageDir, "src/index.css")}";
@source inline("${[...focuses, ...roleUtilities].join(" ")}");
.applied-focus { @apply focus-ring-inset; }
`)
    execFileSync("pnpm", ["exec", "tailwindcss", "-i", input, "-o", output], { cwd: packageDir, stdio: "pipe" })
    const css = readFileSync(output, "utf8")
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
    }
    if (failures.length)
      throw new AggregateError(failures, `${failures.length} utility composition checks failed`)
    console.log("package utility browser contract passed: Paper & Ink modes, contrast preferences, focus variants and @apply")
  }
  finally {
    await page.close()
    rmSync(temporary, { recursive: true, force: true })
  }
}
