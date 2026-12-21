import { createElement, type ReactNode } from 'react'
import { z } from 'zod'
import { prompt } from './describe.js'
import { limits, json, type Json } from './protocol.js'

interface EventSpec<T extends z.ZodType | undefined> {
  kind: 'event'
  payload: T
}

/** Forward a single validated value. With no schema, discard all arguments, including DOM events. */
export function event(): EventSpec<undefined>
export function event<T extends z.ZodType>(payload: T): EventSpec<T>
export function event(payload?: z.ZodType): EventSpec<z.ZodType | undefined> {
  return { kind: 'event', payload }
}

type Shape = Record<string, z.ZodType | EventSpec<z.ZodType | undefined>>
type Props<P extends Shape> = {
  [K in keyof P]: P[K] extends EventSpec<infer T>
    ? T extends z.ZodType
      ? (value: z.input<T>) => void
      : () => void
    : P[K] extends z.ZodType
      ? z.output<P[K]>
      : never
}
type Send = (id: number, value: Json) => void
type View = (child: unknown) => ReactNode
export interface Component {
  description?: string
  props: Shape
  children: boolean
  element: (
    props: Record<string, unknown>,
    key: string | number,
    send: Send,
    view: View,
  ) => ReactNode
}

/** Map a closed set of guest props to a trusted React component. */
export function component<P extends Shape, C extends boolean = false>(definition: {
  description?: string
  props: P
  children?: C
  render: (props: Props<P> & (C extends true ? { children: ReactNode } : unknown)) => ReactNode
}): Component {
  const fields: Record<string, z.ZodType> = {}
  const callbacks = new Map<string, z.ZodType | undefined>()
  for (const [name, prop] of Object.entries(definition.props)) {
    if (['children', 'key', 'ref', '__proto__', 'constructor', 'prototype'].includes(name))
      throw new Error('Reserved prop: ' + name)
    if ('kind' in prop) {
      callbacks.set(name, prop.payload)
      fields[name] = z.int().nonnegative()
    } else fields[name] = prop
  }
  if (definition.children) fields.children = z.unknown().optional()
  const schema = z.strictObject(fields)
  const Adapter = definition.render
  return {
    description: definition.description,
    props: definition.props,
    children: !!definition.children,
    element(raw, key, send, view) {
      const props = schema.parse(raw)
      for (const [name, payload] of callbacks) {
        const id = props[name] as number
        props[name] = payload
          ? (value: unknown) => send(id, json(payload.parse(value)))
          : () => send(id, null)
      }
      if (definition.children) props.children = view(raw.children ?? null)
      // The schema and event bindings establish the adapter's props at this boundary.
      return createElement(Adapter, { ...props, key } as Parameters<typeof Adapter>[0] & {
        key: string | number
      })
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

export function defineCatalog<
  I extends z.ZodType,
  A extends Actions = Record<never, never>,
>(definition: { input: I; actions?: A; components: Record<string, Component> }): Catalog<I, A> {
  const { input, components } = definition
  const actions = definition.actions ?? ({} as A)
  for (const name of Object.keys(components)) {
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

const node = z.strictObject({
  kind: z.string(),
  key: z.union([z.string(), z.number()]).optional(),
  props: z.record(z.string(), z.unknown()),
})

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
    if (typeof value === 'string' || typeof value === 'number') return value
    if (Array.isArray(value)) return value.map((child, i) => visit(child, depth + 1, i))
    const { kind, props, key } = node.parse(value)
    if (!Object.hasOwn(components, kind)) throw new Error('Unknown component: ' + kind)
    return components[kind]!.element(props, key ?? index, send, (child) =>
      visit(child, depth + 1, 0),
    )
  }
  return visit(tree, 0, 0)
}
