import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import ts from 'typescript'
import { z } from 'zod'
import { component, defineCatalog, event } from '@coplane/liquid-surface'
import { declarations } from '@coplane/liquid-surface/author'

const catalog = defineCatalog({
  input: z.object({ initial: z.number() }),
  components: {
    Divider: component({ props: {}, render: () => createElement('hr') }),
    Step: component({
      props: { amount: z.number().int(), onStep: event(z.number()), onBlur: event().optional() },
      children: true,
      render: ({ amount, children, onStep }) =>
        createElement('button', { onClick: () => onStep(amount) }, children),
    }),
  },
  actions: { save: { input: z.number(), output: z.string() } },
})

test('agent prompts only describe available capabilities', () => {
  const { Divider, Step } = catalog.components
  const prompt = defineCatalog({ input: z.null(), components: { Divider, Step } }).prompt()
  assert.doesNotMatch(prompt, /actions\./)
  assert.match(prompt, /onBlur\(\) \(optional\)/)
  assert.throws(
    () => defineCatalog({ input: z.null(), components: { Map: Step } }),
    /Reserved component/,
  )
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
    const optional = <Step amount={1} onStep={()=>{}} onBlur={()=>{}} />
    const divider = <Divider key={0} />
    // @ts-expect-error Required callback.
    const missing = <Step amount={1} />
    // @ts-expect-error Unknown props on a component with no props.
    const extra = <Divider bogus={1} />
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
