// A real person, shown as points of light. Each picture sheet in public/people holds one recorded
// sign as a small grid of brightness: the background is gone, the face is softened so nobody can be
// recognised, and the hands are lit. Recordings: INCLUDE dataset, CC BY 4.0.
import { useEffect, useRef } from 'react'
import { motionOK } from '../lib/scroll'

const GW = 132, GH = 120, COLS = 10, FPS = 25
export type Clip = 'thankyou' | 'goodnight' | 'listening'
const FRAMES: Record<Clip, number> = { thankyou: 86, goodnight: 84, listening: 18 }
const FROM: Record<Clip, number> = { thankyou: 0.35, goodnight: 0.6, listening: 0 } // skip the still start
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]]
export type Light = { sky: string[]; dim: [number, number, number]; lit: [number, number, number] }
export const NIGHT: Light = { sky: ['#0b1233', '#18255c', '#3a4190'], dim: [128, 152, 246], lit: [240, 246, 255] }
export const DUSK: Light = { sky: ['#2a1844', '#6a325f', '#b5626a'], dim: [246, 158, 146], lit: [255, 240, 214] }
export const DAY: Light = { sky: ['#0b3480', '#1c5abc', '#3f82dc'], dim: [150, 200, 255], lit: [255, 255, 255] }

const sheets: Partial<Record<Clip, Promise<Uint8Array>>> = {}
const load = (c: Clip) => (sheets[c] ??= (async () => {
  const im = new Image(); im.src = `${import.meta.env.BASE_URL}people/${c}.webp`; await im.decode()
  const el = document.createElement('canvas'); el.width = im.width; el.height = im.height
  const g = el.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0)
  const px = g.getImageData(0, 0, im.width, im.height).data, n = FRAMES[c], out = new Uint8Array(n * GW * GH)
  for (let f = 0; f < n; f++) for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) out[(f * GH + y) * GW + x] = px[(((f / COLS | 0) * GH + y) * im.width + (f % COLS) * GW + x) * 4]
  return out
})())

/** Plays a sign again and again while `on`; otherwise finishes it and stands still. */
export function Person({ clip, light, on = false, points = false, talking = false }: { clip: Clip; light: Light; on?: boolean; points?: boolean; talking?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const now = useRef({ on, points, talking })
  now.current = { on, points, talking }
  useEffect(() => {
    const el = ref.current!, n = FRAMES[clip]
    let id = 0, last = 0, t = 0, k = 0, born = 0, seen = true, dead = false, data: Uint8Array | null = null, hands: number[][] | null = null
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting)); io.observe(el)
    load(clip).then((d) => { if (!dead) data = d })
    if (clip === 'thankyou') import('./hands.json').then((m) => { hands = m.default })
    const draw = (ms: number) => {
      const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(el.clientWidth * dpr), H = Math.round(el.clientHeight * dpr)
      if (!W || !H) return
      if (el.width !== W || el.height !== H) { el.width = W; el.height = H }
      const g = el.getContext('2d')!, sky = g.createLinearGradient(0, 0, 0, H)
      light.sky.forEach((c, i) => sky.addColorStop([0, 0.55, 1][i], c)); g.fillStyle = sky; g.fillRect(0, 0, W, H)
      if (!data) return
      born ||= ms
      const show = motionOK ? Math.min(1, (ms - born) / 1100) : 1
      const still = clip === 'listening', f = still ? (motionOK ? Math.round((n - 1) * (0.5 - 0.5 * Math.cos(ms / (now.current.talking ? 420 : 1300)))) : 0) : Math.min(n - 1, Math.floor(t * FPS))
      const c = Math.min((H * 1.1) / GH, W / (GW * 0.66)), x0 = W / 2 - (GW / 2) * c, y0 = Math.max(H * 0.07, H - GH * c), o = f * GW * GH
      const paths = Array.from({ length: 7 }, () => new Path2D())
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const v = data[o + y * GW + x]; if (v < 22) continue
        if (show < 1 && ((x * 73 + y * 151) % 97) / 97 > show * 1.05) continue
        const r = c * (0.25 + 0.27 * (v / 255)), px = x0 + (x + 0.5) * c, py = y0 + (y + 0.5) * c, p = paths[Math.min(6, (v / 37) | 0)]
        p.moveTo(px + r, py); p.arc(px, py, r, 0, 6.283)
      }
      paths.forEach((p, i) => { const m = i / 6; g.fillStyle = `rgb(${light.dim.map((d, j) => Math.round(d * (0.62 + 0.38 * m) + (light.lit[j] - d) * m ** 1.4)).join()})`; g.fill(p) })
      if (k > 0.02 && hands) {
        const h = hands[f], P = (i: number): [number, number] => [x0 + (h[i * 2] / 10) * c, y0 + (h[i * 2 + 1] / 10) * c]
        g.globalAlpha = k; g.lineCap = 'round'; g.shadowColor = '#7fd4ff'; g.shadowBlur = c * 3
        g.strokeStyle = '#ffd27a'; g.lineWidth = Math.max(1.2 * dpr, c * 0.42); g.beginPath()
        for (const s of [0, 21]) for (const [a, b] of BONES) { g.moveTo(...P(s + a)); g.lineTo(...P(s + b)) }
        g.stroke(); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 42; i++) { const [x, y] = P(i); g.moveTo(x, y); g.arc(x, y, c * 0.55, 0, 7) } g.fill()
        g.globalAlpha = 1; g.shadowBlur = 0
      }
    }
    const loop = (ms: number) => {
      id = requestAnimationFrame(loop)
      if (!seen || ms - last < 38) return // 25 pictures a second, as recorded
      const dt = Math.min(0.1, (ms - last) / 1000), s = now.current, len = n / FPS; last = ms
      if (!motionOK) t = s.on ? len * 0.34 : 0
      else if (data && (s.on || t > 0)) { t = t > 0 ? t + dt : FROM[clip]; if (t >= len - 0.3) t = s.on ? FROM[clip] : 0 }
      k += ((s.points ? 1 : 0) - k) * (motionOK ? Math.min(1, dt * 6) : 1)
      draw(ms)
    }
    id = requestAnimationFrame(loop)
    return () => { dead = true; cancelAnimationFrame(id); io.disconnect() }
  }, [clip, light])
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />
}
