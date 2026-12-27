import { Group, MathUtils, Vector3, type Bone } from 'three'
import { Figure, sides, tau } from './people-geometry'
import { appearance, head, trunk, type Outfit } from './people-style'
import { vehicle, wheelchair } from './people-vehicles'

const down = new Vector3(0, -1, 0)
const arm = .31
const leg = .428
const ink = 0x1c2739
const cream = 0xffefcf

/** Seconds from the start of a greeting. Only stationary pedestrians respond. */
export type Gesture = { kind: 'wave' | 'nod' | 'welcome', elapsed: number }

function pulse(t: number, rise: number, hold: number, end: number) {
  return MathUtils.smoothstep(t, 0, rise) * (1 - MathUtils.smoothstep(t, hold, end))
}

function limbs(g: Figure, s: number, look: Outfit, riding: boolean, running: boolean) {
  const { top, trim, pants, skin, historical, cut } = look
  const sleeve = !running && (cut === 'sport' || cut === 'coat')
  const upperArm = g.joint('shoulder' + s)
  g.form(top, [
    [-arm - .032, .045, .042], [-arm + .021, .061, .061], [-.144, .066, .068],
    [-.039, .074, .078], [.026, .065, .067], [.055, .037, .037],
  ], 8)
  g.form(trim, [[-.203, .066, .067], [-.183, .068, .069]], 8)
  if (look.hero) g.form(cream, [[-.171, .069, .071], [-.16, .069, .071]], 8)

  const lowerArm = g.joint('elbow' + s)
  g.form(sleeve ? top : skin, [
    [-arm + .018, .034, .031], [-.213, .043, .038], [-.094, .055, .056],
    [-.017, .056, .056], [.031, .047, .045],
  ], 8)
  if (sleeve) g.form(ink, [[-arm + .015, .037, .034], [-arm + .065, .042, .04]], 8)
  const hand = g.joint('hand' + s)
  if (riding) {
    g.oval(skin, 0, .009, 0, .048, .037, .046)
    g.oval(skin, -s * .037, -.011, .011, .019, .018, .031)
    for (let i = -1; i <= 1; i++) g.oval(skin, i * .021, -.01, -.029, .011, .025, .015, 5)
  } else {
    g.form(skin, [[-.063, .017, .038], [-.034, .024, .044], [.018, .026, .03]], 8)
    g.rod(skin, [-s * .01, -.014, -.026], [-s * .021, -.066, -.059], .016, 6, .01)
    for (const [finger, length] of [.06, .071, .065, .05].entries()) {
      const across = (finger - 1.5) * .019
      g.rod(skin, [0, -.05, across], [-s * .007, -.05 - length, across * 1.29], .011, 5, .008)
    }
  }

  const thigh = g.joint('hip' + s)
  g.form(running ? skin : pants, [
    [-leg - .046, .052, .058], [-leg, .071, .074], [-.201, .082, .092],
    [-.068, .092, .104], [.023, .081, .084], [.058, .055, .058],
  ], 9)
  if (running) {
    g.form(pants, [[-.214, .089, .099], [-.068, .099, .108], [.053, .077, .07]])
    g.form(trim, [[-.207, .092, .103], [-.184, .092, .105]])
  }
  const calf = g.joint('knee' + s)
  g.form(historical || running ? skin : pants, [
    [-leg + .019, .046, .046], [-.217, .059, .066, .008], [-.124, .069, .074, .007],
    [-.031, .066, .071], [.042, .057, .053],
  ], 8)
  if (running) {
    g.form(cream, [[-.42, .048, .048], [-.273, .061, .062]])
    g.form(top, [[-.306, .062, .064], [-.282, .063, .065]])
  } else if (historical) {
    g.form(pants, [[-.174, .086, .091], [.041, .074, .079]])
    g.form(trim, [[-.166, .088, .092], [-.145, .088, .092]])
  } else {
    g.form(look.hero ? trim : pants, [[-.399, .049, .052], [-.374, .053, .053]], 8)
  }
  const foot = g.joint('foot' + s)
  g.form(historical ? 0x6a4027 : cream, [[-.083, .059, .132, -.056], [-.06, .063, .136, -.056]], 10)
  g.form(historical ? skin : ink, [
    [-.06, .061, .133, -.056], [-.023, .058, .127, -.056], [.037, .049, .066, .004],
  ], 10)
  g.rod(historical ? 0x623c27 : trim, [-.054, -.039, -.124], [.054, -.039, -.124], .019)
  if (!historical) g.box(trim, 0, -.029, .071, .056, .024, .014)
  return { s, upperArm, lowerArm, hand, thigh, calf, foot }
}

function pointAt(bone: Bone, target: Vector3, length: number, axis: Vector3) {
  axis.subVectors(target, bone.position)
  bone.scale.y = axis.length() / length
  bone.quaternion.setFromUnitVectors(down, axis.normalize())
}

function bend(upper: Bone, lower: Bone, end: Bone, length: number, pole: Vector3, axis: Vector3) {
  axis.subVectors(end.position, upper.position)
  const height = Math.sqrt(Math.max(0, length * length - axis.lengthSq() / 4))
  axis.normalize()
  pole.addScaledVector(axis, -pole.dot(axis)).setLength(height)
  lower.position.lerpVectors(upper.position, end.position, .5).add(pole)
  pointAt(upper, lower.position, length, axis)
  pointAt(lower, end.position, length, axis)
}

/** Local metres, Y up, forward -Z. The caller owns the root transform. */
function umbrella(g: Figure, id: number) {
  const handle = g.joint('umbrella')
  const fabric = [0x236da6, 0xe45836, 0x008678, 0xf0a435, 0x735192][id % 5]!
  g.rod(ink, [0, -.091, 0], [0, .12, 0], .019)
  g.rod(0x90a1a7, [0, .11, 0], [.18, 1.012, .19], .011)
  g.form(cream, [[.734, .627, .627, .19, .18], [.781, .618, .618, .19, .18]], 12)
  g.form(fabric, [
    [.78, .622, .622, .19, .18], [.883, .495, .495, .19, .18],
    [.965, .274, .274, .19, .18], [.996, .038, .038, .19, .18],
  ], 12)
  g.rod(ink, [.18, .98, .19], [.18, 1.048, .19], .023, 6, .014)
  return handle
}

export function makePerson(seed: number, mode: 'walk' | 'bike' | 'moto' | 'chair' | 'run', jacket?: string, styleIndex = 0, wet = false) {
  const root = new Group()
  const id = Math.abs(Math.trunc(seed))
  const look = appearance(id, jacket, styleIndex)
  const running = mode === 'run'
  if (running) {
    look.cut = 'sport'
    look.pants = 0x222c4a
    look.trim = 0xffd552
  }
  const moto = mode === 'moto'
  const seated = mode === 'chair'
  const figure = new Figure(id > 16 && !seated)
  if (seated) wheelchair(figure)
  const ride = mode === 'walk' || running || seated ? null : vehicle(figure, moto)
  const { torso, hem } = trunk(figure, look, !ride, running)
  const eyes = ride ? null : figure.joint('eyes')
  const face = head(figure, look, moto, eyes)
  const limbsBySide = sides.map(s => limbs(figure, s, look, !!ride, running))
  const handle = wet && mode === 'walk' && !look.hero ? umbrella(figure, id) : undefined
  const mesh = figure.finish()
  if (handle) mesh.boundingSphere!.radius = 1.72
  if (eyes) face.add(eyes)
  if (!ride) {
    mesh.scale.setScalar(look.height)
    if (look.cut === 'tunic' || (!look.hero && look.style === 'braids')) mesh.scale.x *= .91
    else if (look.cut === 'coat') mesh.scale.x *= 1.05
  }
  root.add(mesh)

  const axis = new Vector3()
  const pole = new Vector3()
  const blinkPeriod = 3.1 + id % 5 * .32
  const firstBlink = 1.2 + (id * .618 % 1) * 1.5
  let distance = 0
  let phase = id * 1.79
  let lastTime = 0
  function animate(time: number, speed: number, turn: number, gesture?: Gesture) {
    const dt = time - lastTime
    lastTime = time
    const magnitude = Math.abs(speed)
    const pace = Math.min(1, magnitude / 1.4)
    const steer = Math.max(-1, Math.min(1, turn))
    const breath = Math.sin(time * 2.6 + id)
    const glance = Math.sin(time * 1.4 + id * 2) * .097
    const run = Math.max(0, Math.min(1, (magnitude - 1.7) / 2))
    const stride = .291 * pace + .057 * run
    let stance = .5
    if (seated) {
      torso.position.set(0, .563 + .002 * breath, .014)
      torso.rotation.set(-.041 + .012 * breath, 0, 0)
    } else if (ride) {
      distance += speed * dt
      mesh.rotation.z = -steer * Math.min(moto ? .23 : .155, .035 * magnitude)
      const pedal = ride.roll(distance, steer, mesh.rotation.z) * pace
      torso.position.set(.009 * pedal, moto ? .883 : 1.007, moto ? .133 : .19)
      torso.rotation.set((moto ? -.286 : -.554) + .009 * breath, -.095 * steer + .036 * pedal, -.056 * steer + .029 * pedal)
    } else {
      if (stride) {
        const contact = 2 * stride * look.height / magnitude
        stance = Math.min(.5, contact * (1.32 + .105 * magnitude))
        phase += Math.sign(speed) * tau * dt * stance / contact
      }
      const step = Math.cos(phase)
      const compression = Math.cos(phase - Math.PI * stance)
      const dip = (1 - run) * .053 * step * step * pace + run * (.023 + .052 * compression * compression)
      torso.position.set(.018 * pace * Math.sin(phase) + .005 * breath,
        .934 - dip + .002 * breath, 0)
      torso.rotation.set(-.023 - .058 * pace - .107 * run, .118 * pace * step, .018 * Math.sin(phase) * pace)
    }
    face.rotation.set(-.021 + .022 * breath, -.33 * steer + glance * (1 - pace), -.029 * steer)
    let wave = 0, sway = 0, welcome = 0
    if (!ride && speed === 0 && gesture && gesture.elapsed > 0 && gesture.elapsed < 2.8) {
      const { kind, elapsed: t } = gesture
      const nod = kind === 'nod' ? pulse(t, .34, .41, .93) : 0
      const bow = kind === 'welcome' ? pulse(t - .26, .54, 1.05, 1.7) : 0
      if (kind === 'wave') {
        wave = pulse(t, .54, 1.94, 2.57)
        sway = Math.sin((t - .52) * (10 + id % 3 * .6)) * pulse(t - .32, .36, 1.31, 1.75)
      } else if (kind === 'welcome') {
        welcome = pulse(t, .68, 1.86, 2.7)
      }
      torso.position.x -= .014 * wave
      torso.position.y -= .013 * bow + .006 * nod
      torso.rotation.set(torso.rotation.x - .13 * bow - .067 * nod, .1 * wave + .07 * welcome, .056 * wave + .022 * sway)
      face.rotation.set(face.rotation.x - .32 * nod - .2 * bow + .065 * wave,
        face.rotation.y - glance * (wave + welcome + nod), face.rotation.z - .081 * wave - .045 * welcome)
    }
    face.position.set(0, .673, -.019).applyQuaternion(torso.quaternion).add(torso.position)
    if (eyes) {
      const cycle = (time - firstBlink) / blinkPeriod
      const seconds = Math.abs(cycle - Math.round(cycle)) * blinkPeriod
      eyes.scale.y = .07 + .93 * MathUtils.smoothstep(seconds, 0, .105)
      eyes.position.y = .004 * (1 - eyes.scale.y)
    }

    for (let i = 0; i < limbsBySide.length; i++) {
      const { s, upperArm, lowerArm, hand, thigh, calf, foot } = limbsBySide[i]!
      upperArm.position.set(s * .194, .464, 0).applyQuaternion(torso.quaternion).add(torso.position)
      thigh.position.copy(torso.position)
      thigh.position.x += s * (ride ? (moto ? .153 : .112) : .091)
      pole.set(s * (ride ? .47 : .32), ride ? -.6 : 0, 1)
      if (ride) {
        ride.contacts(s, hand, foot)
      } else {
        const cycle = phase / tau + i * .5
        const fraction = cycle - Math.floor(cycle)
        const swing = Math.max(0, (fraction - stance) / (1 - stance))
        const travel = fraction < stance ? fraction * 2 / stance - 1 : 1 - 2 * swing * swing * (3 - 2 * swing)
        const lift = Math.sin(Math.PI * swing)
        foot.rotation.x = -(swing < .5 ? .32 + .36 * run : .19) * Math.sin(tau * swing) * pace
        const sole = .083 * Math.cos(foot.rotation.x) + Math.max(.076 * Math.sin(foot.rotation.x), -.188 * Math.sin(foot.rotation.x))
        foot.position.set(s * .096, sole + lift * (.079 + .096 * run) * pace, travel * stride)
        const sweep = -Math.cos(fraction * tau) * pace
        hand.position.set(s * .247, upperArm.position.y - .612 + .064 * sweep * sweep + run * .232,
          upperArm.position.z - (.07 + .22 * sweep + run * (.084 + .112 * sweep)))
        hand.rotation.set(.16 + .39 * sweep + run * .54, 0, 0, 'ZXY')
        if (seated) {
          foot.position.set(s * .095, .199, -.467)
          hand.position.set(s * .221, .714, -.217)
          hand.rotation.set(1.45, 0, 0, 'ZXY')
          pole.set(s * .43, -.85, .56)
        }
        if (handle && s === -1) {
          hand.position.set(-.246, torso.position.y + .342, -.292)
          hand.rotation.set(1.45, 0, .18, 'ZXY')
          pole.set(-.49, -1, .4)
          handle.position.copy(hand.position)
          handle.rotation.set(.033 * pace * Math.sin(phase), 0, .019 * breath)
        }
        if (s === 1 && wave) {
          axis.set(.49 + .115 * sway, .69 - .025 * sway * sway, -.215)
          hand.position.lerp(axis.applyQuaternion(torso.quaternion).add(torso.position), wave)
          hand.position.z -= .7 * wave * (1 - wave)
          hand.rotation.set(.16 + 2.82 * wave, 1.5 * wave, -.52 * sway)
          pole.set(.32 + .52 * wave, -wave, 1 - .76 * wave)
        } else if (s === 1 && welcome) {
          const arc = welcome * (1 - welcome)
          axis.set(-.027, .407, look.cut === 'tunic' ? -.164 : -.174)
          hand.position.lerp(axis.applyQuaternion(torso.quaternion).add(torso.position), welcome)
          hand.position.x += .25 * arc
          hand.position.z -= .92 * arc
          hand.rotation.set(.16 + 2.7 * arc - .55 * welcome ** 3, 1.55 * welcome, -2.28 * welcome)
          pole.set(.32 + .38 * welcome, -welcome, 1 - 2.2 * welcome)
        }
      }
      bend(upperArm, lowerArm, hand, arm, pole, axis)
      pole.set(s * (moto ? .157 : .035), 0, -1)
      bend(thigh, calf, foot, leg, pole, axis)
    }
    if (hem) {
      const left = limbsBySide[0]!.calf.position
      const right = limbsBySide[1]!.calf.position
      hem.position.copy(torso.position)
      hem.rotation.x = .7 * Math.atan2(-left.z - right.z, 2 * torso.position.y - left.y - right.y)
      hem.scale.z = 1 + Math.abs(left.z - right.z) * 1.17
    }
  }
  animate(0, 0, 0)
  root.updateMatrixWorld(true)
  return {
    root, animate,
    dispose() {
      root.removeFromParent()
      mesh.skeleton.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
  }
}
