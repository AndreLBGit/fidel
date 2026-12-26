import * as THREE from 'three'

export type Point = [number, number, number]
export type Block = { x: number; z: number; w: number; d: number }

export const tau = Math.PI * 2
export const sides = [-1, 1]
export const ease = (n: number) => THREE.MathUtils.smoothstep(n, 0, 1)

// Bake local models into one vertex-coloured mesh per independently moving part.
export class Batch {
  private positions: number[] = []
  private colors: number[] = []
  private tint = new THREE.Color()

  tri(color: number, a: Point, b: Point, c: Point) {
    this.positions.push(...a, ...b, ...c)
    const { r, g, b: blue } = this.tint.setHex(color)
    for (let i = 0; i < 3; i++) this.colors.push(r, g, blue)
  }

  quad(color: number, a: Point, b: Point, c: Point, d: Point) {
    this.tri(color, a, b, c)
    this.tri(color, a, c, d)
  }

  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2
    const n = z - d / 2, f = z + d / 2
    this.quad(color, [l, b, f], [r, b, f], [r, t, f], [l, t, f])
    this.quad(color, [l, b, n], [l, t, n], [r, t, n], [r, b, n])
    this.quad(color, [l, t, f], [r, t, f], [r, t, n], [l, t, n])
    this.quad(color, [l, b, f], [l, b, n], [r, b, n], [r, b, f])
    this.quad(color, [l, b, f], [l, t, f], [l, t, n], [l, b, n])
    this.quad(color, [r, b, f], [r, b, n], [r, t, n], [r, t, f])
  }

  beam(color: number, a: Point, b: Point, width: number) {
    const delta = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize()
    const axis = Math.abs(delta.y) > .95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)
    const u = axis.cross(delta).setLength(width / 2)
    const v = new THREE.Vector3().crossVectors(delta, u)
    const corner = (p: Point, i: number): Point => {
      const s = i === 1 || i === 2 ? 1 : -1, t = i >= 2 ? 1 : -1
      return [p[0] + u.x * s + v.x * t, p[1] + u.y * s + v.y * t, p[2] + u.z * s + v.z * t]
    }
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.quad(color, corner(a, i), corner(a, j), corner(b, j), corner(b, i))
    }
  }

  // Radii at the bottom and top. A zero top makes a point.
  round(color: number, x: number, z: number, bottom: number, top: number,
    base: number, cap: number, depth = 1, count = 8) {
    const rim = (i: number, y: number, radius: number): Point => [
      x + radius * Math.sin(tau * i / count), y, z + depth * radius * Math.cos(tau * i / count),
    ]
    for (let i = 0; i < count; i++) {
      const a = rim(i, bottom, base), b = rim(i + 1, bottom, base)
      const c = rim(i + 1, top, cap), d = rim(i, top, cap)
      if (base) this.tri(color, a, b, c)
      if (cap) {
        this.tri(color, a, c, d)
        this.tri(color, [x, top, z], d, c)
      }
    }
  }

  oval(color: number, x: number, y: number, z: number, w: number, d: number) {
    const edge = (a: number): Point => [x + w / 2 * Math.sin(a), y, z + d / 2 * Math.cos(a)]
    for (let i = 0; i < 12; i++) this.tri(color, [x, y, z], edge(tau * i / 12), edge(tau * (i + 1) / 12))
  }

  place(part: Batch, x: number, y: number, z: number, yaw = 0, scale = 1) {
    const c = Math.cos(yaw) * scale, s = Math.sin(yaw) * scale
    for (let i = 0; i < part.positions.length; i += 3) {
      const dx = part.positions[i]!, dz = part.positions[i + 2]!
      this.positions.push(x + c * dx + s * dz, y + scale * part.positions[i + 1]!, z - s * dx + c * dz)
    }
    for (const color of part.colors) this.colors.push(color)
  }

  mesh(name: string, material: THREE.Material = new THREE.MeshLambertMaterial()) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geometry.computeVertexNormals()
    material.vertexColors = true
    material.side = THREE.DoubleSide
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = name
    return mesh
  }
}

export class Stage {
  root = new THREE.Group()
  scenery = new Batch()
  shade = new Batch()
  blocks: Block[] = []

  block(x: number, z: number, w: number, d: number) {
    this.blocks.push({ x, z, w, d })
  }

  shadow(x: number, z: number, w: number, d: number) {
    this.shade.oval(0x332036, x + w * .09, .035, z - d * .07, w * 1.22, d * 1.16)
    this.shade.oval(0x29192c, x, .036, z, w, d)
  }

  finish() {
    this.root.add(this.scenery.mesh('Scenery'), this.shade.mesh('Contact shadows',
      new THREE.MeshBasicMaterial({ transparent: true, opacity: .24, depthWrite: false })))
  }
}
