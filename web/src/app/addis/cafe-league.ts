import { champion, endings, invitations, isRival, rivals, type Ending, type Rival, type Scorecard, type Table } from './cafe-story'
import { createGebetaMatch, DEFAULT_GEBETA_RULES, isLegalMove, resolveMove, type HomeIndex } from './gebeta'
import type { Journey } from './journey'

export interface Round {
  seed: number
  moves: HomeIndex[]
}

export interface League {
  scores: Scorecard
  cuttings: Ending[]
  games: Partial<Record<Table, Round>>
  played: Rival[]
  heard: Rival[]
}

export function league(s: Journey): League {
  return s.cafe ?? { scores: {}, cuttings: [], games: {}, played: [], heard: [] }
}

export function replay(round: Round) {
  let state = createGebetaMatch({ seed: round.seed })
  for (const move of round.moves) {
    if (!isLegalMove(state, move)) return
    state = resolveMove(state, move).state
  }
  return state
}

const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype
const unique = (v: unknown, allowed: (s: string) => boolean) =>
  Array.isArray(v) && v.length <= 4 && new Set(v).size === v.length && v.every(k => typeof k === 'string' && allowed(k))

export function validLeague(v: unknown): v is League {
  if (!record(v) || !record(v.scores) || !record(v.games) || !unique(v.played, isRival) || !unique(v.heard, isRival) ||
      !unique(v.cuttings, key => Object.hasOwn(endings, key))) return false
  for (const [id, winner] of Object.entries(v.scores)) {
    if (!isRival(id) || (winner !== id && winner !== invitations[id].plays)) return false
  }
  return Object.entries(v.games).every(([id, g]) => (id === 'pair' || isRival(id)) && record(g) &&
    typeof g.seed === 'number' && Number.isInteger(g.seed) && g.seed >= 0 && g.seed <= 0xffffffff &&
    Array.isArray(g.moves) && g.moves.length <= DEFAULT_GEBETA_RULES.maxTurns &&
    !!replay({ seed: g.seed, moves: g.moves }))
}

export function gossip(current: League, id: Rival) {
  const neighbour = rivals.find(who => invitations[who].plays === id)!
  return !current.cuttings.length && !current.heard.includes(id) && current.scores[neighbour]
    ? invitations[id].callback : undefined
}

export function openTable(s: Journey, id: Table, seed: number): Journey {
  const current = league(s)
  const games = { ...current.games, [id]: { seed, moves: [] } }
  const { played, heard } = current
  return { ...s, cafe: {
    ...current, games,
    played: id !== 'pair' && !played.includes(id) ? [...played, id] : played,
    heard: id !== 'pair' && gossip(current, id) ? [...heard, id] : heard,
  } }
}

export function addMove(s: Journey, id: Table, move: HomeIndex): Journey {
  const current = league(s)
  const round = current.games[id]
  if (!round) return s
  const before = replay(round)
  if (!before || !isLegalMove(before, move)) return s
  const game = { ...round, moves: [...round.moves, move] }
  return { ...s, cafe: { ...current, games: { ...current.games, [id]: game } } }
}

export const firstWin = 12

export function fileScore(s: Journey, id: Rival, winner: Rival): Journey {
  const current = league(s)
  const round = current.games[id]
  if (!round || (winner !== id && winner !== invitations[id].plays) || replay(round)?.winner !== 'south') return s
  const reward = current.scores[id] ? 0 : firstWin
  const scores = { ...current.scores, [id]: winner }
  const ending = champion(scores)
  const cuttings = ending && !current.cuttings.includes(ending) ? [...current.cuttings, ending] : current.cuttings
  const games = { ...current.games }
  delete games[id]
  return { ...s, cafe: { ...current, scores, games, cuttings }, xp: s.xp + reward, earned: s.earned + reward }
}
