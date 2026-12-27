import type { Point } from './stories'
import type { Gesture } from './people'
import type { ClubFrame } from './open-streets'
import type { TrainView } from './railway'
import type { FieldStop } from './field-guide'
import type { Journey } from './journey'
import type { Block, Motion, Spot } from './navigation'

export type CloseUp = { speaker: Spot; gesture: Gesture }

export type Lens = { yaw: number; pitch: number; zoom: number; portrait: boolean; landmark?: FieldStop; train?: TrainView; club?: ClubFrame }

export interface View {
  blocks: Block[]
  vehicles?: (Block & { speed?: number })[]
  trace?: (from: Point, path: readonly Point[]) => void
  draw: (state: Journey, body: Motion, sites: Spot[], time: number, heading: number, replay?: number, lens?: Lens, shot?: CloseUp) => void
  dispose: () => void
}

export type ViewMode = 'street' | 'atlas'
