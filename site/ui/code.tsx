import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Highlight, type PrismTheme } from 'prism-react-renderer'
import { name, peerDependencies } from '../../package.json'

const theme: PrismTheme = { plain: {}, styles: [] }

export function Syntax({ source, language = 'tsx' }: { source: string; language?: string }) {
  return (
    <Highlight code={source} language={language} theme={theme}>
      {({ tokens, getTokenProps }) => (
        <>
          {tokens.map((line, i) => (
            <span key={i} className="line">
              {line.map((token, j) =>
                token.empty ? null : <span key={j} {...getTokenProps({ token })} />,
              )}
              {i === tokens.length - 1 ? '' : '\n'}
            </span>
          ))}
        </>
      )}
    </Highlight>
  )
}

export function CopyButton({ text, label = 'Copy code' }: { text: string; label?: string }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Copied')
    } catch {
      setStatus('Clipboard unavailable')
    }
    window.setTimeout(() => setStatus(''), 1800)
  }
  return (
    <button className="icon copy" type="button" title={label} aria-label={label} onClick={copy}>
      {status === 'Copied' ? <Check /> : <Copy />}
      <span role="status">{status}</span>
    </button>
  )
}

const install = `pnpm add ${name} zod@${peerDependencies.zod}`

export function InstallCommand({ command = install }: { command?: string }) {
  return (
    <div className="install">
      <code>{command}</code>
      <CopyButton text={command} label="Copy install command" />
    </div>
  )
}

export function Code({
  source,
  language = 'tsx',
  edit,
}: {
  source: string
  language?: string
  edit?: (value: string) => void
}) {
  return (
    <div className="code-scroll" tabIndex={edit ? undefined : 0}>
      <div className="sheet">
        <pre className="syntax numbered" aria-hidden={!!edit}>
          <code>
            {source.length > 20000 ? source : <Syntax source={source} language={language} />}
          </code>
        </pre>
        {edit && (
          <textarea
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            aria-label="Surface source"
            value={source}
            onChange={(e) => edit(e.currentTarget.value)}
          />
        )}
      </div>
    </div>
  )
}

export function Prompt({ request, instructions }: { request: string; instructions: string }) {
  return (
    <div className="read-prompt" tabIndex={0}>
      <strong>User request</strong>
      <p>{request}</p>
      <strong>
        System instructions from <code>catalog.prompt()</code>
      </strong>
      <pre>{instructions}</pre>
    </div>
  )
}
