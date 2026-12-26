import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { Database } from '../../src/app/db'
import { answer, begin, enter } from '../../src/app/addis/journey'
import { emptyProgress } from '../../src/logic/progress'

let db: Database
beforeEach(async () => {
  globalThis.indexedDB = new IDBFactory()
  db = await Database.open()
})

it('records lesson XP once when two open tabs answer at the same time', async () => {
  await db.saveProgress({ ...emptyProgress(), totalXP: 37, lessonsCompleted: [2] })
  const win = answer(begin(), 'hana', 1)
  const attempts = await Promise.all(['A', 'B'].map(revision =>
    db.saveRide(null, undefined, { revision, state: win.state }, win.fidel)))
  expect(attempts.filter(Boolean)).toHaveLength(1)
  expect((await db.load()).progress).toMatchObject({ totalXP: 39, lessonsCompleted: [2] })
  const saved = await db.loadRide(null)
  expect(saved?.state.done).toEqual(['hello'])
  const miss = answer(win.state, 'hana', 50)
  expect(await db.saveRide(null, saved?.revision, { revision: 'C', state: miss.state }, miss.fidel)).toBe(true)
  expect((await db.load()).progress?.totalXP).toBe(39)
  const reopened = await Database.open()
  expect((await reopened.loadRide(null))?.state.xp).toBeLessThan(win.state.xp)
})

it('keeps the guest and account rides separate and queues only the account reward', async () => {
  const guest = enter(begin(), 'adwa')
  await db.saveRide(null, undefined, { revision: 'A', state: guest }, 0)
  const win = answer(begin(), 'hana', 1)
  await db.saveRide('profile', undefined, { revision: 'B', state: win.state }, win.fidel)
  expect((await db.loadRide(null))?.state).toEqual(guest)
  expect((await db.loadRide('profile'))?.state).toEqual(win.state)
  expect(await db.loadRide('other')).toBeUndefined()
  expect((await db.load()).progress).toBeUndefined()
  const events = (await db.history('profile')).pending
  expect(events.map(e => e.activity)).toEqual([{ kind: 'xp', amount: 2 }])
  expect((await db.history('other')).pending).toEqual([])
})
