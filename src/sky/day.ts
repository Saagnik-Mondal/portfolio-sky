// One day, as a list of moments. The page scrolls through them; everything between two moments
// is mixed. Colours are picked by eye, not physics, so each hour is a picture worth looking at.
type V = [number, number, number]
export type Moment = {
  zen: V; mid: V; hor: V; sunCol: V; glow: V; lit: V; shade: V
  sun: [number, number] // where the moon is at night: turn (degrees), height (degrees). By day, see ARC
  stars: number; haze: number; cover: number
}
const hex = (h: string, k = 1): V => {
  const n = parseInt(h.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2) * k) as V
}

export const DAY: Moment[] = [
  // 0 night
  { zen: hex('#060a1c'), mid: hex('#0d1734'), hor: hex('#1c2a52'), sunCol: hex('#8fa6e0', 0.16), glow: hex('#6d86c8', 0.1), lit: hex('#2b3a68', 0.7), shade: hex('#0e1734', 0.8), sun: [-30, 32], stars: 1, haze: 0.035, cover: 0.53 },
  // 1 sunrise (the name)
  { zen: hex('#233a78'), mid: hex('#7d74b0'), hor: hex('#ffb98c'), sunCol: hex('#ffb27a', 1.25), glow: hex('#ff9a5c', 0.75), lit: hex('#a98fc0', 0.62), shade: hex('#4b4a86', 0.7), sun: [24, 3], stars: 0.16, haze: 0.032, cover: 0.55 },
  // 2 morning
  { zen: hex('#6fa3dc'), mid: hex('#b4d0ee'), hor: hex('#ffe9d2'), sunCol: hex('#fff0d8', 1.05), glow: hex('#ffdcb0', 0.4), lit: hex('#d3e0f3', 0.62), shade: hex('#93a9cf', 0.62), sun: [40, 24], stars: 0, haze: 0.03, cover: 0.55 },
  // 3 noon
  { zen: hex('#4f92dc'), mid: hex('#9cc6f0'), hor: hex('#e4f0fb'), sunCol: hex('#ffffff', 1.05), glow: hex('#ffffff', 0.25), lit: hex('#d4e4f7', 0.64), shade: hex('#8aa8d2', 0.62), sun: [30, 48], stars: 0, haze: 0.028, cover: 0.55 },
  // 4 golden hour
  { zen: hex('#7a9fd2'), mid: hex('#ecd0c4'), hor: hex('#ffc49a'), sunCol: hex('#ffcfa2', 1.2), glow: hex('#ffb98a', 0.5), lit: hex('#e6cbca', 0.62), shade: hex('#a68eb0', 0.62), sun: [-30, 13], stars: 0, haze: 0.032, cover: 0.55 },
  // 5 dusk
  { zen: hex('#1c2658'), mid: hex('#6a4f90'), hor: hex('#f08a74'), sunCol: hex('#ff8a6a', 0.9), glow: hex('#ff7a5c', 0.55), lit: hex('#7d6aa8', 0.6), shade: hex('#33346e', 0.7), sun: [-22, 3], stars: 0.3, haze: 0.034, cover: 0.54 },
  // 6 night again
  { zen: hex('#060a1c'), mid: hex('#0d1734'), hor: hex('#24305c'), sunCol: hex('#8fa6e0', 0.16), glow: hex('#6d86c8', 0.1), lit: hex('#2b3a68', 0.7), shade: hex('#0e1734', 0.8), sun: [-24, 30], stars: 1, haze: 0.035, cover: 0.52 },
]

const mix = (a: number, b: number, k: number) => a + (b - a) * k

// The sun moves along one arc, like a real one: up on the right, high at noon, down on the left,
// and on below the horizon. ARC is how far round it has got (degrees) at each moment of the day.
const ARC = [-11, 3.6, 32, 90, 163, 176.4, 214]
function arc(d: number): [number, number] {
  const i = Math.max(0, Math.min(ARC.length - 2, Math.floor(d))), k = d - i
  // smooth through every moment, and never backwards
  const slope = (n: number) => {
    const a = ARC[n] - ARC[n - 1], b = ARC[n + 1] - ARC[n]
    return isNaN(a) ? b : isNaN(b) ? a : (2 * a * b) / (a + b)
  }
  const m0 = slope(i), m1 = slope(i + 1), k2 = k * k, k3 = k2 * k
  const deg = (2 * k3 - 3 * k2 + 1) * ARC[i] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * ARC[i + 1] + (k3 - k2) * m1
  const a = (deg * Math.PI) / 180
  return [2 + 22 * Math.cos(a) - (deg - 3.6) * 0.07, 48 * Math.sin(a)] // always a little further left
}
export function at(d: number): Moment & { disc: number } {
  const i = Math.max(0, Math.min(DAY.length - 2, Math.floor(d)))
  const k = Math.max(0, Math.min(1, d - i))
  const a = DAY[i], b = DAY[i + 1]
  const v = (x: V, y: V) => [mix(x[0], y[0], k), mix(x[1], y[1], k), mix(x[2], y[2], k)] as V
  // the sun and the moon are two lights: one goes out before the other comes up
  let sun = arc(d)
  let light = 1, disc = 1, hue = k
  if (i === 0) {
    const up = Math.max(0, (k - 0.3) / 0.7)
    if (!up) sun = a.sun
    light = up > 0 ? up : 1 - k / 0.3
    hue = up > 0 ? 1 : 0
    disc = up > 0 ? 1 : 0
  } else if (i === 5) {
    const down = Math.min(1, k / 0.7)
    if (down === 1) sun = b.sun
    light = down < 1 ? 1 - down : (k - 0.7) / 0.3
    hue = down < 1 ? 0 : 1
    disc = down < 1 ? 1 : 0
  }
  const lum = (x: V, y: V) => [0, 1, 2].map((n) => mix(x[n], y[n], hue) * light) as V
  return {
    zen: v(a.zen, b.zen), mid: v(a.mid, b.mid), hor: v(a.hor, b.hor), sunCol: lum(a.sunCol, b.sunCol), glow: lum(a.glow, b.glow), lit: v(a.lit, b.lit), shade: v(a.shade, b.shade),
    sun, disc, stars: mix(a.stars, b.stars, k), haze: mix(a.haze, b.haze, k), cover: mix(a.cover, b.cover, k),
  }
}
