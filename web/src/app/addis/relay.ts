import { contact } from './stories'
import type { Journey } from './journey'

const circuit = ['nahom', 'almaz', 'lily', 'saba', 'rahel', 'hana', 'dawit', 'eli']
export const tapesPerRun = 3

export function tapeAt(index: number) {
  const position = index % circuit.length
  const lap = Math.floor(index / circuit.length)
  const person = contact(circuit[position]!)
  const script = person.tasks[(lap + position) % person.tasks.length]!
  const loop = Math.floor(lap / person.tasks.length)
  const phrase = script.options[(script.options.indexOf(script.answer) + loop) % script.options.length]!
  const offset = (index + lap + Math.floor(loop / script.options.length)) % script.options.length
  const choices = [...script.options.slice(offset), ...script.options.slice(0, offset)]
  const number = index % tapesPerRun + 1
  return { index, person, phrase, choices, number, reward: number === tapesPerRun ? 8 : 4 }
}

export function currentTape(s: Journey) {
  if (s.era === 'today' && s.relay?.active) return tapeAt(s.relay.delivered)
}

export function startRelay(s: Journey): Journey {
  if (s.era !== 'today') return s
  const delivered = s.relay?.delivered ?? 0
  return { ...s, follow: tapeAt(delivered).person.id, relay: { active: true, delivered } }
}

export function pauseRelay(s: Journey): Journey {
  const tape = currentTape(s)
  if (!tape) return s
  return { ...s, follow: s.follow === tape.person.id ? null : s.follow, relay: { active: false, delivered: tape.index } }
}

export function labelTape(s: Journey, index: number, choice: number) {
  const tape = currentTape(s)
  if (!tape || index !== tape.index || !tape.choices.includes(choice)) return
  const right = choice === tape.phrase
  const xp = right ? tape.reward : 0 - Math.min(2, s.xp)
  const delivered = index + (right ? 1 : 0)
  const active = !right || tape.number < tapesPerRun
  const state: Journey = {
    ...s, xp: s.xp + xp, earned: s.earned + Math.max(0, xp), relay: { active, delivered },
    follow: active ? tapeAt(delivered).person.id : null,
  }
  return { state, xp, right }
}
