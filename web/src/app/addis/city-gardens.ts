import type { City, Point, Site } from './city-mesh'

export function flowers(s: Site, w: number, bench = false) {
  s.solid(0, 0, w, 0.99, bench ? 0.38 : 0.52, bench ? 0x435966 : 0xbd7050)
  if (bench) {
    for (let i = 0; i < 3; i++) s.box(0, 0.38, 0.09 + i * 0.17, w + 0.09, 0.09, 0.14, 0xe5a357)
    s.box(0, 0.38, -0.26, w, 0.51, 0.47, 0x985c3d)
    for (const y of [0.53, 0.75]) s.front(0, y, -0.015, w, 0.12, 0xe5a357)
  } else {
    s.box(0, 0.51, 0, w + 0.1, 0.13, 1.08, 0xffdaa4)
    s.front(0, 0.19, 0.505, w, 0.2, 0xffffff, 'woven')
  }
  s.box(0, bench ? 0.89 : 0.64, bench ? -0.26 : 0, w - 0.13, bench ? 0.09 : 0.22, bench ? 0.38 : 0.85, 0x3a784b)
  for (let i = 0; i < w * 1.4; i++) {
    const x = i * 0.68 - w / 2 + 0.29
    const t = s.random()
    const z = bench ? -0.26 : t * 0.47 - 0.23
    const y = (bench ? 1.07 : 0.94) + t * 0.23
    for (const side of [-1, 1]) {
      s.face([[x - 0.13, 0.84, z], [x + 0.11, 0.84, z + 0.08], [x + side * 0.43, y + 0.12, z + side * 0.14]],
        side === 1 ? 0x8cb841 : 0x529142)
    }
    s.crown(x, y, z, 0.22, 0.17, 0.19, t > 0.76 ? 0xffdab2 : i % 2 ? 0xf4524a : 0xffb327, 4)
  }
}

function limb(s: Site, from: Point, to: Point, base: number, end: number, palm = false) {
  const sides = palm ? 6 : 3
  const edge = ([x, y, z]: Point, r: number, i: number): Point => {
    const angle = i * 2 * Math.PI / sides
    return [x + r * Math.sin(angle), y, z + r * Math.cos(angle)]
  }
  for (let i = 0; i < sides; i++) {
    s.face([edge(from, base, i), edge(from, base, i + 1), edge(to, end, i + 1), edge(to, end, i)],
      palm ? 0xfff2d0 : 0x754638, palm ? 'bark' : 'white', 0.75)
  }
}

function palm(s: Site, height: number) {
  const lean = Math.sin(height * 5) * 0.65
  limb(s, [0, 0, 0], [lean, height, 0], 0.28, 0.15, true)
  s.crown(lean, height - 0.31, 0, 0.59, 0.85, 0.56, 0x777032)
  for (let i = 0; i < 13; i++) {
    const a = 2.4 * i + height
    const reach = 2.94 + s.random() * 0.97 - (i > 10 ? 0.96 : 0)
    const drop = i < 7 ? -1.85 : i < 11 ? -0.32 : 1.15
    const leaf = (t: number, offset = 0): Point => [
      lean + reach * t * Math.sin(a) - offset * Math.cos(a),
      height + t * drop + 4.9 * t * (1 - t) - Math.abs(offset) * 0.61,
      reach * t * Math.cos(a) + offset * Math.sin(a),
    ]
    const root = leaf(0), bow = leaf(0.39), bend = leaf(0.65), end = leaf(0.82), tip = leaf(1)
    for (const sign of [-1, 1]) {
      const color = i < 7 ? (sign === 1 ? 0x448844 : 0x327548) : (sign === 1 ? 0x99bf43 : 0x6ca442)
      const edge = leaf(0.47, sign * 0.53)
      const split = leaf(0.74, sign * 0.49)
      s.face([root, bow, edge], color)
      s.face([bow, split, edge], color)
      s.face([bow, bend, split], color)
      s.face([bend, end, leaf(0.91, sign * 0.38)], color)
      s.face([end, tip, leaf(0.96, sign * 0.19)], color)
    }
  }
}

function foliage(s: Site, x: number, y: number, z: number, w: number, h: number, d: number, color: number, sides = 5) {
  const turn = s.random() * Math.PI * 2
  const top: Point = [x + 0.14 * w, y + h, z]
  const bottom: Point = [x - 0.21 * w, y - h * 0.78, z + 0.08 * d]
  const rim = Array.from({ length: sides }, (_, i) => {
    const a = turn + i * Math.PI * 2 / sides
    const b = a + Math.PI / sides
    const t = s.random()
    const r = 0.79 + t * 0.31
    const upper: Point = [x + w * Math.cos(a) * r, y + h * (0.67 - t * 0.49), z + d * Math.sin(a) * r]
    const lower: Point = [x + w * Math.cos(b) * 0.89, y - h * (0.08 + t * 0.46), z + d * Math.sin(b) * 0.89]
    return { upper, lower }
  })
  for (const [i, a] of rim.entries()) {
    const b = rim[(i + 1) % sides]!
    s.face([b.upper, a.upper, top], color)
    s.face([a.upper, b.upper, a.lower], color, 'white', 0.94)
    s.face([a.lower, b.upper, b.lower], color, 'white', 0.83)
    s.face([a.lower, b.lower, bottom], color, 'white', 0.73)
  }
}

export function tree(s: Site, kind: 'palm' | 'jacaranda' | 'green', rise = 0) {
  s.block(0, 0, 0.74, 0.74)
  s.floor(0, 0, 1.48, 1.48, 0.024, 0x967857)
  s.pool(0, 0, 1.42, 1.41, 0.58)
  const h = rise + 5.17 + s.random() * 2.5
  if (!s.city.evening) s.pool(0, 0, 4.72, 4.56, 0.38, h)
  if (kind === 'palm') {
    palm(s, h + 2.8)
    return
  }
  const purple = kind === 'jacaranda'
  const leaves = purple ? [0x794eaa, 0xb375d5, 0xcd8ae7, 0x925ccd] : [0x28715b, 0x669f44, 0x99b84b, 0x41834d]
  const fork: Point = [0.17 * Math.cos(h), 2.53 + rise * 0.28, 0.14 * Math.sin(h)]
  limb(s, [0, 0, 0], fork, 0.34, 0.21)
  limb(s, fork, [0, h + 0.68, 0], 0.23, 0.11)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + h
    const dx = Math.cos(a), dz = Math.sin(a)
    const y = h - s.random() * 1.26
    const reach = 2.2 + 0.38 * Math.cos(3 * a)
    limb(s, fork, [dx * reach, y, dz * reach], 0.19, 0.085)
    foliage(s, dx * reach, y, dz * reach, 1.69 + s.random(), 1.18 + s.random() * 0.49, 1.87, leaves[i % 4]!)
    if (purple) foliage(s, dx * (reach + 1.1), y + 0.18, dz * (reach + 1.1),
      1.14, 0.87, 1.19, i % 2 ? 0xe69bf2 : 0xb880ec, 4)
  }
  foliage(s, 0, h + 0.83, 0, 2.59, 1.66, 2.52, leaves[1]!)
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
  if (bole || s.random() < 0.66) flowers(s.at(40, -11.35), 4.6, bole && !mall)
  if (bole) tree(s.at(16.5, -11.55), 'palm')
  s.floor(11.4, -28.49, 1.92, 21.69, 0.023, 0x82a552)
}

export function horizon(city: City) {
  for (const [radius, height, day, dusk] of [
    [385, 64, 0xacc2d3, 0x746b91], [370, 47, 0x8bb3ba, 0x524f78], [353, 26, 0x73a092, 0x323857],
  ] as const) {
    const color = city.evening ? dusk : day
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
