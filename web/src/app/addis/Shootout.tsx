import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { clubs, corners, cupPrize, fixture, kickoff, playKick, scout, styles, sunday, targets,
  type Club, type Corner, type Sheet, type Shot, type Style } from './cup-engine'
import { call, coda, hiwot, teams } from './cup-story'
import { groundView } from './cup-paint'
import { Panel, Symbol } from './ui'
import type { Journey } from './journey'
import './shootout.css'

type Save = (next: Journey) => void
type Screen = { kind: 'league' | 'ending' } | { kind: 'play' | 'intro'; id: Club }
interface MatchProps {
  s: Journey
  id: Club
  sheet: Sheet
  reduced: boolean
  save: Save
  show: (screen: Screen) => void
  rematch: () => void
}

const outcome = { win: 'Last Stop win', lose: 'Full time', draw: 'Honours even' }
const tips: Record<Style, string> = {
  Place: 'Accurate, but a patient keeper can read it.',
  Drive: 'Fast enough to beat a late dive. You can miss.',
  Chip: 'Lift a high ball over a keeper coming forward.',
}

function Strip({ id }: { id?: Club }) {
  const team = id && teams[id]
  return <span aria-hidden="true" class="cup-kit" style={{ backgroundColor: team?.color ?? '#0b6356', color: team?.trim ?? '#ffe299' }}>
    {id ? '1' : '9'}
  </span>
}

function Score({ id, goals, shots, count }: { id?: Club; goals: number; shots: Shot[]; count: number }) {
  return <div class="cup-score">
    <Strip id={id} />
    <span><b>{id ? teams[id].name : 'Last Stop'}</b>
      <span class="cup-attempts">{Array.from({ length: count }, (_, i) => {
        const result = shots[i]?.verdict
        return <i key={i} class={result ? result === 'goal' ? 'hit' : 'miss' : ''} aria-hidden="true">
          {result ? result === 'goal' ? '✓' : '×' : ''}
        </i>
      })}</span>
    </span>
    <strong>{goals}</strong>
  </div>
}

function Match({ s, id, sheet, save, reduced, show, rematch }: MatchProps) {
  const [target, choose] = useState<Corner>()
  const [style, setStyle] = useState<Style>('Place')
  const [run, play] = useState(false)
  const [review, reviewing] = useState(false)
  const [won, award] = useState(0)
  const [restart, confirm] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef<ReturnType<typeof groundView>>()
  const title = useRef<HTMLHeadingElement>(null)
  const { shots, result, home, away } = fixture(id, sheet)
  const shown = run ? shots.slice(0, -1) : shots
  const previous = shots.at(-1)
  const rival = scout(id, sheet)
  const team = teams[id]
  const final = !!result || review
  const player = final && previous ? previous.player : rival.player
  const round = Math.floor((shots.length - Number(final)) / 2) + 1
  const count = Math.max(round, 3)

  useLayoutEffect(() => {
    view.current = groundView(canvas.current!, !!s.evening, !!s.rain)
  }, [s.evening, s.rain])

  useLayoutEffect(() => {
    const draw = view.current
    if (!draw || !final || !previous || !run) {
      const t = previous ? previous.duration + (reduced ? .1 : .48) : 0
      draw?.(id, player, final ? previous!.lean : rival.lean, t, final ? previous : undefined)
      if (!draw) play(false)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const elapsed = (now - start) * .00086 - .45
      draw(id, player, previous.lean, elapsed, previous)
      if (elapsed < previous.duration + .48) frame = requestAnimationFrame(tick)
      else play(false)
    }
    tick(start)
    return () => cancelAnimationFrame(frame)
  }, [id, sheet, run, final, player])

  useLayoutEffect(() => {
    if (run) return
    title.current?.focus({ preventScroll: true })
    const dialog = canvas.current?.closest('dialog')
    if (dialog) dialog.scrollTop = 0
  }, [run, final, sheet])

  function take() {
    if (target === undefined || final) return
    const next = playKick(s, id, { target, style: player ? style : 'Place' })
    if (s === next) return
    award(next.xp - s.xp)
    save(next)
    reviewing(true)
    choose(undefined)
    play(!reduced)
  }
  function aim(key: string) {
    if (final || restart) return false
    const spot = target ?? 4
    if (key === 'ArrowLeft') choose(corners[spot % 3 === 0 ? spot + 2 : spot - 1])
    else if (key === 'ArrowRight') choose(corners[spot % 3 === 2 ? spot - 2 : spot + 1])
    else if (key === 'ArrowDown' || key === 'ArrowUp') choose(corners[(spot + 3) % 6])
    else if (/^[1-6]$/.test(key)) choose(corners[Number(key) - 1])
    else return false
    return true
  }
  const heading = run ? 'Ball in play' : result ? outcome[result] : final ? call[previous!.verdict] : player ? 'Take the kick' : 'Guard the goal'
  return <div class="cup-match" onKeyDown={event => {
    if (!event.ctrlKey && !event.metaKey && !event.altKey && aim(event.key)) event.preventDefault()
  }}>
    <div class="ride-eyebrow">Sunday shootout · {round > 3 ? 'Tie-break ' + (round - 3) : 'Round ' + round + ' of 3'}</div>
    <h2 tabIndex={-1} ref={title}>{heading}</h2>
    <div class="cup-board">
      <Score goals={home - Number(run && previous?.player && previous.verdict === 'goal')} shots={shown.filter(shot => shot.player)} count={count} />
      <Score id={id} goals={away - Number(run && !previous?.player && previous?.verdict === 'goal')} shots={shown.filter(shot => !shot.player)} count={count} />
    </div>
    <div class="cup-field">
      <canvas aria-hidden="true" ref={canvas} />
      {!final && <div class="cup-targets" role="group" aria-label={player ? 'Aim at goal' : 'Choose a dive'}>
        {corners.map(n => <button key={n} aria-label={n + 1 + ' · ' + targets[n]} aria-pressed={target === n}
          onClick={event => { choose(n); event.currentTarget.focus({ preventScroll: true }) }} aria-keyshortcuts={String(n + 1)}>
          <span aria-hidden="true">{n + 1}</span>
        </button>)}
      </div>}
    </div>
    <div class="cup-console">
      {run ? <button class="ride-secondary" onClick={() => play(false)}>Skip animation</button> : final && previous ? <>
        <p role="status"><b>{player ? 'Last Stop' : team.name} · {call[previous.verdict]}</b>
          <small>{previous.style} · {targets[previous.aim]} · Keeper went {targets[previous.dive].toLowerCase()}</small></p>
        {result ? <div class="cup-fulltime">
          <p>{team[result]}</p>
          {result === 'win' && <section class="cup-prize">
            <b>Match prize{won ? ' · +' + won + ' game XP' : ''}</b><p>{team.prize}</p>
          </section>}
          {s.sunday?.wins.length === 3 && <button class="ride-primary" onClick={() => show({ kind: 'ending' })}>See Hiwot’s score</button>}
          <button class="ride-secondary" onClick={rematch}>Play again</button>
        </div> : <button class="ride-primary" onClick={() => reviewing(false)}>{player ? 'Go in goal' : 'Next kick'} <Symbol name="arrow" /></button>}
        {!reduced && <button class="ride-link" onClick={() => play(true)}>Replay shot</button>}
      </> : restart ? <>
        <p>Restart this match? Your other scores will stay.</p>
        <div class="ride-actions"><button class="ride-secondary" onClick={() => confirm(false)}>Keep playing</button>
          <button class="ride-primary" onClick={rematch}>Restart match</button></div>
      </> : <>
        <p class="cup-clue">{rival.clue}</p>
        {player && <div role="group" class="cup-styles" aria-label="Kick type">
          {styles.map(kind => <button key={kind} aria-pressed={kind === style} onClick={() => setStyle(kind)}>{kind}</button>)}
        </div>}
        <p class="ride-note">{player ? tips[style] : 'Watch the plant foot. A backward lean suggests a high shot. Some players bluff.'}</p>
        <button class="ride-primary" disabled={target === undefined} onClick={take}>
          {target === undefined ? 'Choose a target' : (player ? 'Shoot' : 'Dive') + ' · ' + targets[target]}
        </button>
      </>}
    </div>
    <div class="cup-links">
      <button class="ride-link" onClick={() => show({ kind: 'league' })}>{result ? 'All teams' : 'Pause match'}</button>
      {!final && !restart && <button class="ride-link" onClick={() => confirm(true)}>Restart</button>}
    </div>
  </div>
}

export function Shootout({ s, save, close, reduced, back, map }: {
  s: Journey; save: Save; close: () => void; reduced: boolean; back: () => void; map: () => void
}) {
  const [screen, show] = useState<Screen>({ kind: 'league' })
  const header = useRef<HTMLHeadingElement>(null)
  const { sheets, wins } = sunday(s)
  useLayoutEffect(() => {
    header.current?.focus({ preventScroll: true })
    const dialog = header.current?.closest('dialog')
    if (dialog) dialog.scrollTop = 0
  }, [screen])
  function start(id: Club) {
    save(kickoff(s, id, Math.floor(Math.random() * 0x100000000)))
    show({ kind: 'play', id })
  }
  return <Panel label="Sunday shootout" close={close}>
    <div class="cup">
      {screen.kind === 'play' ? <Match key={screen.id + sheets[screen.id]!.seed} s={s} sheet={sheets[screen.id]!} id={screen.id}
        reduced={reduced} show={show} rematch={() => start(screen.id)} save={save} /> : <>
        <div class="ride-eyebrow">Youth sports grounds · Ring Road</div>
        <h2 ref={header} tabIndex={-1}>{screen.kind === 'league' ? 'Sunday shootout' : screen.kind === 'intro' ? teams[screen.id].name : 'The unofficial score'}</h2>
        {screen.kind === 'league' ? <>
          <p>“Six years in that goal. On Sundays, I sit. You kick, you dive, I keep the unofficial score.” Hiwot hides her notebook.</p>
          <div class="cup-teams">
            {clubs.map(id => {
              const game = sheets[id]
              const score = game && fixture(id, game)
              const team = teams[id]
              return <button key={id} onClick={() => show({ kind: game ? 'play' : 'intro', id })}>
                <Strip id={id} />
                <span><b>{team.name} · {team.area}</b>
                  <small>{team.difficulty} · {team.lead}</small>
                  {score && <strong>{score.result ? 'Last result ' : 'Resume '}{score.home}–{score.away}</strong>}
                </span>
                <Symbol name={wins.includes(id) ? 'check' : 'arrow'} />
              </button>
            })}
          </div>
          <p class="ride-note">{wins.length} / 3 teams beaten. Play in any order to hear what Hiwot’s been counting.</p>
          {wins.length === 3 && <button class="ride-primary" onClick={() => show({ kind: 'ending' })}>See Hiwot’s score</button>}
          <div class="cup-links">
            <button class="ride-link" onClick={back}>Game modes</button>
            <button class="ride-link" onClick={map}>Find the pitch <Symbol name="map" /></button>
          </div>
        </> : screen.kind === 'intro' ? <>
          <div class="ride-speaker"><Strip id={screen.id} /><b>{teams[screen.id].stakes}</b></div>
          <p>{teams[screen.id].intro}</p>
          <p class="ride-quote">{hiwot(s.tales?.kept)}</p>
          <p>Take three kicks for Last Stop and defend three. A tie goes to two extra pairs at most. First win earns {cupPrize} game XP.</p>
          <p class="ride-note">Tap a zone on the goal or use keys 1–6. Left is always your screen’s left. You can pause between kicks.</p>
          <button class="ride-primary" onClick={() => start(screen.id)}>Kick off</button>
        </> : <>
          {coda.map(line => <p key={line}>{line}</p>)}
          <h3>From the three teams</h3>
          {clubs.map(id => <p key={id}><b>{teams[id].name}</b> · {teams[id].prize}</p>)}
        </>}
        {screen.kind !== 'league' && <div><button class="ride-link" onClick={() => show({ kind: 'league' })}>All teams</button></div>}
      </>}
    </div>
  </Panel>
}
