import { Command } from 'commander'
import * as path from 'path'
import { loadEntities } from '../loader.js'
import { writeModel } from '../codegen/model-writer.js'
import { writeService } from '../codegen/service-writer.js'
import { patchDataSourcesInfo } from '../codegen/datasources-writer.js'

export const generateCommand = new Command('generate')
  .description('Generate TypeScript model and service files from entity decorators')
  .option('-e, --entities <glob>', 'Glob pattern for entity files', 'src/entities/**/*.ts')
  .option('-o, --out <dir>', 'Output directory for generated files', 'src/generated')
  .option(
    '-d, --datasources <path>',
    'Path to dataSourcesInfo.ts to patch',
    'src/.power/schemas/appschemas/dataSourcesInfo.ts'
  )
  .action(async (opts: { entities: string; out: string; datasources: string }) => {
    console.log(`\nLoading entities from: ${opts.entities}`)
    const registry = await loadEntities(opts.entities)

    if (registry.size === 0) {
      console.error('No entities found. Make sure your entity files use @DataverseTable decorator.')
      process.exit(1)
    }

    const metas = Array.from(registry.values()).filter((m) => m.logicalName !== '')
    const outDir = path.resolve(opts.out)
    const datasourcesPath = path.resolve(opts.datasources)

    // Calculate relative path from services/ dir to dataSourcesInfo
    const servicesDir = path.join(outDir, 'services')
    const relPath = path.relative(servicesDir, datasourcesPath).replace(/\\/g, '/')
    const datasourcesRelPath = relPath.startsWith('.') ? relPath : `./${relPath}`

    console.log(`\nGenerating ${metas.length} entities into ${outDir}`)

    for (const meta of metas) {
      writeModel(meta, outDir)
      writeService(meta, outDir, datasourcesRelPath)
    }

    patchDataSourcesInfo(metas, datasourcesPath)

    console.log('\nDone.')
  })
