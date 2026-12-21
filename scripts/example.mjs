import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { declarations } from 'psychoui/author'

// Load only trusted host catalogs. Each guest script has its own ambient globals.
await build({
  entryPoints: ['example/catalog.tsx', 'example/pricing.tsx'],
  outdir: 'example/dist',
  outExtension: { '.js': '.mjs' },
  jsx: 'automatic',
  format: 'esm',
  packages: 'external',
  bundle: true,
})
const { catalog } = await import('../example/dist/catalog.mjs')
const { pricing } = await import('../example/dist/pricing.mjs')
await writeFile('example/guest/catalog.d.ts', await declarations(catalog))
await writeFile('example/guest/pricing/catalog.d.ts', await declarations(pricing))

// The website offers a local tarball while the package is unpublished.
await mkdir('example/public', { recursive: true })
execFileSync('npm', [
  'pack',
  '--ignore-scripts',
  '--silent',
  '--pack-destination',
  'example/public',
])
