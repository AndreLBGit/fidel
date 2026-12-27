import { districts, localNames, offset, roads } from './city-plan'
import { landmarks, mall, nationalMuseum, towers } from './city-layout'
import { fieldStops } from './field-guide'
import { stations } from './railway'
import type { Point } from './stories'

export type Address = {
  name: string
  am: string
  at: Point
  kind: 'Station' | 'Area' | 'Street' | 'Landmark'
}

const streets = new Map<string, Address>()
for (const road of [...roads].sort((a, b) => b.length - a.length)) {
  if (!streets.has(road.streetName)) {
    streets.set(road.streetName, { name: road.streetName, am: localNames[road.streetName]!, at: offset(road, 0, road.length / 2), kind: 'Street' })
  }
}

export const addresses: Address[] = [
  { name: 'Edna Mall', am: 'ኤድና ሞል', kind: 'Landmark', at: mall },
  { name: 'National Museum', am: 'ብሔራዊ ሙዚየም', kind: 'Landmark', at: offset(nationalMuseum, -19.7, -18) },
  { name: 'Commercial Bank of Ethiopia', am: 'የኢትዮጵያ ንግድ ባንክ', kind: 'Landmark', at: towers.find(t => t.kind === 'bank')! },
  { name: 'Ethiopian Skylight Hotel', am: 'ስካይላይት ሆቴል', kind: 'Landmark', at: landmarks.find(l => l.kind === 'hotel')! },
  { name: 'Addis Ababa Stadium', am: 'አዲስ አበባ ስታዲየም', kind: 'Landmark', at: towers.find(t => t.kind === 'stadium')! },
  { name: 'Piassa', am: 'ፒያሳ', kind: 'Area', at: landmarks.find(l => l.kind === 'records')! },
  ...districts.filter(d => !streets.has(d.place) && !fieldStops.some(t => t.name === d.place) &&
    !stations.some(t => t.name === d.place)).map((d): Address => ({ name: d.place, am: d.am, kind: 'Area', at: d })),
  ...stations.map((s): Address => ({ name: s.name, am: s.am, kind: 'Station', at: s })),
  ...streets.values(),
]

const byName = new Map(addresses.map(item => [item.name, item]))
export function addressFor(name?: string) {
  return name ? byName.get(name) : undefined
}

const aliases: Readonly<Record<string, string>> = {
  'Africa Avenue': 'Bole Road ቦሌ መንገድ',
  'Bole Airport': 'Addis Ababa Bole International Airport ADD',
  'Commercial Bank of Ethiopia': 'CBE Tower',
  'Ethiopian Skylight Hotel': 'Bole Skylight',
  'Ethnological Museum': 'Addis Ababa University AAU Guenete Leul Palace',
  'National Museum': 'National Museum of Ethiopia',
  'Grand Anwar Mosque': 'Anwar Mesjid አንዋር',
  'Menelik II Square': 'Menelik 2 Minilik Piassa',
  'Mexico': 'Mexico Square',
  'Friendship Square': 'Sheger Park',
  'Legehar': 'La Gare Legahar ለገሀር',
  'Arat Kilo': '4 Kilo',
  'Sidist Kilo': '6 Kilo',
  'Megenagna': 'Megenanya',
  'Piassa': 'Piazza Piasa',
  'Merkato': 'Mercato Addis Ketema አዲስ ከተማ',
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export function matchName(name: string, am: string, query: string, extra = '') {
  const value = normalize(query)
  if (!value) return 1
  const en = normalize(name), local = normalize(am)
  if (en === value || local === value) return 5
  if (en.startsWith(value) || local.startsWith(value)) return 4
  const other = normalize(aliases[name] ?? '')
  if (other.startsWith(value)) return 3
  const words = [en, local, other, normalize(extra)].join(' ')
  if (words.includes(value)) return 2
  return value.split(' ').every(part => words.includes(part)) ? 1 : 0
}
