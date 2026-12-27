import { describe, expect, it } from 'vitest'
import { buildContent } from '../../plugins/content'
import type { Battle } from '../../src/app/addis/Battle'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { begin, enter, fidelAward, type Journey } from '../../src/app/addis/journey'
import { gamePhrases, learnedReplies, residents } from '../../src/app/addis/stories'
import {
  PLAYER_MAX_CHARGE,
  PLAYER_MAX_SIGNAL,
  bandForRound,
  battleDoneId,
  canAffordMove,
  claimBattleReward,
  computeGrade,
  defeatedRivals,
  incomingRivalDamage,
  previewMove,
  revealHint,
  rivalProfile,
  rivals,
  selectMove,
  startBattle,
  submitAnswer,
  type BattleState,
  type MoveId,
  type RivalId,
} from '../../src/app/addis/battle-engine'

function tacticalMove(state: BattleState): MoveId {
  const { intent, player } = state
  if ((intent.kind === 'charge' || intent.kind === 'hype' || intent.kind === 'wall') && canAffordMove(state, 'jam')) {
    return 'jam'
  }
  if (intent.kind === 'unleash' || intent.kind === 'surge' || intent.kind === 'hex') {
    return 'filter'
  }
  if (canAffordMove(state, 'anthem') && (state.rival.signal <= 45 || player.signal <= 55)) {
    return 'anthem'
  }
  return 'broadcast'
}

function playSmart(rivalId: RivalId, options?: { useHints?: boolean; proMode?: boolean; seed?: number }) {
  let state = startBattle(rivalId, { seed: options?.seed ?? 0, proMode: options?.proMode })
  for (let guard = 0; guard < 25 && state.phase === 'active'; guard++) {
    if (options?.useHints) state = revealHint(state)
    state = selectMove(state, tacticalMove(state))
    state = submitAnswer(state, state.prompt.phraseId)
  }
  return state
}

function wrongOption(state: BattleState): number {
  return state.prompt.options.find(id => id !== state.prompt.phraseId)!
}

describe('Addis tactical radio battles', () => {
  it('uses only existing game phrase IDs with bundled audio and three distinguishable choices', () => {
    const content = buildContent()
    const allowed = new Set(gamePhrases)
    const residentIds = new Set(residents.map(r => r.id))
    expect(rivals.length).toBeGreaterThanOrEqual(5)
    for (const rival of rivals) {
      expect(residentIds.has(rival.id)).toBe(true)
      expect(rival.doneId).toBe(`battle-${rival.id}`)
      expect(rival.prompts.length).toBeGreaterThanOrEqual(8)
      const kinds = new Set(rival.prompts.map(p => p.kind))
      expect(kinds).toEqual(new Set(['cue', 'decode']))
      for (const prompt of rival.prompts) {
        expect(prompt.options).toContain(prompt.phraseId)
        expect(new Set(prompt.options).size).toBe(3)
        const labels = prompt.options.map(id => {
          expect(allowed.has(id), `${rival.id}: phrase ${id} must be in gamePhrases`).toBe(true)
          const phrase = content.phrases.find((p: { id: number }) => p.id === id)
          expect(phrase?.amharic, String(id)).toBeTruthy()
          expect(content.audio['phrase:' + id], String(id)).toBeTruthy()
          return phrase!.english + (phrase!.notes ? ' · ' + phrase!.notes : '')
        })
        expect(new Set(labels).size, `${rival.id} prompt ${prompt.phraseId}`).toBe(3)
      }
    }
  })

  it.each(rivals)('can beat $id cleanly without hints, with English hints, and on Pro Band', rival => {
    const clean = playSmart(rival.id)
    expect(clean.phase).toBe('won')
    expect(clean.rival.signal).toBe(0)
    expect(clean.player.signal).toBeGreaterThan(0)
    expect(clean.stats.slips).toBe(0)
    expect(clean.stats.turns).toBeGreaterThanOrEqual(3)
    expect(clean.stats.turns).toBeLessThanOrEqual(10)
    expect(['S', 'A']).toContain(computeGrade(clean))

    const assisted = playSmart(rival.id, { useHints: true })
    expect(assisted.phase).toBe('won')
    expect(assisted.stats.cleanReads).toBe(0)

    const pro = playSmart(rival.id, { proMode: true, seed: 2 })
    expect(pro.phase).toBe('won')
  })

  it('produces real losses when slipping on Amharic or ignoring rival intents', () => {
    let slipped = startBattle('nahom')
    for (let i = 0; i < 20 && slipped.phase === 'active'; i++) {
      slipped = selectMove(slipped, 'broadcast')
      slipped = submitAnswer(slipped, wrongOption(slipped))
    }
    expect(slipped.phase).toBe('lost')
    expect(slipped.player.signal).toBe(0)
    expect(slipped.rival.signal).toBeGreaterThan(0)

    for (const id of ['almaz', 'dawit', 'saba', 'hana'] as const) {
      let reckless = startBattle(id)
      for (let i = 0; i < 20 && reckless.phase === 'active'; i++) {
        reckless = revealHint(reckless)
        reckless = selectMove(reckless, 'broadcast')
        reckless = submitAnswer(reckless, reckless.prompt.phraseId)
      }
      expect(reckless.phase, `broadcast-spam should lose to ${id}`).toBe('lost')
      expect(reckless.stats.slips).toBe(0)
    }
  })

  it('awards one-time game XP per rival via battle-* Journey.done IDs with zero course XP or double rewards', () => {
    let journey: Journey = begin()
    const startXp = journey.xp
    let expectedGain = 0

    let lost = startBattle('nahom')
    while (lost.phase === 'active') lost = submitAnswer(lost, wrongOption(lost))
    expect(lost.phase).toBe('lost')
    const afterLoss = claimBattleReward(journey, lost)
    expect(afterLoss).toEqual({ state: journey, xp: 0, firstWin: false, doneId: 'battle-nahom' })
    expect(afterLoss.state).toBe(journey)

    for (const rival of rivals) {
      const win = playSmart(rival.id)
      const first = claimBattleReward(journey, win)
      expect(first.firstWin).toBe(true)
      expect(first.xp).toBe(rival.reward)
      expect(first.doneId).toBe(battleDoneId(rival.id))
      expect(first.state.done).toContain(rival.doneId)
      expect(fidelAward(rival.doneId)).toBe(0)

      journey = first.state
      expectedGain += rival.reward
      expect(journey.xp).toBe(startXp + expectedGain)
      expect(journey.earned).toBe(expectedGain)
      expect(journey.bonds).toEqual({})

      const rematch = playSmart(rival.id, { seed: 3 })
      const second = claimBattleReward(journey, rematch)
      expect(second.firstWin).toBe(false)
      expect(second.xp).toBe(0)
      expect(second.state).toBe(journey)
      expect(journey.done.filter(id => id === rival.doneId)).toHaveLength(1)
    }

    expect(defeatedRivals(journey)).toEqual(rivals.map(r => r.id))
    expect(learnedReplies(journey.done)).toEqual([])

    const serialized = JSON.parse(JSON.stringify({ revision: 'rev-battle', state: journey }))
    const resumed = resumeRide(serialized)
    expect(resumed.failed).toBeUndefined()
    expect(resumed.ride).toEqual(journey)

    const inPast = enter(journey, 'adwa')
    expect(resumeRide({ revision: 'rev-past', state: inPast }).failed).toBeUndefined()
  })

  it('enforces distinct rival mechanics: Almaz shield/bargain, Dawit hex/charge, Saba hype, Hana phase 2', () => {
    const almazStart = startBattle('almaz')
    expect(almazStart.intent.kind).toBe('wall')
    const hitWall = submitAnswer(selectMove(almazStart, 'broadcast'), almazStart.prompt.phraseId)
    expect(hitWall.lastTurn?.playerDamageDealt).toBe(0)
    expect(hitWall.rival.carriedBonus).toBe(4)

    const brokeWall = submitAnswer(selectMove(almazStart, 'jam'), almazStart.prompt.phraseId)
    expect(brokeWall.lastTurn?.brokeIntent).toBe(true)
    expect(brokeWall.lastTurn?.playerDamageDealt).toBe(29)
    expect(brokeWall.lastTurn?.playerDamageTaken).toBe(0)
    expect(brokeWall.rival.carriedBonus).toBe(0)
    expect(brokeWall.rival.staticTurns).toBe(1)

    const dawitStart = startBattle('dawit')
    expect(dawitStart.intent.kind).toBe('hex')
    const ateHex = submitAnswer(selectMove(dawitStart, 'broadcast'), dawitStart.prompt.phraseId)
    expect(ateHex.lastTurn?.chargeDrained).toBe(1)
    expect(ateHex.player.charge).toBe(1)

    const filteredHex = submitAnswer(selectMove(dawitStart, 'filter'), dawitStart.prompt.phraseId)
    expect(filteredHex.lastTurn?.drainBlocked).toBe(true)
    expect(filteredHex.lastTurn?.countered).toBe(true)
    expect(filteredHex.lastTurn?.playerDamageTaken).toBe(0)
    expect(filteredHex.player.charge).toBe(2)

    expect(filteredHex.intent.kind).toBe('charge')
    const jammedCharge = submitAnswer(selectMove(filteredHex, 'jam'), filteredHex.prompt.phraseId)
    expect(jammedCharge.lastTurn?.brokeIntent).toBe(true)
    expect(jammedCharge.rival.charged).toBe(0)
    expect(jammedCharge.intent.kind).not.toBe('unleash')

    const ignoredCharge = submitAnswer(selectMove(filteredHex, 'broadcast'), filteredHex.prompt.phraseId)
    expect(ignoredCharge.rival.charged).toBe(40)
    expect(ignoredCharge.intent.kind).toBe('unleash')
    expect(incomingRivalDamage(ignoredCharge)).toBe(44)

    const sabaStart = startBattle('saba')
    expect(sabaStart.intent.kind).toBe('hype')
    const allowedHype = submitAnswer(selectMove(sabaStart, 'broadcast'), sabaStart.prompt.phraseId)
    expect(allowedHype.rival.power).toBe(5)

    const jammedHype = submitAnswer(selectMove(sabaStart, 'jam'), sabaStart.prompt.phraseId)
    expect(jammedHype.lastTurn?.brokeIntent).toBe(true)
    expect(jammedHype.rival.power).toBe(0)

    let hana = startBattle('hana')
    let sawPhase2 = false
    for (let i = 0; i < 12 && hana.phase === 'active'; i++) {
      hana = selectMove(hana, tacticalMove(hana))
      hana = submitAnswer(hana, hana.prompt.phraseId)
      if (hana.lastTurn?.triggeredPhase2) sawPhase2 = true
    }
    expect(sawPhase2).toBe(true)
    expect(hana.rival.phase2).toBe(true)
    expect(hana.rival.power).toBeGreaterThanOrEqual(3)
    expect(hana.phase).toBe('won')
  })

  it('validates charge limits, Anthem shield pierce and stall on slip, round bands, fair retries, and Battle export', () => {
    const checkContract: (props: Parameters<typeof Battle>[0]) => void = ({ s: _s, save: _save, close: _close }: {
      s: Journey
      save: (next: Journey) => void
      close: () => void
    }) => {}
    expect(typeof checkContract).toBe('function')

    let s = startBattle('nahom')
    expect(canAffordMove(s, 'anthem')).toBe(false)
    expect(selectMove(s, 'anthem').selectedMove).toBe('broadcast')
    expect(previewMove(s, 'anthem').affordable).toBe(false)

    expect(submitAnswer(s, 999999)).toBe(s)

    s = submitAnswer(selectMove(s, 'broadcast'), s.prompt.phraseId)
    s = submitAnswer(selectMove(s, 'filter'), s.prompt.phraseId)
    expect(s.player.charge).toBe(3)
    expect(s.round).toBe(3)
    expect(s.band).toEqual(bandForRound(3))
    expect(s.band.id).toBe('rush')
    expect(s.intent.kind).toBe('wall')

    const stalled = submitAnswer(selectMove(s, 'anthem'), wrongOption(s))
    expect(stalled.lastTurn?.right).toBe(false)
    expect(stalled.player.charge).toBe(2)
    expect(stalled.lastTurn?.playerHealed).toBe(0)

    const injured: BattleState = { ...s, player: { ...s.player, signal: 60 } }
    const piercer = submitAnswer(selectMove(injured, 'anthem'), injured.prompt.phraseId)
    expect(piercer.lastTurn?.playerDamageDealt).toBe(45)
    expect(piercer.lastTurn?.playerHealed).toBe(12)
    expect(piercer.player.signal).toBeLessThanOrEqual(PLAYER_MAX_SIGNAL)
    expect(piercer.player.charge).toBe(0)

    let charged = startBattle('nahom')
    for (let i = 0; i < 5 && charged.phase === 'active'; i++) {
      charged = submitAnswer(selectMove(charged, 'filter'), charged.prompt.phraseId)
    }
    expect(charged.player.charge).toBeLessThanOrEqual(PLAYER_MAX_CHARGE)

    expect(bandForRound(1).id).toBe('open')
    expect(bandForRound(4).id).toBe('callin')
    expect(bandForRound(6).id).toBe('prime')
    expect(bandForRound(7).id).toBe('overtime')
    expect(bandForRound(9).attackBonus).toBeGreaterThan(bandForRound(7).attackBonus)

    const retry = startBattle('hana', { seed: 4 })
    expect(retry.round).toBe(1)
    expect(retry.phase).toBe('active')
    expect(retry.player.signal).toBe(PLAYER_MAX_SIGNAL)
    expect(retry.rival.signal).toBe(rivalProfile('hana').maxSignal)
    expect(retry.lastTurn).toBeNull()
    expect(retry.prompt.phraseId).not.toBe(startBattle('hana', { seed: 0 }).prompt.phraseId)
  })
})
