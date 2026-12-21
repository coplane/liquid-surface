// Evaluated only by Psychoscript. A handler belongs to the frame that displayed it.
// React releases older frames after committing the replacement, so rapid input
// still reaches the closure the user actually interacted with.
export const controller = `
async function mount(setup, components, names, input, invoke) {
  const handlers = new Map()
  let revision = 0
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
    const fields = { ...props }
    if (children.length) fields.children = children.length === 1 ? children[0] : children
    return type(fields)
  }

  function element(kind) {
    return props => {
      const { key, ...fields } = props
      return key == null ? {kind, props: fields} : {kind, key, props: fields}
    }
  }

  const render = await setup(input, actions, jsx, props => props.children, ...components.map(element))
  return {
    async draw() {
      const events = []
      function encode(node) {
        if (Array.isArray(node)) return node.map(encode)
        if (node == null || typeof node !== "object") return node
        const props = { ...node.props }
        for (const key of Object.keys(props)) {
          if (typeof props[key] === "function") props[key] = events.push(props[key]) - 1
          else if (key === "children") props.children = encode(props.children)
        }
        return { ...node, props }
      }
      const tree = encode(await render())
      handlers.set(++revision, events)
      return { revision, tree }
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
