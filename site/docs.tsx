import { createRoot } from 'react-dom/client'
import { ArrowRight, Download } from 'lucide-react'
import { name, version } from '../package.json'
import { Header, Footer } from './ui/chrome'
import { Code, CopyButton } from './ui/code'
import { Counter } from './ui/counter'
import { FrameworkTable } from './ui/frameworks'
import counter from './ui/counter.tsx?raw'
import './style.css'
import './ui/docs.css'

const archive = `${name.replace('@', '').replace('/', '-')}-${version}.tgz`
const install = 'pnpm add ./' + archive + ' zod@^4.2.0'
const sections = [
  ['start', 'Get started'],
  ['components', 'Components and events'],
  ['agent', 'Prompt an agent'],
  ['actions', 'Actions'],
  ['state', 'State and updates'],
  ['types', 'TypeScript'],
  ['security', 'Security'],
  ['comparison', 'Other Gen UI frameworks'],
]
const messages = `import { catalog } from './counter'

const messages = [
  { role: 'system', content: catalog.prompt() },
  { role: 'user', content: 'Make a counter that goes up by two.' },
]`
const actions = `const withSave = defineCatalog({
  input: catalog.input,
  components: catalog.components,
  actions: {
    save: {
      input: z.object({ count: z.number().int().min(0).max(100) }),
      output: z.number(),
    },
  },
})

function Editor({ source }: { source: string }) {
  return (
    <Surface
      catalog={withSave}
      source={source}
      input={{ initial: 0 }}
      actions={{ save: ({ count }, { signal }) => saveCount(count, signal) }}
    />
  )
}`
const types = `import { writeFile } from 'node:fs/promises'
import { declarations } from '@coplane/liquid-surface/author'
import { catalog } from './counter'

await writeFile('catalog.d.ts', await declarations(catalog))`

function InstallCommand({ command }: { command: string }) {
  return (
    <div className="install">
      <code>{command}</code>
      <CopyButton text={command} label="Copy install command" />
    </div>
  )
}

function Snippet({ title, source }: { title: string; source: string }) {
  return (
    <div className="code-window">
      <div className="toolbar">
        <span className="filename">{title}</span>
        <CopyButton text={source} />
      </div>
      <Code source={source} />
    </div>
  )
}

function Docs() {
  return (
    <>
      <Header docs />
      <main className="docs wrap">
        <nav aria-label="On this page">
          <strong>Documentation</strong>
          {sections.map(([id, title]) => (
            <a key={id} href={'#' + id}>
              {title}
            </a>
          ))}
          <a href="./#playground">
            Playground <ArrowRight />
          </a>
        </nav>
        <div className="docs-content">
          <section id="start">
            <h1>Get started</h1>
            <p className="lede">
              Build a counter with one React button. Then let an agent change how it works by
              writing a short TSX script.
            </p>
            <p>
              Download the Liquid Surface archive, move it to the root of a React 19 project using
              Vite and run the install command there.
            </p>
            <a href={'./' + archive} download className="button primary">
              <Download />
              Download v{version}
            </a>
            <InstallCommand command={install} />
            <p>
              Save this as <code>counter.tsx</code> and render <code>&lt;Counter /&gt;</code> in
              your app.
            </p>
            <Snippet title="counter.tsx" source={counter.trim()} />
            <div className="counter">
              <div>
                <span className="live-dot" />
                Live counter
              </div>
              <Counter />
            </div>
            <p>
              Each click increments <code>count</code>. Liquid Surface then calls{' '}
              <code>render()</code> again to update the button label.
            </p>
          </section>
          <section id="components">
            <h2>Components and events</h2>
            <p>
              A catalog describes the data, components and actions you make available to a script.
              Pass an existing React component to <code>render</code> or wrap it to expose fewer
              props. Either way, the component can use React hooks and context.
            </p>
            <ul>
              <li>
                Use <code>component()</code> to declare the props a script can set. Use{' '}
                <code>children: true</code> for text and nested components.
              </li>
              <li>
                Use <code>event()</code> for callbacks like a click. The browser event stays in your
                app.
              </li>
              <li>
                Use <code>event(z.boolean())</code> to send one checked value. In a checkbox
                adapter, call <code>onChange(e.currentTarget.checked)</code>.
              </li>
              <li>
                Use <code>event().optional()</code> or <code>event(schema).optional()</code> when
                the script can omit a callback. For example, an adapter can call an optional blur
                handler with <code>onBlur?.()</code>.
              </li>
            </ul>
            <p>
              The <a href="./#how-it-works">calculator walkthrough</a> shows how to register four
              controls and pass a number back from a stepper.
            </p>
          </section>
          <section id="agent">
            <h2>Prompt an agent</h2>
            <p>
              Send your model the instructions from <code>catalog.prompt()</code> and the user’s
              request. The instructions include the input schema. Your application provides the
              values when it mounts the view.
            </p>
            <Snippet title="Messages for your model" source={messages} />
            <p>
              Pass the model’s TSX response as a string to <code>Surface</code>. Never import it as
              a JavaScript module. Agents can write helper functions, handle events and compose
              catalog components with JSX. Scripts can’t import packages or use raw HTML tags.
            </p>
          </section>
          <section id="actions">
            <h2>Actions</h2>
            <p>
              To let the counter save its value, add a <code>save</code> action to the catalog. The
              host checks the arguments and the result. Your app supplies <code>saveCount</code>,
              which accepts a number and an abort signal and returns the saved count.
            </p>
            <Snippet title="Add to counter.tsx" source={actions} />
            <p>
              In an async handler the script can now call{' '}
              <code>count = await actions.save({'{ count }'})</code>. A failed action gives the
              script a generic error. Pass the signal to your requests so they can stop when the
              session ends. The two-minute time limit for a script evaluation includes time spent
              waiting for actions and confirmations.
            </p>
          </section>
          <section id="state">
            <h2>State and updates</h2>
            <p>
              Each mounted <code>Surface</code> has its own Web Worker and Psychoscript session. The
              top-level code runs once per session. In the counter, <code>render()</code> and the
              click handler share the same <code>count</code> variable across clicks, even when the
              parent React component renders again.
            </p>
            <p>
              The worker handles one event at a time. While a handler awaits an action, new events
              wait in a queue. When the handler succeeds, the worker calls <code>render()</code>{' '}
              again and sends the full view to React. To show a loading indicator while the action
              runs, use local state in your React component.
            </p>
            <p>
              Scripts can’t use React hooks, timers or DOM APIs. For interactions that need
              immediate feedback, such as dragging a slider, let the React component follow the
              pointer and send the final value to the script when the user lets go.
            </p>
            <h3>When state resets</h3>
            <p>
              Changing <code>source</code> or the catalog object starts a new session. Liquid
              Surface parses <code>input</code> with your catalog schema and starts a new session if
              the resulting JSON changes. If you supply a custom worker with{' '}
              <code>createWorker</code>, replacing that function also resets the session. Changing
              action handlers preserves state. Unmounting the surface terminates its worker and
              signals pending actions to stop.
            </p>
            <h3>Loading and errors</h3>
            <ul>
              <li>
                <code>loading</code> sets what the user sees before the first render.
              </li>
              <li>
                <code>onError(error)</code> reports failures to your app. If an event handler
                throws, the previous view stays interactive. The script keeps any changes the
                handler made before it failed.
              </li>
              <li>
                <code>fallback(error)</code> returns the UI to show if the session can’t start or
                the script fails to render.
              </li>
            </ul>
          </section>
          <section id="types">
            <h2>TypeScript</h2>
            <p>
              Liquid Surface removes type annotations when it runs a script. For editor completions
              and type checking, install the optional generator and use the catalog to create
              declarations in Node.
            </p>
            <InstallCommand command="pnpm add -D json-schema-to-typescript-lite@^15" />
            <Snippet title="generate.ts" source={types} />
            <p>
              Give scripts their own TypeScript project with <code>jsx: "preserve"</code>,{' '}
              <code>lib: ["ES2023"]</code> and <code>types: []</code>. Include the generated file in
              that project. This keeps React and browser globals out of the script’s editor
              suggestions.
            </p>
          </section>
          <section id="security">
            <h2>Security</h2>
            <p>
              Liquid Surface is experimental and has not had an independent security review. Start
              with a low-risk use case and only supply data the script can read.
            </p>
            <h3>Where the code runs</h3>
            <p>
              In a Web Worker, Sucrase converts TSX to JavaScript and Psychoscript interprets it.
              The interpreter limits what the script can access. The worker keeps computation off
              the page’s main thread and lets your app stop a stalled session.
            </p>
            <p>
              The script has no direct access to the DOM, storage or network. A compiler or
              interpreter bug could expose worker capabilities. Consider a restrictive Content
              Security Policy on the worker response and test it with your production bundle.
            </p>
            <h3>What your app controls</h3>
            <ul>
              <li>
                <strong>Rendering.</strong> Liquid Surface checks the tree against your catalog
                before React renders it. Adapters have the page’s full privileges. Keep raw HTML,
                external URLs, arbitrary styles and DOM attributes out of the public props.
              </li>
              <li>
                <strong>Actions.</strong> A script can call an exposed action as soon as it loads.
                Authorize each operation on the server and enforce business rules there. Show any
                required confirmation in trusted host UI with the actual arguments.
              </li>
              <li>
                <strong>Resources.</strong> The library limits individual messages and render trees.
                Set your own limits on simultaneous sessions, expensive operations and the data each
                action returns.
              </li>
            </ul>
          </section>
          <section id="comparison">
            <h2>Other Gen UI frameworks</h2>
            <p>
              Generative UI libraries differ in what agents write and where the code runs. Liquid
              Surface runs TSX in a Web Worker and renders your React components without an iframe.
            </p>
            <FrameworkTable />
            <h3>How much should the agent decide?</h3>
            <p>
              In json-render, an agent can{' '}
              <a href="https://json-render.dev/docs/watchers">watch for state changes</a> and call a{' '}
              <a href="https://json-render.dev/docs/computed-values">function you register</a>. With
              Liquid Surface, the agent can also write the function itself and call it from an async
              event handler. Your app still decides which actions the handler can invoke.
            </p>
            <h3>Where the UI lives</h3>
            <p>
              Components in your React tree inherit your theme and context. They also run with your
              page’s privileges. Web hosts typically display MCP Apps in a sandboxed iframe. This
              keeps the UI separate from the host page, so the app and host need to share data and
              coordinate styling explicitly.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}

createRoot(document.getElementById('app')!).render(<Docs />)
