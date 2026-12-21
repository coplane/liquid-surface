import { ArrowDownRight, ArrowLeft, ArrowRight } from 'lucide-react'
import mount from '../PricingDemo.tsx?raw'
import { Code, CopyButton, Prompt } from './code'
import { examples, promptFor } from './examples'

const steps = [
  {
    title: 'Register your components',
    body: (
      <>
        Pick components from your design system. Declare the props they accept with Zod and use{' '}
        <code>event()</code> for callbacks.
      </>
    ),
    filename: 'pricing.tsx',
    source: examples.pricing.catalog,
  },
  {
    title: 'Send the catalog and prompt',
    body: (
      <>
        <code>catalog.prompt()</code> describes those components and the shape of the input. Send it
        to your model along with the user’s request.
      </>
    ),
    filename: 'Prompt',
    source: promptFor('pricing'),
  },
  {
    title: 'See what the agent writes',
    body: (
      <>
        Here’s one possible response. The agent keeps the seat count in a variable and calculates
        the price in a function. Each click updates the count and runs <code>render()</code> again.
      </>
    ),
    filename: 'price.tsx',
    source: examples.pricing.source,
  },
  {
    title: 'Render it in React',
    body: (
      <>
        Pass the TSX string to <code>Surface</code>. Psychoscript runs it in a Web Worker. PsychoUI
        checks the result against your catalog before React renders it in the page.
      </>
    ),
    filename: 'PricingDemo.tsx',
    source: mount.trim(),
  },
]

export function Walkthrough({
  stage,
  setStage,
  tryPricing,
}: {
  stage: number
  setStage: (index: number) => void
  tryPricing: () => void
}) {
  const step = steps[stage]!
  return (
    <section className="wrap walkthrough section" id="how-it-works">
      <h2>How it works</h2>
      <p className="section-copy">
        In the calculator above, your app supplies the seat picker. The agent writes the discount
        rule as a TypeScript function, so you don’t need to encode calculations and event handlers
        in JSON.
      </p>
      <div className="walk-grid">
        <div className="steps" role="group" aria-label="Pricing example steps">
          {steps.map((item, index) => (
            <div key={item.title} className={index === stage ? 'step-block active' : 'step-block'}>
              <button
                aria-expanded={index === stage}
                aria-controls="example-source"
                onClick={() => setStage(index)}
              >
                <span>{index + 1}</span>
                {item.title}
              </button>
              {index === stage && <p>{item.body}</p>}
            </div>
          ))}
        </div>
        <div className="code-window" id="example-source">
          <div className="toolbar">
            <span className="filename">{step.filename}</span>
            <CopyButton text={step.source} label={stage === 1 ? 'Copy prompt' : 'Copy code'} />
          </div>
          {stage === 1 ? (
            <Prompt {...examples.pricing} />
          ) : (
            <Code key={stage} source={step.source} />
          )}
          <div className="code-footer">
            <a href="#playground" onClick={tryPricing}>
              Edit in playground <ArrowDownRight />
            </a>
            <div className="step-buttons">
              <span aria-live="polite">
                {stage + 1} / {steps.length}
              </span>
              <button
                className="icon"
                aria-label="Previous step"
                disabled={!stage}
                onClick={() => setStage(stage - 1)}
              >
                <ArrowLeft />
              </button>
              <button
                className="icon"
                aria-label="Next step"
                disabled={stage === steps.length - 1}
                onClick={() => setStage(stage + 1)}
              >
                <ArrowRight />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
