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
function closeLoop(key, values, frames) {
  const rotation = key === 'quaternion'
  const size = rotation ? 4 : 3
  const first = rotation ? new Quaternion() : new Vector3()
  const last = first.clone().fromArray(values, size * frames)
  first.fromArray(values)
  const delta = rotation ? first.multiply(last.invert()) : first.sub(last)
  const current = first.clone()
  for (let i = Math.floor(.8 * frames) + 1; i <= frames; i++) {
    const t = i * 5 / frames - 4
    const weight = t * t * (3 - 2 * t)
    current.fromArray(values, i * size)
    if (rotation) current.premultiply(new Quaternion().slerp(delta, weight)).normalize()
    else current.addScaledVector(delta, weight)
    current.toArray(values, i * size)
  }
}

function bake(person, rig, take) {
  const actor = create(person)
  const frames = Math.ceil(take.duration * 30)
  const times = Array.from({ length: frames + 1 }, (_, i) => i * take.duration / frames)
  const channels = rig.bones.flatMap(bone => ['position', 'quaternion', 'scale'].map(key => ({
    bone, key, rest: bone[key].toArray(), values: [], changed: false,
  })))
  for (const t of times) {
    rig.pose(sample(actor, take, t))
    for (const ch of channels) {
      const current = ch.bone[ch.key].toArray()
      if (current.some((v, k) => Math.abs(v - ch.rest[k]) > 1e-7)) ch.changed = true
      ch.values.push(...current)
    }
  }
  actor.dispose()
  const tracks = channels.filter(c => c.changed).map(({ bone, key, values }) => {
    const Track = key === 'quaternion' ? QuaternionKeyframeTrack : VectorKeyframeTrack
    if (take.loop) closeLoop(key, values, frames)
    return new Track(bone.name + '.' + key, times, values)
  })
  for (const c of channels) c.bone[c.key].fromArray(c.rest)
  return new AnimationClip(take.name, -1, tracks)
}

// Round-trip the actual deliverable. Compare every vertex to the running game
// at three keyframes per clip, including the peak of the greeting gestures.
async function check(bytes, person, actions) {
  const { scene, animations } = await new GLTFLoader().parseAsync(bytes, '')
  const mesh = scene.getObjectByProperty('isSkinnedMesh', true)
  const mixer = new AnimationMixer(scene)
  const a = new Vector3(), b = new Vector3()
  let worst = 0
  assert.deepEqual(animations.map(c => c.name), actions.map(t => t.name))
  for (const [index, take] of actions.entries()) {
    const actor = create(person)
    const clip = animations[index]
    const action = mixer.clipAction(clip).setLoop(LoopOnce, 1)
    action.clampWhenFinished = true
    action.play()
    const frames = Math.ceil(take.duration * 30)
    const samples = [0, Math.floor(frames * .31), Math.floor(frames * .73)]
    if (take.loop) samples.push(frames)
    for (const frame of samples) {
      const t = take.duration * frame / frames
      const source = sample(actor, take, frame === frames ? 0 : t)
      actor.root.updateMatrixWorld(true)
      mixer.setTime(frame === frames ? clip.duration : t)
      scene.updateMatrixWorld(true)
      assert.equal(mesh.geometry.attributes.position.count, source.geometry.attributes.position.count)
      for (let i = 0; i < source.geometry.attributes.position.count; i++) {
        source.getVertexPosition(i, a).applyMatrix4(source.matrixWorld)
        mesh.getVertexPosition(i, b).applyMatrix4(mesh.matrixWorld)
        worst = Math.max(worst, a.distanceTo(b))
      }
      assert(worst < .0001, person.name + ' ' + take.name + ' diverged by ' + worst + ' m')
    }
    action.stop()
    actor.dispose()
  }
  return worst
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
  const error = await check(bytes, person, actions)
  const file = person.name + '.glb'
  await writeFile(join(out, file), new Uint8Array(bytes))
  const clips = actions.map(({ name, duration, loop, speed }) => ({ name, duration, loop: !!loop, speed }))
  const portrait = person.id && person.name + '.webp'
  if (portrait) await copyFile(join('public/addis', person.id + '.webp'), join(out, portrait))
  catalog.push({ ...person, file, portrait, clips })
  console.log(file, clips.length, 'clips, maximum sampled position error', (error * 1000).toFixed(5), 'mm')
  actor.dispose()
}
await copyFile('../LICENSE', join(out, 'LICENSE'))
await writeFile(join(out, 'cast.json'), JSON.stringify(catalog, null, 2) + '\n')
console.log(catalog.length, 'actors and', catalog.flatMap(c => c.clips).length, 'clips')
