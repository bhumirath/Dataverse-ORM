import type { ColumnMeta } from '../../metadata/registry.js'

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

export function buildAttributePayload(col: ColumnMeta): object | null {
  const displayLabel = 'displayName' in col && col.displayName ? col.displayName : col.propertyKey

  switch (col.kind) {
    case 'primaryKey':
      return null // primary key is created automatically with the table

    case 'string':
      return {
        '@odata.type': 'Microsoft.Dynamics.CRM.StringAttributeMetadata',
        SchemaName: schemaName(col.propertyKey),
        LogicalName: col.propertyKey,
        DisplayName: label(displayLabel),
        RequiredLevel: {
          '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
          Value: col.required ? 'ApplicationRequired' : 'None',
          CanBeChanged: true,
          ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
        },
        MaxLength: col.maxLength ?? 100,
      }

    case 'multilineText':
      return {
        '@odata.type': 'Microsoft.Dynamics.CRM.MemoAttributeMetadata',
        SchemaName: schemaName(col.propertyKey),
        LogicalName: col.propertyKey,
        DisplayName: label(displayLabel),
        RequiredLevel: {
          '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
          Value: col.required ? 'ApplicationRequired' : 'None',
          CanBeChanged: true,
          ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
        },
        MaxLength: col.maxLength ?? 2000,
      }

    case 'integer':
      return {
        '@odata.type': 'Microsoft.Dynamics.CRM.IntegerAttributeMetadata',
        SchemaName: schemaName(col.propertyKey),
        LogicalName: col.propertyKey,
        DisplayName: label(displayLabel),
        RequiredLevel: {
          '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
          Value: col.required ? 'ApplicationRequired' : 'None',
          CanBeChanged: true,
          ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
        },
        Format: 'None',
        MinValue: -2147483648,
        MaxValue: 2147483647,
      }

    case 'decimal':
      return {
        '@odata.type': 'Microsoft.Dynamics.CRM.DecimalAttributeMetadata',
        SchemaName: schemaName(col.propertyKey),
        LogicalName: col.propertyKey,
        DisplayName: label(displayLabel),
        RequiredLevel: {
          '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
          Value: col.required ? 'ApplicationRequired' : 'None',
          CanBeChanged: true,
          ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
        },
        Precision: 2,
        MinValue: 0,
        MaxValue: 100000000000,
      }

    case 'boolean':
      return {
        '@odata.type': 'Microsoft.Dynamics.CRM.BooleanAttributeMetadata',
        SchemaName: schemaName(col.propertyKey),
        LogicalName: col.propertyKey,
        DisplayName: label(displayLabel),
        RequiredLevel: {
          '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
          Value: col.required ? 'ApplicationRequired' : 'None',
          CanBeChanged: true,
          ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
        },
        OptionSet: {
          '@odata.type': 'Microsoft.Dynamics.CRM.BooleanOptionSetMetadata',
          TrueOption: { Value: 1, Label: label('Yes') },
          FalseOption: { Value: 0, Label: label('No') },
        },
      }

    case 'dateTime':
      return {
        '@odata.type': 'Microsoft.Dynamics.CRM.DateTimeAttributeMetadata',
        SchemaName: schemaName(col.propertyKey),
        LogicalName: col.propertyKey,
        DisplayName: label(displayLabel),
        RequiredLevel: {
          '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
          Value: col.required ? 'ApplicationRequired' : 'None',
          CanBeChanged: true,
          ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
        },
        Format: 'DateAndTime',
        DateTimeBehavior: {
          '@odata.type': 'Microsoft.Dynamics.CRM.DateTimeBehavior',
          Value: 'UserLocal',
        },
      }

    case 'optionSet':
      return {
        '@odata.type': 'Microsoft.Dynamics.CRM.PicklistAttributeMetadata',
        SchemaName: schemaName(col.propertyKey),
        LogicalName: col.propertyKey,
        DisplayName: label(displayLabel),
        RequiredLevel: {
          '@odata.type': 'Microsoft.Dynamics.CRM.AttributeRequiredLevelManagedProperty',
          Value: col.required ? 'ApplicationRequired' : 'None',
          CanBeChanged: true,
          ManagedPropertyLogicalName: 'canmodifyrequirementlevelsettings',
        },
        OptionSet: {
          '@odata.type': 'Microsoft.Dynamics.CRM.OptionSetMetadata',
          IsGlobal: false,
          OptionSetType: 'Picklist',
          Options: Object.entries(col.options).map(([value, labelText]) => ({
            '@odata.type': 'Microsoft.Dynamics.CRM.OptionMetadata',
            Value: parseInt(value, 10),
            Label: label(labelText as string),
          })),
        },
      }

    case 'lookup':
      // Lookup attributes are created via RelationshipDefinitions, not Attributes
      return null
  }
}
