import { expect, it } from 'vitest'
import { begin } from '../../src/app/addis/journey'
import { markers } from '../../src/app/addis/navigation'
import { signOff } from '../../src/app/addis/stories'
import { mapPins } from '../../src/app/addis/pins'

it('keeps every city stop tappable on small maps, even next to the rider', () => {
  for (const size of [180, 198, 220, 225, 240, 268, 320, 384]) {
    const points = markers({ ...begin(), done: [signOff.id] }).map(p => ({
      x: (.5 + p.x / 500) * size, z: (.5 + p.z / 500) * size,
    }))
    for (const player of points) {
      const pins = mapPins(points, player, size)
      for (const [i, pin] of pins.entries()) {
        expect(pin.x).toBeGreaterThan(21)
        expect(pin.z).toBeGreaterThan(21)
        expect(Math.max(pin.x, pin.z)).toBeLessThan(size - 21)
        expect(Math.hypot(pin.x - player.x, pin.z - player.z)).toBeGreaterThanOrEqual(28)
        for (const other of pins.slice(i + 1)) {
          expect(Math.max(Math.abs(pin.x - other.x), Math.abs(pin.z - other.z))).toBeGreaterThanOrEqual(44)
        }
      }
    }
  }
})
