import { describe, expect, it } from 'vitest'
import { buildContent } from '../../plugins/content'
import { recoverPending, resumeRide } from '../../src/app/addis/checkpoint'
import { answer, begin, enter, leave, level, type Journey } from '../../src/app/addis/journey'
import { markers, objective } from '../../src/app/addis/navigation'
import { currentTape, labelTape, startRelay } from '../../src/app/addis/relay'
import { gamePhrases, residents } from '../../src/app/addis/stories'
import {
  choicesIn, judge, openTale, pauseTale, pickChoice, progress, rattleCargo, replayRun, sceneAt, tales, tell, trackedTale,
  type Errand, type Tale,
} from '../../src/app/addis/tales'

const story = (id: string) => tales.find(tale => tale.id === id)!
const stops = (s: Journey, id: string) => progress(s, story(id)).leads.map(lead => lead.at)
const reload = (s: Journey) => resumeRide(JSON.parse(JSON.stringify({ revision: 'saved', state: s })))

function play(s: Journey, id: string, picks: string[]) {
  return picks.reduce((state, choice) => {
    const result = pickChoice(state, id, choice)
    expect(result, id + ' cannot reach ' + choice).toBeDefined()
    return result!.state
  }, s)
}
const read = (id: string, picks: string[]) => {
  const before = play(openTale(begin(), id), id, picks.slice(0, -1))
  return pickChoice(before, id, picks.at(-1)!)!.reply
}

function everyTelling(tale: Tale) {
  const seen = new Map<string, ReturnType<typeof replayRun>>()
  const queue: string[][] = [[]]
  for (const run of queue) {
    const key = [...run].sort().join()
    if (seen.has(key)) continue
    const now = replayRun(tale, run)
    expect(now.picks).toEqual(run)
    seen.set(key, now)
    for (const scene of now.leads) for (const choice of choicesIn(scene, now.has)) queue.push([...run, choice.id])
    if (tale.cargo && !now.ending && !now.has(tale.cargo.broken) && tale.cargo.open(now.has)) queue.push([...run, tale.cargo.broken])
  }
  return [...seen.values()]
}

const attempts = (errand: Errand): number[][] => {
  switch (errand.kind) {
    case 'weigh': return Array.from({ length: 2 ** errand.weights.length }, (_, mask) =>
      errand.weights.flatMap((_, i) => mask & 1 << i ? [i] : []))
    case 'order': {
      const orders = (left: number[]): number[][] => left.length ? left.flatMap(i => orders(left.filter(n => n !== i)).map(rest => [i, ...rest])) : [[]]
      return orders(errand.cards.map((_, i) => i))
    }
    case 'speed': case 'clock': return Array.from({ length: errand.to - errand.from + 1 }, (_, i) => [errand.from + i])
    case 'say': case 'hear': return errand.options.map(id => [id])
    case 'find': return errand.options.map((_, i) => [i])
  }
}

describe.each(tales)('$title', tale => {
  const tellings = everyTelling(tale)

  it('always has somewhere to go until it ends, and never sends two scenes to one person', () => {
    for (const { picks, leads, ending } of tellings) {
      expect(leads.length > 0, picks.join()).toBe(!ending)
      expect(new Set(leads.map(lead => lead.at)).size, picks.join()).toBe(leads.length)
    }
  })

  it('can reach every choice, every scene change and every ending', () => {
    const reached = new Set(tellings.flatMap(({ picks }) => picks))
    expect(tale.scenes.flatMap(scene => scene.choices.map(choice => choice.id)).filter(id => !reached.has(id))).toEqual([])
    expect(new Set(tellings.flatMap(({ ending }) => ending?.id ?? []))).toEqual(new Set(tale.endings.map(end => end.id)))
  })

  it('keeps each line short enough for a phone and leaves no gaps in the script', () => {
    const lines = new Set<string>()
    for (const { has, leads } of tellings) for (const scene of leads) {
      const options = choicesIn(scene, has)
      expect(options.length).toBeGreaterThan(0)
      expect(options.length).toBeLessThanOrEqual(3)
      expect(scene.action.length).toBeLessThanOrEqual(28)
      const spoken = [tell(scene.intro, has), ...(scene.errand ? [tell(scene.after!, has)] : [])]
      for (const choice of options) {
        expect(tell(choice.label, has).length).toBeLessThanOrEqual(56)
        spoken.push(tell(choice.reply, has))
      }
      for (const text of spoken) lines.add(text)
    }
    for (const text of lines) {
      expect(text.length, text).toBeLessThanOrEqual(480)
      expect(text).not.toMatch(/undefined|\[object|—|--|["']| {2}/)
      expect(text.split('“').length, text).toBe(text.split('”').length)
    }
  })

  it('has errands with a findable answer and a useful hint for each miss', () => {
    for (const { errand } of tale.scenes) {
      if (!errand) continue
      const verdicts = attempts(errand).map(attempt => ({ attempt, ...judge(errand, attempt) }))
      expect(verdicts.some(v => v.right), errand.goal).toBe(true)
      for (const { attempt, right, note } of verdicts) {
        if (attempt.length) expect(!!note, errand.goal + ' ' + attempt.join()).toBe(!right)
      }
      expect(judge(errand, []).right).toBe(false)
    }
  })

  it('stops at neighbors who are already on the map', () => {
    const s = openTale(begin(), tale.id)
    for (const scene of tale.scenes) expect(residents.map(r => r.id)).toContain(scene.at)
    const places = (state: Journey) => markers(state).map(({ id, x, z }) => ({ id, x, z }))
    expect(places(s)).toEqual(places(begin()))
    expect(objective(s, markers(s))).toMatchObject({ id: tale.scenes[0]!.at, label: tale.scenes[0]!.action, done: false })
  })
})

describe('Choices in the blue notebook', () => {
  it('opens three leads at once and lets the rider take any one of them', () => {
    const s = play(openTale(begin(), 'notebook'), 'notebook', ['tied'])
    expect(new Set(stops(s, 'notebook'))).toEqual(new Set(['almaz', 'eli', 'hana']))
    for (const clue of ['hummed', 'printed', 'described']) {
      const next = play(s, 'notebook', [clue])
      expect(next.follow).toBe('dawit')
      expect(stops(next, 'notebook')).toHaveLength(3)
    }
  })

  it('remembers whether the rider looked inside', () => {
    const replies = (start: string, lily: string) => {
      const s = play(openTale(begin(), 'notebook'), 'notebook', [start, 'hummed', 'safe', lily])
      const { scene } = sceneAt(s, 'saba')!
      return choicesIn(scene, progress(s, story('notebook')).has).map(choice => choice.id)
    }
    expect(replies('tied', 'covered')).toEqual(['sealed', 'tempted'])
    expect(replies('opened', 'covered')).toEqual(['honest', 'denied'])
    expect(replies('tied', 'told')).toEqual(['honest', 'denied'])
    expect(read('notebook', ['opened', 'hummed', 'safe', 'covered', 'denied'])).toContain('This has two.')
    expect(read('notebook', ['opened', 'quoted', 'safe', 'covered', 'denied'])).toContain('on the radio')
    expect(read('notebook', ['opened', 'quoted', 'safe', 'told', 'denied'])).toContain('her sister called')
  })

  it('closes the performance after a lie, and opens it again after an apology', () => {
    const lied = play(openTale(begin(), 'notebook'), 'notebook', ['opened', 'hummed', 'safe', 'told', 'denied'])
    expect(stops(lied, 'notebook')).toEqual(['almaz', 'nahom'])
    expect(pickChoice(lied, 'notebook', 'beside')).toBeUndefined()
    expect(pickChoice(lied, 'notebook', 'over')!.ending?.id).toBe('returned')
    const mended = play(lied, 'notebook', ['mended'])
    expect(stops(mended, 'notebook')).toEqual(['rahel', 'nahom', 'lily'])
    expect(pickChoice(mended, 'notebook', 'over')).toBeUndefined()
  })

  it('offers the stages that the rider’s earlier choices made possible', () => {
    const stages = (picks: string[]) => stops(play(openTale(begin(), 'notebook'), 'notebook', picks), 'notebook')
    expect(stages(['tied', 'hummed', 'safe', 'covered', 'sealed'])).toEqual(['rahel', 'nahom'])
    expect(stages(['tied', 'described', 'safe', 'covered', 'sealed'])).toEqual(['rahel', 'nahom', 'hana'])
    expect(stages(['tied', 'printed', 'pressed', 'covered', 'sealed'])).toEqual(['rahel', 'nahom', 'dawit'])
    expect(stages(['opened', 'quoted', 'pressed', 'told', 'honest'])).toEqual(['rahel', 'nahom', 'hana', 'dawit', 'lily'])
  })

  it('sings the last line the rider saved, or hums it if the page was skipped', () => {
    const road = ['tied', 'hummed', 'safe', 'covered', 'sealed']
    expect(read('notebook', [...road, 'beside'])).toContain('She hums the last line')
    expect(read('notebook', [...road, 'burn', 'beside'])).toContain('let it burn')
    expect(read('notebook', [...road, 'window', 'doorway'])).toContain('Leave the window open')
  })
})

describe('Keeping a story', () => {
  it('can be started on the first day, dropped for another lead, paused and picked up after a reload', () => {
    const fresh = begin()
    expect(trackedTale(fresh)).toBeUndefined()
    let s = play(openTale(fresh, 'notebook'), 'notebook', ['tied', 'hummed'])
    s = play(openTale(s, 'frame'), 'frame', ['noted'])
    expect(sceneAt(s, 'dawit')?.scene.id).toBe('tape')
    s = pauseTale(s)
    expect(s.follow).toBeNull()
    expect(sceneAt(s, 'dawit')).toBeUndefined()
    expect(objective(s, markers(s))?.id).toBe('hana')
    const saved = reload(s)
    expect(saved).toEqual({ ride: s, revision: 'saved' })
    const back = openTale(saved.ride, 'notebook')
    expect(progress(back, story('notebook')).picks).toEqual(['tied', 'hummed'])
    expect(sceneAt(back, 'dawit')?.scene.id).toBe('half')
    expect(progress(back, story('frame')).picks).toEqual(['noted'])
  })

  it('leaves a pin the rider chose for something else when the story is paused', () => {
    const s = { ...openTale(begin(), 'notebook'), follow: 'adwa' }
    expect(pauseTale(s).follow).toBe('adwa')
  })

  it('pays each ending once in game XP and never touches lessons, replies or friendships', () => {
    const first = answer(begin(), 'hana', 1).state
    const road = ['tied', 'hummed', 'safe', 'covered', 'sealed']
    let s = play(openTale(first, 'notebook'), 'notebook', road)
    expect(s.xp).toBe(first.xp)
    const end = pickChoice(s, 'notebook', 'beside')!
    expect(end).toMatchObject({ xp: 24, ending: { id: 'last-run' }, leads: [] })
    s = end.state
    expect(s).toMatchObject({ xp: first.xp + 24, earned: first.earned + 24, follow: null, done: first.done, bonds: first.bonds })
    expect(level(s)).toBe(1)
    expect(trackedTale(s)).toBeUndefined()
    expect(pickChoice(s, 'notebook', 'beside')).toBeUndefined()

    const again = pickChoice(play(openTale(s, 'notebook'), 'notebook', road), 'notebook', 'doorway')!
    expect(again).toMatchObject({ xp: 0, ending: { id: 'last-run' } })
    expect(again.state).toMatchObject({ xp: s.xp, earned: s.earned, tales: { kept: ['last-run'] } })

    const other = pickChoice(play(openTale(again.state, 'notebook'), 'notebook', ['tied', 'described', ...road.slice(2)]), 'notebook', 'named')!
    expect(other).toMatchObject({ xp: 24, ending: { id: 'on-air' } })
    expect(other.state.tales?.kept).toEqual(['last-run', 'on-air'])
    expect(resumeRide({ revision: 'a', state: other.state }).failed).toBeUndefined()
  })

  it('ignores a choice from a scene that has already moved on', () => {
    const s = play(openTale(begin(), 'notebook'), 'notebook', ['tied'])
    for (const stale of ['tied', 'opened', 'told', 'quoted', 'nonsense']) expect(pickChoice(s, 'notebook', stale)).toBeUndefined()
    expect(pickChoice(s, 'cups', 'gentle')).toBeUndefined()
    expect(pickChoice(pauseTale(s), 'notebook', 'hummed')).toBeUndefined()
  })

  it('waits in Addis during a trip to the past', () => {
    const s = openTale(begin(), 'seat')
    const away = enter(s, 'adwa')
    expect(sceneAt(away, 'nahom')).toBeUndefined()
    expect(openTale(away, 'cups')).toBe(away)
    expect(pickChoice(away, 'seat', 'owned')).toBeUndefined()
    expect(sceneAt(leave(away), 'nahom')?.scene.id).toBe('news')
  })

  it('makes room for a radio relay and returns when the relay ends', () => {
    let s = startRelay(openTale(begin(), 'seat'))
    expect(currentTape(s)?.person.id).toBe('nahom')
    expect(sceneAt(s, 'nahom')).toBeUndefined()
    expect(markers(s).find(site => site.id === 'nahom')?.label).toBe('Play Nahom’s tape')
    const opened = openTale(s, 'cups')
    expect(opened).toMatchObject({ follow: 'lily', relay: { active: false, delivered: 0 } })
    for (let n = 0; n < 3; n++) s = labelTape(s, currentTape(s)!.index, currentTape(s)!.phrase)!.state
    expect(sceneAt(s, 'nahom')?.tale.id).toBe('seat')
  })

  it('breaks a cup on the minibus once, only while the box is on board', () => {
    const start = play(openTale(begin(), 'cups'), 'cups', ['gentle'])
    expect(rattleCargo(start)).toBeUndefined()
    const loaded = play(start, 'cups', ['boxed'])
    const jolted = rattleCargo(loaded)!.state
    expect(rattleCargo(jolted)).toBeUndefined()
    expect(rattleCargo(pauseTale(loaded))).toBeUndefined()
    const home = (s: Journey) => {
      const ready = play(s, 'cups', ['counted', 'taken'])
      return pickChoice(ready, 'cups', 'thirty-out')!.reply
    }
    expect(home(loaded)).toMatch(/^Thirty cups/)
    expect(home(jolted)).toMatch(/^Twenty-nine cups/)
    expect(resumeRide({ revision: 'a', state: jolted }).ride).toEqual(jolted)
  })

  it('opens older rides unchanged and refuses a damaged story log', () => {
    const old = answer(begin(), 'hana', 1).state
    expect(old).not.toHaveProperty('tales')
    expect(reload(old)).toEqual({ ride: old, revision: 'saved' })
    for (const log of [null, [], {}, { runs: {}, kept: 'all' }, { runs: [], kept: [] }, { runs: { cups: [1] }, kept: [] },
      { runs: { cups: 'gentle' }, kept: [] }, { runs: {}, kept: [], tracked: 3 }]) {
      expect(resumeRide({ revision: 'a', state: { ...old, tales: log } }).failed, JSON.stringify(log)).toBe(true)
    }
  })

  it('goes back to the last scene that still fits when a later version changes the story', () => {
    const s = { ...begin(), tales: { runs: { notebook: ['tied', 'renamed', 'safe'], 'a-new-story': ['x'] }, kept: ['last-run', 'unknown'], tracked: 'notebook' } }
    const { ride, failed } = resumeRide({ revision: 'a', state: s })
    expect(failed).toBeUndefined()
    expect(stops(ride, 'notebook')).toEqual(['almaz', 'eli', 'hana'])
    const next = pickChoice(ride, 'notebook', 'hummed')!.state
    expect(next.tales).toEqual({ runs: { notebook: ['tied', 'hummed'], 'a-new-story': ['x'] }, kept: ['last-run', 'unknown'], tracked: 'notebook' })
    expect(trackedTale({ ...ride, tales: { ...ride.tales!, tracked: 'a-new-story' } })).toBeUndefined()
  })

  it('recovers an interrupted choice without a course reward', () => {
    const before = openTale(begin(), 'seat')
    const after = pickChoice(before, 'seat', 'owned')!.state
    const pending = { profile: null, bases: ['one'], ride: { revision: 'two', state: after } }
    expect(recoverPending(null, { revision: 'one', state: before }, pending)).toEqual({
      previous: 'one', reward: 0, ride: { revision: 'two', state: after },
    })
  })
})

it('speaks only phrases that the game already ships with pronunciation', () => {
  const content = buildContent()
  const spoken = tales.flatMap(tale => tale.scenes.flatMap(({ errand }) =>
    errand?.kind === 'say' || errand?.kind === 'hear' ? [errand] : []))
  expect(spoken.length).toBeGreaterThan(0)
  for (const errand of spoken) {
    expect(errand.options).toContain(errand.answer)
    for (const id of errand.options) {
      expect(gamePhrases).toContain(id)
      expect(content.audio['phrase:' + id]).toBeTruthy()
    }
    const hinted = errand.hint.match(/[\u1200-\u137f]+/)![0]
    expect(content.phrases.find((p: { id: number }) => p.id === errand.answer).amharic).toContain(hinted)
  }
})

it('uses one name for each story, choice and keepsake', () => {
  const unique = (ids: string[]) => expect(new Set(ids).size).toBe(ids.length)
  unique(tales.map(tale => tale.id))
  unique(tales.flatMap(tale => tale.endings.map(end => end.id)))
  for (const tale of tales) {
    unique(tale.scenes.map(scene => scene.id))
    unique([...tale.scenes.flatMap(scene => scene.choices.map(choice => choice.id)), ...tale.cargo ? [tale.cargo.broken] : []])
    for (const scene of tale.scenes) for (const id of Object.keys(scene.cameos ?? {})) {
      expect(tales.some(other => other !== tale && other.endings.some(end => end.id === id)), id).toBe(true)
    }
  }
})
