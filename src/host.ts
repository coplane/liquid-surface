import type { ReactNode } from 'react'
import type { z } from 'zod'
import { renderTree, type Actions, type Catalog, type Handlers } from './catalog.js'
import {
  checkSize,
  json,
  limits,
  message,
  type Json,
  type Request,
  type Start,
} from './protocol.js'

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
  const watch = () => setTimeout(() => report(new Error('Surface timed out')), limits.watchdogMs)
  function schedule() {
    if (outstanding++ === 0) timer = watch()
  }
  function complete() {
    if (outstanding === 0) throw new Error('Unexpected worker response')
    clearTimeout(timer)
    if (--outstanding > 0) timer = watch()
  }
  async function invoke(id: number, name: string, args: unknown) {
    const controller = new AbortController()
    pending.set(id, controller)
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
      const input = action.input.parse(json(args)) as z.output<A[string]['input']>
      const output = await run(input, { signal: controller.signal })
      if (!controller.signal.aborted)
        send({ type: 'result', id, ok: true, value: json(action.output.parse(output)) })
    } catch (error) {
      if (controller.signal.aborted) return
      // Host error messages may contain private data. Only expose a generic failure to the guest.
      send({ type: 'result', id, ok: false, error: 'Action failed: ' + name })
      report(error, false)
    } finally {
      if (pending.get(id) === controller) pending.delete(id)
    }
  }
  worker.onerror = (event) =>
    report(new Error(event.message || 'Could not start the Liquid Surface worker'))
  worker.onmessageerror = () => report(new Error('Unreadable worker message'))
  worker.onmessage = ({ data }: MessageEvent<unknown>) => {
    if (closed) return
    try {
      checkSize(data)
      const msg = message.parse(data)
      switch (msg.type) {
        case 'call':
          if (!outstanding || pending.has(msg.id) || pending.size >= limits.pending)
            throw new Error('Invalid action request')
          void invoke(msg.id, msg.name, msg.args)
          break
        case 'cancel':
          pending.get(msg.id)?.abort()
          pending.delete(msg.id)
          break
        case 'error':
          complete()
          report(new Error(msg.message), msg.fatal)
          break
        case 'frame': {
          complete()
          const { revision } = msg
          const tree = renderTree(catalog.components, msg.tree, (id, value) => {
            if (closed) return
            if (outstanding >= limits.events)
              return report(new Error('Too many pending events'), false)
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
