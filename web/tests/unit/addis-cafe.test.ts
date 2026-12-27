import { expect, it } from 'vitest'
import { addMove, fileScore, firstWin, gossip, league, openTable, replay, validLeague, type Round } from '../../src/app/addis/cafe-league'
import { champion, invitations, rivals, type Rival } from '../../src/app/addis/cafe-story'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { begin, type Journey } from '../../src/app/addis/journey'

const matches: Record<Rival, Round> = {
  lily: { seed: 35, moves: [0, 11, 3, 6, 1, 7, 0, 8, 2] },
  eli: { seed: 8, moves: [0, 7, 3, 6, 3, 8, 2, 11, 0, 10, 0, 8, 2] },
  almaz: { seed: 5, moves: [0, 9, 1, 6, 0, 10, 1, 7, 4, 9, 4, 10, 2, 7, 5, 8, 5, 8, 3, 7, 2, 8, 0, 10, 3, 11, 3, 7, 0, 6, 1, 9, 2] },
}

function reload(s: Journey): Journey {
  const checkpoint = resumeRide(JSON.parse(JSON.stringify({ revision: 'league', state: s })))
  expect(checkpoint.failed).toBeUndefined()
  return checkpoint.ride
}

function win(s: Journey, id: Rival, winner: Rival) {
  const { seed, moves } = matches[id]
  let state = openTable(s, id, seed)
  for (const move of moves) state = addMove(state, id, move)
  const last = reload(state)
  expect(replay(league(last).games[id]!)?.winner).toBe('south')
  const next = fileScore(last, id, winner)
  expect(fileScore(next, id, winner)).toBe(next)
  return reload(next)
}

it('keeps different tables open across reloads and refuses a move from the wrong row', () => {
  const s = openTable(openTable(begin(), 'pair', 55), 'lily', 35)
  expect(addMove(s, 'lily', 9)).toBe(s)
  const moved = addMove(addMove(s, 'pair', 1), 'lily', 0)
  const resumed = league(reload(moved))
  expect(replay(resumed.games.pair!)?.turn).toBe('north')
  expect(resumed.games.lily?.moves).toEqual([0])
  expect(replay(resumed.games.pair!)?.board).not.toEqual(replay(resumed.games.lily!)?.board)
  expect(fileScore(moved, 'lily', 'lily')).toBe(moved)
  expect(moved.earned).toBe(0)
})

it('keeps all eight sets of rumours consistent, in any order and without course credit', () => {
  const counts: Record<string, number> = {}
  for (let bits = 0; bits < 8; bits++) {
    for (const first of rivals) for (const second of rivals.filter(r => r !== first)) {
      const order = [first, second, rivals.find(r => r !== first && r !== second)!]
      let s = begin()
      const totals = { lily: 0, eli: 0, almaz: 0 }
      for (const id of order) {
        expect(champion(league(s).scores)).toBeUndefined()
        const winner = bits & (1 << rivals.indexOf(id)) ? id : invitations[id].plays
        totals[winner]++
        s = win(s, id, winner)
      }
      const title = rivals.find(id => totals[id] === 2) ?? 'shared'
      counts[title] = (counts[title] ?? 0) + 1
      expect(league(s).cuttings).toEqual([title])
      expect(s).toMatchObject({ done: [], bonds: {}, xp: 10 + 3 * firstWin, earned: 3 * firstWin, follow: 'hana' })
    }
  }
  expect(counts).toEqual({ eli: 12, almaz: 12, lily: 12, shared: 12 })
})

it('lets fresh results change and collect all four endings, paying each table once', () => {
  let s = win(begin(), 'lily', 'lily')
  expect(gossip(league(s), 'almaz')).toBe(invitations.almaz.callback)
  s = win(s, 'almaz', 'almaz')
  expect(gossip(league(s), 'almaz')).toBeUndefined()
  expect(gossip(league(s), 'eli')).toBe(invitations.eli.callback)
  s = win(s, 'eli', 'eli')
  expect(gossip(league(s), 'lily')).toBeUndefined()
  s = win(s, 'eli', 'lily')
  s = win(s, 'lily', 'almaz')
  s = win(s, 'almaz', 'eli')
  s = win(s, 'eli', 'eli')
  s = win(s, 'eli', 'eli')
  expect(league(s).cuttings).toEqual(['shared', 'lily', 'almaz', 'eli'])
  expect(s.earned).toBe(3 * firstWin)
})

it('rejects illegal histories, impossible opponents and unbounded saves', () => {
  const s = openTable(begin(), 'lily', 35)
  const current = league(s)
  for (const corrupt of [
    { games: { pair: { seed: -1, moves: [] } } }, { games: { pair: { seed: 4, moves: ['1'] } } },
    { games: { lily: { seed: 5, moves: [0, 0] } } }, { games: { eli: { seed: 5, moves: Array(161).fill(0) } } },
    { games: { pair: { seed: 2, moves: [...matches.lily.moves, 6] } } }, { scores: { lily: 'eli' } },
    { played: ['constructor'] }, { cuttings: ['shared', 'shared'] }, { heard: ['pair'] },
  ]) {
    const cafe = { ...current, ...corrupt }
    expect(validLeague(cafe)).toBe(false)
    expect(resumeRide({ revision: 'bad', state: { ...s, cafe } }).failed).toBe(true)
  }
})
