import { describe, expect, it } from 'vitest'
import { cityScene } from '../../src/app/addis/atlas-city'
import { makeCity } from '../../src/app/addis/city'
import { cityLimit, meeting, offset } from '../../src/app/addis/city-plan'
import { ednaCafe, mall, market, stalls } from '../../src/app/addis/city-layout'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { controls, createDrive } from '../../src/app/addis/drive'
import { begin, type Journey } from '../../src/app/addis/journey'
import { deliver, marketPin, marketReward, orders, pack, startMarket, validMarket, worku } from '../../src/app/addis/market'
import { goods, marketPhrases } from '../../src/app/addis/market-stock'
import { angle, dropOff, markers, nearby, objective, routeTo, walkable, type Spot } from '../../src/app/addis/navigation'
import { makeSidewalks, walkerCount } from '../../src/app/addis/sidewalks'
import { distance, gameClips } from '../../src/app/addis/stories'

for (const [name, scene] of [['street', makeCity], ['aerial', cityScene]] as const) describe(name, () => {
  const { blocks } = scene()
  it('keeps the mall, café, twenty counters and their aisles in the same place', () => {
    expect(walkable(mall, blocks, cityLimit)).toBe(false)
    expect(walkable(offset(mall, ednaCafe.x, ednaCafe.z), blocks, cityLimit)).toBe(false)
    expect(walkable(offset(mall, -4, 13.33), blocks, cityLimit)).toBe(true)
    expect(stalls).toHaveLength(20)
    for (const { x, z, approach } of stalls) {
      expect(walkable(offset(market, x, z), blocks, cityLimit)).toBe(false)
      expect(walkable(approach, blocks, cityLimit, .66)).toBe(true)
    }
  })

  it('can leave a narrow aisle for Hana after steering close to either counter', () => {
    for (const x of [-3.93, -3.07]) {
      const from = offset(market, x, -12.44)
      expect(walkable(from, blocks, cityLimit)).toBe(true)
      expect(walkable(from, blocks, cityLimit, .66)).toBe(false)
      const path = routeTo(from, meeting.hana, blocks, cityLimit)
      expect(path.at(-1)).toEqual(meeting.hana)
      let previous = from
      for (const point of path) {
        const n = Math.ceil(distance(previous, point) * 10)
        for (let i = 1; i <= n; i++) {
          const x = previous.x + (point.x - previous.x) * i / n
          const z = previous.z + (point.z - previous.z) * i / n
          if (!walkable({ x, z }, blocks, cityLimit)) throw Error('Blocked at ' + x + ', ' + z)
        }
        previous = point
      }
    }
  })

  it('walks every pair of counters and each entrance trip without leaving the market or hitting a counter', () => {
    const input = controls()
    const origins = [...stalls.map(s => s.approach), dropOff(meeting.almaz)]
    let journeys = 0, longest = 0
    for (const [i, p] of origins.entries()) for (const [j, stall] of stalls.entries()) {
      if (i === j) continue
      const pose = { ...p, heading: angle(p, market) }
      const state: Journey = { ...begin(), era: 'today', mode: 'walk', pose, follow: 'market' }
      const site: Spot = { ...stall.approach, id: 'market', name: 'stall', kind: 'stall', done: false,
        label: 'Shop', counter: offset(market, stall.x, stall.z) }
      const sites = [site]
      const drive = createDrive({ blocks, draw() {}, dispose() {} }, state, false)
      if (!drive.guide(site)) throw Error('No path from ' + i + ' to ' + j)
      let event
      const hz = 30
      for (let frame = 0; frame < 22 * hz; frame++) {
        event = drive.tick(state, sites, input, 1 / hz)
        if (distance(drive.pose(), market) > 25) throw Error('Detour via the street from ' + i + ' to ' + j)
        if (event) {
          longest = Math.max(longest, frame / hz)
          break
        }
      }
      if (event !== 'arrived' || nearby(drive.pose(), sites) !== site) throw Error('Blocked from ' + i + ' to ' + j)
      journeys++
    }
    expect(journeys).toBe(400)
    expect(longest).toBeLessThan(20)
  })
})

it('bundles each label and shopping phrase once, including the distractors', () => {
  for (const cue of [...Object.values(goods), ...marketPhrases]) {
    expect(gameClips.filter(c => c.id === cue.id && c.kind === cue.kind)).toHaveLength(1)
  }
  for (const order of orders) for (const seller of order.sellers) {
    expect(new Set(seller.choices).size).toBe(3)
    expect(seller.choices).toContain(seller.need)
    expect(seller.stall).not.toBe(worku)
    expect(stalls[seller.stall]).toBeDefined()
  }
})

function permutations(items: number[]): number[][] {
  return !items.length ? [[]] : items.flatMap(item =>
    permutations(items.filter(n => n !== item)).map(rest => [item, ...rest]))
}

it('accepts every shopping sequence, checks the bag on reload and pays each order only once', () => {
  const first = begin()
  expect(startMarket(first, 1)).toBe(first)
  let sequences = 0
  for (const [id, order] of orders.entries()) {
    for (const sequence of permutations(order.sellers.map((_, i) => i))) {
      let s: Journey = { ...first, market: { finished: id } }
      for (const i of sequence) {
        const seller = order.sellers[i]!
        s = startMarket(s, id, i)
        const site = objective(s, markers(s))!
        expect(site.name).toContain(seller.name)
        expect(pack(s, seller.need)).toBe(s)
        s = { ...s, pose: dropOff(site) }
        expect(deliver(s)).toBe(s)
        expect(pack(s, seller.choices.find(label => label !== seller.need)!)).toBe(s)
        s = pack(s, seller.need)
        expect(startMarket(s, id, i)).toBe(s)
        const saved = resumeRide({ revision: 'market', state: JSON.parse(JSON.stringify(s)) })
        expect(saved.failed).toBeUndefined()
        s = saved.ride
        expect(s.market?.basket?.picked).toContain(i)
      }
      const pin = marketPin(s)!
      expect(pin.name).toContain('Worku')
      expect(deliver(s)).toBe(s)
      const atHome = { ...s, pose: dropOff(pin) }
      const complete = deliver(atHome)
      expect(complete).toMatchObject({ market: { finished: id + 1 }, xp: 10 + marketReward, earned: marketReward, done: [] })
      expect(deliver(complete)).toBe(complete)
      const replay = { ...atHome, market: { finished: id + 1, basket: atHome.market!.basket } }
      expect(deliver(replay).xp).toBe(replay.xp)
      sequences++
    }
  }
  expect(sequences).toBe(54)
})

it('does not restore nonexistent orders, unearned progress or a repeated item', () => {
  for (const basket of [
    { order: 1, picked: [], next: 0 }, { order: 0, picked: [1, 1], next: 2 },
    { order: 0, picked: [0], next: 0 }, { order: 0, picked: [9], next: 2 },
    { order: 0, picked: [], next: 3 }, { order: 0, picked: [0, 1, 2], next: -1 },
  ]) expect(validMarket({ finished: 0, basket })).toBe(false)
  expect(resumeRide({ revision: 'market', state: { ...begin(), follow: 'market' } }).failed).toBe(true)
})

it('brings the seller to the correct counter within the existing crowd budget', () => {
  const crowd = makeSidewalks()
  for (const [index, order] of orders.entries()) {
    for (const [next, seller] of order.sellers.entries()) {
      const state = startMarket({ ...begin(), market: { finished: index } }, index, next)
      const pin = marketPin(state)!
      const people = crowd(18, pin, markers(state), market)
      expect(people).toHaveLength(walkerCount)
      expect(people).toContain(stalls[seller.stall]!.seller)
      const place = people.find(p => p === stalls[seller.stall]!.seller)!
      expect(distance(place, pin.counter!)).toBeLessThan(1.5)
      expect(distance(place, pin)).toBeGreaterThan(3)
    }
  }
})
