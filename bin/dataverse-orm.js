#!/usr/bin/env node
// Wraps the CLI with tsx so entity .ts files are transpiled at import time.
// Uses the tsx bundled with dataverse-orm — consumers don't need to install tsx.
import { fileURLToPath } from 'url'
import { resolve, dirname } from 'path'
import { spawnSync } from 'child_process'
import { createRequire } from 'module'

const __filename = fileURLToPath(import.meta.url)
const __dir = dirname(__filename)
const cliPath = resolve(__dir, '../dist/cli/index.js')

// Resolve tsx from this package's own node_modules so consumers don't need to install it
const req = createRequire(import.meta.url)
const tsxEsmPath = req.resolve('tsx/esm')

const result = spawnSync(
  process.execPath,
  ['--import', tsxEsmPath, cliPath, ...process.argv.slice(2)],
  { stdio: 'inherit' }
)
process.exit(result.status ?? 0)
