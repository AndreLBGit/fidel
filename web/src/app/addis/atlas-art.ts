import type { Motion } from './navigation'

export const ink = '#262441'
export const cream = '#fff4d3'
export const yellow = '#ffcc50'
export const shade = 'rgba(47,35,64,.23)'
const tilt = 0.79

// Local coordinates are metres on the ground. Upright drawings face the camera.
export class Frame {
  readonly scale: number
  private readonly cos: number
  private readonly sin: number

  constructor(readonly pen: CanvasRenderingContext2D, readonly body: Motion, readonly time: number,
    readonly heading: number, readonly width: number, readonly height: number, zoom = 1) {
    this.scale = Math.min(26, width / 35, height / 34) * zoom
    this.cos = Math.cos(heading)
    this.sin = Math.sin(heading)
    pen.lineCap = 'round'
    pen.lineJoin = 'round'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.translate(width / 2, height * 0.59)
    pen.scale(this.scale, this.scale * tilt)
    pen.rotate(-heading)
    pen.translate(-body.x, -body.z)
  }

  visible(x: number, z: number, margin: number) {
    const dx = x - this.body.x, dz = z - this.body.z
    const across = dx * this.cos + dz * this.sin
    return Math.abs(across) <= this.width / (2 * this.scale) + margin &&
      Math.abs(this.depth(x, z) + this.height * 0.09 / this.scale) <= this.height / (2 * this.scale) + margin
  }

  depth(x: number, z: number) {
    return ((z - this.body.z) * this.cos - (x - this.body.x) * this.sin) * tilt
  }

  local(x: number, z: number, angle: number, paint: () => void) {
    this.pen.save()
    this.pen.translate(x, z)
    this.pen.rotate(angle)
    paint()
    this.pen.restore()
  }

  upright(x: number, z: number, paint: () => void, turn = 0) {
    this.local(x, z, this.heading + turn, () => {
      this.pen.scale(1, 1 / tilt)
      paint()
    })
  }

  rect(color: string, x: number, z: number, w: number, d: number) {
    this.pen.fillStyle = color
    this.pen.fillRect(x, z, w, d)
  }

  oval(color: string, x: number, z: number, rx: number, rz = rx) {
    const p = this.pen
    p.fillStyle = color
    p.beginPath()
    p.ellipse(x, z, rx, rz, 0, 0, Math.PI * 2)
    p.fill()
  }

  ring(color: string, x: number, z: number, r: number, weight: number) {
    const p = this.pen
    p.strokeStyle = color
    p.lineWidth = weight
    p.beginPath()
    p.arc(x, z, r, 0, Math.PI * 2)
    p.stroke()
  }

  private path(points: number[]) {
    this.pen.beginPath()
    this.pen.moveTo(points[0]!, points[1]!)
    for (let i = 2; i < points.length; i += 2) this.pen.lineTo(points[i]!, points[i + 1]!)
  }

  line(color: string, weight: number, ...points: number[]) {
    this.pen.strokeStyle = color
    this.pen.lineWidth = weight
    this.path(points)
    this.pen.stroke()
  }

  poly(color: string, ...points: number[]) {
    this.pen.fillStyle = color
    this.path(points)
    this.pen.fill()
  }

  text(label: string, color: string, x: number, z: number, size: number) {
    this.pen.fillStyle = color
    this.pen.font = `bold ${size}px system-ui, "Noto Sans Ethiopic", sans-serif`
    this.pen.fillText(label, x, z)
  }
}

export function tree(a: Frame, x: number, z: number, size: number, flowering: boolean) {
  if (!a.visible(x, z, size * 2.5)) return
  const dark = flowering ? '#61427b' : '#296354'
  const mid = flowering ? '#9963bd' : '#4e9163'
  const light = flowering ? '#cb95e6' : '#8cbd6b'
  a.oval(shade, x + size * 0.45, z + size * 0.4, size * 1.15, size)
  if (flowering) {
    for (let i = 0; i < 19; i++) {
      const radius = size * (0.35 + i * 0.06)
      const angle = i * 2.4 + x + z * 0.25
      a.oval(i % 2 ? '#eec5ed' : '#bb76bc', x + Math.cos(angle) * radius, z + Math.sin(angle) * radius, 0.16, 0.1)
    }
  }
  a.upright(x, z, () => {
    a.pen.scale(size, size)
    a.line('#674234', 0.2, 0, 0, -0.12, -1.15)
    a.line('#815445', 0.1, 0, -0.22, 0.48, -0.8)
    a.pen.scale(1 + 0.15 * Math.cos(x + z), 1 + 0.14 * Math.sin(x - z))
    a.oval(dark, 0, -1.05, 0.9, 0.72)
    for (let i = 0; i < 7; i++) {
      const dx = 0.65 * Math.cos(i * 0.91)
      const dy = -1.16 + 0.42 * Math.sin(i * 0.91)
      a.oval(i < 3 ? dark : mid, dx, dy, 0.46, 0.39)
      a.oval(i < 3 ? mid : light, dx - 0.1, dy - 0.15, 0.34, 0.23)
    }
    a.oval(mid, -0.02, -1.13, 0.67, 0.48)
    for (let i = 0; i < 13; i++) {
      const dx = Math.cos(i * 1.86) * 0.75, dy = Math.sin(i * 2.36) * 0.45 - 1.37
      a.oval(light, dx, dy, 0.15, 0.1)
      if (flowering) a.oval('#f8cbee', dx - 0.06, dy - 0.05, 0.055)
    }
  })
}

export function person(a: Frame, x: number, z: number, seed: number, size: number, stride = 0) {
  const coat = ['#278277', '#da5946', '#3685ac', '#f0b73e', '#8c4b80'][seed % 5]!
  const skin = ['#854532', '#a55839', '#67372b'][seed % 3]!
  a.oval(shade, x + 0.32, z + 0.06, 0.85 * size, 0.4 * size)
  a.upright(x, z, () => {
    a.pen.scale(size, size)
    for (const side of [-1, 1]) {
      a.line(ink, 0.27, 0.19 * side, -0.76, 0.25 * side, -0.09 + stride * side)
      a.line(skin, 0.22, 0.38 * side, -1.3, 0.51 * side, -0.76 - stride * side)
    }
    a.poly(ink, -0.41, -1.46, 0.41, -1.46, 0.46, -0.54, -0.46, -0.54)
    a.rect(coat, -0.38, -1.46, 0.76, 0.81)
    if (seed % 3) a.line(cream, 0.16, -0.42, -1.38, 0.28, -1.08, 0.36, -0.75)
    else a.rect(yellow, -0.38, -0.9, 0.76, 0.1)
    a.oval(ink, 0, -1.83, 0.55, 0.56)
    if (seed % 2) a.oval(ink, 0.36, -2.14, 0.31)
    if (seed % 4 === 0) {
      a.oval(ink, -0.36, -1.83, 0.36)
      a.oval(ink, 0.36, -1.83, 0.36)
      a.oval(ink, 0, -2.21, 0.48, 0.32)
    }
    a.oval(skin, 0, -1.68, 0.43, 0.41)
    a.oval(ink, -0.12, -2.02, 0.4, 0.17)
    for (const side of [-1, 1]) {
      a.oval('#281927', 0.16 * side, -1.72, 0.05, 0.07)
      if (seed % 2) a.oval(yellow, 0.43 * side, -1.54, 0.08)
    }
    a.line(cream, 0.045, -0.09, -1.53, 0, -1.5, 0.09, -1.53)
    if (seed === 10) {
      a.oval(yellow, 0, -2.11, 0.53, 0.34)
      a.line('#e49128', 0.11, -0.61, -1.94, 0.61, -1.94)
    }
  })
}
