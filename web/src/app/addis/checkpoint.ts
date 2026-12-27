import { validMarket } from './market'
import { validBook } from './open-streets'
import { validSunday } from './cup-engine'
import { validLeague } from './cafe-league'
import { validEdition } from './newsroom'
import { dropOff } from './navigation'
import { cityLimit, meeting } from './city-plan'
import { start } from './stories'
import type { Ride } from '../db'
import { begin, coats, fidelAward, gear, type Journey } from './journey'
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

function strings(value: unknown) {
  return Array.isArray(value) && value.every(item => typeof item === 'string')
}

function taleLog(value: unknown) {
  return record(value) && record(value.runs) && Object.values(value.runs).every(strings) && strings(value.kept) &&
    (value.tracked === undefined || typeof value.tracked === 'string')
}

function rideState(s: unknown): s is Journey {
  if (!record(s) || s.v !== 1 || (s.world !== undefined && s.world !== 2) || !integer(s.xp, 0) || !integer(s.earned, 0) || s.xp > 10 + s.earned ||
      !Array.isArray(s.done) || !s.done.every(id => typeof id === 'string') ||
      !Array.isArray(s.owned) || !s.owned.every(id => gear.some(item => item.id === id)) ||
      !integer(s.jacket, 0, coats.length - 1) || (s.jacket === 3 && !s.owned.includes('weave')) ||
      typeof s.hints !== 'boolean' || !(s.follow === null || typeof s.follow === 'string') ||
      !record(s.bonds) || !Object.values(s.bonds).every(value => integer(value, -2, 6)) || !pose(s.pose)) return false
  if (s.waypoint !== undefined && (!record(s.waypoint) ||
    (s.waypoint.address !== undefined && (typeof s.waypoint.address !== 'string' || s.waypoint.address.length > 100)) ||
    ![s.waypoint.x, s.waypoint.z].every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= cityLimit))) return false
  if (s.bestTimes !== undefined && (!record(s.bestTimes) || !Object.values(s.bestTimes).every(t => integer(t, 1)))) return false
  if (s.visitedStations !== undefined && !strings(s.visitedStations)) return false
  if (s.tales !== undefined && !taleLog(s.tales)) return false
  if (s.market !== undefined && !validMarket(s.market)) return false
  if (s.follow === 'market' && (!validMarket(s.market) || !s.market.basket)) return false
  if (s.club !== undefined && !validBook(s.club)) return false
  if (s.sunday !== undefined && !validSunday(s.sunday)) return false
  if (s.cafe !== undefined && !validLeague(s.cafe)) return false
  if (s.edition !== undefined && !validEdition(s.edition)) return false
  if (s.relay !== undefined && (!record(s.relay) || typeof s.relay.active !== 'boolean' ||
      !integer(s.relay.delivered, 0, Number.MAX_SAFE_INTEGER - 1))) return false
  if (s.view !== undefined && s.view !== 'street' && s.view !== 'atlas') return false
  if (s.reducedMotion !== undefined && typeof s.reducedMotion !== 'boolean') return false
  if (s.readAloud !== undefined && typeof s.readAloud !== 'boolean') return false
  if (s.greeting !== undefined && s.greeting !== 1 && s.greeting !== 75 && s.greeting !== 524) return false
  if (s.style !== undefined && !integer(s.style, 0, riderStyles.length - 1)) return false
  if (s.directions !== undefined && typeof s.directions !== 'boolean') return false
  if (s.rain !== undefined && typeof s.rain !== 'boolean') return false
  if (s.evening !== undefined && (typeof s.evening !== 'boolean' || (s.evening && !s.done.includes(signOff.id)))) return false
  if (s.invitations !== undefined && (!record(s.invitations) || !Object.entries(s.invitations).every(([id, plan]) =>
    residents.some(r => r.id === id && r.outing) && (plan === 'friends' || plan === 'date')))) return false
  const vehicle = s.era === 'today' ? s.mode : s.ride
  if (vehicle !== 'walk' && vehicle !== 'bike' && !(vehicle === 'moto' && s.owned.includes('motor'))) return false
  return s.era === 'today' || (allMemories.some(m => m.id === s.era) &&
    (s.era !== 'gondar' || s.done.includes(signOff.id)) && s.mode === 'walk' && pose(s.origin) &&
    (s.destination === undefined || typeof s.destination === 'string'))
}

const oldStops: [number, number, keyof typeof meeting][] = [
  [109.1, 144, 'hana'], [-9.2, 17, 'nahom'], [90.9, -81, 'saba'], [-90.9, -118, 'dawit'],
  [-190.9, -80, 'almaz'], [9.1, -181, 'rahel'], [-118, 109.1, 'eli'], [118, 190.9, 'lily'],
  [134, 190.9, 'coffee'], [-9.2, 39, 'ride'], [109, -116, 'assembly'], [-116, -90.9, 'adwa'],
  [-9, -217, 'aksum'], [-164, 90.9, 'gondar'],
]

function moveToNewCity(s: Journey): Journey {
  if (s.world === 2) return s
  const p = s.era === 'today' ? s.pose : s.origin
  let closest = Math.hypot(p.x - 106.6, p.z - 157)
  let arrival = start
  for (const [x, z, id] of oldStops) {
    const distance = Math.hypot(x - p.x, z - p.z)
    if (distance >= closest) continue
    closest = distance
    arrival = dropOff(meeting[id])
  }
  return s.era === 'today'
    ? { ...s, world: 2, pose: { ...arrival } }
    : { ...s, world: 2, origin: { ...arrival } }
}

export function resumeRide(entry: unknown): { ride: Journey; revision?: string; failed?: true } {
  if (entry === undefined) return { ride: begin() }
  if (record(entry) && typeof entry.revision === 'string' && entry.revision.length && rideState(entry.state)) {
    return { ride: moveToNewCity(entry.state), revision: entry.revision }
  }
  return { ride: begin(), failed: true }
}

export function revisionId(): Ride['revision'] {
  if (crypto.randomUUID) return crypto.randomUUID()
  return crypto.getRandomValues(new Uint32Array(4)).join('-')
}

// A reload can cancel an IndexedDB transaction between its revision check and
// its write. Only keep work still in flight when this tab is actually leaving.
const pendingKey = 'fidel.addis.interrupted'

function forgetPending(raw: string) {
  try {
    if (sessionStorage.getItem(pendingKey) === raw) sessionStorage.removeItem(pendingKey)
  } catch { /* A later load also checks the saved revision before applying the checkpoint. */ }
}

export function rememberPending(profile: string | null, writes: Map<string, string | undefined>, ride: Ride) {
  if (!writes.has(ride.revision)) return
  try {
    const raw = JSON.stringify({ profile, bases: [...writes.values()], ride })
    sessionStorage.setItem(pendingKey, raw)
    window.addEventListener('pageshow', () => forgetPending(raw), { once: true })
  } catch { /* The main save also works when session storage is disabled. */ }
}

export function recoverPending(profile: string | null, saved: unknown, raw: unknown) {
  const current = resumeRide(saved)
  if (current.failed || !record(raw) || raw.profile !== profile || !Array.isArray(raw.bases) ||
      !raw.bases.includes(current.revision ?? null)) return
  const next = resumeRide(raw.ride)
  if (!next.revision || next.failed || raw.bases.includes(next.revision)) return
  const before = current.ride.done
  const after = next.ride.done
  if (!before.every((id, i) => after[i] === id) || new Set(after).size !== after.length) return
  const added = after.slice(before.length)
  if (added.length > raw.bases.length) return
  return {
    previous: current.revision, ride: { revision: next.revision, state: next.ride },
    reward: added.reduce((sum, key) => sum + fidelAward(key), 0),
  }
}

export function readPending(profile: string | null, saved: unknown) {
  let raw: string | null
  try { raw = sessionStorage.getItem(pendingKey) } catch { return }
  if (!raw) return
  try {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (navigation?.type === 'reload') {
      const pending = recoverPending(profile, saved, JSON.parse(raw))
      if (pending) return { ...pending, acknowledge: () => forgetPending(raw) }
    }
  } catch { /* Discard malformed recovery data. */ }
  forgetPending(raw)
}
