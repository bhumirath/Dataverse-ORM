import { pathToFileURL } from 'url'
import glob from 'fast-glob'
import type { TableMeta } from '../metadata/registry.js'

export async function loadEntities(pattern: string): Promise<Map<Function, TableMeta>> {
  const files = await glob(pattern, { absolute: true })

  if (files.length === 0) {
    console.warn(`No entity files found matching pattern: ${pattern}`)
    return new Map()
  }

  // Load all entity files. Decorators in those files will call pushPendingColumn /
  // registerTable from the 'dataverse-orm' package they import.
  for (const file of files) {
    await import(pathToFileURL(file).href)
  }

  // Import getAllTableMeta via a bare package specifier ('dataverse-orm') so Node.js
  // resolves it from the installed package — the same module instance that entity files
  // imported their decorators from. This ensures the registry is shared.
  // When bundled by tsup, bare specifier imports are left as external runtime imports.
  const pkg = await import('dataverse-orm')
  return (pkg as any).getAllTableMeta()
}
