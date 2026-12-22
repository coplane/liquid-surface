import { useState, type KeyboardEvent } from 'react'
import { Braces, Check, Play, RotateCcw } from 'lucide-react'
import { Surface } from '@coplane/liquid-surface'
import { catalog } from '../catalog'
import { pricing } from '../pricing'
import { Code, CopyButton, Prompt } from './code'
import { examples, type Example, promptFor } from './examples'

const issues = [
  { id: 'ENG-34', title: 'Keyboard shortcuts', points: 3 },
  { id: 'ENG-38', title: 'Export activity log', points: 5 },
  { id: 'ENG-43', title: 'Saved searches', points: 2 },
]

function Sprint({
  source,
  version,
  onError,
}: {
  source: string
  version: number
  onError: (error: Error) => void
}) {
  const [saved, setSaved] = useState<string[]>([])
  function plan({ ids }: { ids: string[] }) {
    const selected = issues.filter((issue) => ids.includes(issue.id))
    if (selected.length !== ids.length) throw new Error('Unknown or duplicate issue')
    if (selected.reduce((n, issue) => n + issue.points, 0) > 8)
      throw new Error('Sprint capacity exceeded')
    setSaved(ids)
    return 'Saved ' + ids.length + ' issues.'
  }
  return (
    <>
      <article>
        <Surface
          key={version}
          catalog={catalog}
          input={{ issues }}
          source={source}
          loading="Starting worker…"
          onError={onError}
          actions={{ plan }}
        />
      </article>
      <aside className="host-state">
        <span>{saved.length ? <Check /> : <Braces />} Host state</span>
        <code>{saved.length ? saved.join(' · ') : 'No plan saved yet'}</code>
      </aside>
    </>
  )
}

function Demo({ name }: { name: Example }) {
  const example = examples[name]
  const [draft, setDraft] = useState(example.source)
  const [run, setRun] = useState({ source: example.source, version: 0 })
  const [panel, setPanel] = useState<'TSX' | 'Catalog' | 'Prompt'>('TSX')
  const [error, setError] = useState('')
  function execute(source = draft) {
    setError('')
    setPanel('TSX')
    setRun({ source, version: run.version + 1 })
  }
  function keyboard(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      execute()
    }
  }
  const text = panel === 'Prompt' ? promptFor(name) : panel === 'Catalog' ? example.catalog : draft
  const onError = (e: Error) => setError(e.message)
  return (
    <>
      <div className="request">
        <span>Prompt</span>
        <p>{example.request}</p>
      </div>
      <div className="workspace">
        <div className="source" onKeyDown={keyboard}>
          <div className="toolbar">
            <div className="tabs" role="group" aria-label="Example files">
              {(['TSX', 'Catalog', 'Prompt'] as const).map((item) => (
                <button key={item} aria-pressed={panel === item} onClick={() => setPanel(item)}>
                  {item}
                </button>
              ))}
            </div>
            <CopyButton text={text} label={panel === 'Prompt' ? 'Copy prompt' : 'Copy code'} />
          </div>
          {panel === 'Prompt' ? (
            <Prompt {...example} />
          ) : (
            <Code key={panel} source={text} edit={panel === 'TSX' ? setDraft : undefined} />
          )}
          <div className="code-footer">
            <button
              className="reset"
              onClick={() => {
                setDraft(example.source)
                execute(example.source)
              }}
              title="Restore the original code"
            >
              <RotateCcw />
              Reset
            </button>
            <div className="run-actions">
              {draft !== run.source && <span>Edited</span>}
              <button
                className="button primary run"
                aria-label="Run"
                title="Run TSX (Ctrl or ⌘ + Enter)"
                onClick={() => execute()}
              >
                <Play />
                Run
              </button>
            </div>
          </div>
        </div>
        <section className="preview" aria-label="Preview">
          <div className="toolbar">
            <span className="live-dot" />
            <span>Live preview</span>
          </div>
          <div className="preview-inner">
            {name === 'pricing' ? (
              <article className="calculator">
                <Surface
                  key={run.version}
                  source={run.source}
                  input={{ seats: 6 }}
                  catalog={pricing}
                  loading="Starting worker…"
                  onError={onError}
                />
              </article>
            ) : (
              <Sprint source={run.source} onError={onError} version={run.version} />
            )}
            {error && (
              <pre className="error" role="status">
                {error}
              </pre>
            )}
          </div>
        </section>
      </div>
    </>
  )
}

export function Playground({ name, select }: { name: Example; select: (name: Example) => void }) {
  return (
    <section className="wrap section playground" id="playground">
      <div className="section-title">
        <h2>Playground</h2>
        <div role="group" aria-label="Examples" className="segmented">
          {(['planner', 'pricing'] as const).map((id) => (
            <button key={id} aria-pressed={name === id} onClick={() => select(id)}>
              {examples[id].name}
            </button>
          ))}
        </div>
      </div>
      <p className="play-intro">
        Edit a sample agent response and press Run. The code runs in your browser without a model or
        API key.
      </p>
      <Demo key={name} name={name} />
    </section>
  )
}
