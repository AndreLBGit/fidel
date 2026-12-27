import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { models, type Model } from './traffic-engine'

const blue = 0x1263cb
const white = 0xfff9e8
const trim = 0x202934
const chrome = 0xc9d4d4
const glass = 0x183242
const sides = [-1, 1]

class Body {
  parts: THREE.BufferGeometry[] = []

  add(shape: THREE.BufferGeometry, paint: number, x: number, y: number, z: number) {
    const geometry = shape.index ? shape.toNonIndexed() : shape
    const color = new THREE.Color(paint)
    const positions = geometry.getAttribute('position')
    const colors = new THREE.Float32BufferAttribute(new Float32Array(positions.count * 3), 3)
    for (let i = 0; i < positions.count; i++) {
      const tint = paint === glass && positions.getY(i) > 0 ? 3 : 1
      colors.setXYZ(i, color.r * tint, color.g * tint, color.b * tint)
    }
    geometry.setAttribute('color', colors)
    this.parts.push(geometry.translate(x, y, z))
  }

  box(paint: number, x: number, y: number, z: number, w: number, h: number, d: number, bevel = 0, tilt = 0) {
    const shape = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new THREE.BoxGeometry(w, h, d)
    if (tilt) shape.rotateX(tilt)
    this.add(shape, paint, x, y, z)
  }

  windows(y: number, z: number, width: number, height: number, depth: number, frontSlope: number, rearSlope: number) {
    const shape = new THREE.BoxGeometry(width, height, depth)
    const p = shape.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) <= 0) continue
      const end = p.getZ(i)
      p.setZ(i, end + (end < 0 ? frontSlope : -rearSlope))
    }
    shape.computeVertexNormals()
    this.add(shape, glass, 0, y, z)
  }

  wheel(paint: number, x: number, y: number, z: number, radius: number, width: number) {
    this.add(new THREE.CylinderGeometry(radius, radius, width, 12).rotateZ(Math.PI / 2), paint, x, y, z)
  }

  geometry() {
    return mergeGeometries(this.parts)
  }
}

export function signalArm() {
  const b = new Body()
  b.box(0x596676, 0, 3.2, 0, .18, 6.4, .18)
  b.box(0x34414d, 0, .24, 0, .31, .48, .31)
  b.box(chrome, -2.75, 6.24, 0, 5.62, .16, .15)
  for (let i = 0; i < 3; i++) b.box(0xf9c532, 0, .64 + i * .55, 0, .19, .27, .19)
  for (const [x, y] of [[-4.74, 5.51], [-.22, 3.04]] as const) {
    b.box(0xffcb55, x, y, .07, .59, 1.42, .19)
    b.box(0x1f292f, x, y, .17, .51, 1.34, .09)
    for (let i = -1; i <= 1; i++) {
      b.add(new THREE.CircleGeometry(.165, 10), 0x303843, x, y + i * .42, .218)
      b.box(trim, x, y + i * .42 + .18, .261, .42, .04, .17)
    }
  }
  return b.geometry()
}

export function axles() {
  const b = new Body()
  for (const side of sides) {
    b.wheel(0x171e29, side * 0.432, 0, 0, 1, 0.118)
    b.wheel(chrome, side * 0.49, 0, 0, 0.61, 0.012)
    b.wheel(0x485466, side * 0.496, 0, 0, 0.46, 0.006)
    for (let i = 0; i < 3; i++) {
      b.box(chrome, side * 0.499, 0, 0, 0.002, 0.16, 0.98, 0, i * Math.PI / 3)
    }
  }
  return b.geometry()
}

function sedan(b: Body, model: 'taxi' | 'coral' | 'jade' | 'ivory') {
  const paint = { taxi: blue, coral: 0xd74a36, jade: 0x199b88, ivory: 0xe3d5b2 }[model]
  b.box(paint, 0, 0.63, 0, 1.74, 0.68, 4.23, 0.13)
  b.windows(1.19, 0.18, 1.59, 0.54, 2.85, 0.63, 0.47)
  b.box(model === 'taxi' ? white : paint, 0, 1.48, 0.26, 1.67, 0.13, 1.92, 0.06)
  for (const side of sides) {
    b.box(trim, side * 0.8, 1.2, 0.22, 0.025, 0.53, 0.11)
    b.box(paint, side * 0.8, 1.19, -0.93, 0.035, 0.84, 0.075, 0, 0.86)
    b.box(paint, side * 0.8, 1.19, 1.37, 0.035, 0.7, 0.12, 0, -0.72)
    b.box(chrome, side * 0.87, 0.83, 0.09, 0.025, 0.04, 0.21)
  }
  if (model === 'taxi') {
    b.box(0xfbb833, 0, 1.64, 0.25, 0.65, 0.22, 0.24, 0.045)
    for (let i = -2; i <= 2; i++) b.box(trim, i * 0.12, 1.64, 0.25, 0.05, 0.09, 0.245)
  }
}

const red = 0xc43635
const yellow = 0xffb52c

export const signs = {
  bus: { width: 1.96, height: 0.39, y: 2.86 },
  minibus: { width: 1.44, height: 0.31, y: 2.1 },
}

function transit(b: Body, model: 'minibus' | 'bus') {
  const bus = model === 'bus'
  const { width, length } = models[model]
  const sideX = width / 2 - 0.07
  const bodyLength = length - 0.18
  const roof = bus ? 2.96 : 2.11
  const sill = bus ? 1.37 : 1.18
  const slope = bus ? 0.13 : 0.32
  const pillar = bus ? trim : white
  const sign = signs[model]
  b.box(bus ? red : blue, 0, (sill + 0.31) / 2, 0, width - 0.1, sill - 0.31, bodyLength, 0.1)
  b.box(bus ? yellow : white, 0, sill - 0.075, 0, width - 0.08, 0.16, bodyLength + 0.01)
  b.windows((roof + sill) / 2, 0, sideX * 2, roof - sill, bodyLength - 0.06, slope, 0)
  b.box(white, 0, roof, slope / 2, width - 0.09, 0.24, bodyLength - slope + 0.06, 0.1)
  for (const side of sides) {
    const x = side * (sideX + 0.01)
    const count = bus ? 9 : 4
    for (let i = 0; i <= count; i++) {
      const z = 0.5 * slope + (i / count - 0.5) * (bodyLength - slope - 0.16)
      b.box(pillar, x, (sill + roof) / 2, z, 0.04, roof - sill, i === count ? 0.13 : 0.075)
    }
    b.box(pillar, x, roof - 0.28, 0.15, 0.04, 0.035, bodyLength - slope - 0.15)
    b.box(bus ? yellow : blue, x, roof - 0.09, slope / 2, 0.06, 0.05, bodyLength - slope)
    b.box(trim, 0, sign.y, side * (length / 2 - 0.25), sign.width + 0.07, sign.height + 0.055, 0.46)
    if (!bus) {
      b.box(chrome, x, 0.99, -0.89, 0.05, 0.055, 0.25)
      b.box(trim, x, 0.87, 1.28, 0.055, 0.045, 1.72)
      b.box(trim, side * 0.72, 2.36, 0.3, 0.045, 0.06, 3.76)
      for (const z of [-1.45, 0.24, 2]) b.box(trim, side * 0.72, 2.28, z, 0.045, 0.13, 0.05)
    }
  }
  if (bus) {
    for (const z of [-4.46, 1.86]) {
      b.box(yellow, 1.19, 1.52, z, 0.07, 2.25, 1.34)
      for (const side of sides) b.box(glass, 1.23, 1.54, z + side * 0.31, 0.03, 2.09, 0.56)
    }
    b.box(chrome, 0, 3.18, -1.12, 1.7, 0.26, 3.7, 0.12)
  } else {
    for (const z of [-1.45, 0.24, 2]) b.box(trim, 0, 2.32, z, 1.53, 0.045, 0.065)
    b.box(trim, 0, 1.29, 2.455, 0.82, 0.037, 0.045)
    b.box(chrome, 0, 0.94, 2.48, 0.39, 0.05, 0.025)
  }
}

export function body(model: Model) {
  const b = new Body()
  const { width, length, radius } = models[model]
  const half = length / 2
  const mirror = model === 'bus' ? 1.6 : model === 'minibus' ? 1.34 : 1.02
  if (model === 'minibus' || model === 'bus') transit(b, model)
  else sedan(b, model)
  b.box(trim, 0, 0.31, 0, width - 0.38, 0.19, length - 0.4)
  for (const side of sides) {
    b.box(trim, 0, radius + 0.03, side * (half - 0.09), width - 0.12, 0.16, 0.18, 0.04)
    b.box(chrome, 0, radius + 0.09, side * (half - 0.02), width - 0.24, 0.032, 0.035)
    b.box(trim, side * (width / 2 - 0.08), mirror, -half + 0.92, 0.16, 0.17, 0.18, 0.04)
    b.box(chrome, side * (width / 2 - 0.07), mirror, -half + 0.83, 0.12, 0.12, 0.015)
    b.box(0xffaf28, side * (width / 2 - 0.14), radius + 0.37, -half + 0.07, 0.11, 0.15, 0.11)
  }
  b.box(trim, 0, radius + 0.34, -half + 0.06, width * 0.48, 0.22, 0.11)
  b.box(chrome, 0, radius + 0.34, -half + 0.01, width * 0.45, 0.03, 0.02)
  b.box(white, 0, radius + 0.31, half - 0.06, 0.46, 0.16, 0.1)
  b.box(blue, 0, radius + 0.31, half - 0.01, 0.34, 0.052, 0.017)
  return b.geometry()
}

export function train(car = 0, color = 0x07865d) {
  const b = new Body()
  for (const center of [car * 11]) {
    b.box(trim, 0, 0.56, center, 2.26, 0.64, 10.1, 0.15)
    b.box(white, 0, 1.4, center, 2.58, 0.97, 10.55, 0.21)
    b.box(color, 0, 0.86, center, 2.61, 0.43, 10.59, 0.11)
    b.box(yellow, 0, 1.63, center, 2.59, 0.08, 10.56)
    b.windows(2.39, center, 2.49, 1.35, 10.52, center < 0 ? 0.64 : 0, center > 0 ? 0.64 : 0)
    b.box(color, 0, 3.08, center * 0.97, 2.58, 0.31, center ? 10.01 : 10.56, 0.14)
    b.box(chrome, 0, 3.34, center, 1.91, 0.26, 4.65, 0.1)
    for (let z = -2; z <= 2; z += 0.4) b.box(trim, 0, 3.47, center + z, 1.26, 0.02, 0.14)
    for (const side of sides) {
      for (const z of [-3.69, -2.56, 2.56, 3.69]) b.wheel(trim, side * 0.88, 0.38, center + z, 0.38, 0.24)
      for (const z of [-4.34, -1.23, 0, 1.23, 4.34]) {
        b.box(white, side * 1.25, 2.37, center + z, 0.04, 1.21, 0.12)
      }
      for (const z of [-2.84, 2.84]) {
        b.box(color, side * 1.3, 1.95, center + z, 0.06, 2.06, 1.59)
        for (const door of sides) {
          b.box(glass, side * 1.34, 2.16, center + z + door * 0.36, 0.035, 1.29, 0.54)
        }
        b.box(trim, side * 1.34, 1.95, center + z, 0.035, 2.06, 0.05)
      }
    }
  }
  for (const end of sides) {
    if (!car) b.box(trim, 0, 1.88, end * 5.5, 2.25, 2.44, 0.56)
    if (car === end) for (const side of sides) {
      b.box(0xfff1ad, side * 0.93, 1.33, end * 16.28, 0.43, 0.17, 0.075)
      b.box(trim, side * 1.19, 2.35, end * 15.89, 0.13, 1.47, 0.12, 0, -end * 0.45)
    }
    if (car) continue
    b.box(trim, 0, 3.87, end * 0.52, 0.09, 1.34, 0.08, 0, end * 0.89)
    b.box(trim, 0, 4.4, end * 0.52, 0.09, 1.2, 0.08, 0, -end * 1.14)
  }
  if (!car) b.box(trim, 0, 4.66, 0, 1.65, 0.07, 0.17)
  return b.geometry()
}
