import { gondarCamera } from './past-gondar'
import { Vector3, type PerspectiveCamera } from 'three'
import type { Lens } from './view'
import { angle, nearby, wrap, type Block, type Motion, type Spot } from './navigation'
import { distance, type Era, type Mode, type Point } from './stories'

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

function sidewalkDistance(x: number, z: number) {
  return Math.min(Math.abs(x - Math.round(x / 100) * 100), Math.abs(z - Math.round(z / 100) * 100))
}

export function followCamera(camera: PerspectiveCamera, blocks: Block[], era: Era, reduced: boolean) {
  const focus = new Vector3()
  let previous = 0
  let lastX = 0, lastZ = 0
  let offset = 0
  let close = 0
  let side = 1
  let last: string | undefined

  return (body: Motion, heading: number, mode: Mode, sites: Spot[], time: number) => {
    const jump = Math.hypot(body.x - lastX, body.z - lastZ) > 3
    const step = reduced || time === 0 || jump ? 1 : 1 - Math.exp(-8 * Math.min(.1, time - previous))
    lastX = body.x
    lastZ = body.z
    previous = time
    const site = nearby(body, sites)
    const across = site && (site.kind === 'talk' || site.kind === 'tune') &&
      Math.abs(body.speed) < .6 && Math.abs(body.turn) < .08 &&
      Math.abs(wrap(heading - body.heading)) < .05 && Math.abs(wrap(angle(body, site) - heading)) < .54
    const bike = mode !== 'walk'
    const normal = bike ? 5.2 : 3.9
    const near = bike ? 4.1 : 3.35
    let orbit = 0
    if (across) {
      const direction = angle(body, site)
      const width = Math.min(1.12, Math.max(.59, camera.aspect * 1.28))
      if (last !== site.id || jump) {
        const clearance = (yaw: number) => {
          const sin = Math.sin(yaw), cos = Math.cos(yaw)
          const span = cameraDistance(body, sin, cos, near, blocks)
          const curb = sidewalkDistance(body.x - sin * span, body.z + cos * span)
          return span - (era === 'today' && curb < 5.3 ? 2.25 : 0)
        }
        side = clearance(direction - width) > clearance(direction + width) + .12 ? -1 : 1
      }
      orbit = wrap(direction - heading) + side * width
    }
    last = across ? site.id : undefined
    offset += (orbit - offset) * step
    close += (Number(!!across) - close) * step
    const yaw = heading + offset
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    const span = cameraDistance(body, sin, cos, normal + (near - normal) * close, blocks)
    const lift = Math.max(0, 2.6 - span)
    const elevation = (bike ? 2.55 : 2.23) - close * .32 + lift * .75
    camera.position.set(body.x - sin * span, elevation, body.z + cos * span)
    const depth = 4 + ((site ? Math.min(1.68, distance(site, body) * .43) : 1.2) - 4) * close
    const gaze = heading + (across ? wrap(angle(body, site) - heading) * close : 0)
    const tilt = era === 'aksum' ? Math.max(0, Math.min(1, (8 - body.z) / 19)) * (1 - close) : 0
    const ahead = Math.max(.35, depth - lift * 1.6)
    focus.set(body.x + Math.sin(gaze) * ahead, 1.23 + tilt * 1.85 - lift * .18, body.z - Math.cos(gaze) * ahead)
    camera.lookAt(focus)
  }
}

export function speakerCamera(camera: PerspectiveCamera, body: Motion, host: Point, blocks: Block[], w: number, h: number) {
  const beside = w >= 760 || (w > h && h <= 545)
  const height = beside ? 1.94 : 3.5
  const desired = height / (2 * Math.tan(camera.fov * Math.PI / 360))
  const heading = distance(body, host) < .2 ? body.heading : angle(body, host)
  let yaw = heading
  let span = 0
  for (const offset of [0, .58, -.58, 1.1, -1.1, Math.PI]) {
    const trial = heading + offset
    const room = cameraDistance(host, Math.sin(trial), Math.cos(trial), desired, blocks)
    if (room > span) { span = room; yaw = trial }
    if (room >= desired) break
  }
  camera.position.set(host.x - Math.sin(yaw) * span, 1.38, host.z + Math.cos(yaw) * span)
  camera.lookAt(host.x, 1.38, host.z)
  const panel = Math.min(.48 * w, 450) + 20
  camera.setViewOffset(w, h, beside ? panel * .5 : 0, beside ? 0 : h * .314, w, h)
}

export function photoCamera(camera: PerspectiveCamera, body: Motion, blocks: Block[], lens: Lens) {
  const yaw = body.heading + lens.yaw
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  if (lens.portrait) {
    const radius = cameraDistance(body, -sin, -cos, 3.4, blocks)
    camera.position.set(body.x + sin * radius, Math.max(.38, 1.55 - Math.sin(lens.pitch) * radius), body.z - cos * radius)
    camera.lookAt(body.x, radius < 1.5 ? 1.52 : 1.05, body.z)
  } else {
    camera.position.set(body.x, 1.68, body.z)
    camera.lookAt(body.x + sin, 1.68 + Math.tan(lens.pitch), body.z - cos)
  }
}

export function broadcastCamera(camera: PerspectiveCamera, era: Exclude<Era, 'today'>, elapsed: number) {
  if (era === 'gondar') return gondarCamera(camera, elapsed)
  const portrait = camera.aspect < .85
  const t = Math.min(elapsed / 4.5, 1)
  const glide = t * t * (3 - 2 * t)
  if (era === 'assembly') {
    camera.position.set(1.25 - glide * 1.4, 3.34 - glide * .44, (portrait ? -8.94 : -10.6) - glide * .36)
    camera.lookAt(0, 2.01, -14.54)
  } else if (era === 'adwa') {
    camera.position.set(-3.6 + glide * 2.1, 2.1 + glide, portrait ? -5.3 : -6.8)
    camera.lookAt(-.55, 3.03 + 1.24 * glide, -15)
  } else {
    camera.position.set(7.1 - glide * 4.5, 6.6 + glide * 2.8, (portrait ? 10 : 13) - glide * 3.2)
    camera.lookAt(0, 13.55, -29)
  }
}
