import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { CoursePlan } from './Modes'
import { Panel, Symbol } from './ui'
import { advance, bestClub, circuits, clubWins, groupFrame, groupRun, matched, paceNames,
  type Circuit, type ClubFrame, type Play, type Run, type Speed } from './open-streets'
import { breakfast, runners } from './club-voices'
import type { Journey } from './journey'
import { clubCalls } from './street-language'
import { StreetPhrases } from './StreetPhrases'
import { playContent, stop } from '../audio'
import './running-club.css'

export type RunChoice = { route: Circuit; play: Play; english: boolean; aloud: boolean }
type Outcome = { run: Run; prize: number }

export function RunningClub({ s, previous, result, reduced, close, back, start }: {
  s: Journey; previous?: RunChoice; result?: Outcome; reduced: boolean; close: () => void; back: () => void; start: (pick: RunChoice) => void
}) {
  const [route, choose] = useState(previous?.route ?? circuits.find(r => bestClub(s, r) < r.required) ?? circuits[0]!)
  const [play, mode] = useState<Play>(previous?.play ?? (reduced ? 'steps' : 'live'))
  const [english, translate] = useState(previous?.english ?? true)
  const [page, open] = useState<'runs' | 'result' | 'breakfast'>(result ? 'result' : 'runs')
  const [area, setArea] = useState(false)
  const [aloud, read] = useState(previous?.aloud ?? s.readAloud !== false)
  const who = runners[route.id]
  const wins = clubWins(s)
  const launch = () => start({ route, play, english, aloud })
  if (page === 'breakfast') return <Panel key={page} label="Club breakfast" close={close}>
    <div class="ride-eyebrow">Open Streets · Three runs together</div>
    <h2>One plate of ful</h2>
    {breakfast.map(line => <p key={line}>{line}</p>)}
    <button class="ride-primary" onClick={() => open('runs')}>All runs</button>
  </Panel>
  if (page === 'result' && result) {
    const n = matched(result.run), won = n >= route.required
    return <Panel key={page} label="Run result" close={close}>
      <div class="ride-eyebrow">Open Streets · {who.title}</div>
      <h2>{won ? 'Together at the finish' : 'Time to regroup'}</h2>
      <div class="club-score">{n} / {route.calls.length} calls {result.prize > 0 && <span>+{result.prize} game XP</span>}</div>
      <p><b>{who.name}</b> · “{won ? who.win : who.tryAgain}”</p>
      <ol class="club-recap">{result.run.results.map((ok, i) => {
        const pick = route.calls[i]!
        return <li key={i}><span>{i + 1}</span><b lang="am">{clubCalls[pick]!.am}</b> {paceNames[pick]}
          <small>{ok ? 'Matched' : 'Missed'}</small></li>
      })}</ol>
      <div class="ride-actions">
        {wins === circuits.length && <button class="ride-primary" onClick={() => open('breakfast')}>Join the club for breakfast</button>}
        <button class={won ? 'ride-secondary' : 'ride-primary'} onClick={launch}>Run again</button>
        <button class="ride-secondary" onClick={() => {
          choose(circuits.find(c => bestClub(s, c) < c.required) ?? route)
          open('runs')
        }}>All runs</button>
      </div>
    </Panel>
  }
  return <Panel key={page} label="Open Streets" close={close} wide>
    <div class="ride-eyebrow"><span lang="am">መንገድ ለሰው</span> · Running club · {wins} / {circuits.length}</div>
    <h2>Open Streets</h2>
    <div class="club-setup">
      <div>
        <div role="group" class="ride-course-list" aria-label="Club runs">
          {circuits.map((c, i) => <button key={c.id} aria-pressed={c === route} onClick={() => choose(c)}>
            <span class="course-index">{bestClub(s, c) >= c.required ? '✓' : i + 1}</span>
            <span><b>{runners[c.id].title}</b><small>{c.area} · {c.length} m</small></span>
          </button>)}
        </div>
        <button class="ride-link" onClick={() => setArea(!area)} aria-expanded={area}>{area ? 'Hide course' : 'See course on map'}</button>
        {area && <CoursePlan course={{ name: who.title, points: route.dots }} />}
        <details class="club-practice">
          <summary>Practice the calls</summary>
          <StreetPhrases clips={clubCalls} labels={paceNames} />
        </details>
        {wins === circuits.length && <button class="ride-link" onClick={() => open('breakfast')}>Join the club for breakfast</button>}
      </div>
      <div class="club-card">
        <small>{who.name} · {who.role}</small>
        <div class="club-place">{route.area} · {route.length} m</div>
        <p>“{who.hello}”</p>
        <div class="club-choice" role="group" aria-label="Pace control">
          <button aria-pressed={play === 'live'} onClick={() => mode('live')}>Live</button>
          <button aria-pressed={play === 'steps'} onClick={() => mode('steps')}>One call at a time</button>
        </div>
        <p>Match {route.required} of {route.calls.length} pace calls. {play === 'live'
          ? 'Keep the right speed for most of each call. The first tap starts your run.'
          : 'Pick a speed for each call. Take as long as you like.'}</p>
        <button class="ride-link" aria-pressed={aloud} onClick={() => read(!aloud)}>Generated pronunciation {aloud ? 'on' : 'off'}</button>
        <button class="ride-link" aria-pressed={english} onClick={() => translate(!english)}>English hints {english ? 'on' : 'off'}</button>
        <div class="ride-actions">
          <button class="ride-primary" onClick={launch}>Join the run <Symbol name="walk" /></button>
          <button class="ride-link" onClick={back}>Game modes</button>
        </div>
      </div>
    </div>
    <p class="ride-note">Inspired by <a target="_blank" rel="noopener noreferrer" href="https://www.unep.org/en/news-and-stories/story/ethiopian-open-streets-days-sees-pedestrians-take-over-roadways">Menged Le Sew</a>, when people gather on car-free streets in Ethiopia. These runs and runners are fictional.</p>
  </Panel>
}

type RunningProps = {
  choice: RunChoice; draw: (group: ClubFrame) => void
  finish: (run: Run) => void; exit: () => void
}

export function OnCourse(props: RunningProps) {
  const { route, play, english, aloud } = props.choice
  const ref = useRef<HTMLElement>(null)
  const [run, restart] = useState(() => groupRun(route, play))
  const [paused, pause] = useState(false)
  const [, update] = useState(0)
  const active = useRef(props)
  const stopped = useRef(false)
  active.current = props
  function report() {
    active.current.draw(groupFrame(run))
    if (run.results.length === route.calls.length && !stopped.current) {
      stopped.current = true
      active.current.finish(run)
    } else update(n => n + 1)
  }
  function setPace(speed: Speed) {
    if (stopped.current || paused) return
    run.pick = speed
    if (play === 'steps') advance(run, 0)
    report()
  }
  const started = run.pick !== undefined
  useLayoutEffect(() => {
    let frame = 0, previous = 0, next = 0
    function render() { active.current.draw(groupFrame(run)) }
    function tick(now: number) {
      if (document.hidden || stopped.current) return
      const dt = previous ? Math.min(.15, (now - previous) / 1000) : 0
      previous = now
      const before = run.results.length
      advance(run, dt)
      if (before !== run.results.length || now >= next) { next = now + 70; report() }
      else render()
      if (!stopped.current) frame = requestAnimationFrame(tick)
    }
    const resize = new ResizeObserver(render)
    resize.observe(ref.current!)
    render()
    if (!paused) {
      ref.current?.focus()
      if (play === 'live' && started) frame = requestAnimationFrame(tick)
    }
    return () => { resize.disconnect(); cancelAnimationFrame(frame) }
  }, [run, play, paused, started])
  useEffect(() => {
    function rest() { pause(true) }
    window.addEventListener('blur', rest)
    document.addEventListener('visibilitychange', rest)
    return () => {
      window.removeEventListener('blur', rest)
      document.removeEventListener('visibilitychange', rest)
    }
  }, [])
  const i = run.results.length
  const target = route.calls[i] ?? 0
  const [missedAudio, markMissed] = useState(false)
  useEffect(() => {
    if (paused || !aloud || stopped.current) return
    const { kind, id } = clubCalls[target]!
    void playContent(kind, id).then(result => { if (result !== 'stopped') markMissed(result === 'failed') })
    return stop
  }, [run, i, paused, aloud])
  const hint = play === 'steps' ? (i ? (run.results[i - 1] ? 'Matched' : 'Missed') + ' · ' + paceNames[route.calls[i - 1]!] : 'Choose a speed')
    : run.pick === undefined ? 'Tap a pace to start' : run.pick === target ? 'Together' : run.pick < target ? 'Falling behind' : 'Out in front'
  return <section class="club-course" ref={ref} aria-label="Running with the club" tabIndex={-1}
    onKeyDown={e => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || paused) return
      if (e.key === 'Escape') { e.preventDefault(); pause(true) }
      if (['1', '2', '3'].includes(e.key)) { e.preventDefault(); setPace((Number(e.key) - 1) as Speed) }
    }}>
    <div class="club-running">
      <div><b>{runners[route.id].title}</b><small>Matched {matched(run)} · Goal {route.required}</small></div>
      <button class="ride-circle" aria-label="Pause run" onClick={() => pause(true)}><Symbol name="pause" /></button>
    </div>
    <div class="club-calls">
      <div class="club-cue" aria-live="polite" aria-atomic="true">
        <small>Call {i + 1} / {route.calls.length}</small>
        <div><b lang="am">{clubCalls[target]!.am}</b>{english && ' · ' + paceNames[target]}</div>
        <small>{hint}</small>
        {missedAudio && <small>Voice unavailable</small>}
        {play === 'live' && <progress aria-label="Time left in call" value={route.seconds - run.elapsed} max={route.seconds} />}
      </div>
      <div class="club-buttons">{paceNames.map((label, n) => <button key={n} aria-label={label} aria-keyshortcuts={String(n + 1)}
        aria-pressed={play === 'live' ? run.pick === n : undefined} onClick={() => setPace(n as Speed)}>
        <kbd aria-hidden="true" data-key={n + 1} />{label}
      </button>)}</div>
    </div>
    {paused && <Panel label="Run paused" close={() => pause(false)}>
      <div class="ride-eyebrow">Open Streets</div><h2>Run paused</h2>
      <p>{runners[route.id].title} · {matched(run)} {matched(run) === 1 ? 'call' : 'calls'} matched</p>
      <div class="ride-actions">
        <button class="ride-primary" onClick={() => pause(false)}>Keep running</button>
        <button class="ride-secondary" onClick={() => { restart(groupRun(route, play)); pause(false) }}>Start over</button>
        <button class="ride-link" onClick={props.exit}>Leave the run</button>
      </div>
    </Panel>}
  </section>
}
