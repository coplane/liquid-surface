import type { z } from 'zod'

export class EventSpec<
  T extends z.ZodType | undefined = z.ZodType | undefined,
  Optional extends boolean = boolean,
> {
  constructor(
    readonly payload: T,
    readonly isOptional: Optional,
  ) {}

  optional() {
    return new EventSpec(this.payload, true)
  }
}

/** Forward one validated value. With no schema, discard all arguments, including DOM events. */
export function event(): EventSpec<undefined, false>
export function event<T extends z.ZodType>(payload: T): EventSpec<T, false>
export function event(payload?: z.ZodType) {
  return new EventSpec(payload, false)
}
