import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { playContent, playing, stop, type Played } from '../audio'
import { requireContent } from '../store'
import {
  answer, bondLabel, canInvite, dateBond, finishMemory, friendBond, investigate, invite, pendingOuting, practiceTasks,
  question, rehearse, relationship, type Invitation, type Journey, type Outcome,
} from './journey'
import { afterReply, nextStop } from './navigation'
import { allMemories, contact, flashback, memories, signOff, type Memory, type learnedReplies } from './stories'
import { Panel, SaveState, Symbol } from './ui'
import { portrait } from './art'

interface SceneProps {
  s: Journey
  close: () => void
  save: (state: Journey, reward?: number) => void
}

export function Listen({ id, rate = 1, spoken }: { id: number; rate?: number; spoken?: Promise<Played> }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    void spoken?.then(status => { if (status === 'failed') setFailed(true) })
  }, [spoken])
  const active = playing.value === 'phrase:' + id
  return <button class="ride-listen" aria-label="Generated pronunciation" aria-pressed={active}
    onClick={async () => {
      if (active) { stop(); return }
      setFailed(false)
      const result = await playContent('phrase', String(id), rate)
      if (result === 'failed') setFailed(true)
    }}>
    <Symbol name={active ? 'stop' : 'speaker'} />
    {failed && <small role="status">Audio unavailable</small>}
  </button>
}

export function Phrasebook({ cards }: { cards: ReturnType<typeof learnedReplies> }) {
  const [index, setIndex] = useState(0)
  const [revealed, reveal] = useState(false)
  const [slow, slowDown] = useState(false)
  const { task, speaker, name } = cards[index]!
  const phrase = requireContent().phrases.find(p => p.id === task.answer)!
  useEffect(() => () => stop(), [])
  function turn(step: number) {
    stop()
    reveal(false)
    setIndex((index + step + cards.length) % cards.length)
  }
  return <section class="ride-phrases" aria-label="My phrases">
    <div aria-live="polite">
      <div class="ride-speaker">
        <img width="56" height="56" alt="" src={portrait(speaker)} />
        <div><div class="ride-eyebrow">With {name} · {index + 1} of {cards.length}</div>
          <h3>{task.goal}</h3></div>
      </div>
      <div class="ride-said">
        <span><strong lang="am">{phrase.amharic}</strong><small>{phrase.transliteration}</small></span>
        <Listen key={task.id} id={phrase.id} rate={slow ? .75 : 1} />
      </div>
      {revealed && <div class="ride-meaning"><b>{phrase.english}</b><p>{task.tip}</p></div>}
    </div>
    <div class="ride-subrow">
      <small>Generated pronunciation</small>
      <button class="ride-link" aria-pressed={slow} onClick={() => { stop(); slowDown(!slow) }}>
        {slow ? '0.75× · Slow' : '1× · Normal'}
      </button>
    </div>
    <button class="ride-primary" aria-expanded={revealed} onClick={() => reveal(!revealed)}>
      {revealed ? 'Hide meaning' : 'Check meaning'}
    </button>
    {cards.length > 1 && <div class="ride-actions">
      <button class="ride-secondary" onClick={() => turn(-1)}>Previous phrase</button>
      <button class="ride-secondary" onClick={() => turn(1)}>Next phrase</button>
    </div>}
  </section>
}

function Changes({ result }: { result: Outcome }) {
  const saving = useContext(SaveState)
  return <div class={'ride-changes ' + (result.right ? 'success' : 'miss')}>
    <span>{result.xp > 0 ? '+' : ''}{result.xp} game XP</span>
    {!!result.bond && <span><Symbol name="heart" /> {result.bond > 0 ? '+' : ''}{result.bond} bond</span>}
    {saving === 'ok' && !!result.fidel && <span>+{result.fidel} Fidel XP</span>}
  </div>
}

export function Talk({ s, id, save, close, guide, react, play, shootout, market }: SceneProps & {
  id: string; guide: () => void; play?: () => void; market?: () => void; shootout?: () => void; react: (right: boolean) => void
}) {
  const [feedback, setFeedback] = useState<{ result: Outcome; phrase: number; text: string; taskId: string; spoken?: Promise<Played> } | null>(null)
  const [practice, setPractice] = useState<number>()
  const [show, setShow] = useState(!s.done.length)
  const content = requireContent()
  const story = s.era === 'today' ? null : flashback(s.era)
  const resident = s.era === 'today' ? contact(id) : null
  const name = resident?.name ?? story?.voice
  const outing = resident?.outing
  const pending = question(s, id)
  const review = practiceTasks(s, id)
  const task = practice === undefined ? pending : review[practice]
  const bond = s.bonds[id] ?? 0
  const broadcast = practice === undefined && feedback?.taskId === signOff.id && feedback.result.right
  const meetAfterShow = broadcast && outing && pending?.id === outing.task.id
  const more = practice === undefined ? !!pending && !meetAfterShow : !!review[practice + 1]
  const offer = resident && practice === undefined && pendingOuting(s, resident)
  const lastStop = !story && !pending && !nextStop(s, id)
  const read = (key: number) => content.phrases.find(p => p.id === key)!
  const response = useRef<HTMLHeadingElement>(null)
  const prompt = useRef<HTMLHeadingElement>(null)
  useEffect(() => () => stop(), [])
  useLayoutEffect(() => {
    const heading = feedback ? response.current : prompt.current
    const panel = heading?.closest('dialog')
    if (panel) panel.scrollTop = 0
    heading?.focus({ preventScroll: true })
  }, [feedback, practice])
  function select(phrase: number) {
    if (!task || feedback) return
    const spoken = s.readAloud === false ? undefined : playContent('phrase', String(phrase))
    if (!spoken) stop()
    const result = practice === undefined ? answer(s, id, phrase) : rehearse(s, id, practice, phrase)
    react(result.right)
    const date = outing && task.id === outing.task.id && s.invitations?.[id] === 'date'
    const earned = result.state.bonds[id] ?? 0
    const needsPractice = resident && earned < friendBond && pendingOuting(result.state, resident)
    const reply = needsPractice ? 'Let’s get to know each other a bit better first. We can practice together.'
      : date && earned >= dateBond ? outing.dateReply : task.reply
    setFeedback({ phrase, result, spoken, taskId: task.id, text: result.right ? reply : task.tip })
    save(result.right && practice === undefined ? afterReply(result.state, id) : result.state, result.fidel)
  }
  const status = resident ? relationship(s, resident) : bondLabel(bond)

  function arrange(plan: Invitation) {
    if (!resident) return
    save(invite(s, resident, plan))
    close()
  }

  function advance() {
    stop()
    if (feedback?.result.right) {
      setShow(false)
      if (practice !== undefined) setPractice(more ? practice + 1 : undefined)
    }
    setFeedback(null)
  }
  const restart = () => {
    stop()
    setShow(false)
    setPractice(0)
    setFeedback(null)
  }
  const reward = broadcast || !!offer
  const said = feedback && <div class="ride-said">
    <span><strong lang="am">{read(feedback.phrase).amharic}</strong>
      <small>{read(feedback.phrase).transliteration} · {read(feedback.phrase).english}</small></span>
    <Listen id={feedback.phrase} spoken={feedback.spoken} />
  </div>
  const reunion = offer && bond < friendBond
    ? 'I’m glad you stopped by. Let’s try a few more phrases together.'
    : offer ? offer.invitation : resident?.reunion
  return <Panel label={'Talking to ' + name} close={close}>
    <div class="ride-speaker">
      <img width="76" height="76" alt="" src={portrait(id)} />
      <div>
        <div class="ride-eyebrow">{resident?.role ?? story?.role}</div>
        <h2>{name}</h2>
        <div class="ride-bond"><Symbol name="heart" /> {status}
          <span role="img" aria-label={'Bond ' + bond}>{Array.from({ length: 6 }, (_, n) =>
            <i key={n} class={n < bond ? 'filled' : ''} />)}</span>
        </div>
      </div>
    </div>
    {feedback ? <>
      <h3 ref={response} tabIndex={-1}>{broadcast ? 'Echoes of Addis · On air' : feedback.result.right ? 'That works!' : 'Try a different phrase'}</h3>
      {!reward && said}
      <p>{feedback.result.right ? '“' + feedback.text + '”' : feedback.text}</p>
      <Changes result={feedback.result} />
      {broadcast && <p>New trip to Gondar! Find <b>Stone by stone</b> near Legehar.</p>}
      {broadcast && <button class="ride-link" onClick={() => { save({ ...s, evening: true }); close() }}>
        <Symbol name="moon" /> Evening ride unlocked · Try it now
      </button>}
      <div class="ride-actions">
        {!feedback.result.right || more || practice !== undefined
          ? <button class="ride-primary" onClick={advance}>
            {!feedback.result.right ? 'Try again' : more ? 'Keep talking' : 'Finish practice'} <Symbol name="arrow" />
          </button>
          : offer ? <button class="ride-primary" onClick={advance}>Make plans <Symbol name="arrow" /></button>
          : <button class="ride-primary" onClick={guide}>
              {story ? 'Find the event' : meetAfterShow ? 'Go for coffee' : lastStop ? 'Try a radio relay' : 'Next stop'} <Symbol name="compass" />
            </button>}
        <button class="ride-secondary" onClick={close}>Back to {story ? story.place : 'Addis'}</button>
      </div>
      {broadcast && <div class="ride-final">
        {memories.map(m => <span key={m.id}><img src={portrait(m.id)} alt={m.voice} />
          <b>{m.place}</b>{m.date.slice(-4)}</span>)}
      </div>}
      {reward && said}
    </> : task ? <>
      {practice === undefined && task.id === signOff.id && <div class="ride-eyebrow"><Symbol name="radio" /> Live from Addis · Final broadcast</div>}
      {practice !== undefined && <p class="ride-note">Practice {practice + 1} of {review.length} · Only your bond changes.</p>}
      <p class="ride-quote">“{task.line}”</p>
      <h3 ref={prompt} tabIndex={-1}>{task.goal}</h3>
      {!show && practice === undefined && <p class="ride-note ride-cue">{task.tip}</p>}
      <div class="ride-answers">
        {task.options.map(key => {
          const phrase = read(key)
          return <div class="ride-choice" key={key}>
            <button onClick={() => select(key)}>
              <strong lang="am">{phrase.amharic}</strong>
              <small>{phrase.transliteration}</small>
              {show && <span>{phrase.english}{task.options.some(other => other !== key && read(other).english === phrase.english)
                && phrase.notes ? ' · ' + phrase.notes : ''}</span>}
            </button>
            <Listen id={key} />
          </div>
        })}
      </div>
      <div class="ride-subrow">
        <button class="ride-link" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide English' : 'Show English'}</button>
        <small>Generated pronunciation</small>
      </div>
    </> : <>
      <p class="ride-quote">“{resident ? reunion : s.done.includes(id) ? 'Listen. Your broadcast is coming through now.' : story?.task.reply}”</p>
      {!offer && <button class="ride-primary" onClick={guide}>
        {story ? 'Continue' : lastStop ? 'Try a radio relay' : 'Find another stop'} <Symbol name="arrow" />
      </button>}
    </>}
    {resident && offer && !feedback && <section class="ride-entry">
      <div class="ride-eyebrow">{offer.place} · Bond {bond}</div>
      <h3 ref={prompt} tabIndex={-1}>{offer.activity}</h3>
      {canInvite(s, resident) ? <>
        <p class="ride-note">Choose once for this outing. {name}’s pin will move to {offer.place}.</p>
        {bond < dateBond && <p class="ride-note">Practice first to unlock a date at bond {dateBond}.</p>}
        <div class="ride-actions">
          <button class="ride-secondary" onClick={() => arrange('friends')}>Go as friends</button>
          <button class="ride-primary" disabled={bond < dateBond} onClick={() => arrange('date')}>
            <Symbol name="heart" /> Make it a date
          </button>
        </div>
      </> : <p class="ride-note">Practice to reach bond {friendBond} for an outing with a friend or {dateBond} for a date.</p>}
      <button class="ride-link" onClick={guide}>Find another stop <Symbol name="arrow" /></button>
    </section>}
    {market && practice === undefined && !feedback && <div>
      <button class="ride-link" onClick={market}>Help Almaz at Worku’s stall</button>
    </div>}
    {shootout && practice === undefined && !feedback && <div>
      <button class="ride-link" onClick={shootout}>Join Nahom’s Sunday shootout</button>
    </div>}
    {play && practice === undefined && !feedback && <div><button class="ride-link" onClick={play}>
      Play gebeta with {name}
    </button></div>}
    {!!review.length && practice === undefined && <button class="ride-link" onClick={restart}>
      Practice again with {name}
    </button>}
  </Panel>
}

export function Tune({ story, travel, close }: { story: Memory; travel: () => void; close: () => void }) {
  return <Panel label={story.title} close={close}>
    <div class="ride-eyebrow"><Symbol name="radio" /> Radio archive · {story.date}</div>
    <h2>{story.title}</h2>
    <p>{story.briefing}</p>
    <p class="ride-note">Explore a dramatized scene with fictional characters. You can return to Addis at any time.</p>
    <button class="ride-primary" onClick={travel}>Travel to {story.place} <Symbol name="arrow" /></button>
    <Source story={story} />
  </Panel>
}

export function Source({ story }: { story: Pick<Memory, 'source' | 'url'> }) {
  return <a class="ride-source" target="_blank" rel="noopener noreferrer" href={story.url}>{story.source} ↗</a>
}

export function Witness({ s, close, save, watch, clue }: SceneProps & { watch: () => void; clue?: boolean }) {
  const story = allMemories.find(m => m.id === s.era)!
  const quiz = clue ? story.clue : story
  const [result, setResult] = useState<Outcome | null>(null)
  const recorded = s.done.includes(quiz.id)
  return <Panel label={quiz.title} close={close}>
    <div class="ride-eyebrow">{story.place} · {story.date}</div>
    <h2>{clue ? recorded ? 'Clue collected' : quiz.title : recorded ? 'Broadcast restored' : story.action}</h2>
    {recorded ? <>
      <p>{clue ? story.clue.finding : story.result}</p>
      {result && <Changes result={result} />}
      <button class="ride-primary" onClick={watch}>
        {clue ? <>Resume route <Symbol name="compass" /></> : <>See the moment <Symbol name="eye" /></>}
      </button>
      <Source story={clue ? story.clue.reference ?? story : story} />
    </> : result ? <>
      <p>{clue ? story.clue.hint : story.briefing}</p>
      <Changes result={result} />
      <button class="ride-primary" onClick={() => setResult(null)}>Try again</button>
    </> : <>
      {clue && <p class="ride-quote">{story.clue.hint}</p>}
      <p>{quiz.question}</p>
      <div class="ride-answers">{quiz.choices.map((option, index) =>
        <button class="ride-answer" key={option} onClick={() => {
          const outcome = clue ? investigate(s, index) : finishMemory(s, index)
          setResult(outcome)
          save(outcome.state, outcome.fidel)
        }}>{option}</button>)}</div>
    </>}
  </Panel>
}

export function Moment({ story, close, leave, repeat }: {
  story: Memory; close: () => void; leave: () => void; repeat?: () => void
}) {
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => { back.current?.focus({ preventScroll: true }) }, [])
  const caption = {
    assembly: 'African leaders adopt the OAU Charter in Addis Ababa.',
    adwa: 'A messenger carries word of Ethiopia’s victory at Adwa.',
    aksum: 'The final section of the obelisk settles into place.',
    gondar: 'Time lapse · Generations of builders add to the royal enclosure at Fasil Ghebbi.',
  }[story.id]
  return <section class="ride-moment" aria-label={story.title}>
    <div class="ride-reel">
      <span><Symbol name="radio" /> {story.place} · {story.date}</span>
      <button class="ride-circle" aria-label="Keep exploring" ref={back} onClick={close}><Symbol name="x" /></button>
    </div>
    <div class="ride-subtitles">
      <h2>{story.title}</h2>
      <p>{caption}</p>
      <div class="ride-actions">
        {repeat && <button onClick={repeat}>Play again</button>}
        <button onClick={leave}>Return to Addis <Symbol name="arrow" /></button>
      </div>
    </div>
  </section>
}
