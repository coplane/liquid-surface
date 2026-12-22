import { limits, type Json, type Message, type Request, type Response } from './protocol.js'
import { startSession } from './session.js'

type State =
  | { kind: 'idle' }
  | { kind: 'running'; vm: Awaited<ReturnType<typeof startSession>> }
  | { kind: 'closed' }

let state: State = { kind: 'idle' }
let next = 0
const pending = new Map<number, (result: Response) => void>()

function send(value: Message) {
  self.postMessage(value)
}

function invoke(name: string, args: Json, signal: AbortSignal) {
  return new Promise<Response>((resolve, reject) => {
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
  })
}

function fail(reason: unknown, fatal: boolean) {
  if (fatal) {
    state = { kind: 'closed' }
    pending.clear()
  }
  const message = reason instanceof Error ? reason.message : String(reason)
  send({ type: 'error', fatal, message })
}

async function run(request: Exclude<Request, Response>) {
  if (state.kind === 'closed') return
  switch (request.type) {
    case 'start':
      if (state.kind !== 'idle') throw new Error('Surface already started')
      state = { kind: 'running', vm: await startSession(request, invoke) }
      break
    case 'release':
      if (state.kind !== 'running') throw new Error('Surface has not started')
      await state.vm.release(request.revision)
      return
    case 'event':
      if (state.kind !== 'running') throw new Error('Surface has not started')
      try {
        await state.vm.dispatch(request)
      } catch (error) {
        fail(error, false)
        return
      }
      break
    default:
      throw new Error('Unknown surface request')
  }
  send({ type: 'frame', ...(await state.vm.draw()) })
}

// Serialize guest evaluations. Action replies must bypass the queue because
// the active evaluation may be awaiting its own result.
let queue = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<Request>) => {
  if (state.kind === 'closed') return
  if (data.type === 'result') {
    pending.get(data.id)?.(data)
    return
  }
  queue = queue.then(() => run(data)).catch((error) => fail(error, true))
}
