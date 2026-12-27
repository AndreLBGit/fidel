import { describe, expect, it } from 'vitest'
import { afterReply, dropOff, markers, nextStop, objective } from '../../src/app/addis/navigation'
import { buildContent } from '../../plugins/content'
import { allMemories, gondar, residents, memories, signOff, streetLines, learnedReplies } from '../../src/app/addis/stories'
import { answer, begin, chooseRide, enter, finishMemory, invite, leave, meetup, pendingOuting, practiceTasks, question, readyToBroadcast, rehearse, relationship, upgrade } from '../../src/app/addis/journey'

describe('A ride through Addis', () => {
  it('collects only the replies the rider has used, starting with the most recent', () => {
    const answers = learnedReplies(['hello', 'hall-door', 'assembly', 'alien-id', 'hana-coffee', 'sign-off', 'gondar-gates', 'mason'])
    expect(answers.map(c => [c.name, c.task.id])).toEqual([
      ['Abel', 'mason'], ['Hana', 'sign-off'], ['Hana', 'hana-coffee'], ['Mekdes', 'hall-door'], ['Hana', 'hello'],
    ])
    expect(learnedReplies([])).toEqual([])
  })

  it('lets passersby repeat learned phrases and keeps market prices near Almaz', () => {
    const market = residents.find(r => r.id === 'almaz')!
    expect(streetLines([], market)).toEqual([])
    const done = ['price', 'coffee-date', 'sign-off', 'hospitality']
    expect(streetLines(done, market)).toEqual([74, 194])
    expect(streetLines(done, residents[0]!)).toEqual([74])
  })

  it('can lose game XP, recover, and become a friend without farming a greeting', () => {
    const rider = begin()
    const first = residents[0]!
    const prompt = first.tasks[0]!
    const miss = answer(rider, first.id, prompt.options.find(id => id !== prompt.answer)!)
    expect(miss.state.xp).toBeLessThan(rider.xp)
    expect(miss.state.bonds[first.id]).toBe(-1)
    expect(miss.fidel).toBe(0)
    const fixed = answer(miss.state, first.id, prompt.answer)
    expect(fixed.state.xp).toBeGreaterThan(miss.state.xp)
    expect(fixed.state.bonds[first.id]).toBeGreaterThan(-1)
    expect(fixed.state.done).toContain(prompt.id)
    expect(fixed.fidel).toBeGreaterThan(0)
    const retry = answer(fixed.state, first.id, prompt.answer)
    expect(retry.fidel).toBe(0)
    expect(retry.state.xp).toBeLessThanOrEqual(fixed.state.xp)
  })

  it.each(residents)('can rebuild trust with $name without earning or spending the same XP twice', person => {
    const first = person.tasks[0]!
    const miss = first.options.find(id => id !== first.answer)!
    let s = begin()
    expect(rehearse(s, person.id, 0, first.answer).state).toBe(s)
    for (let i = 0; i < 2; i++) s = answer(s, person.id, miss).state
    for (const task of person.tasks) s = answer(s, person.id, task.answer).state
    expect(s.bonds[person.id]).toBe(4)
    const before = s
    expect(rehearse(enter(s, 'adwa'), person.id, 0, first.answer).bond).toBe(0)
    expect(rehearse(s, person.id, 1, -1).state).toBe(s)
    const slip = rehearse(s, person.id, 0, miss)
    expect(slip).toMatchObject({ bond: -1, right: false, xp: 0, fidel: 0 })
    s = slip.state
    for (const [i, task] of person.tasks.entries()) {
      const repair = rehearse(s, person.id, i, task.answer)
      expect(repair).toMatchObject({ bond: 1, right: true, xp: 0, fidel: 0 })
      s = repair.state
    }
    expect(s.bonds[person.id]).toBe(6)
    expect(rehearse(s, person.id, 0, first.answer)).toMatchObject({ bond: 0, right: true, xp: 0, fidel: 0 })
    expect(s).toEqual({ ...before, bonds: { [person.id]: 6 } })
  })

  it('lets the player leave the past early and complete the scene on a later visit', () => {
    const rider = begin()
    for (const story of memories) {
      const start = enter(rider, story.id)
      expect(start.era).toBe(story.id)
      expect(leave(start).pose).toEqual(rider.pose)
      expect(finishMemory(start, story.correct).state.done).not.toContain(story.id)
      const aide = answer(start, story.id, story.task.answer)
      const miss = finishMemory(aide.state, (story.correct + 1) % 3)
      expect(miss.fidel).toBe(0)
      const restored = finishMemory(miss.state, story.correct)
      expect(restored.state.done).toContain(story.id)
      expect(restored.fidel).toBeGreaterThan(0)
      const visit = enter(leave(restored.state), story.id)
      expect(finishMemory(visit, story.correct).fidel).toBe(0)
      expect(leave(visit).pose).toEqual(rider.pose)
    }
  })

  it('only grants a motorcycle after earning it and charges once', () => {
    const rider = begin()
    expect(chooseRide(rider, 'moto').mode).toBe('bike')
    expect(upgrade(rider, 'motor').owned).not.toContain('motor')
    const earned = { ...rider, xp: 200 }
    const bought = upgrade(earned, 'motor')
    expect(bought.xp).toBeLessThan(earned.xp)
    expect(upgrade(bought, 'motor').xp).toBe(bought.xp)
    expect(chooseRide(bought, 'moto').mode).toBe('moto')
    expect(chooseRide(enter(bought, 'adwa'), 'moto').mode).toBe('walk')
  })

  it.each(residents.filter(person => person.outing))('moves $name only by mutual invitation and rewards the outing once', person => {
    const outing = person.outing!
    let s = begin()
    expect(invite(s, person, 'date')).toBe(s)
    for (const task of person.tasks) s = answer(s, person.id, task.answer).state
    const shaky = { ...s, bonds: { [person.id]: 4 } }
    expect(invite(shaky, person, 'date')).toBe(shaky)
    expect(meetup(invite(shaky, person, 'friends'), person)).toEqual(outing)
    const friends = invite(s, person, 'friends')
    expect(relationship(friends, person)).toBe('Close friends')
    expect(invite(friends, person, 'date')).toBe(friends)
    const together = invite(s, person, 'date')
    expect(relationship(together, person)).toBe('Mutual spark')
    expect(meetup(leave(enter(together, 'aksum')), person)).toEqual(outing)
    const reply = answer(together, person.id, outing.task.answer)
    expect(reply).toMatchObject({ xp: 12, fidel: 2, right: true })
    expect(meetup(reply.state, person)).toBeUndefined()
    expect(answer(reply.state, person.id, outing.task.answer)).toMatchObject({ xp: 0, fidel: 0 })
    expect(reply.state.bonds[person.id]).toBe(6)
  })

  it('keeps a deferred outing discoverable while freeing the active pin for a different stop', () => {
    for (const person of residents.filter(p => p.outing)) {
      let s = begin()
      s.follow = person.id
      for (const task of person.tasks) s = afterReply(answer(s, person.id, task.answer).state, person.id)
      expect(pendingOuting(s, person)).toBe(person.outing)
      expect(markers(s).find(p => p.id === person.id)?.done).toBe(false)
      expect(s.follow).toBeTruthy()
      expect(s.follow).not.toBe(person.id)
      s = invite(s, person, 'friends')
      const site = objective(s, markers(s))!
      expect(site).toMatchObject({ id: person.id, x: person.outing!.x })
      s = { ...s, pose: dropOff(site) }
      const reply = answer(s, person.id, person.outing!.task.answer)
      s = afterReply(reply.state, person.id)
      expect(s.follow).not.toBe(person.id)
      expect(markers(s).find(p => p.id === person.id)?.done).toBe(true)
      expect(pendingOuting(s, person)).toBeUndefined()
    }
  })

  it('puts the live show at the studio and keeps a previously arranged coffee after sign-off', () => {
    const hana = residents.find(r => r.id === 'hana')!
    let s = begin()
    for (const t of hana.tasks) s = answer(s, hana.id, t.answer).state
    s = invite(s, hana, 'date')
    expect(meetup(s, hana)).toBe(hana.outing)
    for (const m of memories) {
      const arrived = answer(enter(s, m.id), m.id, m.task.answer)
      s = leave(finishMemory(arrived.state, m.correct).state)
    }
    expect(meetup(s, hana)).toBeUndefined()
    expect(objective(s, markers(s))).toMatchObject({ x: hana.x, z: hana.z })
    s = afterReply(answer({ ...s, pose: dropOff(hana) }, hana.id, signOff.answer).state, hana.id)
    expect(nextStop(s, hana.id)).toBe(hana.id)
    expect(objective(s, markers(s))).toMatchObject({ x: hana.outing!.x, z: hana.outing!.z })
    expect(question(s, hana.id)).toBe(hana.outing!.task)
  })

  it('allows all 31 solved conversations to be practiced again, without repeat rewards', () => {
    let s = begin()
    let total = 0
    for (const m of memories) {
      s = enter(s, m.id)
      expect(practiceTasks(s, m.id)).toHaveLength(0)
      s = answer(s, m.id, m.task.answer).state
      expect(practiceTasks(s, m.id)).toEqual([m.task])
      expect(practiceTasks(s, 'hana')).toHaveLength(0)
      const review = rehearse(s, m.id, 0, m.task.answer)
      expect(review).toMatchObject({ bond: 1, xp: 0, fidel: 0 })
      total += 1
      s = leave(finishMemory(review.state, m.correct).state)
    }
    s = answer(s, 'hana', signOff.answer).state
    for (const p of residents) {
      for (const t of p.tasks) s = answer(s, p.id, t.answer).state
      if (p.outing) s = answer(invite(s, p, 'friends'), p.id, p.outing.task.answer).state
      const available = practiceTasks(s, p.id)
      for (const [i, t] of available.entries()) {
        expect(rehearse(s, p.id, i, t.answer)).toMatchObject({ right: true, xp: 0, fidel: 0 })
        total++
      }
    }
    expect(nextStop(s, 'hana')).toBe(gondar.id)
    const fourth = answer(enter(s, gondar.id), gondar.id, gondar.task.answer).state
    expect(rehearse(fourth, gondar.id, 0, gondar.task.answer)).toMatchObject({ right: true, xp: 0, fidel: 0 })
    total++
    expect(total).toBe(31)
    expect(learnedReplies(fourth.done)).toHaveLength(total)
    s = leave(finishMemory(fourth, gondar.correct).state)
    expect(nextStop(s, 'hana')).toBe(null)
  })

  it('can put the show on air once, including when Hana was not visited first', () => {
    let s = begin()
    for (const story of [...memories].reverse()) {
      expect(readyToBroadcast(s)).toBe(false)
      const response = answer(enter(s, story.id), story.id, story.task.answer)
      s = leave(finishMemory(response.state, story.correct).state)
    }
    expect(readyToBroadcast(s)).toBe(true)
    expect(enter(s, gondar.id)).toBe(s)
    expect(markers(s).some(site => site.id === gondar.id)).toBe(false)
    expect(question(s, 'hana')).toBe(signOff)
    const miss = answer(s, 'hana', 42)
    expect(miss.xp).toBe(-3)
    const result = answer(miss.state, 'hana', signOff.answer)
    expect(result).toMatchObject({ right: true, xp: 12, fidel: 2 })
    expect(readyToBroadcast(result.state)).toBe(false)
    expect(markers(result.state).some(site => site.id === gondar.id)).toBe(true)
    expect(answer(result.state, 'hana', signOff.answer).state).toBe(result.state)
    expect(question(result.state, 'hana')?.reply).not.toContain('missing')
  })

  it('has three distinct, playable curriculum replies for every encounter', () => {
    const content = buildContent()
    const tasks = [signOff, ...residents.flatMap(r => r.outing ? [...r.tasks, r.outing.task] : r.tasks), ...allMemories.map(m => m.task)]
    const ids = [...tasks.map(t => t.id), ...allMemories.map(m => m.id)]
    expect(new Set(ids).size).toBe(ids.length)
    for (const t of tasks) {
      expect(t.options).toContain(t.answer)
      expect(new Set(t.options).size).toBe(3)
      for (const id of t.options) {
        const phrase = content.phrases.find((p: { id: number }) => p.id === id)
        expect(phrase?.amharic, String(id)).toBeTruthy()
        expect(phrase?.amharic).not.toMatch(/[\[\]]/)
        expect(content.audio['phrase:' + id], String(id)).toBeTruthy()
      }
    }
  })
})
