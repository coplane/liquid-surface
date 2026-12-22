import type { ReactNode } from 'react'
import { z } from 'zod'
import { renderTree, type Actions, type Catalog, type Handlers } from './catalog.js'
import {
  encode,
  json,
  limits,
  type Json,
  type Message,
  type Request,
  type Start,
} from './protocol.js'

const id = z.int().nonnegative()
const message: z.ZodType<Message> = z.discriminatedUnion('type', [
  z.object({ type: z.literal('frame'), revision: id, tree: z.unknown() }),
  z.object({ type: z.literal('error'), fatal: z.boolean(), message: z.string() }),
  z.object({ type: z.literal('call'), id, name: z.string(), args: z.unknown() }),
  z.object({ type: z.literal('cancel'), id }),
])
const actionArgs = z.json()

interface Host {
  worker: Worker
  onFrame: (node: ReactNode, revision: number) => void
  onError: (error: Error, fatal: boolean) => void
}

/** One instance owns one worker. All worker messages cross this boundary. */
export function connect<A extends Actions>(
  catalog: Catalog<z.ZodType, A>,
  handlers: () => Handlers<A> | undefined,
  host: Host,
) {
  const { worker } = host
  const pending = new Map<number, AbortController>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let closed = false
  let outstanding = 0
  let lastRevision = 0
  let deadline = 0

  const send = (value: Request) => {
    if (!closed) worker.postMessage(value)
  }
  function close() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    worker.terminate()
    for (const controller of pending.values()) controller.abort()
    pending.clear()
  }
  function report(reason: unknown, fatal = true) {
    if (closed) return
    if (fatal) close()
    host.onError(reason instanceof Error ? reason : new Error(String(reason)), fatal)
  }
  // A confirmation can take longer than a render. Only the host can extend the
  // short watchdog, and repeated calls cannot extend the deadline for a frame.
  function watch() {
    clearTimeout(timer)
    if (!outstanding || closed) return
    const remaining = deadline - performance.now()
    const delay = pending.size ? remaining : Math.min(remaining, limits.watchdogMs)
    timer = setTimeout(() => report(new Error('Surface timed out')), delay)
  }
  function beginFrame() {
    deadline = performance.now() + limits.evaluationMs + limits.responseGraceMs
    watch()
  }
  function schedule() {
    if (outstanding++ === 0) beginFrame()
  }
  function complete() {
    if (outstanding === 0) throw new Error('Unexpected worker response')
    clearTimeout(timer)
    if (--outstanding > 0) beginFrame()
  }
  async function invoke(id: number, name: string, args: unknown) {
    const controller = new AbortController()
    try {
      const available = handlers()
      const action = catalog.actions[name]
      const run = available?.[name]
      if (
        !Object.hasOwn(catalog.actions, name) ||
        !available ||
        !Object.hasOwn(available, name) ||
        !action ||
        !run
      )
        throw new Error('Unknown action')
      const input = action.input.parse(actionArgs.parse(args)) as z.output<A[string]['input']>
      pending.set(id, controller)
      watch()
      const output = await run(input, { signal: controller.signal })
      if (!controller.signal.aborted)
        send({ type: 'result', id, ok: true, value: json(action.output.parse(output)) })
    } catch (error) {
      if (controller.signal.aborted) return
      // Host error messages may contain private data. Only expose a generic failure to the guest.
      send({ type: 'result', id, ok: false, error: 'Action failed: ' + name })
      report(error, false)
    } finally {
      if (pending.get(id) === controller) {
        pending.delete(id)
        watch()
      }
    }
  }
  worker.onerror = (event) =>
    report(new Error(event.message || 'Could not start the Liquid Surface worker'))
  worker.onmessageerror = () => report(new Error('Unreadable worker message'))
  worker.onmessage = ({ data }: MessageEvent<unknown>) => {
    if (closed) return
    try {
      encode(data)
      const msg = message.parse(data)
      switch (msg.type) {
        case 'call':
          if (!outstanding || pending.has(msg.id) || pending.size >= limits.pending)
            throw new Error('Invalid action request')
          void invoke(msg.id, msg.name, msg.args)
          break
        case 'cancel':
          pending.get(msg.id)?.abort()
          if (pending.delete(msg.id)) watch()
          break
        case 'error':
          if (!msg.fatal) complete()
          report(new Error(msg.message), msg.fatal)
          break
        case 'frame': {
          const { revision } = msg
          if (revision <= lastRevision) throw new Error('Surface frame revisions must increase')
          complete()
          lastRevision = revision
          const tree = renderTree(catalog.components, msg.tree, (id, payload, raw) => {
            if (closed) return
            if (outstanding >= limits.events)
              return report(new Error('Too many pending events'), false)
            let value: Json
            try {
              value = payload ? json(payload.parse(raw)) : null
            } catch (error) {
              return report(error, false)
            }
            schedule()
            send({ type: 'event', revision, id, value })
          })
          host.onFrame(tree, revision)
        }
      }
    } catch (error) {
      report(error)
    }
  }
  return {
    start(source: string, input: Json) {
      const start: Start = {
        type: 'start',
        source,
        input,
        components: Object.keys(catalog.components),
        actions: Object.keys(catalog.actions),
      }
      schedule()
      send(start)
    },
    release: (revision: number) => send({ type: 'release', revision }),
    close,
  }
}
