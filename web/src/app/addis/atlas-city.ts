import { cream, type Frame, ink, person, shade, tree, yellow } from './atlas-art'
import { buildings, ednaCafe, ednaMain, groves, heritage, home, lake, landmarkBlocks, landmarks, marketPosts, palace, parks, pitch, stalls, towers, trees, waterways, type Lot } from './city-layout'
import { bikeLane, cityLimit, cycleRadius, islandRadius, junctions, offset, rivers, roads, roundabouts, streetEdges, tracks, type Span } from './city-plan'
import { carriage, onPlatform, platformBays, trains, services, type TrainPosition } from './railway'
import type { Block, Spot } from './navigation'
import { makeSidewalks } from './sidewalks'
import type { ClubFrame } from './open-streets'
import { signals, lightColors, signalAt } from './signals'
import { makeFleet } from './traffic-engine'

const red = '#c65236'
const blue = '#196cae'
const mint = '#c6f3ce'

function bicycle(a: Frame) {
  for (const z of [-0.67, 0.67]) a.ring(mint, 0, z, 0.36, 0.1)
  a.line(mint, 0.09, 0, -0.67, -0.43, -0.26, -0.43, 0.45, 0, 0.67, 0, 0, -0.43, -0.26)
  a.line(mint, 0.12, -0.63, -0.51, -0.43, -0.26)
  a.line(mint, 0.15, -0.42, -1.37, 0, -1.92, 0.42, -1.37)
}

function onLine(a: Frame, line: Span, draw: (length: number) => void) {
  const mid = offset(line, 0, line.length / 2)
  if (a.visible(mid.x, mid.z, line.length / 2 + 14)) {
    a.local(line.x, line.z, -Math.atan2(line.sin, line.cos), () => draw(line.length))
  }
}

function avenues(a: Frame) {
  for (const road of roads) onLine(a, road, d => a.rect('#f4d9ad', -12.25, -1, 24.5, d + 2))
  for (const j of junctions) if (a.visible(j.x, j.z, 13)) a.oval('#505667', j.x, j.z, 8)
  for (const road of roads) onLine(a, road, d => a.rect('#505667', -8, 0, 16, d))
  for (const edge of streetEdges) onLine(a, edge.road, d => {
    const start = edge.start.paint
    const end = d - edge.end.paint
    const len = end - start
    if (len < 1) return
    for (const side of [-1, 1]) {
      if (side > 0 ? edge.start.crossing : edge.end.crossing) {
        const at = side > 0 ? start - 3 : end + 1
        a.rect(cream, side > 0 ? .12 : -5.22, (side > 0 ? start : end) - .15, 5.1, .3)
        for (let x = -7; x <= 7; x++) a.rect(cream, x - .27, at, .54, 2)
      }
      const mid = (start + end) / 2
      a.local(0, mid, side > 0 ? 0 : Math.PI, () => {
        a.rect('#35856f', bikeLane.offset - bikeLane.width / 2, -len / 2, bikeLane.width, len)
        a.rect(cream, bikeLane.offset - bikeLane.width / 2 - .03, -len / 2, .14, len)
        a.rect('#e6af65', .08, -len / 2, .1, len)
        a.rect('#997b58', 7.92, -len / 2, .23, len)
        a.rect('#ffc666', 8.7, -len / 2, .38, len)
        for (let z = -len / 2; z < len / 2 - 1; z += 3) a.rect(cream, 7.88, z, .32, 1.5)
        for (let z = -len / 2 + 2; z < len / 2 - 1; z += 7.4) a.rect(cream, 4.98, z, .15, 3)
        const n = Math.ceil(len / 21)
        for (let i = 0; i < n; i++) {
          const z = ((i + .5) / n - .5) * len
          if (len / n > 9) a.local(bikeLane.offset, z, 0, () => bicycle(a))
        }
      })
    }
  })
  for (const { x, z } of roundabouts) if (a.visible(x, z, 14)) {
    a.oval('#505667', x, z, cycleRadius + 1.3)
    a.ring('#35856f', x, z, cycleRadius, 2.3)
    a.ring(cream, x, z, cycleRadius - 1.15, .19)
    a.oval('#628252', x, z, islandRadius)
    a.ring(cream, x, z, islandRadius, .45)
  }
}

function van(a: Frame, minibus: boolean, color: string) {
  const length = minibus ? 2.65 : 2
  a.rect(shade, -0.94, -length + 0.32, 2.5, 2 * length + 0.24)
  a.rect(ink, -1.16, -length + 0.6, 2.32, 2 * length - 1.3)
  a.rect(color, -1.09, -length + 0.18, 2.18, 2 * length - 0.18)
  a.rect(color, -0.92, -length, 1.84, 0.3)
  for (const side of [-1, 1]) {
    a.rect(cream, 0.74 * side - 0.17, -length + 0.08, 0.34, 0.17)
    a.rect('#fb6744', 0.74 * side - 0.17, length - 0.2, 0.34, 0.14)
    a.oval(ink, 1.17 * side, -length + 1.34, 0.16, 0.09)
  }
  a.rect('#243747', -0.97, -length + 0.76, 1.94, 2 * length - 1.21)
  a.poly('#7291a1', -0.9, -length + 0.8, 0.73, -length + 0.8, -0.22, -length + 1.48, -0.9, -length + 1.48)
  a.rect(minibus ? cream : color, -0.82, -length + 1.44, 1.64, 2 * length - 2.43)
  if (minibus) {
    for (let i = 0; i < 3; i++) a.rect('#cfcabb', -0.64, -0.75 + i * 0.9, 1.28, 0.07)
    a.rect(cream, -1.08, -length + 1.36, 2.16, 0.19)
  }
}

function traffic(a: Frame, fleet: ReturnType<typeof makeFleet>, vehicles: Block[]) {
  fleet.advance(a.time, a.body)
  for (const signal of signals) {
    if (!a.visible(signal.x, signal.z, 4)) continue
    const color = lightColors[signalAt(a.time, signal.at, signal)]
    a.upright(signal.x, signal.z, () => {
      a.rect(ink, -.13, -1.7, .26, 1.7)
      a.rect('#162631', -.59, -3.04, 1.18, 1.6)
      a.oval(color, 0, -2.22, .41, .53)
    })
  }
  vehicles.length = 0
  for (const { block, model, yaw } of fleet.cars) {
    const { x, z } = block
    if ((x - a.body.x) ** 2 + (z - a.body.z) ** 2 < 36 ** 2) vehicles.push(block)
    if (!a.visible(x, z, 6)) continue
    const bus = model === 'bus' || model === 'minibus'
    a.local(x, z, -yaw, () => {
      if (model === 'bus') a.pen.scale(1.15, 2)
      van(a, bus, model === 'minibus' ? blue : model === 'bus' ? red :
        model === 'jade' ? '#4eb9a6' : model === 'coral' ? '#df6845' : model === 'taxi' ? '#efbd46' : cream)
    })
  }
}

function railway(a: Frame, ride?: TrainPosition) {
  for (const line of tracks) onLine(a, line, d => {
    a.pen.globalAlpha = .6
    a.rect(shade, -3.29, 0, 7.8, d)
    a.rect('#8a7c73', -3.28, 0, 6.56, d)
    a.rect('#d6c4a2', -3.08, 0, 6.16, d)
    for (let i = 0; i < d; i += 1.5) a.rect('#8c7567', -2.75, i, 5.5, .26)
    for (const x of [-2.24, -.86, .86, 2.24]) a.rect('#434859', x, 0, .16, d)
  })
  for (const bay of platformBays) {
    if (!a.visible(bay.x, bay.z, 8)) continue
    a.local(bay.x, bay.z, -Math.atan2(bay.sin, bay.cos), () => {
      a.rect(shade, -.93, -3.4, 4.8, 10.4)
      a.rect(bay.line === 'green' ? '#137867' : '#31519b', -1.83, -5.1, 4.04, 10.2)
      a.rect(bay.shared ? '#326cba' : yellow, -1.7, -5, .32, 10)
      a.rect('#b0d8d4', -.93, -4.8, 2.77, 9.6)
      for (const z of [-2, 0, 2]) a.rect('#91b7b2', -.93, z, 2.77, .15)
    })
  }
  for (const k of services) for (const i of [-1, 0, 1]) {
    const car = carriage(ride?.line === k ? ride : trains[k](a.time), i)
    if (!a.visible(car.x, car.z, 7)) continue
    a.local(car.x, car.z, -car.yaw + Math.PI / 2, () => {
      a.rect(ink, -5.48, -1.48, 10.96, 2.96)
      a.rect(k === 'green' ? '#299370' : '#2868b2', -5.3, -1.43, 10.6, 2.82)
      a.rect(cream, -5.1, -1.39, 10.2, 2.12)
      for (let w = -4; w <= 4; w++) a.rect(ink, w - .39, .71, .78, .47)
      for (const dx of [-3, .6]) a.rect('#bcc5ba', dx, -.91, 2.4, 1.47)
    })
  }
}

function stall(a: Frame, x: number, z: number, color: string) {
  a.rect(shade, x - 2, z - 1, 5.8, 4.75)
  a.rect('#824534', x - 2.75, z - 1, 5.5, 4)
  a.rect('#e3a260', x - 2.6, z + 1, 5.2, 1.7)
  for (let i = 0; i < 4; i++) {
    const dx = x - 1.95 + i * 1.3
    a.oval('#81502e', dx, z + 1.88, 0.62, 0.77)
    a.oval([yellow, '#c03f26', '#f5812a', '#87ac51'][i]!, dx, z + 1.76, 0.54, 0.65)
    a.oval(cream, dx - 0.14, z + 1.55, 0.12)
  }
  for (let i = 0; i < 8; i++) {
    const dx = x - 2.8 + i * 0.7
    const stripe = i % 2 ? cream : color
    a.rect(stripe, dx, z - 2.6, 0.72, 3.51)
    a.oval(stripe, dx + 0.35, z + 0.89, 0.36, 0.42)
  }
  a.rect(shade, x - 2.8, z - 2.6, 5.6, 1.05)
}

function edna(a: Frame, turn: number) {
  const yaw = a.heading + turn
  function store(plan: typeof ednaMain, floors: number) {
    const { x, z, w, d } = plan
    const dx = Math.sin(yaw) * 1.38 * floors, dz = -Math.cos(yaw) * 1.38 * floors
    const l = x - w / 2, r = x + w / 2, t = z - d / 2, b = z + d / 2
    a.rect(shade, l + 1, t + 1, w + 1, d + 1)
    function wall(x: number, z: number, spanX: number, spanZ: number) {
      a.poly('#345973', x, z, x + spanX, z + spanZ, x + spanX + dx, z + spanZ + dz, x + dx, z + dz)
      for (let i = 0; i <= 14; i++) {
        const sx = x + i / 14 * spanX, sz = z + i / 14 * spanZ
        const column = i % 3 === 1
        a.line(column ? '#ae533e' : '#97c5cb', column ? .46 : .12, sx, sz, sx + dx, sz + dz)
      }
      for (let i = 1; i <= floors; i++) {
        const sx = x + dx * i / floors, sz = z + dz * i / floors
        a.line(cream, .19, sx, sz, sx + spanX, sz + spanZ)
      }
    }
    wall(dx < 0 ? r : l, t, 0, d)
    wall(l, dz < 0 ? b : t, w, 0)
    a.local(x + dx, z + dz, 0, () => {
      a.rect('#925641', -.5 * w - .4, -.5 * d - .26, w + .8, d + .74)
      a.rect(cream, -.5 * w - .4, -.5 * d - .5, w + .8, d + .74)
      a.rect('#ddab77', -w / 2 + .35, -d / 2 + .35, w - .7, d - .7)
      if (floors > 1) {
        a.rect(shade, -9.35, -7.8, 21.1, 17.9)
        a.rect('#366577', -10.3, -8.76, 20.6, 17.53)
        a.rect('#ffdfab', -10.3, -9.22, 20.6, 17.53)
        for (const i of [-1, 1]) {
          a.rect('#507b8e', i * 5 - 3.2, -5.2, 6.4, 3.8)
          for (let j = -2; j <= 2; j++) a.rect('#add3d6', i * 5 + j * 1.1, -5.2, .14, 3.8)
        }
      }
    })
    if (floors > 1) {
      a.rect('#ef9933', r + dx / floors, z - 6.9 + dz / floors, 3.14, 13.8)
      a.rect('#ef9933', x - 6.9 + dx / floors, b + dz / floors, 13.8, 3.14)
      a.upright(dx + 3.5, dz + 2.7, () => {
        a.rect('#842f35', -5.96, -2, 11.92, 4.2)
        a.rect('#b42e38', -5.8, -2, 11.6, 3.95)
        a.text('ኤድና ሞል', cream, 0, -.64, 1.81)
        a.text('EDNA MALL', cream, 0, .97, 1.13)
      }, turn)
    } else {
      for (let i = 0; i < 28; i++) a.rect(i % 2 === 0 ? red : cream, l + i * w / 28, b, w / 28 + .03, 1.65)
      for (let i = 0; i < 9; i++) a.rect(i % 2 === 0 ? red : cream, r, t + i * d / 9, 1.65, d / 9 + .03)
    }
  }
  if (Math.cos(yaw) < 0) store(ednaCafe, 1)
  store(ednaMain, 4)
  if (Math.cos(yaw) >= 0) store(ednaCafe, 1)
}

function shop(a: Frame, lot: Lot) {
  const { w, d, kind, seed } = lot
  const x = 0, z = 0, turn = Math.atan2(lot.sin, lot.cos)
  const l = x - w / 2, t = z - d / 2
  if (kind === 'market') {
    a.rect('#c98a55', l, t, w, d)
    for (const { x, z, sign, color } of stalls) a.local(x, z, sign === 1 ? 0 : Math.PI, () => {
      a.pen.scale(.96, .74)
      stall(a, 0, -.62, '#' + color.toString(16))
    })
    for (const post of marketPosts) a.oval(ink, post.x, post.z, Math.max(.18, post.w / 2))
    return
  }
  if (kind === 'radio') return edna(a, turn)
  a.rect(shade, l + 1.7, t + 2.1, w + 1.2, d + 1)
  if (kind === 'square') {
    for (let i = 0; i < 9; i++) {
      a.rect('#ad7461', l, t + 2 * i, w, 2)
      a.rect('#e2aa81', l, t + 2 * i, w, 1.55)
    }
    for (const dx of [-5, 0, 5]) person(a, x + dx, z + Math.sin(dx), seed + dx, 1)
    return
  }
  const storefront = kind === 'cafe'
  const house = kind === 'house' ? home(lot) : undefined
  const height = storefront ? 2.5 : house ? 2 + house.floors : 3 + seed % 5
  const dx = height * Math.sin(a.heading + turn), dz = -height * Math.cos(a.heading + turn)
  const edge = (ax: number, az: number, bx: number, bz: number, wall: string) => {
    a.poly(wall, ax, az, bx, bz, bx + dx, bz + dz, ax + dx, az + dz)
    for (let i = 1; i < 9; i++) {
      const wx = ax + (bx - ax) * i / 9, wz = az + (bz - az) * i / 9
      a.line('#485566', 1.1, wx + dx * 0.27, wz + dz * 0.27, wx + dx * 0.77, wz + dz * 0.77)
      a.line('#9ad1cd', 0.4, wx + dx * 0.64, wz + dz * 0.64, wx + dx * 0.77, wz + dz * 0.77)
    }
  }
  const nearX = dx > 0 ? l : l + w, nearZ = dz > 0 ? t : t + d
  a.pen.lineCap = 'butt'
  if (Math.abs(dx) > 0.1) edge(nearX, t, nearX, t + d, '#b87957')
  if (Math.abs(dz) > 0.1) edge(l, nearZ, l + w, nearZ, '#e3a873')
  a.pen.lineCap = 'round'
  const roof = house ? '#' + house.roof.toString(16) : storefront ? '#35776e' : ['#cc6952', '#8ba9ad', '#e7be81', '#bd7360', '#658f90'][seed % 5]!
  a.local(l + dx, t + dz, 0, () => {
    a.rect('#613f43', -0.35, -0.31, w + 0.7, d + 0.9)
    a.rect('#ffde9f', -0.3, -0.4, w + 0.6, d + 0.65)
    a.rect(roof, 0, 0, w, d)
    for (let i = 0.55; i < w; i += 0.65) a.rect('rgba(255,255,230,.17)', i, 0, 0.09, d)
    if (house && !house.pitched && !house.tank) return
    if (!house || house.pitched) {
      a.poly(shade, 0, d, d / 3, d / 2, w - d / 3, d / 2, w, d)
      a.line('#ffe4aa', 0.18, 0, 0, d / 3, d / 2, w - d / 3, d / 2, w, 0)
      if (house) return
    }
    if ((kind === 'house' || kind === 'tower' || kind === 'shop')) {
      a.rect(shade, 2.8, 2.5, 4.8, 3.5)
      a.rect('#345775', 2, 2, 4.8, 3.5)
      for (let i = 0; i <= 4; i++) a.rect('#95b7c1', 2 + i * 1.2, 2, 0.1, 3.5)
      a.rect('#95b7c1', 2, 3.7, 4.8, 0.1)
      a.oval(shade, w - 2.6, d - 2.7, 2.1, 1.6)
      a.oval('#35535f', w - 3.5, d - 3.3, 1.65)
      a.oval('#638799', w - 3.5, d - 3.9, 1.65)
      a.ring('#acd0c7', w - 3.5, d - 3.9, 1.25, 0.09)
    } else {
      for (let i = 0; i < 16; i++) a.rect(i % 2 ? cream : red, w * i / 16, d - 1.3, w / 16 + 0.02, 2.2)
    }
  })
  if ((kind === 'house' || kind === 'tower' || kind === 'shop')) return
  for (const end of [l + 1, l + w - 1]) {
    a.rect('#85452d', end - 0.9, t + d - 0.75, 1.8, 1.1)
    for (let i = 0; i < 5; i++) {
      const cx = end - 0.87 + i * 0.42
      a.oval('#398864', cx, t + d - 0.6, 0.56)
      a.oval(i % 2 ? yellow : '#ff9468', cx, t + d - 0.92, 0.22)
    }
  }
  a.upright(x + dx - (storefront ? 4.9 : 0), z + dz, () => {
    a.oval(ink, 0, 0, 4, 3.6)
    a.ring(yellow, 0, 0, 3.65, 0.13)
    if (kind === 'cafe') {
      a.ring(cream, 1.15, -0.8, 0.49, 0.22)
      a.oval(cream, 0, -0.69, 1.32, 0.98)
      a.oval('#93462c', 0, -1.23, 1.18, 0.52)
      a.oval('#55312e', 0, -1.16, 0.96, 0.36)
      for (const i of [-0.4, 0.4]) a.line(cream, 0.14, i, -1.9, i + Math.sin(a.time * 2) * 0.2, -2.36, i, -2.78)
      a.text('ቡና', cream, 0, 1.45, 2.1)
    } else if (kind === 'records') {
      a.ring(cream, 0, 0, 2.7, 0.09)
      a.ring(cream, 0, 0, 2.2, 0.09)
      a.oval(red, 0, 0, 1.35)
      a.oval(cream, 0, 0, 0.25)
    } else a.text(kind === 'hall' ? 'አፍሪካ' : kind === 'hotel' ? 'ስካይላይት' : kind === 'station' ? 'ለገሃር' : 'ሙዚየም', cream, 0, 0, 1.61)
  }, turn)
}

function city(a: Frame, lots: Lot[], fleet: ReturnType<typeof makeFleet>, vehicles: Block[], ride?: TrainPosition, club?: ClubFrame) {
  const edge = cityLimit + 20
  a.rect('#d6b784', -edge, -edge, 2 * edge, 2 * edge)
  for (const { x, z, w, d, points, kind } of parks) {
    if (a.visible(x, z, Math.max(w, d))) a.poly(kind === 'grove' ? '#83aa63' : '#a3bb67', ...points.flatMap(p => [p.x, p.z]))
  }
  if (a.visible(lake.x, lake.z, 14)) a.local(lake.x, lake.z, 0, () => {
    a.rect('#efdfb4', -11, -8, 22, 16)
    a.rect('#41989f', -9, -6, 18, 12)
    for (let i = -4; i <= 4; i++) {
      const x = i * 1.78, z = 1.4 * Math.cos(.92 * i)
      a.ring('#c5eced', x, z, .81 + .14 * Math.sin(a.time * 2 + i), .13)
      a.oval('#ebfffe', x, z, .38)
      for (const side of [-1, 1]) a.oval(i % 2 ? '#f5af26' : '#ed6978', x, side * 9.4, .71)
    }
  })
  if (a.visible(palace.x, palace.z, 16)) a.local(palace.x, palace.z, 0, () => {
    a.rect('#e3cd9d', -11, -6.5, 22, 10)
    a.rect('#77a3a0', -11.1, -6.9, 22.2, 9.1)
    a.rect('#ebd19f', -5, 0, 10, 5.2)
    a.rect('#706067', -2, 3, 4, 2.2)
    for (let i = 0; i < 5; i++) a.rect('#f1e5c8', -5, 5.4 + i * .26, 10, .18)
  })
  if (a.visible(pitch.x, pitch.z, 18)) a.local(pitch.x, pitch.z, -Math.atan2(pitch.sin, pitch.cos), () => {
    a.rect('#71a466', -15, -9, 30, 18)
    for (const x of [-14, 0, 14]) a.rect(cream, x, -8, .14, 16)
    for (const z of [-8, 8]) a.rect(cream, -14, z, 28, .14)
    a.ring(cream, 0, 0, 2.57, .14)
    for (const side of [-1, 1]) {
      a.rect(cream, side * 10, -4, .14, 8)
      a.rect(cream, side * 15.12, -3.72, .12, 7.44)
      for (const end of [-1, 1]) {
        a.rect(cream, side === 1 ? 10 : -14, end * 4, 4, .12)
        a.rect(cream, side === 1 ? 14 : -15.12, end * 3.72, 1.12, .12)
      }
      a.rect(cream, side * 3, -.12, .24, .24)
    }
  })
  for (const g of groves) if (a.visible(g.x, g.z, 6)) tree(a, g.x, g.z, g.size, false)
  for (const r of rivers) onLine(a, r, d => {
    a.rect('#83ab63', -6, -1, 12, d + 2)
    a.rect('#4d9190', -3, -.65, 6, d + 1.3)
    for (let i = 0; i < d; i += 4) a.rect('#82c5bb', 1.8 * Math.sin(i), i, .19, 2)
  })
  avenues(a)
  if (!club) traffic(a, fleet, vehicles)
  railway(a, ride)
  for (const lot of lots) {
    if (!a.visible(lot.x, lot.z, 29)) continue
    a.local(lot.x, lot.z, -Math.atan2(lot.sin, lot.cos), () => shop(a, lot))
  }
  for (const { x, z, w, d, kind } of towers) {
    if (!a.visible(x, z, w)) continue
    a.rect(shade, x - w / 2 + 3, z - d / 2 + 2, w, d)
    a.rect('#f7dfaa', x - w / 2, z - d / 2, w, d)
    a.rect(kind === 'stadium' ? '#699f52' : '#478794', x - w / 2 + .6, z - d / 2 + .6, w - 1.2, d - 1.2)
    if (kind === 'trinity') {
      a.rect('#d7c399', x - w / 2, z - 3.2, 4, 6.4)
      for (const dir of [-1, 1]) {
        a.oval('#4f8878', x - 7.18, z + dir * 4.05, 1.93)
        a.ring(cream, x - 7.18, z + dir * 4.05, 1.91, .25)
      }
      a.oval('#357a72', x + 2, z, 5.4)
      a.ring(cream, x + 2, z, 5, .32)
      a.oval('#e6ab3c', x + 2, z, .75)
    } else if (kind === 'science') {
      a.oval('#98c6bf', x, z, 9)
      a.ring(cream, x, z, 8.5, .57)
      a.oval(cream, x, z, 5)
    } else for (let i = 1; i < w; i += 3) a.rect('#a9d1c3', x - w / 2 + i, z - d / 2, .27, d)
  }
  for (const site of heritage) {
    const { x, z, w, d, kind } = site
    if (!a.visible(x, z, 28)) continue
    const turn = kind === 'medhane' ? -Math.atan2(site.axis.sin, site.axis.cos) : 0
    a.local(x, z, turn, () => {
      a.rect(shade, 2 - w / 2, 2 - d / 2, w, d)
      a.rect(cream, -w / 2, -d / 2, w, d)
      if (kind === 'victory' || kind === 'martyrs' || kind === 'lion') {
        a.rect(kind === 'lion' ? ink : '#ad916d', -2, -2, 4, 4)
        a.rect(cream, -1.22, -1.22, 2.44, 2.44)
        a.oval(kind === 'martyrs' ? '#fff' : '#d68b20', 0, 0, .84)
      } else if (kind === 'dembel' || kind === 'taitu') {
        a.rect(kind === 'taitu' ? '#377067' : '#a25d3b', .8 - w / 2, .8 - d / 2, w - 1.6, d - 1.6)
        a.rect('#84afaa', -w / 3, -d / 3, w * .67, d * .66)
        for (let i = -4; i <= 4; i++) a.rect(cream, i * 1.34, -d / 3, .17, d * .66)
      } else {
        a.rect('#d1ae7f', 1 - w / 2, 1 - d / 2, w - 2, d - 2)
        const dome = (dx: number, dz: number, r: number) => {
          a.oval('#205754', dx, dz, r)
          a.oval(kind === 'anwar' ? '#75b578' : '#68a9a5', dx - .1 * r, dz - .1 * r, r * .8)
          a.ring(cream, dx, dz, r, .24)
          a.oval('#ffcc56', dx, dz, r * .14)
        }
        dome(0, 0, kind === 'stGeorge' ? 8.72 : 6)
        if (kind === 'anwar') dome(7.5, -7.5, 2.21)
        if (kind === 'medhane') for (const dx of [-6.38, 6.38]) for (const dz of [-6.38, 6.38]) dome(dx, dz, 2.67)
      }
    })
  }
  for (const t of trees) tree(a, t.x, t.z, 2.5, t.kind === 'jacaranda')
}

export function cityScene() {
  const lots = [...buildings, ...landmarks]
  const blocks: Block[] = [lake, palace, ...groves.map(g => ({ ...g, w: .62, d: .62 })), ...waterways, ...towers, ...heritage, ...lots.flatMap(landmarkBlocks)]
  const fleet = makeFleet()
  const vehicles: Block[] = []
  const walkers = makeSidewalks()
  function paint(a: Frame, _done: boolean, sites: Spot[], ride?: TrainPosition, club?: ClubFrame) {
    city(a, lots, fleet, vehicles, ride, club)
    if (club) {
      club.runners.forEach((p, i) => person(a, p.x, p.z, 48 + i, 1.15, p.speed ? Math.sin(a.time * p.speed * 3 + i) * .29 : 0))
      for (const end of [club.start, club.finish]) a.local(end.x, end.z, end.heading, () => {
        for (let x = -10; x < 10; x++) for (let z = 0; z < 2; z++) a.rect((x + z) % 2 ? cream : ink, x * .57, z * .57, .58, .58)
      })
    }
    const camera = { x: a.body.x - Math.sin(a.heading) * 5, z: a.body.z + Math.cos(a.heading) * 5 }
    const pool = walkers(a.time, a.body, sites, camera)
    if (ride) onPlatform(a.body).forEach((p, i) => person(a, p.x, p.z, 87 + i, .88, 0))
    for (const [i, w] of pool.entries()) {
      if (w && a.visible(w.x, w.z, 3)) person(a, w.x, w.z, 40 + i, .88, w.speed ? Math.sin(a.time * 7 + i) * .21 : 0)
    }
  }
  return { blocks, vehicles, paint }
}
