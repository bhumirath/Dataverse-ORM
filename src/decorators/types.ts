export interface DataverseTableOptions {
  displayName?: string
  pluralName?: string
}

export interface BaseColumnOptions {
  displayName?: string
  required?: boolean
}

export interface StringColumnOptions extends BaseColumnOptions {
  maxLength?: number
}

export interface MultilineTextColumnOptions extends BaseColumnOptions {
  maxLength?: number
}

export interface OptionSetColumnOptions extends BaseColumnOptions {
  options: Record<number, string>
}

export interface LookupColumnOptions extends BaseColumnOptions {
  target: string
}
