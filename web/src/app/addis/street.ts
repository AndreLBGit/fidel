import * as T from 'three'
import { makeCity } from './city'
import { makeGreeting, gestureFor } from './greeting'
import { stageWitness } from './replay-actors'
import { makePast } from './past'
import { makePerson } from './people'
import { makeTraffic, makeTrain } from './traffic'
import { coats } from './journey'
import { makeSidewalks, walkerCount } from './sidewalks'
import { angle, objective, type Spot } from './navigation'
import { distance, type Era } from './stories'
import { broadcastCamera, followCamera, photoCamera, speakerCamera } from './camera'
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

function atmosphere(era: Era, evening: boolean) {
  const warm = era === 'adwa'
  const sky = new T.Mesh(new T.SphereGeometry(550, 40, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    defines: evening ? { EVENING: 1 } : {},
    uniforms: {
      high: { value: new T.Color(evening ? '#182450' : warm ? '#75a8d3' : '#318ed0') },
      low: { value: new T.Color(evening ? '#e18c80' : warm ? '#ffdaac' : '#ffefd7') },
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
        #ifdef EVENING
          float sun=max(0.,dot(n,normalize(vec3(-.14,.165,-1.))));
          vec3 dusk=mix(low,vec3(.145,.116,.305),smoothstep(-.04,.24,h));
          col=mix(dusk,high,smoothstep(.15,.58,h));
          vec3 cloudLight=mix(vec3(.14,.1,.23),vec3(1.,.38,.18),pow(sun,5.));
          col=mix(col,cloudLight,rim*.63);
          col+=vec3(1.,.38,.1)*(.33*pow(sun,22.)+.54*pow(sun,165.)+2.8*smoothstep(.9992,.99945,sun));
          vec2 star=n.xz/(h+.2)*133.;
          float core=1.-smoothstep(.018,.13,length(fract(star)-.5));
          col+=core*step(.992,hash(floor(star)))*smoothstep(.3,.86,h)*.46;
        #else
          col=mix(col,vec3(1.,.98,.93),rim*.78);
          float sun=max(0.,dot(n,normalize(vec3(-.83,.53,.29))));
          col+=vec3(1.,.74,.38)*(.26*pow(sun,14.)+.6*pow(sun,150.)+3.*smoothstep(.998,.999,sun));
        #endif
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
  const color = site.kind === 'clue' ? '#dfb1ff' : radio ? '#53e3ee' : '#ffcf50'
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

export function makeStreet(canvas: HTMLCanvasElement, era: Era, sites: Spot[], reduced: boolean, evening = false): View {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
  if (!gl) throw new Error('Street view requires WebGL 2')
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: false })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(57, 1, .065, 700)
  const sky = atmosphere(era, evening)
  const city = era === 'today' ? makeCity(evening) : null
  const past = era !== 'today' ? makePast(era) : null
  const terrain = city ?? past!
  const traffic = city ? makeTraffic() : null
  const train = city ? makeTrain() : null
  if (traffic && train) {
    scene.add(traffic.root, train.root)
    train.root.position.set(0, 8.52, -1.55)
  }
  const haze = evening ? '#a47b93' : era === 'adwa' ? '#f8d9b6' : '#d1e3ea'
  scene.fog = new T.Fog(haze, evening ? 38 : city ? 62 : 42, city ? 258 : 180)
  const sun = evening ? new T.DirectionalLight('#ffad72', 1.7) : new T.DirectionalLight('#fff2d4', 2.05)
  const shade = new T.Mesh(new T.PlaneGeometry(32, 32).rotateX(-Math.PI / 2),
    new T.ShadowMaterial({ color: '#1c2039', opacity: era === 'assembly' ? .29 : .47, depthWrite: false }))
  shade.receiveShadow = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.radius = 2
  sun.shadow.bias = -.00012
  const bounce = evening ? new T.HemisphereLight('#b0c9ff', '#b9839c', 1.32)
    : new T.HemisphereLight('#fff9ef', '#c0ac9c', 1.73)
  const glow = evening ? new T.PointLight('#ffcf94', 6.5, 8) : null
  if (glow) scene.add(glow)
  scene.add(sky, terrain.root, sun, sun.target, shade, bounce)
  const cast = new Map<string, { actor: ReturnType<typeof makePerson>; greetAt: number | null }>()
  for (const site of sites) {
    if (site.kind !== 'talk' || site.seed === undefined) continue
    const actor = makePerson(site.seed, 'walk')
    scene.add(actor.root)
    cast.set(site.id, { actor, greetAt: null })
  }
  const greeting = makeGreeting()
  scene.add(greeting.balloon)
  const pins = new Map<string, ReturnType<typeof badge>>()
  const bystanders = {
    today: [], adwa: [[-5,7], [5.2,9], [-6,1], [4.8,-10]],
    gondar: [[-5,6], [5,6], [-4,-10], [4,-10]],
    assembly: [[-6.5,5], [6.5,5], [-5.2,-4], [5.2,-4]], aksum: [[-6,7], [4.9,-3], [-5,-10], [4.8,-15]],
  }[era]
  const sidewalks = city ? makeSidewalks() : undefined
  const passers = Array.from({ length: city ? walkerCount : bystanders.length }, (_, i) => {
    const person = makePerson(era === 'adwa' || era === 'gondar' ? [11, 13, 14, 15][i]! : 18 + i, 'walk')
    scene.add(person.root)
    return person
  })
  let width = 0, height = 0
  let rider: ReturnType<typeof makePerson> | undefined
  let appearance = ''
  const track = followCamera(camera, terrain.blocks, era, reduced)
  let glDisposed = false

  return {
    blocks: terrain.blocks, vehicles: traffic?.vehicles,
    draw(s, body, places, time, heading, replay, lens, shot) {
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
      const look = [s.mode, s.jacket, s.style ?? 0].join()
      if (!rider || look !== appearance) {
        if (rider) release(rider.root)
        rider = makePerson(0, s.mode, coats[s.jacket], s.style)
        scene.add(rider.root)
        appearance = look
      }
      rider.root.position.set(body.x, .05, body.z)
      shade.position.set(body.x, .04, body.z)
      sun.target.position.copy(shade.position)
      if (glow) {
        sun.position.set(body.x - 6, 18, body.z - 32)
        glow.position.set(body.x - Math.sin(heading) * 1.4, 3, body.z + Math.cos(heading) * 1.4)
      } else sun.position.set(body.x - 21, 30, body.z + 13.5)
      rider.root.rotation.y = -body.heading
      rider.animate(reduced && !body.speed ? 0 : time, body.speed, body.turn)
      rider.root.visible = !shot && replay === undefined && (!lens || lens.portrait)
      shade.visible = rider.root.visible
      if (!shot && camera.view?.enabled) camera.clearViewOffset()
      if (camera.zoom !== (lens?.zoom ?? 1)) {
        camera.zoom = lens?.zoom ?? 1
        camera.updateProjectionMatrix()
      }
      if (shot) speakerCamera(camera, body, shot.speaker, terrain.blocks, w, h)
      else if (lens) photoCamera(camera, body, terrain.blocks, lens)
      else if (replay !== undefined && era !== 'today') broadcastCamera(camera, era, replay)
      else track(body, heading, s.mode, places, time)
      sky.position.copy(camera.position)

      greeting.balloon.visible = false
      let speaking: string | undefined
      for (const site of places) {
        const member = cast.get(site.id)
        if (!member) continue
        const { actor } = member
        if (shot && shot.speaker.id === site.id) {
          actor.root.position.set(shot.speaker.x, .045, shot.speaker.z)
          actor.root.visible = true
          actor.root.rotation.y = -angle(shot.speaker, camera.position)
          actor.animate(reduced ? 0 : time + shot.gesture.elapsed, 0, 0, reduced ? undefined : shot.gesture)
          if (glow) glow.position.set(camera.position.x, 2.2, camera.position.z)
          continue
        }
        actor.root.position.set(site.x, .045, site.z)
        const dist = distance(body, site)
        if (dist > 12) member.greetAt = null
        actor.root.visible = replay === undefined && dist < 90
        if (!actor.root.visible) continue
        actor.root.rotation.y = -angle(site, body)
        const kind = gestureFor(s.bonds[site.id] ?? 0)
        if (dist < 7) {
          if (glow) {
            const blend = .58 * (1 - T.MathUtils.smoothstep(dist, 3, 7))
            glow.position.x += (site.x - glow.position.x) * blend
            glow.position.z += (site.z - glow.position.z) * blend
            glow.position.y -= blend
          }
          member.greetAt ??= time
          const phrase = kind === 'welcome' ? s.greeting ?? 1 : kind === 'nod' ? 4 : 1
          if (!shot && !lens && greeting.show(camera, site, phrase, s.hints, w, h, site.name)) speaking = site.id
        }
        const gesture = reduced || member.greetAt === null ? undefined : { kind, elapsed: time - member.greetAt }
        actor.animate(reduced ? 0 : time + site.x, 0, 0, gesture)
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
        pin.group.visible = !shot && !lens && replay === undefined && site.id !== speaking && dist <= 60 && dist > .55
        if (!pin.group.visible) continue
        pin.group.position.set(site.x, pin.height + (reduced ? 0 : .075 * Math.sin(time * 2.4)), site.z)
        pin.group.quaternion.copy(camera.quaternion)
        pin.group.scale.setScalar((site === target ? 1.16 : .85) * Math.max(1, dist / 16))
        pin.lamp.color.set(site.done ? '#a4dfa4' : pin.color)
      }

      const t = reduced ? 0 : time
      const walkers = sidewalks?.(t, body, places, camera.position)
      passers.forEach((person, i) => {
        const { root } = person
        if (replay !== undefined && era !== 'today') {
          const witness = stageWitness(era, i, replay)
          root.visible = true
          root.position.set(witness.x, .04, witness.z)
          root.rotation.y = -witness.heading
          person.animate(t + replay + i, witness.speed, 0, witness.gesture)
          return
        }
        const walker = walkers?.[i]
        if (walker) {
          root.position.set(walker.x, .04, walker.z)
          root.rotation.y = -walker.heading
        } else if (walkers) {
          root.visible = false
          return
        } else {
          root.position.set(bystanders[i]![0]!, .04, bystanders[i]![1]!)
          root.rotation.y = -angle(root.position, { x: 0, z: -12 })
        }
        root.visible = !shot || distance(root.position, shot.speaker) > 4
        if (root.visible) person.animate(t + i, walker?.speed ?? 0, 0)
      })
      traffic?.animate(t, body, camera.position)
      train?.animate(t)
      if (walkers && !shot && !lens && !reduced && !speaking && s.done.length && !s.relay?.active && Math.abs(body.speed) <= 8) {
        greeting.overhear(camera, walkers, body, places, s.done, s.hints, w, h, time)
      }
      past?.animate(reduced ? 0 : time + (replay ?? 0), s.done.includes(era), replay ?? (reduced && s.done.includes(era) ? 5 : undefined))
      renderer.render(scene, camera)
    },
    dispose() {
      glDisposed = true
      release(scene)
      sun.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
