# PsychoUI on the web

Keep the PsychoUI wordmark and the working diagram at the center of the site. A visitor should be able to follow a request from the component catalog to the agent’s TSX and try the result in React.

## Visual rules

- Use the [site tokens](site/tokens.css) for the landing page, playground and documentation. The palette and controls draw on [CoPlane Perspectives](https://coplane.com/perspectives) and the CoPlane design system.
- Set headings in Rhymes Text when it’s installed locally. The site bundles Newsreader as the fallback and uses it for the wordmark. Use Inter for body text and controls, and Geist Mono for code, filenames and IDs. Keep the desktop font files out of the public build.
- Use Paper for the page, Ink for headings and Ledger for supporting text. Give the agent’s code a Currency green background in the diagram. Repeat that green for live values and active controls.
- Use thin rules and small corners on flat panels. Reserve pills for controls, tabs and labels. The main link uses the ink button with an inset arrow from Perspectives.
- Keep the headline centered and align the sections below it with the diagram. Each arrow represents a real exchange. Change its direction when the diagram stacks on a phone.
- Render examples with PsychoUI. Show the same catalog, request and script that the example uses. Respect reduced motion and make keyboard focus visible.

The original diagram direction came from [The Dawn of Liquid Software](https://www.paradigm.xyz/writing/liquid-software). The [json-render introduction](https://json-render.dev/docs) informed the progression from an application’s catalog to an interface a visitor can try.
