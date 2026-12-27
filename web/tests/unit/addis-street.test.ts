import { PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { followCamera, speakerCamera } from '../../src/app/addis/camera'
import { groundAt } from '../../src/app/addis/terrain'
import { cityLimit } from '../../src/app/addis/city-plan'
import { makeCity } from '../../src/app/addis/city'
import { controls, createDrive } from '../../src/app/addis/drive'
import { begin, type Journey } from '../../src/app/addis/journey'
import { dropOff, markers, still, walkable } from '../../src/app/addis/navigation'
import { makeFleet } from '../../src/app/addis/traffic-engine'
import { residents, signOff, start, type Mode } from '../../src/app/addis/stories'

const { blocks } = makeCity()
const sites = markers({ ...begin(), done: [signOff.id] })

it('drops riders on a clear surface facing each stop, with both people in frame', () => {
  for (const site of sites) {
    const pose = dropOff(site)
    expect(walkable(pose, blocks, cityLimit), site.name).toBe(true)
    for (const [width, height] of [[390, 844], [1280, 720]] as const) {
      const camera = new PerspectiveCamera(width < height ? 68 : 55, width / height, .065, 700)
      const view = followCamera(camera, blocks, 'today', false)
      view(still(pose), pose.heading, 'bike', sites, 0)
      camera.updateMatrixWorld()
      const here = new Vector3(pose.x, groundAt(pose) + 1.48, pose.z).project(camera)
      const there = new Vector3(site.x, groundAt(site) + 1.55, site.z).project(camera)
      expect(Math.abs(here.x - there.x) * width / 2, site.name).toBeGreaterThan(65)
      for (const point of [here, there]) {
        expect(Math.abs(point.x), site.name).toBeLessThan(.88)
        expect(Math.abs(point.y), site.name).toBeLessThan(.73)
      }
    }
  }
})

it.each(residents.filter(r => r.outing))('updates directions and the drop-off when $name makes plans', person => {
  const s = { ...begin(), follow: person.id }
  const engine = createDrive({ blocks, draw() {}, dispose() {} }, s, false)
  const input = controls()
  engine.tick(s, sites, input, .05)
  const original = engine.snapshot(sites).path.at(-1)
  const going: Journey = { ...s, invitations: { [person.id]: 'friends' } }
  const stops = markers(going)
  const destination = stops.find(t => t.id === person.id)!
  expect(destination).toMatchObject({ x: person.outing!.x, z: person.outing!.z })
  expect(stops.filter(t => t.id === person.id)).toHaveLength(1)
  expect(walkable(destination, blocks, cityLimit)).toBe(true)
  expect(walkable(dropOff(destination), blocks, cityLimit)).toBe(true)
  engine.tick(going, stops, input, .05)
  const replan = engine.snapshot(stops).path.at(-1)
  expect(replan).not.toEqual(original)
  expect(replan).toMatchObject({ x: destination.x, z: destination.z })
  engine.place(dropOff(destination))
  expect(engine.snapshot(stops).near?.id).toBe(person.id)
})

it.each([
  ['bike', 'lily', 'nahom', 20],
  ['bike', 'spawn', 'saba', 60],
  ['moto', 'spawn', 'dawit', 30],
  ['moto', 'rahel', 'nahom', 30],
  ['moto', 'lily', 'aksum', 60],
  ['walk', 'dawit', 'eli', 10],
] as const)('guides a %s from %s to %s through traffic at %i Hz', (mode: Mode, from, to, hz) => {
  const origin = sites.find(site => site.id === from)
  const target = sites.find(site => site.id === to)!
  const s: Journey = { ...begin(), era: 'today', mode, follow: to, pose: origin ? dropOff(origin) : start }
  const { advance, cars } = makeFleet()
  const vehicles = cars.map(c => c.block)
  const input = controls()
  const engine = createDrive({
    blocks, vehicles, draw: (_, body, __, time) => advance(time, body), dispose() {},
  }, s, false)
  engine.render(s, sites)
  expect(engine.guide(target)).toBe(true)
  let status
  for (let i = 0; i < hz * 170 && !status; i++) {
    status = engine.tick(s, sites, input, 1 / hz)
    engine.render(s, sites)
    if (!walkable(engine.pose(), vehicles, cityLimit, .31)) throw new Error('A vehicle crossed the rider')
  }
  expect(status).toBe('arrived')
  expect(engine.snapshot(sites).near?.id).toBe(to)
})

it('keeps the speaker above phone choices or beside laptop choices at every stop', () => {
  for (const site of sites.filter(p => p.kind === 'talk')) {
    for (const [w, h, bottom] of [[320, 568, .32], [393, 659, .35], [390, 844, .35], [844, 390, 1], [1280, 720, 1]] as const) {
      const camera = new PerspectiveCamera(w < h ? 68 : 55, w / h, .065, 700)
      speakerCamera(camera, still(dropOff(site)), site, blocks, w, h)
      camera.updateMatrixWorld()
      for (const y of [1.03, 1.89]) {
        const point = new Vector3(site.x, y, site.z).project(camera)
        expect((1 - point.y) / 2).toBeGreaterThan(0)
        expect((1 - point.y) / 2).toBeLessThan(bottom)
        expect((point.x + 1) / 2).toBeLessThan(w < h ? .55 : .4)
      }
    }
  }
})

it('rests only when guidance, manual movement, and camera turns have settled', () => {
  const s = begin()
  const drive = createDrive({ blocks, draw() {}, dispose() {} }, s, false)
  const input = controls()
  expect(drive.atRest(input)).toBe(true)
  input.look = .8
  expect(drive.atRest(input)).toBe(false)
  for (let i = 0; i < 80; i++) drive.tick(s, sites, input, 1 / 60)
  expect(drive.atRest(input)).toBe(true)
  input.stick.y = -1
  drive.tick(s, sites, input, .1)
  input.stick.y = 0
  expect(drive.atRest(input)).toBe(false)
  drive.tick(s, sites, input, .1)
  expect(drive.atRest(input)).toBe(true)
  drive.guide(sites[0]!)
  expect(drive.atRest(input)).toBe(false)
})

it('keeps the stop control available when passing a different contact during guidance', () => {
  const s = { ...begin(), follow: 'almaz' }
  const drive = createDrive({ blocks, draw() {}, dispose() {} }, s, false)
  const target = sites.find(p => p.id === 'almaz')!
  const dawit = sites.find(p => p.id === 'dawit')!
  drive.place(dropOff(dawit))
  expect(drive.snapshot(sites).near?.id).toBe('dawit')
  expect(drive.guide(target)).toBe(true)
  expect(drive.snapshot(sites).near).toBeUndefined()
  drive.stop()
  expect(drive.snapshot(sites).near?.id).toBe('dawit')
})
