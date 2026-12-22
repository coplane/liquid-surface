import { z } from 'zod'
import type { Actions, Catalog } from './catalog.js'
import { EventSpec } from './event.js'

// A surface consumes parsed input, action results and events. It produces
// component props and action arguments, before the host parses them.
function schema(value: z.ZodType, io: 'input' | 'output') {
  const { $schema, ...shape } = z.toJSONSchema(value, { io, target: 'draft-7', cycles: 'throw' })
  return shape
}

export function describe(catalog: Catalog<z.ZodType, Actions>) {
  const components = Object.entries(catalog.components).map(([name, spec]) => {
    const fields: Record<string, z.ZodType> = {}
    const events: { name: string; optional: boolean; payload: ReturnType<typeof schema> | null }[] =
      []
    for (const [key, prop] of Object.entries(spec.props)) {
      if (prop instanceof EventSpec)
        events.push({
          name: key,
          optional: prop.isOptional,
          payload: prop.payload ? schema(prop.payload, 'output') : null,
        })
      else fields[key] = prop
    }
    return {
      name,
      description: spec.description,
      children: spec.children,
      props: Object.keys(fields).length ? schema(z.strictObject(fields), 'input') : undefined,
      events,
    }
  })
  const actions = Object.entries(catalog.actions).map(([name, spec]) => ({
    name,
    description: spec.description,
    input: schema(spec.input, 'input'),
    output: schema(spec.output, 'output'),
  }))
  return { input: schema(catalog.input, 'output'), actions, components }
}

export function prompt(catalog: Catalog<z.ZodType, Actions>) {
  const { input, actions, components } = describe(catalog)
  const lines = [
    'Return a single TSX script without Markdown. Define function render() returning JSX.',
    'Keep state in top-level let variables. Event handlers may be async. The view redraws after each successful handler.',
    'Use the catalog below, text, fragments and local functions. No imports, exports, React hooks, HTML tags, timers, network or browser globals.',
    'Read input directly. Keep render pure. Use stable JSX keys for items in lists.',
  ]
  if (actions.length) lines.push('Use await actions.name(args) during setup or in event handlers.')
  lines.push('input: ' + JSON.stringify(input))
  for (const { name, input, output, description } of actions) {
    lines.push(`actions.${name}(${JSON.stringify(input)}) => Promise<${JSON.stringify(output)}>`)
    if (description) lines.push(description)
  }
  for (const item of components) {
    const events = item.events.map(
      ({ name, optional, payload }) =>
        `${name}(${payload ? JSON.stringify(payload) : ''})${optional ? ' (optional)' : ''}`,
    )
    lines.push('', `<${item.name}>${item.children ? ' accepts children' : ''}`)
    if (item.description) lines.push(item.description)
    if (item.props) lines.push(`Data props: ${JSON.stringify(item.props)}`)
    if (events.length) lines.push(`Callbacks: ${events.join(', ')}`)
  }
  return lines.join('\n')
}
