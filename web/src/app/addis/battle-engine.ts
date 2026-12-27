import type { Journey } from './journey'
import {
  PLAYER_MAX_CHARGE,
  PLAYER_MAX_SIGNAL,
  PLAYER_START_CHARGE,
  moveById,
  rivalProfile,
  rivalResident,
  rivals,
  type BattlePrompt,
  type MoveId,
  type RivalId,
  type RivalIntent,
  type RoundBand,
} from './battle-data'

export {
  PLAYER_MAX_CHARGE,
  PLAYER_MAX_SIGNAL,
  PLAYER_START_CHARGE,
  moveById,
  moves,
  rivalProfile,
  rivalResident,
  rivals,
  type BattlePrompt,
  type IntentKind,
  type MoveId,
  type MoveSpec,
  type RivalId,
  type RivalIntent,
  type RivalProfile,
  type RoundBand,
} from './battle-data'

export type BattlePhase = 'active' | 'won' | 'lost'
export type BattleGrade = 'S' | 'A' | 'B' | 'C'

export interface BandInfo {
  id: RoundBand
  name: string
  detail: string
  attackBonus: number
  callInHeal: number
  extraCharge: number
}

export interface PlayerStatus {
  signal: number
  maxSignal: number
  charge: number
  maxCharge: number
  streak: number
  bestStreak: number
}

export interface RivalStatus {
  signal: number
  maxSignal: number
  power: number
  carriedBonus: number
  staticTurns: number
  charged: number
  phase2: boolean
  scriptIndex: number
}

export interface TurnStats {
  turns: number
  correct: number
  slips: number
  cleanReads: number
  counters: number
  breaks: number
}

export interface TurnOutcome {
  round: number
  move: MoveId
  right: boolean
  cleanRead: boolean
  chosenId: number
  answerId: number
  promptKind: BattlePrompt['kind']
  intentKind: RivalIntent['kind']
  intentName: string
  headline: string
  detail: string
  playerDamageDealt: number
  playerBlocked: number
  playerDamageTaken: number
  playerHealed: number
  chargeDelta: number
  brokeIntent: boolean
  countered: boolean
  drainBlocked: boolean
  chargeDrained: number
  rivalHealed: number
  triggeredPhase2: boolean
}

export interface BattleState {
  rivalId: RivalId
  proMode: boolean
  seed: number
  round: number
  phase: BattlePhase
  band: BandInfo
  player: PlayerStatus
  rival: RivalStatus
  intent: RivalIntent
  prompt: BattlePrompt
  promptIndex: number
  revealedHint: boolean
  selectedMove: MoveId
  stats: TurnStats
  lastTurn: TurnOutcome | null
}

export interface MovePreview {
  move: MoveId
  affordable: boolean
  headline: string
  detail: string
  tacticalMatch: 'break' | 'counter' | 'pierce' | 'standard'
}

export interface RewardResult {
  state: Journey
  xp: number
  firstWin: boolean
  doneId: `battle-${RivalId}`
}

export function battleDoneId(rivalId: RivalId): `battle-${RivalId}` {
  return rivalProfile(rivalId).doneId
}

export function defeatedRivals(s: Journey): RivalId[] {
  return rivals.filter(r => s.done.includes(r.doneId)).map(r => r.id)
}

export function bandForRound(round: number): BandInfo {
  if (round >= 7) {
    const extra = 4 + (round - 7) * 2
    return {
      id: 'overtime',
      name: 'Overtime',
      detail: `+${extra} pressure on all hits`,
      attackBonus: extra,
      callInHeal: 0,
      extraCharge: 0,
    }
  }
  if (round === 3) {
    return {
      id: 'rush',
      name: 'Rush Hour',
      detail: '+4 pressure on all hits',
      attackBonus: 4,
      callInHeal: 0,
      extraCharge: 0,
    }
  }
  if (round === 4) {
    return {
      id: 'callin',
      name: 'Listener Call-In',
      detail: '+5 signal on clean reply',
      attackBonus: 0,
      callInHeal: 5,
      extraCharge: 0,
    }
  }
  if (round === 6) {
    return {
      id: 'prime',
      name: 'Prime Time',
      detail: '+4 pressure · +1 bonus charge',
      attackBonus: 4,
      callInHeal: 0,
      extraCharge: 1,
    }
  }
  return {
    id: 'open',
    name: 'Open Air',
    detail: 'Standard frequency',
    attackBonus: 0,
    callInHeal: 0,
    extraCharge: 0,
  }
}

function rotateOptions(options: readonly [number, number, number], offset: number): [number, number, number] {
  const shift = ((offset % 3) + 3) % 3
  return [options[shift]!, options[(shift + 1) % 3]!, options[(shift + 2) % 3]!]
}

function promptAt(rivalId: RivalId, index: number, seed: number): BattlePrompt {
  const deck = rivalProfile(rivalId).prompts
  const raw = deck[((index + seed) % deck.length + deck.length) % deck.length]!
  return { ...raw, options: rotateOptions(raw.options, index + seed) }
}

function nextIntent(rivalId: RivalId, rival: RivalStatus): { intent: RivalIntent; scriptIndex: number } {
  const profile = rivalProfile(rivalId)
  if (rival.charged > 0) {
    return {
      intent: { kind: 'unleash', name: profile.unleashName, damage: rival.charged },
      scriptIndex: rival.scriptIndex,
    }
  }
  const script = rival.phase2 && profile.phase2Intents ? profile.phase2Intents : profile.intents
  const intent = script[rival.scriptIndex % script.length]!
  return { intent, scriptIndex: rival.scriptIndex + 1 }
}

export function startBattle(rivalId: RivalId, options?: { seed?: number; proMode?: boolean }): BattleState {
  const profile = rivalProfile(rivalId)
  const seed = Math.abs(Math.floor(options?.seed ?? 0))
  const proMode = Boolean(options?.proMode)
  const maxSignal = proMode ? Math.round(profile.maxSignal * 1.15) : profile.maxSignal
  const initialRival: RivalStatus = {
    signal: maxSignal,
    maxSignal,
    power: proMode ? 2 : 0,
    carriedBonus: 0,
    staticTurns: 0,
    charged: 0,
    phase2: false,
    scriptIndex: 0,
  }
  const first = nextIntent(rivalId, initialRival)
  return {
    rivalId,
    proMode,
    seed,
    round: 1,
    phase: 'active',
    band: bandForRound(1),
    player: {
      signal: PLAYER_MAX_SIGNAL,
      maxSignal: PLAYER_MAX_SIGNAL,
      charge: PLAYER_START_CHARGE,
      maxCharge: PLAYER_MAX_CHARGE,
      streak: 0,
      bestStreak: 0,
    },
    rival: { ...initialRival, scriptIndex: first.scriptIndex },
    intent: first.intent,
    prompt: promptAt(rivalId, 0, seed),
    promptIndex: 0,
    revealedHint: false,
    selectedMove: 'broadcast',
    stats: { turns: 0, correct: 0, slips: 0, cleanReads: 0, counters: 0, breaks: 0 },
    lastTurn: null,
  }
}

export function canAffordMove(state: BattleState, move: MoveId): boolean {
  return state.player.charge >= moveById[move].cost
}

export function selectMove(state: BattleState, move: MoveId): BattleState {
  if (state.phase !== 'active' || !canAffordMove(state, move)) return state
  return state.selectedMove === move ? state : { ...state, selectedMove: move }
}

export function revealHint(state: BattleState): BattleState {
  if (state.phase !== 'active' || state.revealedHint) return state
  return { ...state, revealedHint: true }
}

function streakBonusFor(streak: number): number {
  if (streak >= 3) return 4
  if (streak === 2) return 2
  return 0
}

export function incomingRivalDamage(state: BattleState, withExtraStatic = false): number {
  const base = state.intent.damage ?? 0
  if (base <= 0) return 0
  const raw = base + state.rival.power + state.rival.carriedBonus + state.band.attackBonus
  const hasStatic = state.rival.staticTurns > 0 || withExtraStatic
  return hasStatic ? Math.round(raw * 0.65) : raw
}

function isBreakable(kind: RivalIntent['kind']): boolean {
  return kind === 'wall' || kind === 'charge' || kind === 'hype'
}

export function previewMove(state: BattleState, move: MoveId): MovePreview {
  const spec = moveById[move]
  const affordable = canAffordMove(state, move)
  const cleanBonus = state.revealedHint ? 0 : 3
  const nextStreak = streakBonusFor(state.player.streak + 1)
  const incoming = incomingRivalDamage(state)
  const rivalName = rivalResident(state.rivalId).name

  if (!affordable) {
    return {
      move,
      affordable: false,
      tacticalMatch: 'standard',
      headline: `${spec.name} needs ${spec.cost} charge`,
      detail: `You have ${state.player.charge}/${state.player.maxCharge} charge. Use Broadcast or Filter to build charge.`,
    }
  }

  if (move === 'broadcast') {
    const dmg = 16 + nextStreak + cleanBonus + state.band.attackBonus
    const brace = state.intent.shield ?? 0
    return {
      move,
      affordable: true,
      tacticalMatch: 'standard',
      headline: `Deals ${dmg} signal · +1 charge`,
      detail: brace > 0
        ? `${rivalName} will raise ${brace} shield first (${Math.max(0, dmg - brace)} gets through).`
        : incoming > 0
          ? `Clean reply hits for ${dmg}; you take ${incoming} incoming pressure.`
          : `Clean reply hits ${rivalName} directly for ${dmg} signal.`,
    }
  }

  if (move === 'filter') {
    const shield = 22 + (state.revealedHint ? 0 : 4)
    const wall = state.intent.shield ?? 0
    const counter = 10 + nextStreak + cleanBonus
    const netCounter = Math.max(0, counter - wall)
    const blocked = Math.min(shield, incoming)
    const through = Math.max(0, incoming - blocked)
    const stopsDrain = state.intent.kind === 'hex' && (state.intent.drainCharge ?? 0) > 0
    const counterReady = incoming > 0
    return {
      move,
      affordable: true,
      tacticalMatch: (counterReady && wall === 0) || stopsDrain ? 'counter' : 'standard',
      headline: counterReady
        ? netCounter > 0
          ? `Blocks ${blocked}/${incoming} · Counters ${netCounter} · +1⚡`
          : `Blocks ${blocked}/${incoming} · Shielded rival · +1⚡`
        : `Raises ${shield} shield · +1 charge`,
      detail: stopsDrain
        ? `Blocks ${blocked} pressure, prevents charge drain, and counters for ${netCounter}.`
        : counterReady
          ? wall > 0
            ? `Blocks ${blocked} pressure, but ${rivalName}’s ${wall} shield absorbs the counter.`
            : through > 0
              ? `Reduces ${incoming} hit to ${through} and counters ${rivalName} for ${netCounter}.`
              : `Absorbs all ${incoming} pressure and counters ${rivalName} for ${netCounter}.`
          : `${rivalName} is not attacking this turn, so no counter will trigger.`,
    }
  }

  if (move === 'jam') {
    const baseDmg = 14 + nextStreak + cleanBonus + state.band.attackBonus
    if (isBreakable(state.intent.kind)) {
      const total = baseDmg + 12
      return {
        move,
        affordable: true,
        tacticalMatch: 'break',
        headline: `SIGNAL BREAK · ${total} dmg · Static`,
        detail: `Cancels ${state.intent.name} completely, deals ${total} damage, and cuts ${rivalName}’s next hit by 35%.`,
      }
    }
    const reduced = incomingRivalDamage(state, true)
    return {
      move,
      affordable: true,
      tacticalMatch: 'standard',
      headline: `Deals ${baseDmg} · Static cuts hit to ${reduced}`,
      detail: `Spends 1 charge to weaken ${state.intent.name} from ${incoming} to ${reduced}.`,
    }
  }

  const anthemDmg = 34 + nextStreak + cleanBonus + state.band.attackBonus
  const breaksCharge = state.intent.kind === 'charge'
  const piercesWall = state.intent.kind === 'wall'
  return {
    move,
    affordable: true,
    tacticalMatch: breaksCharge || piercesWall ? 'pierce' : 'standard',
    headline: `ANTHEM · ${anthemDmg} pierce · +12 signal`,
    detail: breaksCharge
      ? `Spends 3 charge to deal ${anthemDmg}, heal 12 signal, and disrupt ${state.intent.name}.`
      : piercesWall
        ? `Spends 3 charge to pierce ${rivalName}’s shield for ${anthemDmg} and heal 12 signal.`
        : `Spends 3 charge to deal ${anthemDmg} signal damage and recover 12 signal.`,
  }
}

export function submitAnswer(state: BattleState, optionId: number): BattleState {
  if (state.phase !== 'active' || !state.prompt.options.includes(optionId)) return state
  const move = canAffordMove(state, state.selectedMove) ? state.selectedMove : 'broadcast'
  const right = optionId === state.prompt.phraseId
  const cleanRead = right && !state.revealedHint
  const cleanBonus = cleanRead ? 3 : 0
  const nextStreak = right ? state.player.streak + 1 : 0
  const streakBonus = right ? streakBonusFor(nextStreak) : 0
  const band = state.band
  const intent = state.intent

  let playerSignal = state.player.signal
  let playerShield = 0
  let playerCharge = state.player.charge
  let rivalSignal = state.rival.signal
  let rivalShield = 0
  let rivalPower = state.rival.power
  let rivalStatic = state.rival.staticTurns
  let rivalCharged = intent.kind === 'unleash' ? 0 : state.rival.charged
  const rivalCarried = state.rival.carriedBonus
  let rivalPhase2 = state.rival.phase2
  let scriptIndex = state.rival.scriptIndex

  let playerDamageDealt = 0
  let playerBlocked = 0
  let playerDamageTaken = 0
  let playerHealed = 0
  let brokeIntent = false
  let countered = false
  let drainBlocked = false
  let chargeDrained = 0
  let rivalHealed = 0
  let triggeredPhase2 = false
  let jamStaticApplied = false

  const chargeStart = playerCharge

  const applyHitToRival = (amount: number, pierce = false) => {
    if (amount <= 0) return
    let remaining = amount
    if (!pierce && rivalShield > 0) {
      const absorbed = Math.min(rivalShield, remaining)
      rivalShield -= absorbed
      remaining -= absorbed
    }
    if (remaining > 0) {
      rivalSignal = Math.max(0, rivalSignal - remaining)
      playerDamageDealt += remaining
    }
  }

  const rivalRaisesShield = (intent.shield ?? 0) > 0 && !(move === 'jam' && right && isBreakable(intent.kind))
  if (rivalRaisesShield) rivalShield = intent.shield ?? 0

  if (move === 'broadcast') {
    if (right) {
      applyHitToRival(16 + streakBonus + cleanBonus + band.attackBonus)
      playerCharge = Math.min(PLAYER_MAX_CHARGE, playerCharge + 1 + band.extraCharge)
    } else {
      applyHitToRival(6)
    }
  } else if (move === 'filter') {
    if (right) {
      playerShield = 22 + (cleanRead ? 4 : 0)
      playerCharge = Math.min(PLAYER_MAX_CHARGE, playerCharge + 1 + band.extraCharge)
    } else {
      playerShield = 8
    }
  } else if (move === 'jam') {
    playerCharge = Math.max(0, playerCharge - 1)
    if (right) {
      const breakable = isBreakable(intent.kind)
      if (breakable) {
        brokeIntent = true
        rivalShield = 0
        rivalCharged = 0
        rivalStatic = 1
        applyHitToRival(26 + streakBonus + cleanBonus + band.attackBonus, true)
      } else {
        jamStaticApplied = true
        applyHitToRival(14 + streakBonus + cleanBonus + band.attackBonus)
      }
      if (band.extraCharge > 0) playerCharge = Math.min(PLAYER_MAX_CHARGE, playerCharge + band.extraCharge)
    } else {
      applyHitToRival(5)
    }
  } else {
    if (right) {
      playerCharge = Math.max(0, playerCharge - 3)
      if (intent.kind === 'charge') {
        brokeIntent = true
        rivalCharged = 0
      }
      applyHitToRival(34 + streakBonus + cleanBonus + band.attackBonus, true)
      const before = playerSignal
      playerSignal = Math.min(PLAYER_MAX_SIGNAL, playerSignal + 12)
      playerHealed += playerSignal - before
      if (band.extraCharge > 0) playerCharge = Math.min(PLAYER_MAX_CHARGE, playerCharge + band.extraCharge)
    } else {
      playerCharge = Math.max(0, playerCharge - 1)
      applyHitToRival(10)
    }
  }

  if (right && band.callInHeal > 0) {
    const before = playerSignal
    playerSignal = Math.min(PLAYER_MAX_SIGNAL, playerSignal + band.callInHeal)
    playerHealed += playerSignal - before
  }

  let nextCarriedBonus = (intent.damage ?? 0) > 0 ? 0 : rivalCarried

  if (rivalSignal > 0 && !brokeIntent) {
    const baseAttack = intent.damage ?? 0
    if (baseAttack > 0) {
      const raw = baseAttack + rivalPower + rivalCarried + band.attackBonus
      const weakened = rivalStatic > 0 || jamStaticApplied
      const incoming = weakened ? Math.round(raw * 0.65) : raw
      if (rivalStatic > 0) rivalStatic = Math.max(0, rivalStatic - 1)

      playerBlocked = Math.min(playerShield, incoming)
      playerDamageTaken = incoming - playerBlocked
      playerSignal = Math.max(0, playerSignal - playerDamageTaken)

      if (intent.kind === 'hex' && (intent.drainCharge ?? 0) > 0) {
        if (move === 'filter' && right) {
          drainBlocked = true
        } else {
          const drained = Math.min(playerCharge, intent.drainCharge ?? 0)
          playerCharge -= drained
          chargeDrained = drained
        }
      }

      if (playerSignal > 0 && move === 'filter' && right) {
        countered = true
        applyHitToRival(10 + streakBonus + cleanBonus)
      }
    }

    if (rivalSignal > 0) {
      if (intent.kind === 'charge') {
        rivalCharged = intent.chargeDamage ?? 36
      } else if (intent.kind === 'hype') {
        if (intent.heal) {
          const before = rivalSignal
          rivalSignal = Math.min(state.rival.maxSignal, rivalSignal + intent.heal)
          rivalHealed = rivalSignal - before
        }
        if (intent.powerGain) rivalPower += intent.powerGain
      }
    }

    if (state.rivalId === 'almaz' && rivalSignal > 0 && rivalShield > 0) {
      nextCarriedBonus = 4
    }
  } else if (rivalSignal > 0 && brokeIntent) {
    nextCarriedBonus = 0
  }

  if (state.rivalId === 'hana' && !rivalPhase2 && rivalSignal > 0 && rivalSignal <= Math.floor(state.rival.maxSignal / 2)) {
    rivalPhase2 = true
    rivalPower += 3
    scriptIndex = 0
    triggeredPhase2 = true
  }

  const phase: BattlePhase = rivalSignal <= 0 ? 'won' : playerSignal <= 0 ? 'lost' : 'active'

  const headline = !right
    ? 'Signal static'
    : brokeIntent
      ? 'Signal break!'
      : countered
        ? 'Clean counter!'
        : move === 'anthem'
          ? 'Anthem drop!'
          : 'Clean broadcast!'

  const parts: string[] = []
  if (playerDamageDealt > 0) parts.push(`Dealt ${playerDamageDealt}`)
  if (brokeIntent) parts.push(`cancelled ${intent.name}`)
  if (playerBlocked > 0) parts.push(`blocked ${playerBlocked}`)
  if (drainBlocked) parts.push('stopped charge drain')
  if (playerHealed > 0) parts.push(`+${playerHealed} signal`)
  if (playerDamageTaken > 0) parts.push(`took ${playerDamageTaken}`)
  if (chargeDrained > 0) parts.push(`lost ${chargeDrained} charge`)
  if (rivalHealed > 0) parts.push(`${rivalResident(state.rivalId).name} healed ${rivalHealed}`)
  if (triggeredPhase2) parts.push('Hana entered On Air Live (+3 power)!')
  if (!parts.length) parts.push(right ? 'Held the frequency' : 'Weak transmission')

  const outcome: TurnOutcome = {
    round: state.round,
    move,
    right,
    cleanRead,
    chosenId: optionId,
    answerId: state.prompt.phraseId,
    promptKind: state.prompt.kind,
    intentKind: intent.kind,
    intentName: intent.name,
    headline,
    detail: parts.join(' · '),
    playerDamageDealt,
    playerBlocked,
    playerDamageTaken,
    playerHealed,
    chargeDelta: playerCharge - chargeStart,
    brokeIntent,
    countered,
    drainBlocked,
    chargeDrained,
    rivalHealed,
    triggeredPhase2,
  }

  const stats: TurnStats = {
    turns: state.stats.turns + 1,
    correct: state.stats.correct + (right ? 1 : 0),
    slips: state.stats.slips + (right ? 0 : 1),
    cleanReads: state.stats.cleanReads + (cleanRead ? 1 : 0),
    counters: state.stats.counters + (countered ? 1 : 0),
    breaks: state.stats.breaks + (brokeIntent ? 1 : 0),
  }

  const nextRivalBase: RivalStatus = {
    signal: rivalSignal,
    maxSignal: state.rival.maxSignal,
    power: rivalPower,
    carriedBonus: nextCarriedBonus,
    staticTurns: rivalStatic,
    charged: rivalCharged,
    phase2: rivalPhase2,
    scriptIndex,
  }

  const nextRound = phase === 'active' ? state.round + 1 : state.round
  const nextPromptIndex = phase === 'active' ? state.promptIndex + 1 : state.promptIndex
  const upcoming = phase === 'active'
    ? nextIntent(state.rivalId, nextRivalBase)
    : { intent, scriptIndex }
  const nextSelected: MoveId = playerCharge >= moveById[move].cost ? move : 'broadcast'

  return {
    ...state,
    round: nextRound,
    phase,
    band: bandForRound(nextRound),
    player: {
      signal: playerSignal,
      maxSignal: PLAYER_MAX_SIGNAL,
      charge: playerCharge,
      maxCharge: PLAYER_MAX_CHARGE,
      streak: nextStreak,
      bestStreak: Math.max(state.player.bestStreak, nextStreak),
    },
    rival: { ...nextRivalBase, scriptIndex: upcoming.scriptIndex },
    intent: upcoming.intent,
    prompt: phase === 'active' ? promptAt(state.rivalId, nextPromptIndex, state.seed) : state.prompt,
    promptIndex: nextPromptIndex,
    revealedHint: false,
    selectedMove: nextSelected,
    stats,
    lastTurn: outcome,
  }
}

export function computeGrade(state: BattleState): BattleGrade {
  const accuracy = state.stats.turns ? state.stats.correct / state.stats.turns : 0
  const hpRatio = state.player.signal / state.player.maxSignal
  const cleanRatio = state.stats.turns ? state.stats.cleanReads / state.stats.turns : 0
  const score = accuracy * 50 + hpRatio * 30 + cleanRatio * 15 + Math.min(5, state.stats.breaks + state.stats.counters)
  if (score >= 82 && state.stats.slips === 0) return 'S'
  if (score >= 68) return 'A'
  if (score >= 50) return 'B'
  return 'C'
}

export function claimBattleReward(s: Journey, state: BattleState): RewardResult {
  const profile = rivalProfile(state.rivalId)
  if (state.phase !== 'won' || s.done.includes(profile.doneId)) {
    return { state: s, xp: 0, firstWin: false, doneId: profile.doneId }
  }
  const xp = profile.reward
  const next: Journey = {
    ...s,
    xp: s.xp + xp,
    earned: s.earned + xp,
    done: [...s.done, profile.doneId],
  }
  return { state: next, xp, firstWin: true, doneId: profile.doneId }
}
