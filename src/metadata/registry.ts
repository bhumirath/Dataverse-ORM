export interface TableMeta {
  logicalName: string
  pluralName: string
  displayName?: string
  primaryKey: string
  columns: Map<string, ColumnMeta>
}

export type ColumnKind =
  | 'primaryKey'
  | 'string'
  | 'multilineText'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'dateTime'
  | 'optionSet'
  | 'lookup'

export type ColumnMeta =
  | { kind: 'primaryKey'; propertyKey: string }
  | { kind: 'string'; propertyKey: string; maxLength?: number; required?: boolean; displayName?: string }
  | { kind: 'multilineText'; propertyKey: string; maxLength?: number; required?: boolean; displayName?: string }
  | { kind: 'integer'; propertyKey: string; required?: boolean; displayName?: string }
  | { kind: 'decimal'; propertyKey: string; required?: boolean; displayName?: string }
  | { kind: 'boolean'; propertyKey: string; required?: boolean; displayName?: string }
  | { kind: 'dateTime'; propertyKey: string; required?: boolean; displayName?: string }
  | { kind: 'optionSet'; propertyKey: string; options: Record<number, string>; required?: boolean; displayName?: string }
  | { kind: 'lookup'; propertyKey: string; target: string; required?: boolean; displayName?: string }

// Pending columns buffer — field decorators push here, class decorator picks up.
// Works with both TypeScript legacy decorators and stage 3 decorators because
// all field decorators for a class run before the class decorator.
const _pendingColumns: ColumnMeta[] = []

export function pushPendingColumn(col: ColumnMeta): void {
  _pendingColumns.push(col)
}

export function flushPendingColumns(): ColumnMeta[] {
  return _pendingColumns.splice(0)
}

const registry = new Map<Function, TableMeta>()

export function registerTable(ctor: Function, meta: Omit<TableMeta, 'columns' | 'primaryKey'>): void {
  const cols = flushPendingColumns()
  const entry = registry.get(ctor) ?? { ...meta, columns: new Map<string, ColumnMeta>(), primaryKey: '' }
  Object.assign(entry, meta)

  for (const col of cols) {
    entry.columns.set(col.propertyKey, col)
    if (col.kind === 'primaryKey') entry.primaryKey = col.propertyKey
  }

  registry.set(ctor, entry)
}

export function getTableMeta(ctor: Function): TableMeta | undefined {
  return registry.get(ctor)
}

export function getAllTableMeta(): Map<Function, TableMeta> {
  return registry
}
