import { useEffect } from 'react'
import { chapters } from './data/portfolio'
import { fly, useName } from './sky/Sky'
import { START } from './sky/engine'
import { Link, Live } from './ui'

/** One project in plain words, high above the clouds at the hour it has on the home page. */
export function Case({ id }: { id: string }) {
  const i = chapters.findIndex((c) => c.id === id)
  const c = chapters[i], next = chapters[(i + 1) % chapters.length]
  useEffect(() => {
    useName(null)
    const day = [2, 2.5, 3, 3.6, 4.1][i]
    let y = 0
    fly((now, dt) => {
      y += (scrollY - y) * Math.min(1, dt * 10)
      return { ...START, day, y: 2.15, z: 40 + i * 17 + (y / innerHeight) * 2 + now * 0.11, pitch: 0.16, clear: 2.4 }
    })
  }, [i])
  return (
    <main className="case">
      <h1 className="display">{c.title}</h1>
      <p className="lead">{c.summary}</p>
      <div className="win"><Live id={c.id} /></div>
      <div className="sheet">
        {c.steps.map((s) => (
          <section key={s.label}>
            <h2>{s.label}</h2>
            <p>{s.value && <b>{s.value.replaceAll(' ', '')}</b>}{s.text}</p>
          </section>
        ))}
        <section>
          <h2>Built with</h2>
          <p>{c.tech.join(', ')}</p>
        </section>
        {c.credit && <section><h2>Credit</h2><p>{c.credit}</p></section>}
      </div>
      <div className="next">
        {c.link ? <a className="pill" href={c.link} target="_blank" rel="noreferrer">See the code on GitHub</a> : <span>{c.note}</span>}
        <Link className="more" to={`/work/${next.id}`}>Next: {next.title}</Link>
      </div>
    </main>
  )
}
