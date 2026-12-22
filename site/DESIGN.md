# Liquid Surface on the web

Keep the Liquid Surface wordmark and the working diagram at the center of the site. A visitor should be able to follow a request from the component catalog to the agent’s TSX and try the result in React.

## Visual rules

- Use the [site tokens](ui/tokens.css) for the landing page, playground and documentation. The palette and controls draw on [CoPlane Perspectives](https://coplane.com/perspectives) and the CoPlane design system.
- Set headings in Rhymes Text when it’s installed locally. The site bundles Newsreader as the fallback and uses it for the wordmark. Use Inter for body text and controls, and Geist Mono for code, filenames and IDs. Keep the desktop font files out of the public build.
- Use Paper for the page, Ink for headings and Ledger for supporting text. Set the agent’s code on dark glass with a green tint. Use Currency green for live values and active controls.
- Keep the editorial pages, code and tables flat, with thin rules and small corners. The main link uses the ink button with an inset arrow from Perspectives.
- Use the [half-filled square](public/favicon.svg) with the wordmark. Keep the wave inside the logo. Set the diagram and playground preview on [fine grain](ui/grain.svg) with frosted panels and reflective edges. Leave room for labels between the arrows. The sliding highlight follows the selected view and respects reduced motion.
- Keep the headline centered and align the sections below it with the diagram. Each arrow represents a real exchange. Change its direction when the diagram stacks on a phone.
- Render examples with Liquid Surface. Show the same catalog, request and script that the example uses. Respect reduced motion and make keyboard focus visible.

The original diagram direction came from [The Dawn of Liquid Software](https://www.paradigm.xyz/writing/liquid-software). The [json-render introduction](https://json-render.dev/docs) informed the progression from an application’s catalog to an interface a visitor can try.
