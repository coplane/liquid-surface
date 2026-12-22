# Security model

Liquid Surface runs guest scripts in a confined interpreter. Treat the source, guest state, frames and action requests as untrusted. The host application, its adapters and actions, the compiler, the interpreter and the browser are trusted dependencies.

This is an experimental library. It has not had an independent security review. Avoid sensitive workloads until you have assessed these boundaries for your application.

## Execution

[Sucrase](https://github.com/alangpierce/sucrase) rewrites TSX into JavaScript in a module worker. Only [Psychoscript](https://github.com/anomalyco/psychoscript) evaluates the resulting string. The guest receives input, local component constructors and action functions. It has no ambient DOM, fetch or browser storage APIs.

A worker keeps compilation and interpretation off the main thread and lets the host terminate a stalled session. Worker isolation alone does not restrict network or storage access. A bug in the compiler or interpreter could expose worker capabilities. Serve the bundled worker from a controlled origin and consider a restrictive Content Security Policy on the **worker response**, such as `default-src 'none'; connect-src 'none'`, after testing it with your production build. The library cannot set server headers for you.

## Native rendering

The host checks component names, props and event identifiers before creating React elements. This protects only the interface you declare. A component runs with the page's full privileges.

- Pass explicit props to trusted components. Avoid arbitrary DOM attributes, untrusted markup, unrestricted URLs and raw style or class strings. An image URL alone can send data to a third party.
- Validate event payloads and forward the smallest useful value. Keep browser events, secrets, session tokens and private objects in the host.
- Assume visible content can be misleading. Keep confirmation dialogs outside the generated surface. Display the actual operation and arguments from the host.
- Treat diagnostic text as untrusted and potentially sensitive. Avoid logging raw guest data or displaying internal errors.

## Actions

Any mounted action can be requested with arbitrary arguments at any time, including before the first render. Validate business rules and authorize each operation against the current user and resource. A hidden button, a disabled control or a valid schema does not prove user intent.

Expose narrow functions. Avoid general HTTP proxies, unrestricted file operations or code execution. Check how capabilities combine. A script with read access and a communication action may be able to forward the data it reads.

Rate-limit expensive calls and make mutations safe to retry. Cancellation signals stop cooperative work only. Terminating a session cannot undo a completed operation.

## Resource limits

The [protocol](https://github.com/coplane/liquid-surface/blob/main/src/protocol.ts) bounds source and message sizes, tree depth, node count, pending actions and queued interactions. The host normally waits up to 35 seconds for the worker to respond. It allows extra time while a validated host action is pending, so the user can respond to a confirmation. Each interpreter evaluation has a two-minute limit that includes time spent waiting for actions. The host stops waiting for a frame after 125 seconds, even if the script keeps requesting actions.

These limits do not enforce a hard memory ceiling or a total quota across sessions. Large computations, many simultaneous surfaces and expensive host components can still exhaust browser resources. Limit concurrent mounts and keep input, output and component costs small.
