import { session } from './session.js'
import {
  errorText,
  limits,
  message,
  type Message,
  type Request,
  type Response,
} from './protocol.js'

function send(value: Message) {
  self.postMessage(value)
}
let next = 0
const pending = new Map<number, (result: Response) => void>()
const vm = session(
  (name, args, signal) =>
    new Promise((resolve, reject) => {
      if (pending.size >= limits.pending) throw new Error('Too many simultaneous actions')
      const id = ++next
      const cancel = () => {
        pending.delete(id)
        send({ type: 'cancel', id })
        reject(new Error('Action cancelled'))
      }
      if (signal.aborted) return cancel()
      signal.addEventListener('abort', cancel, { once: true })
      pending.set(id, (result) => {
        signal.removeEventListener('abort', cancel)
        pending.delete(id)
        resolve(result)
      })
      send({ type: 'call', name, args, id })
    }),
)

async function run(request: Exclude<Request, Response>) {
  if (request.type === 'release') {
    await vm.release(request.revision)
    return
  }
  if (request.type === 'start') await vm.start(request)
  else {
    try {
      await vm.dispatch(request)
    } catch (error) {
      send({ type: 'error', fatal: false, message: errorText(error) })
      return
    }
  }
  const frame = await vm.draw()
  send(message.parse({ type: 'frame', ...(frame as object) }))
}

// Serialize guest evaluations. Action replies must bypass the queue because
// the active evaluation may be awaiting that very reply.
let queue = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<Request>) => {
  if (data.type === 'result') {
    pending.get(data.id)?.(data)
    return
  }
  queue = queue
    .then(() => run(data))
    .catch((error) => send({ type: 'error', fatal: true, message: errorText(error) }))
}
