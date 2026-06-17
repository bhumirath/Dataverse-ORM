import type { TableMeta } from '../../metadata/registry.js'
import * as fs from 'fs'
import * as path from 'path'

export function patchDataSourcesInfo(
  metas: TableMeta[],
  datasourcesPath: string,
  metadataIds?: Map<string, string>
): void {
  if (!fs.existsSync(datasourcesPath)) {
    console.warn(`  dataSourcesInfo not found at ${datasourcesPath}, skipping patch`)
    return
  }

  let content = fs.readFileSync(datasourcesPath, 'utf8')

  for (const meta of metas) {
    const metadataId = metadataIds?.get(meta.logicalName) ?? ''

    if (content.includes(`"${meta.pluralName}"`)) {
      // Entry exists — update tableId if we have a real value
      if (metadataId) {
        content = content.replace(
          new RegExp(`("${meta.pluralName}":\\s*\\{[^}]*"tableId":\\s*)"[^"]*"`),
          `$1"${metadataId}"`
        )
        console.log(`  dataSourcesInfo: updated tableId for ${meta.pluralName}`)
      } else {
        console.log(`  dataSourcesInfo: ${meta.pluralName} already present, skipping`)
      }
      continue
    }

    const entry = [
      `  "${meta.pluralName}": {`,
      `    "tableId": "${metadataId}",`,
      `    "version": "",`,
      `    "primaryKey": "${meta.primaryKey}",`,
      `    "dataSourceType": "Dataverse",`,
      `    "apis": {}`,
      `  },`,
    ].join('\n')

    content = content.replace(/(\nexport const dataSourcesInfo = \{)/, `$1\n${entry}`)

    if (!content.includes(meta.pluralName)) {
      content = content.replace(/^(\s*\})\s*$/m, `${entry}\n$1`)
    }

    console.log(`  dataSourcesInfo: added ${meta.pluralName}`)
  }

  fs.writeFileSync(datasourcesPath, content, 'utf8')
}

export function patchPowerConfig(
  metas: TableMeta[],
  metadataIds: Map<string, string>,
  powerConfigPath: string
): void {
  const resolved = path.resolve(powerConfigPath)
  if (!fs.existsSync(resolved)) {
    console.warn(`  power.config.json not found at ${resolved}, skipping`)
    return
  }

  const config = JSON.parse(fs.readFileSync(resolved, 'utf8'))
  if (!config.databaseReferences) config.databaseReferences = {}

  for (const meta of metas) {
    const metadataId = metadataIds.get(meta.logicalName) ?? ''
    config.databaseReferences[meta.pluralName] = {
      dataSourceType: 'DataVerse',
      tableId: metadataId,
      primaryKey: meta.primaryKey,
    }
    console.log(`  power.config.json: registered ${meta.pluralName}`)
  }

  fs.writeFileSync(resolved, JSON.stringify(config, null, 2) + '\n', 'utf8')
}
