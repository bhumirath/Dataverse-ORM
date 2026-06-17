"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var src_exports = {};
__export(src_exports, {
  BooleanColumn: () => BooleanColumn,
  DataverseTable: () => DataverseTable,
  DateTimeColumn: () => DateTimeColumn,
  DecimalColumn: () => DecimalColumn,
  IntegerColumn: () => IntegerColumn,
  LookupColumn: () => LookupColumn,
  MultilineTextColumn: () => MultilineTextColumn,
  OptionSetColumn: () => OptionSetColumn,
  PrimaryKey: () => PrimaryKey,
  StringColumn: () => StringColumn,
  getAllTableMeta: () => getAllTableMeta,
  getTableMeta: () => getTableMeta
});
module.exports = __toCommonJS(src_exports);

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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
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
});
