import { Letter } from './Letter'
import { useEffect, useRef, useState } from 'react'
import { chapters, profile } from './data/portfolio'
import { fly, useName } from './sky/Sky'
import { START, type Look } from './sky/engine'
import { glide, holdScroll, motionOK, travel } from './lib/scroll'
import { Link, Live, Rise } from './ui'

const SHORT: Record<string, string> = { scrag: 'Chatbot', rag: 'Search', isl: 'Sign calls', agent: 'AI safety', sentinel: 'Fraud watch' }
const SLIDE = 1.5 // screens of scrolling for each system
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ease = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** What the sky does at each point of the page: [scroll position, moment of the day, height]. */
type Stop = [number, number, number]
const along = (s: Stop[], y: number): [number, number] => {
  if (y <= s[0][0]) return [s[0][1], s[0][2]]
  for (let i = 1; i < s.length; i++) if (y <= s[i][0]) { const k = ease(s[i - 1][0], s[i][0], y); return [mix(s[i - 1][1], s[i][1], k), mix(s[i - 1][2], s[i][2], k)] }
  return [s[s.length - 1][1], s[s.length - 1][2]]
}

const INTRO = 6
let played = false

export function Home() {
  const [flow, setFlow] = useState(() => !motionOK || innerWidth < 900 || innerHeight < 620)
  const [active, setActive] = useState(-1)
  const [lit, setLit] = useState(false)
  const root = useRef<HTMLElement>(null)
  const name = useRef<HTMLHeadingElement>(null)
  const work = useRef<HTMLElement>(null)
  const research = useRef<HTMLElement>(null)
  const hello = useRef<HTMLElement>(null)
  const slides = useRef<(HTMLElement | null)[]>([])
  const ticks = useRef<HTMLUListElement>(null)
  const skip = useRef(() => {})

  useEffect(() => {
    const fit = () => setFlow(!motionOK || innerWidth < 900 || innerHeight < 620)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  useEffect(() => {
    useName(name.current)
    slides.current.forEach((el) => { if (!el) return; el.style.visibility = ''; for (const part of el.children) (part as HTMLElement).style.cssText = '' }) // start clean after a resize
    let vh = 1, workTop = 0, stops: Stop[] = [], helloTop = 0, end = 0
    const measure = () => {
      vh = innerHeight
      const top = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY
      workTop = top(work.current!)
      helloTop = top(hello.current!)
      end = document.documentElement.scrollHeight - vh
      const days = [2, 2.5, 3, 3.6, 4.1]
      const at = flow ? slides.current.map((s) => top(s!) + s!.offsetHeight / 2 - vh / 2) : days.map((_, i) => workTop + (i + 0.5) * SLIDE * vh)
      const rs = top(research.current!), rh = research.current!.offsetHeight
      // the sun sets as Research arrives; on a phone, in the empty sky just before it, never behind the text
      const sunset: Stop[] = flow ? [[rs - vh * 0.58, 4.85, 1.8], [rs - vh * 0.16, 5.6, 1.85]] : [[rs - vh * 0.2, 4.85, 1.8], [rs + vh * 0.22, 5.5, 1.85]]
      stops = [[0, 1, 1.6], [at[0] - vh * 0.75, 1.9, 1.95], ...at.map((y, i) => [y, days[i], 1.95] as Stop), ...sunset, [rs + rh - vh, 5.68, 1.85], [Math.min(end, helloTop), 6, 1.45]]
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root.current!)

    // the opening: stars write the name on the night, morning shines out of the dot of its i, and
    // the camera flies in through that dot. The site is on the other side.
    let t = !motionOK || played || scrollY > 40 || location.hash ? INTRO : 0, rate = 1, last = -9
    played = true
    if (t < INTRO) holdScroll(true)
    else setLit(true)
    document.documentElement.toggleAttribute('data-intro', t < INTRO)
    skip.current = () => { rate = 9 }
    const hurry = (e: Event) => { if (t < INTRO && !(e instanceof KeyboardEvent && ['Tab', 'Shift', 'Meta', 'Alt', 'Control'].includes(e.key))) rate = 9 }
    const evs = ['wheel', 'touchmove', 'keydown'] as const
    evs.forEach((e) => window.addEventListener(e, hurry, { passive: true }))
    let y = scrollY, cur = -2, near = 0, leaving = false, dir = 1, fog = 0, on = t >= INTRO, dark = '', words: HTMLElement | null = name.current
    const foot = root.current!.querySelector<HTMLElement>('.hero-foot')!, bye = hello.current!.querySelector<HTMLElement>('h2')!
    const header = document.querySelector<HTMLElement>('.top')!

    fly((now, dt): Look => {
      if (t < INTRO) {
        t += dt * rate
        if (t >= INTRO) holdScroll(false)
      }
      if (!on && t > 5.1) { on = true; setLit(true); document.documentElement.removeAttribute('data-intro') }
      y = motionOK ? y + (scrollY - y) * (1 - Math.exp(-dt * 14)) : scrollY
      if (Math.abs(scrollY - y) > vh * 2.5) y = scrollY

      const sun = mix(0.9, 1, ease(3, 6, t))
      let [day, high] = along(stops, y)
      day *= sun
      if (!flow) {
        // Scrolling only chooses the system. Its window then arrives, or leaves, on its own, so
        // wherever you stop there is always something finished to look at, never only cloud.
        const u = (y - workTop) / (SLIDE * vh)
        const want_ = u < -0.2 || u > 5.4 ? -1 : Math.max(0, Math.min(4, Math.floor(u + 0.06)))
        if (cur === -2) { setActive((cur = want_)); near = cur < 0 ? 0 : 1 }
        if (want_ !== cur) {
          if (!leaving) { leaving = true; dir = want_ < 0 ? (u < 0 ? -1 : 1) : want_ > cur ? 1 : -1 }
          near = cur < 0 ? 0 : Math.max(0, near - dt / 0.42)
          if (near === 0) { if (cur >= 0) slides.current[cur]!.style.visibility = 'hidden'; setActive((cur = want_)); leaving = false }
        } else { leaving = false; near = cur < 0 ? 0 : Math.min(1, near + dt / 0.95) }
        const el = cur >= 0 ? slides.current[cur] : null
        if (el) {
          const go = leaving ? near * near : 1 - Math.pow(1 - near, 3), off = 1 - go
          // forwards we fly past it; backwards it sinks into the cloud it came from
          const past = leaving === (dir > 0)
          const [h, w, f] = el.children as unknown as HTMLElement[]
          const word = ease(0.35, 1, near)
          el.style.visibility = 'visible'
          w.style.opacity = String(clamp(go * 1.5))
          w.style.transform = near === 1 ? 'none' : past ? `translate3d(0,${off * -5}vh,${off * 260}px)` : `translate3d(0,${off * 44}vh,${off * -240}px) rotateX(${off * 22}deg)`
          h.style.opacity = f.style.opacity = String(word)
          h.style.transform = `translate3d(0,${(past ? -26 : 26) * (1 - word)}px,0)`
          f.style.transform = `translate3d(0,${(past ? -14 : 40) * (1 - word)}px,0)`
        }
        const mist = u > 0.5 && u < 4.9 ? 1 - near : 0
        fog += (mist - fog) * (1 - Math.exp(-dt * (mist > fog ? 9 : 4)))
        if (ticks.current) ticks.current.style.opacity = String(ease(-0.15, 0.05, u) * (1 - ease(4.9, 5.1, u)))
      }
      const night = day < 1.45 || day > 4.62 ? '1' : ''
      if (night !== dark) { dark = night; night ? (header.dataset.night = '') : delete header.dataset.night }

      foot.parentElement!.style.setProperty('--foot', String(1 - ease(vh * 0.12, vh * 0.42, y)))

      // at the end the same stars come back and write the goodbye
      const far = helloTop + Math.min(0, end - helloTop)
      const last_ = ease(far - vh * 0.5, far - vh * 0.02, y)
      const want = y > vh * 3 ? bye : name.current!
      if (want !== words) useName((words = want))
      bye.style.opacity = String(motionOK ? ease(0.72, 1, last_) : 1)
      const opening = t < INTRO
      return {
        ...START,
        day,
        y: high - fog * 0.6 + (1 - sun) * 0.25,
        z: (y / vh) * 3 + now * 0.05 - 1.5 * Math.pow(1 - clamp((t - 3) / 3), 3),
        pitch: mix(0.3, 0.12, sun) + last_ * 0.1,
        clear: mix(3, 0.3, fog),
        lid: 1 - ease(vh * 0.5, vh * 1.1, y),
        fog: fog * 0.13,
        veil: ease(0.2, 1, fog) * 0.72,
        name: y > vh * 3 ? 0 : ease(4.85, 5.9, t) * (1 - ease(vh * 0.2, vh * 0.6, y)),
        nameUp: y > vh * 3 ? y / vh : (y / vh) * 0.42 - 0.07 * Math.pow(1 - clamp((t - 4.5) / 1.5), 3),
        dust: opening ? ease(0.1, 0.9, t) * (1 - ease(2.7, 4, t)) : last_ * (1 - ease(0.86, 1, last_) * 0.88),
        gate: opening,
        open: ease(2.35, 3.1, t),
        dive: Math.pow(clamp((t - 3.05) / 2), 1.45) * (1.45 - 0.45 * clamp((t - 3.05) / 2)),
        written: ease(1.7, 2.7, t),
        toName: opening ? ease(0.3, 2.5, t) : ease(0.1, 0.95, last_),
      }
    })
    return () => {
      ro.disconnect()
      holdScroll(false)
      document.documentElement.removeAttribute('data-intro')
      evs.forEach((e) => window.removeEventListener(e, hurry))
      delete header.dataset.night
    }
  }, [flow])

  const jump = (i: number) => glide(work.current!.getBoundingClientRect().top + scrollY + (i + 0.5) * SLIDE * innerHeight)

  return (
    <main ref={root} className={`${lit ? 'lit' : ''} ${flow ? 'flow' : ''}`}>
      <section className="hero night" id="top">
        <h1 ref={name} className="display name" aria-label="Saagnik Mondal">
          <span data-line>Saagnik</span><span className="gap">{' '}</span><span data-line>Mondal</span>
        </h1>
        <div className="hero-foot">
          <p className="up">AI engineer. I build chatbots that check their own answers, assistants that are harder to trick, and vision that runs on your own device.</p>
          <div className="up" style={{ ['--d' as string]: '0.15s' }}>
            <a className="pill" href="#work" onClick={(e) => { e.preventDefault(); travel('work') }}>See it working</a>
          </div>
        </div>
        <button className="skip" onClick={() => skip.current()}>Skip</button>
      </section>

      <section className="work" id="work" ref={work} data-first={flow ? undefined : SLIDE * 0.5} aria-label="Five AI systems" style={flow ? undefined : { height: `${(SLIDE * 5 + 1) * 100}svh` }}>
        <div className="frame">
          {!flow && (
            <ul className="ticks" ref={ticks}>
              {chapters.map((c, i) => (
                <li key={c.id}><button onClick={() => jump(i)} aria-current={active === i || undefined}>{SHORT[c.id]}</button></li>
              ))}
            </ul>
          )}
          {chapters.map((c, i) => (
            <article className="slide" key={c.id} ref={(el) => { slides.current[i] = el }}>
              <h2 className="display">{c.title}</h2>
              <div className="win">{flow ? <Lazy id={c.id} /> : active === i && <Live id={c.id} />}</div>
              <div className="foot">
                <div>
                  <p>{c.summary}</p>
                  <Link className="more" to={`/work/${c.id}`}>How it works</Link>
                </div>
                <p className="num"><b>{c.headline.replaceAll(' ', '')}</b><span>{c.headlineLabel}</span></p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="research" id="research" ref={research}>
        <Rise><h2 className="display">Research</h2></Rise>
        <Rise className="row">
          <h3 className="display">A diagnosis AI that is honest about how sure it is</h3>
          <div>
            <p>It suggests which tropical disease a patient may have. When it says 90% sure, it should be right about 9 times in 10.</p>
            <p>Lead author. Accepted, National Conference on Advanced Computing in Sustainable Development, 2025.</p>
          </div>
          <p className="num"><b>1.02%</b><span>gap between how sure it is and how often it is right</span></p>
        </Rise>
        <Rise className="row">
          <h3 className="display">Does a second check keep AI answers true?</h3>
          <div>
            <p>We tested whether re-ranking the search results helps an AI stick to its sources.</p>
            <p>Co-author, JGEC team. Submitted to ICRCICN 2027.</p>
          </div>
          <p className="num"><b>300</b><span>claims in my own test of the idea</span></p>
        </Rise>
        <Rise className="row">
          <h3 className="display">leakcheck finds test answers hidden in the training data</h3>
          <div>
            <p>A small tool that shows when a model looks better than it is. In one public dataset, 980 of 1,409 test rows were already in the training file.</p>
            <p><a className="more" href="https://github.com/Saagnik-Mondal/leakcheck" target="_blank" rel="noreferrer">leakcheck on GitHub</a></p>
          </div>
          <p className="num"><b>69.6%</b><span>of that test file had leaked</span></p>
        </Rise>
      </section>

      <section className="hello night" id="hello" ref={hello}>
        <div className="end">
          <div>
            <h2 className="display"><span data-line>Let’s work</span>{' '}<span data-line>together</span></h2>
            <p className="say">I’m looking for 2027 AI engineering internships and <span style={{ whiteSpace: 'nowrap' }}>full-time</span> roles.</p>
            <div className="links">
              <a className="pill ghost" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <a className="pill ghost" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
            </div>
          </div>
          <Letter />
        </div>
        <footer>
          <p>B.Tech in Computer Science at Jalpaiguri Government Engineering College, class of 2027. Trained in AI and ML at Vishlesan i-Hub, IIT Patna.</p>
        </footer>
      </section>
    </main>
  )
}

/** On phones, an app starts only when its window comes near. */
function Lazy({ id }: { id: (typeof chapters)[number]['id'] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '30% 0px' })
    io.observe(ref.current!)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} style={{ height: '100%' }}>{on && <Live id={id} />}</div>
}
