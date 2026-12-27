import type { Gesture } from './people'
import type { Journey } from './journey'
import type { Block, Motion, Spot } from './navigation'

export type CloseUp = { speaker: Spot; gesture: Gesture }

export type Lens = { yaw: number; pitch: number; zoom: number; portrait: boolean }

export interface View {
  blocks: Block[]
  vehicles?: Block[]
  draw: (state: Journey, body: Motion, sites: Spot[], time: number, heading: number, replay?: number, lens?: Lens, shot?: CloseUp) => void
  dispose: () => void
}

export type ViewMode = 'street' | 'atlas'
