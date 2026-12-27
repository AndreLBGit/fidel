import { expect, it } from 'vitest'
import { makeCity } from '../../src/app/addis/city'
import { shower } from '../../src/app/addis/rain'
import { detailLevels } from '../../src/app/addis/render-budget'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { begin } from '../../src/app/addis/journey'

it('keeps the same streets, landmarks and collision map wet or dry', () => {
  const dry = makeCity()
  const wet = makeCity(false, true)
  expect(dry.rain).toBeUndefined()
  expect(wet.rain).toBeDefined()
  expect(wet.blocks).toEqual(dry.blocks)
  expect(wet.root.children.length).toBeLessThanOrEqual(dry.root.children.length)
  wet.rain!.dispose()
})

it('lowers shower density with the rendering budget using the same GPU buffer', () => {
  const { drops, update } = shower()
  update(0, detailLevels[3])
  const max = drops.geometry.drawRange.count
  const vertices = drops.geometry.getAttribute('position')
  expect(max).toBe(vertices.count)
  update(5, detailLevels[0])
  expect(drops.geometry.drawRange.count).toBeLessThan(max)
  expect(drops.geometry.getAttribute('position')).toBe(vertices)
  expect(drops.material.depthWrite).toBe(false)
  expect(drops.material.uniforms.clock?.value).toBe(5)
})

it('preserves a local weather choice but rejects malformed values', () => {
  for (const rain of [undefined, false, true]) {
    const state = { ...begin(), rain }
    expect(resumeRide({ revision: 'weather', state }).ride).toEqual(state)
  }
  expect(resumeRide({ revision: 'bad', state: { ...begin(), rain: 'storm' } }).failed).toBe(true)
})
