import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    external: ['@microsoft/power-apps'],
    esbuildOptions(options) {
      options.supported = { decorators: true }
    },
  },
  {
    entry: { 'cli/index': 'src/cli/index.ts' },
    format: ['esm'],
    external: ['@microsoft/power-apps', 'dataverse-orm'],
    noExternal: [],
  },
])
