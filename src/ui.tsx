import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DEMOS } from './demo'
import type { ChapterId } from './data/portfolio'

/** A project's app in its window, used by a pointer like a person would; it starts over at the end. */
export function Live({ id }: { id: ChapterId }) {
  const demo = DEMOS[id]
  const [loop, setLoop] = useState(0)
  return (
    <div className="window" aria-hidden>
      <header><i><b /></i><span>{demo.title}</span><span>{demo.tag ?? 'Example data'}</span></header>
      <div className="sc-win"><demo.App key={loop} onEnd={() => setLoop((n) => n + 1)} /></div>
    </div>
  )
}

/** Fades its content up the first time it is seen. */
export function Rise({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.in = ''; io.disconnect() } }, { rootMargin: '0px 0px -14% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`rise ${className}`}>{children}</div>
}

/** Where the site lives: '' on its own domain, '/portfolio-sky' on GitHub Pages. */
export const base = import.meta.env.BASE_URL.replace(/\/$/, '')

/** Moves between pages without reloading, so the sky never stops. */
export function go(to: string) {
  history.pushState(null, '', base + to)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
export function Link({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <a href={base + to} className={className} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to) }}>
      {children}
    </a>
  )
}
