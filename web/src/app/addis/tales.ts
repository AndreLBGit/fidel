import type { Journey } from './journey'
import { currentTape, pauseRelay } from './relay'
import { notebook } from './tale-notebook'
import { cups, frame, seat } from './tale-errands'
import { derby } from './tale-derby'

/** True once the rider has made any of these picks in the current telling. */
export type Has = (...picks: string[]) => boolean
export type Copy = string | ((has: Has) => string)

interface Dial { from: number; to: number; start: number; target: number; slack: number; notes: [number, string][] }
interface Spoken { options: [number, number, number]; answer: number; hint: string }
interface Errands {
  weigh: { target: number; weights: number[]; light: string; heavy: string }
  order: { route?: string; cards: { label: string; detail: string; place: number; art?: string }[]; hint: string }
  speed: Dial
  clock: Dial
  say: Spoken
  hear: Spoken
  find: { options: { label: string; detail?: string; art?: string; hint?: string }[] }
}
export type Errand<K extends keyof Errands = keyof Errands> = { [P in K]: { kind: P; goal: string } & Errands[P] }[K]

export interface Choice {
  id: string
  label: Copy
  reply: Copy
  open?: (has: Has) => boolean
  ending?: string
}

export interface Scene {
  id: string
  at: string
  lead: string
  action: string
  open: (has: Has) => boolean
  optional?: (has: Has) => boolean
  intro: Copy
  cameos?: Record<string, string>
  errand?: Errand
  after?: Copy
  ask: string
  choices: Choice[]
}

export interface Ending { id: string; name: string; keepsake: string; icon: string }

export interface Tale {
  id: string
  title: string
  hook: string
  color: string
  reward: number
  scenes: Scene[]
  endings: Ending[]
  cargo?: { broken: string; open: (has: Has) => boolean; notice: string }
}

export interface TaleLog {
  runs: Record<string, string[]>
  kept: string[]
  tracked?: string
}

export const tales: Tale[] = [notebook, seat, cups, frame, derby]
export const keepsakes = tales.flatMap(tale => tale.endings.map(ending => ({ ...ending, tale })))

export const tell = (copy: Copy, has: Has) => typeof copy === 'string' ? copy : copy(has)
export const choicesIn = (scene: Scene, has: Has) => scene.choices.filter(choice => choice.open?.(has) ?? true)

/** Replays a saved run. Picks that no longer fit the story are dropped with everything after them. */
export function replayRun(tale: Tale, run: string[]) {
  const picks: string[] = []
  const has: Has = (...ids) => ids.some(id => picks.includes(id))
  const open = () => tale.scenes.filter(scene => scene.open(has) && !scene.choices.some(choice => has(choice.id)))
  let ending: Ending | undefined
  for (const id of run) {
    if (ending) break
    if (id === tale.cargo?.broken) {
      if (has(id) || !tale.cargo.open(has)) break
    } else {
      const choice = open().flatMap(scene => choicesIn(scene, has)).find(option => option.id === id)
      if (!choice) break
      ending = tale.endings.find(end => end.id === choice.ending)
    }
    picks.push(id)
  }
  return { picks, has, ending, leads: ending ? [] : open() }
}

export const progress = (s: Journey, tale: Tale) => replayRun(tale, s.tales?.runs[tale.id] ?? [])

/** A relay in progress takes the pin. The story waits and comes back when the relay ends. */
export function trackedTale(s: Journey) {
  if (s.era !== 'today' || currentTape(s)) return
  return tales.find(tale => tale.id === s.tales?.tracked)
}

export function sceneAt(s: Journey, person: string) {
  const tale = trackedTale(s)
  const scene = tale && progress(s, tale).leads.find(lead => lead.at === person)
  return scene && { tale, scene }
}

/** Starts a story, resumes a paused one, or tells a finished one again from the beginning. */
export function openTale(s: Journey, id: string, fresh = false): Journey {
  const tale = tales.find(t => t.id === id)
  if (!tale || s.era !== 'today') return s
  const { picks, ending } = progress(s, tale)
  const next: Journey = {
    ...pauseRelay(s),
    tales: { kept: s.tales?.kept ?? [], runs: { ...s.tales?.runs, [id]: fresh || ending ? [] : picks }, tracked: id },
  }
  return { ...next, follow: progress(next, tale).leads[0]!.at }
}

export function pauseTale(s: Journey): Journey {
  const tale = trackedTale(s)
  if (!tale) return s
  const { tracked: _, ...log } = s.tales!
  const waiting = progress(s, tale).leads.some(lead => lead.at === s.follow)
  return { ...s, follow: waiting ? null : s.follow, tales: log }
}

export function pickChoice(s: Journey, taleId: string, choiceId: string) {
  const tale = trackedTale(s)
  if (tale?.id !== taleId) return
  const before = progress(s, tale)
  const choice = before.leads.flatMap(scene => choicesIn(scene, before.has)).find(option => option.id === choiceId)
  if (!choice) return
  const picks = [...before.picks, choice.id]
  const { has, ending, leads } = replayRun(tale, picks)
  const log = s.tales!
  const xp = ending && !log.kept.includes(ending.id) ? tale.reward : 0
  const state: Journey = {
    ...s, xp: s.xp + xp, earned: s.earned + xp, follow: leads[0]?.at ?? null,
    tales: {
      runs: { ...log.runs, [tale.id]: picks },
      kept: xp ? [...log.kept, ending!.id] : log.kept,
      ...(!ending && { tracked: tale.id }),
    },
  }
  return { state, reply: tell(choice.reply, has), xp, ending, leads }
}

/** Fragile cargo breaks once if the rider puts it on the minibus. */
export function rattleCargo(s: Journey) {
  const tale = trackedTale(s)
  if (!tale?.cargo) return
  const { picks, has } = progress(s, tale)
  if (has(tale.cargo.broken) || !tale.cargo.open(has)) return
  const state: Journey = {
    ...s, tales: { ...s.tales!, runs: { ...s.tales!.runs, [tale.id]: [...picks, tale.cargo.broken] } },
  }
  return { state, notice: tale.cargo.notice }
}

/** Checks one attempt at an errand. The note is what the resident says about it. */
export function judge(errand: Errand, attempt: number[]): { right: boolean; note: string } {
  const value = attempt[0]
  switch (errand.kind) {
    case 'weigh': {
      const total = attempt.reduce((sum, index) => sum + errand.weights[index]!, 0)
      if (total === errand.target) return { right: true, note: '' }
      return { right: false, note: total ? total < errand.target ? errand.light : errand.heavy : '' }
    }
    case 'order': {
      const right = attempt.length === errand.cards.length && attempt.every((card, i) => errand.cards[card]!.place === i + 1)
      return { right, note: right || attempt.length < errand.cards.length ? '' : errand.hint }
    }
    case 'speed':
    case 'clock': {
      if (value === undefined) return { right: false, note: '' }
      const right = Math.abs(value - errand.target) <= errand.slack
      return { right, note: right ? '' : errand.notes.find(([most]) => value <= most)?.[1] ?? '' }
    }
    case 'say':
    case 'hear':
      return value === errand.answer ? { right: true, note: '' } : { right: false, note: errand.hint }
    case 'find': {
      const hint = errand.options[value ?? -1]?.hint
      return { right: hint === undefined && value !== undefined, note: hint ?? '' }
    }
  }
}
