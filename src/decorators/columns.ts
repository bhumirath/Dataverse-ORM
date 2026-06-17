import { pushPendingColumn } from '../metadata/registry.js'
import type {
  BaseColumnOptions,
  StringColumnOptions,
  MultilineTextColumnOptions,
  OptionSetColumnOptions,
  LookupColumnOptions,
} from './types.js'

// Column decorators push metadata to a pending buffer.
// The @DataverseTable class decorator (which runs after all field decorators)
// flushes the buffer and registers everything against the class constructor.
// This pattern works with both TypeScript legacy decorators and stage 3 decorators.

function propertyName(propertyKeyOrContext: string | { name: string | symbol }): string {
  if (typeof propertyKeyOrContext === 'string') return propertyKeyOrContext
  return String(propertyKeyOrContext.name)
}

export function PrimaryKey() {
  return function (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) {
    pushPendingColumn({ kind: 'primaryKey', propertyKey: propertyName(propertyKeyOrContext as any) })
  }
}

export function StringColumn(options?: StringColumnOptions) {
  return function (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) {
    pushPendingColumn({
      kind: 'string',
      propertyKey: propertyName(propertyKeyOrContext as any),
      maxLength: options?.maxLength,
      required: options?.required,
      displayName: options?.displayName,
    })
  }
}

export function MultilineTextColumn(options?: MultilineTextColumnOptions) {
  return function (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) {
    pushPendingColumn({
      kind: 'multilineText',
      propertyKey: propertyName(propertyKeyOrContext as any),
      maxLength: options?.maxLength,
      required: options?.required,
      displayName: options?.displayName,
    })
  }
}

export function IntegerColumn(options?: BaseColumnOptions) {
  return function (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) {
    pushPendingColumn({
      kind: 'integer',
      propertyKey: propertyName(propertyKeyOrContext as any),
      required: options?.required,
      displayName: options?.displayName,
    })
  }
}

export function DecimalColumn(options?: BaseColumnOptions) {
  return function (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) {
    pushPendingColumn({
      kind: 'decimal',
      propertyKey: propertyName(propertyKeyOrContext as any),
      required: options?.required,
      displayName: options?.displayName,
    })
  }
}

export function BooleanColumn(options?: BaseColumnOptions) {
  return function (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) {
    pushPendingColumn({
      kind: 'boolean',
      propertyKey: propertyName(propertyKeyOrContext as any),
      required: options?.required,
      displayName: options?.displayName,
    })
  }
}

export function DateTimeColumn(options?: BaseColumnOptions) {
  return function (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) {
    pushPendingColumn({
      kind: 'dateTime',
      propertyKey: propertyName(propertyKeyOrContext as any),
      required: options?.required,
      displayName: options?.displayName,
    })
  }
}

export function OptionSetColumn(options: OptionSetColumnOptions) {
  return function (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) {
    pushPendingColumn({
      kind: 'optionSet',
      propertyKey: propertyName(propertyKeyOrContext as any),
      options: options.options,
      required: options?.required,
      displayName: options?.displayName,
    })
  }
}

export function LookupColumn(options: LookupColumnOptions) {
  return function (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) {
    pushPendingColumn({
      kind: 'lookup',
      propertyKey: propertyName(propertyKeyOrContext as any),
      target: options.target,
      required: options?.required,
      displayName: options?.displayName,
    })
  }
}
