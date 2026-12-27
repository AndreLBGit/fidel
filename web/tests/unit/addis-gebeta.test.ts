import { describe, expect, it } from 'vitest'
import {
  ALL_HOMES,
  DEFAULT_GEBETA_RULES,
  GEBETA_CAPTURE_SIZE,
  GEBETA_MAJORITY_GROUPS,
  GEBETA_MAJORITY_STONES,
  GEBETA_MIN_ACTIVE_BOARD_STONES,
  GEBETA_OPPONENTS,
  GEBETA_TOTAL_HOMES,
  GEBETA_TOTAL_STONES,
  NORTH_HOMES,
  SOUTH_HOMES,
  GebetaRuleError,
  chooseOpponentMove,
  createGebetaMatch,
  createGebetaPosition,
  firstPlayerFromSeed,
  getLegalMoves,
  getOpponentProfile,
  homesForSide,
  isHomeIndex,
  isLegalMove,
  nextHome,
  otherSide,
  ownerOfHome,
  previewLegalMoves,
  previewMove,
  resolveMove,
  stonesOnSide,
  totalBoardStones,
  type GebetaBoard,
  type GebetaEvent,
  type GebetaOpponentId,
  type GebetaRuleErrorCode,
  type GebetaSide,
  type GebetaState,
  type HomeIndex,
} from '../../src/app/addis/gebeta'

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value)
    for (const child of Object.values(value as Record<string, unknown>)) {
      deepFreeze(child)
    }
  }
  return value
}

function expectRuleError(fn: () => unknown, code: GebetaRuleErrorCode): void {
  try {
    fn()
    expect.unreachable(`Expected GebetaRuleError(${code})`)
  } catch (err) {
    expect(err).toBeInstanceOf(GebetaRuleError)
    expect((err as GebetaRuleError).code).toBe(code)
  }
}

function replayEventsAndAssert(prev: GebetaState, next: GebetaState, events: readonly GebetaEvent[]): void {
  const pits = [...prev.board]
  const captured = { south: prev.captured.south, north: prev.captured.north }
  let hand = 0
  let sawPickup = false
  let sawStop = false

  for (const event of events) {
    switch (event.kind) {
      case 'pickup':
        expect(sawPickup).toBe(false)
        sawPickup = true
        expect(pits[event.home]).toBe(event.stones)
        hand = event.stones
        pits[event.home] = 0
        expect(event.pitAfter).toBe(0)
        expect(event.handAfter).toBe(hand)
        break
      case 'sow':
        expect(hand).toBeGreaterThan(0)
        hand -= 1
        pits[event.home] = (pits[event.home] ?? 0) + 1
        expect(event.pitAfter).toBe(pits[event.home])
        expect(event.handAfter).toBe(hand)
        break
      case 'capture':
        expect(pits[event.home]).toBe(GEBETA_CAPTURE_SIZE)
        pits[event.home] = 0
        captured[event.awardedTo] += event.stones
        expect(event.pitAfter).toBe(0)
        expect(event.handAfter).toBe(hand)
        expect(event.capturedAfter).toEqual(captured)
        expect(event.groupsAfter).toEqual({
          south: captured.south / GEBETA_CAPTURE_SIZE,
          north: captured.north / GEBETA_CAPTURE_SIZE,
        })
        break
      case 'relay':
        expect(hand).toBe(0)
        expect(pits[event.home]).toBe(event.stones)
        hand = event.stones
        pits[event.home] = 0
        expect(event.pitAfter).toBe(0)
        expect(event.handAfter).toBe(hand)
        break
      case 'stop':
        expect(sawStop).toBe(false)
        sawStop = true
        expect(hand).toBe(0)
        expect(event.pitAfter).toBe(pits[event.home])
        break
    }
  }

  expect(sawPickup).toBe(true)
  expect(sawStop).toBe(true)
  expect(hand).toBe(0)
  expect(pits).toEqual([...next.board])
  expect(captured).toEqual(next.captured)
}

function assertStoneConservation(state: GebetaState, expectedTotal = GEBETA_TOTAL_STONES): void {
  const boardSum = totalBoardStones(state.board)
  expect(boardSum).toBe(state.stonesOnBoard)
  expect(state.totalStones).toBe(expectedTotal)
  expect(state.stonesOnBoard + state.captured.south + state.captured.north).toBe(expectedTotal)
  expect(state.captured.south % GEBETA_CAPTURE_SIZE).toBe(0)
  expect(state.captured.north % GEBETA_CAPTURE_SIZE).toBe(0)
  expect(state.groups.south).toBe(state.captured.south / GEBETA_CAPTURE_SIZE)
  expect(state.groups.north).toBe(state.captured.north / GEBETA_CAPTURE_SIZE)
  for (const h of ALL_HOMES) {
    expect(Number.isInteger(state.board[h])).toBe(true)
    expect(state.board[h]).toBeGreaterThanOrEqual(0)
  }
}

function mirrorBoard(board: GebetaBoard): number[] {
  return [...board.slice(6), ...board.slice(0, 6)]
}

function mirrorHome(home: HomeIndex): HomeIndex {
  return ((home + 6) % 12) as HomeIndex
}

function examplePlayerStrategy(state: GebetaState): HomeIndex {
  const me = state.turn
  const opp = otherSide(me)

  const scoreLeaf = (s: GebetaState): number => {
    if (s.status === 'finished') {
      if (s.winner === me) return 50_000
      if (s.winner === opp) return -50_000
      return 0
    }
    return (s.captured[me] - s.captured[opp]) * 120 + (stonesOnSide(s.board, me) - stonesOnSide(s.board, opp)) * 3
  }

  const alphaBeta = (s: GebetaState, depth: number, alpha: number, beta: number, maximizing: boolean): number => {
    if (s.status === 'finished' || depth === 0) return scoreLeaf(s)
    const moves = getLegalMoves(s)
    if (maximizing) {
      let best = -Infinity
      let localAlpha = alpha
      for (const move of moves) {
        const value = alphaBeta(resolveMove(s, move).state, depth - 1, localAlpha, beta, false)
        if (value > best) best = value
        if (best > localAlpha) localAlpha = best
        if (localAlpha >= beta) break
      }
      return best
    }
    let best = Infinity
    let localBeta = beta
    for (const move of moves) {
      const value = alphaBeta(resolveMove(s, move).state, depth - 1, alpha, localBeta, true)
      if (value < best) best = value
      if (best < localBeta) localBeta = best
      if (alpha >= localBeta) break
    }
    return best
  }

  const legal = getLegalMoves(state)
  let bestMove = legal[0]!
  let bestValue = -Infinity
  for (const move of legal) {
    const preview = previewMove(state, move)
    if (preview.finishesMatch && preview.projectedOutcome === me) return move
    const value = alphaBeta(resolveMove(state, move).state, 3, -Infinity, Infinity, false)
    if (value > bestValue) {
      bestValue = value
      bestMove = move
    }
  }
  return bestMove
}

function playFullMatch(
  southActor: GebetaOpponentId | ((state: GebetaState) => HomeIndex),
  northActor: GebetaOpponentId | ((state: GebetaState) => HomeIndex),
  options: { seed: number; firstPlayer?: GebetaSide },
): {
  state: GebetaState
  maxNodes: Record<GebetaSide, number>
  moves: readonly { side: GebetaSide; move: HomeIndex }[]
} {
  let state = createGebetaMatch({ seed: options.seed, firstPlayer: options.firstPlayer ?? 'south' })
  const maxNodes: Record<GebetaSide, number> = { south: 0, north: 0 }
  const moves: { side: GebetaSide; move: HomeIndex }[] = []

  while (state.status === 'active') {
    const side = state.turn
    const actor = side === 'south' ? southActor : northActor
    let move: HomeIndex
    if (typeof actor === 'string') {
      const decision = chooseOpponentMove(state, actor)
      expect(decision.nodesEvaluated).toBeGreaterThanOrEqual(1)
      expect(decision.nodesEvaluated).toBeLessThanOrEqual(getOpponentProfile(actor).maxNodes)
      if (decision.nodesEvaluated > maxNodes[side]) maxNodes[side] = decision.nodesEvaluated
      move = decision.move
    } else {
      move = actor(state)
    }
    const result = resolveMove(state, move)
    assertStoneConservation(result.state)
    moves.push({ side, move })
    state = result.state
  }

  return { state, maxNodes, moves }
}

describe('Addis Gebeta rules engine', () => {
  describe('initial board, geometry, and deterministic turn order', () => {
    it('starts with 2x6 homes of 4 stones and human (south) going first by default', () => {
      const match = createGebetaMatch()
      expect(match.status).toBe('active')
      expect(match.board).toEqual([4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4])
      expect(match.captured).toEqual({ south: 0, north: 0 })
      expect(match.groups).toEqual({ south: 0, north: 0 })
      expect(match.firstPlayer).toBe('south')
      expect(match.secondPlayer).toBe('north')
      expect(match.turn).toBe('south')
      expect(match.turnCount).toBe(0)
      expect(getLegalMoves(match)).toEqual(SOUTH_HOMES)
      assertStoneConservation(match)

      expect(GEBETA_TOTAL_HOMES).toBe(12)
      expect(GEBETA_MAJORITY_GROUPS).toBe(7)
      expect(GEBETA_MAJORITY_STONES).toBe(28)
      expect(GEBETA_MIN_ACTIVE_BOARD_STONES).toBe(4)
      expect(homesForSide('south')).toEqual([0, 1, 2, 3, 4, 5])
      expect(homesForSide('north')).toEqual([6, 7, 8, 9, 10, 11])
      for (const h of SOUTH_HOMES) expect(ownerOfHome(h)).toBe('south')
      for (const h of NORTH_HOMES) expect(ownerOfHome(h)).toBe('north')
      expect(ALL_HOMES.map(nextHome)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0])
    })

    it('supports explicit second-side start and deterministic seeded first player', () => {
      const northFirst = createGebetaMatch({ firstPlayer: 'north', seed: 99 })
      expect(northFirst.firstPlayer).toBe('north')
      expect(northFirst.secondPlayer).toBe('south')
      expect(northFirst.turn).toBe('north')
      expect(getLegalMoves(northFirst)).toEqual(NORTH_HOMES)

      let southStarts = 0
      let northStarts = 0
      for (let seed = 1; seed <= 100; seed++) {
        const expected = firstPlayerFromSeed(seed)
        const a = createGebetaMatch({ firstPlayer: 'seeded', seed })
        const b = createGebetaMatch({ firstPlayer: 'seeded', seed })
        expect(a.firstPlayer).toBe(expected)
        expect(a.firstPlayer).toBe(b.firstPlayer)
        expect(a.turn).toBe(expected)
        if (expected === 'south') southStarts += 1
        else northStarts += 1
      }
      expect(southStarts).toBeGreaterThanOrEqual(35)
      expect(northStarts).toBeGreaterThanOrEqual(35)
    })

    it('supports alternating local two-player turns cleanly', () => {
      let state = createGebetaMatch({ firstPlayer: 'south', seed: 12 })
      const p1 = resolveMove(state, 0)
      expect(p1.mover).toBe('south')
      expect(p1.state.turn).toBe('north')
      replayEventsAndAssert(state, p1.state, p1.events)

      state = p1.state
      const p2 = resolveMove(state, 7)
      expect(p2.mover).toBe('north')
      expect(p2.state.turn).toBe('south')
      expect(p2.state.turnCount).toBe(2)
      replayEventsAndAssert(state, p2.state, p2.events)
      assertStoneConservation(p2.state)
    })
  })

  describe('sowing, relays, captures, and event replay', () => {
    it('executes the opening counterclockwise multi-lap relay and stops on empty home', () => {
      const start = createGebetaMatch()
      const res = resolveMove(start, 0)

      expect(res.summary.initialStones).toBe(4)
      expect(res.summary.firstDropHome).toBe(1)
      expect(res.summary.firstLapEndHome).toBe(4)
      expect(res.summary.finalHome).toBe(2)
      expect(res.summary.relays).toBe(4)
      expect(res.summary.drops).toBe(26)
      expect(res.summary.stopReason).toBe('empty_home')
      expect(res.summary.capturedByMover).toBe(0)
      expect(res.summary.capturedByOpponent).toBe(0)
      expect(res.state.board).toEqual([2, 7, 1, 6, 1, 6, 6, 6, 0, 1, 6, 6])
      replayEventsAndAssert(start, res.state, res.events)
    })

    it('awards mid-sow fours immediately to the row owner, even the opponent', () => {
      const start = createGebetaPosition({
        board: [2, 2, 2, 2, 3, 3, 3, 0, 2, 2, 2, 1],
        captured: { south: 12, north: 12 },
        turn: 'south',
      })
      const res = resolveMove(start, 4)

      expect(res.summary.drops).toBe(3)
      expect(res.summary.relays).toBe(0)
      expect(res.summary.stopReason).toBe('empty_home')
      expect(res.summary.capturedByMover).toBe(4)
      expect(res.summary.capturedByOpponent).toBe(4)
      expect(res.summary.netStones).toBe(0)
      expect(res.summary.captures).toEqual([
        { home: 5, awardedTo: 'south', stones: 4, reason: 'mid_sow', relay: 0 },
        { home: 6, awardedTo: 'north', stones: 4, reason: 'mid_sow', relay: 0 },
      ])
      expect(res.state.board[5]).toBe(0)
      expect(res.state.board[6]).toBe(0)
      expect(res.state.board[7]).toBe(1)
      expect(res.state.captured).toEqual({ south: 16, north: 16 })
      replayEventsAndAssert(start, res.state, res.events)
      assertStoneConservation(res.state)
    })

    it('awards a last-stone four to the current mover anywhere and ends the turn without relaying', () => {
      const start = createGebetaPosition({
        board: [2, 2, 2, 2, 2, 2, 3, 3, 2, 2, 1, 1],
        captured: { south: 12, north: 12 },
        turn: 'south',
      })
      const res = resolveMove(start, 5)

      expect(res.summary.stopReason).toBe('last_capture')
      expect(res.summary.relays).toBe(0)
      expect(res.summary.finalHome).toBe(7)
      expect(res.summary.captures).toEqual([
        { home: 6, awardedTo: 'north', stones: 4, reason: 'mid_sow', relay: 0 },
        { home: 7, awardedTo: 'south', stones: 4, reason: 'last_stone', relay: 0 },
      ])
      expect(res.state.board[6]).toBe(0)
      expect(res.state.board[7]).toBe(0)
      expect(res.state.captured).toEqual({ south: 16, north: 16 })
      replayEventsAndAssert(start, res.state, res.events)
      assertStoneConservation(res.state)
    })

    it('does not capture homes that rise from 4 to 5 and sows into every consecutive home on full laps', () => {
      const start = createGebetaPosition({
        board: [13, 2, 4, 0, 0, 0, 1, 0, 0, 0, 0, 0],
        captured: { south: 16, north: 12 },
        turn: 'south',
      })
      const res = resolveMove(start, 0)

      expect(res.summary.drops).toBe(13)
      expect(res.summary.stopReason).toBe('last_capture')
      expect(res.summary.finalHome).toBe(1)
      expect(res.state.board[0]).toBe(1)
      expect(res.state.board[1]).toBe(0)
      expect(res.state.board[2]).toBe(5)
      expect(res.state.captured).toEqual({ south: 20, north: 12 })
      replayEventsAndAssert(start, res.state, res.events)
      assertStoneConservation(res.state)
    })
  })

  describe('immutability and cheap legal move preview parity', () => {
    it('never mutates deeply frozen input states across all public operations', () => {
      const frozen = deepFreeze(createGebetaMatch({ seed: 42 }))
      const snapshot = structuredClone(frozen)

      expect(getLegalMoves(frozen)).toEqual(SOUTH_HOMES)
      expect(isLegalMove(frozen, 0)).toBe(true)
      const preview = previewMove(frozen, 0)
      const previews = previewLegalMoves(frozen)
      const resolved = resolveMove(frozen, 0)
      const decision = chooseOpponentMove(frozen, 'master')

      expect(frozen).toEqual(snapshot)
      expect(previews[0]).toEqual(preview)
      expect(resolved.state.board).toEqual(preview.resultingBoard)
      expect(isHomeIndex(decision.move)).toBe(true)
    })

    it('matches resolveMove output on every legal move throughout a complete match', () => {
      let state = createGebetaMatch({ seed: 19 })
      while (state.status === 'active') {
        const previews = previewLegalMoves(state)
        const legal = getLegalMoves(state)
        expect(previews.map(p => p.move)).toEqual(legal)

        for (const preview of previews) {
          const resolved = resolveMove(state, preview.move)
          expect(preview.resultingBoard).toEqual(resolved.state.board)
          expect(preview.resultingCaptured).toEqual(resolved.state.captured)
          expect(preview.resultingGroups).toEqual(resolved.state.groups)
          expect(preview.drops).toBe(resolved.summary.drops)
          expect(preview.relays).toBe(resolved.summary.relays)
          expect(preview.stopReason).toBe(resolved.summary.stopReason)
          expect(preview.finalHome).toBe(resolved.summary.finalHome)
          expect(preview.capturedByMover).toBe(resolved.summary.capturedByMover)
          expect(preview.capturedByOpponent).toBe(resolved.summary.capturedByOpponent)
          expect(preview.netStones).toBe(resolved.summary.netStones)
          expect(preview.captures).toEqual(resolved.summary.captures)
          expect(preview.finishesMatch).toBe(resolved.state.status === 'finished')
          expect(preview.endReason).toBe(resolved.state.endReason)
          expect(preview.projectedOutcome).toBe(resolved.state.outcome)
        }

        const nextMove = chooseOpponentMove(state, state.turn === 'south' ? 'regular' : 'friendly').move
        state = resolveMove(state, nextMove).state
      }
      expect(previewLegalMoves(state)).toEqual([])
    })
  })

  describe('cycles, caps, and end-game house rules', () => {
    it('detects an exact infinite multi-lap relay cycle and stops with zero stones lost', () => {
      const cyclic = createGebetaPosition({
        board: [2, 0, 2, 1, 0, 1, 0, 2, 1, 0, 2, 1],
        captured: { south: 20, north: 16 },
        turn: 'south',
      })

      const res = resolveMove(cyclic, 0)
      expect(res.summary.stopReason).toBe('cycle')
      expect(res.summary.relays).toBe(59)
      expect(res.summary.drops).toBe(156)
      expect(res.summary.capturedByMover).toBe(0)
      expect(res.summary.capturedByOpponent).toBe(0)
      replayEventsAndAssert(cyclic, res.state, res.events)
      assertStoneConservation(res.state)
    })

    it('bounds long relay chains via maxRelaysPerMove without losing stones', () => {
      const capped = createGebetaPosition({
        board: [2, 0, 2, 1, 0, 1, 0, 2, 1, 0, 2, 1],
        captured: { south: 20, north: 16 },
        turn: 'south',
        rules: { maxRelaysPerMove: 10 },
      })

      const res = resolveMove(capped, 0)
      expect(res.summary.stopReason).toBe('relay_cap')
      expect(res.summary.relays).toBe(10)
      replayEventsAndAssert(capped, res.state, res.events)
      assertStoneConservation(res.state)
    })

    it('finishes immediately when a player reaches strict majority (28 stones / 7 groups)', () => {
      const nearWin = createGebetaPosition({
        board: [1, 3, 2, 0, 0, 0, 2, 2, 2, 0, 0, 0],
        captured: { south: 24, north: 12 },
        turn: 'south',
      })
      expect(nearWin.status).toBe('active')

      const res = resolveMove(nearWin, 0)
      expect(res.state.status).toBe('finished')
      expect(res.state.endReason).toBe('majority')
      expect(res.state.winner).toBe('south')
      expect(res.state.outcome).toBe('south')
      expect(res.state.captured).toEqual({ south: 28, north: 12 })
      expect(res.state.groups).toEqual({ south: 7, north: 3 })
      expect(res.state.stonesOnBoard).toBe(8)
      assertStoneConservation(res.state)
    })

    it('stops when 4 or fewer stones remain on the board and settles by groups won, including ties', () => {
      const leadEnd = createGebetaPosition({
        board: [1, 3, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0],
        captured: { south: 20, north: 20 },
        turn: 'south',
      })
      const r1 = resolveMove(leadEnd, 0)
      expect(r1.state.status).toBe('finished')
      expect(r1.state.endReason).toBe('insufficient_stones')
      expect(r1.state.winner).toBe('south')
      expect(r1.state.outcome).toBe('south')
      expect(r1.state.stonesOnBoard).toBe(4)
      assertStoneConservation(r1.state)

      const tieEnd = createGebetaPosition({
        board: [0, 0, 0, 0, 0, 2, 3, 3, 0, 0, 0, 0],
        captured: { south: 20, north: 20 },
        turn: 'south',
      })
      const r2 = resolveMove(tieEnd, 5)
      expect(r2.state.status).toBe('finished')
      expect(r2.state.endReason).toBe('insufficient_stones')
      expect(r2.state.winner).toBeNull()
      expect(r2.state.outcome).toBe('tie')
      expect(r2.state.captured).toEqual({ south: 24, north: 24 })
      expect(r2.state.stonesOnBoard).toBe(0)
      assertStoneConservation(r2.state)
    })

    it('stops when the next player has no seeds and settles strictly by groups won so far', () => {
      const starveTie = createGebetaPosition({
        board: [1, 0, 2, 2, 2, 1, 0, 0, 0, 0, 0, 0],
        captured: { south: 20, north: 20 },
        turn: 'south',
      })
      const res = resolveMove(starveTie, 0)
      expect(res.state.status).toBe('finished')
      expect(res.state.endReason).toBe('no_legal_moves')
      expect(res.state.winner).toBeNull()
      expect(res.state.outcome).toBe('tie')
      expect(res.state.stonesOnBoard).toBe(8)
      expect(res.state.captured).toEqual({ south: 20, north: 20 })
      assertStoneConservation(res.state)
    })

    it('stops on repeated match positions (position_cycle), stall_cap, and turn_cap cleanly', () => {
      const alreadyLow = createGebetaPosition({
        board: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0],
        captured: { south: 24, north: 20 },
      })
      expect(alreadyLow.status).toBe('finished')
      expect(alreadyLow.endReason).toBe('insufficient_stones')

      let repState = createGebetaPosition({
        board: [1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0],
        captured: { south: 20, north: 20 },
        turn: 'south',
        rules: { maxPositionRepeats: 2, maxStallTurns: 100, maxTurns: 200 },
      })
      const advanceBlock = (s: GebetaState): HomeIndex => {
        const legal = getLegalMoves(s)
        for (const h of legal) {
          if (s.board[h] === 1 && s.board[nextHome(h)] === 0) return h
        }
        return legal[0]!
      }
      while (repState.status === 'active') {
        repState = resolveMove(repState, advanceBlock(repState)).state
      }
      expect(repState.endReason).toBe('position_cycle')
      expect(repState.winner).toBeNull()
      expect(repState.outcome).toBe('tie')
      assertStoneConservation(repState)

      let stallState = createGebetaPosition({
        board: [1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1],
        captured: { south: 24, north: 16 },
        turn: 'south',
        rules: { maxStallTurns: 4, maxTurns: 50 },
      })
      for (let i = 0; i < 4 && stallState.status === 'active'; i++) {
        const move = getLegalMoves(stallState).find(h => stallState.board[nextHome(h)] === 0) ?? getLegalMoves(stallState)[0]!
        stallState = resolveMove(stallState, move).state
      }
      expect(stallState.status).toBe('finished')
      expect(stallState.endReason).toBe('stall_cap')
      expect(stallState.winner).toBe('south')
      assertStoneConservation(stallState)

      let turnCapState = createGebetaMatch({ seed: 5, rules: { maxTurns: 4 } })
      for (let i = 0; i < 4 && turnCapState.status === 'active'; i++) {
        turnCapState = resolveMove(turnCapState, getLegalMoves(turnCapState)[0]!).state
      }
      expect(turnCapState.status).toBe('finished')
      expect(turnCapState.endReason).toBe('turn_cap')
      expect(turnCapState.turnCount).toBe(4)
      assertStoneConservation(turnCapState)
    })
  })

  describe('human and CPU input validation', () => {
    it('rejects illegal homes, wrong-side picks, empty homes, finished matches, and invalid configs', () => {
      const start = createGebetaMatch()
      expect(isLegalMove(start, -1)).toBe(false)
      expect(isLegalMove(start, 12)).toBe(false)
      expect(isLegalMove(start, 6)).toBe(false)
      expect(isLegalMove(start, 0)).toBe(true)

      expectRuleError(() => resolveMove(start, -1 as HomeIndex), 'invalid_home')
      expectRuleError(() => resolveMove(start, 12 as HomeIndex), 'invalid_home')
      expectRuleError(() => resolveMove(start, 1.5 as HomeIndex), 'invalid_home')
      expectRuleError(() => resolveMove(start, 6), 'wrong_side')
      expectRuleError(() => previewMove(start, 9), 'wrong_side')

      const withEmpty = createGebetaPosition({
        board: [0, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 8],
        turn: 'south',
      })
      expect(isLegalMove(withEmpty, 0)).toBe(false)
      expectRuleError(() => resolveMove(withEmpty, 0), 'empty_home')
      expectRuleError(() => previewMove(withEmpty, 0), 'empty_home')

      const finished = createGebetaPosition({
        board: [4, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0],
        captured: { south: 28, north: 12 },
      })
      expect(finished.status).toBe('finished')
      expect(getLegalMoves(finished)).toEqual([])
      expect(isLegalMove(finished, 0)).toBe(false)
      expectRuleError(() => resolveMove(finished, 0), 'match_finished')
      expectRuleError(() => previewMove(finished, 0), 'match_finished')
      expectRuleError(() => chooseOpponentMove(finished, 'friendly'), 'match_finished')

      expectRuleError(() => createGebetaPosition({ board: [4, 4, 4] }), 'invalid_board')
      expectRuleError(() => createGebetaPosition({ board: [-1, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] }), 'invalid_board')
      expectRuleError(
        () => createGebetaPosition({ board: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 0], captured: { south: 3 } }),
        'invalid_board',
      )
      expectRuleError(() => createGebetaMatch({ rules: { maxRelaysPerMove: 0 } }), 'invalid_rules')
      expectRuleError(() => createGebetaMatch({ rules: { maxPositionRepeats: 1 } }), 'invalid_rules')
      expectRuleError(() => getOpponentProfile('unknown' as GebetaOpponentId), 'invalid_opponent')
      expectRuleError(() => chooseOpponentMove(start, 'unknown' as GebetaOpponentId), 'invalid_opponent')
    })
  })

  describe('fair play, stone conservation, opponents, and example winning strategy', () => {
    it('satisfies exact 180-degree board symmetry between south and north', () => {
      const southState = createGebetaPosition({
        board: [2, 5, 3, 0, 4, 2, 1, 3, 6, 2, 0, 4],
        captured: { south: 8, north: 8 },
        turn: 'south',
      })
      const northState = createGebetaPosition({
        board: mirrorBoard(southState.board),
        captured: { south: 8, north: 8 },
        turn: 'north',
      })

      for (const h of getLegalMoves(southState)) {
        const sr = resolveMove(southState, h)
        const nr = resolveMove(northState, mirrorHome(h))
        expect(nr.state.board).toEqual(mirrorBoard(sr.state.board))
        expect(nr.state.captured.north).toBe(sr.state.captured.south)
        expect(nr.state.captured.south).toBe(sr.state.captured.north)
        expect(nr.summary.drops).toBe(sr.summary.drops)
        expect(nr.summary.relays).toBe(sr.summary.relays)
        expect(nr.summary.stopReason).toBe(sr.summary.stopReason)
        expect(nr.summary.finalHome).toBe(mirrorHome(sr.summary.finalHome))
      }
    })

    it('provides three distinct, deterministic, CPU-bounded opponents from friendly to master', () => {
      expect(GEBETA_OPPONENTS.map(o => o.id)).toEqual(['friendly', 'regular', 'master'])
      expect(GEBETA_OPPONENTS.map(o => o.tier)).toEqual([1, 2, 3])
      expect(GEBETA_OPPONENTS[0]!.maxNodes).toBeLessThan(GEBETA_OPPONENTS[1]!.maxNodes)
      expect(GEBETA_OPPONENTS[1]!.maxNodes).toBeLessThan(GEBETA_OPPONENTS[2]!.maxNodes)

      const mid = resolveMove(createGebetaMatch({ seed: 77 }), 0).state
      for (const opponent of GEBETA_OPPONENTS) {
        const d1 = chooseOpponentMove(mid, opponent.id)
        const d2 = chooseOpponentMove(mid, opponent.id)
        expect(d1).toEqual(d2)
        expect(isLegalMove(mid, d1.move)).toBe(true)
        expect(d1.nodesEvaluated).toBeLessThanOrEqual(opponent.maxNodes)

        const tight = chooseOpponentMove(mid, opponent.id, { maxNodes: 2 })
        expect(isLegalMove(mid, tight.move)).toBe(true)
        expect(tight.nodesEvaluated).toBeLessThanOrEqual(2)
        expect(tight.budgetCapped).toBe(true)
      }

      const afterOpen = resolveMove(createGebetaMatch({ seed: 3 }), 2).state
      const dFriendly = chooseOpponentMove(afterOpen, 'friendly')
      const dRegular = chooseOpponentMove(afterOpen, 'regular')
      const dMaster = chooseOpponentMove(afterOpen, 'master')
      expect(dFriendly.depthReached).toBe(1)
      expect(dRegular.depthReached).toBe(2)
      expect(dMaster.depthReached).toBeGreaterThanOrEqual(4)

      const chosenByTier = new Set<string>()
      for (let seed = 1; seed <= 8; seed++) {
        const s = resolveMove(createGebetaMatch({ seed }), 0).state
        const f = chooseOpponentMove(s, 'friendly').move
        const r = chooseOpponentMove(s, 'regular').move
        const m = chooseOpponentMove(s, 'master').move
        if (f !== r) chosenByTier.add('f!=r')
        if (r !== m) chosenByTier.add('r!=m')
        if (f !== m) chosenByTier.add('f!=m')
      }
      expect(chosenByTier).toEqual(new Set(['f!=r', 'r!=m', 'f!=m']))
    })

    it('conserves all 48 stones and maintains strength order across balanced seeded matches', () => {
      const scoreSeries = (a: GebetaOpponentId, b: GebetaOpponentId, pairs: number) => {
        let aWins = 0
        let bWins = 0
        for (let i = 1; i <= pairs; i++) {
          for (const firstPlayer of ['south', 'north'] as const) {
            const { state } = playFullMatch(a, b, { seed: i * 37 + (firstPlayer === 'north' ? 5 : 0), firstPlayer })
            expect(state.status).toBe('finished')
            expect(state.turnCount).toBeLessThanOrEqual(DEFAULT_GEBETA_RULES.maxTurns)
            if (state.winner === 'south') aWins += 1
            else if (state.winner === 'north') bWins += 1
          }
        }
        return { aWins, bWins }
      }

      const regVsFriendly = scoreSeries('regular', 'friendly', 10)
      expect(regVsFriendly.aWins).toBeGreaterThan(regVsFriendly.bWins)

      const masterVsFriendly = scoreSeries('master', 'friendly', 8)
      expect(masterVsFriendly.aWins).toBeGreaterThanOrEqual(14)

      const masterVsRegular = scoreSeries('master', 'regular', 8)
      expect(masterVsRegular.aWins).toBeGreaterThan(masterVsRegular.bWins)
    })

    it('allows an example public-API strategy to beat both friendly and regular opponents', () => {
      for (const opponent of ['friendly', 'regular'] as const) {
        let wins = 0
        let losses = 0
        for (let i = 1; i <= 10; i++) {
          for (const firstPlayer of ['south', 'north'] as const) {
            const { state } = playFullMatch(examplePlayerStrategy, opponent, {
              seed: i * 37 + (firstPlayer === 'north' ? 5 : 0),
              firstPlayer,
            })
            if (state.winner === 'south') wins += 1
            else if (state.winner === 'north') losses += 1
          }
        }
        expect(wins, `example strategy vs ${opponent}`).toBeGreaterThan(losses)
      }
    })

    it('reproduces a verified human-first winning sequence against friendly (seed 35) and regular (seed 8)', () => {
      let friendlyMatch = createGebetaMatch({ seed: 35, firstPlayer: 'south' })
      const friendlyHumanMoves: readonly HomeIndex[] = [0, 3, 1, 0, 2]
      const friendlyCpuMoves: HomeIndex[] = []
      let humanIdx = 0

      while (friendlyMatch.status === 'active') {
        if (friendlyMatch.turn === 'south') {
          const move = friendlyHumanMoves[humanIdx]!
          humanIdx += 1
          const res = resolveMove(friendlyMatch, move)
          replayEventsAndAssert(friendlyMatch, res.state, res.events)
          assertStoneConservation(res.state)
          friendlyMatch = res.state
        } else {
          const decision = chooseOpponentMove(friendlyMatch, 'friendly')
          friendlyCpuMoves.push(decision.move)
          const res = resolveMove(friendlyMatch, decision.move)
          replayEventsAndAssert(friendlyMatch, res.state, res.events)
          assertStoneConservation(res.state)
          friendlyMatch = res.state
        }
      }

      expect(humanIdx).toBe(friendlyHumanMoves.length)
      expect(friendlyCpuMoves).toEqual([11, 6, 7, 8])
      expect(friendlyMatch.winner).toBe('south')
      expect(friendlyMatch.endReason).toBe('majority')
      expect(friendlyMatch.captured).toEqual({ south: 28, north: 16 })
      expect(friendlyMatch.groups).toEqual({ south: 7, north: 4 })
      expect(friendlyMatch.turnCount).toBe(9)

      let regularMatch = createGebetaMatch({ seed: 8, firstPlayer: 'south' })
      const regularHumanMoves: readonly HomeIndex[] = [0, 3, 3, 2, 0, 0, 2]
      const regularCpuMoves: HomeIndex[] = []
      let regIdx = 0

      while (regularMatch.status === 'active') {
        if (regularMatch.turn === 'south') {
          const move = regularHumanMoves[regIdx]!
          regIdx += 1
          const res = resolveMove(regularMatch, move)
          replayEventsAndAssert(regularMatch, res.state, res.events)
          assertStoneConservation(res.state)
          regularMatch = res.state
        } else {
          const decision = chooseOpponentMove(regularMatch, 'regular')
          regularCpuMoves.push(decision.move)
          const res = resolveMove(regularMatch, decision.move)
          replayEventsAndAssert(regularMatch, res.state, res.events)
          assertStoneConservation(res.state)
          regularMatch = res.state
        }
      }

      expect(regIdx).toBe(regularHumanMoves.length)
      expect(regularCpuMoves).toEqual([7, 6, 8, 11, 10, 8])
      expect(regularMatch.winner).toBe('south')
      expect(regularMatch.endReason).toBe('insufficient_stones')
      expect(regularMatch.captured).toEqual({ south: 24, north: 20 })
      expect(regularMatch.groups).toEqual({ south: 6, north: 5 })
      expect(regularMatch.turnCount).toBe(13)
    })
  })
})
