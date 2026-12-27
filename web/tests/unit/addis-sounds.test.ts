import { expect, it } from 'vitest'
import { mixFor, movementSample } from '../../src/app/addis/sounds'

it('leaves the street behind, follows the ride, and makes room for every conversation', () => {
  for (const mode of ['walk', 'bike', 'moto'] as const) {
    expect(mixFor('avenue', 'today', mode, 0, false).level).toBeGreaterThan(0)
    expect(mixFor('avenue', 'adwa', mode, 1, false).level).toBe(0)
    expect(mixFor(mode, 'today', mode, 6, false).level).toBeGreaterThan(0)
    expect(mixFor(mode, 'today', mode, -6, false)).toEqual(mixFor(mode, 'today', mode, 6, false))
    expect(mixFor(mode, 'today', mode, 6, false).rate).toBeGreaterThan(mixFor(mode, 'today', mode, 1, false).rate)
    for (const track of ['walk', 'bike', 'moto', 'avenue'] as const) {
      expect(mixFor(track, 'today', mode, 6, true).level).toBe(0)
      if (track !== mode && track !== 'avenue') expect(mixFor(track, 'today', mode, 6, false).level).toBe(0)
    }
    let peak = 0
    for (let i = 0; i < 24000; i++) {
      peak = Math.max(peak, Math.abs(movementSample(mode, i / 24000, Math.sin(i))))
    }
    expect(peak).toBeGreaterThan(.05)
    expect(peak).toBeLessThan(.8)
  }
})
