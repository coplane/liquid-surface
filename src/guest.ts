// Evaluated only by Psychoscript. Each revision owns its event handlers until
// React commits a replacement frame, so rapid clicks reach the right closure.
export const controller = `
async function mount(setup, components, names, input, invoke, maxDepth, maxNodes) {
  const handlers = new Map()
  const actions = {}
  for (const name of names) {
    actions[name] = async args => {
      const result = await invoke(name, args)
      if (!result.ok) throw new Error(result.error)
      return result.value
    }
  }

  function jsx(type, props, ...children) {
    if (typeof type !== "function") throw new Error("Use catalog components, not <" + type + ">")
    const { key, ...fields } = props ?? {}
    if (children.length) fields.children = children.length === 1 ? children[0] : children
    const node = type(fields)
    if (key == null || !node || typeof node !== "object" || Array.isArray(node)) return node
    return { ...node, key }
  }

  function element(kind) {
    return (props = {}) => ({kind, props})
  }

  const render = await setup(input, actions, jsx, props => props.children, ...components.map(element))
  if (typeof render !== "function") throw new Error("Define function render() returning JSX")
  return {
    async draw(revision) {
      const callbacks = []
      let remaining = maxNodes
      function encode(node, depth) {
        if (depth > maxDepth || --remaining < 0) throw new Error("Surface tree exceeds render limits")
        if (Array.isArray(node)) return node.map(child => encode(child, depth + 1))
        if (typeof node === "function") throw new Error("A function cannot be a child")
        if (node == null || typeof node !== "object") return node

        const wire = { kind: node.kind, props: {} }
        if (node.key != null) wire.key = node.key
        for (const [name, value] of Object.entries(node.props ?? {})) {
          if (name === "children") {
            wire.children = encode(value, depth + 1)
          } else if (typeof value === "function") {
            if (!wire.events) wire.events = {}
            wire.events[name] = callbacks.push(value) - 1
          } else {
            wire.props[name] = value
          }
        }
        return wire
      }
      const tree = encode(await render(), 0)
      handlers.set(revision, callbacks)
      return tree
    },
    async dispatch(event) {
      const callback = handlers.get(event.revision)?.[event.id]
      if (!callback) throw new Error("Expired surface handler")
      await callback(event.value)
    },
    release(current) {
      for (const id of handlers.keys()) if (id < current) handlers.delete(id)
    }
  }
}
`
