import type { Journey } from './journey'
import type { Block, Motion, Spot } from './navigation'

export interface View {
  blocks: Block[]
  vehicles?: Block[]
  draw: (state: Journey, body: Motion, sites: Spot[], time: number, heading: number, replay?: number) => void
  dispose: () => void
}

export type ViewMode = 'street' | 'atlas'
