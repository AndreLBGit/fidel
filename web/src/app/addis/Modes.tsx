import { useState } from 'preact/hooks'
import { defeatedRivals, rivals } from './battle-engine'
import { currentTape } from './relay'
import { restored, type Journey } from './journey'
import { distance, memories } from './stories'
import { keepsakes, trackedTale } from './tales'
import { clearedShifts, shifts } from './conductor-engine'
import { circuits, clubWins } from './open-streets'
import { punched, stations } from './railway'
import { collected, fieldStops } from './field-guide'
import { courses, duration, gapAt, rating, type Course, type Pace, type Trial } from './time-trials'
import { StreetPlan } from './StreetPlan'
import { Panel, Symbol } from './ui'
import './modes.css'

export type Selection = 'stories' | 'battle' | 'trials' | 'relay' | 'map' | 'free' | 'guide' | 'conductor' | 'rail' | 'desk' | 'cafe' | 'cup' | 'club' | 'market'

export function Modes({ s, open, close }: { s: Journey; open: (mode: Selection) => void; close: () => void }) {
  const tape = currentTape(s), tale = trackedTale(s)
  const collection = s.tales?.kept.length ?? 0
  const entries = [
    ['stories', 'book', 'City stories', 'Find a lost song or deliver a stranger’s photo.',
      tale?.title ?? collection + ' / ' + keepsakes.length + ' keepsakes'],
    ['desk', 'mic', 'Borrowed parts', 'Investigate four repairs. Choose what airs.',
      s.edition?.clips.length ? s.edition.clips.length + ' / 4 reports' : Object.keys(s.edition?.reels ?? {}).length + ' / 4 endings'],
    ['battle', 'radio', 'Airwave Clash', 'Outwit five radio rivals with Amharic replies.',
      defeatedRivals(s).length + ' / ' + rivals.length + ' rivals beaten'],
    ['trials', 'flag', 'Time trials', 'Race solo or chase a ghost on five courses.',
      courses.filter(c => s.bestTimes?.[c.id]).length + ' / ' + courses.length + ' courses'],
    ['conductor', 'bus', 'Minibus conductor', 'Read route signs and find everyone a seat.',
      clearedShifts(s) + ' / ' + shifts.length + ' shifts'],
    ['cafe', 'gebeta', 'Café gebeta', 'Challenge a regular or play with a friend.',
      Object.keys(s.cafe?.scores ?? {}).length + ' / 3 tables won'],
    ['cup', 'football', 'Sunday shootout', 'Take penalties, then defend the goal.',
      (s.sunday?.wins.length ?? 0) + ' / 3 teams beaten'],
    ['club', 'walk', 'Open Streets', 'Match your club’s pace on car-free roads.',
      clubWins(s) + ' / ' + circuits.length + ' runs'],
    ['guide', 'trail', 'City walks', 'Visit landmarks and collect field notes.',
      collected(s).length + ' / ' + fieldStops.length + ' places'],
    ['rail', 'train', 'Light rail', 'Change trains and explore along both lines.',
      punched(s.visitedStations).length + ' / ' + stations.length + ' stops'],
    ['relay', 'headphones', 'Radio relay', 'Deliver tapes and identify missing labels.',
      tape ? 'Tape ' + tape.number + ' · ' + tape.person.name : '3 stops per run'],
    ['map', 'map', 'Lost broadcasts', 'Tune in to three eras of Ethiopian history.',
      restored(s).length + ' / ' + memories.length + ' restored'],
  ] as const
  return <Panel close={close} label="Game modes" wide>
    <div class="ride-mode-header">
      <div>
        <div class="ride-eyebrow">Echoes of Addis</div>
        <h2>Game modes</h2>
      </div>
      <button class="mode-free" data-mode="free" onClick={() => open('free')}
        aria-description="Clear the route and explore without a timer. Resume your story later.">
        <Symbol name="bike" /> Free ride
      </button>
    </div>
    <div class="ride-mode-list">
      {entries.map(([key, icon, title, detail, progress]) => <button key={key} data-mode={key} aria-describedby={'mode-' + key} onClick={() => open(key)}>
        <span class="mode-art"><Symbol name={icon} /></span>
        <span><b>{title}</b><span id={'mode-' + key}>{detail}</span><small>{progress}</small></span>
      </button>)}
    </div>
    <div class="mode-footer">
      <button class="ride-link" onClick={() => open('market')}>Worku’s stall · Merkato · {s.market?.finished ?? 0}/3 orders <Symbol name="arrow" /></button>
      <small>Records stay on this device.</small>
    </div>
  </Panel>
}

export function CoursePlan({ course }: { course: Pick<Course, 'points' | 'name'> }) {
  const xs = course.points.map(p => p.x), zs = course.points.map(p => p.z)
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...zs), bottom = Math.max(...zs)
  const d = Math.max(92, right - left, bottom - top) * 1.27
  const view = [(left + right - d) / 2, (top + bottom - d) / 2, d, d].join(' ')
  const line = course.points.map(p => p.x + ',' + p.z).join(' ')
  return <svg class="ride-course-plan" viewBox={view} aria-label={course.name + ' route, north up'} role="img">
    <StreetPlan />
    <polyline points={line} stroke="#173538" stroke-width={d * .04} fill="none" stroke-linejoin="round" />
    <polyline points={line} stroke="#ffcc56" stroke-width={d * .019} fill="none" stroke-linejoin="round" />
    {course.points.map((p, i) => <circle key={i} cx={p.x} cy={p.z} r={d * (i === 0 ? .036 : .027)}
      fill={i === 0 ? '#56aaff' : i === course.points.length - 1 ? '#ff8157' : '#ffce54'}
      stroke="#fff8e7" stroke-width={d * .009} />)}
  </svg>
}

export function Trials({ s, close, start, back, previous }: {
  s: Journey; close: () => void; start: (course: Course, pace: Pace) => void; back: () => void; previous?: Course
}) {
  const [course, choose] = useState(previous ?? courses[0]!)
  const best = s.bestTimes?.[course.id]
  const [pace, setPace] = useState<Pace>('Solo')
  return <Panel label="Time trials" close={close} wide>
    <div class="ride-eyebrow">Time trials · Bicycle</div>
    <h2>Beat the clock</h2>
    <div class="ride-trial-layout">
      <div class="ride-course-list" role="group" aria-label="Courses">
        {courses.map((c, i) => <button key={c.id} aria-pressed={c === course} onClick={() => choose(c)}>
          <span class="course-index">{i + 1}</span>
          <span><b>{c.name}</b><small>{c.route}</small></span>
          {s.bestTimes?.[c.id] && <span class="course-best">{rating(c, s.bestTimes[c.id]!)}</span>}
        </button>)}
      </div>
      <div class="ride-course-preview">
        <CoursePlan course={course} />
        <div>
          <div class="ride-eyebrow">Gold · {duration(course.target * 1000)}</div>
          <h3>{course.name}</h3><small class="ride-compact-course">{course.route}</small>
          <p>{course.tip}</p>
          <b>{best ? 'Best ' + duration(best) : 'First finish +' + course.reward + ' game XP'}</b>
        </div>
      </div>
      <div class="ride-rivals">
        <div role="group" aria-label="Ghost pace">
          {(['Solo', 'Silver', 'Gold', 'Sprint'] as const).map(p =>
            <button key={p} aria-pressed={p === pace} onClick={() => setPace(p)}>{p}</button>)}
        </div>
        <small>{pace === 'Solo' ? 'Race the clock or pick a ghost to chase.' : (pace === 'Sprint'
          ? 'Full boost and tight turns. Catch the fastest ghost.'
          : 'The blue ghost finishes in ' + duration(course.target * (pace === 'Silver' ? 1300 : 1000)) + '.') + ' You can pass through it.'}</small>
      </div>
      <div class="ride-course-launch">
        <button class="ride-primary" onClick={() => start(course, pace)}>{pace === 'Solo' ? 'Start time trial' : 'Race ' + pace + ' ghost'} <Symbol name="flag" /></button>
        <button class="ride-link" onClick={back}>Game modes</button>
      </div>
    </div>
    <p class="ride-note">The clock starts when you move. Ride through the gates in order. Hold Shift or the boost button to accelerate. You’ll return to your starting neighborhood afterwards.</p>
  </Panel>
}

export function TrialResult({ result, close, restart, choose }: {
  result: { run: Trial; prior?: number }; close: () => void; restart: () => void; choose: () => void
}) {
  const { run, prior } = result
  const { course, splits } = run
  const time = splits.at(-1)!
  return <Panel label="Time trial results" close={close}>
    <div class="ride-eyebrow">{course.name} · {rating(course, time)}</div>
    <h2>{!prior || time < prior ? 'Personal best' : 'Finish line'}</h2>
    <div class="trial-record">{duration(time)}</div>
    {run.ghost && <div class="trial-gap">{run.ghost.pace} ghost · {gapAt(run, splits.length - 1)}</div>}
    <p>{prior ? (time === prior ? 'You matched your record.' :
      duration(Math.abs(prior - time)) + (time < prior ? ' faster than your previous best.' : ' behind your best.'))
      : '+' + course.reward + ' game XP for your first finish.'}</p>
    <ol class="ride-splits">
      {splits.map((ms, i) => <li key={i}>
        <span>{i + 1 === splits.length ? 'Finish' : 'Gate ' + (i + 1)}</span>
        <span>{run.ghost ? gapAt(run, i) : Math.round(distance(course.points[i]!, course.points[i + 1]!)) + ' m'}</span>
        <b>{duration(ms)}</b>
      </li>)}
    </ol>
    <div class="ride-actions">
      <button class="ride-primary" onClick={restart}>Race again</button>
      <button class="ride-secondary" onClick={choose}>Courses</button>
    </div>
    <button class="ride-link" onClick={close}>Return to my ride</button>
  </Panel>
}

export function TrialPause({ run, resume, restart, exit }: { run: Trial; resume: () => void; restart: () => void; exit: () => void }) {
  return <Panel label="Time trial paused" close={resume}>
    <div class="ride-eyebrow">Paused · {duration(run.elapsed)}</div>
    <h2>{run.course.name}</h2>
    <p>{run.course.tip}</p>
    <div class="ride-actions">
      <button class="ride-primary" onClick={resume}>Resume trial</button>
      <button class="ride-secondary" onClick={restart}>Restart</button>
    </div>
    <button class="ride-link" onClick={exit}>Leave trial and return to my ride</button>
  </Panel>
}
