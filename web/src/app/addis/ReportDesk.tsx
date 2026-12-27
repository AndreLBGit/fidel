import { useState } from 'preact/hooks'
import { endings, interviews, routePuzzle } from './borrowed-parts'
import { ErrandBoard } from './Errands'
import type { Journey } from './journey'
import { radius, type Spot } from './navigation'
import { assignments, availableEndings, broadcastEdition, broadcastXP, bulletin, hasClip, microphone, onAssignment,
  recordClip, remainingBeats, selectedClip, studio, type Assignment } from './newsroom'
import { distance, type Point } from './stories'
import { Panel, Symbol } from './ui'
import './newsroom.css'

interface Props {
  s: Journey
  here: Point
  site?: string
  go: (spot: Spot, by: 'pin' | 'guide' | 'bus') => void
  save: (next: Journey) => void
  react: (right: boolean) => void
  desk: () => void
  close: () => void
}

function Tag({ n }: { n: number }) {
  return <div class="desk-tag" aria-label={'Tag ' + n + ' of 40'}>
    <i aria-hidden="true" /><strong>{n}</strong><span>/ 40</span>
  </div>
}

function AssignmentBoard({ s, here, go, read }: Props & { read: (id: string) => void }) {
  const { clips, reels } = s.edition ?? { clips: [], reels: {} }
  const next = onAssignment(s.follow) ?? remainingBeats(clips)[0]
  const [selected, select] = useState<Assignment | undefined>(next)
  const ready = clips.length === assignments.length
  const saved = endings.filter(end => reels[end.id])
  const selectedReport = selected && interviews[selected.id]
  const filed = selected && selectedClip(selected, clips)
  const spot = selected ? microphone(selected, !!filed) : studio
  const near = distance(spot, here) <= radius

  return <>
    <div class="ride-eyebrow">Field reports · {clips.length} / 4</div>
    <h2>Borrowed parts</h2>
    <p class="desk-pitch">Somebody is mending Addis before dawn. Every repair works. Every part belongs to someone else.</p>
    <div class="desk-beats" role="group" aria-label="Reporting stops">
      {assignments.map(a => {
        const { speaker, tag } = interviews[a.id]
        const kept = !!selectedClip(a, clips)
        return <button key={a.id} aria-pressed={selected === a} onClick={() => select(a)}>
          <span class="desk-index">{kept ? <Symbol name="check" /> : tag}</span>
          <span><b>{a.district}</b><small>{speaker}{kept ? ' · Filed' : ''}</small></span>
        </button>
      })}
      {ready && <button class="desk-studio" aria-pressed={!selected} onClick={() => select(undefined)}>
        <span class="desk-index"><Symbol name="radio" /></span><b>Bole studio · Hana</b>
      </button>}
    </div>
    <div class="desk-assignment" aria-live="polite">
      <div class="ride-eyebrow"><span lang="am">{selected?.am ?? 'ቦሌ'}</span> · {selectedReport?.job ?? 'Final broadcast'}</div>
      <h3>{filed ? '“' + filed.quote + '”' : selectedReport?.lead ?? 'Hana has found tag 40 in the studio. Bring her the four reports.'}</h3>
      <div class="ride-actions">
        <button class="ride-primary" onClick={() => go(spot, 'guide')}>{near ? spot.label : 'Guide me'} <Symbol name="compass" /></button>
        {!near && <button class="ride-secondary" onClick={() => go(spot, 'bus')}>Take minibus</button>}
      </div>
      {!near && <button class="ride-link" onClick={() => go(spot, 'pin')}>Mark on my map</button>}
    </div>
    <p class="ride-note">Visit the four speakers in any order. Hana airs each report as you file it. Your decisions change what the next person has to say.</p>
    {saved.length > 0 && <div class="desk-archive">
      <h3>Broadcast archive · {saved.length} / {endings.length}</h3>
      {saved.map(end => <button class="ride-answer" key={end.id} onClick={() => read(end.id)}>
        <Symbol name="headphones" /> {end.name}
      </button>)}
    </div>}
  </>
}

function Interview({ beat, s, here, save, react, desk }: Props & { beat: Assignment }) {
  const scene = interviews[beat.id]
  const clips = s.edition?.clips ?? []
  const current = selectedClip(beat, clips)
  const left = remainingBeats(clips).length
  const extra = scene.options.find(option => option.extra)?.extra
  function choose(id: string) {
    const before = { ...s, pose: { ...s.pose, x: here.x, z: here.z } }
    const next = recordClip(before, beat, id)
    if (before === next) return
    react(true)
    save(next)
  }

  return <>
    <div class="ride-eyebrow">Borrowed parts · {beat.district}</div>
    <div class="desk-heading"><div><h2>{scene.speaker}</h2><small>{scene.job}</small></div><Tag n={scene.tag} /></div>
    {current ? <section key="filed" class="desk-filed" aria-live="polite">
      <div class="desk-air"><small>On air · {clips.length} / 4 filed</small><p>“{current.quote}”</p></div>
      <p>{current.result}</p>
      <p class="desk-clue"><Symbol name="eye" />{scene.clue}</p>
      <button autoFocus class="ride-primary" onClick={desk}>{left ? 'Choose the next report' : 'Find the studio'} <Symbol name="arrow" /></button>
    </section> : <section key="choose">
      <p class="ride-quote">“{scene.intro(hasClip(clips))}”</p>
      <p class="desk-clue"><Symbol name="eye" />{scene.clue}</p>
      <p class="desk-question">{scene.ask}</p>
      <div class="ride-answers">
        {scene.options.filter(c => !c.extra || c.extra.open(s)).map(c =>
          <button class="ride-answer" key={c.id} onClick={() => choose(c.id)}>
            {c.extra && <Symbol name="award" />}{c.label}
          </button>)}
      </div>
      {extra && !extra.open(s) && <p class="ride-note">For another option, {extra.hint[0]!.toLowerCase() + extra.hint.slice(1)}</p>}
    </section>}
    <button class="ride-link" onClick={desk}>Reporting stops</button>
  </>
}

function Reel({ id, s, back, reward }: { id: string; s: Journey; back: () => void; reward: number }) {
  const clips = s.edition!.reels[id]!
  const end = endings.find(e => e.id === id)!
  return <>
    <div class="ride-eyebrow">Borrowed parts · Broadcast archive</div>
    <h2>{end.name}</h2>
    <div class="desk-air"><small>On air · {end.voice}</small><p>“{end.quote}”</p></div>
    <p>{end.after(hasClip(clips))}</p><p>{end.then}</p>
    <div class="desk-keepsake"><Tag n={40} /><div>{end.tag}</div></div>
    {!!reward && <p class="desk-question">First broadcast · +{reward} game XP</p>}
    <details class="desk-reports">
      <summary>Your four reports</summary>
      {bulletin(clips).map(({ source, beat, clip }) => <div key={beat.id}>
        <h3>{source.speaker} · {beat.district}</h3>
        <p>“{clip.quote}”</p>
        <small>{clip.result}</small>
      </div>)}
    </details>
    <button class="ride-primary" onClick={back}>Back to the news desk</button>
  </>
}

function Studio({ s, save, react, read }: Props & { read: (id: string, reward: number) => void }) {
  const [solved, solve] = useState(false)
  const clips = s.edition?.clips ?? []
  function send(id: string) {
    const next = broadcastEdition(s, id)
    if (next === s) return
    save(next)
    read(id, next.earned - s.earned)
  }
  return <>
    <div class="ride-eyebrow">Bole · Borrowed parts</div>
    <div class="desk-heading"><div><h2>Hana</h2><small>Radio producer</small></div><Tag n={40} /></div>
    {solved ? <>
      <p>“Somebody went right around the city,” says Hana, “and finished at the shop where they started.”</p>
      <p>Nobody knocks on a studio door when the light is red. Somebody knocks.</p>
      <p>Hana covers the microphone. It’s Tsion, nineteen, with a tool roll and no bulb in her headlamp. Fikru once told her, “Come back when you’ve mended forty things.”</p>
      <p>“That means no,” says Hana.</p>
      <p>“I know,” says Tsion. “I worked it out at thirty-one.” She looks up at the red light. “That bulb’s mine. I asked.”</p>
      <h3>Two minutes left. What goes last?</h3>
      <div class="ride-answers">
        {availableEndings(clips).map(end => <button class="ride-answer" key={end.id} onClick={() => send(end.id)}>
          <Symbol name="radio" />{end.label}
        </button>)}
      </div>
      {!s.done.includes('borrowed-parts') && <p class="ride-note">First broadcast · +{broadcastXP} game XP</p>}
    </> : <>
      <p class="ride-quote">“That light has flickered since my first day. Tonight it’s steady and it’s wearing a tag. 40 of 40. Nothing in the building is missing. I’ve looked.”</p>
      <ErrandBoard errand={routePuzzle} done={() => solve(true)} react={react} readAloud={false} />
    </>}
  </>
}

export function Newsroom(props: Props) {
  const [played, play] = useState<{ id: string; reward: number }>()
  const scene = onAssignment(props.site ?? null)
  const mixing = props.site === studio.id
  const key = played?.id ?? props.site ?? 'board'
  return <Panel key={key} label="Borrowed parts" close={props.close}>
    <div class="desk">
      {played ? <Reel s={props.s} {...played} back={() => { play(undefined); props.desk() }} />
        : scene ? <Interview {...props} beat={scene} />
        : mixing ? <Studio {...props} read={(id, reward) => play({ id, reward })} />
        : <AssignmentBoard {...props} read={id => play({ id, reward: 0 })} />}
    </div>
  </Panel>
}
