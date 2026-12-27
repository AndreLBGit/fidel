import { expect, it } from 'vitest'
import { Mesh } from 'three'
import { makeCity } from '../../src/app/addis/city'
import { departure, meeting } from '../../src/app/addis/city-plan'
import { detailLevels, pixelRatio, renderBudget } from '../../src/app/addis/render-budget'

it('scales down on sustained stalls, keeps 30 Hz steady and recovers after sustained headroom', () => {
  const sample = renderBudget()
  function frames(n: number, ms: number, moving = true) {
    let detail
    for (let i = 0; i < n; i++) detail = sample(ms, moving)
    return detail!
  }
  const best = detailLevels.at(-1)
  expect(frames(180, 33.34)).toBe(best)
  expect(frames(1, 210)).toBe(best)
  expect(frames(120, 16.7)).toBe(best)
  expect(frames(100, 66.6, false)).toBe(best)
  expect(frames(1, 1700)).toBe(best)
  expect(frames(3, 140)).toBe(detailLevels[0])
  expect(frames(90, 33.34)).toBe(detailLevels[0])
  expect(frames(120, 16.67)).toBe(detailLevels[1])
  expect(frames(240, 16.67)).toBe(best)
})

it.each([['riding', true], ['standing still', false]])('steps down when every frame takes longer than half a second while %s', (_, moving) => {
  const sample = renderBudget()
  const seen = Array.from({ length: 3 }, () => sample(900, moving))
  expect(seen).toEqual([detailLevels.at(-1), detailLevels.at(-1), detailLevels[0]])
})

it('keeps full detail when long pauses come one at a time', () => {
  const sample = renderBudget()
  for (let pause = 0; pause < 6; pause++) {
    expect(sample(4000, false)).toBe(detailLevels.at(-1))
    for (let i = 0; i < 10; i++) expect(sample(16.7, true)).toBe(detailLevels.at(-1))
  }
})

it('keeps high density screens within budget while preserving the camera aspect ratio', () => {
  for (const detail of detailLevels) {
    for (const [w, h, dpr] of [[390, 844, 3], [1920, 1080, 2], [320, 480, 1], [3840, 2160, 2]] as const) {
      const scale = pixelRatio(detail, w, h, dpr)
      expect(scale).toBeGreaterThan(0)
      expect(scale).toBeLessThanOrEqual(1.8)
      expect(Math.floor(w * scale) * Math.floor(h * scale)).toBeLessThanOrEqual(detail.pixels)
      expect(Math.floor(w * scale) / Math.floor(h * scale)).toBeCloseTo(w / h, 2)
    }
  }
})

it('retains the ground and skyline at every tested camera position and restores detail on return', () => {
  const city = makeCity()
  const meshes = city.root.children.filter(o => o instanceof Mesh)
  const indexes = meshes.map(m => m.geometry.index)
  for (const spot of [departure, ...Object.values(meeting), { x: -390, z: 390 }]) {
    const counts = detailLevels.map(detail => {
      city.frame(spot, detail)
      expect(city.ridge.visible).toBe(true)
      let total = 0, nearby = 0
      for (const mesh of meshes) {
        const { drawRange, index, boundingBox } = mesh.geometry
        const count = Math.min(drawRange.count, index!.count)
        if (mesh.visible) total += count
        if (!boundingBox || spot.x < boundingBox.min.x || spot.z < boundingBox.min.z ||
          spot.x > boundingBox.max.x || spot.z > boundingBox.max.z) continue
        expect(mesh.visible).toBe(true)
        expect(count).toBe(index!.count)
        nearby++
      }
      expect(nearby).toBeGreaterThan(0)
      return total / 3
    })
    expect(counts).toEqual([...counts].sort((a, b) => a - b))
    expect(counts[0]).toBeLessThan(counts.at(-1)!)
    expect(counts[0]).toBeGreaterThan(1000)
  }
  meshes.forEach((m, i) => expect(m.geometry.index).toBe(indexes[i]))
})
