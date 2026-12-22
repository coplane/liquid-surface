import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { Worker } from 'node:worker_threads'
import { component, event } from '@coplane/liquid-surface'
import { z } from 'zod'
import { renderTree } from '../dist/catalog.js'

function worker(t) {
  const thread = new Worker(new URL('./node-worker.mjs', import.meta.url))
  t.after(() => thread.terminate())
  return async (message) => {
    thread.postMessage(message)
    if (message.type === 'release') return
    const [response] = await once(thread, 'message', { signal: AbortSignal.timeout(5000) })
    return response
  }
}
function start(source) {
  return {
    type: 'start',
    source,
    input: { count: 2 },
    components: ['Button', 'Meter'],
    actions: ['add'],
  }
}

test('a real worker keeps old handlers through a redraw and releases them after commit', async (t) => {
  const send = worker(t)
  const first = await send(
    start(`
    let count: number = input.count
    function Row() {return <Button onClick={async () => { count = await actions.add(count) }}>{count}</Button>}
    function render(){return <Row key="a" />}
  `),
  )
  assert.deepEqual(first.tree, {
    kind: 'Button',
    key: 'a',
    props: {},
    events: { onClick: 0 },
    children: 2,
  })
  const click = {
    type: 'event',
    revision: first.revision,
    id: first.tree.events.onClick,
    value: null,
  }
  const add = await send(click)
  assert.equal(add.args, 2)
  const second = await send({ type: 'result', id: add.id, ok: true, value: 3 })
  assert.equal(second.tree.children, 3)
  const queued = await send(click)
  assert.equal(queued.args, 3)
  const third = await send({ type: 'result', id: queued.id, ok: true, value: 4 })
  await send({ type: 'release', revision: third.revision })
  const expired = await send(click)
  assert.equal(expired.fatal, false)
  assert.match(expired.message, /Expired surface handler/)
  const next = await send({ ...click, revision: third.revision })
  assert.equal(next.args, 4)
})

test('a second start cannot replace a running worker session', async (t) => {
  const send = worker(t)
  const request = start('function render(){return "ready"}')
  assert.equal((await send(request)).tree, 'ready')
  const error = await send(request)
  assert.equal(error.fatal, true)
  assert.match(error.message, /already started/)
})

test('a callback cannot impersonate numeric data or vice versa', async (t) => {
  const send = worker(t)
  const frame = await send(
    start(`
    function render() {
      return <><Meter value={()=>5}/><Button onClick={0}/><Button /></>
    }
  `),
  )
  const components = {
    Meter: component({ props: { value: z.number() }, render: () => null }),
    Button: component({ props: { onClick: event().optional() }, render: () => null }),
  }
  const [badNumber, badCallback, valid] = frame.tree
  assert.throws(() => renderTree(components, badNumber, assert.fail), z.ZodError)
  assert.throws(() => renderTree(components, badCallback, assert.fail), z.ZodError)
  assert.equal(renderTree(components, valid, assert.fail).props.onClick, undefined)
})

test('guest functions see neither the controller nor browser globals', async (t) => {
  const send = worker(t)
  const frame = await send(
    start(`
    function render() {
      return [typeof setup, typeof mount, typeof document, typeof fetch, typeof postMessage]
    }
  `),
  )
  assert.deepEqual(frame.tree, Array(5).fill('undefined'))
})

test('a deeply nested tree is rejected before it reaches the host', async (t) => {
  const send = worker(t)
  const result = await send(
    start('function render(){ let child=0; for(let i=0;i<30;i++) child=[child]; return child }'),
  )
  assert.equal(result.fatal, true)
  assert.match(result.message, /render limits/)
})
