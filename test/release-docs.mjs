import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)))
const nodeVersion = readFileSync(join(rootDir, ".node-version"), "utf8").trim()
const ciWorkflow = readFileSync(join(rootDir, ".github/workflows/ci.yml"), "utf8")
const releaseWorkflow = readFileSync(join(rootDir, ".github/workflows/release.yml"), "utf8")

function expect(condition, message) {
  if (!condition)
    throw new Error(message)
}

expect(/^\d+$/.test(nodeVersion), `.node-version must contain a single major version number, got: ${JSON.stringify(nodeVersion)}`)

const pinnedActionPattern = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_./-]+)?@[0-9a-f]{40}(?:\s+#.*)?$/
for (const [name, content] of [
  [".github/workflows/ci.yml", ciWorkflow],
  [".github/workflows/release.yml", releaseWorkflow],
]) {
  const usesMatches = [...content.matchAll(/^\s*(?:-\s*)?uses:\s*(.+)$/gm)]
  expect(usesMatches.length > 0, `${name} must declare at least one action via uses:`)
  for (const [, rawTarget] of usesMatches) {
    const target = rawTarget.trim()
    expect(pinnedActionPattern.test(target), `${name} action must be pinned to a 40-char commit SHA: ${target}`)
  }

  const setupNodeCount = [...content.matchAll(/uses:\s*actions\/setup-node@/g)].length
  const nodeVersionMatches = [...content.matchAll(/^\s*node-version:\s*([^\s#]+)/gm)]
  expect(setupNodeCount > 0, `${name} must configure actions/setup-node`)
  expect(
    nodeVersionMatches.length === setupNodeCount,
    `${name} setup-node steps (${setupNodeCount}) must each declare node-version (found ${nodeVersionMatches.length})`,
  )
  for (const [, version] of nodeVersionMatches) {
    expect(
      version.replace(/^['"]|['"]$/g, "") === nodeVersion,
      `${name} node-version (${version}) must match .node-version (${nodeVersion})`,
    )
  }

  expect(content.includes("run: pnpm theme:browser"), `${name} must run pnpm theme:browser`)
  for (const step of ["pnpm theme:browser", "pnpm site:browser"]) {
    const escapedStep = step.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const stepPattern = new RegExp(`- run: ${escapedStep}\\n\\s+env:\\n\\s+CHROME_PATH: \\$\\{\\{ steps\\.setup-chrome\\.outputs\\.chrome-path \\}\\}\\n\\s+EXPECTED_CHROME_VERSION: [^\\s#]+`)
    expect(stepPattern.test(content), `${name} step "${step}" must pass CHROME_PATH and EXPECTED_CHROME_VERSION`)
  }
}

const ciChromeVersions = [
  ...[...ciWorkflow.matchAll(/^\s*chrome-version:\s*([^\s#]+)/gm)].map(([, v]) => v),
  ...[...ciWorkflow.matchAll(/^\s*EXPECTED_CHROME_VERSION:\s*([^\s#]+)/gm)].map(([, v]) => v),
]
const releaseChromeVersions = [
  ...[...releaseWorkflow.matchAll(/^\s*chrome-version:\s*([^\s#]+)/gm)].map(([, v]) => v),
  ...[...releaseWorkflow.matchAll(/^\s*EXPECTED_CHROME_VERSION:\s*([^\s#]+)/gm)].map(([, v]) => v),
]
expect(ciChromeVersions.length >= 3, "ci.yml must pin chrome-version and EXPECTED_CHROME_VERSION for theme:browser and site:browser")
expect(releaseChromeVersions.length >= 3, "release.yml must pin chrome-version and EXPECTED_CHROME_VERSION for theme:browser and site:browser")
const allChromeVersions = new Set([...ciChromeVersions, ...releaseChromeVersions])
expect(
  allChromeVersions.size === 1,
  `ci.yml and release.yml must share one chrome-version, found: ${[...allChromeVersions].join(", ")}`,
)

const uploadArtifactMatches = [...releaseWorkflow.matchAll(/uses:\s*actions\/upload-artifact@([0-9a-f]{40})\b/g)]
const downloadArtifactMatches = [...releaseWorkflow.matchAll(/uses:\s*actions\/download-artifact@([0-9a-f]{40})\b/g)]
expect(uploadArtifactMatches.length === 1, `release.yml must pin 1 upload-artifact SHA, found ${uploadArtifactMatches.length}`)
expect(downloadArtifactMatches.length === 2, `release.yml must pin 2 download-artifact SHAs, found ${downloadArtifactMatches.length}`)
expect(
  new Set(downloadArtifactMatches.map(([, sha]) => sha)).size === 1,
  "release.yml download-artifact steps must share the same pinned SHA",
)

expect(
  !releaseWorkflow.includes("require('./node_modules/tailwindcss/package.json')"),
  "release.yml must resolve tailwindcss from packages/theme/package.json instead of root node_modules",
)
expect(
  releaseWorkflow.includes("createRequire(resolve('packages/theme/package.json'))('tailwindcss/package.json').version"),
  "release.yml must anchor Tailwind version resolution to packages/theme/package.json",
)
const resolvedTailwindVersion = createRequire(resolve(rootDir, "packages/theme/package.json"))("tailwindcss/package.json").version
expect(
  /^\d+\.\d+\.\d+$/.test(resolvedTailwindVersion),
  `Resolved theme tailwindcss version must be exact semver, got: ${resolvedTailwindVersion}`,
)

const registrySmokeSource = releaseWorkflow.split("\n  registry-smoke:\n")[1]
expect(registrySmokeSource, "release.yml must define a registry-smoke job")
expect(
  !/tailwindcss@\d+\./.test(registrySmokeSource) && !/@tailwindcss\/cli@\d+\./.test(registrySmokeSource),
  "release.yml registry-smoke must not hardcode Tailwind versions",
)
expect(
  registrySmokeSource.includes("needs.validate.outputs.tailwind_version"),
  "release.yml registry-smoke must consume needs.validate.outputs.tailwind_version",
)

expect(
  releaseWorkflow.includes('npm publish "./${TARBALLS[0]}" --access public --tag "$NPM_TAG" --ignore-scripts'),
  "Release publish must pass an explicit local tarball path to npm",
)

// Execute each consuming job's actual integrity step against intact and
// corrupted artifacts, so removing the check cannot leave this verifier green.
for (const job of ["publish", "github-release"]) {
  const jobSource = releaseWorkflow.split(`\n  ${job}:\n`)[1]?.split(/\n  [\w-]+:\n/)[0]
  const integrityStep = jobSource?.match(/      - name: Verify artifact integrity\n        shell: bash\n        run: \|\n((?: {10}[^\n]*\n)+)/)?.[1]
  expect(integrityStep, `${job} must verify artifact integrity before consuming it`)
  const fixture = mkdtempSync(join(tmpdir(), "release-integrity-"))
  const artifact = join(fixture, "release-artifact")
  const files = { "theme.tgz": "validated package", "release-notes.md": "validated notes" }
  try {
    mkdirSync(artifact)
    // macOS ships shasum rather than GNU sha256sum; both accept this step's
    // --check manifest format. Keep the workflow command itself unchanged.
    const env = { ...process.env }
    if (spawnSync("sha256sum", ["--version"]).error?.code === "ENOENT") {
      const bin = join(fixture, "bin")
      mkdirSync(bin)
      writeFileSync(join(bin, "sha256sum"), '#!/bin/sh\nexec shasum -a 256 "$@"\n', { mode: 0o755 })
      env.PATH = `${bin}:${env.PATH}`
    }
    for (const [file, content] of Object.entries(files))
      writeFileSync(join(artifact, file), content)
    writeFileSync(join(artifact, "SHA256SUMS"), Object.entries(files)
      .map(([file, content]) => `${createHash("sha256").update(content).digest("hex")}  ./${file}\n`).join(""))
    const verify = () => spawnSync("bash", ["-c", integrityStep], { cwd: fixture, env, encoding: "utf8" })
    const intact = verify()
    expect(intact.status === 0, `${job} intact artifact verification failed: ${intact.stderr}`)
    for (const [file, content] of Object.entries(files)) {
      writeFileSync(join(artifact, file), "corrupted")
      expect(verify().status !== 0, `${job} must reject a corrupted ${file}`)
      writeFileSync(join(artifact, file), content)
    }
    rmSync(join(artifact, "SHA256SUMS"))
    expect(verify().status !== 0, `${job} must reject a missing checksum manifest`)
  }
  finally {
    rmSync(fixture, { force: true, recursive: true })
  }
}

console.log("release artifact integrity contract passed")
