import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, Play } from 'lucide-react'
import { Header, Footer } from './ui/chrome'
import { Diagram } from './ui/diagram'
import type { Example } from './ui/examples'
import { Walkthrough } from './ui/walkthrough'
import { Playground } from './ui/playground'
import './style.css'
import './ui/showcase.css'

function Home() {
  const [stage, setStage] = useState(0)
  const [name, select] = useState<Example>('planner')
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <h1>Generative UI in TypeScript</h1>
          <p>
            Agents build interactive views with your React components. You decide which data and
            actions they can use.
          </p>
          <div className="hero-links">
            <a className="button primary" href="./docs.html">
              Get started <ArrowRight />
            </a>
            <a className="button" href="#playground">
              <Play />
              Open playground
            </a>
          </div>
        </section>
        <Diagram inspect={setStage} />
        <Walkthrough stage={stage} setStage={setStage} tryPricing={() => select('pricing')} />
        <Playground name={name} select={select} />
      </main>
      <Footer />
    </>
  )
}
createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <Home />
  </StrictMode>,
)
