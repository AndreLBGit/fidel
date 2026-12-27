import { useEffect, useRef, useState } from 'preact/hooks'
import { meeting } from './city-plan'
import { parks, inPark } from './city-layout'
import type { Era, Mode, Point } from './stories'

const recordings = ['avenue', 'market', 'park', 'rail'] as const
type Recording = typeof recordings[number] | 'rain'
declare const ADDIS_AMBIENCE: Record<Recording, string>

type Track = Recording | Mode
export type RailSound = 'rolling' | 'platform' | 'paused'
type Scene = { market: number; park: number; train?: RailSound; wet?: boolean }
const city: Scene = { market: 0, park: 0 }

function gardenStrength(p: Point) {
  const fade = 20
  let distance = fade
  for (const area of parks) {
    if (area.kind === 'field' || Math.abs(p.x - area.x) > area.w / 2 + distance ||
      Math.abs(p.z - area.z) > area.d / 2 + distance) continue
    if (inPark(p, area)) return 1
    let a = area.points.at(-1)!
    for (const b of area.points) {
      const dx = b.x - a.x, dz = b.z - a.z
      const along = ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)
      const t = Math.max(0, Math.min(1, along))
      distance = Math.min(distance, Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t))
      a = b
    }
  }
  return 1 - distance / fade
}

export function soundscape(p: Point, train?: RailSound): Scene {
  if (train) return { ...city, train }
  const d = Math.hypot(p.x - meeting.almaz.x, p.z - meeting.almaz.z)
  const market = Math.max(0, Math.min(1, (70 - d) / 40))
  return { market, park: (1 - market) * gardenStrength(p) }
}

type Loop = { source: AudioBufferSourceNode; volume: GainNode }

export function movementSample(mode: Mode, t: number, noise: number) {
  if (mode === 'moto') {
    const turn = (t * 32) % 1
    const exhaust = Math.exp(-turn * 4.5) * Math.sin(turn * 14)
    return .44 * exhaust + .12 * Math.sin(t * Math.PI * 128) + .05 * noise * (1 - turn)
  }
  const step = t % .5
  if (mode === 'walk') {
    const heel = Math.sin(step * 478) * Math.exp(-step * 38)
    const sole = step < .035 ? 0 : noise * Math.exp(-15 * (step - .035))
    return (.27 * heel + .19 * sole) * (t < .5 ? 1 : .84)
  }
  const tick = (t * 28) % 1
  return .05 * noise + .14 * Math.exp(-tick * 14) * Math.sin(360 * tick)
}

export function mixFor(track: Track, era: Era, mode: Mode, speed: number, muted: boolean, scene = city) {
  const { market, park, train } = scene
  if (muted || train === 'paused') return { level: 0, rate: 1 }
  if (train) {
    if (track !== 'rail' || era !== 'today') return { level: 0, rate: 1 }
    return train === 'platform' ? { level: .16, rate: .8 } : { level: .63, rate: 1 }
  }
  if (track === 'rain') return { level: era === 'today' && scene.wet ? .54 : 0, rate: 1 }
  if (track === 'avenue' || track === 'market' || track === 'park') {
    if (era !== 'today') return { level: 0, rate: 1 }
    const level = track === 'market' ? .57 * Math.sqrt(market)
      : track === 'park' ? .66 * Math.sqrt(park) : .48 * Math.sqrt(Math.max(.04, 1 - market - park))
    return { level: scene.wet ? .7 * level : level, rate: 1 }
  }
  if (track !== mode) return { level: 0, rate: 1 }
  const pace = Math.abs(speed)
  if (mode === 'moto') return { level: .09 + Math.min(.12, pace * .012), rate: .67 + Math.min(1.8, pace * .11) }
  const rate = mode === 'walk' ? .72 + pace * .22 : .55 + pace * .063
  return { level: Math.min(mode === 'walk' ? .45 : .32, pace * .12), rate }
}

function movement(context: AudioContext, mode: Mode) {
  const buffer = context.createBuffer(1, 24000, 24000)
  const data = buffer.getChannelData(0)
  let noise = 0
  for (let i = 0; i < data.length; i++) {
    noise += (Math.random() * 2 - 1 - noise) * (mode === 'walk' ? .27 : .46)
    data[i] = movementSample(mode, i / data.length, noise)
  }
  return buffer
}

async function recording(track: Recording, context: AudioContext, signal: AbortSignal) {
  const url = typeof ADDIS_AMBIENCE === 'undefined' ? import.meta.env.BASE_URL + 'addis/' + track + '.mp3' : ADDIS_AMBIENCE[track]
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error('Could not load the street sound')
  return context.decodeAudioData(await response.arrayBuffer())
}

function startSounds(setRainUnavailable: (failed: boolean) => void) {
  const context = new AudioContext()
  const controller = new AbortController()
  const loops = new Map<Track, Loop>()
  let disposed = false, rainLevel = 0
  let rainLoad: 'idle' | 'loading' | 'failed' | 'ready' = 'idle'
  function loop(track: Track, buffer: AudioBuffer) {
    if (disposed) return
    const source = context.createBufferSource()
    const volume = context.createGain()
    source.buffer = buffer
    source.loop = true
    if (track === 'park' || track === 'market' || track === 'rail' || track === 'rain') {
      // Half a second of repeated material at both ends keeps decoder padding outside the loop.
      source.loopStart = .5
      source.loopEnd = Math.round(buffer.duration) - .5
    }
    source.connect(volume).connect(context.destination)
    volume.gain.value = 0
    loops.set(track, { source, volume })
    source.start(0, source.loopStart)
  }
  const ready = Promise.all([context.resume(), ...recordings.map(async track => {
    const buffer = await recording(track, context, controller.signal)
    loop(track, buffer)
  })]).then(() => {
    if (disposed) return
    for (const mode of ['walk', 'bike', 'moto'] as const) loop(mode, movement(context, mode))
  })
  async function loadRain() {
    if (disposed || rainLoad === 'loading' || rainLoad === 'ready') return
    rainLoad = 'loading'
    let buffer: AudioBuffer
    try {
      buffer = await recording('rain', context, controller.signal)
    } catch {
      if (disposed) return
      rainLoad = 'failed'
      setRainUnavailable(true)
      return
    }
    if (disposed) return
    loop('rain', buffer)
    loops.get('rain')!.volume.gain.setTargetAtTime(rainLevel, context.currentTime, .08)
    rainLoad = 'ready'
    setRainUnavailable(false)
  }
  return {
    ready,
    loadRain,
    move(era: Era, mode: Mode, speed: number, muted: boolean, p: Point, train?: RailSound, wet = false) {
      const scene = muted || era !== 'today' ? city : { ...soundscape(p, train), wet }
      rainLevel = mixFor('rain', era, mode, speed, muted, scene).level
      if (!wet && rainLoad === 'failed') {
        rainLoad = 'idle'
        setRainUnavailable(false)
      }
      if (rainLevel && rainLoad === 'idle') void loadRain()
      for (const [track, { source, volume }] of loops) {
        const { level, rate } = mixFor(track, era, mode, speed, muted, scene)
        volume.gain.setTargetAtTime(level, context.currentTime, muted || train === 'paused' ? .012 : .08)
        source.playbackRate.setTargetAtTime(rate, context.currentTime, .09)
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      controller.abort()
      for (const { source } of loops.values()) source.stop()
      loops.clear()
      void context.close()
    },
  }
}

export function useRideSounds(era: Era, mode: Mode, body: Point & { speed: number }, paused: boolean, train?: RailSound, rain = false) {
  const { speed, x, z } = body
  const device = useRef<ReturnType<typeof startSounds>>()
  const [rainUnavailable, setRainUnavailable] = useState(false)
  const [state, setState] = useState<'off' | 'loading' | 'on' | 'unavailable'>('off')
  useEffect(() => () => {
    device.current?.dispose()
    device.current = undefined
  }, [])
  useEffect(() => {
    if (state !== 'on') return
    const mix = () => device.current?.move(era, mode, speed, paused || document.hidden, { x, z }, train, rain)
    mix()
    document.addEventListener('visibilitychange', mix)
    return () => document.removeEventListener('visibilitychange', mix)
  }, [state, era, mode, speed, x, z, paused, train, rain])

  function retryRain() { void device.current?.loadRain() }

  useEffect(() => {
    if (!rainUnavailable || !rain) return
    window.addEventListener('online', retryRain)
    return () => window.removeEventListener('online', retryRain)
  }, [rainUnavailable, rain])

  function toggle() {
    setRainUnavailable(false)
    if (device.current) {
      device.current.dispose()
      device.current = undefined
      setState('off')
      return
    }
    try {
      const sound = startSounds(setRainUnavailable)
      device.current = sound
      setState('loading')
      void sound.ready.then(() => {
        if (device.current === sound) setState('on')
      }, () => {
        if (device.current !== sound) return
        sound.dispose()
        device.current = undefined
        setState('unavailable')
      })
    } catch { setState('unavailable') }
  }
  return { state, toggle, rainUnavailable, retryRain }
}
