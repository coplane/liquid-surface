import { Host, Runtime, type Json as GuestJson } from 'psychoscript'
import { transform } from 'sucrase'
import { controller } from './guest.js'
import { checkSource, encode, limits, type Start, type Dispatch } from './protocol.js'

type Invoke = (name: string, args: unknown, signal: AbortSignal) => Promise<GuestJson>

export function session(invoke: Invoke) {
  const prefix = 'surface_' + crypto.randomUUID().replaceAll('-', '')
  let revision = 0
  const vm = Runtime.make({
    limits: { timeoutMs: limits.evaluationMs, maxOutputBytes: limits.message, maxValueDepth: 96 },
    globals: () => ({
      [prefix + '_invoke']: Host.fn(
        ([name, args], call) => {
          if (typeof name !== 'string') throw new Error('Expected action name')
          encode(args)
          return invoke(name, args, call.signal)
        },
        { type: 'async' },
      ),
    }),
  }).experimental.session()

  async function evaluate(code: string, bindings?: Record<string, GuestJson>) {
    const result = await vm.eval(code, { bindings })
    if (!result.ok) throw new Error(result.error.message)
    if (result.truncated) throw new Error('Surface output exceeded the byte limit')
    return result.value
  }
  return {
    async start({ source, input, actions, components }: Start) {
      checkSource(source)
      const { code } = transform(source, {
        transforms: ['typescript', 'jsx'],
        production: true,
        jsxRuntime: 'classic',
        jsxPragma: '__jsx',
        jsxFragmentPragma: '__fragment',
        filePath: 'surface.tsx',
      })
      // Keep guest source in a separate cell, outside the controller's lexical scope.
      const params = ['input', 'actions', '__jsx', '__fragment', ...components].join(',')
      await evaluate(`const ${prefix}_setup = async (${params}) => {
${code}
return typeof render === 'function' ? render : undefined
}; void 0`)
      await evaluate(
        `const ${prefix} = await (${controller})(${prefix}_setup, components, names, input, ${prefix}_invoke, maxDepth, maxNodes)
void 0`,
        { components, names: actions, input, maxDepth: limits.depth, maxNodes: limits.nodes },
      )
    },
    dispatch: (event: Dispatch) => evaluate(`await ${prefix}.dispatch(event); void 0`, { event }),
    async draw() {
      const tree = await evaluate(`await ${prefix}.draw(revision)`, { revision: ++revision })
      return { tree, revision }
    },
    release: (revision: number) =>
      evaluate(`await ${prefix}.release(current); void 0`, { current: revision }),
  }
}
