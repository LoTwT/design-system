import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { defineConfig } from 'bumpp'

export default defineConfig({
  files: [
    'package.json',
    'packages/theme/package.json',
  ],
  commit: true,
  tag: true,
  push: false,
  install: false,
  recursive: false,
  noGitCheck: false,
  execute: (operation) => {
    execFileSync('pnpm', ['changelog'], {
      cwd: operation.options.cwd,
      stdio: 'inherit',
    })

    operation.update({
      updatedFiles: [
        ...operation.state.updatedFiles,
        resolve(operation.options.cwd, 'CHANGELOG.md'),
      ],
    })
  },
})
