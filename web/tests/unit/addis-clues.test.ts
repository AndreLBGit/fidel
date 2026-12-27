import { expect, it } from 'vitest'
import { historyScene } from '../../src/app/addis/atlas-history'
import { answer, begin, enter, finishMemory, investigate, leave } from '../../src/app/addis/journey'
import { limit, markers, objective, routeTo, walkable } from '../../src/app/addis/navigation'
import { makePast } from '../../src/app/addis/past'
import { allMemories, pastEvent, pastGate, pastGuide, signOff } from '../../src/app/addis/stories'

it.each(allMemories)('$place has a reachable optional clue and one discovery reward', story => {
  const rider = begin()
  if (story.id === 'gondar') rider.done.push(signOff.id)
  const start = enter(rider, story.id)
  if (start.era === 'today') throw Error('Expected a historical scene')
  const sites = markers(start)
  const clue = sites.find(p => p.kind === 'clue')!
  expect(clue.name).toBe(story.clue.title)
  expect(objective(start, sites)?.name).toBe(story.voice)
  expect(objective({ ...start, destination: clue.id }, sites)).toBe(clue)
  expect(objective({ ...start, destination: 'return' }, sites)?.kind).toBe('return')
  expect(leave({ ...start, destination: clue.id })).toEqual(rider)
  for (const scene of [makePast(story.id), historyScene(story.id)]) {
    const edge = limit(story.id)
    expect(walkable(clue, scene.blocks, edge, .66), story.id + ' clue is clear').toBe(true)
    for (const from of [pastGate, pastGuide, pastEvent]) {
      expect(routeTo(from, clue, scene.blocks, edge).at(-1)).toBe(clue)
      expect(routeTo(clue, from, scene.blocks, edge).at(-1)).toBe(from)
    }
  }
  const wrong = investigate(start, (story.clue.correct + 1) % 3)
  expect(wrong.xp).toBe(-3)
  expect(wrong.state.done).toEqual(rider.done)
  const found = investigate(wrong.state, story.clue.correct)
  expect(found).toMatchObject({ right: true, xp: 8, bond: 0, fidel: 0 })
  expect(found.state.done).toEqual([...rider.done, story.clue.id])
  expect(investigate(found.state, story.clue.correct).state).toBe(found.state)
  expect(objective(found.state, markers(found.state))?.kind).toBe('talk')
  const guided = answer(start, story.id, story.task.answer).state
  const complete = finishMemory(guided, story.correct).state
  expect(objective(complete, markers(complete))?.kind).toBe('return')
  expect(investigate(complete, story.clue.correct).xp).toBe(8)
})
