import { Host, Runtime, type Json as GuestJson } from 'psychoscript'
import { transform } from 'sucrase'
import { controller } from './guest.js'
import { checkSize, limits, json, type Start, type Dispatch, type Json } from './protocol.js'

type Invoke = (name: string, args: Json, signal: AbortSignal) => Promise<GuestJson>

export function session(invoke: Invoke) {
  const prefix = 'surface_' + crypto.randomUUID().replaceAll('-', '')
  const vm = Runtime.make({
    limits: { timeoutMs: limits.evaluationMs, maxOutputBytes: limits.message, maxValueDepth: 96 },
    globals: () => ({
      [prefix + '_invoke']: Host.fn(
        ([name, args], call) => {
          if (typeof name !== 'string') throw new Error('Expected action name')
          return invoke(name, json(args), call.signal)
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
      checkSize(source, limits.source)
      const { code } = transform(source, {
        transforms: ['typescript', 'jsx'],
        production: true,
        jsxRuntime: 'classic',
        jsxPragma: '__jsx',
        jsxFragmentPragma: '__fragment',
        filePath: 'surface.tsx',
      })
      // Compile source as a separate cell. Never pass transformed code to native eval.
      const params = ['input', 'actions', '__jsx', '__fragment', ...components].join(',')
      await evaluate(`const setup = async (${params}) => {
${code}
return render
}; void 0`)
      await evaluate(
        `${controller}
const ${prefix} = await mount(setup, components, names, input, ${prefix}_invoke)
void 0`,
        { components, names: actions, input },
      )
    },
    dispatch: (event: Dispatch) => evaluate(`await ${prefix}.dispatch(event); void 0`, { event }),
    draw: () => evaluate(`await ${prefix}.draw()`),
    release: (revision: number) =>
      evaluate(`${prefix}.release(current); void 0`, { current: revision }),
  }
}
