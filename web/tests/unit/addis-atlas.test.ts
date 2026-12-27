import { afterEach, expect, it, vi } from 'vitest'
import { cityLimit, islandRadius, roads, offset, roundabouts } from '../../src/app/addis/city-plan'
import { makeAtlas } from '../../src/app/addis/atlas'
import { answer, begin, enter, finishMemory, type Journey } from '../../src/app/addis/journey'
import { limit, markers, move, nearby, routeTo, still, walkable } from '../../src/app/addis/navigation'
import { allMemories, signOff, pastEvent, pastGate, pastGuide, start } from '../../src/app/addis/stories'

function surface() {
  const labels = new Map<string, { x: number; y: number }>()
  const shapes: number[][] = []
  type Matrix = [number, number, number, number, number, number]
  let matrix: Matrix = [1, 0, 0, 1, 0, 0]
  const stack: Matrix[] = []
  function multiply(a: number, b: number, c: number, d: number, x: number, y: number) {
    const [u, v, w, h, tx, ty] = matrix
    matrix = [a * u + b * w, a * v + b * h, c * u + d * w, c * v + d * h, x * u + y * w + tx, x * v + y * h + ty]
  }
  const context = {
    save() { stack.push(matrix) },
    restore() { matrix = stack.pop()! },
    setTransform(...values: Matrix) { matrix = values },
    translate(x: number, y: number) { multiply(1, 0, 0, 1, x, y) },
    scale(x: number, y: number) { multiply(x, 0, 0, y, 0, 0) },
    rotate(t: number) { multiply(Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0) },
    fillText(label: string, x: number, y: number) {
      const [u, v, w, h, tx, ty] = matrix
      labels.set(label, { x: x * u + y * w + tx, y: x * v + y * h + ty })
    },
    measureText(text: string) { return { width: text.length * 9 } },
    beginPath() {}, fill() {}, stroke() {}, roundRect() {}, arc() {}, setLineDash() {},
    fillRect(...values: number[]) { shapes.push(values) },
    moveTo(...values: number[]) { shapes.push(values) },
    lineTo(...values: number[]) { shapes.push(values) },
    ellipse(...values: number[]) { shapes.push(values) },
  }
  const element = { clientWidth: 390, clientHeight: 700, width: 0, height: 0, getContext: () => context }
  const canvas = element as unknown as HTMLCanvasElement
  return { canvas, element, labels, shapes }
}

afterEach(() => vi.unstubAllGlobals())

it('keeps every street and conversation open, including the first ride up the cycle lane', () => {
  const { canvas } = surface()
  const { blocks } = makeAtlas(canvas, 'today')
  expect(blocks.length).toBeGreaterThan(0)
  for (const block of blocks) {
    expect(walkable(block, blocks, cityLimit)).toBe(false)
  }
  for (const road of roads) {
    for (const lane of [-6.6, 0, 6.6]) for (let d = 0; d < road.length; d++) {
      const p = offset(road, lane, d)
      if (roundabouts.some(at => Math.hypot(at.x - p.x, at.z - p.z) < islandRadius + .75)) continue
      if (!walkable(p, blocks, cityLimit)) throw Error('Blocked ' + road.streetName)
    }
  }
  for (const island of roundabouts) expect(walkable(island, blocks, cityLimit)).toBe(false)
  const body = still(start)
  const sites = markers(begin())
  for (const site of sites) expect(walkable(site, blocks, cityLimit)).toBe(true)
  for (let i = 0; i < 115; i++) move(body, 'bike', [], 1, 0, false, 1 / 60, blocks, cityLimit)
  expect(nearby(body, sites)?.id).toBe('hana')
})

it('tracks client size, caps pixel density, and keeps a person ahead on screen as the camera turns', () => {
  const { canvas, element, labels } = surface()
  const atlas = makeAtlas(canvas, 'today')
  const s = begin()
  const hana = markers(s)[0]!
  vi.stubGlobal('devicePixelRatio', 3)
  atlas.draw(s, still({ x: hana.x, z: hana.z + 10, heading: 0 }), [hana], 2, 0)
  expect([canvas.width, canvas.height]).toEqual([780, 1400])
  expect(labels.get('Hana')?.x).toBeCloseTo(390)
  expect(labels.get('Hana')?.y).toBeLessThan(700)
  element.clientWidth = 870
  element.clientHeight = 490
  labels.clear()
  vi.stubGlobal('devicePixelRatio', 1)
  atlas.draw(s, still({ x: hana.x - 10, z: hana.z, heading: 0 }), [hana], 3, Math.PI / 2)
  expect([canvas.width, canvas.height]).toEqual([870, 490])
  expect(labels.get('Hana')?.x).toBeCloseTo(435)
  expect(labels.get('Hana')?.y).toBeLessThan(245)
  atlas.dispose()
})

it.each(allMemories)('keeps the $id aisle open and animates the set after the event', story => {
  const { canvas, shapes } = surface()
  const atlas = makeAtlas(canvas, story.id)
  const edge = limit(story.id)
  for (const b of atlas.blocks) expect(Math.abs(b.x) - b.w / 2).toBeGreaterThanOrEqual(4.48)
  expect(routeTo(pastGate, pastGuide, atlas.blocks, edge)).toEqual([pastGuide])
  expect(routeTo(pastGuide, pastEvent, atlas.blocks, edge)).toEqual([pastEvent])
  const rider = begin()
  if (story.id === 'gondar') rider.done.push(signOff.id)
  const state = answer(enter(rider, story.id), story.id, story.task.answer).state
  const finished = finishMemory(state, story.correct).state
  const body = still({ ...pastEvent, heading: 0 })
  function scene(s: Journey, time: number) {
    atlas.draw(s, body, [], time, 0)
    return shapes.splice(0)
  }
  const before = scene(state, 12)
  scene(finished, 10)
  const after = scene(finished, 12)
  scene(state, 11)
  scene(finished, 11.25)
  const midway = scene(finished, 12)
  expect(after).not.toEqual(before)
  expect(midway).not.toEqual(before)
  expect(midway).not.toEqual(after)
})
