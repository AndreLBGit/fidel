import { project, projection, scale } from './cup-player'
import { goal } from './cup-engine'

export type Pen = CanvasRenderingContext2D
export type Point = readonly [number, number]
export const { w, h, horizon } = projection

export function line(c: Pen, color: string, stroke: number, ...points: Point[]) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.lineWidth = stroke
  c.strokeStyle = color
  c.stroke()
}

export function shape(c: Pen, color: string, ...points: Point[]) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = color
  c.fill()
}

export function oval(c: Pen, color: string | CanvasGradient, x: number, y: number, a: number, b = a) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, a, b, 0, 0, 2 * Math.PI)
  c.fill()
}

function rect(c: Pen, color: string | CanvasGradient, x: number, y: number, width: number, height: number) {
  c.fillStyle = color
  c.fillRect(x, y, width, height)
}

function skyline(c: Pen, random: () => number, evening: boolean, rain: boolean) {
  const sky = c.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, evening ? '#343768' : rain ? '#567790' : '#569cd1')
  sky.addColorStop(1, evening ? '#f5976d' : rain ? '#c8d1d1' : '#ffe5c0')
  rect(c, sky, 0, 0, w, h)
  if (!rain) oval(c, evening ? '#ffd07d' : '#fff0b5', 605, 53, 24)
  for (let i = 0; i < 12; i++) {
    const x = random() * w, y = 15 + random() * 74
    oval(c, rain ? '#e6edfa24' : '#fff7dd62', x, y, 18 + random() * 73, 2 + random() * 6)
  }
  for (let j = 0; j < 2; j++) {
    const ridge: Point[] = [[0, horizon]]
    for (let x = 0; x <= w; x += 15) ridge.push([x, 69 + j * 26 + Math.sin(x / 66 + j) * 9 + Math.sin(x / 108) * 14 + random() * 6])
    shape(c, j ? '#62827c' : '#7090a2', ...ridge, [w, horizon])
  }
  for (let x = -11; x < w; x += 8 + random() * 8) {
    const width = 12 + random() * 18, height = 14 + random() * 51
    rect(c, random() < .53 ? '#ab9981' : '#8d9ea1', x, 146 - height, width, height)
    rect(c, '#475f74', x, 146 - height, width * .27, height)
    for (let y = 149 - height; y < 142; y += 5) {
      rect(c, evening && random() > .45 ? '#f7bea1' : '#486678', x + width * .35, y, width * .59, 2)
    }
  }
  for (let x = 0; x < w; x += 8) oval(c, x % 3 === 0 ? '#405f49' : '#517451', x, 141, 14, 6 + 15 * random())
  for (const side of [0, 1]) {
    const x = 96 + side * 644
    line(c, '#283e48', 4, [x, 157], [x, 28])
    rect(c, '#36474b', x - 26, 21, 52, 18)
    for (let i = 0; i < 10; i++) oval(c, evening || rain ? '#ffe8aa' : '#bcc5c5', x - 19 + 9.5 * (i % 5), 26 + Math.floor(i / 5) * 7, 2.8)
    if (evening || rain) {
      const light = c.createRadialGradient(x, 30, 1, x, 30, 74)
      light.addColorStop(0, '#fff2b4b0')
      light.addColorStop(1, '#ffcc8c00')
      oval(c, light, x, 30, 75)
    }
  }
  line(c, '#514435', 13, [773, 177], [782, 86], [808, 42])
  line(c, '#514435', 8, [777, 118], [746, 67], [710, 58])
  for (let i = 0; i < 34; i++) {
    const x = 695 + random() * 140
    oval(c, ['#27614b', '#3a7950', '#588849', '#84a74f'][i % 4]!, x, 27 + Math.abs(784 - x) * .26 + random() * 31, 17 + 19 * random(), 14 + random() * 14)
  }
  if (evening || rain) rect(c, evening ? '#24133761' : '#14354a33', 0, 0, w, 172)
}

function rail(c: Pen, random: () => number) {
  rect(c, '#415755', 0, 153, w, 25)
  const jerseys = ['#dcb43d', '#d56948', '#42997b', '#d6e0dd', '#5373ae', '#392e33']
  for (let x = 3; x <= w; x += 7 + random() * 8) {
    const y = 137 + random() * 16
    rect(c, jerseys[Math.floor(random() * jerseys.length)]!, x, y, 8, 14)
    oval(c, '#593525', x + 4, y - 2.5, 3.4, 4.2)
    oval(c, random() < .81 ? '#261e24' : '#f8eee5', x + 4, y - 5, 4, 2.4)
  }
  for (let i = 0; i < 6; i++) {
    const x = i * 140
    rect(c, i % 2 ? '#195049' : '#f0c169', x, 152, 140, 22)
    c.fillStyle = i % 2 ? '#f9dfa6' : '#234a44'
    c.font = 'bold 13px system-ui, sans-serif'
    c.textAlign = 'center'
    c.fillText(i % 2 ? 'LAST STOP' : 'እግር ኳስ', x + 70, 168)
  }
}

export function frame(c: Pen) {
  const [left, top] = project({ x: -goal.width / 2, y: goal.height, z: 0 })
  const [right, bottom] = project({ x: goal.width / 2, y: 0, z: 0 })
  line(c, '#a9b3a1', 10, [left - 4, bottom + 2], [left - 4, top - 3], [right + 4, top - 3], [right + 4, bottom + 2])
  line(c, '#fffbe1', 6, [left - 5, bottom], [left - 5, top - 5], [right + 3, top - 5], [right + 3, bottom])
}

function net(c: Pen) {
  const [left, top] = project({ x: -goal.width / 2, y: goal.height, z: 0 })
  const [right, bottom] = project({ x: goal.width / 2, y: 0, z: 0 })
  const [back, high] = project({ x: -goal.width / 2, y: goal.height, z: -1.2 })
  const [far, low] = project({ x: goal.width / 2, y: 0, z: -1.8 })
  const cord = '#fffbea96'
  rect(c, '#13292a38', left, top, right - left, bottom - top)
  line(c, '#e6e3c4', 3, [left, bottom], [w - far, low], [far, low], [right, bottom])
  for (let i = 0; i <= 36; i++) {
    const t = i / 36
    line(c, cord, .99, [left + t * (right - left), top], [back + t * (w - 2 * back), high], [w - far + t * (far * 2 - w), low])
  }
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    const y = high + t * (low - high), x = back + t * (w - far - back)
    line(c, cord, 1, [left, top + t * (bottom - top)], [x, y], [w - x, y], [right, top + t * (bottom - top)])
  }
  frame(c)
}

export function backdrop(c: Pen, evening: boolean, rain: boolean) {
  let seed = 125
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  skyline(c, random, evening, rain)
  rail(c, random)
  const turf = c.createLinearGradient(0, 174, 0, h)
  turf.addColorStop(0, '#96b852')
  turf.addColorStop(.51, '#69973f')
  turf.addColorStop(1, '#356e43')
  rect(c, turf, 0, 174, w, h - 174)
  for (let z = -23; z < 14; z += 4) {
    const start = horizon + projection.eye * scale(z)
    rect(c, '#18382a1f', 0, start, w, horizon + projection.eye * scale(z + 2) - start)
  }
  for (let n = 0; n < 2800; n++) {
    const y = 174 + random() * (h - 174), x = random() * w, k = (y - horizon) / 175
    line(c, n % 2 ? '#fff59b2e' : '#18371332', k, [x, y], [x + k, y - 1.5 * k])
  }
  if (rain || evening) rect(c, evening ? '#16255074' : '#12406042', 0, 174, w, h - 174)
  const y = (z: number) => horizon + projection.eye * scale(z)
  for (const z of [0, 5.5]) line(c, '#edecccce', z ? 3 : 2, [0, y(z)], [w, y(z)])
  oval(c, '#f5f1c6', w / 2, y(goal.spot), 19, 4)
  net(c)
}
