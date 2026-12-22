import { execFileSync } from 'node:child_process'
import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const tsc = fileURLToPath(import.meta.resolve('typescript/bin/tsc'))
await rm(new URL('../dist/', import.meta.url), { recursive: true, force: true })
execFileSync(process.execPath, [tsc, '-p', 'tsconfig.build.json'], { stdio: 'inherit' })

const { metafile } = await build({
  bundle: true,
  format: 'esm',
  target: 'es2023',
  outdir: 'dist',
  legalComments: 'linked',
  logLevel: 'info',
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
    const license = (await readdir(root)).find((file) => /^licen[cs]e(?:\.(txt|md))?$/i.test(file))
    if (!license) throw new Error('Missing license for ' + name)
    return name + ' ' + version + '\n\n' + (await readFile(root + '/' + license, 'utf8'))
  }),
)
await writeFile('dist/THIRD_PARTY_NOTICES.txt', notices.sort().join('\n---\n\n'))
