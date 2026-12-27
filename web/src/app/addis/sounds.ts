import { useEffect, useRef, useState } from 'preact/hooks'
import type { Era, Mode } from './stories'

declare const ADDIS_AMBIENCE: string

const tracks = ['avenue', 'walk', 'bike', 'moto'] as const
type Track = typeof tracks[number]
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

export function mixFor(track: Track, era: Era, mode: Mode, speed: number, muted: boolean) {
  if (muted) return { level: 0, rate: 1 }
  if (track === 'avenue') return { level: era === 'today' ? .48 : 0, rate: 1 }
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

async function avenue(context: AudioContext, signal: AbortSignal) {
  const url = typeof ADDIS_AMBIENCE === 'undefined' ? import.meta.env.BASE_URL + 'addis/avenue.mp3' : ADDIS_AMBIENCE
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error('Could not load the street sound')
  return context.decodeAudioData(await response.arrayBuffer())
}

export function startSounds() {
  const context = new AudioContext()
  const controller = new AbortController()
  const loops = new Map<Track, Loop>()
  let disposed = false
  const ready = Promise.all([context.resume(), avenue(context, controller.signal)]).then(([, street]) => {
    if (disposed) return
    for (const track of tracks) {
      const source = context.createBufferSource()
      const volume = context.createGain()
      source.buffer = track === 'avenue' ? street : movement(context, track)
      source.loop = true
      source.connect(volume).connect(context.destination)
      volume.gain.value = 0
      loops.set(track, { source, volume })
      source.start()
    }
  })
  return {
    ready,
    move(era: Era, mode: Mode, speed: number, muted: boolean) {
      for (const [track, { source, volume }] of loops) {
        const { level, rate } = mixFor(track, era, mode, speed, muted)
        volume.gain.setTargetAtTime(level, context.currentTime, muted ? .012 : .08)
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

export function useRideSounds(era: Era, mode: Mode, speed: number, paused: boolean) {
  const device = useRef<ReturnType<typeof startSounds>>()
  const [state, setState] = useState<'off' | 'loading' | 'on' | 'unavailable'>('off')
  useEffect(() => () => {
    device.current?.dispose()
    device.current = undefined
  }, [])
  useEffect(() => {
    if (state === 'on') device.current?.move(era, mode, speed, paused || document.hidden)
  }, [state, era, mode, speed, paused])
  useEffect(() => {
    const quiet = () => {
      if (document.hidden) device.current?.move(era, mode, 0, true)
      else if (!paused) device.current?.move(era, mode, 0, false)
    }
    document.addEventListener('visibilitychange', quiet)
    return () => document.removeEventListener('visibilitychange', quiet)
  }, [era, mode, paused])

  function toggle() {
    if (device.current) {
      device.current.dispose()
      device.current = undefined
      setState('off')
      return
    }
    try {
      const sound = startSounds()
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
  return { state, toggle }
}
