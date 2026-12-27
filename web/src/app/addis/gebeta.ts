export const GEBETA_HOMES_PER_SIDE = 6
export const GEBETA_TOTAL_HOMES = 12
export const GEBETA_INITIAL_STONES_PER_HOME = 4
export const GEBETA_TOTAL_STONES = 48
export const GEBETA_CAPTURE_SIZE = 4
export const GEBETA_TOTAL_GROUPS = 12
export const GEBETA_MAJORITY_GROUPS = 7
export const GEBETA_MAJORITY_STONES = 28
export const GEBETA_MIN_ACTIVE_BOARD_STONES = 4

export type GebetaSide = 'south' | 'north'
export type SouthHomeIndex = 0 | 1 | 2 | 3 | 4 | 5
export type NorthHomeIndex = 6 | 7 | 8 | 9 | 10 | 11
export type HomeIndex = SouthHomeIndex | NorthHomeIndex

export const SOUTH_HOMES: readonly [0, 1, 2, 3, 4, 5] = [0, 1, 2, 3, 4, 5]
export const NORTH_HOMES: readonly [6, 7, 8, 9, 10, 11] = [6, 7, 8, 9, 10, 11]
export const ALL_HOMES: readonly HomeIndex[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

export type GebetaBoard = readonly [
  number, number, number, number, number, number,
  number, number, number, number, number, number,
]

type MutableBoard = [
  number, number, number, number, number, number,
  number, number, number, number, number, number,
]

export type GebetaScore = Readonly<Record<GebetaSide, number>>
export type GebetaFirstPlayerOption = GebetaSide | 'seeded'
export type GebetaStopReason = 'empty_home' | 'last_capture' | 'cycle' | 'relay_cap'
export type GebetaEndReason =
  | 'majority'
  | 'no_legal_moves'
  | 'insufficient_stones'
  | 'position_cycle'
  | 'stall_cap'
  | 'turn_cap'
export type GebetaOutcome = 'south' | 'north' | 'tie'
export type GebetaOpponentId = 'friendly' | 'regular' | 'master'
export type GebetaRuleErrorCode =
  | 'match_finished'
  | 'invalid_home'
  | 'wrong_side'
  | 'empty_home'
  | 'invalid_board'
  | 'invalid_rules'
  | 'invalid_opponent'

export interface GebetaRules {
  readonly maxRelaysPerMove: number
  readonly maxPositionRepeats: number
  readonly maxStallTurns: number
  readonly maxTurns: number
}

export const DEFAULT_GEBETA_RULES: Readonly<GebetaRules> = {
  maxRelaysPerMove: 128,
  maxPositionRepeats: 3,
  maxStallTurns: 40,
  maxTurns: 160,
}

export interface GebetaLastMove {
  readonly mover: GebetaSide
  readonly home: HomeIndex
  readonly finalHome: HomeIndex
  readonly drops: number
  readonly relays: number
  readonly stopReason: GebetaStopReason
  readonly capturedBySouth: number
  readonly capturedByNorth: number
}

interface GebetaStateBase {
  readonly board: GebetaBoard
  readonly captured: GebetaScore
  readonly groups: GebetaScore
  readonly stonesOnBoard: number
  readonly totalStones: number
  readonly firstPlayer: GebetaSide
  readonly secondPlayer: GebetaSide
  readonly turn: GebetaSide
  readonly turnCount: number
  readonly turnsWithoutCapture: number
  readonly seed: number
  readonly rules: Readonly<GebetaRules>
  readonly positionCounts: Readonly<Record<string, number>>
  readonly lastMove: GebetaLastMove | null
}

export interface GebetaActiveState extends GebetaStateBase {
  readonly status: 'active'
  readonly winner: null
  readonly outcome: null
  readonly endReason: null
}

export interface GebetaFinishedState extends GebetaStateBase {
  readonly status: 'finished'
  readonly winner: GebetaSide | null
  readonly outcome: GebetaOutcome
  readonly endReason: GebetaEndReason
}

export type GebetaState = GebetaActiveState | GebetaFinishedState

export interface CreateGebetaMatchOptions {
  readonly firstPlayer?: GebetaFirstPlayerOption
  readonly seed?: number
  readonly rules?: Partial<GebetaRules>
}

export interface CreateGebetaPositionOptions {
  readonly board: readonly number[]
  readonly captured?: Partial<Record<GebetaSide, number>>
  readonly turn?: GebetaSide
  readonly firstPlayer?: GebetaSide
  readonly seed?: number
  readonly turnCount?: number
  readonly turnsWithoutCapture?: number
  readonly rules?: Partial<GebetaRules>
}

export interface GebetaPickupEvent {
  readonly kind: 'pickup'
  readonly side: GebetaSide
  readonly home: HomeIndex
  readonly stones: number
  readonly pitAfter: 0
  readonly handAfter: number
}

export interface GebetaSowEvent {
  readonly kind: 'sow'
  readonly side: GebetaSide
  readonly home: HomeIndex
  readonly pitAfter: number
  readonly handAfter: number
  readonly relay: number
  readonly step: number
}

export interface GebetaCaptureEvent {
  readonly kind: 'capture'
  readonly side: GebetaSide
  readonly home: HomeIndex
  readonly awardedTo: GebetaSide
  readonly stones: 4
  readonly reason: 'mid_sow' | 'last_stone'
  readonly pitAfter: 0
  readonly handAfter: number
  readonly capturedAfter: GebetaScore
  readonly groupsAfter: GebetaScore
  readonly relay: number
}

export interface GebetaRelayEvent {
  readonly kind: 'relay'
  readonly side: GebetaSide
  readonly home: HomeIndex
  readonly stones: number
  readonly relay: number
  readonly pitAfter: 0
  readonly handAfter: number
}

export interface GebetaStopEvent {
  readonly kind: 'stop'
  readonly side: GebetaSide
  readonly home: HomeIndex
  readonly reason: GebetaStopReason
  readonly pitAfter: number
  readonly relays: number
  readonly drops: number
}

export type GebetaEvent =
  | GebetaPickupEvent
  | GebetaSowEvent
  | GebetaCaptureEvent
  | GebetaRelayEvent
  | GebetaStopEvent

export interface GebetaCaptureRecord {
  readonly home: HomeIndex
  readonly awardedTo: GebetaSide
  readonly stones: 4
  readonly reason: 'mid_sow' | 'last_stone'
  readonly relay: number
}

export interface GebetaMoveSummary {
  readonly mover: GebetaSide
  readonly move: HomeIndex
  readonly initialStones: number
  readonly firstDropHome: HomeIndex
  readonly firstLapEndHome: HomeIndex
  readonly finalHome: HomeIndex
  readonly drops: number
  readonly relays: number
  readonly stopReason: GebetaStopReason
  readonly capturedByMover: number
  readonly capturedByOpponent: number
  readonly groupsWonByMover: number
  readonly groupsWonByOpponent: number
  readonly netStones: number
  readonly captures: readonly GebetaCaptureRecord[]
}

export interface GebetaMoveResult {
  readonly state: GebetaState
  readonly mover: GebetaSide
  readonly move: HomeIndex
  readonly events: readonly GebetaEvent[]
  readonly summary: GebetaMoveSummary
}

export interface GebetaMovePreview extends GebetaMoveSummary {
  readonly resultingBoard: GebetaBoard
  readonly resultingCaptured: GebetaScore
  readonly resultingGroups: GebetaScore
  readonly finishesMatch: boolean
  readonly endReason: GebetaEndReason | null
  readonly projectedOutcome: GebetaOutcome | null
}

export interface GebetaOpponentProfile {
  readonly id: GebetaOpponentId
  readonly tier: 1 | 2 | 3
  readonly maxDepth: number
  readonly maxNodes: number
  readonly style: 'friendly' | 'balanced' | 'calculating'
}

export interface ChooseOpponentMoveOptions {
  readonly seed?: number
  readonly maxNodes?: number
}

export interface GebetaOpponentDecision {
  readonly opponentId: GebetaOpponentId
  readonly side: GebetaSide
  readonly move: HomeIndex
  readonly score: number
  readonly depthReached: number
  readonly nodesEvaluated: number
  readonly budgetCapped: boolean
  readonly preview: GebetaMovePreview
}

export class GebetaRuleError extends Error {
  readonly code: GebetaRuleErrorCode

  constructor(code: GebetaRuleErrorCode, message: string) {
    super(message)
    this.name = 'GebetaRuleError'
    this.code = code
  }
}

const OPPONENT_BY_ID: Readonly<Record<GebetaOpponentId, GebetaOpponentProfile>> = {
  friendly: { id: 'friendly', tier: 1, maxDepth: 1, maxNodes: 12, style: 'friendly' },
  regular: { id: 'regular', tier: 2, maxDepth: 2, maxNodes: 48, style: 'balanced' },
  master: { id: 'master', tier: 3, maxDepth: 6, maxNodes: 900, style: 'calculating' },
}

export const GEBETA_OPPONENTS: readonly GebetaOpponentProfile[] = [
  OPPONENT_BY_ID.friendly,
  OPPONENT_BY_ID.regular,
  OPPONENT_BY_ID.master,
]

const NEXT_HOME: readonly [
  HomeIndex, HomeIndex, HomeIndex, HomeIndex, HomeIndex, HomeIndex,
  HomeIndex, HomeIndex, HomeIndex, HomeIndex, HomeIndex, HomeIndex,
] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]

const WIN_SCORE = 100_000
const INITIAL_BOARD: GebetaBoard = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]

function normalizeSeed(seed: number | undefined): number {
  if (seed === undefined || !Number.isFinite(seed)) return 1
  return Math.trunc(seed) >>> 0
}

function mixUint32(value: number): number {
  let z = (value + 0x9e3779b9) >>> 0
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0
  return (z ^ (z >>> 16)) >>> 0
}

function createPrng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function cloneBoard(board: GebetaBoard): MutableBoard {
  return [
    board[0], board[1], board[2], board[3], board[4], board[5],
    board[6], board[7], board[8], board[9], board[10], board[11],
  ]
}

function parseBoard(raw: readonly number[]): GebetaBoard {
  if (raw.length !== GEBETA_TOTAL_HOMES) {
    throw new GebetaRuleError('invalid_board', `Expected ${GEBETA_TOTAL_HOMES} homes, received ${raw.length}`)
  }
  const out: MutableBoard = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  for (const home of ALL_HOMES) {
    const count = raw[home]
    if (count === undefined || !Number.isInteger(count) || count < 0) {
      throw new GebetaRuleError('invalid_board', `Home ${home} must be a non-negative integer`)
    }
    out[home] = count
  }
  return out
}

function parseIntAtLeast(value: number | undefined, fallback: number, min: number, label: string): number {
  if (value === undefined) return fallback
  if (!Number.isInteger(value) || value < min) {
    throw new GebetaRuleError('invalid_rules', `${label} must be an integer >= ${min}`)
  }
  return value
}

function parseRules(partial?: Partial<GebetaRules>): Readonly<GebetaRules> {
  if (!partial) return DEFAULT_GEBETA_RULES
  return {
    maxRelaysPerMove: parseIntAtLeast(
      partial.maxRelaysPerMove,
      DEFAULT_GEBETA_RULES.maxRelaysPerMove,
      1,
      'maxRelaysPerMove',
    ),
    maxPositionRepeats: parseIntAtLeast(
      partial.maxPositionRepeats,
      DEFAULT_GEBETA_RULES.maxPositionRepeats,
      2,
      'maxPositionRepeats',
    ),
    maxStallTurns: parseIntAtLeast(
      partial.maxStallTurns,
      DEFAULT_GEBETA_RULES.maxStallTurns,
      1,
      'maxStallTurns',
    ),
    maxTurns: parseIntAtLeast(partial.maxTurns, DEFAULT_GEBETA_RULES.maxTurns, 1, 'maxTurns'),
  }
}

function positionKey(turn: GebetaSide, board: GebetaBoard): string {
  return `${turn}:${board[0]},${board[1]},${board[2]},${board[3]},${board[4]},${board[5]},${board[6]},${board[7]},${board[8]},${board[9]},${board[10]},${board[11]}`
}

function relayStateKey(board: GebetaBoard, cursor: HomeIndex): string {
  return `${cursor}:${board[0]},${board[1]},${board[2]},${board[3]},${board[4]},${board[5]},${board[6]},${board[7]},${board[8]},${board[9]},${board[10]},${board[11]}`
}

function settleOutcome(captured: GebetaScore): { winner: GebetaSide | null; outcome: GebetaOutcome } {
  if (captured.south > captured.north) return { winner: 'south', outcome: 'south' }
  if (captured.north > captured.south) return { winner: 'north', outcome: 'north' }
  return { winner: null, outcome: 'tie' }
}

function hasAnySeeds(board: GebetaBoard, side: GebetaSide): boolean {
  const homes = side === 'south' ? SOUTH_HOMES : NORTH_HOMES
  for (const home of homes) {
    if (board[home] > 0) return true
  }
  return false
}

export function isGebetaSide(value: unknown): value is GebetaSide {
  return value === 'south' || value === 'north'
}

export function isHomeIndex(value: number): value is HomeIndex {
  return Number.isInteger(value) && value >= 0 && value < GEBETA_TOTAL_HOMES
}

export function isOpponentId(value: unknown): value is GebetaOpponentId {
  return value === 'friendly' || value === 'regular' || value === 'master'
}

export function otherSide(side: GebetaSide): GebetaSide {
  return side === 'south' ? 'north' : 'south'
}

export function ownerOfHome(home: HomeIndex): GebetaSide {
  return home < GEBETA_HOMES_PER_SIDE ? 'south' : 'north'
}

export function homesForSide(side: GebetaSide): readonly HomeIndex[] {
  return side === 'south' ? SOUTH_HOMES : NORTH_HOMES
}

export function nextHome(home: HomeIndex): HomeIndex {
  return NEXT_HOME[home]
}

export function stonesOnSide(board: GebetaBoard, side: GebetaSide): number {
  const homes = side === 'south' ? SOUTH_HOMES : NORTH_HOMES
  let total = 0
  for (const home of homes) total += board[home]
  return total
}

export function totalBoardStones(board: GebetaBoard): number {
  let total = 0
  for (const home of ALL_HOMES) total += board[home]
  return total
}

export function firstPlayerFromSeed(seed: number): GebetaSide {
  return (mixUint32(normalizeSeed(seed)) & 1) === 0 ? 'south' : 'north'
}

export function getOpponentProfile(id: GebetaOpponentId): GebetaOpponentProfile {
  if (!isOpponentId(id)) {
    throw new GebetaRuleError('invalid_opponent', `Unknown opponent id: ${String(id)}`)
  }
  return OPPONENT_BY_ID[id]
}

function evaluateEndReason(
  board: GebetaBoard,
  captured: GebetaScore,
  totalStones: number,
  stonesOnBoard: number,
  nextTurn: GebetaSide,
  turnCount: number,
  turnsWithoutCapture: number,
  positionRepeatCount: number,
  rules: Readonly<GebetaRules>,
): GebetaEndReason | null {
  const half = totalStones / 2
  if (captured.south > half || captured.north > half) return 'majority'
  if (stonesOnBoard <= GEBETA_MIN_ACTIVE_BOARD_STONES) return 'insufficient_stones'
  if (!hasAnySeeds(board, nextTurn)) return 'no_legal_moves'
  if (positionRepeatCount >= rules.maxPositionRepeats) return 'position_cycle'
  if (turnsWithoutCapture >= rules.maxStallTurns) return 'stall_cap'
  if (turnCount >= rules.maxTurns) return 'turn_cap'
  return null
}

function buildState(params: {
  board: GebetaBoard
  captured: GebetaScore
  totalStones: number
  stonesOnBoard: number
  firstPlayer: GebetaSide
  turn: GebetaSide
  turnCount: number
  turnsWithoutCapture: number
  seed: number
  rules: Readonly<GebetaRules>
  positionCounts: Readonly<Record<string, number>>
  lastMove: GebetaLastMove | null
  repeatCount: number
}): GebetaState {
  const groups: GebetaScore = {
    south: params.captured.south / GEBETA_CAPTURE_SIZE,
    north: params.captured.north / GEBETA_CAPTURE_SIZE,
  }
  const endReason = evaluateEndReason(
    params.board,
    params.captured,
    params.totalStones,
    params.stonesOnBoard,
    params.turn,
    params.turnCount,
    params.turnsWithoutCapture,
    params.repeatCount,
    params.rules,
  )

  const base: GebetaStateBase = {
    board: params.board,
    captured: params.captured,
    groups,
    stonesOnBoard: params.stonesOnBoard,
    totalStones: params.totalStones,
    firstPlayer: params.firstPlayer,
    secondPlayer: otherSide(params.firstPlayer),
    turn: params.turn,
    turnCount: params.turnCount,
    turnsWithoutCapture: params.turnsWithoutCapture,
    seed: params.seed,
    rules: params.rules,
    positionCounts: params.positionCounts,
    lastMove: params.lastMove,
  }

  if (endReason !== null) {
    const settled = settleOutcome(params.captured)
    return {
      ...base,
      status: 'finished',
      winner: settled.winner,
      outcome: settled.outcome,
      endReason,
    }
  }

  return {
    ...base,
    status: 'active',
    winner: null,
    outcome: null,
    endReason: null,
  }
}

export function createGebetaMatch(options?: CreateGebetaMatchOptions): GebetaState {
  const seed = normalizeSeed(options?.seed)
  const rules = parseRules(options?.rules)
  const firstOption = options?.firstPlayer ?? 'south'
  const firstPlayer: GebetaSide = firstOption === 'seeded' ? firstPlayerFromSeed(seed) : firstOption
  if (!isGebetaSide(firstPlayer)) {
    throw new GebetaRuleError('invalid_rules', `Invalid firstPlayer: ${String(firstOption)}`)
  }
  const board = cloneBoard(INITIAL_BOARD)
  const key = positionKey(firstPlayer, board)
  return buildState({
    board,
    captured: { south: 0, north: 0 },
    totalStones: GEBETA_TOTAL_STONES,
    stonesOnBoard: GEBETA_TOTAL_STONES,
    firstPlayer,
    turn: firstPlayer,
    turnCount: 0,
    turnsWithoutCapture: 0,
    seed,
    rules,
    positionCounts: { [key]: 1 },
    lastMove: null,
    repeatCount: 1,
  })
}

export function createGebetaPosition(options: CreateGebetaPositionOptions): GebetaState {
  const board = parseBoard(options.board)
  const southCap = options.captured?.south ?? 0
  const northCap = options.captured?.north ?? 0
  if (
    !Number.isInteger(southCap) ||
    southCap < 0 ||
    southCap % GEBETA_CAPTURE_SIZE !== 0 ||
    !Number.isInteger(northCap) ||
    northCap < 0 ||
    northCap % GEBETA_CAPTURE_SIZE !== 0
  ) {
    throw new GebetaRuleError('invalid_board', 'Captured stone counts must be non-negative multiples of 4')
  }
  const stonesOnBoard = totalBoardStones(board)
  const totalStones = stonesOnBoard + southCap + northCap
  if (totalStones === 0) {
    throw new GebetaRuleError('invalid_board', 'Position must contain at least one stone')
  }

  const turn = options.turn ?? 'south'
  const firstPlayer = options.firstPlayer ?? turn
  if (!isGebetaSide(turn) || !isGebetaSide(firstPlayer)) {
    throw new GebetaRuleError('invalid_rules', 'Turn and firstPlayer must be south or north')
  }

  const turnCount = options.turnCount ?? 0
  const turnsWithoutCapture = options.turnsWithoutCapture ?? 0
  if (!Number.isInteger(turnCount) || turnCount < 0 || !Number.isInteger(turnsWithoutCapture) || turnsWithoutCapture < 0) {
    throw new GebetaRuleError('invalid_rules', 'Turn counters must be non-negative integers')
  }

  const seed = normalizeSeed(options.seed)
  const rules = parseRules(options.rules)
  const key = positionKey(turn, board)

  return buildState({
    board,
    captured: { south: southCap, north: northCap },
    totalStones,
    stonesOnBoard,
    firstPlayer,
    turn,
    turnCount,
    turnsWithoutCapture,
    seed,
    rules,
    positionCounts: { [key]: 1 },
    lastMove: null,
    repeatCount: 1,
  })
}

export function getLegalMoves(state: GebetaState): readonly HomeIndex[] {
  if (state.status !== 'active') return []
  const homes = homesForSide(state.turn)
  const legal: HomeIndex[] = []
  for (const home of homes) {
    if (state.board[home] > 0) legal.push(home)
  }
  return legal
}

export function isLegalMove(state: GebetaState, home: number): home is HomeIndex {
  if (state.status !== 'active') return false
  if (!isHomeIndex(home)) return false
  if (ownerOfHome(home) !== state.turn) return false
  return state.board[home] > 0
}

function requireLegalMove(
  state: GebetaState,
  home: number,
): { readonly activeState: GebetaActiveState; readonly home: HomeIndex } {
  if (state.status !== 'active') {
    throw new GebetaRuleError('match_finished', 'Cannot play a move after the match has finished')
  }
  if (!isHomeIndex(home)) {
    throw new GebetaRuleError('invalid_home', `Home index ${home} is outside 0..11`)
  }
  if (ownerOfHome(home) !== state.turn) {
    throw new GebetaRuleError('wrong_side', `Home ${home} does not belong to ${state.turn}`)
  }
  if (state.board[home] <= 0) {
    throw new GebetaRuleError('empty_home', `Home ${home} has no stones`)
  }
  return { activeState: state, home }
}

interface SowingExecution {
  readonly board: GebetaBoard
  readonly captured: GebetaScore
  readonly stonesOnBoard: number
  readonly initialStones: number
  readonly firstDropHome: HomeIndex
  readonly firstLapEndHome: HomeIndex
  readonly finalHome: HomeIndex
  readonly drops: number
  readonly relays: number
  readonly stopReason: GebetaStopReason
  readonly capturedByMover: number
  readonly capturedByOpponent: number
  readonly captures: readonly GebetaCaptureRecord[]
  readonly events: readonly GebetaEvent[]
}

function executeSowing(
  state: GebetaActiveState,
  home: HomeIndex,
  collectEvents: boolean,
  collectCaptures: boolean,
): SowingExecution {
  const pits = cloneBoard(state.board)
  let capturedSouth = state.captured.south
  let capturedNorth = state.captured.north
  const mover = state.turn
  let cursor: HomeIndex = home
  let hand = pits[cursor]
  const initialStones = hand
  const firstDropHome = NEXT_HOME[cursor]
  let firstLapEndHome: HomeIndex = cursor
  pits[cursor] = 0

  const seenRelayStates = new Set<string>([relayStateKey(state.board, cursor)])
  const events: GebetaEvent[] | null = collectEvents ? [] : null
  const captures: GebetaCaptureRecord[] | null = collectCaptures ? [] : null

  if (events) {
    events.push({ kind: 'pickup', side: mover, home: cursor, stones: initialStones, pitAfter: 0, handAfter: hand })
  }

  let drops = 0
  let relays = 0
  let stopReason: GebetaStopReason | null = null
  const maxRelays = state.rules.maxRelaysPerMove

  const applyCapture = (awardedTo: GebetaSide, reason: 'mid_sow' | 'last_stone'): void => {
    pits[cursor] = 0
    if (awardedTo === 'south') capturedSouth += GEBETA_CAPTURE_SIZE
    else capturedNorth += GEBETA_CAPTURE_SIZE
    if (captures) {
      captures.push({ home: cursor, awardedTo, stones: GEBETA_CAPTURE_SIZE, reason, relay: relays })
    }
    if (events) {
      events.push({
        kind: 'capture',
        side: mover,
        home: cursor,
        awardedTo,
        stones: GEBETA_CAPTURE_SIZE,
        reason,
        pitAfter: 0,
        handAfter: hand,
        capturedAfter: { south: capturedSouth, north: capturedNorth },
        groupsAfter: {
          south: capturedSouth / GEBETA_CAPTURE_SIZE,
          north: capturedNorth / GEBETA_CAPTURE_SIZE,
        },
        relay: relays,
      })
    }
  }

  while (stopReason === null) {
    while (hand > 0) {
      cursor = NEXT_HOME[cursor]
      const pitCount = pits[cursor] + 1
      pits[cursor] = pitCount
      hand -= 1
      drops += 1

      if (events) {
        events.push({ kind: 'sow', side: mover, home: cursor, pitAfter: pitCount, handAfter: hand, relay: relays, step: drops })
      }

      if (hand > 0) {
        if (pitCount === GEBETA_CAPTURE_SIZE) {
          seenRelayStates.clear()
          applyCapture(ownerOfHome(cursor), 'mid_sow')
        }
      } else {
        if (relays === 0) firstLapEndHome = cursor
        if (pitCount === GEBETA_CAPTURE_SIZE) {
          applyCapture(mover, 'last_stone')
          stopReason = 'last_capture'
        } else if (pitCount === 1) {
          stopReason = 'empty_home'
        }
      }
    }

    if (stopReason !== null) break

    const key = relayStateKey(pits, cursor)
    if (seenRelayStates.has(key)) {
      stopReason = 'cycle'
      break
    }
    if (relays >= maxRelays) {
      stopReason = 'relay_cap'
      break
    }

    seenRelayStates.add(key)
    relays += 1
    hand = pits[cursor]
    pits[cursor] = 0
    if (events) {
      events.push({ kind: 'relay', side: mover, home: cursor, stones: hand, relay: relays, pitAfter: 0, handAfter: hand })
    }
  }

  if (events) {
    events.push({ kind: 'stop', side: mover, home: cursor, reason: stopReason, pitAfter: pits[cursor], relays, drops })
  }

  const southDelta = capturedSouth - state.captured.south
  const northDelta = capturedNorth - state.captured.north
  return {
    board: pits,
    captured: { south: capturedSouth, north: capturedNorth },
    stonesOnBoard: state.stonesOnBoard - (southDelta + northDelta),
    initialStones,
    firstDropHome,
    firstLapEndHome,
    finalHome: cursor,
    drops,
    relays,
    stopReason,
    capturedByMover: mover === 'south' ? southDelta : northDelta,
    capturedByOpponent: mover === 'south' ? northDelta : southDelta,
    captures: captures ?? [],
    events: events ?? [],
  }
}

function nextTurnProjection(state: GebetaActiveState, exec: SowingExecution) {
  const nextTurn = otherSide(state.turn)
  const hadCapture = exec.capturedByMover + exec.capturedByOpponent > 0
  const nextTurnCount = state.turnCount + 1
  const nextTurnsWithoutCapture = hadCapture ? 0 : state.turnsWithoutCapture + 1
  const nextKey = positionKey(nextTurn, exec.board)
  const repeatCount = hadCapture ? 1 : (state.positionCounts[nextKey] ?? 0) + 1
  const endReason = evaluateEndReason(
    exec.board,
    exec.captured,
    state.totalStones,
    exec.stonesOnBoard,
    nextTurn,
    nextTurnCount,
    nextTurnsWithoutCapture,
    repeatCount,
    state.rules,
  )
  return { nextTurn, hadCapture, nextTurnCount, nextTurnsWithoutCapture, nextKey, repeatCount, endReason }
}

function transitionState(state: GebetaActiveState, home: HomeIndex, exec: SowingExecution): GebetaState {
  const mover = state.turn
  const proj = nextTurnProjection(state, exec)
  const nextPositionCounts: Record<string, number> = proj.hadCapture
    ? { [proj.nextKey]: 1 }
    : { ...state.positionCounts, [proj.nextKey]: proj.repeatCount }

  const southDelta = exec.captured.south - state.captured.south
  const northDelta = exec.captured.north - state.captured.north

  return buildState({
    board: exec.board,
    captured: exec.captured,
    totalStones: state.totalStones,
    stonesOnBoard: exec.stonesOnBoard,
    firstPlayer: state.firstPlayer,
    turn: proj.nextTurn,
    turnCount: proj.nextTurnCount,
    turnsWithoutCapture: proj.nextTurnsWithoutCapture,
    seed: state.seed,
    rules: state.rules,
    positionCounts: nextPositionCounts,
    lastMove: {
      mover,
      home,
      finalHome: exec.finalHome,
      drops: exec.drops,
      relays: exec.relays,
      stopReason: exec.stopReason,
      capturedBySouth: southDelta,
      capturedByNorth: northDelta,
    },
    repeatCount: proj.repeatCount,
  })
}

function buildMoveSummary(mover: GebetaSide, home: HomeIndex, exec: SowingExecution): GebetaMoveSummary {
  return {
    mover,
    move: home,
    initialStones: exec.initialStones,
    firstDropHome: exec.firstDropHome,
    firstLapEndHome: exec.firstLapEndHome,
    finalHome: exec.finalHome,
    drops: exec.drops,
    relays: exec.relays,
    stopReason: exec.stopReason,
    capturedByMover: exec.capturedByMover,
    capturedByOpponent: exec.capturedByOpponent,
    groupsWonByMover: exec.capturedByMover / GEBETA_CAPTURE_SIZE,
    groupsWonByOpponent: exec.capturedByOpponent / GEBETA_CAPTURE_SIZE,
    netStones: exec.capturedByMover - exec.capturedByOpponent,
    captures: exec.captures,
  }
}

export function resolveMove(state: GebetaState, home: HomeIndex): GebetaMoveResult {
  const validated = requireLegalMove(state, home)
  const exec = executeSowing(validated.activeState, validated.home, true, true)
  const nextState = transitionState(validated.activeState, validated.home, exec)
  return {
    state: nextState,
    mover: validated.activeState.turn,
    move: validated.home,
    events: exec.events,
    summary: buildMoveSummary(validated.activeState.turn, validated.home, exec),
  }
}

export function previewMove(state: GebetaState, home: HomeIndex): GebetaMovePreview {
  const validated = requireLegalMove(state, home)
  const activeState = validated.activeState
  const exec = executeSowing(activeState, validated.home, false, true)
  const proj = nextTurnProjection(activeState, exec)
  const projectedOutcome = proj.endReason !== null ? settleOutcome(exec.captured).outcome : null

  return {
    ...buildMoveSummary(activeState.turn, validated.home, exec),
    resultingBoard: exec.board,
    resultingCaptured: exec.captured,
    resultingGroups: {
      south: exec.captured.south / GEBETA_CAPTURE_SIZE,
      north: exec.captured.north / GEBETA_CAPTURE_SIZE,
    },
    finishesMatch: proj.endReason !== null,
    endReason: proj.endReason,
    projectedOutcome,
  }
}

export function previewLegalMoves(state: GebetaState): readonly GebetaMovePreview[] {
  const moves = getLegalMoves(state)
  return moves.map(home => previewMove(state, home))
}

function evaluateState(state: GebetaState, perspective: GebetaSide, ply: number): number {
  const opp = otherSide(perspective)
  if (state.status === 'finished') {
    if (state.winner === perspective) return WIN_SCORE - ply
    if (state.winner === opp) return -WIN_SCORE + ply
    return 0
  }

  const capDiff = state.captured[perspective] - state.captured[opp]
  let score = capDiff * 120

  const myHomes = homesForSide(perspective)
  const oppHomes = homesForSide(opp)
  let myActive = 0
  let oppActive = 0
  let myStones = 0
  let oppStones = 0

  for (const h of myHomes) {
    const count = state.board[h]
    if (count > 0) myActive += 1
    myStones += count
  }
  for (const h of oppHomes) {
    const count = state.board[h]
    if (count > 0) oppActive += 1
    oppStones += count
  }

  score += (myActive - oppActive) * 6 + (myStones - oppStones) * 3

  if (capDiff > 0 && oppStones <= 4) {
    score += (5 - oppStones) * 20
  } else if (capDiff < 0 && myStones <= 4) {
    score -= (5 - myStones) * 20
  }

  return score
}

interface SearchCounter {
  nodes: number
  readonly maxNodes: number
  capped: boolean
}

function lazyNegamax(
  state: GebetaState,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  counter: SearchCounter,
  killers: (HomeIndex | undefined)[],
): number | null {
  if (state.status === 'finished' || depth <= 0) {
    return evaluateState(state, state.turn, ply)
  }

  const moves = getLegalMoves(state)
  if (moves.length === 0) return evaluateState(state, state.turn, ply)

  const killer = killers[ply]
  const ordered =
    moves.length > 1 && killer !== undefined && moves.includes(killer)
      ? [killer, ...moves.filter(m => m !== killer)]
      : moves

  let best = -Infinity
  let localAlpha = alpha

  for (const home of ordered) {
    if (counter.nodes >= counter.maxNodes) {
      counter.capped = true
      return null
    }
    counter.nodes += 1
    const exec = executeSowing(state, home, false, false)
    const nextState = transitionState(state, home, exec)
    const childScore = lazyNegamax(nextState, depth - 1, -beta, -localAlpha, ply + 1, counter, killers)
    if (childScore === null) return null
    const value = -childScore
    if (value > best) best = value
    if (best > localAlpha) {
      localAlpha = best
      killers[ply] = home
    }
    if (localAlpha >= beta) break
  }

  return best
}

function opponentSalt(id: GebetaOpponentId): number {
  switch (id) {
    case 'friendly':
      return 0x13579bdf
    case 'regular':
      return 0x2468ace1
    case 'master':
      return 0x369cf25b
    default: {
      const _exhaustive: never = id
      return _exhaustive
    }
  }
}

type NonEmptyMoves = readonly [HomeIndex, ...HomeIndex[]]

interface OpponentPick {
  readonly move: HomeIndex
  readonly score: number
  readonly depthReached: number
  readonly nodesEvaluated: number
  readonly budgetCapped: boolean
}

function pickFriendlyMove(
  state: GebetaActiveState,
  moves: NonEmptyMoves,
  rng: () => number,
  maxNodes: number,
): OpponentPick {
  let nodes = 0
  let capped = false
  let bestMove: HomeIndex = moves[0]
  let bestRaw = -Infinity
  let bestNoisy = -Infinity

  for (const home of moves) {
    if (nodes >= maxNodes && nodes > 0) {
      capped = true
      break
    }
    nodes += 1
    const exec = executeSowing(state, home, false, false)
    const next = transitionState(state, home, exec)
    const immediateWin = next.status === 'finished' && next.winner === state.turn
    const immediateLoss = next.status === 'finished' && next.winner === otherSide(state.turn)
    if (immediateWin) {
      return { move: home, score: WIN_SCORE, depthReached: 1, nodesEvaluated: nodes, budgetCapped: capped }
    }
    let raw = exec.capturedByMover * 55 - exec.capturedByOpponent * 20 - exec.relays * 8
    if (immediateLoss) raw = -WIN_SCORE / 4
    const noisy = raw + (rng() - 0.5) * 420
    if (noisy > bestNoisy) {
      bestNoisy = noisy
      bestRaw = raw
      bestMove = home
    }
  }

  return { move: bestMove, score: Math.round(bestRaw), depthReached: 1, nodesEvaluated: nodes, budgetCapped: capped }
}

function pickRegularMove(
  state: GebetaActiveState,
  moves: NonEmptyMoves,
  rng: () => number,
  maxNodes: number,
): OpponentPick {
  let nodes = 0
  let capped = false
  let depthReached = 1
  let bestMove: HomeIndex = moves[0]
  let bestVal = -Infinity
  let bestRaw = -Infinity

  for (const home of moves) {
    if (nodes >= maxNodes && nodes > 0) {
      capped = true
      break
    }
    nodes += 1
    const exec = executeSowing(state, home, false, false)
    const next = transitionState(state, home, exec)
    if (next.status === 'finished' && next.winner === state.turn) {
      return { move: home, score: WIN_SCORE, depthReached: 1, nodesEvaluated: nodes, budgetCapped: capped }
    }
    if (next.status === 'finished' && next.winner !== null) {
      const lossScore = -WIN_SCORE / 2
      if (lossScore > bestVal) {
        bestVal = lossScore
        bestRaw = lossScore
        bestMove = home
      }
      continue
    }

    let oppMaxSwing = 0
    let oppCanWin = false
    if (next.status === 'active') {
      const oppMoves = getLegalMoves(next)
      for (const oppHome of oppMoves) {
        if (nodes >= maxNodes) {
          capped = true
          break
        }
        nodes += 1
        depthReached = 2
        const oppExec = executeSowing(next, oppHome, false, false)
        const oppNext = transitionState(next, oppHome, oppExec)
        if (oppNext.status === 'finished' && oppNext.winner === next.turn) {
          oppCanWin = true
        }
        const oppNet = oppExec.capturedByMover - oppExec.capturedByOpponent
        if (oppNet > oppMaxSwing) oppMaxSwing = oppNet
      }
    }

    const netStones = exec.capturedByMover - exec.capturedByOpponent
    const threatPenalty = oppMaxSwing >= 8 ? oppMaxSwing * 70 : oppMaxSwing * 22
    const mobilityBonus = stonesOnSide(exec.board, state.turn) * 2
    const raw = (oppCanWin ? -25_000 : 0) + netStones * 115 - threatPenalty + mobilityBonus
    const noisy = raw + (rng() - 0.5) * 100
    if (noisy > bestVal) {
      bestVal = noisy
      bestRaw = raw
      bestMove = home
    }
  }

  return {
    move: bestMove,
    score: Math.round(bestRaw),
    depthReached,
    nodesEvaluated: nodes,
    budgetCapped: capped,
  }
}

function pickMasterMove(
  state: GebetaActiveState,
  moves: NonEmptyMoves,
  maxDepth: number,
  maxNodes: number,
  rng: () => number,
): OpponentPick {
  const counter: SearchCounter = { nodes: 0, maxNodes, capped: false }
  const killers: (HomeIndex | undefined)[] = []

  const tieBreak = new Map<HomeIndex, number>()
  for (const home of moves) {
    tieBreak.set(home, rng() * 0.001)
  }

  const rootChildren: { home: HomeIndex; nextState: GebetaState; immediateDelta: number }[] = []
  for (const home of moves) {
    if (counter.nodes >= counter.maxNodes && rootChildren.length > 0) {
      counter.capped = true
      break
    }
    counter.nodes += 1
    const exec = executeSowing(state, home, false, false)
    const nextState = transitionState(state, home, exec)
    const winBoost = nextState.status === 'finished' && nextState.winner === state.turn ? 1000 : 0
    rootChildren.push({
      home,
      nextState,
      immediateDelta: exec.capturedByMover - exec.capturedByOpponent + winBoost,
    })
  }
  rootChildren.sort((a, b) => b.immediateDelta - a.immediateDelta)

  let bestMove: HomeIndex = moves[0]
  let bestScore = -Infinity
  let depthReached = 1

  for (const child of rootChildren) {
    const ranked = evaluateState(child.nextState, state.turn, 1) + (tieBreak.get(child.home) ?? 0)
    if (ranked > bestScore) {
      bestScore = ranked
      bestMove = child.home
    }
  }

  if (bestScore >= WIN_SCORE - 20 || maxDepth <= 1 || counter.capped) {
    return {
      move: bestMove,
      score: Math.round(bestScore),
      depthReached,
      nodesEvaluated: counter.nodes,
      budgetCapped: counter.capped,
    }
  }

  for (let depth = 2; depth <= maxDepth; depth += 2) {
    let iterBestMove = bestMove
    let iterBestScore = -Infinity
    let completed = true

    const ordered = [...rootChildren].sort((a, b) => {
      if (a.home === bestMove) return -1
      if (b.home === bestMove) return 1
      return b.immediateDelta - a.immediateDelta
    })

    for (const child of ordered) {
      const pruneFloor = iterBestScore === -Infinity ? -Infinity : Math.floor(iterBestScore) - 1
      const childScore = lazyNegamax(child.nextState, depth - 1, -Infinity, -pruneFloor, 1, counter, killers)
      if (childScore === null) {
        completed = false
        break
      }
      const ranked = -childScore + (tieBreak.get(child.home) ?? 0)
      if (ranked > iterBestScore) {
        iterBestScore = ranked
        iterBestMove = child.home
      }
    }

    if (!completed) break

    bestMove = iterBestMove
    bestScore = iterBestScore
    depthReached = depth

    if (bestScore >= WIN_SCORE - 20) break
  }

  return {
    move: bestMove,
    score: Math.round(bestScore),
    depthReached,
    nodesEvaluated: counter.nodes,
    budgetCapped: counter.capped,
  }
}

export function chooseOpponentMove(
  state: GebetaState,
  opponentId: GebetaOpponentId,
  options?: ChooseOpponentMoveOptions,
): GebetaOpponentDecision {
  if (state.status !== 'active') {
    throw new GebetaRuleError('match_finished', 'Cannot choose a move after the match has finished')
  }
  const profile = getOpponentProfile(opponentId)
  const rawMoves = getLegalMoves(state)
  const firstMove = rawMoves[0]
  if (firstMove === undefined) {
    throw new GebetaRuleError('match_finished', 'No legal moves available')
  }
  const moves: NonEmptyMoves = [firstMove, ...rawMoves.slice(1)]

  const maxNodes = parseIntAtLeast(options?.maxNodes, profile.maxNodes, 1, 'maxNodes')
  const baseSeed = options?.seed !== undefined ? normalizeSeed(options.seed) : state.seed
  const turnSeed = mixUint32(
    baseSeed ^
      Math.imul(state.turnCount + 1, 0x9e3779b9) ^
      (state.turn === 'south' ? 0x517cc1b7 : 0xa5a5a5a5) ^
      opponentSalt(opponentId),
  )
  const rng = createPrng(turnSeed)

  const pick = (() => {
    switch (opponentId) {
      case 'friendly':
        return pickFriendlyMove(state, moves, rng, maxNodes)
      case 'regular':
        return pickRegularMove(state, moves, rng, maxNodes)
      case 'master':
        return pickMasterMove(state, moves, profile.maxDepth, maxNodes, rng)
      default: {
        const _exhaustive: never = opponentId
        return _exhaustive
      }
    }
  })()

  return {
    opponentId,
    side: state.turn,
    move: pick.move,
    score: pick.score,
    depthReached: pick.depthReached,
    nodesEvaluated: pick.nodesEvaluated,
    budgetCapped: pick.budgetCapped,
    preview: previewMove(state, pick.move),
  }
}
