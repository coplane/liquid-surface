import { limits, type Message, type Request, type Response } from './protocol.js'
import { session } from './session.js'

function send(value: Message) {
  self.postMessage(value)
}
let next = 0
let closed = false
const pending = new Map<number, (result: Response) => void>()
const vm = session(
  (name, args, signal) =>
    new Promise((resolve, reject) => {
      signal.throwIfAborted()
      if (pending.size >= limits.pending) throw new Error('Too many simultaneous actions')
      const id = ++next
      const cancel = () => {
        pending.delete(id)
        send({ type: 'cancel', id })
        reject(new Error('Action cancelled'))
      }
      signal.addEventListener('abort', cancel, { once: true })
      pending.set(id, (result) => {
        signal.removeEventListener('abort', cancel)
        pending.delete(id)
        resolve(result)
      })
      send({ type: 'call', name, args, id })
    }),
)

function fail(reason: unknown, fatal: boolean) {
  closed = fatal
  const message = reason instanceof Error ? reason.message : String(reason)
  send({ type: 'error', fatal, message })
}

async function run(request: Exclude<Request, Response>) {
  if (closed) return
  if (request.type === 'release') {
    await vm.release(request.revision)
    return
  }
  if (request.type === 'start') await vm.start(request)
  else {
    try {
      await vm.dispatch(request)
    } catch (error) {
      fail(error, false)
      return
    }
  }
  send({ type: 'frame', ...(await vm.draw()) })
}

// Serialize guest evaluations. Action replies must bypass the queue because
// the active evaluation may be awaiting its own result.
let queue = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<Request>) => {
  if (closed) return
  if (data.type === 'result') {
    pending.get(data.id)?.(data)
    return
  }
  queue = queue.then(() => run(data)).catch((error) => fail(error, true))
}
