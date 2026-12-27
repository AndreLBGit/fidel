import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { playContent, playing, stop } from '../audio'
import { requireContent } from '../store'
import type { Phrase } from '../../content/types'
import { portrait } from './art'
import type { Journey } from './journey'
import { Panel, Symbol } from './ui'
import {
  claimBattleReward,
  computeGrade,
  defeatedRivals,
  incomingRivalDamage,
  moves,
  previewMove,
  revealHint,
  rivalProfile,
  rivalResident,
  rivals,
  selectMove,
  startBattle,
  submitAnswer,
  type BattleState,
  type IntentKind,
  type MoveId,
  type RewardResult,
  type RivalId,
} from './battle-engine'
import './battle.css'

export { battleDoneId, defeatedRivals, rivals } from './battle-engine'

const battleGlyphs: Record<string, string> = {
  broadcast: 'M5 18a9 9 0 0 1 0-12m3.5 9.5a4.5 4.5 0 0 1 0-7m10.5 9.5a9 9 0 0 0 0-12M15.5 15.5a4.5 4.5 0 0 0 0-7M12 12h.01',
  filter: 'M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z',
  jam: 'M13 2 5 13h6l-1 9 9-12h-6l0-8Z',
  anthem: 'm12 2 2.6 6.2L21 9l-4.8 4.2L17.6 20 12 16.5 6.4 20l1.4-6.8L3 9l6.4-.8L12 2Z',
  pulse: 'M3 12h4l2.5-6 4 12 2.5-6H21',
  surge: 'M13 2 4 14h7l-1 8 10-12h-7l0-8Z',
  wall: 'M4 5h16v14H4zM4 12h16M12 5v7M8 12v7M16 12v7',
  charge: 'M12 2v4m0 12v4M4.9 4.9l2.8 2.8m8.6 8.6 2.8 2.8M2 12h4m12 0h4M4.9 19.1l2.8-2.8m8.6-8.6 2.8-2.8M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  hype: 'M4 17 10 11l4 4 6-7m-5 0h5v5',
  hex: 'M12 3a9 9 0 1 0 9 9m-9-5a5 5 0 1 0 5 5m-5-1a1 1 0 1 0 1 1',
  unleash: 'M12 2 9.5 8.5 3 9l5 4.5L6.5 21 12 17l5.5 4L16 13.5 21 9l-6.5-.5L12 2Z',
  star: 'm12 3 2.8 5.6 6.2.9-4.5 4.4 1.1 6.1L12 17l-5.6 3 1.1-6.1L3 9.5l6.2-.9L12 3Z',
  mute: 'M11 5 6 9H3v6h3l5 4V5Zm6 4 4 6m0-6-4 6',
}

function BattleIcon({ name }: { name: string }) {
  const path = battleGlyphs[name]
  if (!path) return <Symbol name={name} />
  return <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={path} /></svg>
}

function phraseLabel(id: number, options: readonly number[], byId: Map<number, Phrase>) {
  const item = byId.get(id)!
  const sameEnglish = options.some(other => other !== id && byId.get(other)?.english === item.english)
  return item.english + (sameEnglish && item.notes ? ' · ' + item.notes : '')
}

function intentReadout(state: BattleState): { tag: string; detail: string } {
  const { intent } = state
  const incoming = incomingRivalDamage(state)
  switch (intent.kind) {
    case 'pulse':
      return { tag: 'Attack', detail: `${incoming} signal dmg` }
    case 'surge':
      return { tag: 'Heavy Surge', detail: `${incoming} signal dmg` }
    case 'unleash':
      return { tag: 'Finale Drop', detail: `${incoming} signal dmg` }
    case 'wall':
      return { tag: 'Shield Wall', detail: `+${intent.shield ?? 0} shield · ${incoming} dmg` }
    case 'charge':
      return { tag: 'Charging', detail: `${intent.chargeDamage ?? 36} dmg next turn · interrupt with Jam` }
    case 'hype': {
      const bits: string[] = []
      if (intent.heal) bits.push(`+${intent.heal} signal`)
      if (intent.powerGain) bits.push(`+${intent.powerGain} power`)
      if (intent.shield) bits.push(`+${intent.shield} shield`)
      return { tag: 'Buff', detail: bits.join(' · ') }
    }
    case 'hex':
      return { tag: 'Charge Drain', detail: `${incoming} dmg · drains ${intent.drainCharge ?? 1} charge` }
  }
}

function intentVerb(kind: IntentKind): string {
  switch (kind) {
    case 'pulse': return 'Probing'
    case 'surge': return 'Surging'
    case 'unleash': return 'Dropping'
    case 'wall': return 'Fortifying'
    case 'charge': return 'Charging'
    case 'hype': return 'Building hype'
    case 'hex': return 'Jamming'
  }
}

function ListenChip({ id, label = 'Generated pronunciation', compact = false, shortcut }: {
  id: number; label?: string; compact?: boolean; shortcut?: string
}) {
  const [failed, setFailed] = useState(false)
  const active = playing.value === 'phrase:' + id
  useEffect(() => { setFailed(false) }, [id])
  return <button
    type="button"
    class={'battle-listen' + (compact ? ' compact' : '')}
    aria-label={active ? 'Stop audio' : label}
    aria-pressed={active}
    onClick={async e => {
      e.stopPropagation()
      if (active) { stop(); return }
      setFailed(false)
      const played = await playContent('phrase', String(id))
      if (played === 'failed') setFailed(true)
    }}
  >
    <Symbol name={active ? 'stop' : 'speaker'} />
    {!compact && <span>{active ? 'Stop' : 'Play clip'}</span>}
    {!compact && shortcut && <kbd aria-hidden="true">{shortcut}</kbd>}
    {failed && <small role="status">Unavailable</small>}
  </button>
}

export function Battle({ s, save, close }: {
  s: Journey
  save: (next: Journey) => void
  close: () => void
}) {
  const [match, setMatch] = useState<BattleState | null>(null)
  const [reward, setReward] = useState<RewardResult | null>(null)
  const [proMode, setProMode] = useState(false)
  const [silent, setSilent] = useState(s.readAloud === false)
  const [showRules, setShowRules] = useState(false)
  const [audioFailed, setAudioFailed] = useState(false)
  const runSeed = useRef(0)
  const [systemReduced] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )
  const reduced = s.reducedMotion ?? systemReduced
  const finaleRef = useRef<HTMLHeadingElement>(null)
  const matchRef = useRef(match)
  matchRef.current = match
  const silentRef = useRef(silent)
  silentRef.current = silent
  const sRef = useRef(s)
  sRef.current = s

  const content = requireContent()
  const phraseById = useMemo(
    () => new Map<number, Phrase>(content.phrases.map(p => [p.id, p])),
    [content.phrases],
  )
  const beaten = useMemo(() => defeatedRivals(s), [s])
  const nextRecommended = useMemo(
    () => rivals.find(r => !beaten.includes(r.id))?.id ?? 'hana',
    [beaten],
  )

  useEffect(() => () => stop(), [])

  useLayoutEffect(() => {
    if (match && match.phase !== 'active') {
      finaleRef.current?.focus({ preventScroll: true })
    }
  }, [match?.phase])

  function handleClose() {
    stop()
    close()
  }

  function beginMatch(rivalId: RivalId, pro = proMode) {
    stop()
    setAudioFailed(false)
    setReward(null)
    setShowRules(false)
    const nextSeed = runSeed.current++
    setMatch(startBattle(rivalId, { seed: nextSeed, proMode: pro }))
  }

  function backToPicker() {
    stop()
    setAudioFailed(false)
    setReward(null)
    setMatch(null)
  }

  function chooseAnswer(optionId: number) {
    const current = matchRef.current
    if (!current || current.phase !== 'active') return
    stop()
    setAudioFailed(false)
    if (!silentRef.current && current.prompt.kind === 'cue') {
      void playContent('phrase', String(optionId)).then(result => {
        if (result === 'failed') setAudioFailed(true)
      })
    }
    const next = submitAnswer(current, optionId)
    setMatch(next)
    if (next.phase === 'won') {
      const claimed = claimBattleReward(sRef.current, next)
      setReward(claimed)
      if (claimed.firstWin) save(claimed.state)
    }
  }

  async function playCurrentCaller() {
    const current = matchRef.current
    if (!current || current.phase !== 'active') return
    const targetId = current.prompt.kind === 'decode'
      ? current.prompt.phraseId
      : current.prompt.options[0]!
    const key = 'phrase:' + targetId
    if (playing.value === key) { stop(); return }
    setAudioFailed(false)
    const result = await playContent('phrase', String(targetId))
    if (result === 'failed') setAudioFailed(true)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const current = matchRef.current
      const k = e.key.toLowerCase()
      if (k === '?') {
        e.preventDefault()
        setShowRules(v => !v)
        return
      }
      if (!current) return
      if (current.phase !== 'active') {
        if (k === 'r') {
          e.preventDefault()
          beginMatch(current.rivalId, current.proMode)
        }
        return
      }
      const moveKeys: Record<string, MoveId> = { q: 'broadcast', w: 'filter', e: 'jam', r: 'anthem' }
      const chosenMove = moveKeys[k]
      if (chosenMove) {
        e.preventDefault()
        setMatch(prev => (prev ? selectMove(prev, chosenMove) : prev))
        return
      }
      if (k === '1' || k === '2' || k === '3') {
        e.preventDefault()
        const id = current.prompt.options[Number(k) - 1]
        if (id !== undefined) chooseAnswer(id)
        return
      }
      if (k === 'h') {
        e.preventDefault()
        setMatch(prev => (prev ? revealHint(prev) : prev))
        return
      }
      if (k === 'l') {
        e.preventDefault()
        void playCurrentCaller()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const rulesDrawer = showRules && <section class="battle-rules" aria-label="Radio battle guide">
    <div class="battle-rules-grid">
      <div><strong>Broadcast (Q)</strong><span>16 dmg, +1 charge. Best against light pulses or open windows.</span></div>
      <div><strong>Filter (W)</strong><span>22 shield (+4 clean), blocks Hex drain, counters attacks for 10, +1 charge.</span></div>
      <div><strong>Jam (E · 1⚡)</strong><span>Cancels Wall, Charge, or Hype for +12 break dmg and Static (-35% next hit).</span></div>
      <div><strong>Anthem (R · 3⚡)</strong><span>34 shield-piercing dmg, +12 signal recovery, disrupts Charge.</span></div>
    </div>
    <p class="ride-note">Answer without revealing hints for a Clean Read bonus (+3 dmg or +4 shield). A wrong Amharic phrase causes static and weakens your move.</p>
  </section>

  if (!match) {
    return <Panel label="On-Air Radio Battle" close={handleClose} wide>
      <div class="battle" data-reduced={reduced || undefined}>
        <div class="ride-eyebrow"><Symbol name="radio" /> On-air radio battle · {beaten.length} / {rivals.length} defeated</div>
        <h2>Addis Airwave Clash</h2>
        <p class="battle-lead">Your rival shows their next move. Pick a counter and answer in Amharic to keep your station on the air.</p>
        <div class="battle-lobby-bar">
          <div class="battle-mode-switch" role="group" aria-label="Broadcast difficulty">
            <button type="button" aria-pressed={!proMode} onClick={() => setProMode(false)}>Standard</button>
            <button type="button" aria-pressed={proMode} onClick={() => setProMode(true)}>Pro Band</button>
          </div>
          <button type="button" class="ride-secondary battle-small-btn" aria-expanded={showRules} onClick={() => setShowRules(v => !v)}>
            {showRules ? 'Hide guide' : 'How duels work'}
          </button>
          <button type="button" class="ride-secondary battle-small-btn" aria-label="Read aloud" aria-pressed={!silent} onClick={() => setSilent(v => !v)}>
            <BattleIcon name={silent ? 'mute' : 'speaker'} /> {silent ? 'Silent play' : 'Read aloud'}
          </button>
        </div>
        {proMode && <p class="ride-note battle-pro-note">Pro Band adds +15% rival signal and +2 starting power for extra challenge.</p>}
        {rulesDrawer}
        <div class="battle-roster" role="group" aria-label="Radio rivals">
          {rivals.map(profile => {
            const person = rivalResident(profile.id)
            const won = beaten.includes(profile.id)
            const recommended = !won && profile.id === nextRecommended
            return <button
              key={profile.id}
              type="button"
              class={'battle-rival-card' + (won ? ' defeated' : '') + (recommended ? ' recommended' : '')}
              onClick={() => beginMatch(profile.id)}
            >
              <div class="battle-rival-head">
                <span class="battle-avatar-wrap">
                  <img width="58" height="58" src={portrait(profile.id)} alt="" />
                  {won && <span class="battle-won-mark" role="img" aria-label="Defeated"><Symbol name="check" /></span>}
                </span>
                <div class="battle-rival-meta">
                  <div class="battle-rival-title">
                    <strong>{person.name}</strong>
                    <span class="battle-tier">{profile.tierLabel}</span>
                    {recommended && <span class="battle-next-pill">Next</span>}
                  </div>
                  <small>{person.role} · {person.place} · <span lang="am">{person.am}</span></small>
                  <div class="battle-stars" role="img" aria-label={`Difficulty ${profile.difficulty} of 4`}>
                    {Array.from({ length: 4 }, (_, i) => (
                      <span key={i} class={i < profile.difficulty ? 'lit' : ''}><BattleIcon name="star" /></span>
                    ))}
                  </div>
                </div>
              </div>
              <p class="battle-rival-tag">{profile.tagline}</p>
              <div class="battle-rival-foot">
                <span class="battle-trait-chip">{profile.traitName}</span>
                <span class={'battle-bounty' + (won ? ' claimed' : '')}>
                  {won ? 'Cleared · Rematch' : `+${profile.reward} game XP`}
                </span>
              </div>
            </button>
          })}
        </div>
        <p class="ride-note battle-footer-note">First win against each rival awards game XP and records your victory locally. Rematches let you chase an S-rank or Pro Band win without duplicating rewards.</p>
      </div>
    </Panel>
  }

  const profile = rivalProfile(match.rivalId)
  const person = rivalResident(match.rivalId)
  const preview = previewMove(match, match.selectedMove)
  const readout = intentReadout(match)
  const playerPct = Math.round((match.player.signal / match.player.maxSignal) * 100)
  const rivalPct = Math.round((match.rival.signal / match.rival.maxSignal) * 100)
  const last = match.lastTurn
  const animClass = !last ? ''
    : last.brokeIntent ? ' fx-break'
    : last.countered ? ' fx-counter'
    : !last.right ? ' fx-slip'
    : last.playerDamageDealt > 0 ? ' fx-hit'
    : ''
  const nextUnbeaten = rivals.find(r => r.id !== match.rivalId && !beaten.includes(r.id))
  const accuracy = match.stats.turns ? Math.round((match.stats.correct / match.stats.turns) * 100) : 100
  const grade = match.phase === 'won' ? computeGrade(match) : null
  const callerPhrase = match.prompt.kind === 'decode' ? phraseById.get(match.prompt.phraseId) : undefined
  const missedPhrase = last && !last.right ? phraseById.get(last.answerId) : undefined

  return <Panel label={`Radio battle with ${person.name}`} close={handleClose} wide>
    <div class="battle" data-reduced={reduced || undefined}>
      <div class="battle-topbar">
        <button type="button" class="ride-link battle-back" onClick={backToPicker}>
          <Symbol name="back" /> Rivals
        </button>
        <div class="battle-top-tools">
          {match.proMode && <span class="battle-pro-badge">Pro Band</span>}
          <button type="button" class="ride-secondary battle-tool-btn" aria-label="Read aloud" aria-pressed={!silent} onClick={() => { stop(); setSilent(v => !v) }}>
            <BattleIcon name={silent ? 'mute' : 'speaker'} /> <span>Read aloud</span>
          </button>
          <button type="button" class="ride-secondary battle-tool-btn" aria-label="Guide" aria-expanded={showRules} onClick={() => setShowRules(v => !v)}>
            <Symbol name="hint" /> <span>Guide</span>
          </button>
        </div>
      </div>

      {rulesDrawer}

      <section key={match.stats.turns} class={'battle-stage' + animClass} aria-label="Broadcast arena">
        <div class="battle-studio-row">
          <div class="battle-round-group">
            <span class="battle-round-pill">Round {match.round}</span>
            <span class={'battle-band ' + match.band.id}>{match.band.name}<span> · {match.band.detail}</span></span>
          </div>
          <span class="battle-onair" title={profile.traitDetail}>
            <i aria-hidden="true" /> {profile.traitName}
          </span>
        </div>

        <div class="battle-versus">
          <div class={'battle-fighter player' + (last && last.playerDamageTaken > 0 ? ' shook' : '')}>
            <div class="battle-fighter-head">
              <div>
                <div class="battle-name-line">
                  <strong>You</strong>
                  {match.player.streak >= 2 && <span class="battle-streak">{match.player.streak}× streak</span>}
                </div>
                <small>Addis rider</small>
              </div>
              <div class="battle-deltas" aria-hidden="true">
                {last && last.playerBlocked > 0 && <span class="delta block">Blocked {last.playerBlocked}</span>}
                {last && last.playerHealed > 0 && <span class="delta heal">+{last.playerHealed}</span>}
                {last && last.playerDamageTaken > 0 && <span class="delta hurt">-{last.playerDamageTaken}</span>}
              </div>
            </div>
            <div class="battle-meter" role="progressbar" aria-label="Your broadcast signal"
              aria-valuemin={0} aria-valuemax={match.player.maxSignal} aria-valuenow={match.player.signal}>
              <span class={'battle-fill player' + (playerPct <= 30 ? ' low' : '')} style={{ width: playerPct + '%' }} />
              <b>{match.player.signal} / {match.player.maxSignal}</b>
            </div>
            <div class="battle-charge-row">
              <span class="battle-charge-label"><BattleIcon name="jam" /> Charge</span>
              <span class="battle-cells" role="img" aria-label={`Charge ${match.player.charge} of ${match.player.maxCharge}`}>
                {Array.from({ length: match.player.maxCharge }, (_, i) => (
                  <i key={i} class={i < match.player.charge ? (match.player.charge >= 3 ? 'lit ready' : 'lit') : ''} />
                ))}
              </span>
              <small>{match.player.charge}/{match.player.maxCharge}</small>
            </div>
          </div>

          <div class={'battle-fighter rival' + (last && last.playerDamageDealt > 0 ? ' shook' : '')}>
            <div class="battle-fighter-head">
              <span class={'battle-stage-avatar' + (match.rival.charged > 0 ? ' charging' : '') + (match.rival.phase2 ? ' live' : '')}>
                <img width="52" height="52" src={portrait(match.rivalId)} alt="" />
              </span>
              <div class="battle-rival-id">
                <div class="battle-name-line">
                  <strong>{person.name}</strong>
                  {match.rival.phase2 && <span class="battle-phase2-chip">On Air Live</span>}
                </div>
                <small>{person.place} · <span lang="am">{person.am}</span></small>
              </div>
              <div class="battle-deltas" aria-hidden="true">
                {last && last.playerDamageDealt > 0 && <span class="delta hit">-{last.playerDamageDealt}</span>}
                {last && last.rivalHealed > 0 && <span class="delta heal">+{last.rivalHealed}</span>}
              </div>
            </div>
            <div class="battle-meter" role="progressbar" aria-label={`${person.name} broadcast signal`}
              aria-valuemin={0} aria-valuemax={match.rival.maxSignal} aria-valuenow={match.rival.signal}>
              <span class={'battle-fill rival' + (rivalPct <= 30 ? ' low' : '')} style={{ width: rivalPct + '%' }} />
              <b>{match.rival.signal} / {match.rival.maxSignal}</b>
            </div>
            <div class="battle-statuses">
              {match.rival.power > 0 && <span class="battle-status power">Power +{match.rival.power}</span>}
              {match.rival.carriedBonus > 0 && <span class="battle-status bargain">Bargain +{match.rival.carriedBonus}</span>}
              {match.rival.staticTurns > 0 && <span class="battle-status static">Static -35%</span>}
              {match.rival.charged > 0 && <span class="battle-status charged">Charged {match.rival.charged}</span>}
              {match.rival.power === 0 && match.rival.carriedBonus === 0 && match.rival.staticTurns === 0 && match.rival.charged === 0 &&
                <span class="battle-status neutral">{person.role}</span>}
            </div>
          </div>
        </div>

        {match.phase === 'active' && (
          <div class={'battle-intent ' + match.intent.kind} aria-live="polite">
            <span class="battle-intent-icon"><BattleIcon name={match.intent.kind} /></span>
            <div class="battle-intent-copy">
              <small><span>{person.name} is {intentVerb(match.intent.kind).toLowerCase()} · </span>{readout.tag}</small>
              <strong>{match.intent.name}</strong>
            </div>
            <span class="battle-intent-val">{readout.detail}</span>
          </div>
        )}
      </section>

      {last && (
        <div class={'battle-feedback ' + (!last.right ? 'slip' : last.brokeIntent ? 'break' : last.countered ? 'counter' : 'clean')} role="status" aria-live="polite">
          <div class="battle-feedback-top">
            <strong>{last.headline}</strong>
            <span>{last.detail}</span>
          </div>
          {missedPhrase && (
            <div class="battle-correction">
              <span>
                <small>Right line</small>
                <strong lang="am">{missedPhrase.amharic}</strong>
                <small>{missedPhrase.transliteration} · {missedPhrase.english}</small>
              </span>
              <ListenChip id={missedPhrase.id} compact label="Hear right phrase" />
            </div>
          )}
        </div>
      )}

      {match.phase === 'active' ? (
        <>
          <div class="battle-moves" role="group" aria-label="Choose tactical radio move">
            {moves.map(spec => {
              const selected = match.selectedMove === spec.id
              const affordable = match.player.charge >= spec.cost
              return <button
                key={spec.id}
                type="button"
                class={'battle-move ' + spec.id + (selected ? ' active' : '')}
                aria-pressed={selected}
                disabled={!affordable}
                onClick={() => setMatch(prev => (prev ? selectMove(prev, spec.id) : prev))}
              >
                <div class="battle-move-head">
                  <BattleIcon name={spec.id} />
                  <strong>{spec.name}</strong>
                  <kbd aria-hidden="true">{spec.key}</kbd>
                </div>
                <div class="battle-move-sub">
                  <span>{spec.shortStat}</span>
                  <small class={spec.cost > 0 ? 'cost' : 'gain'}>{spec.cost > 0 ? `${spec.cost}⚡` : '+1⚡'}</small>
                </div>
              </button>
            })}
          </div>

          <div class={'battle-preview ' + preview.tacticalMatch}>
            <strong>{preview.headline}</strong>
            <span>{preview.detail}</span>
          </div>

          <section class="battle-prompt" aria-label="Amharic broadcast turn">
            <div class="battle-prompt-head">
              <span class="battle-prompt-kind">
                {match.prompt.kind === 'cue' ? 'Speak on air' : 'Decode caller'}
              </span>
              <span class={'battle-clean-badge' + (match.revealedHint ? ' used' : '')}>
                {match.revealedHint ? 'Hint shown' : 'Clean read +3'}
              </span>
            </div>

            {!last && match.round === 1 && (
              <p class="battle-intro-quote">“{profile.introQuote}”</p>
            )}

            <h3 class="battle-prompt-title">{match.prompt.prompt}</h3>

            {match.prompt.kind === 'cue' ? (
              <>
                <p class="battle-cue">Cue: {match.prompt.cue}</p>
                <div class="battle-choices">
                  {match.prompt.options.map((phraseId, idx) => {
                    const phrase = phraseById.get(phraseId)
                    if (!phrase) return null
                    return <div class="battle-choice-row" key={phraseId}>
                      <button type="button" class="battle-choice-btn" onClick={() => chooseAnswer(phraseId)}>
                        <kbd aria-hidden="true">{idx + 1}</kbd>
                        <span>
                          <strong lang="am">{phrase.amharic}</strong>
                          <small>{phrase.transliteration}</small>
                          {match.revealedHint && (
                            <span class="battle-english">{phraseLabel(phraseId, match.prompt.options, phraseById)}</span>
                          )}
                        </span>
                      </button>
                      <ListenChip id={phraseId} compact label={`Generated pronunciation for ${phrase.transliteration}`} />
                    </div>
                  })}
                </div>
              </>
            ) : (
              <>
                {callerPhrase && (
                  <div class="battle-caller-box">
                    <div>
                      <strong lang="am">{callerPhrase.amharic}</strong>
                      <small>{callerPhrase.transliteration}</small>
                    </div>
                    <ListenChip id={callerPhrase.id} label="Generated pronunciation for caller" shortcut="L" />
                  </div>
                )}
                {match.revealedHint && <p class="battle-cue">Cue: {match.prompt.cue}</p>}
                <div class="battle-choices decode">
                  {match.prompt.options.map((phraseId, idx) => (
                    <button key={phraseId} type="button" class="battle-decode-btn" onClick={() => chooseAnswer(phraseId)}>
                      <kbd aria-hidden="true">{idx + 1}</kbd>
                      <span>{phraseLabel(phraseId, match.prompt.options, phraseById)}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <div class="ride-subrow battle-prompt-foot">
              <button
                type="button"
                class="ride-link"
                aria-pressed={match.revealedHint}
                disabled={match.revealedHint}
                onClick={() => setMatch(prev => (prev ? revealHint(prev) : prev))}
              >
                {match.prompt.kind === 'cue'
                  ? (match.revealedHint ? 'English shown' : 'Show English (H)')
                  : (match.revealedHint ? 'Cue shown' : 'Show cue (H)')}
              </button>
              <small role={audioFailed ? 'status' : undefined}>
                {audioFailed ? 'Audio unavailable. Continue silently.' : 'Generated pronunciation · Silent play ready'}
              </small>
            </div>
          </section>
        </>
      ) : (
        <section class={'battle-finale ' + match.phase} aria-label="Battle result">
          <div class="battle-finale-head">
            <img width="68" height="68" src={portrait(match.rivalId)} alt="" />
            <div>
              <div class="ride-eyebrow">
                {match.phase === 'won' ? 'Broadcast won' : 'Signal lost'} · {person.name}
              </div>
              <h3 ref={finaleRef} tabIndex={-1}>
                {match.phase === 'won' ? `You held the frequency!` : `${person.name} took the airwaves`}
              </h3>
            </div>
            {grade && <span class={'battle-grade grade-' + grade.toLowerCase()} aria-label={`Rank ${grade}`}>{grade}</span>}
          </div>

          <p class="battle-finale-quote">“{match.phase === 'won' ? profile.winQuote : profile.loseQuote}”</p>

          {match.phase === 'won' ? (
            <div class={'ride-changes ' + (reward?.firstWin ? 'success' : 'battle-repeat-pill')}>
              {reward?.firstWin
                ? <span>+{reward.xp} game XP · First victory saved</span>
                : <span>Rematch cleared · First-win XP already claimed</span>}
              {match.proMode && <span>Pro Band cleared</span>}
            </div>
          ) : (
            <p class="battle-tip-box"><strong>Studio tip:</strong> {profile.defeatTip}</p>
          )}

          <dl class="battle-stats">
            <div><dt>Turns</dt><dd>{match.stats.turns}</dd></div>
            <div><dt>Amharic</dt><dd>{accuracy}%</dd></div>
            <div><dt>Clean reads</dt><dd>{match.stats.cleanReads}</dd></div>
            <div><dt>{match.phase === 'won' ? 'Counters & breaks' : 'Rival signal left'}</dt>
              <dd>{match.phase === 'won' ? match.stats.counters + match.stats.breaks : match.rival.signal}</dd>
            </div>
          </dl>

          <div class="ride-actions battle-finale-actions">
            {match.phase === 'won' && nextUnbeaten ? (
              <>
                <button type="button" class="ride-primary" onClick={() => beginMatch(nextUnbeaten.id, match.proMode)}>
                  Next rival · {rivalResident(nextUnbeaten.id).name} <Symbol name="arrow" />
                </button>
                <button type="button" class="ride-secondary" onClick={() => beginMatch(match.rivalId, match.proMode)}>
                  Rematch <kbd aria-hidden="true">R</kbd>
                </button>
              </>
            ) : (
              <button type="button" class="ride-primary" onClick={() => beginMatch(match.rivalId, match.proMode)}>
                <Symbol name="refresh" /> Rematch {person.name} <kbd aria-hidden="true">R</kbd>
              </button>
            )}
            <button type="button" class="ride-secondary" onClick={backToPicker}>All rivals</button>
            <button type="button" class="ride-link" onClick={handleClose}>Back to Addis</button>
          </div>
        </section>
      )}
    </div>
  </Panel>
}
