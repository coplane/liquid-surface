import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { z } from 'zod'
import { type Actions, type Catalog, type Handlers } from './catalog.js'
import { connect } from './host.js'
import { checkSource, encode, type Json } from './protocol.js'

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

type Result =
  | { kind: 'frame'; key: symbol; node: ReactNode; release: () => void }
  | { kind: 'error'; key: symbol; error: Error }

/** A new source, catalog, worker factory or parsed input starts a fresh session. */
export function Surface<I extends z.ZodType, A extends Actions>(
  props: SurfaceProps<I, A>,
): ReactNode {
  const { catalog } = props
  const [result, setResult] = useState<Result>()
  const input = useMemo(() => {
    try {
      return { value: encode(catalog.input.parse(props.input)) }
    } catch (error) {
      return { error: error instanceof Error ? error : new Error(String(error)) }
    }
  }, [catalog, props.input])

  // Recreating an equivalent input (including an invalid one) must not restart the session.
  const key = useMemo(
    () => Symbol(),
    [props.source, catalog, props.createWorker, input.value, input.error?.message],
  )
  const state = result?.key === key ? result : undefined
  const latest = useRef({ props, input })
  useLayoutEffect(() => {
    latest.current = { props, input }
  })
  useEffect(() => {
    if (state?.kind === 'frame') state.release()
  }, [state])

  // Disconnect before a previous worker can call handlers from the next commit.
  useLayoutEffect(() => {
    const {
      props: { source, catalog, createWorker = defaultWorker },
      input,
    } = latest.current
    let stale = false
    let close: (() => void) | undefined
    const onError = (error: Error, fatal: boolean) => {
      if (stale) return
      if (fatal) setResult({ kind: 'error', key, error })
      latest.current.props.onError?.(error)
    }
    // React StrictMode runs a setup/cleanup pair before the real mount.
    queueMicrotask(() => {
      if (stale) return
      try {
        if (input.error) throw input.error
        checkSource(source)
        close = connect<A>(catalog, () => latest.current.props.actions, {
          source,
          input: JSON.parse(input.value) as Json,
          worker: createWorker(),
          onError,
          onFrame(node, release) {
            if (!stale) setResult({ kind: 'frame', key, node, release })
          },
        })
      } catch (error) {
        onError(error instanceof Error ? error : new Error(String(error)), true)
      }
    })
    return () => {
      stale = true
      close?.()
    }
  }, [key])

  if (!state) return props.loading
  if (state.kind === 'frame') return state.node
  return props.fallback ? (
    props.fallback(state.error)
  ) : (
    <span role="alert">Surface unavailable</span>
  )
}
