import { corridor, offset, visitingRadius } from './city-plan'
import { endings, interviews } from './borrowed-parts'
import { distance } from './stories'
import type { Journey } from './journey'
import type { Spot } from './navigation'
import type { Point } from './stories'

export type Beat = 'gullele' | 'megenagna' | 'lideta' | 'gotera'

export interface Assignment {
  id: Beat
  district: string
  am: string
  seed: number
  chair?: boolean
  at: Point
}

export const assignments: Assignment[] = [
  { id: 'gullele', district: 'Gullele', am: 'ጉለሌ', seed: 9,
    at: offset(corridor('Dejazmach Haile Selassie Avenue')[1]!, -9.3, 37.6) },
  { id: 'megenagna', district: 'Megenagna', am: 'መገናኛ', seed: 26, chair: true,
    at: offset(corridor('Haile Gebreselassie Avenue')[3]!, -9.3, 30.6) },
  { id: 'lideta', district: 'Lideta', am: 'ልደታ', seed: 32,
    at: offset(corridor('Bekele Weya Street')[0]!, 9.3, 29.1) },
  { id: 'gotera', district: 'Gotera', am: 'ጎተራ', seed: 10,
    at: offset(corridor('Debre Zeit Road')[3]!, -9.3, 48) },
]

export const studio: Spot = {
  id: 'desk-studio', name: 'Bole studio', label: 'Mix the broadcast', kind: 'report', done: false,
  ...offset(corridor('Cameroon Street')[0]!, 9.3, 19.8),
}

export const onAssignment = (id: string | null) => assignments.find(p => 'desk-' + p.id === id)

export interface Edition {
  clips: string[]
  reels: Record<string, string[]>
}

export function microphone(assignment: Assignment, recorded: boolean): Spot {
  return {
    id: 'desk-' + assignment.id, name: assignment.district, kind: 'report', seed: assignment.seed, chair: assignment.chair, done: recorded,
    label: (recorded ? 'Review ' : 'Record in ') + assignment.district, ...assignment.at,
  }
}

export function newsroomPins(s: Journey) {
  if (s.era !== 'today' || (!onAssignment(s.follow) && s.follow !== studio.id)) return []
  const clips = s.edition?.clips ?? []
  const pins = assignments.map(beat => microphone(beat, !!selectedClip(beat, clips)))
  if (pins.every(p => p.done)) pins.push(studio)
  return pins
}

export const selectedClip = (beat: Assignment, clips: string[]) =>
  interviews[beat.id].options.find(c => clips.includes(c.id))

export const hasClip = (clips: string[]) => (...ids: string[]) => ids.some(id => clips.includes(id))

export function bulletin(clips: string[]) {
  return clips.flatMap(id => {
    const beat = assignments.find(a => selectedClip(a, [id]))
    return beat ? [{ beat, source: interviews[beat.id], clip: selectedClip(beat, [id])! }] : []
  })
}

export function remainingBeats(clips: string[]) {
  return assignments.filter(beat => !selectedClip(beat, clips))
}

export function availableEndings(clips: string[]) {
  if (clips.length !== assignments.length || remainingBeats(clips).length) return []
  const returned = bulletin(clips).filter(report => report.clip.returned).length
  return [endings[0], endings[1], returned >= 2 ? endings[2] : endings[3]]
}

export function recordClip(s: Journey, beat: Assignment, id: string): Journey {
  const clips = s.edition?.clips ?? []
  if (s.era !== 'today' || onAssignment(s.follow) !== beat || selectedClip(beat, clips) ||
    distance(s.pose, beat.at) > visitingRadius) return s
  const clip = interviews[beat.id].options.find(c => c.id === id)
  if (!clip || (clip.extra && !clip.extra.open(s))) return s
  const edition = { clips: [...clips, id], reels: s.edition?.reels ?? {} }
  const todo = remainingBeats(edition.clips)
  todo.sort((a, b) => distance(beat.at, a.at) - distance(beat.at, b.at))
  const follow = todo.length ? microphone(todo[0]!, false).id : studio.id
  return { ...s, edition, follow }
}

export const broadcastXP = 32

export function broadcastEdition(s: Journey, id: string): Journey {
  const { edition } = s
  if (s.era !== 'today' || s.follow !== studio.id || distance(s.pose, studio) > visitingRadius ||
    !edition || !availableEndings(edition.clips).some(end => end.id === id)) return s
  const paid = s.done.includes('borrowed-parts')
  const reward = paid ? 0 : broadcastXP
  return {
    ...s, follow: 'free', edition: { clips: [], reels: { ...edition.reels, [id]: edition.clips } },
    xp: s.xp + reward, earned: s.earned + reward, done: paid ? s.done : [...s.done, 'borrowed-parts'],
  }
}

export function validEdition(value: unknown): value is Edition {
  if (!value || typeof value !== 'object' || !('clips' in value) || !('reels' in value)) return false
  const { clips, reels } = value
  const valid = (picks: unknown): picks is string[] => Array.isArray(picks) &&
    picks.length <= assignments.length && remainingBeats(picks).length === assignments.length - picks.length
  return valid(clips) && !!reels && typeof reels === 'object' && Object.getPrototypeOf(reels) === Object.prototype &&
    Object.entries(reels).every(([key, reel]) => valid(reel) && availableEndings(reel).some(e => e.id === key))
}
