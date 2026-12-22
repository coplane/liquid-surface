import { component, defineCatalog, event, Surface } from '@coplane/liquid-surface'
import { z } from 'zod'

export const catalog = defineCatalog({
  input: z.object({ initial: z.number() }),
  components: {
    Button: component({
      props: { onClick: event() },
      children: true,
      render: ({ onClick, children }) => (
        <button type="button" onClick={onClick}>
          {children}
        </button>
      ),
    }),
  },
})

const source = `
let count = input.initial

function render() {
  return <Button onClick={() => count++}>Count: {count}</Button>
}
`

export function Counter() {
  return <Surface catalog={catalog} source={source} input={{ initial: 0 }} />
}
