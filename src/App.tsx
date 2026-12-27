import { useEffect, useLayoutEffect, useState } from 'react'
import { Home } from './Home'
import { Case } from './Case'
import { Sky } from './sky/Sky'
import { chapters } from './data/portfolio'
import { glide, startScroll, travel } from './lib/scroll'
import { base, go, Link } from './ui'

const where = () => location.pathname.slice(base.length) || '/'

const HOME = 'Saagnik Mondal, AI engineer'
let homeY = 0

// A reload always starts from the top, with the opening. Only a fresh visit to a link like /#work goes there.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
const tidy = () => { if (location.hash) history.replaceState(history.state, '', location.pathname) }
if ((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'reload') tidy()

export default function App() {
  const [path, setPath] = useState(where)
  const id = path.match(/^\/work\/([a-z]+)\/?$/)?.[1]
  const c = chapters.find((x) => x.id === id)

  useEffect(() => startScroll(), [])
  useEffect(() => {
    let here = where()
    const pop = () => { if (here === where()) return; here = where(); setPath(here) }
    const track = () => { if (!/^\/work\//.test(here)) homeY = scrollY }
    window.addEventListener('popstate', pop)
    window.addEventListener('scroll', track, { passive: true })
    return () => { window.removeEventListener('popstate', pop); window.removeEventListener('scroll', track) }
  }, [])
  useLayoutEffect(() => {
    document.title = c ? `${c.title}, Saagnik Mondal` : HOME
    // coming back from a project returns to where you were
    glide(c ? 0 : homeY, true)
    if (!c && location.hash) {
      const id = requestAnimationFrame(() => travel(location.hash.slice(1), true)), later = setTimeout(tidy, 500)
      return () => { cancelAnimationFrame(id); clearTimeout(later) }
    }
  }, [path])

  const to = (hash: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    if (c) { homeY = 0; go('/' + hash) } else travel(hash.slice(1))
  }
  return (
    <>
      <Sky />
      <header className="top">
        {c ? <Link to="/" className="logo"><span className="sig" /><span className="sr-only">Saagnik Mondal, home</span></Link> : <a href="#top" className="logo" onClick={to('#top')}><span className="sig" /><span className="sr-only">Saagnik Mondal, back to the top</span></a>}
        <nav aria-label="Main">
          <span className="chip">
            <a href={base + '/#work'} onClick={to('#work')}>Work</a>
            <a href={base + '/#research'} onClick={to('#research')}>Research</a>
          </span>
          <a className="pill" href={base + '/#hello'} onClick={to('#hello')}>Contact me</a>
        </nav>
      </header>
      {c ? <Case key={c.id} id={c.id} /> : <Home />}
    </>
  )
}
