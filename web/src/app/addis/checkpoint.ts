import type { Ride } from '../db'
import { begin, coats, gear, type Journey } from './journey'
import { allMemories, residents, signOff } from './stories'
import { riderStyles } from './rider-style'

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype
}

function integer(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
}

function pose(value: unknown) {
  return record(value) && [value.x, value.z, value.heading].every(Number.isFinite)
}

function rideState(s: unknown): s is Journey {
  if (!record(s) || s.v !== 1 || !integer(s.xp, 0) || !integer(s.earned, 0) || s.xp > 10 + s.earned ||
      !Array.isArray(s.done) || !s.done.every(id => typeof id === 'string') ||
      !Array.isArray(s.owned) || !s.owned.every(id => gear.some(item => item.id === id)) ||
      !integer(s.jacket, 0, coats.length - 1) || (s.jacket === 3 && !s.owned.includes('weave')) ||
      typeof s.hints !== 'boolean' || !(s.follow === null || typeof s.follow === 'string') ||
      !record(s.bonds) || !Object.values(s.bonds).every(value => integer(value, -2, 6)) || !pose(s.pose)) return false
  if (s.relay !== undefined && (!record(s.relay) || typeof s.relay.active !== 'boolean' ||
      !integer(s.relay.delivered, 0, Number.MAX_SAFE_INTEGER - 1))) return false
  if (s.view !== undefined && s.view !== 'street' && s.view !== 'atlas') return false
  if (s.reducedMotion !== undefined && typeof s.reducedMotion !== 'boolean') return false
  if (s.readAloud !== undefined && typeof s.readAloud !== 'boolean') return false
  if (s.greeting !== undefined && s.greeting !== 1 && s.greeting !== 75 && s.greeting !== 524) return false
  if (s.style !== undefined && !integer(s.style, 0, riderStyles.length - 1)) return false
  if (s.evening !== undefined && (typeof s.evening !== 'boolean' || (s.evening && !s.done.includes(signOff.id)))) return false
  if (s.invitations !== undefined && (!record(s.invitations) || !Object.entries(s.invitations).every(([id, plan]) =>
    residents.some(r => r.id === id && r.outing) && (plan === 'friends' || plan === 'date')))) return false
  const vehicle = s.era === 'today' ? s.mode : s.ride
  if (vehicle !== 'walk' && vehicle !== 'bike' && !(vehicle === 'moto' && s.owned.includes('motor'))) return false
  return s.era === 'today' || (allMemories.some(m => m.id === s.era) &&
    (s.era !== 'gondar' || s.done.includes(signOff.id)) && s.mode === 'walk' && pose(s.origin) &&
    (s.destination === undefined || typeof s.destination === 'string'))
}

export function resumeRide(entry: unknown): { ride: Journey; revision?: string; failed?: true } {
  if (entry === undefined) return { ride: begin() }
  if (record(entry) && typeof entry.revision === 'string' && entry.revision.length && rideState(entry.state)) {
    return { ride: entry.state, revision: entry.revision }
  }
  return { ride: begin(), failed: true }
}

export function revisionId(): Ride['revision'] {
  if (crypto.randomUUID) return crypto.randomUUID()
  return crypto.getRandomValues(new Uint32Array(4)).join('-')
}
