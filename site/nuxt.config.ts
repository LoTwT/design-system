import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { defineNuxtConfig } from "nuxt/config"

// @nuxt/content v3 switches its database adapter to D1 when NITRO_PRESET contains
// "cloudflare", which conflicts with pure static SSG output for Workers Static Assets.
if (process.env.NITRO_PRESET && process.env.NITRO_PRESET !== "static") {
  throw new Error(
    `NITRO_PRESET must be "static" or unset for static prerendering; received "${process.env.NITRO_PRESET}"`,
  )
}

const themeManifest = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "../packages/theme/package.json"), "utf8"),
) as { version: string }

const siteManifest = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "./package.json"), "utf8"),
) as { dependencies?: Record<string, string> }

const uiSdkVersion = siteManifest.dependencies?.["@ui-sdk/vue"] ?? "0.1.0-beta.26"

const prerenderRoutes = [
  "/",
  "/search.json",
  "/fonts",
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
]

const appearanceBootScript = "(function(){try{var s=localStorage.getItem('ayingott-appearance');var d=s==='dark'||(s!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();"

const themeSrcDir = resolve(import.meta.dirname, "../packages/theme/src")
const siteAssetsDir = resolve(import.meta.dirname, "./app/assets")
const toDevFsHref = (absPath: string) => `/_nuxt/@fs/${absPath.replaceAll("\\", "/").replace(/^\/+/, "")}`
const preloadFontPattern = /^(?:.*\/)?(?:source-sans-3-latin-wght-normal|paper-mono-latin-wght-normal)\.[^/]+\.woff2$/

export default defineNuxtConfig({
  compatibilityDate: "2026-09-14",
  ssr: true,
  devtools: { enabled: false },
  modules: [
    "@nuxt/content",
    (_options, nuxt) => {
      if (nuxt.options.dev) {
        // Keep @font-face stylesheets out of Vite's dev HMR JS graph so SSR <link>
        // elements are not removed and recreated on client hydration (double-FOUT).
        const headLinks = (nuxt.options.app.head.link ??= [])
        headLinks.push(
          {
            rel: "preload",
            as: "font",
            type: "font/woff2",
            crossorigin: "",
            tagPriority: "high",
            href: toDevFsHref(resolve(themeSrcDir, "fonts/source-sans-3-latin-wght-normal.woff2")),
          },
          {
            rel: "preload",
            as: "font",
            type: "font/woff2",
            crossorigin: "",
            tagPriority: "high",
            href: toDevFsHref(resolve(themeSrcDir, "fonts/paper-mono-latin-wght-normal.woff2")),
          },
          {
            rel: "stylesheet",
            tagPriority: "high",
            href: toDevFsHref(resolve(themeSrcDir, "fonts.css")),
          },
          {
            rel: "stylesheet",
            tagPriority: "high",
            href: toDevFsHref(resolve(siteAssetsDir, "font-fallbacks.css")),
          },
        )
      }
      else {
        nuxt.options.css.unshift("@ayingott/theme/fonts.css", "~/assets/font-fallbacks.css")
      }
    },
  ],
  css: ["~/assets/main.css"],
  hooks: {
    "build:manifest"(manifest) {
      for (const entry of Object.values(manifest)) {
        if (entry.file && preloadFontPattern.test(entry.file)) {
          entry.preload = true
          entry.prefetch = false
        }
      }
    },
  },
  runtimeConfig: {
    public: {
      themeVersion: themeManifest.version,
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: "en" },
      title: "Ayingott Design System",
      meta: [
        {
          name: "description",
          content: "Framework-agnostic, CSS-first design tokens for Tailwind v4.",
        },
      ],
      link: [
        {
          rel: "icon",
          type: "image/svg+xml",
          href: "/lo.svg",
          media: "(prefers-color-scheme: light)",
        },
        {
          rel: "icon",
          type: "image/svg+xml",
          href: "/lo-white.svg",
          media: "(prefers-color-scheme: dark)",
        },
      ],
      script: [
        {
          key: "appearance-boot",
          tagPriority: "critical",
          innerHTML: appearanceBootScript,
        },
      ],
    },
  },
  content: {
    experimental: {
      sqliteConnector: "native",
    },
    build: {
      markdown: {
        // Highlighting is handled uniformly at build/render time in ProsePre.vue via
        // Shiki CSS variables (--color-syntax-*) so MDC never injects inline <style> tags.
        highlight: false,
      },
    },
  },
  nitro: {
    preset: "static",
    prerender: {
      routes: prerenderRoutes,
      autoSubfolderIndex: false,
      failOnError: true,
    },
  },
  features: {
    inlineStyles: false,
  },
  experimental: {
    prerenderErrorPages: true,
  },
  vite: {
    define: {
      __UI_SDK_VERSION__: JSON.stringify(uiSdkVersion),
    },
    plugins: [
      tailwindcss(),
      {
        name: "ayingott-dev-font-cache",
        apply: "serve",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url && /\.woff2(?:$|\?)/.test(req.url)) {
              const origSetHeader = res.setHeader.bind(res)
              res.setHeader = ((name: string, value: number | string | readonly string[]) => {
                if (name.toLowerCase() === "cache-control")
                  return origSetHeader(name, "public, max-age=3600")
                return origSetHeader(name, value)
              }) as typeof res.setHeader
              origSetHeader("Cache-Control", "public, max-age=3600")
            }
            next()
          })
        },
      },
    ],
  },
})
