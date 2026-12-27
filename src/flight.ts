// The letter folds in three, closes with a seal, and the owl flies away with it. Every frame is worked
// out from the time alone, so it is smooth at any speed and can be stopped anywhere.
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const ease = (a: number, b: number, t: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k) }
const back = (k: number) => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2)
type P = [number, number]
const curve = (p: P[], u: number): P => [0, 1].map((i) => (1 - u) ** 3 * p[0][i] + 3 * (1 - u) ** 2 * u * p[1][i] + 3 * (1 - u) * u * u * p[2][i] + u ** 3 * p[3][i]) as P

const TOP = 0.25, LOW = 0.63 // where the paper is creased
const OFF = 2.3, AWAY = 3.9 // when it leaves, and how long the flight is
const face = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"'
const line = 'fill="none" stroke="#a3b2dd" stroke-width="1.5" vector-effect="non-scaling-stroke"'
const POCKET = `<svg ${face}><path d="M0 0H100V100H0Z" fill="#eef2fd"/><path d="M0 100L44 26Q50 16 56 26L100 100" ${line}/></svg>`
const FLAP = `<svg ${face} style="overflow:visible"><path d="M0 0H100L54 92Q50 100 46 92Z" transform="translate(0 5)" fill="#1b2a63" fill-opacity=".16"/><path d="M0 0H100L54 92Q50 100 46 92Z" fill="#fff" stroke="#a3b2dd" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`

export function flight(root: HTMLElement) {
  const form = root.querySelector('form')!, owl = root.querySelector<HTMLElement>('.owl')!
  const w = form.offsetWidth, h = form.offsetHeight, S = owl.offsetWidth, box = root.getBoundingClientRect()
  const all = (s: string) => [...owl.querySelectorAll<SVGElement>(s)]
  const arms = all('.d-arm'), tips = all('.d-tip'), body = all('.d-body')[0], scarf = all('.d-scarf')[0]

  // --- the paper: the real letter, with what was written, cut at the creases
  const post = document.createElement('div')
  post.className = 'post'
  post.setAttribute('aria-hidden', 'true')
  post.style.cssText = `width:${w}px;height:${h}px;transform-origin:50% ${TOP * 100}%`
  const part = (a: number, b: number, hinge: string, inside = '') => {
    const p = document.createElement('div'), front = document.createElement('div'), copy = form.cloneNode(true) as HTMLFormElement
    p.className = 'part'
    p.style.cssText = `top:${a * h}px;height:${(b - a) * h + 0.5}px;transform-origin:50% ${hinge}`
    front.className = 'side'
    copy.style.cssText = `position:absolute;left:0;top:${-a * h}px;width:${w}px;height:${h}px;margin:0;visibility:visible;box-shadow:none`
    copy.removeAttribute('aria-label')
    const src = form.querySelectorAll<HTMLInputElement>('input,textarea')
    copy.querySelectorAll<HTMLInputElement>('input,textarea').forEach((e, i) => { e.value = src[i].value })
    copy.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'))
    front.append(copy)
    p.append(front)
    if (inside) { const back = document.createElement('div'); back.className = 'side back'; back.innerHTML = inside; p.append(back) }
    const shade = document.createElement('div')
    shade.className = 'side shade'
    p.append(shade)
    post.append(p)
    return { p, shade }
  }
  const mid = part(TOP, LOW, '50%'), low = part(LOW, 1, '0', POCKET), top = part(0, TOP, '100%', FLAP)
  const seal = document.createElement('div')
  seal.className = 'seal display'
  seal.textContent = 'S'
  seal.style.top = `${2 * TOP * h - 12}px`
  post.append(seal)

  // --- stardust on the way, and the star it becomes
  const star = document.createElement('i')
  star.className = 'star'
  const dust = Array.from({ length: 34 }, () => { const e = document.createElement('i'); e.className = 'spark'; return e })
  root.append(...dust, post, star)

  const rest: P = [owl.offsetLeft + S / 2, 0], grab: P = [w / 2, TOP * h]
  const goal: P = [innerWidth * (innerWidth < 1000 ? 0.76 : 0.8) - box.left, innerHeight * 0.2 - box.top]
  const hop = clamp(owl.getBoundingClientRect().top - 70, 10, S * 0.36) // stays below the menu
  const wide = Math.min(w, innerWidth * 0.8), from: P = [grab[0], grab[1] + 16]
  const path: P[] = [from, [from[0] - wide * 0.62, from[1] + h * 0.12], [from[0] - wide * 0.34, goal[1] - innerHeight * 0.03], goal]
  const far = (u: number) => 1 / (1 + 14 * Math.pow(u, 3.3))
  const along = (t: number) => { const k = clamp((t - OFF) / AWAY); return k < 0.5 ? 0.5 * Math.pow(2 * k, 1.6) : 1 - 0.5 * Math.pow(2 * (1 - k), 1.6) }

  function draw(t: number) {
    // fold up from the bottom, then down from the top, then the seal
    const a = ease(0.2, 0.85, t), b = ease(0.8, 1.4, t), c = clamp((t - 1.36) / 0.26)
    low.p.style.transform = `translateZ(0.5px) rotateX(${179.9 * a}deg)`
    top.p.style.transform = `translateZ(1px) rotateX(${-179.9 * b}deg)`
    low.shade.style.opacity = String(Math.sin(Math.PI * a) * 0.3)
    top.shade.style.opacity = String(b < 0.5 ? Math.sin(Math.PI * b) * 0.3 : 0)
    mid.shade.style.opacity = String(ease(0.3, 0.75, t) * 0.12)
    seal.style.opacity = c > 0 ? '1' : '0'
    seal.style.transform = `translate(-50%,-50%) translateZ(2px) scale(${c < 1 ? mix(2, 1, back(c)) : 1})`

    const u = along(t), s = far(u), go = t > OFF
    const small = mix(1, (0.86 * S) / w, ease(1.7, 2.2, t))
    // The owl hops off, waits above, comes down to take the letter, dips under its weight, and goes
    let x: number, y: number, turn = 0
    if (!go) {
      const up = ease(0.16, 0.5, t), over = ease(1.62, 2.16, t), dip = ease(2.12, 2.3, t)
      x = mix(mix(rest[0], w * 0.3, up), grab[0], over)
      y = mix(-hop * up, grab[1], over) - Math.sin(Math.PI * over) * S * 0.16 + 16 * dip
    } else {
      ;[x, y] = curve(path, u)
      const p = curve(path, Math.max(0, u - 0.02)), n = curve(path, Math.min(1, u + 0.02))
      turn = clamp((n[0] - p[0]) / (wide * 0.05), -1, 1) * 15 * ease(OFF, OFF + 0.4, t)
    }

    // wings: folded on the letter, beating in the air, held open to glide through the turn
    const open = ease(0.1, 0.34, t), glide = ease(0.24, 0.34, u) * (1 - ease(0.44, 0.56, u))
    const beat = 2 * Math.PI * 3.3 * t, amp = mix(go ? 1.12 : 0.85, 0.18, glide)
    const arm = mix(-66, 4 + 12 * glide + 36 * amp * Math.sin(beat), open), tip = mix(-14, 30 * amp * Math.sin(beat - 1.15), open)
    for (const e of arms) e.style.transform = `rotate(${arm}deg) scale(${mix(0.62, 1.06, open)})`
    for (const e of tips) e.style.transform = `rotate(${tip}deg)`
    // the scarf streams out behind, against the turn
    scarf.style.transform = `rotate(${mix(0, -20 + turn * 4.4 + 9 * Math.sin(beat * 0.9), ease(0.16, 0.5, t))}deg)`
    const crouch = ease(0, 0.12, t) * (1 - ease(0.12, 0.24, t)), jump = ease(0.14, 0.26, t) * (1 - ease(0.26, 0.5, t))
    body.style.transform = `scale(${1 + 0.1 * crouch - 0.07 * jump},${1 - 0.15 * crouch + 0.1 * jump})`
    y += Math.cos(beat) * 5 * amp * open * s

    const lit = ease(OFF + AWAY - 0.35, OFF + AWAY + 0.1, t)
    owl.style.transform = `translate(${x - rest[0]}px,${y}px) rotate(${turn}deg) scale(${s})`
    owl.style.opacity = String(1 - lit)
    // the letter hangs from its feet and swings a little
    const px = go || t > 2.16 ? x : grab[0], py = t > 2.12 ? y : grab[1]
    const swing = turn * 0.45 + Math.sin(t * 7) * 3.5 * ease(2.2, 2.5, t) * (1 - glide * 0.5)
    post.style.transform = `translate(${px - grab[0]}px,${py - grab[1]}px) rotate(${swing}deg) scale(${small * (go ? s : 1)})`
    post.style.opacity = String(1 - lit)
    owl.dataset.gaze = t < 1.6 ? '0.55 1' : t < 2.3 ? '0 1' : u < 0.2 ? '0 0.1' : `${clamp(turn / 12, -1, 1)} -0.5`

    dust.forEach((e, i) => {
      const at = 0.06 + (0.9 * i) / dust.length, born = clamp((u - at) / 0.16), [qx, qy] = curve(path, at), r = far(at)
      const n = Math.sin(i * 12.9898) * 43758.5453, m = n - Math.floor(n) - 0.5
      e.style.opacity = String(born > 0 && born < 1 ? Math.sin(Math.PI * Math.sqrt(born)) : 0)
      e.style.transform = `translate(${qx + m * S * 0.7 * r}px,${qy + (30 * r * (i % 3)) / 2 + born * 26 * r}px) scale(${(0.35 + r) * (1 - born * 0.5)})`
    })
    star.style.opacity = String(lit)
    star.style.transform = `translate(${goal[0]}px,${goal[1]}px) scale(${mix(0.3, 1, lit) + 0.7 * Math.sin(Math.PI * ease(OFF + AWAY - 0.1, OFF + AWAY + 0.8, t))})`
  }

  let id = 0, t0 = 0
  const step = (now: number) => {
    t0 ||= now
    const t = (now - t0) / 1000
    draw(t)
    if (t < OFF + AWAY + 0.9) id = requestAnimationFrame(step)
    else { post.remove(); dust.forEach((e) => e.remove()) }
  }
  draw(0)
  id = requestAnimationFrame(step)
  return () => {
    cancelAnimationFrame(id)
    post.remove(); star.remove(); dust.forEach((e) => e.remove())
    delete owl.dataset.gaze
    for (const e of [owl, body, scarf, ...arms, ...tips]) { e.style.transform = ''; e.style.opacity = '' }
  }
}
