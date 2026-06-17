// src/metadata/registry.ts
var _pendingColumns = [];
function pushPendingColumn(col) {
  _pendingColumns.push(col);
}
function flushPendingColumns() {
  return _pendingColumns.splice(0);
}
var registry = /* @__PURE__ */ new Map();
function registerTable(ctor, meta) {
  const cols = flushPendingColumns();
  const entry = registry.get(ctor) ?? { ...meta, columns: /* @__PURE__ */ new Map(), primaryKey: "" };
  Object.assign(entry, meta);
  for (const col of cols) {
    entry.columns.set(col.propertyKey, col);
    if (col.kind === "primaryKey") entry.primaryKey = col.propertyKey;
  }
  registry.set(ctor, entry);
}
function getTableMeta(ctor) {
  return registry.get(ctor);
}
function getAllTableMeta() {
  return registry;
}

// src/decorators/DataverseTable.ts
function DataverseTable(logicalName, options) {
  return function(ctor, _context) {
    registerTable(ctor, {
      logicalName,
      pluralName: options?.pluralName ?? `${logicalName}s`,
      displayName: options?.displayName
    });
  };
}

// src/decorators/columns.ts
function propertyName(propertyKeyOrContext) {
  if (typeof propertyKeyOrContext === "string") return propertyKeyOrContext;
  return String(propertyKeyOrContext.name);
}
function PrimaryKey() {
  return function(_target, propertyKeyOrContext) {
    pushPendingColumn({ kind: "primaryKey", propertyKey: propertyName(propertyKeyOrContext) });
  };
}
function StringColumn(options) {
  return function(_target, propertyKeyOrContext) {
    pushPendingColumn({
      kind: "string",
      propertyKey: propertyName(propertyKeyOrContext),
      maxLength: options?.maxLength,
      required: options?.required,
      displayName: options?.displayName
    });
  };
}
function MultilineTextColumn(options) {
  return function(_target, propertyKeyOrContext) {
    pushPendingColumn({
      kind: "multilineText",
      propertyKey: propertyName(propertyKeyOrContext),
      maxLength: options?.maxLength,
      required: options?.required,
      displayName: options?.displayName
    });
  };
}
function IntegerColumn(options) {
  return function(_target, propertyKeyOrContext) {
    pushPendingColumn({
      kind: "integer",
      propertyKey: propertyName(propertyKeyOrContext),
      required: options?.required,
      displayName: options?.displayName
    });
  };
}
function DecimalColumn(options) {
  return function(_target, propertyKeyOrContext) {
    pushPendingColumn({
      kind: "decimal",
      propertyKey: propertyName(propertyKeyOrContext),
      required: options?.required,
      displayName: options?.displayName
    });
  };
}
function BooleanColumn(options) {
  return function(_target, propertyKeyOrContext) {
    pushPendingColumn({
      kind: "boolean",
      propertyKey: propertyName(propertyKeyOrContext),
      required: options?.required,
      displayName: options?.displayName
    });
  };
}
function DateTimeColumn(options) {
  return function(_target, propertyKeyOrContext) {
    pushPendingColumn({
      kind: "dateTime",
      propertyKey: propertyName(propertyKeyOrContext),
      required: options?.required,
      displayName: options?.displayName
    });
  };
}
function OptionSetColumn(options) {
  return function(_target, propertyKeyOrContext) {
    pushPendingColumn({
      kind: "optionSet",
      propertyKey: propertyName(propertyKeyOrContext),
      options: options.options,
      required: options?.required,
      displayName: options?.displayName
    });
  };
}
function LookupColumn(options) {
  return function(_target, propertyKeyOrContext) {
    pushPendingColumn({
      kind: "lookup",
      propertyKey: propertyName(propertyKeyOrContext),
      target: options.target,
      required: options?.required,
      displayName: options?.displayName
    });
  };
}
export {
  BooleanColumn,
  DataverseTable,
  DateTimeColumn,
  DecimalColumn,
  IntegerColumn,
  LookupColumn,
  MultilineTextColumn,
  OptionSetColumn,
  PrimaryKey,
  StringColumn,
  getAllTableMeta,
  getTableMeta
};
