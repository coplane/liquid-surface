import { createElement, type ReactNode } from 'react'
import { z } from 'zod'
import { prompt } from './describe.js'
import { EventSpec } from './event.js'
import { limits, type WireNode } from './protocol.js'

type Shape = Record<string, z.ZodType | EventSpec>
type Callback<T> = T extends z.ZodType ? (value: z.input<T>) => void : () => void
type Props<P extends Shape> = {
  [K in keyof P]: P[K] extends EventSpec<infer T, infer Optional>
    ? Callback<T> | (Optional extends true ? undefined : never)
    : P[K] extends z.ZodType
      ? z.output<P[K]>
      : never
}

const node: z.ZodType<WireNode> = z.strictObject({
  kind: z.string(),
  key: z.union([z.string(), z.number()]).optional(),
  props: z.record(z.string(), z.unknown()),
  events: z.record(z.string(), z.int().nonnegative()).optional(),
  children: z.unknown().optional(),
})

type Send = (id: number, payload?: z.ZodType, value?: unknown) => void
type View = (child: unknown) => ReactNode
export interface Component {
  description?: string
  props: Shape
  children: boolean
  element: (raw: WireNode, key: string | number, send: Send, view: View) => ReactNode
}

/** Map a closed set of guest props to a trusted React component. */
export function component<P extends Shape, C extends boolean = false>(definition: {
  description?: string
  props: P
  children?: C
  render: (props: Props<P> & (C extends true ? { children: ReactNode } : unknown)) => ReactNode
}): Component {
  const fields: Record<string, z.ZodType> = {}
  const callbacks = new Map<string, EventSpec>()
  for (const [name, prop] of Object.entries(definition.props)) {
    if (['children', 'key', 'ref', '__proto__', 'constructor', 'prototype'].includes(name))
      throw new Error('Reserved prop: ' + name)
    if (prop instanceof EventSpec) callbacks.set(name, prop)
    else fields[name] = prop
  }
  const dataSchema = z.strictObject(fields)
  const Adapter = definition.render
  return {
    description: definition.description,
    props: definition.props,
    children: !!definition.children,
    element(raw, key, send, view) {
      const data = dataSchema.parse(raw.props)
      if ('children' in raw && !definition.children)
        throw new Error(raw.kind + ' does not accept children')
      const events = raw.events ?? {}
      for (const name of Object.keys(events)) {
        if (!callbacks.has(name)) throw new Error('Unexpected callback: ' + raw.kind + '.' + name)
      }
      const bound: Record<string, (value?: unknown) => void> = {}
      for (const [name, { payload, isOptional }] of callbacks) {
        const id = Object.hasOwn(events, name) ? events[name] : undefined
        if (id === undefined) {
          if (!isOptional) throw new Error('Missing callback: ' + raw.kind + '.' + name)
          continue
        }
        bound[name] = payload ? (value: unknown) => send(id, payload, value) : () => send(id)
      }
      const children = definition.children ? { children: view(raw.children ?? null) } : {}
      const props = { ...data, ...bound, ...children, key }
      // Only validated data, bound callbacks and host-rendered children reach React.
      return createElement(
        Adapter,
        props as Parameters<typeof Adapter>[0] & { key: string | number },
      )
    },
  }
}

export interface Action {
  input: z.ZodType
  output: z.ZodType
  description?: string
}
export type Actions = Record<string, Action>
export type Handlers<A extends Actions> = {
  [K in keyof A]: (
    args: z.output<A[K]['input']>,
    context: { signal: AbortSignal },
  ) => z.input<A[K]['output']> | Promise<z.input<A[K]['output']>>
}

export interface Catalog<I extends z.ZodType, A extends Actions> {
  input: I
  actions: A
  components: Record<string, Component>
  prompt(): string
}

// Only reserve interpreter and declaration names. Browser globals like Text are valid components.
const reserved = new Set(
  `
  JSX SurfaceChild LiquidSurface NaN Infinity Object Function Array Math JSON Promise Symbol Iterator
  Number BigInt String Boolean Date RegExp Map Set WeakMap WeakSet URL URLSearchParams Headers
  ArrayBuffer DataView Uint8Array Int8Array Uint8ClampedArray Int16Array Uint16Array Int32Array
  Uint32Array Float16Array Float32Array Float64Array BigInt64Array BigUint64Array Buffer TextEncoder
  TextDecoder Error TypeError RangeError SyntaxError ReferenceError EvalError URIError AggregateError
`
    .trim()
    .split(/\s+/),
)

export function defineCatalog<
  I extends z.ZodType,
  A extends Actions = Record<never, never>,
>(definition: { input: I; actions?: A; components: Record<string, Component> }): Catalog<I, A> {
  const { input, components } = definition
  const actions = definition.actions ?? ({} as A)
  for (const name of Object.keys(components)) {
    if (reserved.has(name)) throw new Error('Reserved component name: ' + name)
    if (!/^[A-Z][A-Za-z0-9_]*$/.test(name))
      throw new Error('Expected a PascalCase component name: ' + name)
  }
  for (const name of Object.keys(actions)) {
    if (
      !/^[a-z][A-Za-z0-9_]*$/.test(name) ||
      ['constructor', 'prototype', 'then', 'toString'].includes(name)
    )
      throw new Error('Invalid action name: ' + name)
  }
  return {
    input,
    actions,
    components,
    prompt() {
      return prompt(this)
    },
  }
}

/** Validate a whole frame before React mounts any of its components. */
export function renderTree(
  components: Record<string, Component>,
  tree: unknown,
  send: Send,
): ReactNode {
  let remaining = limits.nodes
  function visit(value: unknown, depth: number, index: number): ReactNode {
    if (depth > limits.depth || --remaining < 0)
      throw new Error('Surface tree exceeds render limits')
    if (value == null || typeof value === 'boolean') return null
    if (typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)))
      return value
    if (Array.isArray(value)) return value.map((child, i) => visit(child, depth + 1, i))
    const item = node.parse(value)
    const { kind, key } = item
    if (!Object.hasOwn(components, kind)) throw new Error('Unknown component: ' + kind)
    return components[kind]!.element(item, key ?? index, send, (child) =>
      visit(child, depth + 1, 0),
    )
  }
  return visit(tree, 0, 0)
}
