import { z } from 'zod'

export const limits = {
  source: 128_000,
  message: 512_000,
  depth: 24,
  nodes: 1000,
  pending: 8,
  events: 32,
  evaluationMs: 30_000,
  watchdogMs: 35_000,
}

const jsonValue = z.json()
export type Json = z.infer<typeof jsonValue>
export function checkSize(value: unknown, max: number = limits.message) {
  const encoded = JSON.stringify(value)
  if (encoded === undefined || new TextEncoder().encode(encoded).length > max)
    throw new Error('Liquid Surface message is invalid or exceeds ' + max + ' bytes')
}
export function json(value: unknown): Json {
  checkSize(value)
  return jsonValue.parse(value)
}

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

const id = z.int().nonnegative()
export const message = z.discriminatedUnion('type', [
  z.object({ type: z.literal('frame'), revision: id, tree: z.unknown() }),
  z.object({ type: z.literal('error'), fatal: z.boolean(), message: z.string() }),
  z.object({ type: z.literal('call'), id, name: z.string(), args: z.unknown() }),
  z.object({ type: z.literal('cancel'), id }),
])
export type Message = z.output<typeof message>
export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : String(error)
