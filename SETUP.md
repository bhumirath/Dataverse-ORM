# Getting Started with dataverse-orm

This guide walks through setting up a new Power Apps Code App project that uses `dataverse-orm` to define and provision Dataverse tables.

---

## Prerequisites

Before you start, make sure you have the following installed:

| Tool | Install |
|---|---|
| Node.js 20+ | https://nodejs.org |
| PAC CLI | `npm install -g @microsoft/powerplatform-cli` |
| TypeScript | Included via devDependencies |

You also need:
- A **Power Platform environment** (dev/sandbox recommended)
- A **Service Principal** (App Registration in Azure AD) with Dataverse access — see [Create a Service Principal](#create-a-service-principal) below

---

## Step 1 — Create a Power Apps Code App

If you don't have a project yet, scaffold one with PAC CLI:

```bash
pac code-app init --name my-app
cd my-app
npm install
```

---

## Step 2 — Install dataverse-orm

Install directly from GitHub:

```bash
npm install github:bhumirath/Dataverse-ORM
```

npm will automatically build the package after installation (`prepare` script runs `tsup`). This requires Node.js and the package's own devDependencies, so it may take a moment the first time.

---

## Step 3 — Configure TypeScript

Open `tsconfig.json` (or `tsconfig.app.json`) and enable legacy decorators:

```json
{
  "compilerOptions": {
    "experimentalDecorators": true
  }
}
```

---

## Step 4 — Create a Service Principal

The CLI uses client credentials to authenticate with Dataverse — no browser or MFA required.

1. Go to [Azure Portal](https://portal.azure.com) → **Azure Active Directory** → **App registrations** → **New registration**
2. Name it (e.g. `dataverse-orm-cli`), click **Register**
3. Note the **Application (client) ID** and **Directory (tenant) ID**
4. Go to **Certificates & secrets** → **New client secret** → note the secret **Value**
5. Go to [Power Platform Admin Center](https://admin.powerplatform.microsoft.com) → your environment → **Settings** → **Users + permissions** → **Application users**
6. Click **New app user** → add your App Registration → assign the **System Administrator** role

---

## Step 5 — Set Up Environment Variables

Create a `.env.local` file in your project root (never commit this file):

```
DATAVERSE_ENVIRONMENT=https://your-org.crm5.dynamics.com
DATAVERSE_TENANT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
DATAVERSE_CLIENT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
DATAVERSE_CLIENT_SECRET=your-client-secret
```

Add `.env.local` to your `.gitignore`:

```
.env.local
```

---

## Step 6 — Add npm Scripts

Add these scripts to your `package.json`:

```json
{
  "scripts": {
    "sync": "dataverse-orm sync --url \"$DATAVERSE_ENVIRONMENT\" --entities \"src/entities/**/*.ts\" --out src/generated --datasources src/generated/dataSourcesInfo.ts --power-config power.config.json",
    "push": "npm run sync && npm run build && pac power-app push"
  }
}
```

---

## Step 7 — Define Your Entities

Create entity files under `src/entities/`. Each file maps to one Dataverse table.

**Naming rule:** all logical names must start with your publisher prefix (e.g. `myapp_`).

```ts
// src/entities/OrderEntity.ts
import {
  DataverseTable,
  PrimaryKey,
  StringColumn,
  DecimalColumn,
  OptionSetColumn,
  LookupColumn,
} from 'dataverse-orm'

@DataverseTable('myapp_order', { displayName: 'Order' })
export class OrderEntity {
  @PrimaryKey()
  myapp_orderid!: string

  @StringColumn({ displayName: 'Order Number', maxLength: 50, required: true })
  myapp_ordernumber!: string

  @DecimalColumn({ displayName: 'Total Amount' })
  myapp_totalamount!: number

  @OptionSetColumn({
    displayName: 'Status',
    options: { 1: 'Draft', 2: 'Confirmed', 3: 'Shipped', 4: 'Cancelled' },
  })
  myapp_status!: number

  @LookupColumn({ target: 'myapp_customer', displayName: 'Customer' })
  myapp_customerid!: string
}
```

If one entity looks up to another (like `myapp_order` → `myapp_customer`), define **both** entity files. The CLI handles creation order automatically.

See [README.md](./README.md) for the full decorator reference.

---

## Step 8 — Run Your First Sync

Load env vars and run:

```bash
export $(cat .env.local | xargs) && npm run sync
```

The CLI will:

1. Connect to your Dataverse environment using the service principal
2. Create any tables that don't exist yet
3. Add any missing columns to existing tables
4. Write real `tableId` values into `src/generated/dataSourcesInfo.ts`
5. Update `databaseReferences` in `power.config.json`
6. Generate typed model and service files in `src/generated/`

Example output:

```
Acquiring token via client credentials (DATAVERSE_CLIENT_ID/SECRET)...

Loading entities from: src/entities/**/*.ts

Syncing 2 entities to https://your-org.crm5.dynamics.com (order: myapp_customer → myapp_order)
  Creating table: myapp_customer
    Adding attribute: myapp_email (string)
  MetadataId for myapp_customer: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  Creating table: myapp_order
    Adding attribute: myapp_ordernumber (string)
    Adding attribute: myapp_totalamount (decimal)
    Adding attribute: myapp_status (optionSet)
    Adding lookup relationship: myapp_customerid → myapp_customer
  MetadataId for myapp_order: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx

Generating TypeScript types into src/generated
Done.
```

---

## Step 9 — Use the Generated Services

Import the generated service in your app code:

```ts
import { Myapp_OrderService } from './generated/services/Myapp_OrderService'

// Fetch all orders
const { data: orders } = await Myapp_OrderService.getAll()

// Create an order
await Myapp_OrderService.create({
  myapp_ordernumber: 'ORD-001',
  myapp_totalamount: 1500,
  myapp_status: 1,
  'myapp_Customer@odata.bind': `/myapp_customers(customer-guid)`,
  statecode: 0,
})

// Update status
await Myapp_OrderService.update('order-guid', { myapp_status: 2 })
```

---

## Step 10 — Deploy to Power Apps

Once everything is working locally, deploy with one command:

```bash
export $(cat .env.local | xargs) && npm run push
```

This runs `sync → build → pac power-app push` in sequence.

---

## Daily Workflow

| Situation | Command |
|---|---|
| Added a new entity or column | `export $(cat .env.local | xargs) && npm run push` |
| No entity changes, just code | `npm run build && pac power-app push` |
| Sync only (no deploy) | `export $(cat .env.local | xargs) && npm run sync` |

---

## Troubleshooting

**`experimentalDecorators` error**
→ Add `"experimentalDecorators": true` to `tsconfig.json`

**`No entities found`**
→ Check that entity files match the glob pattern `src/entities/**/*.ts` and each class uses `@DataverseTable`

**`Token request failed (401)`**
→ Check that the service principal has been added as an Application User in Power Platform Admin Center with the System Administrator role

**`Could not find an entity` when creating a relationship**
→ The referenced table doesn't exist yet. Make sure you have an entity file for it — the CLI will create it first automatically

**`dist/` not found after install**
→ Run `npm run build` manually inside the package directory, or ensure your Node.js version is 20+
