import { useEffect, useRef, useState } from 'preact/hooks'
import { playContent, playing, stop } from '../audio'
import { requireContent } from '../store'
import { Listen } from './Conversations'
import { judge, type Errand } from './tales'
import { Balance, ClockFace, TaleArt, Turntable } from './tale-art'
import { Symbol } from './ui'

type Board<K extends Errand['kind']> = { errand: Errand<K>; attempt: (value: number[]) => void; solved: boolean }

export function ErrandBoard({ errand, done, react, readAloud }: {
  errand: Errand; done: () => void; react: (right: boolean) => void; readAloud: boolean
}) {
  const [verdict, setVerdict] = useState({ right: false, note: '' })
  const next = useRef<HTMLButtonElement>(null)
  const solved = verdict.right
  useEffect(() => { if (solved) next.current?.focus() }, [solved])
  useEffect(() => () => stop(), [])

  function attempt(value: number[]) {
    if (solved) return
    const result = judge(errand, value)
    if (result.right || result.note) react(result.right)
    setVerdict(result)
  }

  return <section class="tale-errand" aria-label={errand.goal}>
    <h3>{errand.goal}</h3>
    {errand.kind === 'weigh' ? <Weigh errand={errand} attempt={attempt} solved={solved} />
      : errand.kind === 'order' ? <Order errand={errand} attempt={attempt} solved={solved} />
      : errand.kind === 'speed' || errand.kind === 'clock' ? <Dial errand={errand} attempt={attempt} solved={solved} />
      : errand.kind === 'say' ? <Say errand={errand} attempt={attempt} solved={solved} readAloud={readAloud} />
      : errand.kind === 'hear' ? <Hear errand={errand} attempt={attempt} solved={solved} />
      : <Find errand={errand} attempt={attempt} solved={solved} />}
    <p class={'tale-note' + (solved ? ' solved' : '')} role="status">
      {solved ? <><Symbol name="check" /> That’s it</> : verdict.note && errand.kind === 'speed' ? 'Not yet. Keep sliding.' : verdict.note}
    </p>
    {solved && <button ref={next} class="ride-primary" onClick={done}>Go on <Symbol name="arrow" /></button>}
  </section>
}

const toggle = (list: number[], item: number) => list.includes(item) ? list.filter(i => i !== item) : [...list, item]

function Weigh({ errand, attempt, solved }: Board<'weigh'>) {
  const [picked, pick] = useState<number[]>([])
  const weights = picked.map(i => errand.weights[i]!)
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return <>
    <Balance target={errand.target} total={total} weights={weights} />
    <p class="tale-reading"><b>{total} g</b> on the brass side</p>
    <div class="tale-weights" role="group" aria-label="Weights">
      {errand.weights.map((weight, i) => <button key={i} disabled={solved} aria-pressed={picked.includes(i)} onClick={() => {
        const now = toggle(picked, i)
        pick(now)
        attempt(now)
      }}>{weight} g</button>)}
    </div>
  </>
}

function Order({ errand, attempt, solved }: Board<'order'>) {
  const [picked, pick] = useState<number[]>([])
  function change(now: number[]) {
    pick(now)
    attempt(now)
  }
  return <>
    {errand.route && <p class="tale-route"><Symbol name="map" /> {errand.route}</p>}
    <div class={'tale-cards' + (errand.cards[0]!.art ? ' pictures' : '')}>
      {errand.cards.map((card, i) => {
        const turn = picked.indexOf(i) + 1
        return <button key={card.label} disabled={solved} aria-pressed={!!turn}
          onClick={() => change(toggle(picked, i))}>
          {card.art && <TaleArt name={card.art} />}
          <i aria-hidden="true">{turn || ''}</i>
          <span><b>{card.label}</b><small class={card.art ? 'visually-hidden' : ''}>{card.detail}</small>
            {!!turn && <small class="visually-hidden">Number {turn}</small>}
          </span>
        </button>
      })}
    </div>
    {picked.length > 0 && !solved && <button class="ride-link" onClick={() => change([])}>Clear the order</button>}
  </>
}

const hourName = (hour: number) => (hour % 12 || 12) + ':00 ' + (hour < 12 ? 'AM' : 'PM')

function Dial({ errand, attempt, solved }: Board<'speed' | 'clock'>) {
  const [value, turn] = useState(errand.start)
  const speed = errand.kind === 'speed'
  const { right, note } = judge(errand, [value])
  const heard = right ? 'There. That’s a person.' : note
  const reading = speed ? value + ' rpm' : hourName(value)
  return <>
    <div class="tale-tuner">
      {speed ? <Turntable rpm={value} /> : <ClockFace hour={value} />}
      <p class="tale-reading"><b>{reading}</b>{speed && heard}</p>
    </div>
    <input class="tale-slider" type="range" disabled={solved} min={errand.from} max={errand.to} step="1" value={value}
      aria-label={speed ? 'Record speed' : 'Alarm time'} aria-valuetext={reading + (speed ? '. ' + heard : '')}
      onInput={event => turn(Number(event.currentTarget.value))} />
    {!solved && <button class="ride-secondary" onClick={() => attempt([value])}>{speed ? 'Let it play' : 'Set the alarm'}</button>}
  </>
}

const phrase = (id: number) => requireContent().phrases.find(p => p.id === id)!

function Say({ errand, attempt, solved, readAloud }: Board<'say'> & { readAloud: boolean }) {
  const [english, show] = useState(false)
  const answer = phrase(errand.answer)
  if (solved) return <div class="ride-said">
    <span><strong lang="am">{answer.amharic}</strong><small>{answer.transliteration} · {answer.english}</small></span>
    <Listen id={answer.id} />
  </div>
  return <>
    <div class="ride-answers">
      {errand.options.map(phrase).map(line => <div class="ride-choice" key={line.id}>
        <button onClick={() => {
          if (readAloud) void playContent('phrase', String(line.id))
          attempt([line.id])
        }}>
          <strong lang="am">{line.amharic}</strong>
          <small>{line.transliteration}</small>
          {english && <span>{line.english}</span>}
        </button>
        <Listen id={line.id} />
      </div>)}
    </div>
    <div class="ride-subrow">
      <button class="ride-link" aria-pressed={english} onClick={() => show(!english)}>{english ? 'Hide English' : 'Show English'}</button>
      <small>Generated pronunciation</small>
    </div>
  </>
}

function Hear({ errand, attempt, solved }: Board<'hear'>) {
  const [heard, listened] = useState(false)
  const [shown, reveal] = useState(false)
  const [failed, unavailable] = useState(false)
  const line = phrase(errand.answer)
  const active = playing.value === 'phrase:' + line.id
  async function listen() {
    if (active) { stop(); return }
    unavailable(false)
    const result = await playContent('phrase', String(line.id))
    if (result === 'ended') listened(true)
    if (result === 'failed') { unavailable(true); reveal(true) }
  }
  return <>
    <div class="ride-actions">
      <button class="ride-secondary" aria-pressed={active} onClick={listen}>
        <Symbol name={active ? 'stop' : 'speaker'} /> {active ? 'Stop tape' : heard ? 'Replay tape' : 'Play tape'}
      </button>
      {!shown && !solved && <button class="ride-secondary" onClick={() => reveal(true)}>Read Amharic</button>}
    </div>
    <p class="ride-note">{failed ? 'Audio unavailable. Read the line below.' : 'Generated pronunciation'}</p>
    {(shown || solved) && <div class="ride-said">
      <span><strong lang="am">{line.amharic}</strong><small>{line.transliteration}</small></span>
    </div>}
    <div class="ride-answers">
      {errand.options.map(id => <button class="ride-answer" key={id} disabled={solved || (!heard && !shown)} onClick={() => attempt([id])}>
        {phrase(id).english}
      </button>)}
    </div>
  </>
}

function Find({ errand, attempt, solved }: Board<'find'>) {
  return <div class={'tale-cards' + (errand.options[0]!.art ? ' pictures' : '')}>
    {errand.options.map((option, i) => <button key={option.label} disabled={solved}
      aria-label={option.label + (option.detail ? ', ' + option.detail : '')} onClick={() => attempt([i])}>
      {option.art && <TaleArt name={option.art} />}
      <span><b>{option.label}</b></span>
    </button>)}
  </div>
}
