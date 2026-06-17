# dataverse-orm

TypeORM-style decorator ORM for Power Apps Code Apps. Define your Dataverse tables in TypeScript, then let the CLI provision them and generate fully-typed service classes — no manual PAC CLI scaffolding required.

## Installation

```bash
npm install dataverse-orm
```

`tsconfig.json` must have legacy decorators enabled:

```json
{
  "compilerOptions": {
    "experimentalDecorators": true
  }
}
```

---

## Defining Entities

Create a file per table under `src/entities/`.

```ts
// src/entities/ProductEntity.ts
import {
  DataverseTable,
  PrimaryKey,
  StringColumn,
  MultilineTextColumn,
  IntegerColumn,
  DecimalColumn,
  BooleanColumn,
  DateTimeColumn,
  OptionSetColumn,
  LookupColumn,
} from 'dataverse-orm'

@DataverseTable('myapp_product', { displayName: 'Product' })
export class ProductEntity {
  @PrimaryKey()
  myapp_productid!: string

  @StringColumn({ displayName: 'Name', maxLength: 200, required: true })
  myapp_name!: string

  @MultilineTextColumn({ displayName: 'Description', maxLength: 2000 })
  myapp_description!: string

  @IntegerColumn({ displayName: 'Stock' })
  myapp_stock!: number

  @DecimalColumn({ displayName: 'Price' })
  myapp_price!: number

  @BooleanColumn({ displayName: 'Active' })
  myapp_isactive!: boolean

  @DateTimeColumn({ displayName: 'Launch Date' })
  myapp_launchdate!: string

  @OptionSetColumn({
    displayName: 'Status',
    options: { 1: 'Draft', 2: 'Published', 3: 'Discontinued' },
  })
  myapp_status!: number

  @LookupColumn({ target: 'myapp_category', displayName: 'Category' })
  myapp_categoryid!: string
}
```

### Decorator Reference

| Decorator | Dataverse Type | Key Options |
|---|---|---|
| `@DataverseTable(logicalName, opts)` | — | `displayName` |
| `@PrimaryKey()` | UniqueIdentifier | — |
| `@StringColumn(opts)` | String | `maxLength`, `required`, `displayName` |
| `@MultilineTextColumn(opts)` | Memo | `maxLength`, `required`, `displayName` |
| `@IntegerColumn(opts)` | Integer | `required`, `displayName` |
| `@DecimalColumn(opts)` | Decimal | `required`, `displayName` |
| `@BooleanColumn(opts)` | Boolean | `required`, `displayName` |
| `@DateTimeColumn(opts)` | DateTime | `required`, `displayName` |
| `@OptionSetColumn(opts)` | Picklist | `options: Record<number, string>`, `required` |
| `@LookupColumn(opts)` | Lookup | `target` (logical name of referenced table), `required` |

> **Naming convention**: Dataverse requires a publisher prefix on all custom names (e.g. `myapp_`). Use the same prefix consistently across all logical names in a project.

---

## CLI Commands

### `generate` — Generate types only (no Dataverse connection needed)

Reads entity files and writes typed model + service files into the output directory.

```bash
npx dataverse-orm generate \
  --entities "src/entities/**/*.ts" \
  --out src/generated \
  --datasources src/generated/dataSourcesInfo.ts
```

| Flag | Default | Description |
|---|---|---|
| `-e, --entities` | `src/entities/**/*.ts` | Glob pattern for entity files |
| `-o, --out` | `src/generated` | Output directory |
| `-d, --datasources` | `src/.power/schemas/appschemas/dataSourcesInfo.ts` | Path to `dataSourcesInfo.ts` to patch |

### `sync` — Provision tables in Dataverse, then generate types

Creates any missing tables and columns in your Dataverse environment, then runs `generate`. Safe to re-run — existing tables and columns are never dropped.

```bash
npx dataverse-orm sync \
  --url "https://your-org.crm5.dynamics.com" \
  --entities "src/entities/**/*.ts" \
  --out src/generated \
  --datasources src/generated/dataSourcesInfo.ts \
  --power-config power.config.json
```

| Flag | Default | Description |
|---|---|---|
| `-u, --url` | *(required)* | Dataverse org URL |
| `-t, --token` | — | Bearer token (overrides env vars) |
| `-e, --entities` | `src/entities/**/*.ts` | Glob pattern for entity files |
| `-o, --out` | `src/generated` | Output directory |
| `-d, --datasources` | `src/.power/schemas/appschemas/dataSourcesInfo.ts` | Path to `dataSourcesInfo.ts` to patch |
| `-p, --power-config` | `power.config.json` | Path to `power.config.json` to patch |

#### Authentication

The CLI resolves a bearer token in this order:

1. `--token <token>` flag
2. `DATAVERSE_TOKEN` environment variable
3. **Client credentials** (service principal) — set all three env vars:

```bash
DATAVERSE_TENANT_ID=<tenant-id>
DATAVERSE_CLIENT_ID=<app-id>
DATAVERSE_CLIENT_SECRET=<secret>
```

Store these in `.env.local` (gitignored) and load them before running:

```bash
export $(cat .env.local | xargs) && npx dataverse-orm sync --url "$DATAVERSE_ENVIRONMENT" ...
```

#### What sync does

- **New table**: creates the table with all columns and relationships
- **Existing table**: checks for missing columns and lookup relationships, adds them
- **Existing column**: skipped — column type changes must be done manually in Dataverse Studio to avoid data loss
- After provisioning, patches `dataSourcesInfo.ts` with real `tableId` values and updates `databaseReferences` in `power.config.json`

---

## Generated Output

Running either command produces files under `src/generated/`:

```
src/generated/
  dataSourcesInfo.ts          ← patched with real tableId after sync
  models/
    CommonModels.ts
    Myapp_ProductModel.ts     ← typed interfaces + option set const maps
  services/
    Myapp_ProductService.ts   ← static service with create/update/delete/get/getAll
```

### Using the generated service

```ts
import { Myapp_ProductService } from './generated/services/Myapp_ProductService'

// Get all products
const result = await Myapp_ProductService.getAll()
const products = result.data

// Get by ID
const { data: product } = await Myapp_ProductService.get('some-guid')

// Create
await Myapp_ProductService.create({
  myapp_name: 'Widget',
  myapp_price: 9.99,
  myapp_status: 1,
  statecode: 0,
})

// Update
await Myapp_ProductService.update('some-guid', { myapp_price: 12.99 })

// Delete
await Myapp_ProductService.delete('some-guid')
```

### Lookup writes and reads

```ts
// Write: use the nav-property odata.bind syntax
await Myapp_ProductService.create({
  myapp_name: 'Widget',
  'myapp_Category@odata.bind': `/myapp_categorys(category-guid)`,
  statecode: 0,
})

// Read: lookup value is exposed as _field_value
const categoryId = product._myapp_categoryid_value
```

---

## Recommended Project Setup

**`package.json` scripts:**

```json
{
  "scripts": {
    "sync": "dataverse-orm sync --url \"$DATAVERSE_ENVIRONMENT\" --entities \"src/entities/**/*.ts\" --out src/generated --datasources src/generated/dataSourcesInfo.ts --power-config power.config.json",
    "push": "npm run sync && npm run build && pac power-app push"
  }
}
```

**`.env.local`** (gitignored):

```
DATAVERSE_ENVIRONMENT=https://your-org.crm5.dynamics.com
DATAVERSE_TENANT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
DATAVERSE_CLIENT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
DATAVERSE_CLIENT_SECRET=your-secret
```

**Workflow:**

```bash
# First time or after adding/changing entities
export $(cat .env.local | xargs) && npm run push

# No entity changes — build and push only
npm run build && pac power-app push
```

---

## How Tables Are Ordered

When multiple entities reference each other via `@LookupColumn`, the CLI automatically resolves creation order using topological sort — referenced tables are always created before tables that look up to them.

---

## Limitations

- Column type changes are not applied automatically (drop and recreate manually if needed)
- Column renames are not detected — rename in Dataverse Studio separately
- Option set values can be added but existing values are not modified
