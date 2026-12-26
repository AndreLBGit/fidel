import { expect, it } from 'vitest'
import type { Phrase } from '../../src/content/types'
import { buildContent } from '../../plugins/content'
import { begin, enter, leave } from '../../src/app/addis/journey'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { markers, objective } from '../../src/app/addis/navigation'
import { residents } from '../../src/app/addis/stories'
import { currentTape, labelTape, pauseRelay, startRelay, tapeAt } from '../../src/app/addis/relay'

it('visits three different contacts and can keep earning game XP after the story', () => {
  const original = begin()
  let s = original
  const labels = new Set<number>()
  for (let run = 0; run < 24; run++) {
    const stops = new Set()
    s = startRelay(s)
    for (let n = 1; n <= 3; n++) {
      const tape = currentTape(s)!
      stops.add(tape.person.id)
      labels.add(tape.phrase)
      expect(tape.number).toBe(n)
      expect(objective(s, markers(s))).toMatchObject({ id: tape.person.id, done: false })
      const result = labelTape(s, tape.index, tape.phrase)!
      expect(result.right).toBe(true)
      s = result.state
      expect(labelTape(s, tape.index, tape.phrase)).toBeUndefined()
    }
    expect(stops.size).toBe(3)
    expect(currentTape(s)).toBeUndefined()
    expect(s.xp).toBe(original.xp + (run + 1) * 16)
    expect(s.earned).toBe((run + 1) * 16)
    expect(s.done).toEqual([])
    expect(s.bonds).toEqual({})
  }
  expect(labels).toEqual(new Set(residents.flatMap(p => p.tasks.flatMap(t => t.options))))
})

it('carries an unfinished label through pauses, travel and saves, without accepting stale answers', () => {
  const fresh = startRelay({ ...begin(), xp: 1 })
  const t = currentTape(fresh)!
  const wrong = t.choices.find(n => n !== t.phrase)!
  expect(labelTape(fresh, t.index, 0)).toBeUndefined()
  const failed = labelTape(fresh, t.index, wrong)!
  expect(failed).toMatchObject({ xp: -1, right: false, state: { xp: 0, earned: 0 } })
  expect(labelTape(failed.state, t.index, wrong)?.xp).toBe(0)
  const next = labelTape(failed.state, t.index, t.phrase)!.state
  const during = enter(next, 'adwa')
  expect(currentTape(during)).toBeUndefined()
  expect(startRelay(during)).toBe(during)
  expect(labelTape(during, 1, tapeAt(1).phrase)).toBeUndefined()
  const paused = pauseRelay(leave(during))
  expect(currentTape(paused)).toBeUndefined()
  const saved = JSON.parse(JSON.stringify({ state: paused, revision: 'a' }))
  expect(currentTape(startRelay(resumeRide(saved).ride))).toEqual(tapeAt(1))
  for (const relay of [{ delivered: -1, active: true }, { delivered: .5, active: true }, { delivered: 1, active: 1 }]) {
    expect(resumeRide({ ...saved, state: { ...paused, relay } }).failed).toBe(true)
  }
})

it('always offers three distinguishable labels, including the formal greeting', () => {
  const phrases: Phrase[] = buildContent().phrases
  for (let i = 0; i < 72; i++) {
    const t = tapeAt(i)
    expect(t.choices).toContain(t.phrase)
    const labels = t.choices.map(id => phrases.find(p => p.id === id)!)
    expect(new Set(labels.map(p => p.english + (p.notes ?? ''))).size).toBe(3)
  }
})
