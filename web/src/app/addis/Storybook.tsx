import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { JSX } from 'preact'
import { portrait } from './art'
import { ErrandBoard } from './Errands'
import { meetup, type Journey } from './journey'
import { contact } from './stories'
import { TaleIcon, Thread } from './tale-art'
import {
  choicesIn, keepsakes, openTale, pauseTale, pickChoice, progress, tales, tell, trackedTale,
  type Ending, type Scene, type Tale,
} from './tales'
import { Panel, Symbol } from './ui'

const tint = (tale: Tale) => ({ '--tale': tale.color }) as JSX.CSSProperties
const Lines = ({ text }: { text: string }) => <>{text.split('\n').map(line => <p key={line}>{line}</p>)}</>

export function TaleChip({ s, open }: { s: Journey; open: () => void }) {
  const tale = trackedTale(s)
  const leads = tale ? progress(s, tale).leads.length : 0
  const text = !tale ? 'Stories' : leads > 1 ? tale.title + ' · ' + leads + ' leads' : tale.title
  return <button class="ride-broadcasts tale-chip" aria-label={'Open stories' + (tale ? ' · ' + text : s.tales ? '' : ' New')} onClick={open}>
    <Symbol name="book" /> <span>{text}</span> {!s.tales && <em>New</em>}
  </button>
}

function Leads({ s, tale, go }: { s: Journey; tale: Tale; go: (id: string) => void }) {
  const { leads, has } = progress(s, tale)
  return <div class="tale-leads">{leads.map(scene => {
    const person = contact(scene.at)
    return <button key={scene.id} onClick={() => go(scene.at)}>
      <img width="44" height="44" alt="" src={portrait(scene.at)} />
      <span><b>{person.name} · {meetup(s, person)?.place ?? person.place}</b>
        <small>{scene.optional?.(has) && <em>Optional</em>} {scene.lead}</small></span>
      <Symbol name="compass" />
    </button>
  })}</div>
}

function Keepsake({ ending, tale, count }: { ending: Ending; tale: Tale; count: number }) {
  return <div class="tale-keepsake" style={tint(tale)}>
    <span class="tale-stamp"><TaleIcon name={ending.icon} /></span>
    <div><small>Keepsake · {count} of {keepsakes.length}</small>
      <b>{ending.name}</b><p>{ending.keepsake}</p></div>
  </div>
}

export function TaleScene({ s, tale, scene, save, close, go, talk, stories, react }: {
  s: Journey; tale: Tale; scene: Scene; save: (state: Journey) => void; close: () => void
  go: (id: string) => void; talk: () => void; stories: () => void; react: (right: boolean) => void
}) {
  const [solved, solve] = useState(!scene.errand)
  const [outcome, setOutcome] = useState<NonNullable<ReturnType<typeof pickChoice>>>()
  const text = useRef<HTMLDivElement>(null)
  const person = contact(scene.at)
  const { has } = progress(s, tale)
  const cameo = s.tales?.kept.flatMap(id => scene.cameos?.[id] ?? []).at(-1)
  useLayoutEffect(() => { text.current!.closest('dialog')!.scrollTop = 0 }, [solved, outcome])
  useEffect(() => { text.current!.focus({ preventScroll: true }) }, [solved, outcome])

  function choose(id: string) {
    const result = pickChoice(s, tale.id, id)
    if (!result) return
    react(true)
    setOutcome(result)
    save(result.state)
  }

  const ending = outcome?.ending
  return <Panel label={tale.title + ' · ' + person.name} close={close}>
    <div class={'tale-scene' + (s.reducedMotion ? ' still' : '')} style={tint(tale)}>
      <div class="ride-speaker">
        <img width="76" height="76" alt="" src={portrait(scene.at)} />
        <div><div class="ride-eyebrow">{tale.title}</div>
          <h2>{person.name}</h2><small>{person.role}</small></div>
      </div>
      <div class="tale-text" ref={text} tabIndex={-1}>
        <Lines text={outcome ? outcome.reply : scene.errand && solved ? tell(scene.after!, has) : tell(scene.intro, has)} />
        {!outcome && cameo && <p>{cameo}</p>}
      </div>
      <Thread />
      {ending ? <>
        <Keepsake ending={ending} tale={tale} count={outcome.state.tales!.kept.length} />
        <p class="ride-note">{outcome.xp ? '+' + outcome.xp + ' game XP. Other choices lead to other keepsakes.'
          : 'You already have this keepsake. Other choices lead to other ones.'}</p>
        <div class="ride-actions">
          <button class="ride-primary" onClick={close}>Back to Addis</button>
          <button class="ride-secondary" onClick={stories}><Symbol name="book" /> More stories</button>
        </div>
      </> : outcome ? <>
        <h3>{outcome.leads.length > 1 ? 'Who do you see next?' : 'Next stop'}</h3>
        <Leads s={s} tale={tale} go={go} />
        <button class="ride-link" onClick={close}>Keep exploring for now</button>
      </> : <>
        {scene.errand && !solved
          ? <ErrandBoard errand={scene.errand} done={() => solve(true)} react={react} readAloud={s.readAloud !== false} />
          : <>
            <h3>{scene.ask}</h3>
            <div class="tale-choices">{choicesIn(scene, has).map(choice =>
              <button key={choice.id} onClick={() => choose(choice.id)}>{tell(choice.label, has)} <Symbol name="arrow" /></button>)}</div>
          </>}
        <div class="ride-subrow">
          <button class="ride-link" onClick={close}>Come back later</button>
          <button class="ride-link" onClick={talk}>Just talk to {person.name}</button>
        </div>
      </>}
    </div>
  </Panel>
}

function SoFar({ s, tale }: { s: Journey; tale: Tale }) {
  const { picks, has } = progress(s, tale)
  const steps = picks.flatMap(id => tale.scenes.flatMap(scene =>
    scene.choices.filter(choice => choice.id === id).map(choice => ({ id, name: contact(scene.at).name, label: tell(choice.label, has) }))))
  if (!steps.length) return null
  return <details class="tale-sofar">
    <summary>Your choices so far · {steps.length}</summary>
    <ol>{steps.map(step => <li key={step.id}><b>{step.name}</b> {step.label}</li>)}</ol>
  </details>
}

export function TaleShelf({ s, save, go }: { s: Journey; save: (state: Journey) => void; go: (id: string) => void }) {
  const current = trackedTale(s)
  const kept = s.tales?.kept ?? []
  const earned = keepsakes.filter(item => kept.includes(item.id))
  function open(tale: Tale, fresh?: boolean) {
    const next = openTale(s, tale.id, fresh)
    save(next)
    go(next.follow!)
  }
  return <div class="tale-shelf">
    {current && <section class="tale-now" style={tint(current)} aria-label={current.title}>
      <small>Following now</small>
      <h3>{current.title}</h3>
      <Leads s={s} tale={current} go={go} />
      <SoFar s={s} tale={current} />
      <div class="ride-actions">
        <button class="ride-secondary" onClick={() => save(pauseTale(s))}>Pause story</button>
        {progress(s, current).picks.length > 0 && <button class="ride-link" onClick={() => open(current, true)}>Start over</button>}
      </div>
    </section>}
    <p class="ride-note">{current ? 'Leads wait for you. Follow another story, a broadcast or nothing at all.'
      : 'Choose who to visit and what to say. Your choices change what happens, and every story can wait.'}</p>
    <div class="tale-books">{tales.filter(tale => tale !== current).map(tale => {
      const { picks, ending } = progress(s, tale)
      const found = tale.endings.filter(end => kept.includes(end.id)).length
      const paused = picks.length > 0 && !ending
      const action = paused ? 'Resume' : ending ? 'Tell it again' : 'Begin'
      return <article key={tale.id} style={tint(tale)}>
        <span class="tale-cover"><TaleIcon name={tale.endings[0]!.icon} /></span>
        <div>
          <h3>{tale.title}</h3>
          <p>{tale.hook}</p>
          <small>{found ? found + ' of ' + tale.endings.length + ' endings' : tale.endings.length + ' endings'} · {
            paused ? 'Paused' : 'Starts with ' + contact(tale.scenes[0]!.at).name}</small>
          <button class={found || current ? 'ride-secondary' : 'ride-primary'} aria-label={action + ' · ' + tale.title}
            onClick={() => open(tale)}>{action}</button>
        </div>
      </article>
    })}</div>
    <section class="tale-kept">
      <h3>Keepsakes · {earned.length} of {keepsakes.length}</h3>
      {earned.length ? <ul>{earned.map(item => <li key={item.id} style={tint(item.tale)}>
        <span class="tale-stamp"><TaleIcon name={item.icon} /></span>
        <span><b>{item.name}</b><small>{item.keepsake}</small></span>
      </li>)}</ul> : <p class="ride-note">Each ending leaves something behind. You’ll find it here.</p>}
    </section>
  </div>
}
