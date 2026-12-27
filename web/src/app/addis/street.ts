import * as T from 'three'
import { groundAt, heightAt, slope } from './terrain'
import { streetAt } from './city-plan'
import { pixelRatio, renderBudget, renderOrder, type Detail } from './render-budget'
import { clubCourse } from './club-course'
import { makeTrace } from './street-trace'
import { shower } from './rain'
import { makeCity } from './city'
import { makeGreeting, gestureFor } from './greeting'
import { stageWitness } from './replay-actors'
import { makePast } from './past'
import { makePerson } from './people'
import { makeTraffic, makeTrain } from './traffic'
import { onPlatform } from './railway'
import { coats } from './journey'
import { makeSidewalks, vendorSlots, walkerCount } from './sidewalks'
import { angle, objective, reach, type Spot } from './navigation'
import { distance, type Era } from './stories'
import { broadcastCamera, followCamera, landmarkCamera, photoCamera, speakerCamera, trainCamera } from './camera'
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

function atmosphere(era: Era, evening: boolean, wet: boolean) {
  const warm = era === 'adwa'
  const sky = new T.Mesh(new T.SphereGeometry(550, 40, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    defines: { ...(evening && { EVENING: 1 }), ...(wet && { KIREMT: 1 }) },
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
        #ifdef KIREMT
          #ifdef EVENING
            col = mix(vec3(.36, .21, .24), vec3(.036, .055, .136), smoothstep(-.04, .4, h));
          #else
            col = mix(vec3(.65, .77, .82), vec3(.14, .26, .38), smoothstep(-.03, .48, h));
          #endif
          col *= .48 + smoothstep(.17, .76, shape) * .65;
        #elif defined(EVENING)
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
  sky.renderOrder = renderOrder.sky
  return sky
}

function trialArch() {
  const group = new T.Group()
  const gold = new T.MeshBasicMaterial({ color: 0xffce47, toneMapped: false })
  const dark = new T.MeshBasicMaterial({ color: 0x163d38, toneMapped: false })
  group.add(new T.Mesh(new T.TorusGeometry(5.46, .17, 6, 32, Math.PI), dark))
  group.add(new T.Mesh(new T.TorusGeometry(5.29, .12, 6, 32, Math.PI), gold))
  const ring = new T.Mesh(new T.RingGeometry(5.1, 5.57, 48), gold)
  ring.rotation.x = -Math.PI / 2
  group.add(ring)
  const bar = new T.BoxGeometry(.27, 1.18, .26)
  for (const sign of [-1, 1]) {
    const arrow = new T.Mesh(bar, gold)
    arrow.position.set(.34 * sign, 4.12, 0)
    arrow.rotation.z = -sign * .73
    group.add(arrow)
  }
  return group
}

function badge(site: Spot) {
  const group = new T.Group()
  const radio = site.seed === undefined
  const color = site.kind === 'waypoint' ? '#ff9870' : site.kind === 'clue' || site.kind === 'place' ? '#dfb1ff' : radio ? '#53e3ee' : '#ffcf50'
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

export function makeStreet(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, era: Era, sites: Spot[], reduced: boolean, evening = false, rain = false): View {
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: false, alpha: false })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(57, 1, .065, 700)
  const wet = rain && era === 'today'
  const sky = atmosphere(era, evening, wet)
  const city = era === 'today' ? makeCity(evening, wet) : null
  const falling = wet && !reduced ? shower() : undefined
  if (falling) scene.add(falling.drops)
  const past = era !== 'today' ? makePast(era) : null
  const terrain = city ?? past!
  const traffic = city ? makeTraffic() : null
  const railcars = city ? [makeTrain('green'), makeTrain('blue')] : []
  if (traffic) scene.add(traffic.root)
  for (const train of railcars) {
    scene.add(train.root)
    train.root.position.y = 8.52
  }
  const haze = evening ? '#a47b93' : era === 'adwa' ? '#f8d9b6' : '#d1e3ea'
  scene.fog = wet ? new T.Fog(evening ? '#735c75' : '#adc4cf', 26, 168)
    : new T.Fog(haze, evening ? 38 : city ? 62 : 42, city ? 258 : 180)
  const sun = evening ? new T.DirectionalLight('#ffad72', 1.7) : new T.DirectionalLight('#fff2d4', 2.05)
  const shade = new T.Mesh(new T.PlaneGeometry(32, 32, city ? 24 : 1, city ? 24 : 1).rotateX(-Math.PI / 2),
    new T.ShadowMaterial({ color: '#1c2039', opacity: era === 'assembly' ? .29 : .47, depthWrite: false }))
  shade.receiveShadow = true
  const ground = city ? groundAt : () => 0
  const surface = shade.geometry.getAttribute('position')
  function shadowSurface(x: number, z: number, height: number) {
    if (city && (x !== shade.position.x || z !== shade.position.z)) {
      for (let i = 0; i < surface.count; i++) {
        surface.setY(i, heightAt(x + surface.getX(i), z + surface.getZ(i)) - height)
      }
      surface.needsUpdate = true
    }
    shade.position.set(x, height + .04, z)
  }
  if (wet) {
    sun.intensity *= .56
    shade.material.opacity *= .43
  }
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
  const fill = wet && !evening ? new T.DirectionalLight('#ffe2be', 0) : null
  if (fill) scene.add(fill, fill.target)
  if (glow) scene.add(glow)
  scene.add(sky, terrain.root, sun, sun.target, shade, bounce)
  const cast = new Map<string, { actor: ReturnType<typeof makePerson>; greetAt: number | null }>()
  function resident(site: Spot) {
    const existing = cast.get(site.id)
    if (existing || site.seed === undefined) return existing
    const actor = makePerson(site.seed, site.chair ? 'chair' : 'walk', undefined, 0, wet)
    actor.root.visible = false
    scene.add(actor.root)
    const member = { actor, greetAt: null }
    cast.set(site.id, member)
    return member
  }
  for (const site of sites) if (site.kind === 'talk') resident(site)
  const greeting = makeGreeting(ground)
  scene.add(greeting.balloon)
  const pins = new Map<string, ReturnType<typeof badge>>()
  const bystanders = {
    today: [], adwa: [[-5,7], [5.2,9], [-6,1], [4.8,-10]],
    gondar: [[-5,6], [5,6], [-4,-10], [4,-10]],
    assembly: [[-6.5,5], [6.5,5], [-5.2,-4], [5.2,-4]], aksum: [[-6,7], [4.9,-3], [-5,-10], [4.8,-15]],
  }[era]
  const sidewalks = city ? makeSidewalks() : undefined
  const passers = Array.from({ length: city ? walkerCount : bystanders.length }, (_, i) => {
    const person = makePerson(era === 'adwa' || era === 'gondar' ? [11, 13, 14, 15][i]! : 18 + i, 'walk', undefined, 0, wet && !vendorSlots.includes(i))
    scene.add(person.root)
    return person
  })
  const adjust = renderBudget()
  let detail: Detail | undefined
  let frameMs = 0
  let width = 0, height = 0
  let rider: ReturnType<typeof makePerson> | undefined
  let appearance = ''
  const track = followCamera(camera, terrain.blocks, era, reduced)
  let glDisposed = false
  let arch: T.Group | undefined
  let festival: ReturnType<typeof clubCourse> | undefined
  let runners: ReturnType<typeof makePerson>[] | undefined
  let ghost: ReturnType<typeof makePerson> | undefined

  return {
    blocks: terrain.blocks, vehicles: traffic?.vehicles, trace: city ? makeTrace(scene) : undefined,
    draw(s, body, places, time, heading, replay, lens, shot) {
      if (glDisposed) return
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      const club = lens?.club
      const started = performance.now()
      requestAnimationFrame(() => { frameMs = performance.now() - started })
      const next = adjust(frameMs, !!club || !!lens?.train || Math.abs(body.speed) > .1 && !lens && !shot)
      if (width !== w || height !== h || detail !== next) {
        width = w
        height = h
        detail = next
        renderer.setDrawingBufferSize(w, h, pixelRatio(detail, w, h, devicePixelRatio))
        camera.aspect = w / h
        camera.fov = w < h ? 68 : 55
        camera.updateProjectionMatrix()
      }
      const look = [club ? 'run' : s.mode, s.jacket, s.style ?? 0].join()
      if (!rider || look !== appearance) {
        if (rider) release(rider.root)
        rider = makePerson(0, club ? 'run' : s.mode, coats[s.jacket], s.style)
        scene.add(rider.root)
        appearance = look
      }
      const base = ground(body)
      rider.root.position.set(body.x, base + .05, body.z)
      shadowSurface(body.x, body.z, base)
      sun.target.position.copy(shade.position)
      if (glow) {
        sun.position.set(body.x - 6, base + 18, body.z - 32)
        glow.position.set(body.x - Math.sin(heading) * 1.4, base + 3, body.z + Math.cos(heading) * 1.4)
      } else sun.position.set(body.x - 21, base + 30, body.z + 13.5)
      const pitch = city && s.mode !== 'walk' ? Math.atan(slope(body, body.heading)) : 0
      rider.root.rotation.set(pitch, -body.heading, 0, 'YXZ')
      rider.animate(reduced && !body.speed ? 0 : time, body.speed, body.turn)
      rider.root.visible = !shot && replay === undefined && (!lens || lens.portrait)
      shade.visible = rider.root.visible
      if (!shot && camera.view?.enabled) camera.clearViewOffset()
      if (camera.zoom !== (lens?.zoom ?? 1)) {
        camera.zoom = lens?.zoom ?? 1
        camera.updateProjectionMatrix()
      }
      if (shot) speakerCamera(camera, body, shot.speaker, terrain.blocks, w, h)
      else if (club) {
        const dx = Math.sin(heading), dz = -Math.cos(heading)
        const back = w < h ? 5.5 : 5
        const x = body.x - dx * back, z = body.z - dz * back
        camera.position.set(x, heightAt(x, z) + 2.5, z)
        camera.lookAt(body.x + dx * 5, base + 1.36, body.z + dz * 5)
      }
      else if (lens?.train) trainCamera(camera, lens.train)
      else if (lens?.landmark) landmarkCamera(camera, lens.landmark)
      else if (lens) photoCamera(camera, body, terrain.blocks, lens)
      else if (replay !== undefined && era !== 'today') broadcastCamera(camera, era, replay)
      else track(body, heading, s.mode, places, time)
      if (shot) camera.position.y += ground(shot.speaker)
      else if (lens && !lens.landmark && !lens.train && !club) camera.position.y += base
      if (fill) {
        fill.intensity = shot ? 1.48 : 0
        if (shot) {
          fill.position.copy(camera.position)
          fill.position.y += .65
          fill.target.position.set(shot.speaker.x, ground(shot.speaker) + 1.37, shot.speaker.z)
        }
      }
      sky.position.copy(camera.position)
      city?.ridge.position.set(camera.position.x, base, camera.position.z)

      greeting.balloon.visible = false
      let speaking: string | undefined
      for (const { actor } of cast.values()) actor.root.visible = false
      for (const site of places) {
        const member = site.kind === 'report' ? resident(site) : cast.get(site.id)
        if (!member) continue
        const { actor } = member
        if (shot && shot.speaker.id === site.id) {
          actor.root.position.set(shot.speaker.x, ground(shot.speaker) + .045, shot.speaker.z)
          actor.root.visible = true
          actor.root.rotation.y = -angle(shot.speaker, camera.position) + (site.chair ? .42 : 0)
          actor.animate(reduced ? 0 : time + shot.gesture.elapsed, 0, 0, reduced ? undefined : shot.gesture)
          if (glow) glow.position.set(camera.position.x, ground(shot.speaker) + 2.2, camera.position.z)
          continue
        }
        actor.root.position.set(site.x, ground(site) + .045, site.z)
        const dist = distance(body, site)
        if (dist > 12) member.greetAt = null
        actor.root.visible = replay === undefined && dist < 90
        if (!actor.root.visible) continue
        actor.root.rotation.y = -angle(site, body)
        const kind = gestureFor(s.bonds[site.id] ?? 0)
        if (dist < 7 && s.follow !== 'time-gate') {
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
      const rival = target?.ghost
      if (ghost) ghost.root.visible = false
      if (rival && distance(rival, body) > 1.05 && distance(rival, body) < 90) {
        if (!ghost) {
          ghost = makePerson(0, 'bike', '#6ff6ff')
          ghost.root.traverse(mesh => {
            if (!(mesh instanceof T.SkinnedMesh)) return
            mesh.castShadow = false
            mesh.material.transparent = true
            mesh.material.depthWrite = false
            mesh.material.emissive.setHex(0x0ebbc9)
            mesh.material.opacity = .58
          })
          scene.add(ghost.root)
        }
        ghost.root.visible = true
        ghost.root.position.set(rival.x, ground(rival) + .05, rival.z)
        ghost.root.rotation.set(Math.atan(slope(rival, rival.heading)), -rival.heading, 0, 'YXZ')
        ghost.animate(time, rival.speed, rival.turn)
      }
      if (target?.kind === 'gate') {
        if (!arch) { arch = trialArch(); scene.add(arch) }
        const { road } = streetAt(target)
        arch.position.set(target.x, ground(target) + .088, target.z)
        const turn = Math.atan2(road.sin, road.cos)
        arch.rotation.set(Math.atan(slope(target, -turn)), turn, Math.atan(slope(target, Math.PI / 2 - turn)), 'YXZ')
        arch.visible = true
      } else if (arch) arch.visible = false
      for (const pin of pins.values()) pin.group.visible = false
      for (const site of places) {
        if (site.kind === 'gate') continue
        let pin = pins.get(site.id)
        if (!pin) {
          pin = badge(site)
          scene.add(pin.group)
          pins.set(site.id, pin)
          if (site.kind === 'tune' || site.kind === 'return') {
            const post = radioPost()
            post.position.set(site.x, ground(site) + .03, site.z + (site.kind === 'return' ? 1.8 : 0))
            scene.add(post)
          }
        }
        const dist = distance(site, body)
        if (site.kind === 'stall' && dist <= reach(site)) continue
        pin.group.visible = target?.kind !== 'gate' && !shot && !lens && replay === undefined && site.id !== speaking && dist <= 60 && dist > .55
        if (!pin.group.visible) continue
        pin.group.position.set(site.x, ground(site) + pin.height + (reduced ? 0 : .075 * Math.sin(time * 2.4)), site.z)
        pin.group.quaternion.copy(camera.quaternion)
        pin.group.scale.setScalar((site === target ? 1.16 : .85) * Math.max(1, dist / 16))
        pin.lamp.color.set(site.done ? '#a4dfa4' : pin.color)
      }

      const t = reduced && !lens?.train ? 0 : time
      const walkers = sidewalks?.(t, body, places, camera.position)
      const passengers = lens?.train ? onPlatform(body) : undefined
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
        const commuter = passengers?.[i]
        const walker = commuter ?? walkers?.[i]
        if (walker) {
          root.position.set(walker.x, ground(walker) + (commuter ? 9.04 : .04), walker.z)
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
      if (traffic) {
        traffic.root.visible = !club
        if (!club) traffic.animate(t, body, camera.position, camera)
      }
      if (club && !runners) {
        festival = clubCourse()
        scene.add(festival.mesh)
        runners = ['#22aaa2', '#20aaa5', '#164c76', '#2b818e', '#e8af2c', '#1d908b'].map((jacket, i) => {
          const runner = makePerson(48 + i, 'run', jacket)
          scene.add(runner.root)
          return runner
        })
      }
      festival?.show(club)
      runners?.forEach((runner, i) => {
        const p = club?.runners[i]
        runner.root.visible = !!p
        if (!p) return
        runner.root.position.set(p.x, ground(p) + .05, p.z)
        runner.root.rotation.y = -p.heading
        runner.animate(time + i * .38, p.speed, 0)
      })
      for (const train of railcars) train.animate(t, lens?.train)
      if (walkers && !shot && !lens && !reduced && !speaking && s.done.length && !s.relay?.active && Math.abs(body.speed) <= 8) {
        greeting.overhear(camera, walkers, body, places, s.done, s.hints, w, h, time)
      }
      past?.animate(reduced ? 0 : time + (replay ?? 0), s.done.includes(era), replay ?? (reduced && s.done.includes(era) ? 5 : undefined))
      falling?.update(t, detail)
      if (city?.rain) {
        city.rain.clock.value = reduced ? 0 : t
        city.rain.coarse.value = detail.pixels < 600_000
      }
      city?.frame(camera.position, detail)
      renderer.render(scene, camera)
    },
    dispose() {
      glDisposed = true
      city?.rain?.dispose()
      release(scene)
      sun.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
