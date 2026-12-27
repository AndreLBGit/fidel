import { districts } from './city-plan'
import type { Journey } from './journey'

export type ShiftId = 'bole' | 'crosstown' | 'highland'
export type ShiftDoneId = `shift-${ShiftId}`
export type SignMode = 'bilingual' | 'amharic'
export type RiderRequest = 'none' | 'priority' | 'bundles' | 'fragile'
export type ShiftPhase = 'active' | 'finished'
export type ShiftRank = 'short' | 'bronze' | 'silver' | 'gold'
export type RouteFit = 'ahead' | 'passed' | 'off-route'

export interface StopPlace {
  place: string
  am: string
  x: number
  z: number
}

export interface CurbGroup {
  id: string
  label: string
  riders: number
  seats: number
  destination: StopPlace
  request: RiderRequest
}

export interface ShiftDefinition {
  id: ShiftId
  doneId: ShiftDoneId
  name: string
  tagline: string
  capacity: number
  reward: number
  target: number
  silver: number
  gold: number
  stops: readonly StopPlace[]
  curbs: readonly (readonly CurbGroup[])[]
}

export interface AboardGroup {
  group: CurbGroup
  boardedAt: number
  destIndex: number
  basePoints: number
  bundleBonus: number
}

export interface LegNote {
  kind: 'good' | 'warn' | 'info'
  text: string
}

export interface LegSummary {
  fromStop: StopPlace
  toStop: StopPlace
  boardedRiders: number
  alightedRiders: number
  alightedPoints: number
  bonusPoints: number
  penaltyPoints: number
  netPoints: number
  offRouteCaught: number
  priorityMissed: number
  fullVan: boolean
  roomyMet: number
  roomyMissed: number
  signBonus: number
  notes: readonly LegNote[]
}

export interface ShiftStats {
  ridersServed: number
  groupsServed: number
  requestsMet: number
  priorityMissed: number
  offRouteMistakes: number
  fullVanLegs: number
  roomyLegs: number
  signBonusPoints: number
  seatLegsUsed: number
  seatLegsTotal: number
}

export interface ShiftState {
  shiftId: ShiftId
  signMode: SignMode
  seed: number
  phase: ShiftPhase
  stopIndex: number
  score: number
  aboard: readonly AboardGroup[]
  selectedIds: readonly string[]
  queue: readonly CurbGroup[]
  lastLeg: LegSummary | null
  stats: ShiftStats
  cleared: boolean
}

export interface DeparturePreview {
  selectedCount: number
  selectedRiders: number
  selectedSeats: number
  occupiedNow: number
  occupiedAfter: number
  freeNow: number
  freeAfter: number
  fullVan: boolean
  roomyCount: number
  roomyLost: number
  prioritySkipped: number
  nextAlightingSeats: number
  nextAlightingRiders: number
}

export type SeatKind =
  | 'empty'
  | 'aboard'
  | 'bundle'
  | 'alighting'
  | 'alighting-bundle'
  | 'boarding'
  | 'boarding-bundle'

export interface SeatSlot {
  index: number
  kind: SeatKind
  destIndex: number | null
}

export interface ShiftReward {
  state: Journey
  xp: number
  firstClear: boolean
  doneId: ShiftDoneId
}

export const PRIORITY_BONUS = 12
export const PRIORITY_SKIP_PENALTY = 8
export const BUNDLE_BONUS = 14
export const FRAGILE_BONUS = 16
export const FULL_VAN_BONUS = 10
export const OFF_ROUTE_PENALTY = 25
export const AMHARIC_SIGN_BONUS = 5

const districtMap = new Map<string, StopPlace>(districts.map(d => [d.place, d]))

function place(name: string): StopPlace {
  const found = districtMap.get(name)
  if (!found) throw new Error(`Unknown city-plan district: ${name}`)
  return found
}

interface GroupSpec {
  id: string
  label: string
  riders: number
  to: string
  request?: RiderRequest
}

function group(spec: GroupSpec): CurbGroup {
  const request = spec.request ?? 'none'
  const extraSeat = request === 'bundles' ? 1 : 0
  return {
    id: spec.id,
    label: spec.label,
    riders: spec.riders,
    seats: spec.riders + extraSeat,
    destination: place(spec.to),
    request,
  }
}

export const shifts: readonly ShiftDefinition[] = [
  {
    id: 'bole',
    doneId: 'shift-bole',
    name: 'Bole Corridor',
    tagline: 'Steady hops toward the airport. Balance luggage bundles and stop turnover.',
    capacity: 10,
    reward: 14,
    target: 365,
    silver: 415,
    gold: 450,
    stops: [
      place('Stadium'),
      place('Meskel Square'),
      place('Africa Avenue'),
      place('Wollo Sefer'),
      place('Bole'),
      place('Bole Airport'),
    ],
    curbs: [
      [
        group({ id: 'b0-travelers', label: 'Airport travelers', riders: 4, to: 'Bole Airport', request: 'bundles' }),
        group({ id: 'b0-off', label: 'Bookshop clerks', riders: 2, to: 'Arada' }),
        group({ id: 'b0-fans', label: 'Match crowd', riders: 3, to: 'Meskel Square' }),
        group({ id: 'b0-elder', label: 'Elder & niece', riders: 2, to: 'Africa Avenue', request: 'priority' }),
      ],
      [
        group({ id: 'b1-bakers', label: 'Pastry bakers', riders: 2, to: 'Africa Avenue', request: 'fragile' }),
        group({ id: 'b1-office', label: 'Office crew', riders: 4, to: 'Wollo Sefer' }),
        group({ id: 'b1-tailor', label: 'Tailor', riders: 2, to: 'Bole', request: 'bundles' }),
        group({ id: 'b1-students', label: 'Students', riders: 2, to: 'Africa Avenue' }),
      ],
      [
        group({ id: 'b2-passed', label: 'Vendors', riders: 3, to: 'Stadium' }),
        group({ id: 'b2-elder', label: 'Elder', riders: 1, to: 'Wollo Sefer', request: 'priority' }),
        group({ id: 'b2-crew', label: 'Radio crew', riders: 3, to: 'Bole', request: 'fragile' }),
        group({ id: 'b2-shoppers', label: 'Shoppers', riders: 3, to: 'Wollo Sefer' }),
      ],
      [
        group({ id: 'b3-roasters', label: 'Coffee roasters', riders: 2, to: 'Bole', request: 'bundles' }),
        group({ id: 'b3-flyers', label: 'Flight crew', riders: 3, to: 'Bole Airport' }),
        group({ id: 'b3-off', label: 'Market crew', riders: 2, to: 'Megenagna' }),
        group({ id: 'b3-runners', label: 'Print runners', riders: 3, to: 'Bole' }),
      ],
      [
        group({ id: 'b4-elder', label: 'Grandmother', riders: 1, to: 'Bole Airport', request: 'priority' }),
        group({ id: 'b4-musicians', label: 'Musicians', riders: 2, to: 'Bole Airport', request: 'fragile' }),
        group({ id: 'b4-family', label: 'Traveling family', riders: 4, to: 'Bole Airport', request: 'bundles' }),
        group({ id: 'b4-staff', label: 'Gate staff', riders: 3, to: 'Bole Airport' }),
      ],
    ],
  },
  {
    id: 'crosstown',
    doneId: 'shift-crosstown',
    name: 'East-West Line',
    tagline: 'Busy crosstown hubs surge mid-route. Save seats early and watch wrong-way signs.',
    capacity: 10,
    reward: 18,
    target: 410,
    silver: 455,
    gold: 490,
    stops: [
      place('Lideta'),
      place('Mexico Square'),
      place('Kazanchis'),
      place('Urael'),
      place('Hayahulet'),
      place('Megenagna'),
    ],
    curbs: [
      [
        group({ id: 'c0-off', label: 'Builders', riders: 3, to: 'Gotera' }),
        group({ id: 'c0-long', label: 'Market crew', riders: 4, to: 'Megenagna' }),
        group({ id: 'c0-clinic', label: 'Clinic staff', riders: 4, to: 'Mexico Square' }),
        group({ id: 'c0-binders', label: 'Bookbinders', riders: 2, to: 'Kazanchis', request: 'fragile' }),
      ],
      [
        group({ id: 'c1-elder', label: 'Elder', riders: 1, to: 'Kazanchis', request: 'priority' }),
        group({ id: 'c1-off', label: 'Commuters', riders: 2, to: 'Bole Airport' }),
        group({ id: 'c1-students', label: 'Students', riders: 4, to: 'Kazanchis' }),
        group({ id: 'c1-spices', label: 'Spice traders', riders: 3, to: 'Urael', request: 'bundles' }),
      ],
      [
        group({ id: 'c2-sound', label: 'Sound crew', riders: 2, to: 'Urael', request: 'fragile' }),
        group({ id: 'c2-passed', label: 'Shoppers', riders: 2, to: 'Lideta' }),
        group({ id: 'c2-clerks', label: 'Clerks', riders: 3, to: 'Hayahulet' }),
        group({ id: 'c2-runners', label: 'Shop runners', riders: 3, to: 'Urael' }),
      ],
      [
        group({ id: 'c3-passed', label: 'Travelers', riders: 3, to: 'Mexico Square' }),
        group({ id: 'c3-elder', label: 'Elder couple', riders: 2, to: 'Hayahulet', request: 'priority' }),
        group({ id: 'c3-weavers', label: 'Basket weavers', riders: 2, to: 'Megenagna', request: 'bundles' }),
        group({ id: 'c3-cafe', label: 'Café staff', riders: 4, to: 'Hayahulet' }),
      ],
      [
        group({ id: 'c4-elder', label: 'Elder', riders: 1, to: 'Megenagna', request: 'priority' }),
        group({ id: 'c4-photo', label: 'Photographers', riders: 2, to: 'Megenagna', request: 'fragile' }),
        group({ id: 'c4-crowd', label: 'Evening crowd', riders: 4, to: 'Megenagna' }),
        group({ id: 'c4-fruit', label: 'Fruit sellers', riders: 2, to: 'Megenagna', request: 'bundles' }),
      ],
    ],
  },
  {
    id: 'highland',
    doneId: 'shift-highland',
    name: 'Hilltop Climb',
    tagline: 'Compact 8-seat van heading north to Sidist Kilo. Every open seat counts.',
    capacity: 8,
    reward: 22,
    target: 380,
    silver: 410,
    gold: 432,
    stops: [
      place('Sar Bet'),
      place('African Union'),
      place('Churchill Avenue'),
      place('Arada'),
      place('Arat Kilo'),
      place('Sidist Kilo'),
    ],
    curbs: [
      [
        group({ id: 'h0-off', label: 'Tailors', riders: 2, to: 'Bole' }),
        group({ id: 'h0-visitors', label: 'Visitors', riders: 3, to: 'Sidist Kilo' }),
        group({ id: 'h0-elder', label: 'Elder', riders: 1, to: 'African Union', request: 'priority' }),
        group({ id: 'h0-office', label: 'Office crew', riders: 4, to: 'African Union' }),
      ],
      [
        group({ id: 'h1-press', label: 'Press crew', riders: 2, to: 'Churchill Avenue', request: 'fragile' }),
        group({ id: 'h1-off', label: 'Commuters', riders: 2, to: 'Gullele' }),
        group({ id: 'h1-weavers', label: 'Carpet weavers', riders: 2, to: 'Arada', request: 'bundles' }),
        group({ id: 'h1-couriers', label: 'Couriers', riders: 3, to: 'Churchill Avenue' }),
      ],
      [
        group({ id: 'h2-elder', label: 'Elder', riders: 1, to: 'Arada', request: 'priority' }),
        group({ id: 'h2-passed', label: 'Vendors', riders: 2, to: 'Sar Bet' }),
        group({ id: 'h2-records', label: 'Record buyers', riders: 2, to: 'Arada', request: 'fragile' }),
        group({ id: 'h2-books', label: 'Book fair trio', riders: 3, to: 'Arat Kilo' }),
      ],
      [
        group({ id: 'h3-elder', label: 'Elder', riders: 1, to: 'Arat Kilo', request: 'priority' }),
        group({ id: 'h3-coffee', label: 'Pottery carrier', riders: 1, to: 'Sidist Kilo', request: 'fragile' }),
        group({ id: 'h3-students', label: 'Students', riders: 3, to: 'Arat Kilo' }),
        group({ id: 'h3-bakers', label: 'Bakers', riders: 2, to: 'Sidist Kilo', request: 'bundles' }),
      ],
      [
        group({ id: 'h4-passed', label: 'Clerks', riders: 2, to: 'Churchill Avenue' }),
        group({ id: 'h4-elder', label: 'Elder', riders: 1, to: 'Sidist Kilo', request: 'priority' }),
        group({ id: 'h4-lab', label: 'Lab students', riders: 2, to: 'Sidist Kilo', request: 'fragile' }),
        group({ id: 'h4-class', label: 'Study group', riders: 4, to: 'Sidist Kilo' }),
      ],
    ],
  },
]

export function shiftById(id: ShiftId): ShiftDefinition {
  const found = shifts.find(shift => shift.id === id)
  if (!found) throw new Error(`Unknown shift: ${id}`)
  return found
}

export function shiftDoneId(id: ShiftId): ShiftDoneId {
  return shiftById(id).doneId
}

export function isShiftCleared(s: Journey, id: ShiftId): boolean {
  return s.done.includes(shiftDoneId(id))
}

export function clearedShifts(s: Journey): number {
  return shifts.filter(shift => s.done.includes(shift.doneId)).length
}

export function ridePoints(riders: number, legs: number): number {
  return riders * (10 + 2 * legs)
}

export function routeFit(shift: ShiftDefinition, stopIndex: number, destination: StopPlace): RouteFit {
  const destIndex = shift.stops.findIndex(stop => stop.place === destination.place)
  if (destIndex === -1) return 'off-route'
  return destIndex > stopIndex ? 'ahead' : 'passed'
}

function orderQueue(groups: readonly CurbGroup[], seed: number, stopIndex: number): CurbGroup[] {
  const copy = [...groups]
  if (seed <= 0) return copy
  let state = (seed * 2654435761 + (stopIndex + 1) * 40503) >>> 0
  for (let i = copy.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const j = state % (i + 1)
    const tmp = copy[i]!
    copy[i] = copy[j]!
    copy[j] = tmp
  }
  return copy
}

export function occupiedSeats(aboard: readonly AboardGroup[]): number {
  return aboard.reduce((sum, entry) => sum + entry.group.seats, 0)
}

export function startShift(
  shiftId: ShiftId,
  options?: { signMode?: SignMode; seed?: number },
): ShiftState {
  const shift = shiftById(shiftId)
  const seed = Math.max(0, Math.floor(options?.seed ?? 0))
  return {
    shiftId,
    signMode: options?.signMode ?? 'bilingual',
    seed,
    phase: 'active',
    stopIndex: 0,
    score: 0,
    aboard: [],
    selectedIds: [],
    queue: orderQueue(shift.curbs[0]!, seed, 0),
    lastLeg: null,
    stats: {
      ridersServed: 0,
      groupsServed: 0,
      requestsMet: 0,
      priorityMissed: 0,
      offRouteMistakes: 0,
      fullVanLegs: 0,
      roomyLegs: 0,
      signBonusPoints: 0,
      seatLegsUsed: 0,
      seatLegsTotal: 0,
    },
    cleared: false,
  }
}

export function previewDeparture(state: ShiftState): DeparturePreview {
  const shift = shiftById(state.shiftId)
  const selected = state.queue.filter(g => state.selectedIds.includes(g.id))
  const occupiedNow = occupiedSeats(state.aboard)
  const selectedSeats = selected.reduce((sum, g) => sum + g.seats, 0)
  const selectedRiders = selected.reduce((sum, g) => sum + g.riders, 0)
  const occupiedAfter = occupiedNow + selectedSeats
  const freeNow = shift.capacity - occupiedNow
  const freeAfter = shift.capacity - occupiedAfter
  const fullVan = selected.length > 0 && occupiedAfter === shift.capacity
  const fragileSelected = selected.filter(g => g.request === 'fragile').length
  const roomyCount = freeAfter >= 1 ? fragileSelected : 0
  const roomyLost = freeAfter === 0 ? fragileSelected : 0
  const prioritySkipped = state.queue.filter(
    g => g.request === 'priority' && !state.selectedIds.includes(g.id),
  ).length
  const nextStop = state.stopIndex + 1
  const alightingNext = state.aboard.filter(entry => entry.destIndex === nextStop)
  const nextAlightingSeats = alightingNext.reduce((sum, entry) => sum + entry.group.seats, 0)
  const nextAlightingRiders = alightingNext.reduce((sum, entry) => sum + entry.group.riders, 0)
  return {
    selectedCount: selected.length,
    selectedRiders,
    selectedSeats,
    occupiedNow,
    occupiedAfter,
    freeNow,
    freeAfter,
    fullVan,
    roomyCount,
    roomyLost,
    prioritySkipped,
    nextAlightingSeats,
    nextAlightingRiders,
  }
}

export function toggleGroup(state: ShiftState, groupId: string): ShiftState {
  if (state.phase !== 'active') return state
  const target = state.queue.find(g => g.id === groupId)
  if (!target) return state
  if (state.selectedIds.includes(groupId)) {
    return { ...state, selectedIds: state.selectedIds.filter(id => id !== groupId) }
  }
  const preview = previewDeparture(state)
  if (target.seats > preview.freeAfter) return state
  return { ...state, selectedIds: [...state.selectedIds, groupId] }
}

export function clearSelection(state: ShiftState): ShiftState {
  if (state.phase !== 'active' || state.selectedIds.length === 0) return state
  return { ...state, selectedIds: [] }
}

export function departStop(state: ShiftState): ShiftState {
  if (state.phase !== 'active') return state
  const shift = shiftById(state.shiftId)
  const fromStop = shift.stops[state.stopIndex]!
  const nextIndex = state.stopIndex + 1
  const toStop = shift.stops[nextIndex]!
  const selected = state.queue.filter(g => state.selectedIds.includes(g.id))

  const notes: LegNote[] = []
  let bonusPoints = 0
  let penaltyPoints = 0
  let boardedRiders = 0
  let offRouteCaught = 0
  let roomyMet = 0
  let roomyMissed = 0
  let requestsMetDelta = 0

  const validBoarded: AboardGroup[] = []
  let offRouteSeats = 0

  for (const g of selected) {
    const fit = routeFit(shift, state.stopIndex, g.destination)
    if (fit !== 'ahead') {
      offRouteCaught += 1
      offRouteSeats += g.seats
      penaltyPoints += OFF_ROUTE_PENALTY
      notes.push({
        kind: 'warn',
        text:
          fit === 'passed'
            ? `${g.label} wanted ${g.destination.place} (already passed). Alighted early (-${OFF_ROUTE_PENALTY}).`
            : `${g.label} wanted ${g.destination.place} (off this route). Alighted early (-${OFF_ROUTE_PENALTY}).`,
      })
      continue
    }
    const destIndex = shift.stops.findIndex(stop => stop.place === g.destination.place)
    const legs = destIndex - state.stopIndex
    boardedRiders += g.riders
    validBoarded.push({
      group: g,
      boardedAt: state.stopIndex,
      destIndex,
      basePoints: ridePoints(g.riders, legs),
      bundleBonus: g.request === 'bundles' ? BUNDLE_BONUS : 0,
    })
    if (g.request === 'priority') {
      bonusPoints += PRIORITY_BONUS
      requestsMetDelta += 1
      notes.push({ kind: 'good', text: `Priority boarded (${g.label}) +${PRIORITY_BONUS}` })
    }
  }

  const occupiedLeaving = occupiedSeats(state.aboard) + validBoarded.reduce((s, e) => s + e.group.seats, 0) + offRouteSeats
  const freeLeaving = shift.capacity - occupiedLeaving

  for (const entry of validBoarded) {
    if (entry.group.request !== 'fragile') continue
    if (freeLeaving >= 1) {
      bonusPoints += FRAGILE_BONUS
      roomyMet += 1
      requestsMetDelta += 1
      notes.push({ kind: 'good', text: `Roomy ride kept for ${entry.group.label} +${FRAGILE_BONUS}` })
    } else {
      roomyMissed += 1
      notes.push({ kind: 'info', text: `Packed tight: ${entry.group.label} missed the roomy bonus` })
    }
  }

  const fullVan = validBoarded.length > 0 && offRouteCaught === 0 && occupiedLeaving === shift.capacity
  if (fullVan) {
    bonusPoints += FULL_VAN_BONUS
    notes.push({ kind: 'good', text: `Full van departure +${FULL_VAN_BONUS}` })
  }

  const prioritySkipped = state.queue.filter(
    g => g.request === 'priority' && !state.selectedIds.includes(g.id),
  )
  if (prioritySkipped.length > 0) {
    const loss = prioritySkipped.length * PRIORITY_SKIP_PENALTY
    penaltyPoints += loss
    notes.push({
      kind: 'warn',
      text: `Left ${prioritySkipped.length} priority ${prioritySkipped.length === 1 ? 'group' : 'groups'} waiting (-${loss})`,
    })
  }

  const signBonus =
    state.signMode === 'amharic' && validBoarded.length > 0 && offRouteCaught === 0
      ? AMHARIC_SIGN_BONUS
      : 0
  if (signBonus > 0) {
    bonusPoints += signBonus
    notes.push({ kind: 'good', text: `Amharic sign read +${signBonus}` })
  }

  const carrying = [...state.aboard, ...validBoarded]
  const alighting = carrying.filter(entry => entry.destIndex === nextIndex)
  const staying = carrying.filter(entry => entry.destIndex > nextIndex)

  let alightedRiders = 0
  let alightedPoints = 0
  let deliveredBundles = 0
  for (const entry of alighting) {
    alightedRiders += entry.group.riders
    alightedPoints += entry.basePoints + entry.bundleBonus
    if (entry.bundleBonus > 0) {
      deliveredBundles += 1
      requestsMetDelta += 1
    }
  }

  if (alightedRiders > 0) {
    notes.unshift({
      kind: 'good',
      text: `${alightedRiders} ${alightedRiders === 1 ? 'rider' : 'riders'} alighted at ${toStop.place} (+${alightedPoints}${deliveredBundles > 0 ? ', bundles safe' : ''})`,
    })
  } else if (notes.length === 0) {
    notes.push({ kind: 'info', text: `Rolled on to ${toStop.place}.` })
  }

  const netPoints = alightedPoints + bonusPoints - penaltyPoints
  const score = Math.max(0, state.score + netPoints)
  const finished = nextIndex >= shift.stops.length - 1

  const stats: ShiftStats = {
    ridersServed: state.stats.ridersServed + alightedRiders,
    groupsServed: state.stats.groupsServed + alighting.length,
    requestsMet: state.stats.requestsMet + requestsMetDelta,
    priorityMissed: state.stats.priorityMissed + prioritySkipped.length,
    offRouteMistakes: state.stats.offRouteMistakes + offRouteCaught,
    fullVanLegs: state.stats.fullVanLegs + (fullVan ? 1 : 0),
    roomyLegs: state.stats.roomyLegs + roomyMet,
    signBonusPoints: state.stats.signBonusPoints + signBonus,
    seatLegsUsed: state.stats.seatLegsUsed + occupiedLeaving,
    seatLegsTotal: state.stats.seatLegsTotal + shift.capacity,
  }

  return {
    ...state,
    phase: finished ? 'finished' : 'active',
    stopIndex: nextIndex,
    score,
    aboard: staying,
    selectedIds: [],
    queue: finished ? [] : orderQueue(shift.curbs[nextIndex]!, state.seed, nextIndex),
    lastLeg: {
      fromStop,
      toStop,
      boardedRiders,
      alightedRiders,
      alightedPoints,
      bonusPoints,
      penaltyPoints,
      netPoints,
      offRouteCaught,
      priorityMissed: prioritySkipped.length,
      fullVan,
      roomyMet,
      roomyMissed,
      signBonus,
      notes,
    },
    stats,
    cleared: finished && score >= shift.target,
  }
}

export function seatBreakdown(state: ShiftState): SeatSlot[] {
  const shift = shiftById(state.shiftId)
  const slots: SeatSlot[] = []
  const nextStop = state.stopIndex + 1

  const sortedAboard = [...state.aboard].sort((a, b) => a.destIndex - b.destIndex)
  for (const entry of sortedAboard) {
    const leavingNext = entry.destIndex === nextStop
    for (let i = 0; i < entry.group.riders; i++) {
      slots.push({
        index: slots.length,
        kind: leavingNext ? 'alighting' : 'aboard',
        destIndex: entry.destIndex,
      })
    }
    if (entry.group.seats > entry.group.riders) {
      slots.push({
        index: slots.length,
        kind: leavingNext ? 'alighting-bundle' : 'bundle',
        destIndex: entry.destIndex,
      })
    }
  }

  const selected = state.queue.filter(g => state.selectedIds.includes(g.id))
  for (const g of selected) {
    const destIndex = shift.stops.findIndex(stop => stop.place === g.destination.place)
    const dest = destIndex > state.stopIndex ? destIndex : null
    for (let i = 0; i < g.riders; i++) {
      slots.push({ index: slots.length, kind: 'boarding', destIndex: dest })
    }
    if (g.seats > g.riders) {
      slots.push({ index: slots.length, kind: 'boarding-bundle', destIndex: dest })
    }
  }

  while (slots.length < shift.capacity) {
    slots.push({ index: slots.length, kind: 'empty', destIndex: null })
  }

  return slots.slice(0, shift.capacity)
}

export interface StopDropOff {
  riders: number
  seats: number
}

export function alightingCounts(state: ShiftState): StopDropOff[] {
  const shift = shiftById(state.shiftId)
  const counts = shift.stops.map(() => ({ riders: 0, seats: 0 }))
  for (const entry of state.aboard) {
    const slot = counts[entry.destIndex]
    if (!slot) continue
    slot.riders += entry.group.riders
    slot.seats += entry.group.seats
  }
  return counts
}

export function shiftRank(state: ShiftState): ShiftRank {
  const shift = shiftById(state.shiftId)
  if (state.score < shift.target) return 'short'
  if (state.score >= shift.gold) return 'gold'
  if (state.score >= shift.silver) return 'silver'
  return 'bronze'
}

export function coachingTip(state: ShiftState): string {
  const { stats } = state
  if (stats.offRouteMistakes > 0) {
    return 'Check each destination sign against stops still ahead on the line before boarding.'
  }
  if (stats.priorityMissed > 0) {
    return 'Keep a seat ready for priority riders so you earn their bonus instead of losing points.'
  }
  const fillRate = stats.seatLegsTotal > 0 ? stats.seatLegsUsed / stats.seatLegsTotal : 0
  if (fillRate < 0.72) {
    return 'Take short-hop groups early so seats open right before busy mid-route stops.'
  }
  return 'Compare short-hop seat turnover against long rides, and leave one seat open for fragile bonuses.'
}

export function claimShiftReward(s: Journey, state: ShiftState): ShiftReward {
  const shift = shiftById(state.shiftId)
  if (state.phase !== 'finished' || !state.cleared || s.done.includes(shift.doneId)) {
    return { state: s, xp: 0, firstClear: false, doneId: shift.doneId }
  }
  const next: Journey = {
    ...s,
    xp: s.xp + shift.reward,
    earned: s.earned + shift.reward,
    done: [...s.done, shift.doneId],
  }
  return { state: next, xp: shift.reward, firstClear: true, doneId: shift.doneId }
}
