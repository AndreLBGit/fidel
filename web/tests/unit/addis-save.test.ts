import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { Database } from '../../src/app/db'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { answer, begin, enter } from '../../src/app/addis/journey'
import { replay } from '../../src/logic/activity'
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

it('claims the ride with guest rewards and prevents the old tab from paying twice', async () => {
  const win = answer(begin(), 'hana', 1)
  const ride = { revision: 'A', state: win.state }
  await db.saveRide(null, undefined, ride, win.fidel)
  await db.claimGuest('profile')
  expect(await db.loadRide('profile')).toEqual(ride)
  expect(await db.loadRide(null)).toBeUndefined()
  expect(await db.saveRide(null, 'A', { ...ride, revision: 'B' }, win.fidel)).toBe(false)
  await db.claimGuest('profile')
  const events = (await db.history('profile')).pending
  expect(events).toHaveLength(1)
  expect(replay(events).progress.totalXP).toBe(2)
  expect(JSON.stringify(events)).not.toContain('bonds')
  expect(answer(resumeRide(await db.loadRide('profile')).ride, 'hana', 1).fidel).toBe(0)
  expect(await db.hasGuestProgress('profile')).toBe(false)
})

it('offers a ride with no lesson XP and never replaces a different account ride', async () => {
  const guest = { revision: 'G', state: enter(begin(), 'adwa') }
  const account = { revision: 'A', state: enter(begin(), 'assembly') }
  await db.saveRide(null, undefined, guest, 0)
  await db.saveRide('A', undefined, account, 0)
  expect(await db.hasGuestProgress('A')).toBe(false)
  expect(await db.hasGuestProgress('B')).toBe(true)
  await db.saveProgress({ ...emptyProgress(), totalXP: 37 })
  expect(await db.hasGuestProgress('A')).toBe(true)
  expect(await db.claimGuest('A')).toBe('separate')
  expect(await db.loadRide(null)).toEqual(guest)
  expect(await db.loadRide('A')).toEqual(account)
  expect(await db.hasGuestProgress('A')).toBe(false)
  expect(await db.claimGuest('B')).toBe('moved')
  expect(await db.loadRide('B')).toEqual(guest)
  expect((await db.history('B')).pending).toHaveLength(0)
  expect(await db.hasGuestProgress('B')).toBe(false)
})

it('resumes a valid trip with all its choices and protects unfamiliar data from autosave', () => {
  const rider = enter(begin(), 'aksum')
  const valid = { state: rider, revision: 'A' }
  expect(resumeRide(valid)).toEqual({ ride: rider, revision: 'A' })
  expect(resumeRide(undefined)).toEqual({ ride: begin() })
  for (const changes of [
    { evening: true }, { evening: 'night' }, { style: 8 }, { style: -1 }, { era: 'another-era' }, { v: 2 }, { pose: null }, { origin: { ...rider.pose, x: Infinity } },
    { view: 'auto' }, { reducedMotion: 1 },
    { earned: -4 }, { xp: NaN }, { done: [1] }, { hints: 1 }, { readAloud: 'no' }, { ride: 'moto' },
    { owned: ['invalid'] }, { bonds: { hana: 7 } }, { bonds: [] }, { jacket: 3 },
    { invitations: { dawit: 'unrecognized' } }, { invitations: { nahom: 'date' } },
  ]) {
    const state = { ...rider, ...changes }
    expect(resumeRide({ state, revision: 'A' }), JSON.stringify(changes)).toEqual({ ride: begin(), failed: true })
  }
  for (const invalid of [null, {}, false, { state: rider }, { revision: 'old' }]) {
    expect(resumeRide(invalid)).toEqual({ ride: begin(), failed: true })
  }
})
