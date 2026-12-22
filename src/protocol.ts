export const limits = {
  source: 128_000,
  message: 512_000,
  depth: 24,
  nodes: 1000,
  pending: 8,
  events: 32,
  watchdogMs: 35_000,
  evaluationMs: 120_000,
  responseGraceMs: 5_000,
}

const utf8 = new TextEncoder()

export function checkSource(source: string) {
  if (utf8.encode(source).length > limits.source)
    throw new Error('Liquid Surface source exceeds ' + limits.source + ' bytes')
}

export function encode(value: unknown) {
  const text = JSON.stringify(value, function (_, item: unknown) {
    if (
      typeof item === 'function' ||
      typeof item === 'symbol' ||
      (typeof item === 'number' && !Number.isFinite(item)) ||
      (item === undefined && Array.isArray(this))
    )
      throw new TypeError('Expected a JSON value')
    return item
  })
  if (text === undefined || utf8.encode(text).length > limits.message)
    throw new Error('Liquid Surface message is invalid or exceeds ' + limits.message + ' bytes')
  return text
}

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }

// Omit undefined object fields, including optional keys preserved by Zod.
export function json(value: unknown): Json {
  return JSON.parse(encode(value))
}

export type WireNode = {
  kind: string
  key?: string | number
  props: Record<string, unknown>
  events?: Record<string, number>
  children?: unknown
}

export type Message =
  | { type: 'frame'; revision: number; tree: unknown }
  | { type: 'error'; fatal: boolean; message: string }
  | { type: 'call'; id: number; name: string; args: unknown }
  | { type: 'cancel'; id: number }

export type Start = {
  type: 'start'
  source: string
  components: string[]
  actions: string[]
  input: Json
}
export type Dispatch = { type: 'event'; revision: number; id: number; value: Json }
export type Response = { type: 'result'; id: number } & (
  { ok: true; value: Json } | { ok: false; error: string }
)
export type Request = Start | Dispatch | Response | { type: 'release'; revision: number }
