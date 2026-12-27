import { heritage } from './city-layout'
import type { City, Point, Site } from './city-mesh'

const limestone = 0xffedc7, sandstone = 0xe3bd88, copper = 0x37897d, deepGreen = 0x195751
const gold = 0xffc451, dark = 0x303847, timber = 0x77452f

function drum(s: Site, sides: number, paint: number, ...profile: [height: number, radius: number][]) {
  const ring = (y: number, r: number) => Array.from({ length: sides }, (_, i): Point => {
    const a = Math.PI * (2 * i - 1) / sides
    return [r * Math.sin(a), y, r * Math.cos(a)]
  })
  let lower = ring(...profile[0]!)
  for (const [y, r] of profile.slice(1)) {
    const upper = ring(y, r)
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      s.face([lower[i]!, lower[j]!, upper[j]!, upper[i]!], paint, 'white', .82)
    }
    lower = upper
  }
  s.face(lower, paint)
}

function dome(s: Site, y: number, r: number, color: number, cross = true) {
  drum(s, 12, limestone, [y - r * .48, r * .8], [y, r * .8])
  drum(s, 12, color, [y, r], [y + r * .45, r * .94], [y + r * .78, r * .68], [y + r, r * .18])
  const h = y + r
  s.box(0, h, 0, .18, 1.6, .18, gold)
  if (cross) {
    s.box(0, h + .98, 0, 1.24, .17, .17, gold)
    s.box(0, h + .98, 0, .17, .17, 1.24, gold)
  } else {
    const rim = (a: number, r: number): Point => [r * Math.sin(a), h + 2.15 + r * Math.cos(a), 0]
    for (let i = 0; i < 8; i++) {
      const a = .68 + i * .62
      s.face([rim(a, .82), rim(a + .62, .82), rim(a + .62, .62), rim(a, .62)], gold)
    }
  }
}

export function trinity(s: Site) {
  const stone = 0xdfc594
  s.solid(0, 0, 11.5, 18, 9.8, stone)
  s.box(0, 9.65, 0, 12, .4, 18.5, limestone)
  s.box(0, 10, 0, 11.8, .36, 18.3, deepGreen)
  for (const dir of [-1, 1]) {
    const side = s.at(0, 0, dir)
    for (let bay = -2; bay <= 2; bay++) {
      side.front(3.2 * bay, 1.8, 5.78, 2.3, 6, limestone, 'arch')
      side.box(3.2 * bay + 1.6, 0, 5.83, .36, 9.65, .23, limestone)
      for (let pane = 0; pane < 3; pane++) {
        side.front(3.2 * bay + (pane - 1) * .48, 2.6, 5.81, .38, pane === 1 ? 3.9 : 3.3,
          [0xbd4e44, 0x36a3b5, 0x556ba7][pane]!, 'light')
      }
    }

    const tower = s.at(dir * 4.05, 7.18)
    tower.box(0, 8.9, 0, 3.3, 4.6, 3.6, stone)
    tower.front(0, 9.5, 1.86, 2.1, 3.4, limestone, 'arch')
    tower.box(0, 13.35, 0, 3.75, .36, 3.8, limestone)
    dome(tower, 14.55, 2.05, 0x56857a)

    const statue = s.at(dir * 4.52, 11.2)
    statue.solid(0, 0, 1.34, 1.34, 1.2, sandstone)
    drum(statue, 6, limestone, [1.2, .45], [2.45, .31], [2.76, .4], [3, .19], [3.49, .17])
  }
  for (let i = 0; i < 4; i++) s.box(0, 0, 10.88 - i * .5, 7.2, .14 * (i + 1), .53, 0xe5d8c2)
  for (const i of [-1, 0, 1]) s.front(2.15 * i, .56, 9.06, 1.98, 6.2, limestone, 'arch')
  s.face([[-3.6, 7, 9.12], [3.6, 7, 9.12], [0, 10, 9.12]], limestone)
  s.box(0, 6.82, 9.15, 7.3, .29, .48, limestone)

  const center = s.at(0, -2)
  drum(center, 16, stone, [10.2, 4.75], [14.6, 4.75], [14.8, 5])
  for (let i = 0; i < 16; i++) center.at(0, 0, i / 4).front(0, 10.85, 4.7, 1.2, 3.1, limestone, 'arch')
  dome(center, 16.5, 5.4, 0x3d887f)
}

function medhane(s: Site) {
  s.box(0, 0, 0, 15.6, 10.8, 15.6, 0xe7d9bc)
  s.box(0, 10.8, 0, 19.8, .85, 18.9, sandstone)
  s.box(0, 11.65, 0, 19.95, .45, 19, limestone)
  for (let i = 0; i < 4; i++) {
    const side = s.at(0, 0, i)
    for (let k = -3; k <= 3; k++) {
      const x = k * 2.52
      side.front(x, .44, 7.83, 2.13, 8.9, 0x9da9a4, 'arch')
      side.box(x, 0, 8.84, .51, 10.8, .51, limestone)
      for (const y of [.3, 9.95]) side.box(x, y, 8.84, .86, .58, .86, 0xddbf89)
    }
    side.face([[-6, 12.1, 9.5], [6, 12.1, 9.5], [0, 15.5, 9.5]], limestone)
    side.face([[-4.5, 12.49, 9.52], [4.5, 12.49, 9.52], [0, 14.9, 9.52]], 0xc9a76f)
    side.box(0, 12.56, 9.54, .2, 1.92, .12, limestone)
    side.box(0, 13.51, 9.54, 1.4, .2, .12, limestone)
    dome(side.at(6.38, 6.38), 13.4, 2.67, copper)
  }
  drum(s, 16, sandstone, [12, 5.4], [16.3, 5.4])
  for (let k = 0; k < 12; k++) s.at(0, 0, k / 3).front(0, 12.62, 5.41, 1.72, 3.19, 0xcbf7fd, 'arch')
  dome(s, 16.5, 6.28, copper)
  s.front(0, 9.25, 9.22, 7.15, 1.82, 0xffffff, 'medhane')
}

function mosque(s: Site) {
  s.box(0, 0, 0, 18, 9.6, 16.4, 0xf8f3dc)
  s.box(0, .4, 0, 18.22, 1.37, 16.62, 0x589976)
  s.box(0, 9.6, 0, 18.55, .64, 17, deepGreen)
  for (let k = 0; k < 4; k++) {
    const side = s.at(0, 0, k)
    const edge = k % 2 ? 9 : 8.2
    for (let i = -3; i <= 3; i++) {
      const x = i * 2.28
      side.front(x, 1.8, edge + .09, 1.88, 6.91, 0xc1edd0, 'arch')
      side.box(x, 10.24, edge - .16, 1.25, .7, .52, limestone)
      side.box(x, 10.94, edge - .16, .84, .34, .35, deepGreen)
    }
  }
  dome(s, 11.5, 4.94, 0x277b5c, false)
  const minaret = s.at(7.56, 7.45)
  drum(minaret, 8, limestone, [0, 1.68], [17.1, 1.4], [18, 2.14], [18.51, 2.14], [18.8, 1.09], [22.4, 1.09])
  for (const y of [14.9, 16.3]) drum(minaret, 8, deepGreen, [y, 1.48], [y + .4, 1.48])
  drum(minaret, 8, deepGreen, [18.31, 2.19], [18.85, 2.19])
  for (let i = 0; i < 8; i++) minaret.at(0, 0, i / 2).front(0, 19.14, 1.05, .55, 2.94, 0x3c7056, 'arch')
  dome(minaret, 22.45, 1.47, deepGreen, false)
  s.box(0, 0, 8.76, 5.21, 8.9, 1.33, 0x2e825f)
  s.front(0, 0, 9.45, 4.31, 7.91, 0xf8f6dc, 'arch')
  s.front(0, 8.1, 9.51, 6.24, 1.67, 0xffffff, 'anwar')
}

function stGeorge(s: Site) {
  drum(s, 8, 0xdfc2a3, [0, 9.72], [1.28, 9.72], [1.28, 8.69], [10.85, 8.69])
  for (let i = 0; i < 8; i++) {
    const side = s.at(0, 0, i / 2)
    for (const x of [-2.03, 0, 2.03]) side.front(x, 1.34, 8.05, 1.89, 7.4, limestone, 'arch')
    for (const x of [-3.19, 3.19]) side.box(x, 1.28, 8.53, .52, 9.65, .54, 0xf0d3a7)
    side.box(0, 9.6, 8.39, 6.74, .56, .29, 0xaa7345)
  }
  drum(s, 8, 0x496e6d, [10.48, 10.9], [10.85, 10.9], [15.14, 5.84])
  drum(s, 8, 0xf3dcb1, [15.1, 5.62], [17.63, 5.62])
  for (let i = 0; i < 8; i++) s.at(0, 0, i / 2).front(0, 15.28, 5.21, 2.4, 2.11, 0x6d736c, 'arch')
  dome(s, 17.71, 6.38, 0x798b85)
  s.front(0, 8.64, 8.62, 6, 1.58, 0xffffff, 'stGeorge')
}

function lion(s: Site, y: number, paint: number) {
  const mane = paint === gold ? 0xc4872c : 0x584831
  s.crown(.19, y + 1.2, 0, 1.4, .65, .49, paint, 9)
  s.crown(-.92, y + 1.64, 0, .61, .83, .54, mane, 9)
  s.crown(-1.3, y + 1.81, 0, .43, .44, .44, paint)
  s.box(-1.62, y + 1.56, 0, .41, .37, .5, paint)
  for (const x of [-.87, 1.06]) for (const z of [-.24, .24]) {
    const foot = x + .49 * z
    s.box(foot, y, z, .27, 1.25, .22, paint)
    s.box(foot - .08, y, z, .46, .22, .28, mane)
  }
  s.box(1.45, y + .54, 0, .14, .84, .13, paint)
  s.box(1.63, y + .54, 0, .47, .12, .13, paint)
  s.box(1.87, y + .52, 0, .16, .4, .18, mane)
  s.box(-.39, y + 1, .24, .08, 2.4, .08, paint)
  s.box(.17, y + 2.6, .24, 1.03, .71, .08, paint)
}

function monument(s: Site, kind: 'martyrs' | 'victory' | 'lion') {
  const stone = kind === 'lion' ? dark : 0xeee1ca
  for (let i = 0; i < 3; i++) s.box(0, i * .26, 0, 4.9 - .58 * i, .26, 4.9 - .58 * i, stone)
  if (kind === 'lion') {
    s.box(0, .78, 0, 2.7, 4.7, 2.48, 0x313745)
    for (let i = 0; i < 4; i++) s.at(0, 0, i).front(0, 2, 1.37, 1.14, 1.65, 0x967141)
    s.box(0, 5.45, 0, 3.81, .45, 2.91, dark)
    lion(s, 5.9, gold)
    return
  }
  const bronze = 0x956a46
  s.box(0, .78, 0, 3.36, 4.72, 3.36, stone)
  for (let i = 0; i < 4; i++) {
    const side = s.at(0, 0, i)
    side.front(0, 1.24, 1.69, 2.83, 3.65, bronze)
    for (let j = -2; j <= 2; j++) {
      const h = 1.5 + Math.cos(j * 4 + i) * .32
      side.box(j * .47, 1.8, 1.72, .28, h, .14, 0xc0956a)
      side.crown(j * .47, 2.02 + h, 1.72, .2, .25, .21, 0xc0956a)
    }
  }
  if (kind === 'martyrs') {
    drum(s, 4, 0xf1ede2, [5.47, 2.21], [16.9, 1.39], [17.27, 1.23], [19.95, 1], [20.94, .11])
  } else {
    drum(s, 8, 0xceb897, [5.46, 2.07], [6, 1.3], [15.82, 1.14], [16.36, 2.03])
    s.box(0, 16.34, 0, 2.72, 1.4, 2.72, sandstone)
    s.box(0, 17.74, 0, 3.61, .39, 3.61, stone)
    lion(s, 18.13, bronze)
  }
}

function taitu(s: Site) {
  s.box(0, 0, -1, 21, 7.8, 12.8, 0xf2cd98)
  for (const k of [-2, -1, 0, 1, 2]) {
    const x = k * 3.96
    s.front(x, 0, 5.42, 2.56, 2.95, 0xfde6be, 'doors')
    s.front(x, 4.07, 5.42, 2.55, 2.96, 0xf4d59e, 'windows')
    s.box(x, 0, 7.15, .31, 7.89, .32, timber)
    s.box(x, 6.7, 7.13, .64, .45, .68, timber)
  }
  for (let i = -20; i <= 20; i++) s.box(i * .46, 3.7, 7.14, .105, 1.05, .1, timber)
  for (const h of [.36, 3.55, 4.82, 7.22]) s.box(0, h, 7.14, 21.4, .22, .32, timber)
  s.box(0, 3.56, 6.35, 21.52, .22, 2.8, 0x995637)
  s.box(0, 7.8, 0, 22.7, .27, 16.32, timber)
  for (const side of [s, s.at(0, 0, 2)]) {
    side.face([[-11.3, 8.07, 8.15], [11.3, 8.07, 8.15], [6.42, 11.7, 0], [-6.42, 11.7, 0]], 0x618b83)
    side.face([[11.3, 8.07, 8.15], [11.3, 8.07, -8.15], [6.42, 11.7, 0]], 0x42706e)
  }
  s.front(0, 6.85, 8.37, 7.68, 1.98, 0xffffff, 'taitu')
}

function dembel(s: Site) {
  s.box(0, 0, 0, 17, 29, 17, 0xb27751)
  for (let k = 0; k < 4; k++) {
    const side = s.at(0, 0, k)
    for (let i = 0; i < 3; i++) side.front(0, .25 + i * 9.6, 8.52, 15.9, 9.08, 0x609fb0, 'glass')
    for (const x of [-7.52, -3.82, 3.82, 7.52]) side.box(x, 0, 8.67, .85, 30, .53, 0xd79c69)
    side.front(0, 24, 9, 8.98, 2.18, 0xffffff, 'dembel')
  }
}

export function buildHeritage(city: City) {
  for (const b of heritage) {
    const site = b.kind === 'medhane' ? city.facing({ ...b.axis, x: b.x, z: b.z }) : city.site(b.x, b.z)
    site.block(0, 0, b.w, b.d)
    site.shade(0, 0, b.w, b.d, b.kind === 'taitu' ? 7 : 12)
    switch (b.kind) {
      case 'medhane': medhane(site.at(0, 0, -1)); break
      case 'anwar': mosque(site.at(0, 0, 1)); break
      case 'stGeorge': stGeorge(site); break
      case 'taitu': taitu(site.at(0, 0, -1)); break
      case 'dembel': dembel(site); break
      case 'lion': monument(site.at(0, 0, 2), b.kind); break
      default: monument(site, b.kind)
    }
  }
}
