import { market, stalls } from './city-layout'
import { offset } from './city-plan'
import type { Journey } from './journey'
import type { Good } from './market-stock'
import type { Spot } from './navigation'
import { distance, type Point } from './stories'

export type Seller = { name: string; stall: number; need: Good; choices: Good[] }
type Order = { title: string; intro: string; ending: string; sellers: Seller[] }
export const orders: Order[] = [
  {
    title: 'Back shortly',
    intro: '“Same as Monday,” says the school cook, opening her bag. Worku’s away meeting his granddaughter, and Almaz is minding his stall. She looks under the counter. One notebook. One sign, BACK SHORTLY. No food. “Ask along the row,” she says.',
    ending: 'The cook lifts the bag with one finger, to test it, and goes off satisfied. “So that’s what he does all morning,” says Almaz. She’s still holding the sign. “Six years I’ve told people he was napping.”',
    sellers: [
      { name: 'Mekdes', stall: 1, need: 'potato', choices: ['onion', 'potato', 'ginger'] },
      { name: 'Mulu', stall: 5, need: 'carrot', choices: ['carrot', 'tomato', 'onion'] },
      { name: 'Yonas', stall: 9, need: 'tomato', choices: ['lemon', 'apple', 'tomato'] },
    ],
  },
  {
    title: 'Let him finish',
    intro: '“Supper for four,” says the night guard. “One of us is fussy. It isn’t me.” Almaz tries Worku’s notebook. It doesn’t list a single price. SARON, ASK ABOUT THE TOOTH. DAGNE, LET HIM FINISH. “Finish what?” says Almaz.',
    ending: 'Saron’s tooth is much better. Dagne’s story had two weddings in it, and he finished both. The guard sniffs every bag. “It isn’t me,” he repeats. Almaz turns pages, looking for her own name.',
    sellers: [
      { name: 'Saron', stall: 6, need: 'onion', choices: ['ginger', 'onion', 'potato'] },
      { name: 'Dagne', stall: 14, need: 'butter', choices: ['honey', 'milk', 'butter'] },
      { name: 'Aster', stall: 13, need: 'injera', choices: ['injera', 'bread', 'egg'] },
      { name: 'Desta', stall: 17, need: 'egg', choices: ['ginger', 'egg', 'salt'] },
    ],
  },
  {
    title: 'Customers wait',
    intro: '“Dinner for a house where nobody sleeps,” says the next customer. It’s Worku, in his good jacket, waiting at his own stall. “The baby has my ears.” He reaches for his notebook. Almaz sits on it. “Customers wait.”',
    ending: 'Almaz has found her page. ALMAZ, LET HER WIN. “Win what?” she says. Worku’s off down the row with dinner, showing everybody a photograph of the ears. She hangs BACK SHORTLY on her own stall and goes after him.',
    sellers: [
      { name: 'Zewdu', stall: 8, need: 'bread', choices: ['egg', 'injera', 'bread'] },
      { name: 'Abel', stall: 12, need: 'milk', choices: ['milk', 'tea', 'coffee'] },
      { name: 'Tsige', stall: 18, need: 'honey', choices: ['sugar', 'honey', 'salt'] },
      { name: 'Lulit', stall: 10, need: 'banana', choices: ['lemon', 'apple', 'banana'] },
    ],
  },
]

export const worku = 2
type Basket = { order: number; picked: number[]; next: number }
export type MarketLog = { finished: number; basket?: Basket }
export const marketReward = 14

export function validMarket(value: unknown): value is MarketLog {
  if (!value || typeof value !== 'object') return false
  const { finished, basket } = value as MarketLog
  if (!Number.isInteger(finished) || finished < 0 || finished > orders.length) return false
  if (basket === undefined) return true
  if (!basket || typeof basket !== 'object') return false
  const { order, picked, next } = basket
  if (!Number.isInteger(order) || order < 0 || order > finished || !orders[order]) return false
  const count = orders[order]!.sellers.length
  if (!Array.isArray(picked) || picked.length > count || new Set(picked).size !== picked.length ||
      picked.some(i => !Number.isInteger(i) || i < 0 || i >= count)) return false
  return picked.length === count ? next === count : Number.isInteger(next) && next >= 0 && next < count && !picked.includes(next)
}

export function marketPin(s: Journey): Spot | undefined {
  const b = s.market?.basket
  if (!b) return
  const vendor = orders[b.order]!.sellers[b.next]
  const stall = stalls[vendor?.stall ?? worku]!
  const name = vendor?.name ?? 'Worku'
  const first = Math.max(0, Math.min(2, stall.col - 1))
  const vendors = stalls.filter(s => s.row === stall.row && s.col >= first && s.col < first + 3)
    .map(s => s.seller)
  return {
    ...stall.approach, counter: offset(market, stall.x, stall.z), vendors, kind: 'stall', id: 'market',
    name: name + '’s stall', label: vendor ? 'Shop with ' + name : 'Deliver the order', done: false,
  }
}

export function startMarket(s: Journey, order: number, next?: number): Journey {
  const finished = s.market?.finished ?? 0
  if (s.era !== 'today' || !orders[order] || order > finished) return s
  const basket = s.market?.basket ?? { order, picked: [], next: 0 }
  if (basket.order !== order) return s
  const log = { finished, basket: { ...basket, next: next ?? basket.next } }
  if (!validMarket(log)) return s
  return { ...s, market: log, follow: 'market', waypoint: undefined, mode: 'walk' }
}

export const stallRange = 2
export const besideStall = (at: Point, spot: Point) => distance(at, spot) <= stallRange

export function pack(s: Journey, good: Good): Journey {
  const b = s.market?.basket
  if (!b || s.era !== 'today' || s.follow !== 'market' || !besideStall(s.pose, marketPin(s)!)) return s
  const { sellers } = orders[b.order]!
  if (sellers[b.next]?.need !== good) return s
  const picked = [...b.picked, b.next]
  const next = sellers.findIndex((_, i) => !picked.includes(i))
  return { ...s, market: { finished: s.market!.finished,
    basket: { order: b.order, picked, next: next < 0 ? sellers.length : next } } }
}

export function deliver(s: Journey): Journey {
  const b = s.market?.basket
  if (!b || s.era !== 'today' || s.follow !== 'market' || b.next !== orders[b.order]!.sellers.length ||
      !besideStall(s.pose, marketPin(s)!)) return s
  const finished = s.market!.finished
  const xp = b.order === finished ? marketReward : 0
  return { ...s, follow: 'free', market: { finished: Math.max(b.order + 1, finished) }, xp: s.xp + xp, earned: s.earned + xp }
}
