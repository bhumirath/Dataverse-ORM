interface DataverseTableOptions {
    displayName?: string;
    pluralName?: string;
}
interface BaseColumnOptions {
    displayName?: string;
    required?: boolean;
}
interface StringColumnOptions extends BaseColumnOptions {
    maxLength?: number;
}
interface MultilineTextColumnOptions extends BaseColumnOptions {
    maxLength?: number;
}
interface OptionSetColumnOptions extends BaseColumnOptions {
    options: Record<number, string>;
}
interface LookupColumnOptions extends BaseColumnOptions {
    target: string;
}

declare function DataverseTable(logicalName: string, options?: DataverseTableOptions): (ctor: Function, _context?: unknown) => void;

declare function PrimaryKey(): (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) => void;
declare function StringColumn(options?: StringColumnOptions): (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) => void;
declare function MultilineTextColumn(options?: MultilineTextColumnOptions): (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) => void;
declare function IntegerColumn(options?: BaseColumnOptions): (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) => void;
declare function DecimalColumn(options?: BaseColumnOptions): (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) => void;
declare function BooleanColumn(options?: BaseColumnOptions): (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) => void;
declare function DateTimeColumn(options?: BaseColumnOptions): (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) => void;
declare function OptionSetColumn(options: OptionSetColumnOptions): (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) => void;
declare function LookupColumn(options: LookupColumnOptions): (_target: unknown, propertyKeyOrContext: string | ClassFieldDecoratorContext) => void;

interface TableMeta {
    logicalName: string;
    pluralName: string;
    displayName?: string;
    primaryKey: string;
    columns: Map<string, ColumnMeta>;
}
type ColumnKind = 'primaryKey' | 'string' | 'multilineText' | 'integer' | 'decimal' | 'boolean' | 'dateTime' | 'optionSet' | 'lookup';
type ColumnMeta = {
    kind: 'primaryKey';
    propertyKey: string;
} | {
    kind: 'string';
    propertyKey: string;
    maxLength?: number;
    required?: boolean;
    displayName?: string;
} | {
    kind: 'multilineText';
    propertyKey: string;
    maxLength?: number;
    required?: boolean;
    displayName?: string;
} | {
    kind: 'integer';
    propertyKey: string;
    required?: boolean;
    displayName?: string;
} | {
    kind: 'decimal';
    propertyKey: string;
    required?: boolean;
    displayName?: string;
} | {
    kind: 'boolean';
    propertyKey: string;
    required?: boolean;
    displayName?: string;
} | {
    kind: 'dateTime';
    propertyKey: string;
    required?: boolean;
    displayName?: string;
} | {
    kind: 'optionSet';
    propertyKey: string;
    options: Record<number, string>;
    required?: boolean;
    displayName?: string;
} | {
    kind: 'lookup';
    propertyKey: string;
    target: string;
    required?: boolean;
    displayName?: string;
};
declare function getTableMeta(ctor: Function): TableMeta | undefined;
declare function getAllTableMeta(): Map<Function, TableMeta>;

export { type BaseColumnOptions, BooleanColumn, type ColumnKind, type ColumnMeta, DataverseTable, type DataverseTableOptions, DateTimeColumn, DecimalColumn, IntegerColumn, LookupColumn, type LookupColumnOptions, MultilineTextColumn, type MultilineTextColumnOptions, OptionSetColumn, type OptionSetColumnOptions, PrimaryKey, StringColumn, type StringColumnOptions, type TableMeta, getAllTableMeta, getTableMeta };
