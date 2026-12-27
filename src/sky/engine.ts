import { CLOUDS, DUST_F, DUST_V, FINAL, NOISE, QUAD } from './shaders'
import { at } from './day'

/** Everything the page can ask of the sky. The page changes it; the sky eases and draws it. */
export type Look = {
  day: number // which moment of the day (see day.ts)
  y: number // how high we are; the clouds sit between 0 and 2.6
  z: number // how far we have flown
  pitch: number
  clear: number // open air around us; 0 is inside the cloud
  lid: number // 1 keeps nearby clouds from climbing over the name
  fog: number // extra cloud, for flying through
  name: number // how visible the name is
  nameUp: number // how far the name has scrolled, in screen heights
  dust: number // the stars that gather into words
  toName: number // 0 scattered, 1 on the letters
  veil: number // white-out inside a cloud
  gate: boolean // the opening: the world is seen through the dot of the i
  open: number // how far that dot has opened
  dive: number // 0 looking at the name, 1 through the dot
  written: number // the name on the night around the dot
}
export const START: Look = { day: 0, y: 1.25, z: 0, pitch: 0.12, clear: 3, lid: 0, fog: 0, name: 0, nameUp: 0, dust: 0, toName: 0, veil: 0, gate: false, open: 0, dive: 0, written: 0 }

type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }
const DUST = 5200

export function createSky(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  gl.getExtension('OES_texture_float_linear')

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const prog = (v: string, f: string, attrs: string[] = ['p']): Prog => {
    const p = gl.createProgram()!
    const a = compile(gl.VERTEX_SHADER, v), b = compile(gl.FRAGMENT_SHADER, f)
    gl.attachShader(p, a)
    gl.attachShader(p, b)
    attrs.forEach((n, i) => gl.bindAttribLocation(p, i, n))
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error([gl.getProgramInfoLog(p), gl.getShaderInfoLog(a), gl.getShaderInfoLog(b)].join('\n'))
    const m = new Map<string, WebGLUniformLocation | null>()
    return { p, u: (n) => (m.has(n) ? m.get(n)! : (m.set(n, gl.getUniformLocation(p, n)), m.get(n)!)) }
  }

  const pNoise = prog(QUAD, NOISE), pCloud = prog(QUAD, CLOUDS), pFinal = prog(QUAD, FINAL)
  const pDust = prog(DUST_V, DUST_F, ['star', 'nm', 'rnd'])

  const quad = gl.createVertexArray()!
  gl.bindVertexArray(quad)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  // --- noise, once
  const SIZE = 96
  const noise = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_3D, noise)
  gl.texStorage3D(gl.TEXTURE_3D, 5, gl.RGBA8, SIZE, SIZE, SIZE)
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const nfb = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, nfb)
  gl.useProgram(pNoise.p)
  gl.viewport(0, 0, SIZE, SIZE)
  for (let z = 0; z < SIZE; z++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, noise, 0, z)
    gl.uniform1f(pNoise.u('z'), (z + 0.5) / SIZE)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  gl.deleteFramebuffer(nfb)
  gl.generateMipmap(gl.TEXTURE_3D)

  // --- the two cloud pictures (in front of the name, behind it), and last frame's
  type Buf = { fb: WebGLFramebuffer; a: WebGLTexture; b: WebGLTexture }
  let bufs: Buf[] = []
  let W = 1, H = 1, lw = 1, lh = 1, scale = 1, fresh = true
  const tex2 = (w: number, h: number) => {
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const makeBufs = () => {
    bufs.forEach((b) => (gl.deleteFramebuffer(b.fb), gl.deleteTexture(b.a), gl.deleteTexture(b.b)))
    const px = 235000 * scale
    const k = Math.min(1, Math.sqrt(px / (W * H)))
    lw = Math.max(2, Math.round(W * k))
    lh = Math.max(2, Math.round(H * k))
    bufs = [0, 1].map(() => {
      const a = tex2(lw, lh), b = tex2(lw, lh), fb = gl.createFramebuffer()!
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, 0)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b, 0)
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
      return { fb, a, b }
    })
    fresh = true
  }

  // --- the name, drawn from the real heading so the two always match
  const nameTex = gl.createTexture()!
  let box: [number, number, number, number] = [0, 0, 1, 1]
  let spot: [number, number, number] = [0.5, 0.5, 0.02] // the dot of the i: centre, and radius in screen heights
  gl.bindTexture(gl.TEXTURE_2D, nameTex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))

  const N0 = DUST
  const star = new Float32Array(N0 * 2), nm = new Float32Array(N0 * 2), rnd = new Float32Array(N0 * 4)
  for (let i = 0; i < N0; i++) {
    star.set([(Math.random() * 2 - 1) * 1.15, Math.random() * 1.7 - 0.55], i * 2)
    rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4)
  }
  const dust = gl.createVertexArray()!
  gl.bindVertexArray(dust)
  const attr = (i: number, n: number, d: Float32Array) => {
    const b = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0)
    return b
  }
  attr(0, 2, star)
  const nmBuf = attr(1, 2, nm)
  attr(2, 4, rnd)

  /** Copies the heading's lines into the sky, at the same place and size. */
  function setName(h1: HTMLElement) {
    const vw = canvas.clientWidth, vh = canvas.clientHeight
    const top = h1.getBoundingClientRect().top + window.scrollY
    const r = h1.getBoundingClientRect()
    const pad = r.height * 0.25
    const x0 = r.left - pad, y0 = top - pad, w = r.width + pad * 2, h = r.height + pad * 2
    const k = Math.min(W / vw, 4096 / w)
    const c = document.createElement('canvas')
    c.width = Math.ceil(w * k)
    c.height = Math.ceil(h * k)
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.scale(k, k)
    g.fillStyle = '#fff'
    g.textBaseline = 'alphabetic'
    let i_: [number, number, number] | null = null // where the first i stands
    h1.querySelectorAll<HTMLElement>('[data-line]').forEach((l) => {
      const s = getComputedStyle(l), b = l.getBoundingClientRect()
      g.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
      ;(g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing
      const m = g.measureText(l.textContent!)
      const base = (b.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2
      g.fillText(l.textContent!, b.left - x0, b.top + window.scrollY - y0 + base)
      const n = l.textContent!.indexOf('i')
      if (n >= 0 && !i_) i_ = [b.left - x0 + g.measureText(l.textContent!.slice(0, n)).width, g.measureText('i').width, b.top + window.scrollY - y0]
    })
    box = [x0 / vw, 1 - (y0 + h) / vh, w / vw, h / vh]
    gl!.bindTexture(gl!.TEXTURE_2D, nameTex)
    gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, c)
    gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl!.generateMipmap(gl!.TEXTURE_2D)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR)
    for (const w of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, w, gl!.CLAMP_TO_EDGE)
    // places on the letters for the dust to land
    const d = g.getImageData(0, 0, c.width, c.height).data
    if (i_) {
      // its dot is the first thing you meet coming down onto the letter
      const [ix, iw, iy] = (i_ as [number, number, number]).map((v) => Math.round(v * k))
      let l = 1e9, rt = -1, tp = -1, bt = -1
      for (let y = Math.max(0, iy); y < c.height; y++) {
        let any = false
        for (let x = Math.max(0, ix); x < Math.min(c.width, ix + iw); x++) if (d[(y * c.width + x) * 4 + 3] > 110) { any = true; l = Math.min(l, x); rt = Math.max(rt, x) }
        if (any) { if (tp < 0) tp = y; bt = y } else if (tp >= 0) break
      }
      if (tp >= 0) spot = [(x0 + (l + rt + 1) / 2 / k) / vw, 1 - (y0 + (tp + bt + 1) / 2 / k) / vh, Math.max(rt - l + 1, bt - tp + 1) / 2 / k / vh]
    }
    const spots: number[] = []
    const st = Math.max(2, Math.round(c.width / 700))
    for (let y = 0; y < c.height; y += st) for (let x = 0; x < c.width; x += st) if (d[(y * c.width + x) * 4 + 3] > 128) spots.push(x / c.width, y / c.height)
    if (spots.length) {
      for (let i = 0; i < N0; i++) {
        const j = Math.floor(Math.random() * (spots.length / 2)) * 2
        nm[i * 2] = spots[j]
        nm[i * 2 + 1] = spots[j + 1]
      }
      gl!.bindBuffer(gl!.ARRAY_BUFFER, nmBuf)
      gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, nm)
    }
  }

  function resize() {
    const vw = canvas.clientWidth, vh = canvas.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (vw * vh)))
    W = Math.max(1, Math.round(vw * dpr))
    H = Math.max(1, Math.round(vh * dpr))
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W
      canvas.height = H
      makeBufs()
    }
  }

  let frame = 0, lastZ = 0, lastY = 0, lastDay = 0
  function draw(s: Look, time: number) {
    if (gl!.isContextLost()) return
    const m = at(s.day)
    const aspect = W / H
    const fov = aspect < 1 ? 0.62 : 0.5
    // on the way down (left side) the whole circle stays inside the picture, however narrow it is
    const turn = aspect < 1 ? 0.45 : 1, inside = Math.atan((aspect - 0.19) * fov) / ((33.5 * Math.PI) / 180)
    const [az, el] = [(m.sun[0] * Math.PI) / 180 * (m.sun[0] < 0 ? Math.min(turn, inside) : turn), (m.sun[1] * Math.PI) / 180]
    const sun = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]
    if (Math.abs(s.day - lastDay) > 0.12) fresh = true // a jump in time: no light left over from the old hour
    const moved = Math.abs(s.z - lastZ) * 6 + Math.abs(s.y - lastY) * 14 + Math.abs(s.day - lastDay) * 3
    lastZ = s.z, lastY = s.y, lastDay = s.day
    const keep = fresh ? 0 : Math.max(0.5, 0.88 - moved)
    fresh = false
    frame++
    const cur = bufs[frame & 1], old = bufs[(frame + 1) & 1]
    const common = (p: Prog, w: number, h: number) => {
      gl!.uniform2f(p.u('R'), w, h)
      gl!.uniform1f(p.u('pitch'), s.pitch)
      gl!.uniform1f(p.u('fov'), fov)
      gl!.uniform1f(p.u('roll'), 0)
      gl!.uniform3fv(p.u('sunDir'), sun)
      gl!.uniform3fv(p.u('sunCol'), m.sunCol)
      gl!.uniform3fv(p.u('hor'), m.hor)
      gl!.uniform1f(p.u('T'), time)
      gl!.uniform1f(p.u('haze'), m.haze)
    }
    // the opening's camera: the dot slides to the middle while everything around it grows
    const s3 = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }
    const zoom = s.gate ? Math.exp(s.dive * Math.log((0.62 * Math.hypot(aspect, 1)) / spot[2])) : 1
    const mid = s3(s.dive * 1.5)
    const dotY = spot[1] + s.nameUp // the name can drift, and its dot goes with it
    const gate = s.gate ? [spot[0] + (0.5 - spot[0]) * mid, dotY + (0.5 - dotY) * mid, zoom, 1] : [0, 0, 1, 0]
    const bind = (p: Prog, unit: number, n: string, t: WebGLTexture, k: number = gl!.TEXTURE_2D) => {
      gl!.activeTexture(gl!.TEXTURE0 + unit)
      gl!.bindTexture(k, t)
      gl!.uniform1i(p.u(n), unit)
    }

    gl!.disable(gl!.BLEND)
    gl!.bindVertexArray(quad)
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, cur.fb)
    gl!.viewport(0, 0, lw, lh)
    gl!.useProgram(pCloud.p)
    common(pCloud, lw, lh)
    bind(pCloud, 0, 'N', noise, gl!.TEXTURE_3D)
    bind(pCloud, 1, 'H0', old.a)
    bind(pCloud, 2, 'H1', old.b)
    gl!.uniform1f(pCloud.u('seed'), frame % 64)
    gl!.uniform1f(pCloud.u('keep'), keep)
    gl!.uniform1f(pCloud.u('cover'), m.cover + s.fog)
    gl!.uniform1f(pCloud.u('clear'), Math.max(0.01, s.clear))
    gl!.uniform1f(pCloud.u('lid'), s.lid)
    gl!.uniform1f(pCloud.u('nameZ'), 9)
    gl!.uniform3f(pCloud.u('cam'), 0, s.y, -s.z)
    gl!.uniform3fv(pCloud.u('lit'), m.lit)
    gl!.uniform3fv(pCloud.u('shade'), m.shade)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)

    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null)
    gl!.viewport(0, 0, W, H)
    gl!.useProgram(pFinal.p)
    common(pFinal, W, H)
    bind(pFinal, 1, 'C0', cur.a)
    bind(pFinal, 2, 'C1', cur.b)
    bind(pFinal, 3, 'NM', nameTex)
    gl!.uniform2f(pFinal.u('L'), lw, lh)
    gl!.uniform4f(pFinal.u('box'), box[0], box[1] + s.nameUp, box[2], box[3])
    gl!.uniform1f(pFinal.u('nameA'), s.name)
    gl!.uniform1f(pFinal.u('stars'), m.stars)
    // where the sun lands on screen
    const cp = Math.cos(s.pitch), sp = Math.sin(s.pitch)
    const sy = sun[1] * cp + sun[2] * sp, sz = -(sun[2] * cp - sun[1] * sp)
    gl!.uniform2f(pFinal.u('sunAt'), sz > 0.05 ? sun[0] / sz / fov : 9, sz > 0.05 ? sy / sz / fov : 9)
    const seen = 1 - s3((s.dive - 0.34) / 0.62)
    gl!.uniform2f(pFinal.u('peek'), s.gate && sz > 0.05 ? (sun[0] / sz / fov / aspect / 2 + 0.5 - gate[0]) * seen : 0, s.gate && sz > 0.05 ? (sy / sz / fov / 2 + 0.5 - gate[1]) * seen : 0)
    gl!.uniform4f(pFinal.u('spot'), spot[0], dotY, spot[2], s.open)
    gl!.uniform4f(pFinal.u('gate'), gate[0], gate[1], gate[2], gate[3])
    gl!.uniform1f(pFinal.u('written'), s.written)
    gl!.uniform1f(pFinal.u('disc'), m.disc)
    const low = s3((s.day - 4.1) / 0.9) // a low evening sun is bigger and warmer
    gl!.uniform1f(pFinal.u('low'), low)
    gl!.uniform1f(pFinal.u('sunR'), 0.085 + 0.045 * low)
    gl!.uniform1f(pFinal.u('grain'), 0.022)
    gl!.uniform1f(pFinal.u('veil'), s.veil)
    gl!.uniform3f(pFinal.u('veilC'), ...(m.hor.map((v) => 0.28 * v + 0.66) as [number, number, number]))
    gl!.uniform3fv(pFinal.u('zen'), m.zen)
    gl!.uniform3fv(pFinal.u('mid'), m.mid)
    gl!.uniform3fv(pFinal.u('glow'), m.glow)
    gl!.uniform3f(pFinal.u('nameTop'), 1, 0.985, 0.96)
    gl!.uniform3f(pFinal.u('nameBot'), 1, 0.86, 0.74)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)

    if (s.dust > 0.003) {
      gl!.enable(gl!.BLEND)
      gl!.blendFunc(gl!.ONE, gl!.ONE)
      gl!.useProgram(pDust.p)
      gl!.uniform4f(pDust.u('box'), box[0], box[1] + s.nameUp, box[2], box[3])
      gl!.uniform1f(pDust.u('name'), s.toName)
      gl!.uniform4f(pDust.u('gate'), gate[0], gate[1], gate[2], gate[3])
      gl!.uniform2f(pDust.u('spot'), s.gate ? spot[0] : 0, s.gate ? dotY : 0)
      gl!.uniform1f(pDust.u('T'), time)
      gl!.uniform1f(pDust.u('px'), H / 460)
      gl!.uniform1f(pDust.u('fade'), s.dust)
      gl!.uniform3f(pDust.u('tint'), 0.8, 0.88, 1)
      gl!.bindVertexArray(dust)
      gl!.drawArrays(gl!.POINTS, 0, N0)
    }
  }

  return {
    draw, resize, setName,
    /** Fewer or more cloud pixels, to keep the page smooth on this device. */
    quality(k: number) { scale = k; makeBufs() },
    get lost() { return gl.isContextLost() },
  }
}
export type Sky = NonNullable<ReturnType<typeof createSky>>
