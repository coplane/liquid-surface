import {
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
const formula = price
  .slice(price.indexOf('function price'), price.indexOf('function render'))
  .trim()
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

export function Diagram({ inspect }: { inspect: (stage: number) => void }) {
  return (
    <figure className="figure wrap" aria-label="How an agent builds a seat calculator">
      <div className="diagram">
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
            <Syntax source={formula} />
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
    </figure>
  )
}
