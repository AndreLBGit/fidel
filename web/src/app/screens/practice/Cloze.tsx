import { useState } from 'preact/hooks'
import type { SentenceExercise } from '../../../content/types'
import { wordClip } from '../../audio'
import { usePracticeRound } from '../../practiceRound'
import { requireContent } from '../../store'
import { Bar, PlayButton, Result, shuffle, TopBar } from '../../ui'

interface Question {
  exercise: SentenceExercise
  blank: number
  answer: string
  options: { amharic: string; transliteration: string }[]
}

/** ClozeViewModel.makeQuestion: blank the middle token, offer up to 4 options. */
export function makeQuestion(exercise: SentenceExercise): Question | null {
  const tokens = exercise.amharicTokens
  if (tokens.length < 2) return null
  const blank = Math.floor(tokens.length / 2)
  const answer = tokens[blank]!
  const options = [{ amharic: answer.amharic, transliteration: answer.transliteration }]
  const add = (o: { amharic: string; transliteration: string }) => {
    if (options.length < 4 && !options.some((x) => x.amharic === o.amharic)) options.push(o)
  }
  exercise.amharicDistractors.forEach(add)
  if (options.length < 2) tokens.filter((t) => t.amharic !== answer.amharic).forEach(add)
  return { exercise, blank, answer: answer.amharic, options: shuffle(options) }
}

export function Cloze() {
  const content = requireContent()
  const round = usePracticeRound(
    () => shuffle(content.sentenceExercises.filter((e) => e.amharicTokens.length >= 2)).slice(0, 8).map(makeQuestion).filter((q): q is Question => !!q),
  )
  const [chosen, setChosen] = useState<string | null>(null)

  const restart = () => { round.restart(); setChosen(null) }
  const q = round.current
  if (!q) {
    return (
      <div class="stack">
        <TopBar title="Fill the Blank" />
        <Result title="Nicely done" detail={`${round.score} of ${round.total} correct`} xp={round.xp} onAgain={restart} />
      </div>
    )
  }
  const correct = chosen !== null && chosen === q.answer
  const choose = (amharic: string) => {
    if (chosen !== null) return
    setChosen(amharic)
    round.record(amharic === q.answer)
  }
  const next = () => {
    round.advance()
    setChosen(null)
  }

  return (
    <div class="stack">
      <TopBar title="Fill the Blank"><span class="chip">{round.index + 1}/{round.total}</span></TopBar>
      <Bar value={round.progress} label="Progress" />
      <div class="card stack">
        <p class="secondary" style={{ margin: 0 }}>{q.exercise.english}</p>
        <p class="amharic-lg" lang="am" style={{ margin: 0 }}>
          {q.exercise.amharicTokens.map((t, i) => (i === q.blank
            ? <span key={i} style={{ borderBottom: '3px solid var(--terracotta)', padding: '0 12px' }}>{chosen ?? '   '}</span>
            : <span key={i}>{t.amharic}</span>)).reduce<preact.ComponentChild[]>((acc, el, i) => (i ? [...acc, ' ', el] : [el]), [])}
        </p>
      </div>
      <div class="options">
        {q.options.map((o) => (
          <button key={o.amharic} class="list-item option" disabled={chosen !== null}
            onClick={() => choose(o.amharic)}
            data-state={chosen !== null && o.amharic === q.answer ? 'correct' : chosen === o.amharic ? 'wrong' : undefined}>
            <span class="grow"><span class="amharic-md" lang="am">{o.amharic}</span><br /><span class="translit">{o.transliteration}</span></span>
          </button>
        ))}
      </div>
      {chosen !== null && (
        <>
          <div class={`feedback ${correct ? 'good' : 'bad'}`} role="status">
            <div class="spread">
              <span>{correct ? 'Correct!' : 'Not quite.'} <span lang="am" class="am">{q.exercise.amharic}</span></span>
              <PlayButton path={wordClip(q.answer)} label="Play the missing word" />
            </div>
            <div class="translit">{q.exercise.transliteration}</div>
          </div>
          <button class="btn primary block" onClick={next}>{round.isLast ? 'See results' : 'Next'}</button>
        </>
      )}
    </div>
  )
}
