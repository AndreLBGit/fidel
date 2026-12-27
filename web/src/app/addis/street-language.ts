import type { AudioKind } from '../audio'

export type Cue = { am: string; gloss: string; kind: AudioKind; id: string }

export const clubCalls: Cue[] = [
  { am: 'በግር እንሂድ', gloss: 'Let’s go on foot', kind: 'phrase', id: '424' },
  { am: 'ሩጫ', gloss: 'Running', kind: 'vocabulary', id: 'Sports-ሩጫ' },
  { am: 'ቶሎ', gloss: 'Quickly', kind: 'vocabulary', id: 'Time-ቶሎ' },
]

export const bearings: Cue[] = [
  { am: 'ቀጥታ ይሂዱ', gloss: 'Go straight', kind: 'phrase', id: '245' },
  { am: 'ወደ ግራ', gloss: 'To the left', kind: 'vocabulary', id: 'Directions-ወደ ግራ' },
  { am: 'ወደ ቀኝ', gloss: 'To the right', kind: 'vocabulary', id: 'Directions-ወደ ቀኝ' },
]

export const cues = [...clubCalls, ...bearings]
