// Draws the sky behind every page. Each frame it asks the current page what the sky should look
// like, and eases towards it, so scrolling always feels like flying.
import { useEffect, useRef } from 'react'
import { createSky, START, type Look, type Sky as Engine } from './engine'
import { motionOK } from '../lib/scroll'

export type Pilot = (now: number, dt: number) => Look
let pilot: Pilot = () => START
let engine: Engine | null = null
let heading: HTMLElement | null = null
let redraw = () => {}

export const fly = (p: Pilot) => { pilot = p; redraw() }
export const skyFailed = () => document.documentElement.classList.contains('no-sky')
export function useName(el: HTMLElement | null) {
  heading = el
  if (el && engine) engine.setName(el)
}

export function Sky() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    try { engine = createSky(c) } catch (e) { console.error(e); engine = null }
    if (!engine) {
      // no sky on this device, but the page still needs its pilot to bring the projects in
      document.documentElement.classList.add('no-sky')
      let id = 0, last = 0
      const loop = (t: number) => { pilot(t / 1000, Math.min(0.05, (t - last) / 1000)); last = t; id = requestAnimationFrame(loop) }
      id = requestAnimationFrame(loop)
      return () => cancelAnimationFrame(id)
    }
    const sky = engine
    let id = 0, last = 0, n = 0, slow = 0, q = 1, sy = -1, still = 0, dead = false
    const frame = (t: number, force = false) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016)
      const look = pilot(t / 1000, dt)
      // when nothing moves but the wind, half the frames are enough
      still = Math.abs(window.scrollY - sy) < 0.5 && look.dust < 0.01 ? still + 1 : 0
      sy = window.scrollY
      if (force || still < 20 || still % 2 === 0) sky.draw(look, t / 1000)
      if (last && t - last < 200) {
        slow += t - last
        if (++n === 45) {
          if (slow / n > 21 && q > 0.3) sky.quality((q *= 0.7))
          n = slow = 0
        }
      }
      last = t
    }
    const loop = (t: number) => { frame(t); if (!dead) id = requestAnimationFrame(loop) }
    redraw = () => { if (!motionOK) requestAnimationFrame((t) => { for (let i = 0; i < 12; i++) frame(t + i, true) }) }
    const fit = () => { sky.resize(); if (heading?.isConnected) sky.setName(heading); redraw() }
    fit()
    document.fonts.load("300 200px 'Imbue Variable'", 'Saagnik Mondal').then(fit, fit)
    c.dataset.on = ''
    window.addEventListener('resize', fit)
    if (motionOK) id = requestAnimationFrame(loop)
    else window.addEventListener('scroll', redraw, { passive: true })
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!dead) document.documentElement.classList.add('no-sky') })
    return () => { dead = true; cancelAnimationFrame(id); window.removeEventListener('resize', fit); window.removeEventListener('scroll', redraw) }
  }, [])
  return <canvas ref={ref} className="sky" aria-hidden />
}
