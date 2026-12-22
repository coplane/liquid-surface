import { useState } from 'react'

const columns = [
  ['syntax', 'Authoring syntax'],
  ['behavior', 'Logic agents can write'],
  ['components', 'Custom components'],
  ['rendering', 'Rendering'],
  ['logic', 'Where logic runs'],
] as const

const approaches = [
  {
    name: 'Liquid Surface',
    href: './#how-it-works',
    syntax: 'TSX',
    behavior: 'New functions, local state and async event handlers',
    components: 'Your registered components',
    rendering: 'React in your app',
    logic: 'Worker for TSX, app for actions',
  },
  {
    name: 'json-render',
    href: 'https://json-render.dev/docs',
    syntax: 'JSON spec',
    behavior: 'Bindings, conditions and calls to registered functions',
    components: 'Your registered components',
    rendering: 'React or React Native',
    logic: 'Renderer and app handlers',
  },
  {
    name: 'AI SDK UI',
    href: 'https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces',
    syntax: 'JSX for tool results',
    behavior: 'Tool choices and arguments. Your app defines the handlers.',
    components: 'Any React component',
    rendering: 'React in your app',
    logic: 'Client UI, client or server tools',
  },
  {
    name: 'Prefab',
    href: 'https://prefab.prefect.io/docs/concepts/generative-ui',
    syntax: 'Python to JSON',
    behavior: 'Python to build the view, reactive expressions for updates',
    components: 'Compose built-in controls',
    rendering: 'React page or iframe',
    logic: 'Python, then the browser',
  },
  {
    name: 'A2UI',
    href: 'https://a2ui.org/concepts/catalogs/',
    syntax: 'JSON messages',
    behavior: 'Data bindings, events and calls to catalog functions',
    components: 'Widgets per client',
    rendering: 'Native client widgets',
    logic: 'Client or agent server',
  },
  {
    name: 'MCP Apps',
    href: 'https://modelcontextprotocol.io/extensions/apps/overview',
    syntax: 'HTML, CSS, JS',
    behavior: 'Tool calls. The tool supplies the app’s JavaScript.',
    components: 'Any UI library',
    rendering: 'Sandboxed iframe',
    logic: 'JS in the iframe, tools via the host',
  },
]

export function FrameworkTable() {
  const [field, setField] = useState('behavior')

  return (
    <div className="frameworks">
      <table aria-label="Generative UI architecture comparison">
        <thead>
          <tr>
            <th scope="col">Approach</th>
            {columns.map(([key, label]) => (
              <th key={key} scope="col">
                {label}
              </th>
            ))}
            <th scope="col" className="field-picker">
              <select
                aria-label="Compare by"
                value={field}
                onChange={(event) => setField(event.target.value)}
              >
                {columns.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </th>
          </tr>
        </thead>
        <tbody>
          {approaches.map((item) => (
            <tr key={item.name}>
              <th scope="row">
                <a href={item.href}>{item.name}</a>
              </th>
              {columns.map(([key]) => (
                <td key={key} data-selected={field === key}>
                  {item[key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
