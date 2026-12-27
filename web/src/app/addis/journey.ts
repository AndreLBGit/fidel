import { allMemories, flashback, learnedReplies, memories, pastGate, residents, signOff, start } from './stories'
import type { ViewMode } from './view'
import type { Mode, Past, Point, Pose, Resident, Task } from './stories'
import type { TaleLog } from './tales'
import type { Edition } from './newsroom'
import type { MarketLog } from './market'
import type { Sunday } from './cup-engine'
import type { Book } from './open-streets'
import type { League } from './cafe-league'

export const gear = [
  { id: 'gears', name: 'Touring gears', cost: 24, detail: 'Pedal 40% faster on straight streets.' },
  { id: 'shoes', name: 'Running shoes', cost: 30, detail: 'Run faster in Addis and on trips into the past.' },
  { id: 'weave', name: 'Festival jacket', cost: 42, detail: 'Add a gold jacket to your wardrobe.' },
  { id: 'motor', name: 'Motorcycle', cost: 70, detail: 'Unlock a faster ride and a helmet.' },
] as const

export type Gear = typeof gear[number]['id']
export const coats = ['#c34b2d', '#127b74', '#424986', '#e69d21'] as const
export type Invitation = 'friends' | 'date'
interface Progress {
  v: 1
  world?: 2
  xp: number
  earned: number
  done: string[]
  bonds: Record<string, number>
  invitations?: Record<string, Invitation>
  owned: Gear[]
  jacket: number
  pose: Pose
  follow: string | null
  waypoint?: Point & { address?: string }
  hints: boolean
  readAloud?: boolean
  view?: ViewMode
  reducedMotion?: boolean
  evening?: boolean
  rain?: boolean
  club?: Book
  directions?: boolean
  style?: number
  greeting?: 1 | 75 | 524
  relay?: { active: boolean; delivered: number }
  tales?: TaleLog
  bestTimes?: Record<string, number>
  visitedStations?: string[]
  edition?: Edition
  cafe?: League
  market?: MarketLog
  sunday?: Sunday
}

export type Journey = Progress & (
  | { era: 'today'; mode: Mode }
  | { era: Past; mode: 'walk'; origin: Pose; ride: Mode; destination?: string }
)

export function begin(): Journey {
  return {
    v: 1, world: 2, era: 'today', mode: 'bike', pose: { ...start }, xp: 10, earned: 0, done: [],
    bonds: {}, owned: [], jacket: 0, follow: 'hana', hints: true,
  }
}

export const level = (s: Journey) => 1 + Math.floor(s.earned / 50)
export const broadcasts = (s: Journey) => s.done.includes(signOff.id) ? allMemories : memories
export const restored = (s: Journey) => memories.filter(m => s.done.includes(m.id))

export function readyToBroadcast(s: Journey) {
  return !s.done.includes(signOff.id) && memories.every(m => s.done.includes(m.id))
}

export function meetup(s: Journey, person: Resident) {
  if (person.id === 'hana' && readyToBroadcast(s)) return
  const outing = person.outing
  if (outing && s.invitations?.[person.id] && !s.done.includes(outing.task.id)) return outing
}

export function firstOpen(s: Journey, id: string) {
  const person = residents.find(n => n.id === id)
  if (!person) return
  if (id === 'hana' && readyToBroadcast(s)) return signOff
  const next = person.tasks.find(t => !s.done.includes(t.id)) ?? meetup(s, person)?.task
  if (id === 'hana' && next && s.done.includes(signOff.id)) {
    if (next.id === 'hello') return { ...next,
      line: 'What a show! Now that the microphones are off, how would you greet me on the street?',
      reply: 'Selam! I’m glad we had time for a proper hello.' }
    if (next.id === 'learning') return { ...next,
      line: 'You sounded so comfortable on air. What are you working on these days?',
      reply: 'It shows. You found the right words for our listeners.' }
    if (next.id === 'coffee-date') return { ...next,
      line: 'The studio is quiet now. Shall we go somewhere for a drink?',
      reply: 'I know a coffee stall with two stools by Bole Skylight.' }
  }
  if (id === 'hana' && next && memories.some(m => s.done.includes(m.id))) {
    if (next.id === 'hello') return { ...next,
      line: 'We have a recording for our listeners. I’m Hana. Can you open the show with a greeting?',
      reply: 'Now that’s a welcome! People all over the city can hear us.' }
    if (next.id === 'learning') return { ...next, reply: 'Our listeners will be proud. Every conversation makes the next one easier.' }
  }
  return next
}

export function pendingOuting(s: Journey, person: Resident) {
  if (!person.outing || s.invitations?.[person.id] || firstOpen(s, person.id)) return
  return person.outing
}

export const friendBond = 3
export const dateBond = 5

export function canInvite(s: Journey, person: Resident) {
  return s.era === 'today' && !!pendingOuting(s, person) && (s.bonds[person.id] ?? 0) >= friendBond
}

export function invite(s: Journey, person: Resident, plan: Invitation): Journey {
  if (!canInvite(s, person) || (plan === 'date' && (s.bonds[person.id] ?? 0) < dateBond)) return s
  return { ...s, invitations: { ...s.invitations, [person.id]: plan }, follow: person.id }
}

export function relationship(s: Journey, person: Resident) {
  const romantic = !!person.outing && s.invitations?.[person.id] !== 'friends'
  return bondLabel(s.bonds[person.id] ?? 0, romantic)
}

export function enter(s: Journey, era: Past): Journey {
  if (s.era !== 'today' || !broadcasts(s).some(m => m.id === era)) return s
  return { ...s, era, origin: s.pose, ride: s.mode, mode: 'walk', pose: { ...pastGate, heading: 0 } }
}

export function leave(s: Journey): Journey {
  if (s.era === 'today') return s
  const { ride, origin, destination: _, ...rest } = s
  return { ...rest, era: 'today', mode: ride, pose: origin }
}

export function chooseRide(s: Journey, mode: Mode): Journey {
  if (s.era !== 'today' || (mode === 'moto' && !s.owned.includes('motor'))) return s
  return { ...s, mode }
}

export function upgrade(s: Journey, id: Gear): Journey {
  const item = gear.find(g => g.id === id)
  if (!item || s.owned.includes(id) || s.xp < item.cost) return s
  const next: Journey = { ...s, xp: s.xp - item.cost, owned: [...s.owned, id] }
  if (id === 'weave') return { ...next, jacket: 3 }
  return id === 'motor' ? chooseRide(next, 'moto') : next
}

export function bondLabel(value: number, spark = false) {
  if (value >= dateBond) return spark ? 'Mutual spark' : 'Close friends'
  if (value >= friendBond) return 'Friends'
  if (value >= 1) return 'Getting to know you'
  return value < 0 ? 'Warming up' : 'Just met'
}

export type Outcome = {
  state: Journey
  right: boolean
  xp: number
  bond: number
  fidel: number
}

const unchanged = (state: Journey): Outcome => ({ state, right: false, xp: 0, bond: 0, fidel: 0 })

export function fidelAward(key: string) {
  if (allMemories.some(m => m.id === key)) return 5
  return learnedReplies([key]).length ? 2 : 0
}

function score(s: Journey, key: string, right: boolean, reward: 'broadcast' | 'clue' | { person: string }): Outcome {
  const person = typeof reward === 'object' ? reward.person : undefined
  if (s.done.includes(key)) return unchanged(s)
  const xp = right ? (reward === 'broadcast' ? 25 : reward === 'clue' ? 8 : 12) : 0 - Math.min(s.xp, 3)
  const old = person ? s.bonds[person] ?? 0 : 0
  const bond = person ? Math.min(6, Math.max(-2, old + (right ? 2 : -1))) - old : 0
  const state: Journey = {
    ...s, xp: s.xp + xp, earned: s.earned + Math.max(xp, 0),
    done: right ? [...s.done, key] : s.done,
    bonds: person ? { ...s.bonds, [person]: old + bond } : s.bonds,
  }
  return { state, right, xp, bond, fidel: right ? fidelAward(key) : 0 }
}

export function question(s: Journey, person: string): Task | undefined {
  if (s.era === 'today') return firstOpen(s, person)
  const task = flashback(s.era).task
  if (person === s.era && !s.done.includes(task.id)) return task
}

export function answer(s: Journey, person: string, phrase: number): Outcome {
  const task = question(s, person)
  if (!task || !task.options.includes(phrase)) return unchanged(s)
  return score(s, task.id, phrase === task.answer, { person })
}

export function practiceTasks(s: Journey, person: string): Task[] {
  if (question(s, person)) return []
  if (s.era !== 'today') return person === s.era ? [flashback(s.era).task] : []
  const local = residents.find(r => r.id === person)
  if (!local) return []
  const tasks = [...local.tasks]
  if (local.outing && s.done.includes(local.outing.task.id)) tasks.push(local.outing.task)
  if (person === 'hana' && s.done.includes(signOff.id)) tasks.push(signOff)
  return tasks
}

export function rehearse(s: Journey, person: string, index: number, phrase: number): Outcome {
  const task = practiceTasks(s, person)[index]
  if (!task || !task.options.includes(phrase)) return unchanged(s)
  const right = task.answer === phrase
  const before = s.bonds[person] ?? 0
  const after = Math.min(6, Math.max(-2, before + (right ? 1 : -1)))
  const state = { ...s, bonds: { ...s.bonds, [person]: after } }
  return { state, right, bond: after - before, xp: 0, fidel: 0 }
}

export function finishMemory(s: Journey, index: number): Outcome {
  if (s.era === 'today') return unchanged(s)
  const story = flashback(s.era)
  if (!s.done.includes(story.task.id) || !story.choices[index]) return unchanged(s)
  return score(s, story.id, index === story.correct, 'broadcast')
}

export function investigate(s: Journey, index: number): Outcome {
  if (s.era === 'today') return unchanged(s)
  const clue = flashback(s.era).clue
  if (!clue.choices[index]) return unchanged(s)
  return score(s, clue.id, index === clue.correct, 'clue')
}
