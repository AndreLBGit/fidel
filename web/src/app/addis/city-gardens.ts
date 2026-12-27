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
  // Bearing clockwise from north, then the heights of the skyline, middle ridge and foothills.
  // The saddle at 4° frames the setting sun from Cameroon Street.
  const hills = [
    [0, 86, 55, 38], [4, 85, 60, 31], [7, 90, 64, 29], [10, 98, 63, 36],
    [12, 108, 68, 42], [15, 109, 78, 48], [22, 94, 71, 59],
    [24, 89, 65, 53], [28, 91, 59, 49], [31, 90, 65, 42], [37, 71, 58, 30],
    [43, 62, 44, 34], [49, 64, 37, 27], [56, 83, 36, 20], [60, 86, 43, 24],
    [68, 70, 49, 34], [74, 62, 51, 38], [82, 57, 36, 30], [91, 43, 28, 17],
    [97, 48, 34, 23], [104, 62, 33, 20], [108, 63, 29, 16], [115, 46, 26, 14],
    [125, 36, 24, 18], [139, 31, 21, 10], [148, 42, 30, 13], [157, 44, 35, 23],
    [168, 29, 23, 16], [179, 35, 18, 12], [188, 49, 31, 14], [193, 51, 36, 19],
    [202, 44, 37, 26], [209, 39, 29, 17], [220, 32, 23, 14], [231, 43, 25, 19],
    [238, 58, 37, 18], [247, 56, 44, 25], [256, 71, 50, 35], [260, 72, 47, 32],
    [269, 59, 39, 20], [281, 45, 34, 25], [290, 54, 32, 16], [297, 72, 42, 24],
    [302, 77, 57, 27], [311, 68, 59, 38], [318, 57, 43, 35], [326, 63, 37, 22],
    [334, 82, 41, 30], [342, 85, 59, 36], [347, 78, 62, 42], [353, 81, 58, 43],
  ] as const
  const polar = (bearing: number, y: number, radius: number): Point => {
    const a = bearing * Math.PI / 180
    return [radius * Math.sin(a), y, -radius * Math.cos(a)]
  }
  const face = (points: Point[], color: number, light = 1, base = 1) =>
    city.horizon.face(points, color, light, base, 'white')

  for (const [layer, radius, day, dusk] of [
    [1, 407, 0xa3bacf, 0x7a6b91], [2, 386, 0x7ca8ae, 0x514f78], [3, 365, 0x548978, 0x303958],
  ] as const) {
    const color = city.evening ? dusk : day
    const rim = hills.map((row, i) => {
      const angle = row[0], height = row[layer]
      const span = (hills[i + 1]?.[0] ?? 360) - angle
      const fold = angle + span * (0.5 + 0.24 * Math.sin(i * 5 + layer))
      return {
        crest: polar(angle, height, radius),
        shoulder: polar(fold, height * (0.53 + 0.2 * Math.cos(i * 2 + layer)), radius - 14),
        foot: polar(fold, -23, radius - 18),
      }
    })
    for (const [i, a] of rim.entries()) {
      const b = rim[(i + 1) % rim.length]!
      const light = 1 + Math.max(-0.12, Math.min(0.12, (b.crest[1] - a.crest[1]) / 100))
      // Stagger the folds below the crest and fade into mist at the foot of each slope.
      face([a.crest, b.crest, a.shoulder], color, light * 1.17, 0.85)
      face([a.shoulder, b.shoulder, b.crest], color, 0.98, 1.2)
      face([a.foot, b.foot, b.shoulder, a.shoulder], color, 1.18, 1.47)
      if (layer === 3 && [15, 68, 148, 247, 302, 347].includes(hills[i]![0])) hamlet(a.crest, b.crest)
    }
  }

  // Place the hamlets on the actual crest edges so their roofs step with the hillside.
  function hamlet(a: Point, b: Point) {
    const span = Math.hypot(b[0] - a[0], b[2] - a[2])
    const dx = (b[0] - a[0]) / span, dz = (b[2] - a[2]) / span
    const at = (t: number) => (x: number, y: number, z: number): Point => [
      a[0] + dx * (span * t + x) - dz * z, a[1] + (b[1] - a[1]) * t + y,
      a[2] + dz * (span * t + x) + dx * z,
    ]
    for (const [t, w, h, paint] of [
      [0.16, 4.3, 3.6, 0xb97059], [0.47, 3.4, 5.2, 0x87969d], [0.71, 4.3, 3.3, 0xcd8064],
    ] as const) {
      const p = at(t)
      const l = p(-w, h, 2), r = p(w, h, 2), back = p(w, h, -3), far = p(-w, h, -3)
      const left = p(1.6 - w, h + 2, -0.5), right = p(w - 1.6, h + 2, -0.5)
      const wall = city.evening ? 0x9885a0 : 0xf1dfbe
      const roof = city.evening ? 0x634966 : paint
      face([p(-w, -4.5, 2), p(w, -4.5, 2), r, l], wall, 1, 0.63)
      face([p(-w, -4.5, -3), p(-w, -4.5, 2), l, far], wall, 0.84)
      face([p(w, -4.5, 2), p(w, -4.5, -3), back, r], wall, 0.64)
      face([l, r, right, left], roof)
      face([r, back, right], roof, 0.7)
      face([far, l, left], roof, 1.14)
      face([p(-2, h - 2.7, 2.7), p(0, h - 2.7, 2.7), p(0, h - 1, 2.7), p(-2, h - 1, 2.7)],
        city.evening ? 0xffcd7c : 0x647c85)
    }
    for (const [t, h, w] of [[0.03, 10, 2.2], [0.3, 15, 2.8], [0.38, 10, 2.2], [0.92, 12, 3]] as const) {
      const p = at(t)
      const leaf = city.evening ? 0x243454 : 0x376e59
      face([p(-0.6, -3, 0), p(0.6, -3, 0), p(0, h * 0.7, 0)], leaf)
      const crown = [
        p(-w, h * 0.68, 0), p(-0.7 * w, h * 0.86, w * 0.64), p(w * 0.62, h * 0.82, w * 0.86),
        p(w, h * 0.68, 0), p(w * 0.7, h * 0.55, -w * 0.72), p(-0.6 * w, h * 0.51, -w * 0.73),
      ]
      for (const [j, edge] of crown.entries()) {
        const next = crown[(j + 1) % crown.length]!
        face([edge, next, p(0.6, h, 0)], leaf, 1.52 - j * 0.16)
        face([edge, next, p(-0.4, h * 0.36, 0)], leaf, 0.84)
      }
    }
  }

  // Preserve the skyline buildings' seed after replacing the old three rings and five spikes per sector.
  for (let i = 0; i < 141 * (3 * 2 + 5); i++) city.random()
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
