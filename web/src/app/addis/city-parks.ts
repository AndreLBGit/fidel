import { ShapeUtils, Vector2 } from 'three'
import { groves, lake, palace, parks, pitch } from './city-layout'
import type { City, Site } from './city-mesh'

const jade = 0x73aca1
const limestone = 0xedd6aa
const white = 0xfff6df

function campus(s: Site) {
  // Guenete Leul at Sidist Kilo. Stone wings, green cornices and a recessed
  // balcony above the portico distinguish it from the museum on King George VI.
  s.block(0, 0, palace.w, palace.d)
  s.box(0, 0, -2, palace.w, 7.4, 9, 0x928475)
  s.box(0, 7.3, -2, 22.5, .34, 9.4, jade)
  s.box(0, 7.64, -2, 21.83, .37, 9.12, white)
  s.box(0, 0, 2.42, 10.4, 8.4, 3.2, limestone)
  for (const side of [-1, 1]) {
    for (const x of [8.91, 9.45, 9.99]) {
      s.front(side * x, .84, 2.55, .5, 6, jade)
      s.front(side * x, 1, 2.58, .34, 5.65, 0xb9e1e8, 'glass')
    }
    for (const y of [1, 4.76]) {
      s.front(side * 6.68, y, 2.56, 1.78, 1.92, white)
      s.front(side * 6.68, y + .1, 2.6, 1.52, 1.72, 0xbaccdf, 'glass')
      s.front(side * 3.65, y, 4.05, 1.66, 2.13, jade)
      s.front(side * 3.65, y + .1, 4.08, 1.52, 1.94, 0xa4c9c4, 'glass')
    }
    s.box(side * 1.93, .67, 4.65, .4, 3.54, .46, 0x775b4a)
    s.box(side * 1.94, .65, 4.65, .7, .74, .7, limestone)
  }
  s.front(0, .72, 4.05, 3.68, 3.23, 0x674531, 'arch')
  s.box(0, 4.02, 4.5, 4.75, .38, 1.33, jade)
  s.front(0, 4.4, 4.07, 4.24, 2.91, 0x3e3541)
  for (let i = -3; i <= 3; i++) s.box(i * .65, 4.41, 4.85, .1, .7, .12, 0x866448)
  s.box(0, 5.07, 4.87, 4.15, .1, .16, limestone)
  for (const h of [3.86, 7.84, 8.27]) s.box(0, h, 3.99, 10.81, .21, .46, jade)
  for (let i = 0; i < 5; i++) s.box(0, 0, 6.25 - .31 * i, 10 - .41 * i, .15 * (i + 1), .36, 0xd4b48a)
  s.shade(0, -1, 22, 10, 8)
}

function friendship(s: Site) {
  s.solid(0, 0, lake.w, lake.d, .38, 0xffe9ba)
  s.floor(0, 0, 17.4, 11.4, .4, 0x3c91a6)
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.78, z = Math.cos(i * .92) * 1.4
    const h = 3.42 - Math.abs(i) * .53
    s.crown(x, .44, z, .89, .11, .56, 0x9eecea, 5)
    s.crown(x, .75, z, .14, h, .14, 0xadf0fa, 4)
    if (s.city.evening) s.halo(x, 1.29, z)
  }
  for (const side of [-1, 1]) {
    s.floor(0, side * 7.48, 23, 2.54, -.016, 0xf6deaf, 'pavers')
    for (const x of [-6, 0, 6]) {
      s.floor(x, side * 9.56, 5, 1.54, -.018, 0x356d40)
      for (let i = -2; i <= 2; i++) s.crown(x + i, .28, side * 9.55, .58, .32, .56, i % 2 ? 0xffcc48 : 0xe95e72, 4)
    }
    s.floor(side * 10.5, 0, 2, 12.5, -.016, 0xf5e1bf, 'pavers')
  }
}

function football(s: Site) {
  s.floor(0, 0, pitch.w, pitch.d, -.032, 0x609658)
  for (let x = -13; x < 15; x += 6) s.floor(x, 0, 3, 17.8, -.026, 0x70a25c)
  s.floor(0, 0, .13, 16, -.022, white)
  for (const side of [-1, 1]) {
    s.floor(0, side * 8, 28, .14, -.022, white)
    s.floor(side * 14, 0, .14, 16, -.022, white)
    s.floor(side * 10, 0, .12, 8, -.022, white)
    for (const z of [-4, 4]) s.floor(side * 12, z, 4, .12, -.022, white)
    const goal = s.at(side * 14, 0, -side)
    for (const x of [-3.72, 3.72]) {
      goal.solid(x, 0, .12, .12, 2.44, white)
      goal.box(x, .02, -.56, .095, .09, 1.12, white)
      goal.box(x, .05, -1.12, .08, 1.98, .08, white)
      goal.face([[x - .04, 2, -1.12], [x + .04, 2, -1.12], [x + .04, 2.48, 0], [x - .04, 2.48, 0]], white)
    }
    goal.box(0, 2.44, 0, 7.56, .12, .12, white)
    goal.block(0, -1.12, 7.5, .08)
    for (let x = -3.72; x < 3.8; x += .465) {
      goal.front(x, 0, -1.12, .022, 2, white)
      goal.face([[x - .011, 2, -1.12], [x + .011, 2, -1.12], [x + .011, 2.48, 0], [x - .011, 2.48, 0]], white)
    }
    for (let y = 0; y < 2.1; y += .4) goal.front(0, y, -1.11, 7.44, .022, white)
    s.floor(side * 3, 0, .24, .24, -.022, white)
  }
  for (let i = 0; i < 16; i++) s.at(0, 0, i / 4).floor(0, 2.57, 1.06, .13, -.022, white)
}

export function parkland(city: City) {
  for (const { kind, points, x, z } of parks) {
    const s = city.site(x, z)
    const shape = points.map(p => new Vector2(p.x - x, p.z - z))
    const color = kind === 'grove' ? 0x739755 : kind === 'field' ? 0xa5ba62 : 0x96b75f
    for (const face of ShapeUtils.triangulateShape(shape, [])) {
      s.face(face.reverse().map(i => [shape[i]!.x, -.041, shape[i]!.y]), color)
    }
  }
  const leaves = [0x517d51, 0x639558, 0x4d9067, 0x7f9f4a]
  for (const { x, z, h, size, hue } of groves) {
    const s = city.site(x, z)
    s.block(0, 0, .62, .62)
    for (const turn of [0, 1]) {
      s.at(0, 0, turn).face([[-.29, 0, 0], [.29, 0, 0], [.14, h, 0], [-.16, h, 0]], 0xa48c69)
    }
    s.crown(0, h, 0, size, h * .4, size, leaves[hue]!, 5)
    s.crown(.67 * size, h * .86, size * .31, size * .8, h * .21, size * .72, leaves[(hue + 1) % 4]!, 4)
    s.shade(0, 0, size, size * 1.65, h, .22)
  }
  campus(city.site(palace.x, palace.z))
  friendship(city.site(lake.x, lake.z))
  football(city.facing(pitch))
}
