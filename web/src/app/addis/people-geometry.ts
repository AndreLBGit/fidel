import {
  Bone, BufferGeometry, Color, Float32BufferAttribute, Matrix4, MeshLambertMaterial,
  Skeleton, SkinnedMesh, Sphere, Uint8BufferAttribute, Vector3,
} from 'three'

export type Point = [x: number, y: number, z: number]
type Section = [y: number, halfWidth: number, halfDepth: number, z?: number, x?: number]
export const sides = [-1, 1] as const
export const tau = 2 * Math.PI

/** Parts are modeled in joint-local metres. One rigid bone per vertex keeps the whole
 * person, including the wheels and handlebars, in a single draw. */
export class Figure {
  private bones: Bone[] = []
  private positions: number[] = []
  private colors: number[] = []
  private joints: number[] = []
  private activeJoint = -1
  private indices: number[] = []
  private paint = new Color()

  constructor(private readonly crowd = false) {}

  joint(name: string) {
    const bone = new Bone()
    bone.name = name
    this.activeJoint = this.bones.push(bone) - 1
    return bone
  }

  useJoint(bone: Bone) {
    this.activeJoint = this.bones.indexOf(bone)
  }

  private vertex(x: number, y: number, z: number) {
    this.positions.push(x, y, z)
    this.colors.push(this.paint.r, this.paint.g, this.paint.b)
    this.joints.push(this.activeJoint, 0, 0, 0)
  }

  private join(start: number, count: number, closed = true) {
    const end = this.positions.length / 3 - count
    if (closed) {
      for (let i = 1; i < count - 1; i++) {
        this.indices.push(start, start + i, start + i + 1, end, end + i + 1, end + i)
      }
    }
    for (let row = start; row < end; row += count) {
      for (let i = 0; i < count; i++) {
        const a = row + i
        const b = row + (i + 1) % count
        this.indices.push(a, a + count, b, b, a + count, b + count)
      }
    }
  }

  /** Horizontal elliptical cross sections, bottom to top. */
  form(color: number, sections: Section[], count = 10) {
    if (this.crowd) count = Math.min(count, 6)
    this.paint.setHex(color)
    const start = this.positions.length / 3
    for (const [y, width, depth, z = 0, x = 0] of sections) {
      for (let i = 0; i < count; i++) {
        const angle = tau * i / count
        this.vertex(x + width * Math.sin(angle), y, z - depth * Math.cos(angle))
      }
    }
    this.join(start, count)
  }

  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.paint.setHex(color)
    const start = this.positions.length / 3
    for (const side of sides) {
      const level = y + side * h / 2
      this.vertex(x - w / 2, level, z - d / 2)
      this.vertex(x + w / 2, level, z - d / 2)
      this.vertex(x + w / 2, level, z + d / 2)
      this.vertex(x - w / 2, level, z + d / 2)
    }
    this.join(start, 4)
  }

  oval(color: number, x: number, y: number, z: number, w: number, h: number, d: number, count = 7) {
    this.form(color, [
      [y - h, w * .48, d * .48, z, x], [y, w, d, z, x], [y + h, w * .48, d * .48, z, x],
    ], count)
  }

  rod(color: number, from: Point, to: Point, radius: number, count = 6, tip = radius) {
    if (this.crowd) count = Math.min(count, 4)
    this.paint.setHex(color)
    const start = this.positions.length / 3
    const axis = new Vector3(...to).sub(new Vector3(...from)).normalize()
    const u = new Vector3(0, 1, 0)
    if (Math.abs(axis.y) > .9) u.set(1, 0, 0)
    u.cross(axis).normalize()
    const v = new Vector3().crossVectors(axis, u)
    for (const point of [from, to]) {
      const r = point === from ? radius : tip
      for (let i = 0; i < count; i++) {
        const a = r * Math.sin(tau * i / count)
        const b = r * Math.cos(tau * i / count)
        this.vertex(point[0] + a * u.x + b * v.x, point[1] + a * u.y + b * v.y, point[2] + a * u.z + b * v.z)
      }
    }
    this.join(start, count)
  }

  /** Wheel hoops and mudguards around a lateral axle. */
  hoop(color: number, [x, y, z]: Point, radius: number, width: number, depth: number, arc = tau, offset = 0) {
    this.paint.setHex(color)
    const start = this.positions.length / 3
    const steps = Math.max(8, Math.ceil(32 * arc / tau))
    for (let i = 0; i <= steps; i++) {
      const angle = offset + arc * i / steps
      for (let j = 0; j < 8; j++) {
        const r = radius + depth * Math.cos(tau * j / 8)
        this.vertex(x + width * Math.sin(tau * j / 8), y + r * Math.cos(angle), z + r * Math.sin(angle))
      }
    }
    this.join(start, 8, arc !== tau)
  }

  finish() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    const weights = new Uint8Array(this.joints.length)
    for (let i = 0; i < weights.length; i += 4) weights[i] = 1
    geometry.setAttribute('skinIndex', new Uint8BufferAttribute(this.joints, 4))
    geometry.setAttribute('skinWeight', new Uint8BufferAttribute(weights, 4))
    const mesh = new SkinnedMesh(geometry, new MeshLambertMaterial({ vertexColors: true, flatShading: true }))
    mesh.add(...this.bones)
    const skeleton = new Skeleton(this.bones, this.bones.map(() => new Matrix4()))
    mesh.bind(skeleton, new Matrix4())
    mesh.boundingSphere = new Sphere(new Vector3(0, .88, 0), 1.5)
    mesh.castShadow = true
    geometry.addEventListener('dispose', () => skeleton.dispose())
    return mesh
  }
}
