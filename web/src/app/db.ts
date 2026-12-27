// IndexedDB persistence: one record each for progress and settings, plus one
// row per flashcard and per traced character.
import type { LearningEvent } from '../logic/activity'
import { defaultSettings, exportBackup } from '../logic/backup'
import { addXP, emptyProgress } from '../logic/progress'
import type { Journey } from './addis/journey'
import { openDB, type IDBPDatabase } from 'idb'
import type { Settings } from '../logic/backup'
import type { CardProgress } from '../logic/fsrs'
import type { UserProgress } from '../logic/progress'
import type { TraceMastery } from '../logic/trace/session'

export interface Snapshot {
  progress: UserProgress | undefined
  settings: Settings | undefined
  cards: CardProgress[]
  trace: TraceMastery[]
}

export type SavedEvent = LearningEvent & { seq: number }
export type Ride = { revision: string; state: Journey }
const rideKey = (uid: string | null) => ['addis', uid ?? 'guest']

export class Database {
  private constructor(private db: IDBPDatabase) {}

  static async open(name: 'fidel' | 'echoes-of-addis-offline' = 'fidel'): Promise<Database> {
    const db = await openDB(name, 1, {
      upgrade(db) {
        db.createObjectStore('kv')
        db.createObjectStore('cards')
        db.createObjectStore('trace', { keyPath: 'characterId' })
      },
    })
    return new Database(db)
  }

  async load(): Promise<Snapshot> {
    const [progress, settings, cards, trace] = await Promise.all([
      this.db.get('kv', 'progress'),
      this.db.get('kv', 'settings'),
      this.db.getAll('cards'),
      this.db.getAll('trace'),
    ])
    return { progress, settings, cards, trace }
  }

  // Array keys partition account history from the original string-keyed guest data.
  // Commit the pending event and the guest handoff in the same transaction.
  async enqueue(uid: string, event: LearningEvent) {
    await this.db.put('kv', event, [uid, 'outbox', event.happened_at, event.event_id])
  }

  async hasGuestProgress(uid: string) {
    const tx = this.db.transaction(['kv', 'cards', 'trace'])
    const kv = tx.objectStore('kv')
    const [progress, settings, cards, trace, guestRide, accountRide] = await Promise.all([
      kv.count('progress'), kv.count('settings'), tx.objectStore('cards').count(), tx.objectStore('trace').count(),
      kv.count(rideKey(null)), kv.count(rideKey(uid)),
    ])
    return !!(progress || settings || cards || trace || (guestRide && !accountRide))
  }

  async claimGuest(uid: string) {
    const tx = this.db.transaction(['kv', 'cards', 'trace'], 'readwrite')
    const kv = tx.objectStore('kv')
    const [progress, settings, cards, trace, guestRide, accountRide] = await Promise.all([
      kv.get('progress'), kv.get('settings'), tx.objectStore('cards').getAll(), tx.objectStore('trace').getAll(),
      kv.get(rideKey(null)), kv.count(rideKey(uid)),
    ])
    if (progress || settings || cards.length || trace.length) {
      const backup = exportBackup(progress ?? emptyProgress(), cards, settings ?? defaultSettings(), new Date())
      const event: LearningEvent = {
        event_id: crypto.randomUUID(), happened_at: new Date().toISOString(),
        activity: { kind: 'import', backup, trace, guest: true },
      }
      await kv.put(event, [uid, 'outbox', event.happened_at, event.event_id])
      await kv.delete('progress')
      await kv.delete('settings')
      await tx.objectStore('cards').clear()
      await tx.objectStore('trace').clear()
    }
    if (guestRide && !accountRide) {
      await kv.add(guestRide, rideKey(uid))
      await kv.delete(rideKey(null))
    }
    await tx.done
    if (guestRide) return accountRide ? 'separate' : 'moved'
  }

  async history(uid: string): Promise<{ saved: LearningEvent[]; pending: LearningEvent[] }> {
    const kv = this.db.transaction('kv').store
    const events = (key: string) => kv.getAll(IDBKeyRange.bound([uid, key], [uid, key, []]))
    const [saved, pending] = await Promise.all([events('saved'), events('outbox')])
    return { saved, pending }
  }

  async acknowledge(uid: string, rows: SavedEvent[]) {
    const tx = this.db.transaction('kv', 'readwrite')
    for (const row of rows) {
      // Postgres can return a different timezone spelling of the same timestamp.
      const time = new Date(row.happened_at).toISOString()
      void tx.store.put(row, [uid, 'saved', row.seq])
      void tx.store.delete([uid, 'outbox', time, row.event_id])
    }
    await tx.done
  }

  loadRide(uid: string | null): Promise<Ride | undefined> {
    return this.db.get('kv', rideKey(uid))
  }

  // The checkpoint and the lesson reward must survive or fail together, even across tabs.
  async saveRide(uid: string | null, previous: string | undefined, ride: Ride, reward: number) {
    const key = rideKey(uid)
    const tx = this.db.transaction('kv', 'readwrite')
    const entry: Ride | undefined = await tx.store.get(key)
    if (entry?.revision !== previous) {
      await tx.done
      return false
    }
    await tx.store.put(ride, key)
    if (reward > 0) {
      const now = new Date()
      if (uid) {
        const event: LearningEvent = {
          event_id: crypto.randomUUID(), happened_at: now.toISOString(), activity: { kind: 'xp', amount: reward },
        }
        await tx.store.put(event, [uid, 'outbox', event.happened_at, event.event_id])
      } else {
        const p = await tx.store.get('progress')
        await tx.store.put(addXP({ ...emptyProgress(), ...p }, reward, now), 'progress')
      }
    }
    await tx.done
    return true
  }

  saveProgress = (p: UserProgress) => this.db.put('kv', p, 'progress')
  saveSettings = (s: Settings) => this.db.put('kv', s, 'settings')
  saveCard = (c: CardProgress) => this.db.put('cards', c, `${c.itemType}::${c.itemId}`)
  saveTrace = (m: TraceMastery) => this.db.put('trace', m)

  async replaceAll(progress: UserProgress, cards: CardProgress[], settings: Settings) {
    const tx = this.db.transaction(['kv', 'cards'], 'readwrite')
    await Promise.all([
      tx.objectStore('kv').put(progress, 'progress'),
      tx.objectStore('kv').put(settings, 'settings'),
      tx.objectStore('cards').clear(),
    ])
    await Promise.all(cards.map((c) => tx.objectStore('cards').put(c, `${c.itemType}::${c.itemId}`)))
    await tx.done
  }
}
