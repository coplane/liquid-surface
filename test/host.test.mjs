import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { z } from 'zod'
import { component, defineCatalog, event } from 'liquid-surface'
import { connect } from '../dist/host.js'
import { limits } from '../dist/protocol.js'

const value = z.object({ count: z.number(), note: z.string().optional() })
const catalog = defineCatalog({
  input: z.null(),
  actions: { save: { input: z.number(), output: value } },
  components: {
    Step: component({
      props: { onStep: event(value), onReset: event().optional() },
      children: true,
      render: ({ children }) => createElement('button', null, children),
    }),
  },
})

function mount(t, save) {
  const sent = []
  const frames = []
  const errors = []
  const worker = {
    postMessage: (message) => sent.push(message),
    terminate: () => {
      worker.closed = true
    },
  }
  const host = connect(catalog, () => ({ save }), {
    worker,
    onFrame: (node) => frames.push(node),
    onError: (error, fatal) => errors.push({ message: error.message, fatal }),
  })
  t.after(host.close)
  host.start('', null)
  sent.length = 0
  return { worker, host, receive: (data) => worker.onmessage({ data }), sent, frames, errors }
}

test('invalid event payloads reach onError and the next event still works', (t) => {
  const { receive, frames, errors, sent, host } = mount(t)
  receive({
    type: 'frame',
    revision: 1,
    tree: { kind: 'Step', props: {}, children: 'Add', events: { onStep: 0, onReset: 1 } },
  })
  const [button] = frames
  assert.equal(renderToStaticMarkup(button), '<button>Add</button>')
  button.props.onStep({ target: 'dom' })
  assert.equal(errors[0].fatal, false)
  button.props.onStep({ count: 3, note: undefined })
  button.props.onReset({ target: 'dom' })
  assert.deepEqual(sent, [
    { type: 'event', revision: 1, id: 0, value: { count: 3 } },
    { type: 'event', revision: 1, id: 1, value: null },
  ])
  host.close()
  button.props.onStep('invalid')
  assert.equal(errors.length, 1)
})

test('the host refuses undeclared fields before mounting an adapter', (t) => {
  const { receive, frames, worker } = mount(t)
  receive({
    type: 'frame',
    revision: 1,
    tree: { kind: 'Step', props: { href: 'unexpected' }, events: { onStep: 0 } },
  })
  assert.equal(worker.closed, true)
  assert.deepEqual(frames, [])
})

test('a replayed revision cannot replace the visible frame', (t) => {
  const { receive, frames, worker } = mount(t)
  receive({ type: 'frame', revision: 1, tree: { kind: 'Step', props: {}, events: { onStep: 0 } } })
  frames[0].props.onStep({ count: 1 })
  receive({ type: 'frame', revision: 1, tree: 'stale' })
  assert.equal(worker.closed, true)
  assert.equal(frames.length, 1)
})

test('invalid arguments never reach the host action', (t) => {
  const save = t.mock.fn()
  const { receive, sent } = mount(t, save)
  receive({ type: 'call', id: 1, name: 'save', args: 'invalid' })
  assert.equal(save.mock.callCount(), 0)
  assert.deepEqual(sent, [{ type: 'result', id: 1, ok: false, error: 'Action failed: save' }])
})

test('a cancellation aborts the action and discards late results', async (t) => {
  let signal
  const { promise, resolve } = Promise.withResolvers()
  const { receive, sent } = mount(t, (_, ctx) => {
    signal = ctx.signal
    return promise
  })
  receive({ type: 'call', id: 1, name: 'save', args: 3 })
  receive({ type: 'cancel', id: 1 })
  assert.equal(signal.aborted, true)
  resolve({ count: 3 })
  await setImmediate()
  assert.deepEqual(sent, [])
})

test('a pending action gets time for confirmation and a stalled worker still times out', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { promise, resolve } = Promise.withResolvers()
  const { receive, worker, sent, errors } = mount(t, () => promise)
  receive({ type: 'call', id: 1, name: 'save', args: 3 })
  t.mock.timers.tick(limits.watchdogMs + 1)
  resolve({ count: 3, note: undefined })
  await setImmediate()
  assert.deepEqual(sent, [{ type: 'result', id: 1, ok: true, value: { count: 3 } }])
  t.mock.timers.tick(limits.watchdogMs + 1)
  assert.equal(worker.closed, true)
  assert.deepEqual(errors, [{ message: 'Surface timed out', fatal: true }])
})

test('a fatal release error preserves the worker diagnostic when no frame is pending', (t) => {
  const { receive, host, errors } = mount(t)
  receive({ type: 'frame', revision: 1, tree: 'hi' })
  host.release(1)
  receive({ type: 'error', fatal: true, message: 'Release failed' })
  assert.deepEqual(errors, [{ message: 'Release failed', fatal: true }])
})
