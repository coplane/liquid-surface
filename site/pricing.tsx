import { component, defineCatalog, event } from '@coplane/liquid-surface'
import { z } from 'zod'
import { Meter, Metric, Stack, Stepper } from './controls'

export const pricing = defineCatalog({
  input: z.object({ seats: z.number().int().min(1).max(12) }),
  components: {
    Stack: component({
      children: true,
      props: {},
      render: Stack,
    }),
    Stepper: component({
      props: {
        label: z.string(),
        value: z.number().int().min(1).max(12),
        onChange: event(z.number().int()),
      },
      render: Stepper,
    }),
    Meter: component({
      props: { value: z.number(), max: z.number().positive() },
      render: Meter,
    }),
    Metric: component({
      props: { label: z.string(), value: z.string() },
      render: Metric,
    }),
  },
})
