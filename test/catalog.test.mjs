import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import ts from 'typescript'
import { z } from 'zod'
import { component, defineCatalog, event } from 'liquid-surface'
import { declarations } from 'liquid-surface/author'

const catalog = defineCatalog({
  input: z.object({ initial: z.number() }),
  components: {
    Step: component({
      props: { amount: z.number().int(), onStep: event(z.number()) },
      children: true,
      render: ({ amount, children, onStep }) =>
        createElement('button', { onClick: () => onStep(amount) }, children),
    }),
  },
  actions: { save: { input: z.number(), output: z.string() } },
})

test('the adapter forwards only the declared payload and rejects unexpected guest props', () => {
  const calls = []
  const step = catalog.components.Step
  const element = step.element(
    { amount: 3, onStep: 7, children: 'Add' },
    0,
    (...args) => calls.push(args),
    (child) => child,
  )
  assert.equal(renderToStaticMarkup(element), '<button>Add</button>')
  element.props.onStep(3)
  assert.deepEqual(calls, [[7, 3]])
  assert.throws(() => element.props.onStep({ target: 'dom' }), z.ZodError)
  assert.throws(() => step.element({ amount: 1, onStep: 2, href: 'example' }, 0), z.ZodError)
})

test('generated declarations typecheck guest JSX and distinguish arguments from results', async () => {
  const declarationsText = await declarations(catalog)
  const files = new Map([
    ['catalog.d.ts', declarationsText],
    [
      'view.tsx',
      `
    let count = input.initial
    function render(){
      return <Step amount={2} onStep={async delta=>{
        count += delta
        const result:string = await actions.save(count)
        // @ts-expect-error The action accepts a number.
        await actions.save(result)
      }}>{count}</Step>
    }
    // @ts-expect-error Intrinsic elements are unavailable.
    const unknown = <div />
  `,
    ],
  ])
  const options = {
    types: [],
    lib: ['lib.es2023.d.ts'],
    strict: true,
    noEmit: true,
    jsx: ts.JsxEmit.Preserve,
  }
  const host = ts.createCompilerHost(options)
  const load = host.getSourceFile
  host.getSourceFile = (name, ...args) =>
    files.has(name)
      ? ts.createSourceFile(name, files.get(name), ts.ScriptTarget.Latest, true)
      : load(name, ...args)
  const program = ts.createProgram([...files.keys()], options, host)
  assert.equal(ts.formatDiagnostics(ts.getPreEmitDiagnostics(program), host), '', declarationsText)
})
