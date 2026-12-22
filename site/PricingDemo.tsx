import { Surface } from '@coplane/liquid-surface'
import { pricing } from './pricing'
import source from './guest/pricing/price.tsx?raw'

export function PricingDemo() {
  return (
    <Surface
      catalog={pricing}
      source={source}
      input={{ seats: 6 }}
      loading="Starting calculator…"
    />
  )
}
