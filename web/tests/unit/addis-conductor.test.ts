import { describe, expect, it } from 'vitest'
import { districts } from '../../src/app/addis/city-plan'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { begin, enter, fidelAward, type Journey } from '../../src/app/addis/journey'
import { learnedReplies } from '../../src/app/addis/stories'
import {
  AMHARIC_SIGN_BONUS,
  BUNDLE_BONUS,
  FRAGILE_BONUS,
  FULL_VAN_BONUS,
  OFF_ROUTE_PENALTY,
  PRIORITY_BONUS,
  PRIORITY_SKIP_PENALTY,
  alightingCounts,
  claimShiftReward,
  clearSelection,
  clearedShifts,
  coachingTip,
  departStop,
  isShiftCleared,
  occupiedSeats,
  previewDeparture,
  ridePoints,
  routeFit,
  seatBreakdown,
  shiftById,
  shiftDoneId,
  shiftRank,
  shifts,
  startShift,
  toggleGroup,
  type ShiftId,
  type ShiftState,
  type SignMode,
} from '../../src/app/addis/conductor-engine'

function legalSubsets(state: ShiftState): ShiftState[] {
  const results: ShiftState[] = []
  const queue = state.queue
  function dfs(index: number, current: ShiftState) {
    if (index === queue.length) {
      results.push(current)
      return
    }
    dfs(index + 1, current)
    const next = toggleGroup(current, queue[index]!.id)
    if (next !== current) dfs(index + 1, next)
  }
  dfs(0, state)
  return results
}

function solveOptimal(shiftId: ShiftId, signMode: SignMode = 'bilingual', seed = 0): { best: ShiftState; path: string[][] } {
  const start = startShift(shiftId, { signMode, seed })
  let best: ShiftState | null = null
  let bestPath: string[][] = []

  function search(state: ShiftState, chosen: string[][]) {
    if (state.phase === 'finished') {
      if (!best || state.score > best.score) {
        best = state
        bestPath = chosen
      }
      return
    }
    for (const candidate of legalSubsets(state)) {
      const next = departStop(candidate)
      search(next, [...chosen, [...candidate.selectedIds]])
    }
  }

  search(start, [])
  return { best: best!, path: bestPath }
}

function runReckless(shiftId: ShiftId, seed = 0): ShiftState {
  let state = startShift(shiftId, { seed })
  while (state.phase === 'active') {
    for (const group of state.queue) {
      state = toggleGroup(state, group.id)
    }
    state = departStop(state)
  }
  return state
}

function runLongHaulOnly(shiftId: ShiftId): ShiftState {
  const shift = shiftById(shiftId)
  let state = startShift(shiftId)
  while (state.phase === 'active') {
    const valid = state.queue
      .filter(g => routeFit(shift, state.stopIndex, g.destination) === 'ahead')
      .sort((a, b) => {
        const distA = shift.stops.findIndex(s => s.place === a.destination.place) - state.stopIndex
        const distB = shift.stops.findIndex(s => s.place === b.destination.place) - state.stopIndex
        return ridePoints(b.riders, distB) - ridePoints(a.riders, distA)
      })
    for (const g of valid) {
      state = toggleGroup(state, g.id)
    }
    state = departStop(state)
  }
  return state
}

function runSensiblePlay(shiftId: ShiftId, seed = 0): ShiftState {
  const shift = shiftById(shiftId)
  let state = startShift(shiftId, { seed })
  while (state.phase === 'active') {
    const valid = state.queue
      .filter(g => routeFit(shift, state.stopIndex, g.destination) === 'ahead')
      .sort((a, b) => {
        if (a.request === 'priority' && b.request !== 'priority') return -1
        if (b.request === 'priority' && a.request !== 'priority') return 1
        const distA = shift.stops.findIndex(s => s.place === a.destination.place) - state.stopIndex
        const distB = shift.stops.findIndex(s => s.place === b.destination.place) - state.stopIndex
        return distA - distB
      })
    for (const g of valid) {
      state = toggleGroup(state, g.id)
    }
    state = departStop(state)
  }
  return state
}

function runIdle(shiftId: ShiftId): ShiftState {
  let state = startShift(shiftId)
  while (state.phase === 'active') {
    state = departStop(state)
  }
  return state
}

describe('Addis minibus conductor mode', () => {
  it('uses real city-plan districts with exact bilingual labels across 3 distinct routes', () => {
    const byPlace = new Map(districts.map(d => [d.place, d]))
    expect(shifts).toHaveLength(3)
    const airport = shiftById('bole').stops
    expect(airport.map(p => p.place)).toEqual(['Stadium', 'Meskel Square', 'Africa Avenue', 'Wollo Sefer', 'Bole', 'Bole Airport'])
    expect(airport.every((p, i) => !i || p.x > airport[i - 1]!.x)).toBe(true)

    const allRouteStops = new Set<string>()
    for (const shift of shifts) {
      expect(shift.doneId).toBe(`shift-${shift.id}`)
      expect(shift.stops).toHaveLength(6)
      expect(shift.curbs).toHaveLength(5)
      expect(new Set(shift.stops.map(s => s.place)).size).toBe(6)

      for (const stop of shift.stops) {
        const source = byPlace.get(stop.place)
        expect(source, stop.place).toBeDefined()
        expect(stop.am).toBe(source!.am)
        expect(stop.x).toBe(source!.x)
        expect(stop.z).toBe(source!.z)
        allRouteStops.add(stop.place)
      }

      let offRouteCount = 0
      let passedCount = 0
      const requests = new Set<string>()
      for (let i = 0; i < shift.curbs.length; i++) {
        const curb = shift.curbs[i]!
        expect(curb.length).toBeGreaterThanOrEqual(4)
        for (const group of curb) {
          const source = byPlace.get(group.destination.place)
          expect(source, group.id).toBeDefined()
          expect(group.destination.am).toBe(source!.am)
          expect(group.seats).toBe(group.riders + (group.request === 'bundles' ? 1 : 0))
          const fit = routeFit(shift, i, group.destination)
          if (fit === 'off-route') offRouteCount++
          if (fit === 'passed') passedCount++
          if (fit !== 'ahead') expect(group.request).toBe('none')
          if (group.request !== 'none') requests.add(group.request)
        }
      }
      expect(offRouteCount).toBeGreaterThanOrEqual(1)
      expect(passedCount).toBeGreaterThanOrEqual(1)
      expect(requests).toEqual(new Set(['priority', 'bundles', 'fragile']))
    }

    expect(allRouteStops.size).toBe(18)
  })

  it.each(shifts)('proves $id has attainable Gold high scores and fair room to fall short', shift => {
    const { best: optBilingual } = solveOptimal(shift.id, 'bilingual', 0)
    const { best: optSeeded } = solveOptimal(shift.id, 'bilingual', 4)
    const { best: optAmharic } = solveOptimal(shift.id, 'amharic', 0)

    expect(optBilingual.phase).toBe('finished')
    expect(optBilingual.cleared).toBe(true)
    expect(optBilingual.aboard).toEqual([])
    expect(optBilingual.stats.offRouteMistakes).toBe(0)
    expect(optBilingual.score).toBeGreaterThanOrEqual(shift.gold)
    expect(shiftRank(optBilingual)).toBe('gold')
    expect(optSeeded.score).toBe(optBilingual.score)
    expect(optAmharic.score).toBeGreaterThan(optBilingual.score)
    expect(optAmharic.stats.signBonusPoints).toBeGreaterThan(0)

    expect(shift.target).toBeLessThan(shift.silver)
    expect(shift.silver).toBeLessThan(shift.gold)
    expect(shift.gold).toBeLessThanOrEqual(optBilingual.score)

    const sensible = runSensiblePlay(shift.id)
    expect(sensible.phase).toBe('finished')
    expect(sensible.cleared).toBe(true)
    expect(sensible.score).toBeGreaterThanOrEqual(shift.target)
    expect(sensible.score).toBeLessThan(shift.gold)
    expect(['bronze', 'silver']).toContain(shiftRank(sensible))

    const longHaul = runLongHaulOnly(shift.id)
    expect(longHaul.phase).toBe('finished')
    expect(longHaul.cleared).toBe(false)
    expect(longHaul.score).toBeLessThan(shift.target)
    expect(longHaul.score).toBeLessThan(optBilingual.score)

    const reckless = runReckless(shift.id)
    expect(reckless.phase).toBe('finished')
    expect(reckless.cleared).toBe(false)
    expect(shiftRank(reckless)).toBe('short')
    expect(reckless.score).toBeLessThan(shift.target)
    expect(reckless.stats.offRouteMistakes).toBeGreaterThan(0)

    const idle = runIdle(shift.id)
    expect(idle.cleared).toBe(false)
    expect(idle.score).toBe(0)
    expect(shiftRank(idle)).toBe('short')
    expect(departStop(idle)).toBe(idle)
    expect(toggleGroup(idle, 'any')).toBe(idle)
    expect(clearSelection(idle)).toBe(idle)
  })

  it('enforces seat capacity, bundle seats, selection clearing, and seat visual slots', () => {
    let state = startShift('highland')
    expect(shiftById('highland').capacity).toBe(8)

    state = toggleGroup(state, 'h0-visitors')
    state = toggleGroup(state, 'h0-elder')
    state = toggleGroup(state, 'h0-office')
    expect(previewDeparture(state).occupiedAfter).toBe(8)
    expect(previewDeparture(state).freeAfter).toBe(0)
    expect(previewDeparture(state).fullVan).toBe(true)

    const overflow = toggleGroup(state, 'h0-off')
    expect(overflow).toBe(state)

    const slots = seatBreakdown(state)
    expect(slots).toHaveLength(8)
    expect(slots.filter(slot => slot.kind === 'boarding')).toHaveLength(8)

    const deselected = toggleGroup(state, 'h0-visitors')
    expect(previewDeparture(deselected).freeAfter).toBe(3)
    const cleared = clearSelection(deselected)
    expect(cleared.selectedIds).toEqual([])
    expect(seatBreakdown(cleared).every(slot => slot.kind === 'empty')).toBe(true)

    const afterStop0 = departStop(state)
    expect(occupiedSeats(afterStop0.aboard)).toBe(3)
    expect(afterStop0.score).toBe(
      ridePoints(1, 1) + ridePoints(4, 1) + PRIORITY_BONUS + FULL_VAN_BONUS,
    )
    expect(alightingCounts(afterStop0)[5]).toEqual({ riders: 3, seats: 3 })

    const withBundle = toggleGroup(afterStop0, 'h1-weavers')
    expect(previewDeparture(withBundle).selectedSeats).toBe(3)
    expect(seatBreakdown(withBundle).some(slot => slot.kind === 'boarding-bundle')).toBe(true)

    const afterStop1 = departStop(withBundle)
    expect(alightingCounts(afterStop1)[3]).toEqual({ riders: 2, seats: 3 })
    const slotsNextAlighting = seatBreakdown(afterStop1)
    expect(slotsNextAlighting.some(slot => slot.kind === 'alighting')).toBe(true)
    expect(slotsNextAlighting.some(slot => slot.kind === 'alighting-bundle')).toBe(true)
  })

  it('resolves fragile vs full-van tradeoff, off-route penalties, priority skips, and Amharic bonuses', () => {
    let roomy = startShift('crosstown', { signMode: 'amharic' })
    roomy = toggleGroup(roomy, 'c0-clinic')
    roomy = toggleGroup(roomy, 'c0-binders')
    expect(previewDeparture(roomy).freeAfter).toBe(4)
    expect(previewDeparture(roomy).roomyCount).toBe(1)
    expect(previewDeparture(roomy).fullVan).toBe(false)

    const afterRoomy = departStop(roomy)
    expect(afterRoomy.lastLeg?.roomyMet).toBe(1)
    expect(afterRoomy.lastLeg?.fullVan).toBe(false)
    expect(afterRoomy.lastLeg?.signBonus).toBe(AMHARIC_SIGN_BONUS)
    expect(afterRoomy.score).toBe(ridePoints(4, 1) + FRAGILE_BONUS + AMHARIC_SIGN_BONUS)

    let packed = startShift('crosstown')
    packed = toggleGroup(packed, 'c0-long')
    packed = toggleGroup(packed, 'c0-clinic')
    packed = toggleGroup(packed, 'c0-binders')
    expect(previewDeparture(packed).fullVan).toBe(true)
    expect(previewDeparture(packed).roomyLost).toBe(1)

    const afterPacked = departStop(packed)
    expect(afterPacked.lastLeg?.fullVan).toBe(true)
    expect(afterPacked.lastLeg?.roomyMet).toBe(0)
    expect(afterPacked.lastLeg?.roomyMissed).toBe(1)
    expect(afterPacked.score).toBe(ridePoints(4, 1) + FULL_VAN_BONUS)

    let offRoute = startShift('crosstown', { signMode: 'amharic' })
    offRoute = toggleGroup(offRoute, 'c0-off')
    const afterOff = departStop(offRoute)
    expect(afterOff.lastLeg?.offRouteCaught).toBe(1)
    expect(afterOff.lastLeg?.penaltyPoints).toBe(OFF_ROUTE_PENALTY)
    expect(afterOff.lastLeg?.signBonus).toBe(0)
    expect(afterOff.aboard).toEqual([])
    expect(afterOff.score).toBe(0)
    expect(coachingTip(afterOff)).toContain('destination sign')

    let skipPriority = startShift('bole')
    skipPriority = toggleGroup(skipPriority, 'b0-fans')
    const afterSkip = departStop(skipPriority)
    expect(afterSkip.lastLeg?.priorityMissed).toBe(1)
    expect(afterSkip.lastLeg?.penaltyPoints).toBe(PRIORITY_SKIP_PENALTY)
    expect(afterSkip.score).toBe(ridePoints(3, 1) - PRIORITY_SKIP_PENALTY)
    expect(coachingTip(afterSkip)).toContain('priority')

    let bundleRun = startShift('bole')
    bundleRun = toggleGroup(bundleRun, 'b0-travelers')
    for (let i = 0; i < 5; i++) bundleRun = departStop(bundleRun)
    expect(bundleRun.lastLeg?.alightedPoints).toBe(ridePoints(4, 5) + BUNDLE_BONUS)

    let passedRun = startShift('bole')
    passedRun = departStop(passedRun)
    passedRun = departStop(passedRun)
    passedRun = toggleGroup(passedRun, 'b2-passed')
    const afterPassed = departStop(passedRun)
    expect(afterPassed.lastLeg?.offRouteCaught).toBe(1)
    expect(afterPassed.lastLeg?.notes.some(n => n.text.includes('already passed'))).toBe(true)
  })

  it('deterministically varies curb card order by seed without altering available groups', () => {
    const base = startShift('bole', { seed: 0 })
    const seededA = startShift('bole', { seed: 2 })
    const seededB = startShift('bole', { seed: 2 })
    expect(seededA.queue.map(g => g.id)).toEqual(seededB.queue.map(g => g.id))
    expect([...seededA.queue.map(g => g.id)].sort()).toEqual([...base.queue.map(g => g.id)].sort())
  })

  it('claims one-time game XP via shift-* Journey.done flags without touching learning XP, pose, or bonds', () => {
    let journey: Journey = begin()
    const initialXp = journey.xp
    const initialPose = { ...journey.pose }
    let expectedGain = 0

    expect(clearedShifts(journey)).toBe(0)

    const failed = runReckless('bole')
    const noReward = claimShiftReward(journey, failed)
    expect(noReward).toEqual({ state: journey, xp: 0, firstClear: false, doneId: 'shift-bole' })
    expect(noReward.state).toBe(journey)

    const active = startShift('bole')
    const midRun = claimShiftReward(journey, active)
    expect(midRun.firstClear).toBe(false)
    expect(midRun.state).toBe(journey)

    for (let i = 0; i < shifts.length; i++) {
      const shift = shifts[i]!
      const { best } = solveOptimal(shift.id)
      const first = claimShiftReward(journey, best)
      expect(first.firstClear).toBe(true)
      expect(first.xp).toBe(shift.reward)
      expect(first.doneId).toBe(shiftDoneId(shift.id))
      expect(first.state.done).toContain(shift.doneId)
      expect(fidelAward(shift.doneId)).toBe(0)

      journey = first.state
      expectedGain += shift.reward
      expect(journey.xp).toBe(initialXp + expectedGain)
      expect(journey.earned).toBe(expectedGain)
      expect(journey.pose).toEqual(initialPose)
      expect(journey.bonds).toEqual({})
      expect(isShiftCleared(journey, shift.id)).toBe(true)
      expect(clearedShifts(journey)).toBe(i + 1)

      const repeat = claimShiftReward(journey, best)
      expect(repeat.firstClear).toBe(false)
      expect(repeat.xp).toBe(0)
      expect(repeat.state).toBe(journey)
      expect(journey.done.filter(id => id === shift.doneId)).toHaveLength(1)
    }

    expect(clearedShifts(journey)).toBe(3)
    expect(learnedReplies(journey.done)).toEqual([])

    const serialized = JSON.parse(JSON.stringify({ revision: 'rev-conductor', state: journey }))
    const resumed = resumeRide(serialized)
    expect(resumed.failed).toBeUndefined()
    expect(resumed.ride).toEqual(journey)

    const inPast = enter(journey, 'adwa')
    expect(resumeRide({ revision: 'rev-past', state: inPast }).failed).toBeUndefined()
  })
})
