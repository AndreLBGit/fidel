import { useMemo, useRef, useState } from 'preact/hooks'
import { actions } from './store'

const practiceXPPerCorrect = 10

interface PracticeRound<Q> {
  readonly current: Q | undefined
  readonly index: number
  readonly total: number
  readonly score: number
  readonly xp: number
  readonly progress: number
  readonly isLast: boolean
  record: (correct: boolean) => void
  advance: () => Q | undefined
  restart: () => void
}

export function usePracticeRound<Q>(
  build: () => readonly Q[],
  deps: readonly unknown[] = [],
): PracticeRound<Q> {
  const [round, setRound] = useState(0)
  const questions = useMemo(build, [round, ...deps])
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const awardedRound = useRef(-1)

  const total = questions.length
  const current = questions[index]
  const isLast = index === total - 1
  const xp = score * practiceXPPerCorrect
  const progress = total > 0 ? index / total : 0

  const record = (correct: boolean) => {
    if (correct) setScore(score + 1)
  }

  const advance = () => {
    if (index >= total) return undefined
    if (isLast && xp > 0 && awardedRound.current !== round) {
      awardedRound.current = round
      actions.addXP(xp)
    }
    setIndex(index + 1)
    return questions[index + 1]
  }

  const restart = () => {
    setRound((r) => r + 1)
    setIndex(0)
    setScore(0)
  }

  return { current, index, total, score, xp, progress, isLast, record, advance, restart }
}
