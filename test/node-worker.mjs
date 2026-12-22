import { parentPort } from 'node:worker_threads'

// Bridge Node's message port to the browser worker bundled with the package.
globalThis.self = { postMessage: (message) => parentPort.postMessage(message) }
await import('@coplane/liquid-surface/worker.js')
parentPort.on('message', (data) => self.onmessage({ data }))
