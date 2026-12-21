import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'

const options = {
  bundle: true,
  format: 'esm',
  target: 'es2023',
  outdir: 'dist',
  legalComments: 'linked',
  logLevel: 'info',
}
await build({ ...options, entryPoints: ['src/index.ts', 'src/author.ts'], packages: 'external' })
const { metafile } = await build({
  ...options,
  entryPoints: ['src/worker.ts'],
  minify: true,
  metafile: true,
  define: { 'process.env.NODE_ENV': '"production"' },
})

// The worker is self-contained. Ship the notices for its bundled packages.
const packages = new Set()
for (const path of Object.keys(metafile.inputs)) {
  const root = path.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)/)?.[1]
  if (root) packages.add(root)
}
const notices = await Promise.all(
  [...packages].map(async (root) => {
    const { name, version } = JSON.parse(await readFile(root + '/package.json', 'utf8'))
    return name + ' ' + version + '\n\n' + (await readFile(root + '/LICENSE', 'utf8'))
  }),
)
await writeFile('dist/THIRD_PARTY_NOTICES.txt', notices.sort().join('\n---\n\n'))
