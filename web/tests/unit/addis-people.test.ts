import { Box3, Color, Mesh, SkinnedMesh, Vector3, type Camera, type Group, type Object3D, type Scene } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { makePerson } from '../../src/app/addis/people'
import { riderStyles } from '../../src/app/addis/rider-style'

function bounds(root: Group) {
  root.updateMatrixWorld(true)
  return new Box3().setFromObject(root, true)
}

function point(root: Object3D, name: string) {
  return root.getObjectByName(name)!.getWorldPosition(new Vector3())
}

function relative(root: Group, name: string, origin: string) {
  return root.getObjectByName(origin)!.worldToLocal(point(root, name))
}

function pose(root: Group) {
  root.updateMatrixWorld(true)
  return (root.children[0] as SkinnedMesh).skeleton.bones.map(bone => bone.matrixWorld.toArray())
}

function palette(root: Group) {
  const colors = new Set<number>()
  const color = new Color()
  const mesh = root.getObjectByProperty('isMesh', true) as Mesh
  const attribute = mesh.geometry.getAttribute('color')
  for (let i = 0; i < attribute.count; i++) colors.add(color.fromBufferAttribute(attribute, i).getHex())
  return colors
}

describe('Rider styles', () => {
  it.each(['walk', 'bike', 'moto'] as const)('keeps the jacket, pack and %s motion in every style', mode => {
    const original = makePerson(0, mode)
    original.animate(.83, 1.6, .4)
    expect(palette(original.root)).toContain(0x8d4a30)
    for (const [index, style] of riderStyles.entries()) {
      const rider = makePerson(0, mode, '#127b74', index)
      const colors = palette(rider.root)
      expect(colors, style.name).toContain(style.skin)
      expect(colors, style.name).toContain(0x127b74)
      expect(colors, style.name).toContain(0x913f30)
      if (mode === 'moto') {
        expect(colors).toContain(0x73c6cc)
        expect(colors).not.toContain(0xf6dfbd)
      } else {
        expect(colors).toContain(0xf6dfbd)
      }
      rider.animate(.83, 1.6, .4)
      for (const joint of ['shoulder1', 'foot1', 'hand-1', 'head']) {
        expect(point(rider.root, joint), style.name).toEqual(point(original.root, joint))
      }
    }
  })

  it('ignores the rider style for neighbours, historical figures and the crowd', () => {
    for (const seed of [1, 4, 12, 19]) {
      const original = makePerson(seed, 'walk').root
      const styled = makePerson(seed, 'walk', undefined, 3).root
      expect(palette(styled)).toEqual(palette(original))
      expect(bounds(styled)).toEqual(bounds(original))
    }
  })

  it('frames each hairstyle and both shoulders, then releases the portrait on replacement or close', async () => {
    const render = vi.fn<(scene: Scene, camera: Camera) => void>()
    vi.doMock('three', async original => ({
      ...await original<typeof import('three')>(),
      WebGLRenderer: class {
        render = render
        setPixelRatio() {}
        setSize() {}
        dispose() {}
        forceContextLoss() {}
      },
    }))
    const { makeFitting } = await import('../../src/app/addis/fitting')
    vi.doUnmock('three')
    const getContext = vi.fn().mockReturnValueOnce(null).mockReturnValue({})
    const canvas = { getContext } as unknown as HTMLCanvasElement
    expect(() => makeFitting(canvas)).toThrow(/WebGL/)
    const mirror = makeFitting(canvas)
    const disposed = vi.fn()
    for (const [index, style] of riderStyles.entries()) {
      mirror.draw(index, '#127b74', 0)
      expect(disposed).toHaveBeenCalledTimes(index)
      const [scene, camera] = render.mock.lastCall!
      camera.updateMatrixWorld()
      const mesh = scene.getObjectByProperty('isSkinnedMesh', true) as SkinnedMesh
      mesh.geometry.addEventListener('dispose', disposed)
      const crown = new Box3().setFromObject(mesh, true).max.project(camera)
      expect(crown.y, style.name).toBeGreaterThan(.8)
      expect(crown.y, style.name).toBeLessThan(1)
      for (const joint of ['head', 'shoulder1', 'shoulder-1']) {
        const pos = point(mesh, joint).project(camera)
        expect(Math.max(Math.abs(pos.x), Math.abs(pos.y), Math.abs(pos.z)), style.name).toBeLessThan(1)
      }
      expect(point(mesh, 'shoulder1').project(camera).x).toBeLessThan(0)
      mirror.draw(index, '#127b74', Math.PI)
      expect(point(mesh, 'shoulder1').project(camera).x).toBeGreaterThan(0)
      expect(disposed).toHaveBeenCalledTimes(index)
    }
    mirror.dispose()
    expect(disposed).toHaveBeenCalledTimes(riderStyles.length)
    expect(render).toHaveBeenCalledTimes(riderStyles.length * 2)
  })
})

describe('Addis residents', () => {
  it('stands on the pavement at human scale and preserves caller placement', () => {
    const { root, animate } = makePerson(0, 'walk')
    const box = bounds(root)
    expect(box.min.y).toBeCloseTo(0, 4)
    expect(box.max.y).toBeCloseTo(1.74, 1)
    root.position.set(3, 2, -4)
    root.rotation.y = 1.2
    animate(1.25, 2, -.5)
    expect(root.position.toArray()).toEqual([3, 2, -4])
    expect(root.rotation.y).toBe(1.2)
  })

  it('keeps each recurring adult, historical figure and crowd member grounded in a single colored mesh', () => {
    const outfits = new Set<string>()
    for (let seed = 1; seed <= 24; seed++) {
      const { root, animate } = makePerson(seed, 'walk')
      const meshes: Mesh[] = []
      root.traverse(node => { if (node instanceof Mesh) meshes.push(node) })
      expect(meshes).toHaveLength(1)
      expect(meshes[0]!.material).toMatchObject({ vertexColors: true })
      if (seed >= 11 && seed <= 16) expect(palette(root)).toContain(0xfff7e4)
      if (seed <= 10) outfits.add([...palette(root)].sort().join())
      animate(1.4, 1.3, .5)
      const box = bounds(root)
      expect(box.min.y).toBeCloseTo(0, 4)
      expect(box.max.y).toBeGreaterThan(1.5)
      expect(box.max.y).toBeLessThan(2)
    }
    expect(outfits.size).toBe(10)
  })

  it('breathes at rest, then swaps the planted and swinging feet', () => {
    const { root, animate } = makePerson(0, 'walk')
    const head = point(root, 'head')
    const foot = point(root, 'foot1')
    animate(.6, 0, 0)
    expect(point(root, 'head').distanceTo(head)).toBeGreaterThan(.001)
    expect(point(root, 'foot1')).toEqual(foot)
    animate(.8, 1.4, 0)
    const right = point(root, 'foot1')
    const left = point(root, 'foot-1')
    expect(right.y - left.y).toBeGreaterThan(.06)
    animate(1.22, 1.4, 0)
    expect(point(root, 'foot-1').y - point(root, 'foot1').y).toBeGreaterThan(.06)
  })

  it('blinks briefly and keeps both eyes open for the portrait', () => {
    const { root, animate } = makePerson(1, 'walk')
    const mesh = root.children[0] as SkinnedMesh
    const face = root.getObjectByName('head')!
    const colors = mesh.geometry.getAttribute('color')
    const color = new Color()
    const whites = []
    for (let i = 0; i < colors.count; i++) {
      if (color.fromBufferAttribute(colors, i).getHex() === 0xf6dfbd) whites.push(i)
    }
    const heights = []
    for (let frame = 0; frame < 80; frame++) {
      animate(frame / 20, 0, 0)
      root.updateMatrixWorld(true)
      const points = whites.map(i => face.worldToLocal(mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld)))
      heights.push(new Box3().setFromPoints(points).getSize(new Vector3()).y)
    }
    expect(heights[10]).toBeGreaterThan(.01)
    expect(Math.min(...heights)).toBeLessThan(.004)
    expect(heights.filter(h => h < .01).length).toBeLessThan(5)
    expect(heights.at(-1)).toBeCloseTo(heights[10]!, 5)
  })

  it('waves above the shoulder with the palm facing out and shifts weight on planted feet', () => {
    const { root, animate } = makePerson(1, 'walk')
    const foot = point(root, 'foot1')
    const sideways: number[] = []
    for (let frame = 0; frame <= 32; frame++) {
      const elapsed = .6 + frame / 25
      animate(13 + elapsed, 0, 0, { kind: 'wave', elapsed })
      const wrist = point(root, 'hand1')
      expect(wrist.y).toBeGreaterThan(point(root, 'shoulder1').y + .14)
      expect(wrist.x).toBeGreaterThan(point(root, 'head').x + .21)
      const palm = new Vector3(-1, 0, 0).transformDirection(root.getObjectByName('hand1')!.matrixWorld)
      expect(palm.z).toBeLessThan(-.8)
      expect(point(root, 'foot1')).toEqual(foot)
      sideways.push(wrist.x)
    }
    const peaks = sideways.slice(1, -1).filter((x, i) => x > sideways[i]! && x > sideways[i + 2]!)
    expect(peaks.length).toBeGreaterThanOrEqual(2)
    expect(Math.max(...sideways) - Math.min(...sideways)).toBeGreaterThan(.14)
    expect(Math.abs(point(root, 'head').x)).toBeGreaterThan(.02)
  })

  it('nods briefly and brings the right hand across the chest for a longer welcome', () => {
    const { root, animate } = makePerson(7, 'walk')
    const face = root.getObjectByName('head')!
    const resting = point(root, 'head')
    animate(8, 0, 0, { kind: 'nod', elapsed: .4 })
    expect(face.rotation.x).toBeLessThan(-.24)
    expect(point(root, 'head').z).toBeLessThan(resting.z - .03)
    expect(point(root, 'hand1').y).toBeLessThan(1)
    animate(8.8, 0, 0, { kind: 'nod', elapsed: 1.2 })
    expect(Math.abs(face.rotation.x)).toBeLessThan(.05)
    for (const elapsed of [.8, 1.6]) {
      animate(9 + elapsed, 0, 0, { kind: 'welcome', elapsed })
      const hand = relative(root, 'hand1', 'torso')
      expect(hand.x).toBeLessThan(0)
      expect(hand.x).toBeGreaterThan(-.09)
      expect(hand.y).toBeGreaterThan(.34)
      expect(hand.y).toBeLessThan(.44)
      expect(hand.z).toBeLessThan(-.15)
      expect(hand.z).toBeGreaterThan(-.2)
      expect(point(root, 'head').z).toBeLessThan(resting.z - .04)
    }
  })

  it.each(['wave', 'welcome', 'nod'] as const)('keeps both arms in reach throughout the %s and settles into idle', kind => {
    const { root, animate } = makePerson(3, 'walk')
    const idle = makePerson(3, 'walk')
    const length = point(root, 'elbow1').distanceTo(point(root, 'hand1'))
    let previous = point(root, 'hand1')
    for (let frame = 0; frame <= 84; frame++) {
      const elapsed = frame / 30
      animate(elapsed, 0, 0, { kind, elapsed })
      const wrist = point(root, 'hand1')
      expect(wrist.distanceTo(previous)).toBeLessThan(.1)
      previous = wrist
      for (const s of [-1, 1]) {
        const elbow = point(root, 'elbow' + s)
        expect(elbow.distanceTo(point(root, 'shoulder' + s))).toBeCloseTo(length, 5)
        expect(elbow.distanceTo(point(root, 'hand' + s))).toBeCloseTo(length, 5)
        expect(point(root, 'hand' + s).distanceTo(point(root, 'head'))).toBeGreaterThan(.23)
      }
      if (frame === 0 || frame === 84) {
        idle.animate(elapsed, 0, 0)
        expect(pose(root)).toEqual(pose(idle.root))
      }
    }
  })

  it.each(['walk', 'bike', 'moto'] as const)('preserves the %s pose during travel', mode => {
    const actor = makePerson(4, mode)
    const control = makePerson(4, mode)
    for (const [time, speed] of [[.5, 0], [.9, 1.7], [1.2, -4]] as const) {
      actor.animate(time, speed, .6, { kind: 'wave', elapsed: time })
      control.animate(time, speed, .6)
      if (speed || mode !== 'walk') expect(pose(actor.root)).toEqual(pose(control.root))
    }
  })

  it.each(['walk', 'bike', 'moto'] as const)('keeps %s poses finite, grounded and recolorable', mode => {
    const { root, animate } = makePerson(0, mode, '#7f54e7')
    expect(palette(root)).toContain(0x7f54e7)
    for (let frame = 0; frame < 20; frame++) {
      const speed = mode === 'walk' ? 1.4 : 8
      animate(frame * .063, frame < 10 ? speed : -speed, Math.sin(frame * .54))
      const box = bounds(root)
      root.traverse(node => expect(node.matrixWorld.elements.every(Number.isFinite)).toBe(true))
      expect(box.min.y).toBeCloseTo(0, 2)
      expect(box.max.y).toBeGreaterThan(1.5)
      expect(box.max.y).toBeLessThan(1.85)
      expect(Math.max(-box.min.x, box.max.x)).toBeLessThan(.85)
      expect(Math.max(-box.min.z, box.max.z)).toBeLessThan(1.1)
    }
  })

  it('pushes off and lands again at running speed', () => {
    const { root, animate } = makePerson(0, 'walk')
    const ground = []
    for (let frame = 0; frame < 20; frame++) {
      animate(frame * .04, 5.3, 0)
      ground.push(bounds(root).min.y)
    }
    expect(Math.min(...ground)).toBeCloseTo(0, 4)
    expect(Math.max(...ground)).toBeGreaterThan(.04)
    expect(Math.max(...ground)).toBeLessThan(.18)
  })

  it.each(['bike', 'moto'] as const)('holds the %s grips and foot supports while steering and reversing', mode => {
    const { root, animate } = makePerson(0, mode)
    const support = mode === 'bike' ? 'pedal' : 'peg'
    const front = root.getObjectByName('front-wheel')!
    const rear = root.getObjectByName('rear-wheel')!
    expect(front.position.z).toBeLessThan(0)
    expect(rear.position.z).toBeGreaterThan(0)
    const start = point(root, 'foot1')
    const grip = relative(root, 'hand1', 'handlebars')
    animate(.35, 4, 0)
    expect(front.rotation.x).toBeLessThan(0)
    expect(rear.rotation.x).toBeLessThan(0)
    const travel = point(root, 'foot1').distanceTo(start)
    if (mode === 'bike') expect(travel).toBeGreaterThan(.15)
    else expect(travel).toBeCloseTo(0)
    for (const turn of [-1, 1]) {
      animate(.35, 4, turn)
      expect(front.rotation.y * turn).toBeLessThan(0)
      for (const side of [-1, 1]) {
        const hand = relative(root, 'hand' + side, 'handlebars')
        expect(hand.distanceTo(new Vector3(side * grip.x, grip.y, grip.z))).toBeLessThan(.001)
        const shoe = relative(root, 'foot' + side, support + side)
        expect(shoe.x).toBeCloseTo(0, 4)
        expect(shoe.y).toBeCloseTo(.095, 3)
        expect(shoe.z).toBeCloseTo(.078, 3)
      }
    }
    animate(.7, -4, 0)
    expect(front.rotation.x).toBeCloseTo(0)
    expect(rear.rotation.x).toBeCloseTo(0)
    expect(point(root, 'foot1').distanceTo(start)).toBeCloseTo(0)
  })

  it('releases the bone texture when the scene disposes geometry', () => {
    const { root } = makePerson(0, 'moto')
    const mesh = root.getObjectByProperty('isSkinnedMesh', true) as SkinnedMesh
    mesh.skeleton.computeBoneTexture()
    const disposed = vi.fn()
    mesh.skeleton.boneTexture!.addEventListener('dispose', disposed)
    mesh.geometry.dispose()
    expect(disposed).toHaveBeenCalledOnce()
  })
})

it('keeps Mahlet seated with her feet on the footplate when greeting the rider', () => {
  const mahlet = makePerson(26, 'chair')
  const chair = mahlet.root.getObjectByName('chair')!
  expect(chair).toBeDefined()
  const original = bounds(mahlet.root)
  expect(original.min.y).toBeGreaterThan(-.015)
  expect(original.max.y).toBeLessThan(1.52)
  expect(original.getSize(new Vector3()).z).toBeGreaterThan(.85)
  const right = point(mahlet.root, 'hand1')
  mahlet.animate(1.3, 0, 0, { kind: 'wave', elapsed: 1 })
  expect(point(mahlet.root, 'hand1').y).toBeGreaterThan(right.y + .3)
  for (const side of [-1, 1]) {
    const foot = relative(mahlet.root, 'foot' + side, 'chair')
    expect(foot.y).toBeCloseTo(.199, 3)
    expect(foot.z).toBeCloseTo(-.467, 3)
  }
  expect(mahlet.root.children).toHaveLength(1)
  mahlet.dispose()
})

it('holds an umbrella in the left hand while walking and keeps the greeting hand free', () => {
  const walker = makePerson(2, 'walk', undefined, 0, true)
  const { root } = walker
  for (const t of [.1, .3, .6, 1.0, 1.5, 2]) {
    walker.animate(t, t < 1 ? 1.32 : 0, 0, { kind: 'wave', elapsed: t })
    root.updateMatrixWorld(true)
    expect(point(root, 'hand-1').distanceTo(point(root, 'umbrella'))).toBeLessThan(.001)
    expect(bounds(root).max.y - point(root, 'head').y).toBeGreaterThan(.39)
  }
  expect(root.children).toHaveLength(1)
  expect(makePerson(2, 'walk').root.getObjectByName('umbrella')).toBeUndefined()
  expect(makePerson(0, 'bike', undefined, 0, true).root.getObjectByName('umbrella')).toBeUndefined()
  walker.dispose()
})
