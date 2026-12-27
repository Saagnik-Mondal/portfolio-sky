import { useEffect, useRef, type RefObject } from 'react'
import { motionOK } from './lib/scroll'

export type Mood = 'idle' | 'oops' | 'busy' | 'sorry' | 'away'

const BODY = 'M80 36C98 36 112 28 121 8 133 24 139 52 139 86c0 46-23 74-59 74s-59-28-59-74C21 52 27 24 39 8c9 20 23 28 41 28Z'
const Wing = () => (
  <g className="d-arm">
    <g className="d-tip">
      <path d="M-14-15C-34-24-60-20-76-6c-6 6-1 12 7 9-5 8 3 14 11 9-3 9 6 13 13 7 5 7 20 5 29-3Z" fill="#4a52cf" />
      <path d="M-14-15C-34-24-60-20-76-6c-3 3-3 6-1 8 14-10 38-14 63-6Z" fill="#6670ea" />
    </g>
    <path d="M14-13C0-22-22-22-32-10c-6 12 2 26 18 28 14 2 28-4 30-14Z" fill="#5a63de" />
  </g>
)

/**
 * The owl that delivers the letter. Its own marks: ears that make a crescent moon, stars on the
 * forehead, a moon in each eye and a sunset scarf. It watches what you write; see flight.ts for Send.
 */
export function Owl({ mood, here, form }: { mood: Mood; here: boolean; form: RefObject<HTMLFormElement> }) {
  const ref = useRef<HTMLDivElement>(null)

  // It looks at the words being typed; otherwise at the pointer. In flight, flight.ts sets data-gaze.
  useEffect(() => {
    if (!motionOK) return
    const el = ref.current!, ink = document.createElement('canvas').getContext('2d')!
    let px = innerWidth * 0.3, py = innerHeight * 0.6, x = 0, y = 0, id = 0
    const move = (e: PointerEvent) => { px = e.clientX; py = e.clientY }
    const tick = () => {
      const a = document.activeElement as HTMLInputElement | null
      let gx: number, gy: number
      if (el.dataset.gaze) [gx, gy] = el.dataset.gaze.split(' ').map(Number)
      else {
        const o = el.getBoundingClientRect()
        let tx = px, ty = py
        if (a && a.name && form.current?.contains(a)) {
          const r = a.getBoundingClientRect(), css = getComputedStyle(a), rows = a.value.split('\n')
          ink.font = `${css.fontSize} ${css.fontFamily}`
          const w = ink.measureText(rows[rows.length - 1]).width
          tx = r.left + (w % r.width); ty = r.top + Math.min(r.height, 32 * (rows.length - 0.5 + Math.floor(w / r.width)))
        }
        const dx = tx - (o.left + o.width / 2), dy = ty - (o.top + o.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 170)
        gx = (dx / d) * k; gy = (dy / d) * k
      }
      x += (gx - x) * 0.13; y += (gy - y) * 0.13
      el.style.setProperty('--lx', x.toFixed(3)); el.style.setProperty('--ly', y.toFixed(3))
      id = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(id); if (e.isIntersecting) id = requestAnimationFrame(tick) })
    io.observe(form.current!); addEventListener('pointermove', move, { passive: true })
    return () => { io.disconnect(); cancelAnimationFrame(id); removeEventListener('pointermove', move) }
  }, [form])

  return (
    <div className="owl" data-mood={mood} data-here={here || undefined} ref={ref} aria-hidden>
      <div className="owl-y"><svg viewBox="0 0 160 170">
        <defs>
          <clipPath id="o-b"><path d={BODY} /></clipPath>
          <clipPath id="o-e"><circle cx="56" cy="76" r="25" /><circle cx="104" cy="76" r="25" /></clipPath>
        </defs>
        <g className="d-body">
          <g transform="translate(27 112)"><Wing /></g>
          <g transform="matrix(-1 0 0 1 133 112)"><Wing /></g>
          <path d="M55 160v4M64 161v5M73 160v4M87 160v4M96 161v5M105 160v4" stroke="#ffb02e" strokeWidth="8" strokeLinecap="round" />
          <path d={BODY} fill="#7681f7" stroke="#7681f7" strokeWidth="5" strokeLinejoin="round" />
          <g clipPath="url(#o-b)">
            <path d="M139 40c4 60-10 104-59 106-28 1-44-8-56-24 8 34 28 44 56 44 48 0 66-40 66-84Z" fill="#5f69e6" />
            <ellipse cx="80" cy="150" rx="35" ry="30" fill="#fff3e4" />
            <path d="M60 140q5 7 10 0M75 140q5 7 10 0M90 140q5 7 10 0M67 150q5 7 10 0M82 150q5 7 10 0" fill="none" stroke="#ffc9a6" strokeWidth="3.4" strokeLinecap="round" />
          </g>
          <path d="M80 40.500l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500ZM63 34.500l1 2.700 2.700 1-2.700 1-1 2.700-1-2.700-2.700-1 2.700-1ZM97 34.500l1 2.700 2.700 1-2.700 1-1 2.700-1-2.700-2.700-1 2.700-1Z" fill="#fff" />
          <path d="M26 107q54 27 108 0l-2 15q-52 27-104 0Z" fill="#ff705c" stroke="#ff705c" strokeWidth="4" strokeLinejoin="round" />
          <path d="M31 121q49 23 98 0" fill="none" stroke="#e2503f" strokeWidth="3.4" strokeLinecap="round" />
          <g className="d-scarf"><path d="M103 121c-2 11-3 20-2 29l17-1c2-9 2-19 0-29Z" fill="#ff705c" stroke="#ff705c" strokeWidth="3" strokeLinejoin="round" /><path d="M101 143l17-1" stroke="#ffd9a0" strokeWidth="3.4" /><path d="M103 151v5M109.500 151v5M116 150v5" stroke="#ff705c" strokeWidth="3.4" strokeLinecap="round" /></g>
          <rect x="101" y="112" width="19" height="15" rx="6" fill="#e2503f" />
          <g className="d-face">
            <path d="M80 58C72 42 48 38 34 50 20 62 21 88 34 100c14 12 36 10 46-4 10 14 32 16 46 4 13-12 14-38 0-50-14-12-38-8-46 8Z" fill="#c8cfff" />
            <circle cx="56" cy="76" r="25" fill="#fff" /><circle cx="104" cy="76" r="25" fill="#fff" />
            <g clipPath="url(#o-e)">
              <g className="d-look">
                {[58, 102].map((x) => <g key={x} className="d-pupil" style={{ transformOrigin: `${x}px 77px` }}><circle cx={x} cy="77" r="16" fill="#191d4d" /><path d={`M${x - 1} 65.500a7.600 7.600 0 1 0 5.500 11.600 8.400 8.400 0 0 1-5.500-11.600Z`} fill="#fff" /><circle cx={x + 6} cy="84" r="2.400" fill="#8e98ff" /></g>)}
              </g>
              <g className="d-lids"><g className="d-lid l"><rect x="22" y="-6" width="58" height="56" fill="#98a2ff" /><path d="M22 50h58" stroke="#5f69e6" strokeWidth="4" /></g><g className="d-lid r"><rect x="80" y="-6" width="58" height="56" fill="#98a2ff" /><path d="M80 50h58" stroke="#5f69e6" strokeWidth="4" /></g></g>
            </g>
            <path className="d-jaw" d="M72 99q8 5 16 0-2 12-8 12t-8-12Z" fill="#d9463b" />
            <path d="M80 85c9 0 14 4 12 9-3 7-8 12-12 13-4-1-9-6-12-13-2-5 3-9 12-9Z" fill="#ffb02e" /><path d="M69 96c3 6 7 10 11 11 4-1 8-5 11-11-6 4-16 4-22 0Z" fill="#f28f1c" />
          </g>
        </g>
      </svg></div>
    </div>
  )
}
