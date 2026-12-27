import { useContext, useEffect, useRef, useState } from 'preact/hooks'
import { playContent, playing, stop } from '../audio'
import { requireContent } from '../store'
import { portrait } from './art'
import { meetup, type Journey } from './journey'
import { currentTape, labelTape, pauseRelay, startRelay, tapeAt, tapesPerRun } from './relay'
import { Panel, SaveState, Symbol } from './ui'

type Props = {
  s: Journey
  save: (state: Journey) => void
  go: (id: string) => void
  close: () => void
}

export function RelayOffer({ s, save, go }: Props) {
  const saving = useContext(SaveState) === 'saving'
  if (s.era !== 'today') return null
  const delivered = s.relay?.delivered ?? 0
  const tape = tapeAt(delivered)
  const active = s.relay?.active
  const host = tape.person
  return <section class="ride-entry">
    <div class="ride-eyebrow"><Symbol name="radio" /> Radio relay · {Math.floor(delivered / tapesPerRun)} completed</div>
    <h3>{active ? 'Tape ' + tape.number + ' of ' + tapesPerRun + ' · ' + host.name : 'Earn up to 16 game XP'}</h3>
    <p>Hana needs English labels for three tapes. Visit each neighbor and match the Amharic line to its meaning. A miss costs up to 2 game XP.</p>
    <div class="ride-actions">
      <button class="ride-primary" disabled={saving} onClick={() => { save(startRelay(s)); go(host.id) }}>
        {saving ? 'Saving…' : active ? 'Guide me to ' + host.name : delivered % tapesPerRun ? 'Resume relay' : 'Start relay'} <Symbol name="compass" />
      </button>
      {active && <button class="ride-secondary" onClick={() => save(pauseRelay(s))}>Pause relay</button>}
    </div>
    <small>{tape.number === 1 ? 'First' : 'Next'} stop · {meetup(s, host)?.place ?? host.place}</small>
  </section>
}

export function Radio({ s, save, close, index, talk, go }: Props & { index: number; talk: () => void }) {
  const tape = tapeAt(index)
  const { person, phrase, number, choices } = tape
  const [shown, reveal] = useState(false)
  const [heard, listened] = useState(false)
  const [failed, unavailable] = useState(false)
  const [feedback, showFeedback] = useState<{ xp: number; right: boolean; choice: number }>()
  const right = feedback?.right
  const response = useRef<HTMLHeadingElement>(null)
  const listenButton = useRef<HTMLButtonElement>(null)
  const content = requireContent()
  const read = (id: number) => content.phrases.find(p => p.id === id)!
  const label = (id: number) => {
    const item = read(id)
    const clarify = choices.some(other => other !== id && read(other).english === item.english)
    return item.english + (clarify && item.notes ? ' · ' + item.notes : '')
  }
  const clip = read(phrase)
  const active = playing.value === 'phrase:' + phrase
  const next = currentTape(s)
  useEffect(() => () => stop(), [])
  useEffect(() => {
    if (feedback) response.current?.focus()
    else listenButton.current?.focus()
  }, [feedback])

  async function listen() {
    if (active) { stop(); return }
    unavailable(false)
    const result = await playContent('phrase', String(phrase))
    if (result === 'ended') listened(true)
    if (result === 'failed') { unavailable(true); reveal(true) }
  }

  function choose(choice: number) {
    if (feedback || !(shown || heard)) return
    const result = labelTape(s, index, choice)
    if (!result) return
    stop()
    save(result.state)
    showFeedback({ xp: result.xp, right: result.right, choice })
  }

  return <Panel label="Radio relay" close={close}>
    <div class="ride-speaker">
      <img width="76" height="76" src={portrait(person.id)} alt="" />
      <div>
        <div class="ride-eyebrow">Radio relay · Tape {number}/{tapesPerRun}</div>
        <h2>{person.name}</h2>
      </div>
    </div>
    <div class="ride-actions">
      <button ref={listenButton} class="ride-primary" aria-pressed={active} onClick={listen}>
        <Symbol name={active ? 'stop' : 'speaker'} /> {active ? 'Stop tape' : heard ? 'Replay tape' : 'Play tape'}
      </button>
      {!shown && !right && <button class="ride-secondary" onClick={() => reveal(true)}>Read Amharic</button>}
    </div>
    <p class="ride-note" role="status">{failed ? 'Audio unavailable. Read the line below.' : 'Generated pronunciation'}</p>
    {(shown || right) && <div class="ride-said">
      <span><strong lang="am">{clip.amharic}</strong><small>{clip.transliteration}</small></span>
    </div>}
    {feedback ? <>
      <h3 ref={response} tabIndex={-1}>{right ? next ? 'Tape labeled' : 'Relay complete' : 'That label doesn’t match'}</h3>
      <p>{right ? label(phrase) : 'You picked “' + label(feedback.choice) + '”. Listen for the words again.'}</p>
      <div class={'ride-changes ' + (right ? 'success' : 'miss')}>
        <span>{feedback.xp > 0 ? '+' : ''}{feedback.xp} game XP</span>
      </div>
      <div class="ride-actions">
        {!right ? <button class="ride-primary" onClick={() => showFeedback(undefined)}>Try again</button>
          : next ? <button class="ride-primary" onClick={() => go(next.person.id)}>Next tape · {next.person.name}</button>
          : <button class="ride-primary" onClick={close}>Back to Addis</button>}
      </div>
    </> : <>
      <h3>Which label fits this recording?</h3>
      <div class="ride-answers">
        {choices.map(id => <button class="ride-answer" key={id} disabled={!shown && !heard} onClick={() => choose(id)}>
          {label(id)}
        </button>)}
      </div>
    </>}
    <button class="ride-link" onClick={talk}>Talk to {person.name}</button>
  </Panel>
}
