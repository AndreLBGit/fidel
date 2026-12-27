import * as T from 'three'
import { extent, inside, type Block } from './footprints'
import { uv } from './city-atlas'
import { renderOrder, type Detail } from './render-budget'

const size = 512
const span = 832
const metres = span / size

function wetAsphalt() {
  let seed = 12307
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const side = 256
  const layer = (n: number) => {
    const points = Float32Array.from({ length: n * n }, random)
    const at = (i: number, j: number) => points[i % n + j % n * n]!
    return (x: number, y: number) => {
      const u = x * n / side, v = y * n / side, i = Math.floor(u), j = Math.floor(v)
      const dx = T.MathUtils.smoothstep(u - i, 0, 1), dy = T.MathUtils.smoothstep(v - j, 0, 1)
      return T.MathUtils.lerp(T.MathUtils.lerp(at(i, j), at(i + 1, j), dx),
        T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), dx), dy)
    }
  }
  const broad = layer(12), small = layer(64)
  const data = new Uint8Array(side * side * 2)
  for (let y = 0, i = 0; y < side; y++) for (let x = 0; x < side; x++) {
    data[i++] = Math.round(190 * (broad(x, y) + .32 * small(x, y)))
    data[i++] = random() * 256
  }
  const tile = new T.DataTexture(data, side, side, T.RGFormat)
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.minFilter = tile.magFilter = T.LinearFilter
  tile.needsUpdate = true
  return tile
}

export class RainSurface {
  private puddles = wetAsphalt()
  private data = new Uint8Array(size * size * 4)
  private buildings = new T.DataTexture(this.data, size, size)
  readonly clock = { value: 0 }
  readonly coarse = { value: false }

  constructor(private readonly evening: boolean) {
    this.buildings.minFilter = this.buildings.magFilter = T.LinearFilter
    this.buildings.needsUpdate = true
  }

  mark(b: Block, height: number, paint: number) {
    if (height < 1.4 || b.w + b.d < 1) return
    const { w, d } = extent(b)
    const lower = (x: number) => Math.max(0, Math.floor(size / 2 + x / metres))
    const upper = (x: number) => Math.min(size - 1, Math.ceil(size / 2 + x / metres))
    const r = upper(b.x + w / 2), t = upper(b.z + d / 2)
    for (let z = lower(b.z - d / 2); z <= t; z++) for (let x = lower(b.x - w / 2); x <= r; x++) {
      if (!inside((x + .5 - size / 2) * metres, (z + .5 - size / 2) * metres, b, 0)) continue
      const offset = (z * size + x) * 4
      const level = Math.min(255, Math.round(height * 3))
      if (this.data[offset + 3]! >= level) continue
      this.data[offset] = paint >> 16
      this.data[offset + 1] = (paint >> 8) & 255
      this.data[offset + 2] = paint & 255
      this.data[offset + 3] = level
    }
  }

  dispose() { this.buildings.dispose(); this.puddles.dispose() }

  install(shader: Parameters<T.MeshBasicMaterial['onBeforeCompile']>[0]) {
    shader.uniforms.rainBlocks = { value: this.buildings }
    shader.uniforms.puddles = { value: this.puddles }
    shader.uniforms.rainTime = this.clock
    shader.uniforms.coarseRain = this.coarse
    const road = (['asphalt', 'cycle', 'bikeLane', 'pavers'] as const).map(tile => {
      const [l, b, r, t] = uv(tile)
      return '(uv.x >= ' + (l - .0001) + ' && uv.x <= ' + (r + .0001) +
        ' && uv.y >= ' + (b - .0001) + ' && uv.y <= ' + (t + .0001) + ')'
    }).join(' || ')
    shader.vertexShader = 'varying vec4 wetPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nwetPosition = vec4(position, (' + road + ') ? 1. : 0.);')
    shader.fragmentShader = `
      varying vec4 wetPosition;
      uniform sampler2D rainBlocks;
      uniform sampler2D puddles;
      uniform float rainTime;
      uniform bool coarseRain;
      float randomRain(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      vec3 reflection(vec3 delta, vec2 pos, float ripples) {
        vec3 ray = normalize(vec3(delta.x, abs(delta.y), delta.z));
        vec3 col = ${this.evening ? 'vec3(.27, .18, .27)' : 'vec3(.48, .61, .74)'};
        for (int i = 4; i > 0; i--) {
          if (coarseRain && (i == 1 || i == 4)) continue;
          float d = float(i) * float(i + 1) * 1.8;
          vec2 sampleAt = pos + ray.xz * d + vec2(-ray.z, ray.x) * ripples * .3;
          vec4 block = texture2D(rainBlocks, sampleAt / ${span}.0 + .5);
          float visible = smoothstep(.1, 2.4, block.a * 85. - ray.y * d);
          vec3 surface = block.rgb * block.rgb * ${this.evening ? '.16' : '.33'};
          float windows = smoothstep(.55, .78, fract(ray.y * d * .29)) * step(.28, fract((sampleAt.x + sampleAt.y) * .6));
          surface += windows * ${this.evening ? 'vec3(.52, .27, .07)' : 'vec3(.05, .06, .08)'};
          col = mix(col, surface, visible);
        }
        return col;
      }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        diffuseColor.rgb *= vec3(.67, .76, .87);
        if (wetPosition.w > .5) {
          vec3 delta = wetPosition.xyz - cameraPosition;
          float range = dot(delta, delta);
          diffuseColor.rgb *= .61;
          if (range < 6400.) {
            vec2 p = wetPosition.xz;
            vec2 pools = texture2D(puddles, p / 25.6).rg;
            float water = pools.r * 1.3421;
            float grain = pools.g - .5;
            float puddle = smoothstep(.54, .79, water + grain * .08);
            float fresnel = 1. - min(1., abs(delta.y) * inversesqrt(max(.01, range)));
            vec3 bounced = reflection(delta, p, grain + water);
            float fade = (1. - smoothstep(3600., 6400., range));
            float shine = (.037 + .25 * puddle) * (.46 + .54 * fresnel) * fade;
            diffuseColor.rgb = mix(diffuseColor.rgb, bounced, shine);
            if (range < (coarseRain ? 100. : 361.) && rainTime > 0.) {
              vec2 cell = p * 1.63;
              float seed = randomRain(floor(cell));
              vec2 center = vec2(.28) + .44 * vec2(seed, fract(45. * seed));
              float age = fract(rainTime * 1.76 + seed * 7.);
              float ring = abs(length(fract(cell) - center) - age * .29);
              float ripple = 1. - smoothstep(0., .026, ring);
              diffuseColor.rgb += ripple * (1. - age) * step(.63, seed) * (.04 + .17 * puddle) * (1. - range / 361.);
            }
          }
        }`)
  }
}

export function shower() {
  let seed = 771
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const positions: number[] = [], tails: number[] = []
  for (let i = 0; i < 2100; i++) {
    const x = random() * 26, y = random() * 18, z = random() * 26
    positions.push(x, y, z, x, y, z)
    tails.push(0, .18 + random() * .19)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('tail', new T.Float32BufferAttribute(tails, 1))
  const clock = { value: 0 }
  const drops = new T.LineSegments(geometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { clock },
    vertexShader: `
      uniform float clock;
      attribute float tail;
      varying float fade;
      void main() {
        vec3 span = vec3(26., 18., 26.);
        vec3 fall = vec3(.96, -8.6, -.43);
        vec3 rel = mod(position + fall * clock - cameraPosition + span * .5, span) - span * .5;
        float d = length(rel);
        fade = (.34 - .75 * tail) * smoothstep(.8, 2.1, d) * (1. - smoothstep(8., 12.8, d));
        vec3 p = cameraPosition + rel - fall * tail * .116;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: `
      varying float fade;
      void main() { gl_FragColor = vec4(.82, .94, 1., fade); }
    `,
  }))
  drops.frustumCulled = false
  drops.renderOrder = renderOrder.rain
  return {
    drops,
    update(time: number, detail: Detail) {
      clock.value = time
      geometry.setDrawRange(0, detail.pixels < 600000 ? 2480 : positions.length / 3)
    },
  }
}
