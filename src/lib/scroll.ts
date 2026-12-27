// Smooth scrolling and a few shared page facts.
import Lenis from 'lenis'

export const motionOK = typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const isNarrow = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches

let lenis: Lenis | null = null

export function startScroll() {
  if (!motionOK || lenis) return () => {}
  const l = new Lenis({ lerp: 0.16 })
  lenis = l
  if (document.documentElement.style.overflow === 'hidden') l.stop()
  let id = 0
  const raf = (t: number) => {
    l.raf(t)
    id = requestAnimationFrame(raf)
  }
  id = requestAnimationFrame(raf)
  return () => {
    cancelAnimationFrame(id)
    l.destroy()
    lenis = null
  }
}

/** Scrolls to a place on the page; a long way takes longer, so you see the day go by. */
export function glide(y: number, now = false) {
  const far = Math.abs(y - scrollY) / innerHeight
  if (lenis && !now) lenis.scrollTo(y, { duration: Math.min(3.4, 0.9 + far * 0.28), easing: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2) })
  else { lenis?.scrollTo(y, { immediate: true, force: true }); window.scrollTo({ top: y, behavior: 'instant' }) }
}

/** Goes to a section, and lands where its content is complete on screen. */
export function travel(id: string, now = false) {
  const top = (e: Element | null) => (e ? e.getBoundingClientRect().top + scrollY : 0)
  const work = document.getElementById('work')
  let y = 0
  if (id === 'work' && work) y = work.dataset.first ? top(work) + Number(work.dataset.first) * innerHeight : top(work.querySelector('h2')) - 100
  else if (id === 'research') y = top(document.querySelector('#research h2')) - innerHeight * 0.16
  else if (id === 'hello') {
    // the very end, unless that would push the heading off the top (phones)
    const end = document.documentElement.scrollHeight - innerHeight, h = top(document.querySelector('#hello h2'))
    y = h - end >= 72 ? end : h - innerHeight * 0.13
  }
  glide(y, now)
}

/** Hold the page still (while the opening plays). */
export function holdScroll(on: boolean) {
  document.documentElement.style.overflow = on ? 'hidden' : ''
  if (on) lenis?.stop()
  else lenis?.start()
}
