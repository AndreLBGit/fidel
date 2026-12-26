import * as T from 'three'
import { makeCity } from './city'
import { makePast } from './past'
import { makePerson } from './people'
import { makeTraffic, makeTrain } from './traffic'
import { coats } from './journey'
import { angle, objective, streets, type Block, type Spot } from './navigation'
import { distance, type Era, type Point } from './stories'
import type { View } from './view'

function release(root: T.Object3D) {
  const resources = new Set<T.Material | T.BufferGeometry | T.Texture>()
  root.traverse(obj => {
    if (obj instanceof T.InstancedMesh) obj.dispose()
    if (obj instanceof T.SkinnedMesh) obj.skeleton.dispose()
    if (!(obj instanceof T.Mesh || obj instanceof T.Line || obj instanceof T.Points || obj instanceof T.Sprite)) return
    if (!(obj instanceof T.Sprite)) resources.add(obj.geometry)
    for (const material of Array.isArray(obj.material) ? obj.material : [obj.material]) {
      resources.add(material)
      for (const input of Object.values(material)) if (input instanceof T.Texture) resources.add(input)
    }
  })
  resources.forEach(resource => resource.dispose())
  root.removeFromParent()
}

function atmosphere(era: Era) {
  const warm = era === 'adwa'
  const sky = new T.Mesh(new T.SphereGeometry(550, 40, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: {
      high: { value: new T.Color(warm ? '#75a8d3' : '#318ed0') },
      low: { value: new T.Color(warm ? '#ffdaac' : '#ffefd7') },
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 high;
      uniform vec3 low;
      float hash(vec2 v) {
        return fract(sin(dot(v, vec2(27.17,85.21))) * 15731.743);
      }
      float noise(vec2 v) {
        vec2 i=floor(v), d=fract(v);
        d=d*d*(3.-2.*d);
        return mix(mix(hash(i),hash(i+vec2(1,0)),d.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),d.x),d.y);
      }
      void main() {
        vec3 n=normalize(ray);
        float h=max(0.,n.y);
        vec3 col=mix(low,high,smoothstep(-.08,.57,h));
        vec2 cloud=n.xz/(h+.12)*2.5;
        float shape=noise(cloud)*.63 + noise(cloud*2.2)*.28 + noise(cloud*5.3)*.09;
        float rim=smoothstep(.52,.76,shape)*smoothstep(.02,.32,h);
        col=mix(col,vec3(1.,.98,.93),rim*.78);
        float sun=max(0.,dot(n,normalize(vec3(-.83,.53,.29))));
        col+=vec3(1.,.74,.38)*(.26*pow(sun,14.)+.6*pow(sun,150.)+3.*smoothstep(.998,.999,sun));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  sky.renderOrder = -10
  return sky
}

function badge(site: Spot) {
  const group = new T.Group()
  const radio = site.kind !== 'talk'
  const color = radio ? '#53e3ee' : '#ffcf50'
  const lamp = new T.MeshBasicMaterial({ color })
  const dim = new T.MeshBasicMaterial({ color: '#143845' })
  const diamond = new T.Mesh(new T.OctahedronGeometry(.22), lamp)
  diamond.scale.y = 1.33
  group.add(diamond)
  const surround = new T.Mesh(new T.TorusGeometry(.345, .035, 6, 4), dim)
  group.add(surround)
  group.position.set(site.x, radio ? 1.93 : 2.5, site.z)
  return { group, lamp, height: group.position.y, color }
}

function radioPost() {
  const post = new T.Group()
  const wood = new T.MeshStandardMaterial({ color: '#823d27' })
  const brass = new T.MeshStandardMaterial({ color: '#e9ad54', metalness: .35 })
  const dark = new T.MeshStandardMaterial({ color: '#283939' })
  const glass = new T.MeshBasicMaterial({ color: '#69ecff' })
  function box(x: number, y: number, z: number, w: number, h: number, d: number, mat: T.Material) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
    mesh.position.set(x, y, z)
    post.add(mesh)
  }
  box(0,.42,0,.48,.84,.45,dark)
  box(0,.88,0,.88,.08,.6,brass)
  box(0,1.13,0,.76,.47,.35,wood)
  for (const side of [-1, 1]) {
    box(0,1.13,side*.18,.67,.36,.02,brass)
    box(.17,1.19,side*.2,.27,.1,.02,glass)
    for (let i=0; i<7; i++) box(-.29 + .044*i,1.13,side*.2,.024,.29,.023,dark)
    for (const x of [.1,.23]) {
      const dial = new T.Mesh(new T.CylinderGeometry(.05,.05,.05,10),dark)
      dial.position.set(x,1.03,side*.21)
      dial.rotation.x = Math.PI / 2
      post.add(dial)
    }
  }
  const band = new T.Mesh(new T.TorusGeometry(.84,.036,5,48),glass)
  band.rotation.x = Math.PI / 2
  band.position.y = .09
  post.add(band)
  return post
}

function cameraDistance(body: Point, sin: number, cos: number, target: number, blocks: Block[]) {
  for (const b of blocks) {
    const dx = b.x - body.x, dz = b.z - body.z
    const x = b.w / 2 + .22, z = b.d / 2 + .22
    if (Math.abs(dx) > x + target || Math.abs(dz) > z + target) continue
    const invX = 1 / (-sin || 1e-8), invZ = 1 / (cos || 1e-8)
    const a = (dx - x) * invX, b1 = (dx + x) * invX
    const c = (dz - z) * invZ, d = (dz + z) * invZ
    const near = Math.max(Math.min(a, b1), Math.min(c, d))
    const far = Math.min(Math.max(a, b1), Math.max(c, d))
    if (near > 0 && near < far) target = Math.min(target, near)
  }
  return Math.max(.6, target)
}

export function makeStreet(canvas: HTMLCanvasElement, era: Era, sites: Spot[], reduced: boolean): View {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
  if (!gl) throw new Error('Street view requires WebGL 2')
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: false })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(57, 1, .065, 700)
  const sky = atmosphere(era)
  const city = era === 'today' ? makeCity() : null
  const past = era !== 'today' ? makePast(era) : null
  const terrain = city ?? past!
  const traffic = city ? makeTraffic() : null
  const train = city ? makeTrain() : null
  if (traffic && train) {
    scene.add(traffic.root, train.root)
    train.root.position.set(0, 8.52, -1.55)
  }
  scene.fog = new T.Fog(era === 'adwa' ? '#f8d9b6' : '#d1e3ea', city ? 62 : 42, city ? 258 : 180)
  const sun = new T.DirectionalLight('#fff2d4', 2.05)
  sun.position.set(-70, 100, 45)
  const bounce = new T.HemisphereLight('#fff9ef', '#c0ac9c', 1.73)
  scene.add(sky, terrain.root, sun, bounce)
  const cast = sites.flatMap(site => {
    if (site.kind !== 'talk' || site.seed === undefined) return []
    const actor = makePerson(site.seed, 'walk')
    actor.root.position.set(site.x, .045, site.z)
    scene.add(actor.root)
    return [{ actor, site }]
  })
  const pins = new Map<string, ReturnType<typeof badge>>()
  const bystanders = {
    today: [], adwa: [[-5,7], [5.2,9], [-6,1], [4.8,-10]],
    assembly: [[-6.5,5], [6.5,5], [-5.2,-4], [5.2,-4]], aksum: [[-6,7], [4.9,-3], [-5,-10], [4.8,-15]],
  }[era]
  const passers = Array.from({ length: city ? 28 : bystanders.length }, (_, i) => {
    const person = makePerson(era === 'adwa' ? [11, 13, 14, 15, 16][i]! : 18 + i, 'walk')
    const root = person.root
    scene.add(root)
    const road = streets[(i * 3 + 2) % 5]!
    const side = i % 2 === 0 ? -1 : 1
    root.rotation.y = side > 0 ? 0 : Math.PI
    return { person, root, road, side }
  })
  let width = 0, height = 0
  let rider: ReturnType<typeof makePerson> | undefined
  let appearance = ''
  const focus = new T.Vector3()
  let glDisposed = false

  return {
    blocks: terrain.blocks, vehicles: traffic?.vehicles,
    draw(s, body, places, time, heading) {
      if (glDisposed) return
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      if (width !== w || height !== h) {
        width = w
        height = h
        const ratio = Math.min(devicePixelRatio, 1.8, Math.sqrt(1_800_000 / (w * h)))
        renderer.setPixelRatio(ratio)
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.fov = w < h ? 68 : 55
        camera.updateProjectionMatrix()
      }
      const look = s.mode + s.jacket
      if (!rider || look !== appearance) {
        if (rider) release(rider.root)
        rider = makePerson(0, s.mode, coats[s.jacket])
        scene.add(rider.root)
        appearance = look
      }
      rider.root.position.set(body.x, .05, body.z)
      rider.root.rotation.y = -body.heading
      rider.animate(time, body.speed, body.turn)
      const sin = Math.sin(heading), cos = Math.cos(heading)
      const ride = s.mode !== 'walk'
      const desired = ride ? 5.2 : 3.9
      const span = cameraDistance(body, sin, cos, desired, terrain.blocks)
      camera.position.set(body.x - sin * span, (ride ? 2.55 : 2.23) + Math.max(0, 2 - span) * .46, body.z + cos * span)
      const tilt = era === 'aksum' ? Math.max(0, Math.min(1, (17 - body.z) / 22)) : 0
      focus.set(body.x + sin * 4, 1.23 + tilt * 3.95, body.z - cos * 4)
      camera.lookAt(focus)
      sky.position.copy(camera.position)

      for (const { actor, site } of cast) {
        actor.root.visible = distance(body, site) < 90
        if (!actor.root.visible) continue
        actor.root.rotation.y = -angle(site, body)
        actor.animate(reduced ? 0 : time + site.x, 0, 0)
      }
      const target = objective(s, places)
      for (const site of places) {
        let pin = pins.get(site.id)
        if (!pin) {
          pin = badge(site)
          scene.add(pin.group)
          pins.set(site.id, pin)
          if (site.kind === 'tune' || site.kind === 'return') {
            const post = radioPost()
            post.position.set(site.x, .03, site.z + (site.kind === 'return' ? 1.8 : 0))
            scene.add(post)
          }
        }
        const dist = distance(site, body)
        pin.group.visible = dist <= 60 && dist > .55
        if (!pin.group.visible) continue
        pin.group.position.y = pin.height + (reduced ? 0 : .075 * Math.sin(time * 2.4))
        pin.group.quaternion.copy(camera.quaternion)
        pin.group.scale.setScalar((site === target ? 1.16 : .85) * Math.max(1, dist / 16))
        pin.lamp.color.set(site.done ? '#a4dfa4' : pin.color)
      }

      const t = reduced ? 0 : time
      passers.forEach(({ person, root, road, side }, i) => {
        if (city) {
          const travel = ((i * 71 + t * (1.1 + i % 4 * .13)) % 474 - 237) * -side
          if (i % 3 === 1) {
            root.position.set(travel, .04, road + side * 8.8)
            root.rotation.y = side * Math.PI / 2
          } else root.position.set(road + side * 8.9, .04, travel)
        } else {
          root.position.set(bystanders[i]![0]!, .04, bystanders[i]![1]!)
          root.rotation.y = -angle(root.position, { x: 0, z: -12 })
        }
        root.visible = distance(root.position, body) < 54
        if (root.visible) person.animate(t + i, city && !reduced ? 1.2 : 0, 0)
      })
      traffic?.animate(t, body)
      train?.animate(t)
      past?.animate(time, s.done.includes(era))
      renderer.render(scene, camera)
    },
    dispose() {
      glDisposed = true
      release(scene)
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
