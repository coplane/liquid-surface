import { useState } from 'react'
import {
  Cpu,
  PanelsTopLeft,
  SquareFunction,
  Layers,
  Component as Components,
  Braces,
  Gauge,
  ChartNoAxesColumn,
  SlidersHorizontal,
  MessageSquare,
  ArrowUpRight,
} from 'lucide-react'
import { PricingDemo } from '../PricingDemo'
import { examples } from './examples'
import { Syntax } from './code'

const { source: price, request } = examples.pricing
const [controls, indent] = price.match(/^( *)<Stepper\b.*?<Meter\b.*?\/>/ms)!
const snippet = controls.trim().replaceAll('\n' + indent, '\n')
const symbols = {
  Stack: Layers,
  Metric: Gauge,
  Meter: ChartNoAxesColumn,
  Stepper: SlidersHorizontal,
}

function Connector({ join = false }: { join?: boolean }) {
  return (
    <div className="wire" aria-hidden="true">
      <svg viewBox="0 0 100 200" preserveAspectRatio="none">
        {join ? (
          <path d="M0 45H24Q44 45 44 64V82Q44 100 62 100H100M0 155H24Q44 155 44 136V118Q44 100 62 100" />
        ) : (
          <path d="M0 100H100" />
        )}
      </svg>
    </div>
  )
}

function Exchange({ send, receive }: { send: string; receive: string }) {
  return (
    <div className="exchange">
      <div className="outgoing">
        <span>
          <span className="sr-only">Worker to app. </span>
          {send}
        </span>
      </div>
      <div className="incoming">
        <span>
          <span className="sr-only">App to worker. </span>
          {receive}
        </span>
      </div>
    </div>
  )
}

function Execution({ active }: { active: boolean }) {
  return (
    <div className="execution" id="execution" inert={!active}>
      <a href="./docs.html#security" className="module worker">
        <span className="module-name">
          <Cpu /> Web Worker <ArrowUpRight className="peek" />
        </span>
        <span className="task-copy">Sucrase compiles the agent’s TSX into JavaScript.</span>
        <span className="module logic">
          <span className="module-name">
            <Braces /> Psychoscript
          </span>
          <span className="task-copy">
            The interpreter runs the script, tracks state and handles events. The script has no
            direct access to the DOM or network.
          </span>
        </span>
      </a>
      <div className="protocol">
        <span className="protocol-title">Message protocol</span>
        <Exchange send="Component tree" receive="Event data" />
        <Exchange send="Action call" receive="Action result" />
      </div>
      <a href="./docs.html#components" className="module">
        <span className="module-name">
          <PanelsTopLeft /> Native React rendering <ArrowUpRight className="peek" />
        </span>
        <span className="task-copy">
          Liquid Surface checks components and props against your catalog. React renders the UI in
          your page.
        </span>
      </a>
      <a href="./docs.html#actions" className="module">
        <span className="module-name">
          <SquareFunction /> App actions <ArrowUpRight className="peek" />
        </span>
        <span className="task-copy">
          The script can call actions you register in your app. Liquid Surface checks the arguments
          and results.
        </span>
      </a>
    </div>
  )
}

export function Diagram({ inspect }: { inspect: (stage: number) => void }) {
  const [showRuntime, setShowRuntime] = useState(false)
  return (
    <figure className="figure wrap" aria-label="How Liquid Surface builds and runs an interface">
      <div className="segmented diagram-switch" role="group" aria-label="Diagram view">
        <button
          aria-pressed={!showRuntime}
          aria-controls="build"
          onClick={() => setShowRuntime(false)}
        >
          How it’s built
        </button>
        <button
          aria-pressed={showRuntime}
          aria-controls="execution"
          onClick={() => setShowRuntime(true)}
        >
          How it runs
        </button>
      </div>
      <div className="diagram-views">
        <div className="diagram" id="build" inert={showRuntime}>
          <div className="inputs">
            <a href="#example-source" className="module task" onClick={() => inspect(1)}>
              <span className="module-name">
                <MessageSquare />
                User prompt
                <ArrowUpRight className="peek" />
              </span>
              <span className="task-copy">{request}</span>
            </a>
            <a href="#example-source" className="module library" onClick={() => inspect(0)}>
              <span className="module-name">
                <Components />
                Component catalog
                <ArrowUpRight className="peek" />
              </span>
              <span className="parts">
                {Object.entries(symbols).map(([name, Icon]) => (
                  <span key={name}>
                    <Icon />
                    {name}
                  </span>
                ))}
              </span>
            </a>
          </div>
          <Connector join />
          <a href="#example-source" className="module logic" onClick={() => inspect(2)}>
            <span className="module-name">
              <Braces />
              Agent code<span className="file-tag">TSX</span>
            </span>
            <code className="syntax">
              <Syntax source={snippet} />
            </code>
            <span className="view-link">
              View full code <ArrowUpRight />
            </span>
          </a>
          <Connector />
          <div className="module result">
            <div className="module-name">
              <span className="live-dot" />
              Live interface
            </div>
            <PricingDemo />
          </div>
        </div>
        <Execution active={showRuntime} />
      </div>
    </figure>
  )
}
