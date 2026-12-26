import type { City, Point, Site } from './city-mesh'

export function flowers(s: Site, w: number) {
  s.solid(0, 0, w, 0.99, 0.52, 0xbd7050)
  s.box(0, 0.51, 0, w + 0.1, 0.13, 1.08, 0xffdaa4)
  s.box(0, 0.64, 0, w - 0.13, 0.33, 0.85, 0x3a784b)
  for (let i = 0; i < w * 1.4; i++) {
    s.crown(i * 0.68 - w / 2 + 0.29, 1, s.random() * 0.51 - 0.25, 0.34, 0.24, 0.32, i % 2 ? 0xff6c52 : 0xffbb39, 4)
  }
}

function palm(s: Site, height: number) {
  s.box(0, 0, 0, 0.38, height, 0.38, 0x92623c)
  s.crown(0, height - 0.31, 0, 0.69, 0.93, 0.68, 0x757332)
  for (let i = 0; i < 13; i++) {
    const a = 2.4 * i
    const leaf = (r: number, y: number, offset: number): Point => [
      r * Math.sin(a) - offset * Math.cos(a), y + height, r * Math.cos(a) + offset * Math.sin(a),
    ]
    const end = i < 8 ? -1.61 : -0.14
    const tip = leaf(2.7 + s.random() * 0.78, end, 0)
    const center = leaf(1.69, 1.11 + end * 0.52, 0)
    for (const side of [-0.47, 0.47]) {
      const fold = leaf(1.85, 0.83 + end * 0.52, side)
      s.face([leaf(0, -0.23, 0), center, fold], i < 8 ? 0x37834b : 0x97bc4e)
      s.face([center, tip, fold], i < 8 ? 0x4a9049 : 0x75a43b)
    }
  }
}

export function tree(s: Site, kind: 'palm' | 'jacaranda' | 'green', rise = 0) {
  s.block(0, 0, 0.74, 0.74)
  s.floor(0, 0, 1.48, 1.48, 0.024, 0x967857)
  s.pool(0, 0, 1.42, 1.41, 0.58)
  const h = rise + 5.17 + s.random() * 2.5
  s.pool(0, 0, 4.72, 4.56, 0.38, h)
  if (kind === 'palm') {
    palm(s, h + 2.8)
    return
  }
  const purple = kind === 'jacaranda'
  const leaves = purple ? [0x75429d, 0xae68d1, 0xcd83e2, 0x9552c6] : [0x28715b, 0x669f44, 0x99b84b, 0x41834d]
  s.box(0, 0, 0, 0.4, h - 0.5, 0.4, 0x694337)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + h
    const dx = Math.cos(a), dz = Math.sin(a)
    const y = h - s.random() * 0.86
    s.face([[0, 2.31, 0], [dx * 2.14, y, dz * 2.14], [dx * 2.14, y + 0.42, dz * 2.14], [0, 3.08, 0]], 0x60413a)
    s.crown(dx * 2, y, dz * 2, 1.67 + s.random(), 1.4 + s.random() * 0.45, 1.94, leaves[i % 4]!)
    if (purple) s.crown(dx * 3.1, y + 0.45, dz * 3, 1.02, 0.87, 0.98, i % 2 ? 0xdb93e9 : 0xb880ec, 5)
  }
  s.crown(0, h + 0.92, 0, 2.74, 1.75, 2.82, leaves[1]!)
  if (purple) for (let i = 0; i < 28; i++) {
    const x = 5 * (s.random() - 0.5), z = 5 * (s.random() - 0.5)
    s.face([[x, 0.03, z], [x + 0.13, 0.03, z + 0.12], [x + 0.09, 0.03, z - 0.08]], i % 2 ? 0xb864ca : 0xe3a4eb)
  }
}

export function boulevard(s: Site, bole: boolean, mall: boolean) {
  tree(s.at(11.38, -19.6), bole ? 'jacaranda' : 'green')
  tree(s.at(11.38, -37.5), bole || s.random() < 0.34 ? 'palm' : 'jacaranda')
  if (mall) flowers(s.at(27, -11.41), 2.31)
  else tree(s.at(27, -11.41), bole ? 'jacaranda' : s.random() < 0.7 ? 'green' : 'palm')
  if (bole || s.random() < 0.66) flowers(s.at(40, -11.35), 4.6)
  if (bole) tree(s.at(16.5, -11.55), 'palm')
  s.floor(11.4, -28.49, 1.92, 21.69, 0.023, 0x82a552)
}

export function horizon(city: City) {
  for (const [radius, height, color] of [[385, 64, 0xacc2d3], [370, 47, 0x8bb3ba], [353, 26, 0x73a092]] as const) {
    const count = 141
    const rim = Array.from({ length: count }, (_, i): Point => {
      const a = i * Math.PI * 2 / count
      const peaks = 0.83 + Math.cos(a) * 0.42 + 0.21 * Math.sin(5 * a) + 0.17 * Math.sin(9 * a)
      return [radius * Math.sin(a), height * peaks + city.random() * 7, -radius * Math.cos(a)]
    })
    for (const [i, top] of rim.entries()) {
      const next = rim[(i + 1) % count]!
      const left: Point = [top[0], -23, top[2]]
      const right: Point = [next[0], -23, next[2]]
      city.horizon.face([left, right, next], color, 0.92 + city.random() * 0.11, 0.81, 'white')
      city.horizon.face([left, next, top], color, 1, 0.95, 'white')
      if (radius !== 353) continue
      for (let j = 0; j < 5; j++) {
        const dx = (next[0] - top[0]) / 5, dz = (next[2] - top[2]) / 5
        const x = top[0] + dx * j, y = top[1] + j * (next[1] - top[1]) / 5, z = top[2] + dz * j
        city.horizon.face([[x, y - 1, z], [x + dx, y - 1, z + dz], [x + dx * 0.5, y + city.random() * 5, z + dz * 0.5]], color, 0.89, 1, 'white')
      }
    }
  }
  for (let turn = 0; turn < 4; turn++) {
    const belt = city.site(0, 0, turn)
    for (let i = -24; i <= 24; i++) {
      const x = i * 11, z = -272 - city.random() * 24, h = 9 + city.random() ** 3 * 49
      const w = 12 + city.random() * 10
      belt.box(x, -1, z, w, h, 15, 0x84a0af)
      belt.front(x, 3, z + 7.52, w - 1.7, h - 5, 0xb9c7d8, 'glass')
      belt.box(x, h - 1, z, w / 2, 2.9, 8, 0x869591)
    }
    belt.floor(0, -305, 620, 110, -0.02, 0x7b915d)
  }
}
