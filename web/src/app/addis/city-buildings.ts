import { home, type Lot } from './city-layout'
import type { Sign } from './city-atlas'
import type { Point, Site } from './city-mesh'
import { shops, type Shop } from './city-windows'

const awnings = [0xbc462b, 0x12635d, 0xe29728, 0x2a688c, 0x963346, 0x547041]
const paint = [0xe5a765, 0xf2dfbd, 0xd5815a, 0x92bfb3, 0xe3cba9, 0xefd299, 0xd9b1a4, 0xcecdba]
const glazing = [0xa2e5ff, 0xfff7ea, 0xbfedd5, 0xffd6af]
const bone = 0xffeaca

export function plaque(s: Site, text: Sign, w: number, y: number, h = w * 0.25) {
  s.box(0, y - 0.09, 0.08, w + 0.18, h + 0.18, 0.21, bone)
  s.front(0, y, 0.2, w, h, 0xffffff, text)
  if (s.city.evening && y < 6) s.glow(0, 0.5, w * 0.94, 5.6, 0.32)
}

export function canopy(s: Site, w: number, y: number, color: number, depth = 1.42) {
  const stripes = Math.floor(w / 1.3) * 2 + 1
  for (let i = 0; i < stripes; i++) {
    const x = w * (i / stripes - 0.5), r = x + w / stripes
    const cloth = i % 2 ? bone : color
    s.face([[x, y, depth], [r, y, depth], [r, y + 0.63, 0], [x, y + 0.63, 0]], cloth)
    s.front((x + r) / 2, y - 0.2, depth, w / stripes, 0.2, cloth)
  }
}

export function coffeeCounter(s: Site) {
  s.solid(0, 0.43, 2.92, 0.81, 0.91, 0x78452d)
  s.box(0, 0.91, 0.43, 3.06, 0.09, 0.94, 0xd8954b)
  s.front(0, 0.39, 0.843, 2.91, 0.37, 0xffffff, 'woven')
  const vessel = (x: number, y: number, height: number, base: number, rim: number, color: number) => {
    const edge = (i: number, r: number, h: number): Point => [
      x + r * Math.sin(i * Math.PI / 4), y + h, 0.48 + r * Math.cos(i * Math.PI / 4),
    ]
    for (let i = 0; i < 8; i++) {
      s.face([edge(i, base, 0), edge(i + 1, base, 0), edge(i + 1, rim, height), edge(i, rim, height)], color)
    }
  }
  const clay = 0x3c2631
  vessel(-0.77, 1, 0.21, 0.14, 0.29, clay)
  vessel(-0.77, 1.21, 0.25, 0.29, 0.08, clay)
  vessel(-0.77, 1.46, 0.31, 0.08, 0.06, clay)
  vessel(-0.77, 1.77, 0.05, 0.06, 0.1, 0xc36b39)
  s.face([[-1.02, 1.23, 0.48], [-0.87, 1.27, 0.48], [-1.23, 1.66, 0.48], [-1.32, 1.66, 0.48]], clay)
  for (let i = 0; i < 6; i++) {
    const handle = (j: number, r: number): Point =>
      [-0.57 + r * Math.sin(j * 0.54), 1.42 + r * Math.cos(j * 0.54), 0.48]
    s.face([handle(i, 0.19), handle(i + 1, 0.19), handle(i + 1, 0.13), handle(i, 0.13)], clay)
  }
  for (const x of [0.03, 0.38, 0.73, 1.08]) {
    vessel(x, 1, 0.13, 0.071, 0.11, 0xfff1c9)
    vessel(x, 1.13, 0.027, 0.11, 0.12, 0xd74421)
  }
}

export function coffeeSign(s: Site) {
  s.box(0, 4.66, 1.06, 0.11, 0.1, 2.17, 0x442939)
  for (const d of [0.69, 1.82]) s.box(0, 4.31, d, 0.06, 0.36, 0.06, 0x442939)
  s.box(0, 3.27, 1.26, 0.14, 1.09, 1.63, 0xebad59)
  for (const turn of [-1, 1]) s.at(0, 1.26, turn).front(0, 3.34, 0.081, 1.51, 0.95, 0xffffff, 'jebena')
}

function produce(s: Site) {
  s.solid(0, 0.45, 3.39, 0.89, 0.74, 0x985938)
  s.front(0, 0.51, 0.903, 3.38, 0.14, 0xe9a761)
  for (const [i, color] of [0x91af3d, 0xff9e29, 0xdf4821].entries()) {
    const x = (i - 1) * 1.1
    s.face([[x - 0.51, 0.74, 0.87], [x + 0.51, 0.74, 0.87], [x + 0.51, 1.08, 0.08], [x - 0.51, 1.08, 0.08]], color)
    for (let j = -1; j <= 1; j++) {
      const mid = x + j * 0.31
      const tip: Point = [mid, j === 0 ? 1.27 : 1.18, 0.49]
      s.face([[mid - 0.21, 0.8, 0.77], [mid + 0.21, 0.8, 0.77], tip], color)
      s.face([[mid + 0.21, 0.8, 0.77], [mid + 0.21, 1.05, 0.11], tip], color)
    }
  }
}

function storefront(s: Site, width: number, name: Shop) {
  const style = s.random()
  const canvas = awnings[Math.floor(style * awnings.length)]!
  const trim = style < 0.4 ? 0x683f39 : style < 0.7 ? bone : 0x284453
  const span = (width - 3.8) / 2
  for (const side of [-1, 1]) {
    s.box(side * (width / 2 - 0.26), 0, 0, 0.4, 4.4, 0.38, trim)
    const x = side * (span / 2 + 1.34)
    s.front(x, 0.33, 0.05, span, 2.92, 0xfff9ed, `${name}Window`)
    s.front(side * 1.24, 0.12, 0.18, 0.17, 3.13, trim)
  }
  s.front(0, 0.08, 0.04, 2.37, 3.17, 0xffffff, 'doors')
  s.box(0, 0.04, 0, width - 0.42, 0.29, 0.49, trim)
  plaque(s, name, Math.min(width - 0.7, 6.85), 3.37, 1.34)
  if (name === 'coffee' || name === 'food' || name === 'cloth' || name === 'tea') {
    for (const side of [-1, 1]) {
      const x = side * (span / 2 + 1.34)
      s.face([[x - span / 2, 2.82, 1.28], [x + span / 2, 2.82, 1.28], [x + span / 2, 3.26, 0], [x - span / 2, 3.26, 0]], canvas)
      s.front(x, 2.54, 1.28, span, 0.28, 0xffffff, 'woven')
    }
    if (name === 'coffee') {
      coffeeSign(s.at(width / 2 - 0.68, 0))
      coffeeCounter(s.at(-span / 2 - 1.34, 0))
    }
  } else if (name === 'flowers' || name === 'fruit' || name === 'bread' || name === 'juice') {
    const stripe = style < 0.33 ? 'rustStripe' : style < 0.66 ? 'jadeStripe' : 'goldStripe'
    const r = width / 2 - 0.46
    s.face([[-r, 2.72, 1.42], [r, 2.72, 1.42], [r, 3.35, 0], [-r, 3.35, 0]], 0xffffff, stripe)
    s.front(0, 2.49, 1.42, r * 2, 0.23, 0xffffff, stripe)
    if (name === 'fruit') produce(s.at(span / 2 + 1.34, 0))
  } else {
    const w = name === 'hotelSmall' ? width - 0.72 : 4.8
    s.box(0, 2.9, 0.79, w, 0.29, 1.83, trim)
    s.front(0, 2.98, 1.72, w, 0.11, 0xffc359, 'light')
  }
}

function walls(s: Site, w: number, d: number) {
  return [
    { side: s.at(0, d / 2), width: w },
    { side: s.at(-w / 2, 0, -1), width: d },
    { side: s.at(0, -d / 2, 2), width: w },
    { side: s.at(w / 2, 0, 1), width: d },
  ]
}

export function tower(s: Site, w: number, d: number, h: number, y = 0) {
  const stone = s.random() < 0.52 ? 0xf2ddba : 0xb4c8ce
  const tint = glazing[Math.floor(s.random() * glazing.length)]!
  if (y === 0) s.solid(0, 0, w, d, h, stone)
  else s.box(0, y, 0, w, h, d, stone)
  const bands = Math.max(1, Math.round(h / 13))
  for (let i = 1; i <= bands; i++) {
    s.box(0, y + i * h / bands - 0.35, 0, w + 0.61, 0.32, d + 0.61, stone)
  }
  for (const { side, width } of walls(s, w, d)) {
    for (let i = 0; i < bands; i++) {
      const bottom = y + h * i / bands
      side.front(0, bottom, 0.043, width - 0.8, h / bands - 0.3, tint, 'glass', 0.71)
    }
    for (const sign of [-1, 1]) side.box(sign * (width / 2 - 1.4), y, 0.06, 0.53, h + 1.37, 0.67, stone)
  }
  s.box(0, h + y, 0, w * 0.71, 2.21, d * 0.62, 0x53838e)
  s.box(0, h + y + 2.21, 0, w * 0.78, 0.48, d * 0.69, stone)
  if (h > 37) s.box(0, h + y + 2.68, 0, 0.21, 7, 0.21, 0x53616a)
}

function house(s: Site, w: number, d: number, corner: boolean, modern: boolean, trades: Shop[]) {
  const floors = 1 + Math.floor(s.random() * (modern ? 4 : 3))
  const h = 5 + floors * 3.28
  const finish = Math.floor(s.random() * paint.length)
  const body = paint[finish]!
  s.solid(0, 0, w, d, h, body)
  for (const [i, { side, width }] of walls(s, w, d).entries()) {
    if (i === 0 || (i === 1 && corner)) {
      storefront(side, width, trades.splice(Math.floor(s.random() * trades.length), 1)[0]!)
      if (floors === 1) {
        const span = (width - 1) / 4
        for (let j = 0; j < 4; j++) side.front((j - 1.5) * span, 5.19, 0.05, span - 0.35, 2.5, bone, 'arch')
      } else if (modern) {
        side.front(0, 5.07, 0.045, width - 1, h - 5.56, glazing[finish % glazing.length]!, 'glass')
        if (finish % 2) for (let j = -1; j <= 1; j++) {
          side.box(width * j * 0.29, 5.07, 0.16, 0.23, h - 5.4, 0.48, bone)
        }
      } else for (let floor = 0; floor < floors; floor++) {
        const y = 5.08 + floor * 3.28
        const panes = Math.floor(width / 3.35)
        for (let j = 0; j < panes; j++) {
          const x = width * ((j + 0.5) / panes - 0.5)
          side.front(x, y + 0.42, 0.032, 2.34, 2.19, 0xf5d7ac)
          const lit = s.city.evening && (finish + floor * 2 + j * 3) % 7 < 3
          side.front(x, y + 0.56, 0.058, 2.09, 1.91, lit ? 0xffd586 : 0x436278, lit ? 'light' : 'white', 0.55)
          side.front(x, y + 0.56, 0.068, 0.12, 1.91, bone)
        }
        side.box(0, y + 0.05, 0.28, width - 0.83, 0.22, 0.92, bone)
        side.front(0, y + 0.26, 0.735, width - 0.86, 0.78, 0x537281, 'white', 0.55)
        side.box(0, y + 1.01, 0.715, width - 0.79, 0.084, 0.11, 0x313d4a)
      }
    } else {
      side.front(0, 1.62, 0.025, width - 1.81, h - 2.11, 0xfff4d4, 'windows')
    }
  }
  s.box(0, 4.91, 0, w + 0.45, 0.26, d + 0.45, bone)
  s.box(0, h - 0.35, 0, w + 0.7, 0.42, d + 0.7, bone)
  if (modern && corner) {
    tower(s, w - 1.72, d - 1.83, 16 + s.random() * 37, h)
  } else if (s.random() < 0.52) {
    const roof = s.random() < 0.5 ? 0xb45742 : 0x537477
    for (const side of [s, s.at(0, 0, 2)]) {
      side.face([[-w / 2, h, d / 2], [w / 2, h, d / 2], [w * 0.31, h + 2.52, 0], [-w * 0.31, h + 2.52, 0]], roof)
      side.face([[w / 2, h, d / 2], [w / 2, h, -d / 2], [w * 0.31, h + 2.52, 0]], roof)
    }
  } else {
    s.box(w / 4, h, 0, 3.3, 2.66, 4.87, 0xd8be9d)
    s.box(-w / 4, h, 2, 2, 2.11, 2, 0x2a4650)
    s.box(-w / 4, h + 2.1, 2, 2.15, 0.31, 2.15, 0x577474)
  }
}

export function roadsideShop(s: Site, w: number, d: number, modern: boolean, trade?: Shop) {
  house(s, w, d, false, modern, trade ? [trade] : [...shops])
}

export function residence(s: Site, lot: Lot) {
  const { w, d, seed } = lot
  const { pitched, roof, tank, floors } = home(lot)
  const h = 3.35 + (floors - 1) * 2.83
  const finish = paint[(seed >>> 12) % paint.length]!
  s.solid(0, 0, w, d, h, finish)
  const front = d / 2
  const entrance = Math.min(8, w - 1)
  s.front(0, .015, front + .035, entrance, 3.12, 0xffffff, 'porch')
  s.floor(0, front + 1.48, entrance + 1.2, 3.07, -.031, 0xfaf0d9, 'pavers')
  if (floors > 1) s.front(0, 3.5, front + .035, w - 1.27, h - 3.95, 0xfff7dd, 'windows')
  s.at(0, 0, 2).front(0, .45, front + .035, w - 1.27, h - 1.01, 0xfff7dd, 'windows')
  if (pitched) {
    const width = w / 2 + .46, depth = front + .47
    const ridge = Math.max(1, width - depth * .62), peak = h + 1.1 + d * .088
    for (const side of [s, s.at(0, 0, 2)]) {
      side.face([[-width, h, depth], [width, h, depth], [ridge, peak, 0], [-ridge, peak, 0]], roof, 'tin')
      side.face([[width, h, depth], [width, h, -depth], [ridge, peak, 0]], roof, 'tin')
      side.front(0, h - .16, depth, width * 2, .18, 0xf5e0bc)
    }
    if (seed % 3 !== 0) {
      const width = entrance / 2 + .5
      s.face([[-width, 2.74, front + 1.4], [width, 2.74, front + 1.4], [width, 3.19, front], [-width, 3.19, front]], roof, 'tin')
      s.front(0, 2.58, front + 1.4, width * 2, .18, 0xffefd1)
    }
  } else {
    s.box(0, h, 0, w + .45, .38, d + .46, roof)
    if (tank) s.box(0, h + .38, 0, 2.1, 1.73, 2.1, 0x34414a)
    for (const i of [-1, 1]) {
      const wall = s.at(0, 0, i)
      wall.front(0, .5, w / 2 + .04, d - 1.6, h - 1.12, 0xdee6dc, 'windows')
    }
  }
}
