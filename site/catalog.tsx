import { z } from 'zod'
import { component, defineCatalog, event } from '@coplane/liquid-surface'

export const catalog = defineCatalog({
  input: z.object({
    issues: z.array(z.object({ id: z.string(), title: z.string(), points: z.number() })),
  }),
  actions: {
    plan: {
      description: 'Save selected issue IDs and return a confirmation.',
      input: z.object({ ids: z.array(z.string()).min(1) }),
      output: z.string(),
    },
  },
  components: {
    Stack: component({
      props: {},
      children: true,
      render: ({ children }) => <div className="stack">{children}</div>,
    }),
    Heading: component({
      props: {},
      children: true,
      render: ({ children }) => <h2>{children}</h2>,
    }),
    Text: component({ props: {}, children: true, render: ({ children }) => <p>{children}</p> }),
    Check: component({
      props: {
        label: z.string(),
        detail: z.string(),
        checked: z.boolean(),
        onChange: event(z.boolean()),
      },
      render: ({ label, detail, checked, onChange }) => (
        <label>
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.currentTarget.checked)}
          />
          {label}
          <small>{detail}</small>
        </label>
      ),
    }),
    Button: component({
      children: true,
      props: { disabled: z.boolean().optional(), onClick: event() },
      render: ({ children, ...props }) => (
        <button type="button" {...props}>
          {children}
        </button>
      ),
    }),
  },
})
