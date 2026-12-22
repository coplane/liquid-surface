# Liquid Surface

[Website](https://liquidsurface.coplane.dev) · [Documentation](https://liquidsurface.coplane.dev/docs.html) · [Playground](https://liquidsurface.coplane.dev/#playground) · [MIT license](LICENSE)

Let an agent write an interactive view with your React components. You choose the components and actions. The agent writes ordinary TypeScript functions, state and JSX.

For example, a host can expose a button and an initial count. This is the entire script an agent needs to write.

```tsx
let count = input.initial

function render() {
  return <Button onClick={() => count++}>Count: {count}</Button>
}
```

The script runs in [Psychoscript](https://github.com/anomalyco/psychoscript) inside a Web Worker. React renders the button in your page, with your theme, context and styles. No iframe or model provider is required.

**Experimental.** Start with local, low-risk applications. Read the [security model](SECURITY.md) before accepting generated code or exposing application data.

## Try it locally

Use Node 24+ and the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL Vite prints. The [interactive diagram](site/ui/diagram.tsx) shows a seat calculator. Select the catalog, user prompt or agent code to see the corresponding source. In the [playground](site/ui/playground.tsx), change the pricing rule or try the sprint planner. Save a plan, then change the capacity in the script. The host still enforces its own limit. Both examples use local scripts and need no model or API key.

Run `pnpm site:build` to build the site and quickstart in `site/dist`. The download on the quickstart page is a local package archive made from the same library build.

## Add a surface to React

Run `pnpm build` in this repository, then `pnpm add /path/to/liquid-surface zod` in a React 19 app. The examples use Vite, Zod 4 and a modern browser on HTTPS or localhost.

### 1. Define your catalog

Declare just the props your application supports. A render function is a trusted React component. It can use hooks, context and your existing design system.

```tsx
import { component, defineCatalog, event } from 'liquid-surface'
import { z } from 'zod'

export const catalog = defineCatalog({
  input: z.object({ initial: z.number() }),
  components: {
    Button: component({
      children: true,
      props: {
        disabled: z.boolean().optional(),
        onClick: event(),
      },
      render: ({ children, disabled, onClick }) => (
        <button type="button" disabled={disabled} onClick={onClick}>
          {children}
        </button>
      ),
    }),
  },
})
```

- `event()` discards all arguments, including React's click event.
- `event(z.boolean())` passes one validated boolean. For a checkbox, call `onChange(e.currentTarget.checked)` in the adapter.
- `event().optional()` lets the script omit a callback. If you declare `onBlur` this way, call it with `onBlur?.()` in the adapter. You can also use `event(schema).optional()` for callbacks with a payload.
- `children: true` accepts nested catalog components, text, lists and fragments. Use stable JSX keys for lists.

Catalog names become JSX identifiers. Use PascalCase for components and lower camel case for actions. Choose names that don’t shadow built-ins such as `Map` or `Date`.

### 2. Mount the script

```tsx
import { Surface } from 'liquid-surface'
import { catalog } from './catalog'

export function Counter({ source }: { source: string }) {
  return (
    <Surface
      catalog={catalog}
      source={source}
      input={{ initial: 0 }}
      loading="Starting…"
      fallback={() => <p>Could not load this view.</p>}
      onError={(error) => console.error(error)}
    />
  )
}
```

`source` is a string. With Vite you can import a trusted example using `import source from './counter.tsx?raw'`. Always treat generated scripts as data. Never import them as application modules.

Each mounted `Surface` keeps its own worker and Psychoscript session alive across React renders. The script runs its setup once. Event handlers and `render()` share the same variables until the session ends.

Changing the source, catalog object or worker factory starts a new session. Liquid Surface parses the input with your catalog schema and restarts the session only if the resulting JSON changes. Changing an action handler preserves state. Unmounting terminates the worker and signals pending actions to stop.

### 3. Expose an action

Add a schema to the catalog so the host, agent and editor share a contract. Pass the implementation when mounting the surface. There's no separate permission list.

```tsx
const editable = defineCatalog({
  input: catalog.input,
  components: catalog.components,
  actions: {
    save: {
      description: 'Save the current count and return the accepted value.',
      input: z.object({ count: z.number().int().min(0).max(100) }),
      output: z.number(),
    },
  },
})

function Editor({ source }: { source: string }) {
  return (
    <Surface
      catalog={editable}
      source={source}
      input={{ initial: 0 }}
      actions={{
        save: async ({ count }, { signal }) => {
          const response = await fetch('/api/count', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ count }),
            signal,
          })
          if (!response.ok) throw new Error('Save failed')
          return response.json()
        },
      }}
    />
  )
}
```

The guest can call `count = await actions.save({ count })` in an async handler. The host checks the arguments before calling your function and checks its result before returning it to the guest. Pass the supplied abort signal to cancellable work. The guest gets a generic failure message if an action fails. Use `onError` for host diagnostics.

**A script can call any exposed action during initialization.** Enforce authorization on your server. If an action needs confirmation, collect it in trusted host UI before performing the operation.

## Give an agent the API

Use `catalog.prompt()` as instructions alongside the user's task. It describes the available data, components, required and optional callbacks, and action signatures. It contains the input schema only. Supply runtime values through `<Surface input={…} />`.

For editor completions or a separate typecheck, install the optional generator with `pnpm add -D json-schema-to-typescript-lite@^15`. Run it in Node to generate declarations from the catalog.

```ts
import { writeFile } from 'node:fs/promises'
import { declarations } from 'liquid-surface/author'
import { catalog } from './catalog'

await writeFile('guest/catalog.d.ts', await declarations(catalog))
```

Keep guest files in their own [TypeScript project](site/guest/tsconfig.json) without React or DOM globals. The [site preparation script](scripts/prepare-site.mjs) loads only the trusted catalogs. Use JSON-compatible schemas that Zod can describe as JSON Schema. Constraints such as array lengths are enforced at runtime.

### Guest programming model

- Define `function render()` at the top level and keep it free of side effects. Liquid Surface processes events one at a time and redraws after each successful handler. The script can’t show intermediate changes while a handler awaits an action. Use React state in your app for progress indicators.
- Compose views with local functions and JSX. Only registered components cross into React. Guest functions have no React hooks or lifecycle. Helpers run as normal functions.
- Use the JavaScript subset supported by Psychoscript. Avoid imports, exports, raw HTML tags, timers, browser APIs and third-party packages. The compiler strips TypeScript annotations without typechecking them.
- A rejected handler leaves the last frame visible. Changes to guest variables before the error are retained. Setup, render and frame validation errors end the session. Use a React error boundary for failures in your own adapters.

## How it works

```text
Worker                                        React host
  TSX → Sucrase → Psychoscript
                    render()  ── frame ────▶  check props → React components
                     handler  ◀─ event ────  validate callback payload
                   actions.x  ── request ──▶  validate → host handler
                              ◀─ result ───  validate result
```

Each frame contains a complete tree and a revision number. Functions stay in the interpreter. An event carries the revision and handler ID that produced the visible control. Once React commits a replacement frame, the worker can release older callbacks. Action replies bypass the event queue so a handler can await its own result.

The default worker uses `new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })`. If your bundler needs an explicit URL, import `liquid-surface/worker.js?url` in Vite and pass a stable `createWorker={() => new Worker(url, { type: 'module' })}` factory defined outside the component.

## Development

Run `pnpm test` to build the package and test the catalog, host, and bundled worker in Node. Run `pnpm typecheck` to check the host and guest scripts separately. Neither command needs a browser.

For the full suite, run `pnpm exec playwright install chromium` once, then `pnpm check`. This adds browser tests against the production site build and a formatting check. See [AGENTS.md](AGENTS.md) for the code map and contribution guidelines.

## Website deployment

Maintainers with access to CoPlane’s Cloudflare account can run `pnpm dlx wrangler@4.152.0 deploy` from the repository root. Wrangler runs `pnpm site:build` and publishes only `site/dist` to [liquidsurface.coplane.dev](https://liquidsurface.coplane.dev).
