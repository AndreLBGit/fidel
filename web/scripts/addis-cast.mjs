// Run from web/ with node scripts/addis-cast.mjs [directory]. No renderer required.
import assert from 'node:assert/strict'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import {
  AnimationClip, AnimationMixer, Bone, Float32BufferAttribute, LoopOnce, MeshStandardMaterial,
  Quaternion, QuaternionKeyframeTrack, Scene, Skeleton, SkinnedMesh, Vector3, VectorKeyframeTrack,
} from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

async function loadCast() {
  await mkdir('build', { recursive: true })
  const temp = await mkdtemp('build/.cast-')
  try {
    const outfile = join(temp, 'actors.mjs')
    await build({
      stdin: {
        resolveDir: process.cwd(),
        contents: `
          export { makePerson } from './src/app/addis/people'
          export { residents, allMemories } from './src/app/addis/stories'
          export { riderStyles } from './src/app/addis/rider-style'`,
      },
      bundle: true, external: ['three'], platform: 'node', format: 'esm', outfile,
    })
    return await import(pathToFileURL(outfile))
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}

// The binary exporter only needs the asynchronous Blob reader in Node.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

const { makePerson, residents, allMemories, riderStyles } = await loadCast()
const people = [
  ...residents.map(({ id, name, seed, role, place }) => ({ id, name, seed, role, place })),
  ...allMemories.map(({ id, voice, seed, role, place }) => ({ id, name: voice, seed, role, place })),
  ...riderStyles.map(({ name }, style) => ({ name: 'Rider-' + name, seed: 0, style })),
  { name: 'Rider-Bicycle', seed: 0, mode: 'bike' },
  { name: 'Rider-Motorcycle', seed: 0, mode: 'moto' },
]
const create = person => makePerson(person.seed, person.mode ?? 'walk', undefined, person.style)

function parentOf(name) {
  const limb = /^(shoulder|elbow|hand|hip|knee|foot)(-?1)$/.exec(name)
  if (limb) {
    const parent = { elbow: 'shoulder', hand: 'elbow', knee: 'hip', foot: 'knee' }[limb[1]]
    return parent ? parent + limb[2] : 'torso'
  }
  if (name === 'eyes') return 'head'
  if (name === 'hem' || name === 'head') return 'torso'
}

// The game solves arms and legs in actor space. Convert to a parented rig so
// rotating a shoulder in an editor carries the elbow, wrist and fingers with it.
function rigFor(source, name) {
  const scene = new Scene()
  scene.name = name
  const origin = new Bone()
  origin.name = 'Root'
  scene.add(origin)
  const parts = source.skeleton.bones.map(b => {
    const control = new Bone()
    control.name = b.name.replace(/(-?1)$/, side => side === '1' ? '_R' : '_L')
    // Stretch just the rigid segment. Scaling the pivot would shear its children.
    const joint = /^(shoulder|elbow|hip|knee)/.test(b.name) ? new Bone() : control
    if (joint !== control) {
      joint.name = control.name + '_length'
      control.add(joint)
    }
    return { name: b.name, control, joint, parent: parentOf(b.name) }
  })
  const byName = new Map(parts.map(p => [p.name, p.control]))
  for (const p of parts) (p.parent ? byName.get(p.parent) : origin).add(p.control)
  const bones = [origin, ...parts.map(p => p.joint),
    ...parts.filter(p => p.control !== p.joint).map(p => p.control)]
  const inverse = new Quaternion()
  function pose(mesh) {
    origin.scale.copy(mesh.scale)
    origin.quaternion.copy(mesh.quaternion)
    const src = new Map(mesh.skeleton.bones.map(b => [b.name, b]))
    for (const { name, control, joint, parent } of parts) {
      const part = src.get(name)
      control.position.copy(part.position)
      control.quaternion.copy(part.quaternion)
      joint.scale.copy(part.scale)
      // Eyelids are already children of the head in the game.
      if (parent && !part.parent.isBone) {
        const base = src.get(parent)
        inverse.copy(base.quaternion).invert()
        control.position.sub(base.position).applyQuaternion(inverse)
        control.quaternion.premultiply(inverse)
      }
    }
  }
  pose(source)
  scene.updateMatrixWorld(true)

  // The live mesh stores vertices in each joint's local space. A portable skin
  // needs a posed rest mesh, inverse bind matrices and normalized weights.
  const geometry = source.geometry.clone()
  const { position, skinIndex, skinWeight } = geometry.attributes
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    source.getVertexPosition(i, point).applyMatrix4(source.matrixWorld)
    position.setXYZ(i, point.x, point.y, point.z)
    skinIndex.setX(i, skinIndex.getX(i) + 1)
  }
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(skinWeight.array, 4))
  geometry.deleteAttribute('normal') // glTF uses face normals when these are absent.
  const mesh = new SkinnedMesh(geometry, new MeshStandardMaterial({ vertexColors: true, flatShading: true }))
  mesh.name = name + '_mesh'
  mesh.bind(new Skeleton(bones))
  scene.add(mesh)
  return { scene, bones, pose }
}

// Measure the gait from consecutive grounded mid-steps. This follows height
// and stride changes in the actual movement code without a second gait model.
function period(person, speed) {
  const actor = create(person)
  const foot = actor.root.getObjectByName('foot1')
  const crossings = []
  let prev = 0
  for (let i = 0; i < 360 && crossings.length < 2; i++) {
    actor.animate(i / 120, speed, 0)
    const z = foot.position.z
    if (prev < 0 && z >= 0) crossings.push((i - 1 - prev / (z - prev)) / 120)
    prev = z
  }
  actor.dispose()
  assert.equal(crossings.length, 2, 'Missing grounded steps')
  return crossings[1] - crossings[0]
}

function takes(person) {
  const idle = { name: 'Idle', duration: 3, loop: true }
  if (person.mode) {
    const speed = person.mode === 'bike' ? 4 : 7
    return [idle, { name: 'Ride', duration: 3, speed }, { name: 'Turn', duration: 3, speed, turn: true }]
  }
  return [
    idle,
    { name: 'Walk', duration: period(person, 1.4), speed: 1.4, loop: true },
    { name: 'Run', duration: period(person, 3.7), speed: 3.7, loop: true },
    ...['Wave', 'Welcome', 'Nod'].map(name => ({ name, duration: 2.8, gesture: name.toLowerCase() })),
  ]
}

function sample(actor, take, t) {
  actor.animate(t, take.speed ?? 0, take.turn ? Math.sin(Math.PI * t / take.duration) : 0,
    take.gesture ? { kind: take.gesture, elapsed: t } : undefined)
  return actor.root.children[0]
}

// Footfalls repeat at the stride boundary, but breathing and glances run on
// independent clocks. Ease out only the residual difference over the last fifth.
function closeLoop(key, values, times) {
  const rotation = key === 'quaternion'
  const size = rotation ? 4 : 3
  const first = rotation ? new Quaternion() : new Vector3()
  const frames = times.length - 1
  const last = first.clone().fromArray(values, size * frames)
  first.fromArray(values)
  const delta = rotation ? first.multiply(last.invert()) : first.sub(last)
  const current = first.clone()
  for (let i = 1; i <= frames; i++) {
    const t = times[i] * 5 / times[frames] - 4
    if (t <= 0) continue
    const weight = t * t * (3 - 2 * t)
    current.fromArray(values, i * size)
    if (rotation) current.premultiply(new Quaternion().slerp(delta, weight)).normalize()
    else current.addScaledVector(delta, weight)
    current.toArray(values, i * size)
  }
}

// Striking the ground can straighten a knee within one ordinary 30 Hz frame.
// Add keys only where linear translation or spherical rotation misses the
// actual mid-pose by more than 2 mm, half a degree or 0.5% of scale.
function gaitTimes(times, channels, pose) {
  const keys = [0]
  function read(t) {
    pose(t)
    return channels.map(({ bone, key }) => bone[key].clone())
  }
  const q = new Quaternion(), v = new Vector3()
  function refine(start, end, a, b, depth) {
    const t = (start + end) / 2
    const mid = read(t)
    const missed = channels.some(({ key }, i) => {
      if (key === 'quaternion') return q.slerpQuaternions(a[i], b[i], .5).angleTo(mid[i]) > Math.PI / 360
      return v.lerpVectors(a[i], b[i], .5).distanceTo(mid[i]) > (key === 'scale' ? .005 : .002)
    })
    if (missed && depth < 7) {
      refine(start, t, a, mid, depth + 1)
      refine(t, end, mid, b, depth + 1)
    } else keys.push(end)
  }
  let prev = read(0)
  for (let i = 1; i < times.length; i++) {
    const next = read(times[i])
    refine(times[i - 1], times[i], prev, next, 0)
    prev = next
  }
  return keys
}

function bake(person, rig, take) {
  const actor = create(person)
  const frames = Math.ceil(take.duration * 30)
  const grid = Array.from({ length: frames + 1 }, (_, i) => i * take.duration / frames)
  const channels = rig.bones.flatMap(bone => ['position', 'quaternion', 'scale'].map(key => ({
    bone, key, rest: bone[key].toArray(), values: [], changed: false,
  })))
  const pose = t => rig.pose(sample(actor, take, t))
  const times = take.loop && take.speed ? gaitTimes(grid, channels, pose) : grid
  for (const t of times) {
    pose(t)
    for (const ch of channels) {
      const current = ch.bone[ch.key].toArray()
      if (current.some((v, k) => Math.abs(v - ch.rest[k]) > 1e-7)) ch.changed = true
      ch.values.push(...current)
    }
  }
  actor.dispose()
  const tracks = channels.filter(c => c.changed).map(({ bone, key, values }) => {
    const Track = key === 'quaternion' ? QuaternionKeyframeTrack : VectorKeyframeTrack
    if (take.loop) closeLoop(key, values, times)
    return new Track(bone.name + '.' + key, times, values)
  })
  for (const c of channels) c.bone[c.key].fromArray(c.rest)
  return new AnimationClip(take.name, -1, tracks)
}

// Check the file a player will import. Separate exact poses from interpolation
// and the deliberately eased transition into the next cycle.
async function check(bytes, person, actions) {
  const { scene, animations } = await new GLTFLoader().parseAsync(bytes, '')
  const mesh = scene.getObjectByProperty('isSkinnedMesh', true)
  const mixer = new AnimationMixer(scene)
  const a = new Vector3(), b = new Vector3()
  const errors = { pose: 0, interpolation: 0, loopBlend: 0 }
  assert.deepEqual(animations.map(c => c.name), actions.map(t => t.name))
  assert(mesh.material.vertexColors)
  for (const [index, take] of actions.entries()) {
    const actor = create(person)
    if (!index) {
      const source = actor.root.children[0].geometry
      assert.deepEqual(mesh.geometry.attributes.color.array, source.attributes.color.array)
      assert.deepEqual(mesh.geometry.index.array, source.index.array)
    }
    const clip = animations[index]
    const action = mixer.clipAction(clip).setLoop(LoopOnce, 1)
    action.clampWhenFinished = true
    action.play()
    const keys = clip.tracks[0].times
    const intervals = keys.length - 1
    const at = fraction => keys.findIndex(t => t >= fraction * clip.duration)
    const samples = [0, at(.31), at(.73)].map(i => ({ t: keys[i], exact: true }))
    if (take.loop) samples.push({ t: clip.duration, exact: true, closing: true })
    const probes = new Set([at(.12), at(.52), at(.88), at(.95)])
    // Test between every pair of gait keys, including the sharp knee bends.
    for (let i = 1; i <= intervals; i++) {
      if (take.loop && take.speed || probes.has(i)) samples.push({ t: (keys[i - 1] + keys[i]) / 2 })
    }
    for (const { t, exact, closing } of samples.sort((x, y) => x.t - y.t)) {
      const source = sample(actor, take, closing ? 0 : t)
      actor.root.updateMatrixWorld(true)
      mixer.setTime(t)
      scene.updateMatrixWorld(true)
      const kind = exact ? 'pose' : take.loop && t > .8 * clip.duration ? 'loopBlend' : 'interpolation'
      assert.equal(mesh.geometry.attributes.position.count, source.geometry.attributes.position.count)
      for (let i = 0; i < source.geometry.attributes.position.count; i++) {
        source.getVertexPosition(i, a).applyMatrix4(source.matrixWorld)
        mesh.getVertexPosition(i, b).applyMatrix4(mesh.matrixWorld)
        errors[kind] = Math.max(errors[kind], a.distanceTo(b))
      }
      assert(Number.isFinite(errors[kind]), person.name + ' ' + take.name + ' has invalid vertices')
      assert(errors.pose < .0001, person.name + ' ' + take.name + ' diverged by ' + errors.pose + ' m')
    }
    action.stop()
    actor.dispose()
  }
  return errors
}

const out = resolve(process.argv[2] ?? 'build/addis-cast')
await mkdir(out, { recursive: true })
const catalog = []
for (const person of people) {
  const actor = create(person)
  const rig = rigFor(actor.root.children[0], person.name)
  const actions = takes(person)
  const animations = actions.map(take => bake(person, rig, take))
  const bytes = await new GLTFExporter().parseAsync(rig.scene, { binary: true, animations })
  const errors = await check(bytes, person, actions)
  const file = person.name + '.glb'
  await writeFile(join(out, file), new Uint8Array(bytes))
  const clips = actions.map(({ name, duration, loop, speed }) => ({ name, duration, loop: !!loop, speed }))
  const portrait = person.id && person.name + '.webp'
  if (portrait) await copyFile(join('public/addis', person.id + '.webp'), join(out, portrait))
  catalog.push({ ...person, file, portrait, clips })
  const report = Object.entries(errors).map(([key, value]) => key + '=' + (value * 1000).toFixed(5))
  console.log(file, clips.length, 'clips, maximum sampled differences in mm', ...report)
  actor.dispose()
}
await copyFile('../LICENSE', join(out, 'LICENSE'))
await copyFile('scripts/addis-cast.md', join(out, 'README.md'))
await writeFile(join(out, 'cast.json'), JSON.stringify(catalog, null, 2) + '\n')
console.log(catalog.length, 'actors and', catalog.flatMap(c => c.clips).length, 'clips')
