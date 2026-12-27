import { useState } from 'preact/hooks'
import type { SentenceExercise } from '../../../content/types'
import { wordClip } from '../../audio'
import { usePracticeRound } from '../../practiceRound'
import { requireContent } from '../../store'
import { Bar, PlayButton, Result, shuffle, TopBar } from '../../ui'

interface Tile { key: string; text: string; translit?: string }
interface Question { exercise: SentenceExercise; toAmharic: boolean; answer: string[]; bank: Tile[] }

/** WordOrderViewModel.makeQuestion: alternate English→Amharic and Amharic→English. */
function makeQuestion(exercise: SentenceExercise, toAmharic: boolean): Question {
  const tiles = toAmharic
    ? [...exercise.amharicTokens, ...exercise.amharicDistractors].map((t, i) => ({ key: `${i}`, text: t.amharic, translit: t.transliteration }))
    : [...exercise.englishTokens, ...exercise.englishDistractors].map((t, i) => ({ key: `${i}`, text: t }))
  return { exercise, toAmharic, answer: toAmharic ? exercise.amharicTokens.map((t) => t.amharic) : exercise.englishTokens, bank: shuffle(tiles) }
}
const norm = (s: string) => s.trim().toLowerCase()

export function WordOrder() {
  const content = requireContent()
  const round = usePracticeRound(
    () => shuffle(content.sentenceExercises).slice(0, 8).map((e, i) => makeQuestion(e, i % 2 === 0)),
  )
  const [placed, setPlaced] = useState<Tile[]>([])
  const [checked, setChecked] = useState<boolean | null>(null)

  const restart = () => { round.restart(); setPlaced([]); setChecked(null) }
  const q = round.current
  if (!q) {
    return (
      <div class="stack">
        <TopBar title="Word Order" />
        <Result title="Sentences built" detail={`${round.score} of ${round.total} correct`} xp={round.xp} onAgain={restart} />
      </div>
    )
  }
  const bank = q.bank.filter((t) => !placed.includes(t))
  const check = () => {
    const ok = placed.map((t) => norm(t.text)).join(' ') === q.answer.map(norm).join(' ')
    setChecked(ok)
    round.record(ok)
  }
  const next = () => {
    round.advance()
    setPlaced([]); setChecked(null)
  }
  const tileStyle = q.toAmharic ? undefined : { fontFamily: 'var(--font)', fontSize: 16 }

  return (
    <div class="stack">
      <TopBar title="Word Order"><span class="chip">{round.index + 1}/{round.total}</span></TopBar>
      <Bar value={round.progress} label="Progress" />
      <div class="card stack">
        <p class="muted" style={{ margin: 0 }}>{q.toAmharic ? 'Translate into Amharic' : 'Translate into English'}</p>
        {q.toAmharic ? (
          <p style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{q.exercise.english}</p>
        ) : (
          <div class="spread">
            <div><div class="amharic-lg" lang="am">{q.exercise.amharic}</div><div class="translit">{q.exercise.transliteration}</div></div>
            <PlayButton path={wordClip(q.exercise.amharic)} />
          </div>
        )}
      </div>
      <div class="tile-bank" role="group" aria-label="Your answer" aria-live="polite">
        {placed.map((t) => (
          <button key={t.key} class="word-tile" lang={q.toAmharic ? 'am' : undefined} style={tileStyle} disabled={checked !== null}
            onClick={() => setPlaced(placed.filter((x) => x !== t))}>{t.text}{t.translit && <small class="tile-translit">{t.translit}</small>}</button>
        ))}
      </div>
      <div class="row" style={{ flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Word bank">
        {bank.map((t) => (
          <button key={t.key} class="word-tile" lang={q.toAmharic ? 'am' : undefined} style={tileStyle} disabled={checked !== null}
            onClick={() => setPlaced([...placed, t])}>{t.text}{t.translit && <small class="tile-translit">{t.translit}</small>}</button>
        ))}
      </div>
      {checked === null ? (
        <button class="btn primary block" disabled={!placed.length} onClick={check}>Check</button>
      ) : (
        <>
          <div class={`feedback ${checked ? 'good' : 'bad'}`} role="status">
            {checked ? 'Correct!' : 'Correct answer:'} <span lang={q.toAmharic ? 'am' : undefined}>{q.toAmharic ? q.exercise.amharic : q.exercise.english}</span>
          </div>
          <button class="btn primary block" onClick={next}>{round.isLast ? 'See results' : 'Next'}</button>
        </>
      )}
    </div>
  )
}
