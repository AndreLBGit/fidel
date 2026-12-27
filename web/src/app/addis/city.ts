import { shopsAndCourt } from './city-buildings'
import { boulevard, horizon } from './city-gardens'
import { landmarks } from './city-landmarks'
import { City, type Block } from './city-mesh'
import { roads, streets } from './city-streets'
import type { Group } from 'three'

const landmarkLots = [
  [125, 125], [125, -125], [25, -225], [-125, 75], [-125, -125], [125, 225], [-175, -125],
  [-25, 25], [-75, 25], [-25, 75], [-75, 75],
] as const

export function makeCity(evening = false): { root: Group; blocks: Block[] } {
  const city = new City(evening)
  roads(city)
  for (const x of streets) for (const z of streets) {
    for (const [turn, [dx, dz]] of ([[25, -25], [-25, -25], [-25, 25], [25, 25]] as const).entries()) {
      const cx = x + dx, cz = z + dz
      const lot = city.site(cx, cz, turn).at(-25, 25)
      const bole = x === 100 && z > 0
      boulevard(lot, bole, cx === 125 && cz === 125)
      if (!landmarkLots.some(([lx, lz]) => lx === cx && lz === cz)) {
        shopsAndCourt(lot, bole || (x >= 0 && lot.random() < 0.41))
      }
    }
  }
  landmarks(city)
  horizon(city)
  return city.build()
}
