import { corners } from './city-plan'
import { awnings, ednaCafe, ednaMain, mall, market, marketPosts, nationalMuseum, stalls } from './city-layout'
import { canopy, coffeeCounter, coffeeSign, plaque, tower } from './city-buildings'
import { flowers, tree } from './city-gardens'
import type { City, Point, Site } from './city-mesh'

const ivory = 0xffebc2
const brick = 0xba5d43
const dark = 0x214255
const gold = 0xffb535
const jade = 0x14716a
const wood = 0x824325
const ink = 0x272239

function flag(s: Site, h = 9) {
  s.solid(0, 0, 0.17, 0.17, h, 0x607279)
  for (const [i, color] of [0xd83a32, 0xffd42c, 0x179460].entries()) {
    const y = h - 1.8 + i * 0.56
    s.face([[0, y, 0], [1.6, y + 0.21, -0.31], [1.6, y + 0.77, -0.31], [0, y + 0.56, 0]], color)
    s.face([[1.6, y + 0.21, -0.31], [3.26, y - 0.16, -0.48], [3.26, y + 0.4, -0.48], [1.6, y + 0.77, -0.31]], color)
  }
}

function arcade(s: Site, count: number, w: number, h: number, tint: number) {
  const span = w / count
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * span
    s.front(x, 0.21, 0.08, span - 0.37, h - 0.53, tint, 'arch')
    s.box(x - span / 2, 0, 0.11, 0.42, h, 0.56, ivory)
  }
  s.box(w / 2, 0, 0.11, 0.42, h, 0.56, ivory)
  s.box(0, h, 0, w + 1.35, 0.52, 1.1, ivory)
}

function portico(s: Site, count: number, w: number, h: number) {
  for (let i = 0; i < count; i++) {
    const x = w * (i / (count - 1) - 0.5)
    s.solid(x, 0, 0.68, 0.68, h, ivory)
    s.box(x, 0, 0, 0.99, 0.65, 0.99, 0xcbb490)
  }
  s.box(0, h, -1.5, w + 2, 0.57, 4.82, ivory)
}

function terrace(s: Site, fabric: number) {
  const edge = (i: number, y: number): Point => [2.54 * Math.sin(i * Math.PI / 5), y, 2.54 * Math.cos(i * Math.PI / 5)]
  s.block(0, 0, 1.76, 2.26)
  s.box(0, 0, -.42, .1, 3.62, .1, dark)
  for (let i = 0; i < 10; i++) {
    const color = i % 2 ? ivory : fabric
    s.face([edge(i, 2.73), edge(i + 1, 2.73), [0, 3.62, -.42]], color)
    s.face([edge(i, 2.53), edge(i + 1, 2.53), edge(i + 1, 2.73), edge(i, 2.73)], color)
  }
  s.pool(0, 0, 3.1, 3.1, .35, 2)
  s.box(0, 0, 0, .49, .75, .32, dark)
  s.box(0, .75, 0, 1.62, .08, 1.05, 0xe1a85e)
  s.box(0, .83, 0, .95, .054, .39, wood)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) s.floor((i - 2.5) * .15, side * .09, .11, .12, .887, ink)
    s.box(side * .61, .83, side * .18, .14, .14, .14, ivory)
    s.floor(side * .61, side * .18, .11, .11, .972, ink)
    s.box(0, 0, side * .9, .34, .43, .34, wood)
    s.box(0, .43, side * .9, .51, .09, .48, fabric)
  }
}

function ednaMall(city: City) {
  const s = city.facing(mall)
  s.solid(0, 0, ednaMain.w, ednaMain.d, 17.4, 0xf8d9ad)
  for (const [face, width] of [[s.at(0, 11), 27], [s.at(14, 0, 1), 21]] as const) {
    face.front(0, 0.18, 0.08, width, 16.9, 0xf3feff, 'glass')
    for (const x of [-9.8, -6.7, 6.7, 9.8]) face.box(x, 0, 0.41, 1.16, 18.47, 1.02, brick)
    for (let i = 1; i <= 4; i++) face.box(0, 4.2 * i, 0.41, width + 0.8, 0.48, 1.29, ivory)
    face.box(0, 4.36, 1.48, 13.8, 0.64, 3.39, 0xe69b48)
    face.front(0, 0.19, 0.17, 9.94, 3.92, 0xffffff, 'store')
    plaque(face.at(0, 1.1), 'edna', 11.8, 5.18, 2.86)
    for (const x of [-5.4, 5.4]) face.solid(x, 2.48, 0.46, 0.46, 4.37, 0x2b4955)
  }
  s.box(0, 17.4, 0, 29.5, 0.8, 23, ivory)
  s.box(0, 18.2, 0, 19.3, 1.7, 16.9, 0x407e95)
  s.box(0, 19.9, 0, 20.6, 0.52, 17.53, 0xfee6b9)
  for (const x of [-7, 7]) s.box(x, 18, 11, 0.39, 4.62, 0.36, dark)
  plaque(s.at(0, 11), 'edna', 14.5, 20.15, 3.25)
  s.box(17.55, 6.52, 9.18, 7.36, 0.18, 0.22, dark)
  plaque(s.at(18.7, 9.18), 'edna', 4.96, 5.08, 1.43)
  s.at(18.7, 9.18, 2).front(0, 5.08, .06, 4.96, 1.43, 0xffffff, 'edna')
  tree(s.at(18.66, 23.71), 'jacaranda', 2.58)
  tree(s.at(16.75, 37.6), 'palm')
  tree(s.at(18.42, -6.5), 'jacaranda', 1.25)
  flowers(s.at(18.3, 13.54, 1), 4.1, true)
  flowers(s.at(18.27, -4.36, 1), 3.1)
  tree(s.at(41.55, 12.5), 'palm')
  tree(s.at(41.52, -2.62), 'jacaranda')
  flowers(s.at(10, 24.72), 4.2)
  const cafe = s.at(ednaCafe.x, ednaCafe.z)
  cafe.solid(0, 0, ednaCafe.w, ednaCafe.d, 5.5, 0xefa258)
  cafe.front(0, 0.15, 3.77, 3.32, 3.33, 0xffffff, 'doors')
  for (const side of [-1, 1]) {
    cafe.front(side * 5.21, 0.15, 3.77, 6.54, 3.33, 0xffffff, side === 1 ? 'teaWindow' : 'coffeeWindow')
    for (const x of [1.79, 8.67, 11.84]) cafe.box(side * x, 0, 3.77, 0.29, 3.5, 0.32, 0x613827)
    cafe.front(side * 10.26, 0.15, 3.77, 2.92, 3.33, 0x965439)
    for (let i = 0; i < 6; i++) cafe.box(side * (9 + i * 0.5), 0.15, 3.82, 0.21, 3.31, 0.24, 0xd28a49)
    cafe.front(side * 10.26, 1.13, 3.96, 2.7, 1.43, 0xffffff, 'jebena')
  }
  canopy(cafe.at(0, 3.76), 23.9, 2.8, 0xc95b3e)
  plaque(cafe.at(0, 3.8), 'coffee', 7.96, 3.55, 1.62)
  const sidewalk = cafe.at(12.15, 0, 1)
  sidewalk.front(0, 0.21, 0.051, 7.04, 3.37, 0xffffff, 'coffeeWindow')
  coffeeSign(sidewalk.at(-2.94, 0))
  coffeeCounter(sidewalk.at(-0.57, 0))
  canopy(sidewalk, 7.32, 2.7, 0xc95b3e)
  plaque(sidewalk, 'coffee', 6.8, 3.49, 1.69)
  tree(s.at(-15.7, 13), 'palm')
  for (let i = 0; i < 4; i++) s.floor(-3 + 6 * i, 28.7, 6, 12, -.018, 0xffe0ab, 'pavers')
  terrace(s.at(11.3, 29.6, .86), 0xc83f25)
  terrace(s.at(4.9, 29.6, .15), jade)
  terrace(s.at(-2.1, 29.6, -.16), 0xd88021)
  flowers(s.at(9.4, 34.9, 2), 5.1, true)
  flowers(s.at(-.5, 34.9, 2), 4, true)
}

function africaHall(city: City) {
  const s = city.facing(corners.hall).at(30, -7)
  s.solid(0, 0, 31, 18, 12.95, 0xe8ca96)
  s.box(0, 12.94, 0, 32.9, 1.1, 19.5, ivory)
  const west = s.at(-15.5, 0, -1)
  west.front(0, 0.49, 0.03, 17.11, 11.78, 0xeef2ff, 'glass')
  for (let i = -3; i <= 3; i++) west.box(i * 2.43, 0, 0.06, 0.38, 12.92, 0.65, ivory)
  plaque(west.at(0, 0.48), 'hall', 9.75, 7.91)
  s.front(0, 0.2, 9.06, 29.8, 12.4, 0xfbf8ff, 'glass')
  const mural = [0x1f8a9e, 0xf7ab43, 0xb6412d, 0x4878a9, 0x548f68, 0xf3ca57]
  for (let i = 0; i < 18; i++) {
    const x = i - 9
    for (let j = 0; j < 5; j++) {
      const y = 3.35 + j * 1.85
      s.face([[x, y, 9.15], [x + 1, y, 9.15], [x + 1, y + 1.83, 9.15]], mural[(i + j * 2) % mural.length]!)
      s.face([[x, y, 9.15], [x + 1, y + 1.83, 9.15], [x, y + 1.83, 9.15]], mural[(i + j + 1) % mural.length]!)
    }
  }
  portico(s.at(0, 12), 10, 29, 12.73)
  plaque(s.at(0, 12.96), 'hall', 10.88, 10.43, 2.62)
  for (const x of [-14, -10, 10, 14]) flag(s.at(x, 18))
  s.floor(0, 18.7, 30, 8.5, 0.022, 0xe3c998)
}

function museum(city: City) {
  const s = city.facing(nationalMuseum)
  s.solid(0, 0, 30.3, 19.8, 9.5, 0xd1a873)
  const east = s.at(-15.15, 0, -1)
  east.front(0, 0.24, 0.05, 18.5, 8.68, 0xfff2d0, 'windows')
  plaque(east.at(0, 0.06), 'museum', 9.62, 6.21)
  s.front(0, 0.19, 10, 29, 8.52, 0xfff2d0, 'windows')
  portico(s.at(0, 13.1), 6, 17, 7.82)
  s.box(0, 9.46, 0, 31.41, 0.73, 20.7, ivory)
  s.box(0, 10.13, 0, 15.22, 2.22, 13, 0xc7814d)
  plaque(s.at(0, 14.06), 'museum', 12.04, 7.87, 2.68)
  for (const side of [-1, 1]) {
    const stela = s.at(side * 12.87, 16)
    stela.solid(0, 0, 2.18, 2.18, 0.72, 0x857264)
    stela.box(0, 0.72, 0, 1.37, 6.24, 1.21, 0xb19f80)
    for (let i = 0; i < 5; i++) stela.front(0, i + 1.42, 0.62, 0.69, 0.65, 0x685749)
    stela.crown(0, 6.91, 0, 0.93, 0.71, 0.88, 0xbca280, 4)
  }
}

function legehar(city: City) {
  const s = city.facing(corners.station).at(-7, 29, 2)
  s.solid(0, 0, 31.8, 16.4, 7.6, 0xe3ac65)
  for (const dir of [-1, 1]) {
    const side = s.at(dir * 15.9, 0, dir)
    arcade(side, 4, 15.6, 5.74, 0xfff8da)
    side.front(0, 8.53, 0.03, 14.92, 3.38, 0xfff8da, 'windows')
  }
  arcade(s.at(0, 8.2), 9, 30.6, 5.74, 0xfff8da)
  s.box(0, 7.56, 0, 33.7, 0.74, 17.9, brick)
  for (const x of [-12.68, 12.68]) {
    s.box(x, 8.3, 0, 6.28, 4.02, 16.3, 0xe7b572)
    s.front(x, 8.66, 8.21, 4.36, 3.27, 0xfbf1cf, 'arch')
    s.box(x, 12.32, 0, 6.8, 0.53, 17.3, brick)
  }
  s.box(0, 8.3, 3.6, 7.65, 5.76, 9.3, ivory)
  s.face([[-4.37, 14, 8.29], [4.37, 14, 8.29], [0, 17.33, 8.29]], brick)
  s.front(0, 9.55, 8.28, 4.2, 4.2, 0xffffff, 'clock')
  plaque(s.at(0, 8.72), 'station', 10.81, 6.26, 2.52)
  flag(s.at(-12.7, 12.54))
}

function piazza(city: City) {
  const s = city.facing(corners.piazza).at(31, 34, 2)
  for (const wing of [s.at(-2.37, 6.41), s.at(7.14, -1, 1)]) {
    wing.solid(0, 0, 26.71, 11.96, 11.13, 0xffc17c)
    arcade(wing.at(0, 5.98), 6, 26, 4.46, 0xfffaeb)
    wing.front(0, 5.35, 6.01, 26.31, 5.5, 0xf8e4c7, 'windows')
    wing.box(0, 11.04, 0, 27.3, 0.49, 13, ivory)
    wing.at(-13.36, 0, -1).front(0, 1.31, 0.08, 10.82, 9.2, 0xffe7c1, 'windows')
    for (let i = -2; i <= 2; i++) canopy(wing.at(i * 4.3, 6.09), 3.94, 3.49, 0x8f322e)
  }
  const clock = s.at(10, 12)
  clock.solid(0, 0, 8.48, 8.48, 15.4, 0xe99057)
  for (const side of [clock.at(0, 4.24), clock.at(4.24, 0, 1)]) {
    side.front(0, 0.23, 0.04, 5.72, 5.61, 0xffffff, 'arch')
    side.front(0, 9.86, 0.04, 5, 5, 0xffffff, 'clock')
    for (const x of [-3.66, 3.66]) side.box(x, 0, 0, 0.37, 15.4, 0.53, ivory)
    plaque(side, 'piazza', 7.34, 6.55)
  }
  clock.box(0, 15.39, 0, 8.93, 0.67, 8.93, ivory)
  clock.crown(0, 16.05, 0, 5.75, 4.17, 5.75, 0x467f7a, 8)
  tree(s.at(-9, 14.84), 'jacaranda')
  flowers(s.at(-0.5, 14.01), 4.92)
}

function skylight(city: City) {
  const s = city.facing(corners.skylight).at(30, 31, 2)
  tower(s, 31, 22, 33.22)
  for (const x of [-10, 10]) tower(s.at(x, 2), 8, 23, 40.3)
  s.box(0, 4.8, 13, 21.45, 0.7, 7, 0xdea65b)
  for (const x of [-8.52, 8.52]) s.solid(x, 15.61, 0.68, 0.68, 4.8, ivory)
  plaque(s.at(0, 16.54), 'hotel', 12.7, 4.81, 2.8)
  plaque(s.at(0, 11.5), 'hotel', 12.7, 30.47, 2.8)
}
function merkato(city: City) {
  const s = city.facing(market)
  const produce = [0xffb522, 0xe04823, 0xa5b838, 0x6f9b29, 0xea7324, 0x9f3973]
  for (const { col, row, x, z, w, d, color, sign } of stalls) {
    const stall = s.at(x, z, sign === 1 ? 0 : 2)
    stall.solid(0, 0, w, d, .89, 0x965631)
    for (const x of [-2.31, 2.31]) stall.box(x, 0.85, -1.32, 0.15, 2.24, 0.16, dark)
    canopy(stall.at(0, -1.42), 5.81, 2.57, color, 2.93)
    for (let bin = 0; bin < 3; bin++) {
      const cx = (bin - 1) * 1.67
      const color = produce[(col + row * 4 + bin) % produce.length]!
      stall.box(cx, 0.88, .16, 1.56, 0.24, 1.65, 0xd29b57)
      for (let k = 0; k < 9; k++) {
        stall.crown(cx + (k % 3 - 1) * 0.47, k === 4 ? 1.26 : 1.15, (Math.floor(k / 3) - 1) * .52 + .16, 0.30, 0.23, 0.30, color, 5)
      }
    }
  }
  for (const post of marketPosts) s.solid(post.x, post.z, post.w, post.d, post.height, dark)
  for (const z of [-8.75, 8.75]) {
    const tie = (x: number): Point => [x, 3.8 + 1.17 * (x / 17) ** 2, z]
    for (let i = -17; i < 17; i++) {
      const a = tie(i), b = tie(i + 1)
      s.face([a, b, [i + 1, b[1] + 0.052, z], [i, a[1] + 0.052, z]], dark)
      s.face([a, [i + 0.47, a[1] - 0.77, z], b], awnings[(i + 20) % awnings.length]!)
    }
  }
  plaque(s.at(0, 16.64), 'market', 12.8, 4.32, 2.74)
}

function meskelSquare(city: City) {
  const s = city.site(-26, 51, 0, .395)
  s.floor(-38, 38, 73, 73, 0.02, 0xe6c396)
  for (let i = 0; i < 14; i++) {
    s.floor(-4 - i * 5.25, 38, 0.065, 73, 0.023, 0xad856c)
    s.floor(-38, 4 + i * 5.25, 73, 0.065, 0.023, 0xad856c)
  }
  const arc = (i: number, r: number, y: number): Point => {
    const angle = 0.091 + i * (Math.PI / 2 - 0.182) / 32
    return [-r * Math.cos(angle), y, r * Math.sin(angle)]
  }
  for (let i = 0; i < 32; i++) {
    for (const r of [19, 21, 44, 47]) {
      s.face([arc(i, r, 0.027), arc(i + 1, r, 0.027), arc(i + 1, r + 0.69, 0.027), arc(i, r + 0.69, 0.027)], 0xa4583c)
    }
    for (let step = 0; step < 13; step++) {
      const r = 51 + step * 1.51, h = step * 0.42
      s.face([arc(i, r, h), arc(i + 1, r, h), arc(i + 1, r, h + 0.42), arc(i, r, h + 0.42)], step % 4 ? 0xbc7455 : 0x845844)
      s.face([arc(i, r, h + 0.42), arc(i + 1, r, h + 0.42), arc(i + 1, r + 1.51, h + 0.42), arc(i, r + 1.51, h + 0.42)], i % 8 === 0 ? ivory : 0xe7b87b)
      if (i === 0 || i === 31) {
        const edge = i === 0 ? i : i + 1
        s.face([arc(edge, r, 0), arc(edge, r + 1.51, 0), arc(edge, r + 1.51, h + 0.42), arc(edge, r, h + 0.42)], 0xa36145)
      }
    }
    s.face([arc(i, 70.63, 0), arc(i + 1, 70.63, 0), arc(i + 1, 70.63, 5.46), arc(i, 70.63, 5.46)], 0x915941)
    for (let j = 0; j < 5; j++) {
      const [x, , z] = arc(i + 0.5, 53 + j * 3.93, 0)
      s.block(x, z, 4.04, 4.04)
    }
  }
  for (const x of [-57, -66, -74]) tree(s.at(x, 61), 'green')
  for (const x of [-56, -59, -62]) flag(s.at(x, 72), 15)
  for (const x of [-10, 10]) s.solid(x - 32, 15, 0.56, 0.56, 3.4, dark)
  plaque(s.at(-32, 15, 2), 'meskel', 21, 3.13, 3.71)
  s.front(-32, 3.13, 15.03, 21, 3.71, 0xffffff, 'meskel')
}

function circle(s: Site, x: number, y: number, z: number, radius: number, color: number, hole = 0, depth = 0) {
  const rim = (i: number, r: number): Point =>
    [x + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10), z]
  const back = ([u, v]: Point): Point => [u, v, z - depth]
  if (!hole) {
    s.face(Array.from({ length: 20 }, (_, i) => rim(i, radius)), color)
    return
  }
  for (let i = 0; i < 20; i++) {
    const a = rim(i, radius), b = rim(i + 1, radius), c = rim(i + 1, hole), d = rim(i, hole)
    s.face([a, b, c, d], color)
    if (!depth) continue
    s.face([back(d), back(c), back(b), back(a)], color)
    s.face([back(a), back(b), b, a], color)
    s.face([back(c), back(d), d, c], color)
  }
}

function pottery(s: Site, color: number, ...profile: [height: number, radius: number, offset?: number][]) {
  let lower: Point[] = []
  for (const [y, r, x = 0] of profile) {
    const rim = Array.from({ length: 12 }, (_, i): Point =>
      [x + r * Math.sin(i * Math.PI / 6), y, r * Math.cos(i * Math.PI / 6)])
    for (const [i, a] of lower.entries()) {
      const j = (i + 1) % rim.length
      s.face([a, lower[j]!, rim[j]!, rim[i]!], color)
    }
    lower = rim
  }
  s.face(lower, color)
}

function jebena(s: Site) {
  const clay = 0x482531
  pottery(s, gold, [.82, .16], [.88, .13])
  pottery(s, clay, [.88, .13], [.96, .2], [1.07, .225], [1.18, .19], [1.28, .073], [1.54, .05])
  pottery(s, 0xd26432, [1.07, .227], [1.105, .216])
  pottery(s, clay, [1.13, .07, .13], [1.37, .036, .33], [1.44, .04, .36])
  circle(s, -.17, 1.29, .022, .14, clay, .098, .044)
  pottery(s, gold, [1.54, .05], [1.58, .084])
  pottery(s, clay, [1.58, .081], [1.63, .03])
}

function coffeeStand(s: Site) {
  s.block(0, 0, 1.06, 1.18)
  s.pool(0, 0, 1.12, 1, .52)
  for (const side of [-1, 1]) {
    s.box(0, 0, side * .46, .84, .71, .11, wood)
    s.front(0, .4, side * .52, .84, .21, 0xffffff, 'woven')
    s.box(-.47, 0, side * .53, .082, 2.87, .082, wood)
  }
  for (const stool of [s.at(-.21, 1.53), s.at(.21, -1.08)]) {
    stool.block(0, 0, .5, .5)
    stool.pool(0, 0, .52, .52, .57)
    pottery(stool, wood, [.02, .22], [.12, .16], [.29, .091], [.41, .23])
    pottery(stool, gold, [.41, .24], [.45, .255])
    pottery(stool, jade, [.45, .255], [.49, .224])
  }
  s.box(0, .7, 0, 1.06, .06, 1.18, 0xd99245)
  s.box(0, .76, 0, .94, .06, 1.06, jade)
  jebena(s.at(.18, -.13))
  for (const x of [-.07, .265]) {
    const cup = s.at(x, .28)
    pottery(cup, ivory, [.82, .113], [.845, .145], [.85, .064], [.94, .094], [.99, .11])
    pottery(cup, 0xd94328, [.965, .104], [.987, .112])
    pottery(cup, 0x4a241e, [.992, .085])
  }
  s.box(-.47, 2.8, 0, .085, .08, 1.72, wood)
  for (let i = 0; i < 7; i++) {
    const z = i * .25 - .875
    const cloth = i % 2 ? ivory : 0xc44329
    s.face([[-.74, 2.95, z], [.58, 2.62, z], [.58, 2.62, z + .25], [-.74, 2.95, z + .25]], cloth)
    s.at(.58, z + .125, 1).front(0, 2.44, 0, .25, .18, cloth)
  }
  s.box(.12, 2.55, .875, .92, .28, .078, jade)
  s.front(.12, 2.58, .92, .86, .22, 0xffffff, 'coffee')
}

function stroke(s: Site, z: number, color: number, width: number, ...points: [x: number, y: number][]) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1]!, [u, v] = points[i]!
    const r = width / (2 * Math.hypot(u - x, v - y))
    const dx = (y - v) * r, dy = (u - x) * r
    const edge = (side: number, depth: number): Point[] =>
      [[x + dx * side, y + dy * side, depth], [u + dx * side, v + dy * side, depth]]
    s.face([...edge(-1, z), ...edge(1, z).reverse()], color)
    s.face([...edge(1, z - width), ...edge(-1, z - width).reverse()], color)
    for (const side of [-1, 1]) s.face([...edge(side, z), ...edge(side, z - width).reverse()], color)
  }
}

function recordSleeve(s: Site) {
  circle(s, .31, 1.32, 0, .326, ink)
  for (const r of [.22, .26, .3]) circle(s, .31, 1.32, .004, r, 0x63557c, r - .01)
  circle(s, .31, 1.32, .006, .117, gold)
  s.box(0, .96, 0, .72, .72, .03, ivory)
  s.front(0, .994, .02, .655, .655, 0xe64e30)
  circle(s, .09, 1.42, .026, .175, gold)
  s.face([[-.328, 1.25, .03], [.1, 1.25, .03], [.1, 1.31, .03], [-.12, 1.48, .03], [-.328, 1.37, .03]], jade)
  s.face([[.1, 1.25, .03], [.328, 1.25, .03], [.328, 1.44, .03], [.1, 1.31, .03]], jade)
  for (let i = 0; i < 3; i++) s.front(0, 1.01 + i * .046, .035, .656, .032, ink)
  s.front(0, 1.14, .04, .656, .13, gold)
  for (const x of [-.16, .14]) {
    for (const side of [-1, 1]) circle(s, x + side * .076, 1.217, .05, .067, ink, .047)
    stroke(s, .054, ink, .021, [x - .076, 1.22], [x, 1.29], [x + .076, 1.22])
    stroke(s, .058, x < 0 ? ivory : 0xff7544, .049, [x - .03, 1.27], [x, 1.36], [x + .07, 1.31])
    circle(s, x + .02, 1.415, .06, .044, ink)
  }
}

function cycleRack(s: Site) {
  s.block(-.84, -.15, .99, .32)
  s.pool(-.84, -.15, .8, .44, .5)
  for (const x of [-1.2, -.45]) {
    s.box(x, 0, -.18, .085, .92, .085, jade)
    s.box(x, .02, -.18, .21, .09, .21, ink)
    s.box(x, .68, -.18, .09, .115, .09, gold)
  }
  s.box(-.825, .91, -.18, .84, .08, .32, jade)
  recordSleeve(s.at(-.92, -.08))
  parkedBike(s.at(.58, .18))
}

function parkedBike(s: Site) {
  s.block(0, 0, 1.84, .6)
  s.pool(0, 0, 1.45, .46, .5)
  for (const x of [-.57, .57]) {
    circle(s, x, .37, .025, .35, ink, .307, .05)
    circle(s, x, .37, 0, .307, ivory, .291)
    for (let i = 0; i < 6; i++) {
      const dx = Math.sin(i * Math.PI / 6) * .298, dy = Math.cos(i * Math.PI / 6) * .298
      stroke(s, .002, 0x758895, .008, [x - dx, .37 - dy], [x + dx, .37 + dy])
    }
    circle(s, x, .37, .014, .05, ink)
    circle(s, x, .37, .022, .023, gold)
  }
  stroke(s, .012, 0xa43625, .041, [-.57, .37], [-.16, .8], [.44, .85], [.57, .37])
  stroke(s, .018, 0xe85026, .056, [-.57, .37], [0, .32], [.465, .74])
  stroke(s, .022, 0xe85026, .048, [0, .32], [-.21, .94])
  stroke(s, .024, ink, .036, [.44, .85], [.39, 1.03], [.5, 1.11])
  stroke(s, 0, ink, .025, [0, .32], [-.16, .02])
  circle(s, 0, .32, .03, .1, ink, .062)
  stroke(s, .033, ink, .027, [0, .32], [.09, .2])
  s.box(.09, .18, .1, .09, .034, .15, ink)
  s.box(-.21, .93, 0, .26, .064, .17, wood)
  s.box(.5, 1.09, 0, .038, .038, .59, 0x525f6d)
  for (const side of [-1, 1]) s.box(.45, 1.08, side * .27, .16, .056, .063, ink)
}

export function landmarks(city: City) {
  ednaMall(city)
  africaHall(city)
  museum(city)
  legehar(city)
  piazza(city)
  skylight(city)
  merkato(city)
  meskelSquare(city)
  coffeeStand(city.facing(corners.skylight).at(32.68, -10.6, -1))
  cycleRack(city.facing(corners.meskel).at(-11.72, 39.8, 2))
}
