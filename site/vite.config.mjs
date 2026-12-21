import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
const page = (name) => fileURLToPath(new URL(name, import.meta.url))
export default defineConfig({
  base: './',
  build: { rolldownOptions: { input: { home: page('index.html'), docs: page('docs.html') } } },
})
