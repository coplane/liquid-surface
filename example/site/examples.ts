import { catalog } from '../catalog'
import { pricing } from '../pricing'
import planner from '../guest/planner.tsx?raw'
import calculator from '../guest/pricing/price.tsx?raw'
import components from '../pricing.tsx?raw'
import sprintComponents from '../catalog.tsx?raw'

export const examples = {
  pricing: {
    name: 'Seat pricing',
    request:
      'Build a seat calculator. Charge $12 each for the first five seats and $8 for each extra seat.',
    source: calculator.trim(),
    catalog: components.trim(),
    instructions: pricing.prompt(),
  },
  planner: {
    name: 'Sprint planner',
    request:
      'Let me pick issues for a sprint. Show the total points and only let me save a plan with one to eight points.',
    source: planner.trim(),
    catalog: sprintComponents.trim(),
    instructions: catalog.prompt(),
  },
}
export type Example = keyof typeof examples
export function promptFor(example: Example) {
  const { instructions, request } = examples[example]
  return `User request\n\n${request}\n\nSystem instructions from catalog.prompt()\n\n${instructions}`
}
