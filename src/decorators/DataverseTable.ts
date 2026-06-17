import { registerTable } from '../metadata/registry.js'
import type { DataverseTableOptions } from './types.js'

// Works with both TypeScript legacy class decorators and stage 3 class decorators.
// The class decorator runs after all field decorators, so registerTable() can
// flush the pending column buffer that field decorators populated.
export function DataverseTable(logicalName: string, options?: DataverseTableOptions) {
  return function (ctor: Function, _context?: unknown) {
    registerTable(ctor, {
      logicalName,
      pluralName: options?.pluralName ?? `${logicalName}s`,
      displayName: options?.displayName,
    })
  }
}
