import { createRoot } from 'react-dom/client'
import { ArrowRight, Download } from 'lucide-react'
import { version } from '../package.json'
import { Header, Footer } from './site/chrome'
import { Code, CopyButton } from './site/code'
import { Counter } from './site/counter'
import { FrameworkTable } from './site/frameworks'
import counter from './site/counter.tsx?raw'
import './style.css'
import './site/docs.css'

const archive = 'psychoui-' + version + '.tgz'
const install = 'pnpm add ./' + archive + ' zod@^4.2.0'
const sections = [
  ['start', 'Get started'],
  ['components', 'Components and events'],
  ['agent', 'Prompt an agent'],
  ['actions', 'Actions'],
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
import { declarations } from 'psychoui/author'
import { catalog } from './counter'

await writeFile('catalog.d.ts', await declarations(catalog))`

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
              This preview of PsychoUI is available as a local package. Download the archive, move
              it to the root of a React 19 project using Vite and run the install command there.
            </p>
            <a href={'./' + archive} download className="button primary">
              <Download />
              Download v{version}
            </a>
            <div className="install">
              <code>{install}</code>
              <CopyButton text={install} label="Copy install command" />
            </div>
            <p>
              Save this as <code>counter.tsx</code> and render <code>&lt;Counter /&gt;</code> in
              your app. Keep the catalog outside the component so it stays the same across renders.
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
              The button comes from React. The count lives in the script. Click the button and
              PsychoUI runs the handler, calls <code>render()</code> again and updates the view.
            </p>
          </section>
          <section id="components">
            <h2>Components and events</h2>
            <p>
              A catalog describes the data, components and actions you make available to a script.
              You can connect an existing design system by passing a React component to{' '}
              <code>render</code> or writing a small adapter.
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
              a JavaScript module. A script can use local variables, helper functions, JSX and async
              handlers. It has no imports, React hooks or raw HTML elements.
            </p>
            <p>
              Changing the source, serialized input, catalog identity or worker factory starts a
              fresh session. Updating the action handlers preserves the script’s state.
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
              script a generic error. Use <code>onError</code> in the host for diagnostics. Pass the
              signal through to requests so unmounting the surface can cancel pending work.
            </p>
          </section>
          <section id="types">
            <h2>TypeScript</h2>
            <p>
              PsychoUI removes type annotations when it runs a script. For editor completions and
              type checking, generate declarations from the same catalog in Node.
            </p>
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
              PsychoUI is experimental and has not had an independent security review. Start with a
              low-risk use case and only supply data the script can read.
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
                <strong>Rendering.</strong> PsychoUI checks the tree against your catalog before
                React renders it. Adapters have the page’s full privileges. Keep raw HTML, external
                URLs, arbitrary styles and DOM attributes out of the public props.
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
              Generative UI libraries differ in what agents write and where the code runs. PsychoUI
              runs TSX in a Web Worker and renders your React components without an iframe.
            </p>
            <FrameworkTable />
            <h3>How much should the agent decide?</h3>
            <p>
              In json-render, an agent can{' '}
              <a href="https://json-render.dev/docs/watchers">watch for state changes</a> and call a{' '}
              <a href="https://json-render.dev/docs/computed-values">function you register</a>. In
              PsychoUI, the agent can also write the function itself and call it from an async event
              handler. Your app still decides which actions the handler can invoke.
            </p>
            <h3>Where the UI lives</h3>
            <p>
              Components in your React tree inherit your theme and context. They also run with your
              page’s privileges. A sandboxed iframe isolates the renderer from the host page, but
              the two sides need to exchange data and coordinate styling explicitly.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}

createRoot(document.getElementById('app')!).render(<Docs />)
