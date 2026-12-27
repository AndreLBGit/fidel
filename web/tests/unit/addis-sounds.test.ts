import { expect, it } from 'vitest'
import { lake } from '../../src/app/addis/city-layout'
import { meeting } from '../../src/app/addis/city-plan'
import { mixFor, movementSample, soundscape } from '../../src/app/addis/sounds'

it('leaves the street behind, follows the ride, and makes room for every conversation', () => {
  for (const mode of ['walk', 'bike', 'moto'] as const) {
    expect(mixFor('avenue', 'today', mode, 0, false).level).toBeGreaterThan(0)
    expect(mixFor('avenue', 'adwa', mode, 1, false).level).toBe(0)
    expect(mixFor(mode, 'today', mode, 6, false).level).toBeGreaterThan(0)
    expect(mixFor(mode, 'today', mode, -6, false)).toEqual(mixFor(mode, 'today', mode, 6, false))
    expect(mixFor(mode, 'today', mode, 6, false).rate).toBeGreaterThan(mixFor(mode, 'today', mode, 1, false).rate)
    for (const track of ['walk', 'bike', 'moto', 'avenue'] as const) {
      expect(mixFor(track, 'today', mode, 6, true).level).toBe(0)
      if (track !== mode && track !== 'avenue') expect(mixFor(track, 'today', mode, 6, false).level).toBe(0)
    }
    let peak = 0
    for (let i = 0; i < 24000; i++) {
      peak = Math.max(peak, Math.abs(movementSample(mode, i / 24000, Math.sin(i))))
    }
    expect(peak).toBeGreaterThan(.05)
    expect(peak).toBeLessThan(.8)
  }
})

it('crossfades the market and garden at their actual streets and keeps the modern city out of memories', () => {
  const here = meeting.almaz
  expect(soundscape(here).market).toBe(1)
  expect(soundscape({ x: here.x + 50, z: here.z }).market).toBeCloseTo(.5)
  expect(soundscape(lake).park).toBe(1)
  const street = soundscape(meeting.hana)
  expect(street.market).toBe(0)
  for (let x = -390; x < 390; x += 20) {
    for (let z = -390; z < 390; z += 20) {
      const scene = soundscape({ x, z })
      expect(scene.market + scene.park).toBeLessThanOrEqual(1)
      expect(scene.market + scene.park).toBeGreaterThanOrEqual(0)
    }
  }
  for (const track of ['rail', 'park', 'market', 'avenue'] as const) {
    for (const scene of [soundscape(lake), soundscape(here), soundscape(here, 'rolling')]) {
      expect(mixFor(track, 'gondar', 'walk', 1, false, scene).level).toBe(0)
      expect(mixFor(track, 'today', 'bike', 5, true, scene).level).toBe(0)
    }
  }
})

it('a train replaces rider sounds, eases at the platform and falls silent on pause', () => {
  const rail = (train: 'rolling' | 'platform' | 'paused') => soundscape(meeting.almaz, train)
  const car = (train: Parameters<typeof rail>[0]) => mixFor('rail', 'today', 'moto', 8, false, rail(train))
  expect(car('platform').level).toBeGreaterThan(0)
  expect(car('platform').level).toBeLessThan(car('rolling').level)
  expect(car('paused').level).toBe(0)
  for (const track of ['walk', 'bike', 'moto', 'avenue', 'market', 'park'] as const) {
    expect(mixFor(track, 'today', 'moto', 8, false, rail('rolling')).level).toBe(0)
  }
})

it('adds rain outdoors, keeps local colour and silences it for history, trains and conversations', () => {
  const scene = { ...soundscape(meeting.almaz), wet: true }
  expect(mixFor('rain', 'today', 'bike', 0, false).level).toBe(0)
  expect(mixFor('rain', 'today', 'bike', 0, false, scene).level).toBeGreaterThan(0)
  expect(mixFor('market', 'today', 'bike', 0, false, scene).level).toBeGreaterThan(0)
  expect(mixFor('rain', 'adwa', 'walk', 0, false, scene).level).toBe(0)
  expect(mixFor('rain', 'today', 'walk', 0, true, scene).level).toBe(0)
  for (const train of ['rolling', 'platform', 'paused'] as const) {
    expect(mixFor('rain', 'today', 'moto', 0, false, { ...scene, train }).level).toBe(0)
  }
})
