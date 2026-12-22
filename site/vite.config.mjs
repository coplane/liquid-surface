import { appendFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
const page = (name) => fileURLToPath(new URL(name, import.meta.url))
export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'site-notices',
      apply: 'build',
      async writeBundle() {
        // Vite only collects licenses from the modules it bundles itself.
        const sources = [
          '../LICENSE',
          '../dist/THIRD_PARTY_NOTICES.txt',
          ...['geist-mono', 'inter', 'newsreader'].map(
            (font) => '../node_modules/@fontsource-variable/' + font + '/LICENSE',
          ),
        ]
        const notices = await Promise.all(sources.map((file) => readFile(page(file), 'utf8')))
        await appendFile(page('dist/licenses.txt'), '\n\n' + notices.join('\n\n'))
      },
    },
  ],
  build: {
    license: { fileName: 'licenses.txt' },
    rolldownOptions: { input: { home: page('index.html'), docs: page('docs.html') } },
  },
})
