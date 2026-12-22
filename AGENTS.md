# Working on Liquid Surface

Liquid Surface lets a guest write TSX while the application owns the React components and actions. Keep the public API small enough to explain with the [sprint planner](site/guest/planner.tsx).

## Code map

- [src/index.ts](src/index.ts) exports the browser API. [src/catalog.ts](src/catalog.ts) defines components, actions and frame validation. [src/event.ts](src/event.ts) describes required and optional callbacks.
- [src/describe.ts](src/describe.ts) derives the prompt and schemas. [src/author.ts](src/author.ts) generates standalone declarations in Node. Keep Node dependencies out of the browser entry.
- [src/surface.tsx](src/surface.tsx) owns the React lifecycle. [src/host.ts](src/host.ts) handles worker messages and actions. [src/protocol.ts](src/protocol.ts) defines messages and limits.
- [src/worker.ts](src/worker.ts) serializes interactions. [src/session.ts](src/session.ts) transforms TSX and runs the interpreter. [src/guest.ts](src/guest.ts) contains source evaluated inside the VM.

## Invariants

Read [SECURITY.md](SECURITY.md) before changing execution, adapters or transport. Never run guest source through native JavaScript evaluation. Treat all worker messages as untrusted, even if the worker already validated them. Keep callback functions in the VM. Keep data props, callback IDs and children in separate wire fields. Match events to the frame that produced them and reject repeated or decreasing frame revisions. Keep Zod and React out of the worker bundle. Action replies must be able to resolve while a handler is awaiting them.

Use one catalog for runtime validation, prompts and declarations. If you change the authoring API, check the example, generated types and README together. Keep framework integrations and application policy outside the core.

## Checks

Use Node 24+ and the pinned pnpm version. Install with `pnpm install --frozen-lockfile`. Use `pnpm test` and `pnpm typecheck` for browser-free checks. For the full suite, run `pnpm exec playwright install chromium` once, then `pnpm check`. Run `pnpm dev` to work on the playground. Rebuild after editing library sources.

Prefer a focused regression that exercises the public contract or a real browser interaction. Keep tests independent of generated text formatting and private call order. Never edit generated files under `dist/` or `site/guest/catalog.d.ts`.
