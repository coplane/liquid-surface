import { ArrowUpRight, ArrowUp, Menu, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { name, version } from '../../package.json'

export const npmUrl = `https://www.npmjs.com/package/${name}`

function Wordmark() {
  return (
    <a className="wordmark" href="./">
      <img src="./favicon.svg" alt="" width="30" height="30" />
      Liquid Surface
    </a>
  )
}

export function Header({ docs = false }: { docs?: boolean }) {
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])
  return (
    <header
      className="site-header"
      id="top"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          menuButton.current?.focus()
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <div className="wrap nav-inner">
        <div className="brand">
          <Wordmark />
          <a href="https://coplane.com" className="byline">
            by <img src="./coplane.svg" alt="CoPlane" width="68" height="20" />
          </a>
        </div>
        <button
          ref={menuButton}
          className="nav-menu icon"
          aria-controls="navigation"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          aria-label="Main"
          id="navigation"
          className={open ? 'expanded' : ''}
          onClick={() => setOpen(false)}
        >
          <a href="./#how-it-works">How it works</a>
          <a href="./#playground">Playground</a>
          <a href="./docs.html#security">Security</a>
          <a className="nav-docs" href="./docs.html" aria-current={docs ? 'page' : undefined}>
            Docs <ArrowUpRight />
          </a>
        </nav>
      </div>
    </header>
  )
}
export function Footer() {
  return (
    <footer className="site-footer wrap">
      <Wordmark />
      <a className="version" href={npmUrl}>
        npm v{version} <ArrowUpRight />
      </a>
      <nav aria-label="Footer">
        <a href="https://github.com/coplane/liquid-surface">GitHub</a>
        <a href="./docs.html">Documentation</a>
        <a href="./docs.html#security">Security</a>
        <a href="#top">
          Back to top <ArrowUp />
        </a>
      </nav>
    </footer>
  )
}
