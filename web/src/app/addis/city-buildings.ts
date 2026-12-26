import type { Sign } from './city-atlas'
import type { Site } from './city-mesh'
import { flowers, tree } from './city-gardens'

const shops = ['coffee', 'book', 'bread', 'juice', 'flowers', 'music', 'bike', 'tea', 'hotelSmall', 'fruit', 'cloth', 'food'] as const
const awnings = [0xbc462b, 0x12635d, 0xe29728, 0x2a688c, 0x963346, 0x547041]
const paint = [0xe5a765, 0xf2dfbd, 0xd5815a, 0x92bfb3, 0xe3cba9, 0xefd299, 0xd9b1a4, 0xcecdba]
const bone = 0xffeaca

export function plaque(s: Site, text: Sign, w: number, y: number, h = w * 0.25) {
  s.box(0, y - 0.09, 0.08, w + 0.18, h + 0.18, 0.21, bone)
  s.front(0, y, 0.2, w, h, 0xffffff, text)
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

function storefront(s: Site, width: number, name: Sign) {
  for (const side of [-1, 1]) s.box(side * (width / 2 - 0.26), 0, 0, 0.4, 4.4, 0.38, bone)
  const bays = Math.max(1, Math.round(width / 8))
  const span = (width - 1.1) / bays
  for (let i = 0; i < bays; i++) {
    s.front((i - (bays - 1) / 2) * span, 0.17, 0.04, span - 0.2, 3.1, 0xfff4ea, 'store')
  }
  s.box(0, 0.04, 0, width - 0.42, 0.21, 0.49, 0x756556)
  plaque(s, name, Math.min(width - 0.7, 6.85), 3.37, 1.34)
  canopy(s, width - 0.92, 2.72, awnings[Math.floor(s.random() * awnings.length)]!)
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
  const tint = s.random() < 0.55 ? 0xa2e5ff : 0xfff7ea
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

function house(s: Site, w: number, d: number, corner: boolean, modern: boolean) {
  const floors = 1 + Math.floor(s.random() * (modern ? 4 : 3))
  const h = 5 + floors * 3.28
  const body = paint[Math.floor(s.random() * paint.length)]!
  s.solid(0, 0, w, d, h, body)
  for (const [i, { side, width }] of walls(s, w, d).entries()) {
    if (i === 0 || (i === 1 && corner)) {
      storefront(side, width, shops[Math.floor(s.random() * shops.length)]!)
      if (modern || floors === 1) side.front(0, 5.07, 0.045, width - 1, h - 5.56, 0xfffbec, 'glass')
      else for (let floor = 0; floor < floors; floor++) {
        const y = 5.08 + floor * 3.28
        const panes = Math.floor(width / 3.35)
        for (let j = 0; j < panes; j++) {
          const x = width * ((j + 0.5) / panes - 0.5)
          side.front(x, y + 0.42, 0.032, 2.34, 2.19, 0xf5d7ac)
          side.front(x, y + 0.56, 0.058, 2.09, 1.91, 0x436278, 'white', 0.55)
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

export function shopsAndCourt(s: Site, modern: boolean) {
  const w = 14 + s.random() * 3.6
  const d = 14 + s.random() * 3.3
  house(s.at(14.5 + w / 2, -14.5 - d / 2), w, d, true, modern)
  house(s.at(30.84 + w / 2, -21.25), 30.72 - w, 12.32, false, false)
  house(s.at(20.86, -30.84 - d / 2, -1), 30.72 - d, 12.49, false, modern)
  s.floor(37, -37, 15.7, 15.7, 0.019, 0x9bb069)
  tree(s.at(36, -37), s.random() < 0.6 ? 'green' : 'jacaranda')
  flowers(s.at(38, -30), 4.75)
}
