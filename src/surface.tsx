import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { z } from 'zod'
import { type Actions, type Catalog, type Handlers } from './catalog.js'
import { connect } from './host.js'
import { checkSize, json, limits } from './protocol.js'

export type SurfaceProps<I extends z.ZodType, A extends Actions> = {
  catalog: Catalog<I, A>
  source: string
  input: z.input<I>
  loading?: ReactNode
  fallback?: (error: Error) => ReactNode
  onError?: (error: Error) => void
  createWorker?: () => Worker
} & (keyof A extends never ? { actions?: never } : { actions: Handlers<A> })

function defaultWorker() {
  return new Worker(new URL('./worker.js', import.meta.url), {
    type: 'module',
    name: 'liquid-surface',
  })
}

type Frame = { node: ReactNode; revision: number; release: (revision: number) => void }

/** A new source, catalog, worker factory or JSON input starts a fresh session. */
export function Surface<I extends z.ZodType, A extends Actions>(
  props: SurfaceProps<I, A>,
): ReactNode {
  const { source, catalog, createWorker = defaultWorker } = props
  const [state, setState] = useState<Frame | Error | null>(null)
  const current = useRef(props)
  useLayoutEffect(() => {
    current.current = props
  })
  useLayoutEffect(() => {
    if (state && !(state instanceof Error)) state.release(state.revision)
  }, [state])
  const input = JSON.stringify(props.input)

  useLayoutEffect(() => {
    let stale = false
    let connection: ReturnType<typeof connect<A>> | undefined
    setState(null)
    const onError = (error: Error, fatal: boolean) => {
      if (stale) return
      if (fatal) setState(error)
      current.current.onError?.(error)
    }
    // React StrictMode runs a setup/cleanup pair before the real mount.
    queueMicrotask(() => {
      if (stale) return
      try {
        checkSize(source, limits.source)
        const value = json(catalog.input.parse(JSON.parse(input)))
        const active = connect<A>(catalog, () => current.current.actions, {
          worker: createWorker(),
          onError,
          onFrame(node, revision) {
            if (!stale) setState({ node, revision, release: active.release })
          },
        })
        connection = active
        active.start(source, value)
      } catch (error) {
        connection?.close()
        onError(error instanceof Error ? error : new Error(String(error)), true)
      }
    })
    return () => {
      stale = true
      connection?.close()
    }
  }, [catalog, createWorker, source, input])

  if (state instanceof Error)
    return props.fallback ? props.fallback(state) : <span role="alert">Surface unavailable</span>
  return state ? state.node : props.loading
}
