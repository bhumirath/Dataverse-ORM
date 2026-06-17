import { Command } from 'commander'
import * as path from 'path'
import type { TableMeta } from '../../metadata/registry.js'
import { loadEntities } from '../loader.js'
import { writeModel } from '../codegen/model-writer.js'
import { writeService } from '../codegen/service-writer.js'
import { patchDataSourcesInfo, patchPowerConfig } from '../codegen/datasources-writer.js'
import { DataverseApiClient } from '../dataverse-api/client.js'
import { ensureTable } from '../dataverse-api/table-creator.js'
import { publishAll } from '../dataverse-api/publisher.js'

async function acquireTokenClientCredentials(orgUrl: string): Promise<string> {
  const tenantId = process.env.DATAVERSE_TENANT_ID
  const clientId = process.env.DATAVERSE_CLIENT_ID
  const clientSecret = process.env.DATAVERSE_CLIENT_SECRET

  if (!tenantId || !clientId || !clientSecret) {
    throw new Error(
      'Missing env vars for client credentials auth.\n' +
        'Set DATAVERSE_TENANT_ID, DATAVERSE_CLIENT_ID, DATAVERSE_CLIENT_SECRET'
    )
  }

  const scope = orgUrl.replace(/\/$/, '') + '/.default'
  const tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
    scope,
  })

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Token request failed (${res.status}): ${err}`)
  }

  const json = (await res.json()) as { access_token?: string; error_description?: string }
  if (!json.access_token) throw new Error(`No access_token in response: ${json.error_description}`)
  return json.access_token
}

async function resolveToken(flagToken?: string, orgUrl?: string): Promise<string> {
  if (flagToken) return flagToken
  if (process.env.DATAVERSE_TOKEN) return process.env.DATAVERSE_TOKEN

  if (!orgUrl) throw new Error('--url is required to perform authentication.')

  console.log('Acquiring token via client credentials (DATAVERSE_CLIENT_ID/SECRET)...')
  return acquireTokenClientCredentials(orgUrl)
}

function topoSort(metas: TableMeta[]): TableMeta[] {
  const byName = new Map(metas.map((m) => [m.logicalName, m]))
  const sorted: TableMeta[] = []
  const visited = new Set<string>()

  function visit(name: string) {
    if (visited.has(name)) return
    visited.add(name)
    const meta = byName.get(name)
    if (!meta) return
    for (const col of meta.columns.values()) {
      if (col.kind === 'lookup' && byName.has(col.target)) visit(col.target)
    }
    sorted.push(meta)
  }

  for (const meta of metas) visit(meta.logicalName)
  return sorted
}

export const syncCommand = new Command('sync')
  .description('Provision Dataverse tables from entity decorators, then generate TypeScript types')
  .option('-e, --entities <glob>', 'Glob pattern for entity files', 'src/entities/**/*.ts')
  .option('-u, --url <url>', 'Dataverse org URL (e.g. https://org.crm5.dynamics.com)')
  .option('-t, --token <token>', 'Bearer token for Dataverse Web API')
  .option('-o, --out <dir>', 'Output directory for generated files', 'src/generated')
  .option(
    '-d, --datasources <path>',
    'Path to dataSourcesInfo.ts to patch',
    'src/.power/schemas/appschemas/dataSourcesInfo.ts'
  )
  .option('-p, --power-config <path>', 'Path to power.config.json to patch', 'power.config.json')
  .action(
    async (opts: {
      entities: string
      url?: string
      token?: string
      out: string
      datasources: string
      powerConfig: string
    }) => {
      if (!opts.url) {
        console.error('Error: --url is required for sync command')
        process.exit(1)
      }

      const token = await resolveToken(opts.token, opts.url)
      const client = new DataverseApiClient(opts.url, token)

      console.log(`\nLoading entities from: ${opts.entities}`)
      const registry = await loadEntities(opts.entities)

      if (registry.size === 0) {
        console.error('No entities found.')
        process.exit(1)
      }

      const metas = topoSort(
        Array.from(registry.values()).filter((m) => m.logicalName !== '')
      )
      let anyCreated = false
      const metadataIds = new Map<string, string>()

      console.log(`\nSyncing ${metas.length} entities to ${opts.url} (order: ${metas.map((m) => m.logicalName).join(' → ')})`)
      for (const meta of metas) {
        const result = await ensureTable(meta, client)
        if (result.created) anyCreated = true
        metadataIds.set(meta.logicalName, result.metadataId)
        console.log(`  MetadataId for ${meta.logicalName}: ${result.metadataId}`)
      }

      if (anyCreated) {
        await publishAll(client)
      }

      // Generate TypeScript types
      const outDir = path.resolve(opts.out)
      const datasourcesPath = path.resolve(opts.datasources)
      const servicesDir = path.join(outDir, 'services')
      const relPath = path.relative(servicesDir, datasourcesPath).replace(/\\/g, '/')
      const datasourcesRelPath = relPath.startsWith('.') ? relPath : `./${relPath}`

      console.log(`\nGenerating TypeScript types into ${outDir}`)
      for (const meta of metas) {
        writeModel(meta, outDir)
        writeService(meta, outDir, datasourcesRelPath)
      }

      patchDataSourcesInfo(metas, datasourcesPath, metadataIds)
      patchPowerConfig(metas, metadataIds, opts.powerConfig)
      console.log('\nDone.')
    }
  )
