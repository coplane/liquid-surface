import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { declarations } from '@coplane/liquid-surface/author'

// Load only trusted host catalogs. Each guest script has its own ambient globals.
await build({
  entryPoints: ['site/catalog.tsx', 'site/pricing.tsx'],
  outdir: 'site/dist',
  outExtension: { '.js': '.mjs' },
  jsx: 'automatic',
  format: 'esm',
  packages: 'external',
  bundle: true,
})
const { catalog } = await import('../site/dist/catalog.mjs')
const { pricing } = await import('../site/dist/pricing.mjs')
await writeFile('site/guest/catalog.d.ts', await declarations(catalog))
await writeFile('site/guest/pricing/catalog.d.ts', await declarations(pricing))

// The website offers a local tarball while the package is unpublished.
await mkdir('site/public', { recursive: true })
execFileSync('npm', ['pack', '--ignore-scripts', '--silent', '--pack-destination', 'site/public'])
