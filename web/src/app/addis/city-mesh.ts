import { RainSurface } from './rain'
import { drape, heightAt, type Vertex } from './terrain'
import { renderOrder, type Detail } from './render-budget'
import type { Frame } from './city-plan'
import type { Block } from './footprints'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Uint8BufferAttribute } from 'three'
import { cityAtlas, backlit, uv, type Tile } from './city-atlas'

export type Point = readonly [number, number, number]
export type { Block } from './footprints'

const twilight = new Color(0x788bd0)
const amber = 0xffbc68

class Faces {
  private positions: number[] = []
  private colors: number[] = []
  private uvs: number[] = []
  private heights: number[] = []
  private large: number[] = []
  private medium: number[] = []
  private small: number[] = []
  private tint = new Color()

  constructor(private readonly evening = false, private readonly sky = false) {}

  face(points: Point[], paint: number, light: number, base: number, tile: Tile, alpha?: number[], area = Infinity) {
    const indices = area >= 20 ? this.large : area >= 2 ? this.medium : this.small
    const tex = uv(tile)
    this.tint.setHex(paint)
    if (this.evening) {
      if (backlit.has(tile)) light = 1
      else this.tint.multiply(twilight)
    }
    const { r, g, b } = this.tint
    const vertices = points.map(([x, y, z], i): Vertex => [
      x, y, z, 255 * light * (i < 2 ? base : 1), alpha?.[i] ?? 1,
      tex[i === 0 || i === 3 ? 0 : 2]!, tex[i < 2 ? 1 : 3]!,
    ])
    const emit = (polygon: Vertex[]) => {
      const start = this.positions.length / 3
      for (let i = 0; i < polygon.length; i++) {
        const [x, y, z, intensity, opacity, u, v] = polygon[i]!
        this.positions.push(x, this.sky ? y : y + heightAt(x, z), z)
        this.colors.push(Math.min(255, r * intensity), Math.min(255, g * intensity), Math.min(255, b * intensity))
        if (alpha) this.colors.push(opacity * 255)
        else {
          this.uvs.push(u, v)
          if (!this.sky) this.heights.push(Math.max(0, Math.round(y)))
        }
        if (i >= 2) indices.push(start, start + i - 1, start + i)
      }
    }
    if (this.sky) emit(vertices)
    else drape(vertices, emit)
  }

  mesh(material: MeshBasicMaterial) {
    const geometry = new BufferGeometry()
    geometry.setIndex(this.large.concat(this.medium, this.small))
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Uint8BufferAttribute(this.colors, this.uvs.length ? 3 : 4, true))
    if (this.uvs.length) geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2))
    if (this.heights.length) geometry.setAttribute('aboveGround', new Uint8BufferAttribute(this.heights, 1))
    geometry.computeBoundingSphere()
    return new Mesh(geometry, material)
  }

  block(material: MeshBasicMaterial) {
    const mesh = this.mesh(material)
    const { geometry } = mesh
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox!
    const large = this.large.length, medium = large + this.medium.length, all = medium + this.small.length
    return {
      mesh,
      update(x: number, z: number, detail: Detail) {
        const dx = Math.max(min.x - x, x - max.x, 0)
        const dz = Math.max(min.z - z, z - max.z, 0)
        const d = dx * dx + dz * dz
        const count = d <= detail.near ** 2 ? all : d <= detail.middle ** 2 ? medium
          : d <= detail.far ** 2 ? large : 0
        mesh.visible = count > 0
        geometry.setDrawRange(0, count)
      },
    }
  }
}

export class City {
  readonly blocks: Block[] = []
  private readonly shadeChunks = new Map<string, Faces>()
  private readonly backdrop: Faces
  readonly horizon = new Faces(false, true)
  private readonly chunks = new Map<string, Faces>()
  private seed = 1987

  readonly rain?: RainSurface

  constructor(readonly evening = false, wet = false) {
    if (wet) this.rain = new RainSurface(evening)
    this.backdrop = new Faces(evening)
  }

  ground(turn = 0) {
    return new Site(this, this.backdrop, 0, 0, turn, 1)
  }

  shadows(x: number, z: number) {
    const key = Math.round(x / 165) + ',' + Math.round(z / 165)
    let faces = this.shadeChunks.get(key)
    if (!faces) {
      faces = new Faces()
      this.shadeChunks.set(key, faces)
    }
    return faces
  }

  random() {
    this.seed = Math.imul(1664525, this.seed) + 1013904223 >>> 0
    return this.seed / 4294967296
  }

  facing(origin: Frame, scale = 1) {
    return this.site(origin.x, origin.z, Math.atan2(origin.sin, origin.cos) * 2 / Math.PI, scale)
  }

  site(x: number, z: number, turn = 0, scale = 1) {
    const key = Math.floor(x / 90) + ',' + Math.floor(z / 90)
    let faces = this.chunks.get(key)
    if (!faces) {
      faces = new Faces(this.evening)
      this.chunks.set(key, faces)
    }
    return new Site(this, faces, x, z, turn, scale)
  }

  build() {
    const root = new Group()
    root.name = 'Addis Ababa'
    const style = { vertexColors: true, side: DoubleSide, toneMapped: false }
    const masonry = new MeshBasicMaterial({ ...style, map: cityAtlas(this.evening) })
    // Both city blocks and the outer belt stand in front of the unfogged hills.
    // Keep street fog, but let high, distant facades retain some glass and stone.
    const skylineFog = new Color(this.evening ? 0x715975 : this.rain ? 0x667c8b : 0x7698ad).convertLinearToSRGB()
    masonry.onBeforeCompile = shader => {
      this.rain?.install(shader)
      shader.uniforms.skylineFog = { value: skylineFog }
      shader.vertexShader = 'attribute float aboveGround; varying float cityHeight;\n' + shader.vertexShader.replace(
        '#include <fog_vertex>', '#include <fog_vertex>\ncityHeight = aboveGround;')
      shader.fragmentShader = 'varying float cityHeight;\nuniform vec3 skylineFog;\n' + shader.fragmentShader.replace(
        '#include <fog_fragment>', `
          vec3 facade = gl_FragColor.rgb;
          #include <fog_fragment>
          #ifdef USE_FOG
            float skyline = smoothstep(2., 18., cityHeight) * smoothstep(.45, 1., fogFactor);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(facade, skylineFog, .8), skyline);
          #endif`)
    }
    const blocks = Array.from(this.chunks.values(), faces => faces.block(masonry))
    for (const { mesh } of blocks) root.add(mesh)
    const ground = this.backdrop.mesh(masonry)
    ground.name = 'Ground and outer buildings'
    ground.geometry.computeBoundingBox()
    root.add(ground)
    const ridge = this.horizon.mesh(new MeshBasicMaterial({ ...style, fog: false, depthWrite: false }))
    ridge.renderOrder = renderOrder.ridge
    root.add(ridge)
    const shade = new MeshBasicMaterial({
      ...style, transparent: true, depthWrite: false, forceSinglePass: true,
    })
    if (this.rain) shade.opacity = this.evening ? .92 : .48
    const shadows = Array.from(this.shadeChunks.values(), faces => faces.mesh(shade))
    for (const shadow of shadows) root.add(shadow)
    function frame({ x, z }: { x: number; z: number }, detail: Detail) {
      for (const block of blocks) block.update(x, z, detail)
      for (const shadow of shadows) {
        const { center, radius } = shadow.geometry.boundingSphere!
        shadow.visible = (x - center.x) ** 2 + (z - center.z) ** 2 <= (radius + detail.middle) ** 2
      }
    }
    return { root, ridge, blocks: this.blocks, frame, rain: this.rain }
  }
}

export class Site {
  private readonly sin: number
  private readonly cos: number

  constructor(readonly city: City, private faces: Faces, private x: number, private z: number, private turn: number, private scale: number) {
    this.sin = Math.sin(turn * Math.PI / 2)
    this.cos = Math.cos(turn * Math.PI / 2)
  }

  private point([x, y, z]: Point): Point {
    return [this.x + (x * this.cos + z * this.sin) * this.scale, y, this.z + (z * this.cos - x * this.sin) * this.scale]
  }

  at(x: number, z: number, quarterTurns = 0) {
    const [cx, , cz] = this.point([x, 0, z])
    return new Site(this.city, this.faces, cx, cz, this.turn + quarterTurns, this.scale)
  }

  random() {
    return this.city.random()
  }

  face(points: Point[], color: number, tile: Tile = 'white', base = 1) {
    const world = points.map(p => this.point(p))
    const [x, y, z] = world[0]!
    const [x1, y1, z1] = world[1]!
    const [x2, y2, z2] = world[2]!
    const nx = (y1 - y) * (z2 - z) - (z1 - z) * (y2 - y)
    const ny = (z1 - z) * (x2 - x) - (x1 - x) * (z2 - z)
    const nz = (x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)
    const area = Math.hypot(nx, ny, nz)
    const sun = (-0.7 * nx + ny + 0.45 * nz) / area
    this.faces.face(world, color, 0.63 + 0.48 * Math.max(0, sun), base, tile, undefined, area)
  }

  floor(x: number, z: number, w: number, d: number, y: number, color: number, tile: Tile = 'white') {
    const l = x - w / 2, r = x + w / 2, f = z + d / 2, b = z - d / 2
    this.face([[l, y, f], [r, y, f], [r, y, b], [l, y, b]], color, tile)
  }

  front(x: number, y: number, z: number, w: number, h: number, color: number, tile: Tile = 'white', base = 1) {
    const l = x - w / 2, r = x + w / 2
    this.face([[l, y, z], [r, y, z], [r, y + h, z], [l, y + h, z]], color, tile, base)
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, base = 0.85, tile: Tile = 'white') {
    const l = x - w / 2, r = x + w / 2, f = z + d / 2, b = z - d / 2, t = y + h
    this.front(x, y, f, w, h, color, tile, base)
    this.face([[r, y, f], [r, y, b], [r, t, b], [r, t, f]], color, tile, base)
    this.face([[r, y, b], [l, y, b], [l, t, b], [r, t, b]], color, tile, base)
    this.face([[l, y, b], [l, y, f], [l, t, f], [l, t, b]], color, tile, base)
    this.floor(x, z, w, d, t, color, tile)
    if (y > 0.05) this.face([[l, y, b], [r, y, b], [r, y, f], [l, y, f]], color, tile)
  }

  block(x: number, z: number, w: number, d: number) {
    const [cx, , cz] = this.point([x, 0, z])
    const block = { x: cx, z: cz, w: w * this.scale, d: d * this.scale, axis: { sin: this.sin, cos: this.cos } }
    this.city.blocks.push(block)
    return block
  }

  shade(x: number, z: number, w: number, d: number, height: number, alpha = 0.35) {
    const l = x - w / 2, r = x + w / 2, f = z + d / 2, b = z - d / 2
    const corners = [[l, f], [r, f], [r, b], [l, b]].map(([cx, cz]) => this.point([cx!, 0.034, cz!]))
    const shadows = this.city.shadows(this.x, this.z)
    for (const [i, a] of corners.entries()) {
      const v = corners[(i + 1) % 4]!
      const dx = v[0] - a[0], dz = v[2] - a[2]
      const reach = Math.min(21, height)
      const cast = !this.city.evening && !this.city.rain && (.7 * dz + .45 * dx < 0) ? reach : 0
      const edge = Math.min(1, 0.25 + height / 3) / Math.hypot(dx, dz)
      const extend = ([px, py, pz]: Point): Point => [px - dz * edge + 0.7 * cast, py, pz + dx * edge - 0.45 * cast]
      shadows.face([a, v, extend(v), extend(a)], 0x28223d, 1, 1, 'white', [alpha, alpha, cast ? alpha * 0.7 : 0, cast ? alpha * 0.7 : 0])
    }
  }

  solid(x: number, z: number, w: number, d: number, h: number, color: number) {
    const block = this.block(x, z, w, d)
    this.city.rain?.mark(block, h, color)
    this.box(x, 0, z, w, h, d, color, 0.62)
    this.shade(x, z, w, d, h)
  }

  crown(x: number, y: number, z: number, w: number, h: number, d: number, color: number, sides = 6) {
    const ring = Array.from({ length: sides }, (_, i): Point => {
      const a = i * Math.PI * 2 / sides
      return [x + w * Math.cos(a), y + h * (this.random() - 0.5) * 0.45, z + d * Math.sin(a)]
    })
    for (const [i, a] of ring.entries()) {
      const b = ring[(i + 1) % sides]!
      this.face([b, a, [x - w * 0.1, y + h, z]], color)
      this.face([a, b, [x, y - h, z]], color, 'white', 0.78)
    }
  }

  pool(x: number, z: number, rx: number, rz: number, opacity: number, rise = 0) {
    const [cx, y, cz] = this.point([x, 0.035, z])
    this.fade([cx + 0.7 * rise, y, cz - 0.45 * rise], [rx, 0, 0], [0, 0, rz], opacity, 0x241c36)
  }

  glow(x: number, z: number, rx: number, rz: number, opacity: number) {
    this.fade(this.point([x, 0.036, z]), [this.cos * rx, 0, -this.sin * rx], [this.sin * rz, 0, this.cos * rz], opacity, amber)
  }

  halo(x: number, y: number, z: number) {
    const center = this.point([x, y, z])
    this.fade(center, [1.47, 0, 0], [0, 1.05, 0], 0.4, amber, 4)
    this.fade(center, [0, 0, 1.47], [0, 1.05, 0], 0.4, amber, 4)
  }

  private fade(center: Point, u: Point, v: Point, opacity: number, color: number, sides = 8) {
    const rim = (i: number): Point => {
      const a = Math.cos(i * 2 * Math.PI / sides), b = Math.sin(i * 2 * Math.PI / sides)
      return [center[0] + a * u[0] + b * v[0], center[1] + a * u[1] + b * v[1], center[2] + a * u[2] + b * v[2]]
    }
    const shadows = this.city.shadows(center[0], center[2])
    for (let i = 0; i < sides; i++) shadows.face([center, rim(i), rim(i + 1)], color, 1, 1, 'white', [opacity, 0, 0])
  }
}
