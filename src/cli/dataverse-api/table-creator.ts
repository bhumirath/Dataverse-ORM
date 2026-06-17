import type { TableMeta } from '../../metadata/registry.js'
import { DataverseApiClient } from './client.js'
import { buildAttributePayload } from './attribute-factory.js'

function label(text: string) {
  return {
    '@odata.type': 'Microsoft.Dynamics.CRM.Label',
    LocalizedLabels: [
      {
        '@odata.type': 'Microsoft.Dynamics.CRM.LocalizedLabel',
        Label: text,
        LanguageCode: 1033,
      },
    ],
  }
}

function schemaName(logicalName: string): string {
  return logicalName
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('_')
}

export async function createTable(meta: TableMeta, client: DataverseApiClient): Promise<void> {
  const displayName = meta.displayName ?? schemaName(meta.logicalName).replace(/_/g, ' ')
  const displayCollectionName = displayName + 's'
  const entitySchema = schemaName(meta.logicalName)

  // Dataverse requires the primary name attribute to be included in the initial
  // EntityDefinitions POST — it cannot be added as a separate Attributes call later.
  // Convention: use the first @StringColumn as primary name, or fall back to `${logicalName}name`.
  const firstStringCol = Array.from(meta.columns.values()).find(
    (c): c is Extract<typeof c, { kind: 'string' }> => c.kind === 'string'
  )
  const primaryNameLogical = firstStringCol?.propertyKey ?? `${meta.logicalName}name`
  const primaryNameSchema = schemaName(primaryNameLogical)
  const primaryNameDisplay =
    firstStringCol && 'displayName' in firstStringCol && firstStringCol.displayName
      ? firstStringCol.displayName
      : primaryNameLogical

  const primaryNameAttribute = {
    '@odata.type': 'Microsoft.Dynamics.CRM.StringAttributeMetadata',
    IsPrimaryName: true,
    SchemaName: primaryNameSchema,
    LogicalName: primaryNameLogical,
    DisplayName: label(primaryNameDisplay),
    RequiredLevel: {
      '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
      Value: 'ApplicationRequired',
      CanBeChanged: true,
      ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
    },
    MaxLength:
      firstStringCol && 'maxLength' in firstStringCol ? (firstStringCol.maxLength ?? 100) : 100,
  }

  const entityDef = {
    '@odata.type': 'Microsoft.Dynamics.CRM.EntityMetadata',
    SchemaName: entitySchema,
    DisplayName: label(displayName),
    DisplayCollectionName: label(displayCollectionName),
    Description: label(`${displayName} entity created by dataverse-orm`),
    OwnershipType: 'UserOwned',
    IsActivity: false,
    HasActivities: false,
    HasNotes: false,
    PrimaryNameAttribute: primaryNameLogical,
    Attributes: [primaryNameAttribute],
  }

  console.log(`  Creating table: ${meta.logicalName}`)
  await client.post('/EntityDefinitions', entityDef)

  // Create non-lookup attributes (skip primaryKey and the primary name — already created above)
  for (const col of meta.columns.values()) {
    if (col.kind === 'primaryKey') continue
    if (col.propertyKey === primaryNameLogical) continue

    const payload = buildAttributePayload(col)
    if (!payload) continue

    console.log(`    Adding attribute: ${col.propertyKey} (${col.kind})`)
    await client.post(
      `/EntityDefinitions(LogicalName='${meta.logicalName}')/Attributes`,
      payload
    )
  }

  // Create lookup relationships
  for (const col of meta.columns.values()) {
    if (col.kind !== 'lookup') continue

    const relName = `${meta.logicalName}_${col.target}`
    const referencingSchema = schemaName(meta.logicalName)
    const referencedSchema = schemaName(col.target)

    console.log(`    Adding lookup relationship: ${col.propertyKey} → ${col.target}`)

    await client.post('/RelationshipDefinitions', {
      '@odata.type': 'Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata',
      SchemaName: relName,
      ReferencingEntity: meta.logicalName,
      ReferencedEntity: col.target,
      CascadeConfiguration: {
        '@odata.type': 'Microsoft.Dynamics.CRM.CascadeConfiguration',
        Assign: 'NoCascade',
        Delete: 'RemoveLink',
        Merge: 'NoCascade',
        Reparent: 'NoCascade',
        Share: 'NoCascade',
        Unshare: 'NoCascade',
      },
      AssociatedMenuConfiguration: {
        '@odata.type': 'Microsoft.Dynamics.CRM.AssociatedMenuConfiguration',
        Behavior: 'DoNotDisplay',
        Group: 'Details',
        Label: label(col.displayName ?? col.propertyKey),
        Order: null,
      },
      Lookup: {
        '@odata.type': 'Microsoft.Dynamics.CRM.LookupAttributeMetadata',
        SchemaName: schemaName(col.propertyKey),
        LogicalName: col.propertyKey,
        DisplayName: label(col.displayName ?? col.propertyKey),
        RequiredLevel: {
          '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
          Value: col.required ? 'ApplicationRequired' : 'None',
          CanBeChanged: true,
          ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
        },
      },
    })
  }
}

async function syncColumns(meta: TableMeta, client: DataverseApiClient): Promise<boolean> {
  const result = await client.get<{ value: { LogicalName: string }[] }>(
    `/EntityDefinitions(LogicalName='${meta.logicalName}')/Attributes?$select=LogicalName`
  )
  const existing = new Set((result?.value ?? []).map((a) => a.LogicalName))
  let anyAdded = false

  for (const col of meta.columns.values()) {
    if (col.kind === 'primaryKey') continue
    if (col.kind === 'lookup') continue
    if (existing.has(col.propertyKey)) continue

    const payload = buildAttributePayload(col)
    if (!payload) continue

    console.log(`    Adding missing attribute: ${col.propertyKey} (${col.kind})`)
    await client.post(`/EntityDefinitions(LogicalName='${meta.logicalName}')/Attributes`, payload)
    anyAdded = true
  }

  // Check for missing lookup relationships
  for (const col of meta.columns.values()) {
    if (col.kind !== 'lookup') continue
    const lookupLogical = `${col.propertyKey}`
    if (existing.has(lookupLogical)) continue

    const relName = `${meta.logicalName}_${col.target}`
    console.log(`    Adding missing lookup: ${col.propertyKey} → ${col.target}`)
    await client.post('/RelationshipDefinitions', {
      '@odata.type': 'Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata',
      SchemaName: relName,
      ReferencingEntity: meta.logicalName,
      ReferencedEntity: col.target,
      CascadeConfiguration: {
        '@odata.type': 'Microsoft.Dynamics.CRM.CascadeConfiguration',
        Assign: 'NoCascade',
        Delete: 'RemoveLink',
        Merge: 'NoCascade',
        Reparent: 'NoCascade',
        Share: 'NoCascade',
        Unshare: 'NoCascade',
      },
      AssociatedMenuConfiguration: {
        '@odata.type': 'Microsoft.Dynamics.CRM.AssociatedMenuConfiguration',
        Behavior: 'DoNotDisplay',
        Group: 'Details',
        Label: label(col.displayName ?? col.propertyKey),
        Order: null,
      },
      Lookup: {
        '@odata.type': 'Microsoft.Dynamics.CRM.LookupAttributeMetadata',
        SchemaName: schemaName(col.propertyKey),
        LogicalName: col.propertyKey,
        DisplayName: label(col.displayName ?? col.propertyKey),
        RequiredLevel: {
          '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
          Value: col.required ? 'ApplicationRequired' : 'None',
          CanBeChanged: true,
          ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
        },
      },
    })
    anyAdded = true
  }

  return anyAdded
}

export async function ensureTable(
  meta: TableMeta,
  client: DataverseApiClient
): Promise<{ created: boolean; metadataId: string }> {
  const existing = await client.getTableMetadataId(meta.logicalName)
  if (existing) {
    console.log(`  Table exists: ${meta.logicalName} — checking columns...`)
    await syncColumns(meta, client)
    return { created: false, metadataId: existing }
  }
  await createTable(meta, client)
  const metadataId = await client.getTableMetadataId(meta.logicalName)
  return { created: true, metadataId: metadataId! }
}
