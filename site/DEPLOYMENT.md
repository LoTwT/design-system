# Site Deployment

The showcase site is a static Nuxt 4 + `@nuxt/content` v3 build deployed with
Cloudflare Workers Static Assets.

## Worker Settings

- Worker name: `design-system`
- Custom domain: `design.ayingott.me`
- Assets directory: `site/.output/public`

The source of truth is `wrangler.jsonc`.

## Cloudflare Git Build Settings

- Root directory: repository root
- Build command: leave empty
- Deploy command: `npx wrangler deploy` or `pnpm wrangler deploy`
- Environment variable: `NODE_VERSION=24`
- Environment variable: `PNPM_VERSION=10.33.0`

`wrangler.jsonc` defines `build.command = "pnpm site:build"`, so Wrangler runs
the Nuxt static generate build and output contract checks before uploading
`site/.output/public`. Do not configure a separate Cloudflare Build command
unless the Workers Git UI explicitly requires one; keeping the build command in
`wrangler.jsonc` makes local deploys and Cloudflare deploys follow the same path.

Do not set `NITRO_PRESET` to a Cloudflare preset: `site/nuxt.config.ts` fails
closed unless `NITRO_PRESET` is unset or `static`, ensuring `@nuxt/content` v3
uses Node 24 native SQLite at build time rather than switching to D1.

## Local Verification

Run the complete repository gates before previewing or deploying:

```bash
pnpm check
CHROME_PATH=<chrome-binary> pnpm theme:browser
pnpm site:typecheck
pnpm site:build
CHROME_PATH=<chrome-binary> pnpm site:browser
```

## Local Preview and Deploy

```bash
pnpm site:cf-preview
pnpm site:deploy
```

Wrangler owns the deployment build through `wrangler.jsonc`; the preview and
deploy scripts do not run a separate prebuild.

`site:deploy` requires an authenticated Wrangler session or equivalent
Cloudflare API credentials in CI.
