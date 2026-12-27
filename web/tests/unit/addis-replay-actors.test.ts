import { PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { broadcastCamera } from '../../src/app/addis/camera'
import { makePast } from '../../src/app/addis/past'
import { makePerson } from '../../src/app/addis/people'
import { stageWitness } from '../../src/app/addis/replay-actors'
import { distance } from '../../src/app/addis/stories'

describe.each(['adwa', 'assembly', 'aksum', 'gondar'] as const)('%s replay', era => {
  const scene = makePast(era)
  const seeds = era === 'adwa' || era === 'gondar' ? [11, 13, 14, 15] : [18, 19, 20, 21]

  it.each([[390, 740], [1280, 720]] as const)('frames witnesses at %i × %i', (width, height) => {
    const portrait = width < height
    const camera = new PerspectiveCamera(portrait ? 68 : 55, width / height, .065, 700)
    const actors = seeds.map(seed => makePerson(seed, 'walk'))
    for (const t of [0, 2.5, 5]) {
      broadcastCamera(camera, era, t)
      camera.updateMatrixWorld()
      scene.animate(t, true, t)
      scene.root.updateMatrixWorld()
      const heads = actors.map((actor, i) => {
        const pose = stageWitness(era, i, t)
        actor.root.position.set(pose.x, .04, pose.z)
        actor.root.rotation.y = -pose.heading
        actor.animate(t, pose.speed, 0, pose.gesture)
        const head = actor.root.getObjectByName('head')!.getWorldPosition(new Vector3())
        const direction = head.clone().sub(camera.position)
        const ray = new Raycaster(camera.position, direction.normalize(), 0, head.distanceTo(camera.position) - .1)
        expect(ray.intersectObject(scene.root).find(hit => hit.object.visible)).toBeUndefined()
        return head.project(camera)
      })
      const framed = heads.filter(p => Math.abs(p.x) < .95 && Math.abs(p.y) < .8 && Math.abs(p.z) < 1)
      expect(framed.length).toBeGreaterThanOrEqual(portrait && era === 'assembly' ? 2 : 4)
      if (era === 'assembly') {
        const page = new Vector3(1.4, 1.7, -14.15).project(camera)
        expect(framed.every(p => p.y < page.y)).toBe(true)
        expect(framed.some(p => p.x < 0) && framed.some(p => p.x > 0)).toBe(true)
      }
      if (era === 'aksum') {
        const left = new Vector3(-7.6, 1.6, -26).project(camera)
        const right = new Vector3(7.6, 1.6, -26).project(camera)
        expect(framed.filter(p => p.x < left.x)).toHaveLength(2)
        expect(framed.filter(p => p.x > right.x)).toHaveLength(2)
      }
    }
  })

  it('keeps the cast clear of obstacles and holds the last pose', () => {
    for (const i of seeds.keys()) {
      for (let frame = 0; frame <= 50; frame++) {
        const { x, z } = stageWitness(era, i, frame / 10)
        const obstacle = scene.blocks.find(b => Math.abs(x - b.x) < b.w / 2 + .3 && Math.abs(z - b.z) < b.d / 2 + .3)
        expect(obstacle).toBeUndefined()
      }
      expect(stageWitness(era, i, 12)).toEqual(stageWitness(era, i, 5))
    }
  })
})

it('runs the messenger across the shot, then stops to signal', () => {
  const start = stageWitness('adwa', 0, 0)
  const arrival = stageWitness('adwa', 0, 3)
  expect(start.speed).toBeGreaterThan(2)
  expect(distance(start, arrival)).toBeGreaterThan(5)
  expect(arrival.speed).toBe(0)
  expect(arrival.gesture?.kind).toBe('wave')
  expect(stageWitness('adwa', 0, 5).gesture).toBeUndefined()
})
