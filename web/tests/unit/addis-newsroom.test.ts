import { expect, it } from 'vitest'
import { interviews, endings, routePuzzle } from '../../src/app/addis/borrowed-parts'
import { assignments, availableEndings, broadcastEdition, broadcastXP, bulletin, hasClip, microphone, newsroomPins,
  recordClip, remainingBeats, studio, validEdition, type Assignment } from '../../src/app/addis/newsroom'
import { begin, enter, fidelAward, type Journey } from '../../src/app/addis/journey'
import { judge } from '../../src/app/addis/tales'
import { recoverPending, resumeRide } from '../../src/app/addis/checkpoint'
import { dropOff, lanesBetweenCrossings, markers, nearby, objective, routeTo, walkable } from '../../src/app/addis/navigation'
import { makeCity } from '../../src/app/addis/city'
import { cityLimit } from '../../src/app/addis/city-plan'
import { cityScene } from '../../src/app/addis/atlas-city'

const at = (s: Journey, beat: Assignment): Journey => ({
  ...s, follow: microphone(beat, false).id, pose: dropOff(beat.at),
})

function orders(places: Assignment[]): Assignment[][] {
  return places.length ? places.flatMap(beat => orders(places.filter(p => p !== beat)).map(rest => [beat, ...rest])) : [[]]
}

it('lets a new rider reach four different endings in every visiting order', () => {
  const paths = orders(assignments)
  expect(paths).toHaveLength(24)
  for (const visits of paths) {
    const heard = new Set<string>()
    for (let choices = 0; choices < 16; choices++) {
      let state: Journey = begin()
      let callbacks = 0
      for (const [i, beat] of visits.entries()) {
        const scene = interviews[beat.id]
        if (scene.intro(hasClip(state.edition?.clips ?? [])) !== scene.intro(hasClip([]))) callbacks++
        state = recordClip(at(state, beat), beat, scene.options[(choices >> i) & 1]!.id)
      }
      expect(callbacks).toBeGreaterThan(0)
      expect(callbacks).toBeLessThan(4)
      const clips = state.edition!.clips
      expect(bulletin(clips).map(r => r.beat)).toEqual(visits)
      expect(remainingBeats(clips)).toEqual([])
      expect(objective(state, markers(state))).toEqual(studio)
      const cuts = availableEndings(clips)
      expect(cuts).toHaveLength(3)
      const inStudio = { ...state, pose: dropOff(studio) }
      expect(broadcastEdition(state, cuts[0]!.id)).toBe(state)
      for (const cut of cuts) {
        heard.add(cut.id)
        const complete = broadcastEdition(inStudio, cut.id)
        expect(complete.xp).toBe(10 + broadcastXP)
        expect(fidelAward(complete.done.at(-1)!)).toBe(0)
        expect(complete.edition?.reels[cut.id]).toEqual(clips)
        expect(broadcastEdition(complete, cut.id)).toBe(complete)
        expect(validEdition(complete.edition)).toBe(true)
      }
    }
    expect(heard.size).toBe(endings.length)
  }
})

it('requires the right source for a third option and keeps the first edit', () => {
  const actions = ['trial-tram', 'shift-highland', 'field-union']
  let s: Journey = { ...begin(), done: actions, tales: { runs: {}, kept: ['clock-wound'] } }
  for (const beat of assignments) {
    const option = interviews[beat.id].options[2]!
    const fresh = at(begin(), beat)
    expect(recordClip(fresh, beat, option.id)).toBe(fresh)
    const here = at(s, beat)
    const far = { ...here, pose: begin().pose }
    expect(recordClip(far, beat, option.id)).toBe(far)
    expect(recordClip(enter(here, 'adwa'), beat, option.id).edition).toEqual(s.edition)
    s = recordClip(here, beat, option.id)
    expect(s.edition?.clips).toContain(option.id)
    const back = at(s, beat)
    expect(recordClip(back, beat, interviews[beat.id].options[0]!.id)).toBe(back)
    expect(resumeRide({ state: s, revision: 'edit' }).ride).toEqual(s)
  }
  expect(judge(routePuzzle, [1, 3, 0, 2]).right).toBe(true)
  expect(judge(routePuzzle, [0, 1, 2, 3]).right).toBe(false)
  const finale = { ...s, pose: dropOff(studio) }
  expect(broadcastEdition(finale, 'on-loan')).toBe(finale)
  const aired = broadcastEdition(finale, 'saturday-step')
  const next = { ...aired, follow: studio.id, edition: { clips: s.edition!.clips, reels: aired.edition!.reels } }
  const replay = broadcastEdition(next, 'come-in')
  expect(replay.earned).toEqual(broadcastXP)
  expect(Object.keys(replay.edition!.reels)).toEqual(['saturday-step', 'come-in'])
  expect(recoverPending(null, { state: finale, revision: 'desk' }, { profile: null, bases: ['desk'],
    ride: { state: aired, revision: 'live' } })?.reward).toBe(0)
})

it('rejects broken tapes instead of silently overwriting the save', () => {
  for (const edition of [{ clips: ['handle-home', 'handle-stays'], reels: {} }, { clips: ['bad'], reels: {} },
    { clips: [], reels: { 'come-in': [] } }, { clips: [], reels: null }, 'draft']) {
    expect(resumeRide({ state: { ...begin(), edition }, revision: 'desk' }).failed).toBe(true)
  }
})

it('keeps the five report stops accessible in both views, including after a reload', () => {
  const s = { ...begin(), follow: studio.id, edition: { clips: ['handle-stays', 'wool-hidden', 'bell-rings', 'hook-stays'], reels: {} } }
  const pins = newsroomPins(s)
  expect(pins).toHaveLength(5)
  for (const { blocks } of [makeCity(), cityScene()]) {
    const lanes = blocks.concat(lanesBetweenCrossings)
    for (const p of pins) {
      const pose = dropOff(p)
      const ride = { ...s, pose, follow: p.id }
      expect(nearby(pose, markers(ride))?.id).toBe(p.id)
      expect(walkable(pose, lanes, cityLimit, .66)).toBe(true)
      expect(resumeRide({ state: ride, revision: 'live' }).ride).toEqual(ride)
      for (const goal of pins) if (p !== goal) expect(routeTo(pose, goal, lanes, cityLimit).at(-1)).toBe(goal)
    }
  }
})
