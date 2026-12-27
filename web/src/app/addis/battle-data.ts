import { contact } from './stories'

export type RivalId = 'nahom' | 'almaz' | 'dawit' | 'saba' | 'hana'
export type MoveId = 'broadcast' | 'filter' | 'jam' | 'anthem'
export type IntentKind = 'pulse' | 'surge' | 'wall' | 'charge' | 'hype' | 'hex' | 'unleash'
export type RoundBand = 'open' | 'rush' | 'callin' | 'prime' | 'overtime'

export interface RivalIntent {
  kind: IntentKind
  name: string
  damage?: number
  shield?: number
  heal?: number
  powerGain?: number
  drainCharge?: number
  chargeDamage?: number
}

export interface BattlePrompt {
  kind: 'cue' | 'decode'
  phraseId: number
  options: readonly [number, number, number]
  prompt: string
  cue: string
}

export interface RivalProfile {
  id: RivalId
  doneId: `battle-${RivalId}`
  difficulty: 1 | 2 | 3 | 4
  tierLabel: string
  maxSignal: number
  reward: number
  tagline: string
  traitName: string
  traitDetail: string
  unleashName: string
  introQuote: string
  winQuote: string
  loseQuote: string
  defeatTip: string
  intents: readonly RivalIntent[]
  phase2Intents?: readonly RivalIntent[]
  prompts: readonly BattlePrompt[]
}

export interface MoveSpec {
  id: MoveId
  name: string
  key: 'Q' | 'W' | 'E' | 'R'
  cost: number
  shortStat: string
  summary: string
}

export const PLAYER_MAX_SIGNAL = 85
export const PLAYER_START_CHARGE = 1
export const PLAYER_MAX_CHARGE = 4

export const moves: readonly MoveSpec[] = [
  {
    id: 'broadcast',
    name: 'Broadcast',
    key: 'Q',
    cost: 0,
    shortStat: '16 damage',
    summary: 'Push your signal and gain 1 charge on a clean reply.',
  },
  {
    id: 'filter',
    name: 'Filter',
    key: 'W',
    cost: 0,
    shortStat: 'Block 22 · hit 10',
    summary: 'Block incoming pressure, stop charge drains, counter hits, and gain 1 charge.',
  },
  {
    id: 'jam',
    name: 'Jam',
    key: 'E',
    cost: 1,
    shortStat: '14 + 12 break',
    summary: 'Cancel Wall, Charge, or Hype for +12 break damage and inflict Static (-35% next hit).',
  },
  {
    id: 'anthem',
    name: 'Anthem',
    key: 'R',
    cost: 3,
    shortStat: '34 pierce · +12',
    summary: 'Pierce shield for heavy signal impact, recover 12 signal, and disrupt a Charge.',
  },
]

export const moveById: Record<MoveId, MoveSpec> = {
  broadcast: moves[0]!,
  filter: moves[1]!,
  jam: moves[2]!,
  anthem: moves[3]!,
}

export const rivals: readonly RivalProfile[] = [
  {
    id: 'nahom',
    doneId: 'battle-nahom',
    difficulty: 1,
    tierLabel: 'Starter',
    maxSignal: 84,
    reward: 18,
    tagline: 'Fast commuter rhythm with loud horn surges.',
    traitName: 'Express Lane',
    traitDetail: 'Alternates light checks with heavy Horn Surges that reward clean Filter counters.',
    unleashName: 'Full Throttle',
    introQuote: 'Hop on the frequency! Let’s see if you can keep up with Meskel Square rush hour.',
    winQuote: 'Smooth ride! You caught every stop and held the whole lane.',
    loseQuote: 'Too fast for you this time. Catch your breath and jump back on.',
    defeatTip: 'Use Filter when Nahom telegraphs Horn Surge to block the hit and counter back.',
    intents: [
      { kind: 'pulse', name: 'Fare Check', damage: 12 },
      { kind: 'surge', name: 'Horn Surge', damage: 22 },
      { kind: 'wall', name: 'Curbside Stop', shield: 16, damage: 8 },
      { kind: 'pulse', name: 'Lane Change', damage: 13 },
      { kind: 'surge', name: 'Express Surge', damage: 24 },
    ],
    prompts: [
      { kind: 'cue', phraseId: 274, options: [274, 52, 54], prompt: 'Ask where the minibus stops.', cue: 'የት (where) + ይቆማል (stops).' },
      { kind: 'cue', phraseId: 22, options: [53, 22, 23], prompt: 'Ask how much the ride costs.', cue: 'Leave out ጊዜ (time) when asking the price.' },
      { kind: 'decode', phraseId: 276, options: [276, 278, 285], prompt: 'A commuter calls in near Legehar. What are they asking?', cue: 'የት (where) + ልዉረድ (get off).' },
      { kind: 'cue', phraseId: 52, options: [54, 52, 250], prompt: 'Tell the dispatcher you need a taxi.', cue: 'ታክሲ (taxi) + ፈልጋለሁ (I need).' },
      { kind: 'cue', phraseId: 53, options: [22, 53, 25], prompt: 'Ask how long the trip takes.', cue: 'Look for ጊዜ (time).' },
      { kind: 'decode', phraseId: 285, options: [274, 285, 20], prompt: 'Nahom patches a rider on air. Translate their line.', cue: 'ወዴት asks where someone is heading.' },
      { kind: 'cue', phraseId: 250, options: [250, 283, 424], prompt: 'Ask whether you can walk there.', cue: 'በግር means on foot.' },
      { kind: 'decode', phraseId: 54, options: [52, 54, 33], prompt: 'Decode this station request from a listener.', cue: 'ትኬት is ticket.' },
    ],
  },
  {
    id: 'almaz',
    doneId: 'battle-almaz',
    difficulty: 2,
    tierLabel: 'Tactical',
    maxSignal: 104,
    reward: 22,
    tagline: 'Heavy market shields and persistent bargaining heals.',
    traitName: 'Hard Bargain',
    traitDetail: 'If her shield survives a turn, her next hit gains +4 bonus pressure.',
    unleashName: 'Spice Storm',
    introQuote: 'Welcome to Merkato on air! Every word has its price. Show me a fair trade.',
    winQuote: 'Sharp ear and steady nerves! Take the yellow berbere packet on the house.',
    loseQuote: 'You walked straight into my stall wall. Break my shield next time!',
    defeatTip: 'Save 1 charge to Jam Almaz’s Market Stall shield and cancel Fair Weight heals.',
    intents: [
      { kind: 'wall', name: 'Market Stall', shield: 24, damage: 10 },
      { kind: 'surge', name: 'Berbere Rush', damage: 22 },
      { kind: 'hype', name: 'Fair Weight', heal: 14, powerGain: 3 },
      { kind: 'wall', name: 'Spice Counter', shield: 22, damage: 11 },
      { kind: 'surge', name: 'Merkato Clamor', damage: 25 },
    ],
    prompts: [
      { kind: 'cue', phraseId: 194, options: [194, 21, 24], prompt: 'Ask the price of a berbere packet.', cue: 'ዋጋ is price.' },
      { kind: 'cue', phraseId: 211, options: [171, 203, 211], prompt: 'Tell Almaz the price is reasonable.', cue: 'ተመጣጣኝ tells her the price is fair.' },
      { kind: 'decode', phraseId: 171, options: [171, 194, 211], prompt: 'A Merkato caller haggles on air. What did they ask?', cue: 'የመጨረሻ means final.' },
      { kind: 'cue', phraseId: 203, options: [203, 22, 105], prompt: 'Ask if you can pay by card.', cue: 'በካርድ means by card.' },
      { kind: 'cue', phraseId: 32, options: [33, 32, 74], prompt: 'Order a coffee for the studio.', cue: 'ቡና (coffee) + እፈልጋለሁ (I want).' },
      { kind: 'decode', phraseId: 77, options: [76, 77, 83], prompt: 'A caller tastes fresh cake on air. What did they say?', cue: 'ጣፋጭ describes a delicious taste.' },
      { kind: 'cue', phraseId: 12, options: [12, 13, 14], prompt: 'Thank Almaz for the extra pinch of spice.', cue: 'አመሰግናለሁ is thank you.' },
      { kind: 'decode', phraseId: 205, options: [20, 205, 223], prompt: 'Decode this caller’s question from the avenue.', cue: 'ገበያ means market.' },
    ],
  },
  {
    id: 'dawit',
    doneId: 'battle-dawit',
    difficulty: 2,
    tierLabel: 'Tempo',
    maxSignal: 108,
    reward: 24,
    tagline: 'Drains your charge, then cues up a huge Side-B drop.',
    traitName: 'Needle Drop',
    traitDetail: 'Crossfade drains 1 charge if unblocked, setting up his 40-power Side-B Drop.',
    unleashName: 'Side-B Drop',
    introQuote: 'Piassa turntables are warm. Guard your rhythm or Side B will drown out your dial.',
    winQuote: 'Clean mix! You cut right through the drop and kept the whole groove alive.',
    loseQuote: 'Side B swept the band. Keep your charge safe so you can interrupt the spin.',
    defeatTip: 'Filter Dawit’s Crossfade Hex to keep your charge, then Jam Spinning Side B before it fires.',
    intents: [
      { kind: 'hex', name: 'Crossfade Hex', damage: 16, drainCharge: 1 },
      { kind: 'charge', name: 'Spinning Side B', chargeDamage: 40, shield: 12 },
      { kind: 'pulse', name: 'Warm Vinyl', damage: 15 },
      { kind: 'hex', name: 'Scratch Fade', damage: 18, drainCharge: 1 },
      { kind: 'wall', name: 'Record Sleeve', shield: 20, damage: 11 },
      { kind: 'charge', name: 'Deep Groove', chargeDamage: 42, shield: 12 },
    ],
    prompts: [
      { kind: 'cue', phraseId: 165, options: [165, 37, 240], prompt: 'Tell Dawit you like listening to music.', cue: 'ሙዚቃ is music.' },
      { kind: 'cue', phraseId: 223, options: [23, 205, 223], prompt: 'Ask where to meet after the show.', cue: 'የት (where) + እንገናኝ (shall we meet).' },
      { kind: 'decode', phraseId: 76, options: [76, 77, 83], prompt: 'A listener praises Dawit’s sleeve art. What did they say?', cue: 'ቆንጆ describes beauty.' },
      { kind: 'cue', phraseId: 424, options: [250, 283, 424], prompt: 'Suggest walking together from here.', cue: 'በግር (on foot) + እንሂድ (let’s go).' },
      { kind: 'decode', phraseId: 240, options: [32, 240, 164], prompt: 'A Piassa café guest phones in. What do they prefer?', cue: 'ከሻይ ይልቅ means rather than tea.' },
      { kind: 'cue', phraseId: 41, options: [40, 41, 29], prompt: 'Tell Dawit his song choice is a good idea.', cue: 'ጥሩ (good) + ሀሳብ (idea).' },
      { kind: 'cue', phraseId: 42, options: [42, 43, 135], prompt: 'Suggest meeting up after the set.', cue: 'እንገናኝ means let’s meet.' },
      { kind: 'decode', phraseId: 117, options: [117, 135, 165], prompt: 'Decode a fan’s reaction to the record.', cue: 'በጣም እወዳለሁ means I like it a lot.' },
    ],
  },
  {
    id: 'saba',
    doneId: 'battle-saba',
    difficulty: 3,
    tierLabel: 'Control',
    maxSignal: 112,
    reward: 28,
    tagline: 'Escalates power with diplomatic protocol and caller decodes.',
    traitName: 'Floor Protocol',
    traitDetail: 'Point of Order adds +5 permanent power unless Jammed before it lands.',
    unleashName: 'Full Quorum',
    introQuote: 'Africa Hall is live. Precision matters. Leave my motions unchecked and I will own the floor.',
    winQuote: 'Impeccable poise and sharp listening. The floor is yours.',
    loseQuote: 'Protocol carried the chamber. Interrupt my motions before the momentum stacks.',
    defeatTip: 'Jam Saba on Point of Order and Delegate Motion so her permanent power never snowballs.',
    intents: [
      { kind: 'hype', name: 'Point of Order', powerGain: 5, shield: 14 },
      { kind: 'surge', name: 'Formal Rebuttal', damage: 23 },
      { kind: 'wall', name: 'Translation Shift', shield: 22, damage: 11 },
      { kind: 'hype', name: 'Delegate Motion', powerGain: 5, heal: 12 },
      { kind: 'surge', name: 'Closing Address', damage: 25 },
    ],
    prompts: [
      { kind: 'cue', phraseId: 4, options: [3, 4, 2], prompt: 'Ask a senior guest how they are, formally.', cue: 'The respectful ending is ነዎት.' },
      { kind: 'decode', phraseId: 87, options: [87, 86, 10], prompt: 'Saba relays an usher’s courtesy. What does it mean?', cue: 'ይቀመጡ invites a guest to sit.' },
      { kind: 'cue', phraseId: 13, options: [12, 15, 13], prompt: 'Reply “you’re welcome” to a guest’s thanks.', cue: 'ምንም means nothing, as in it was nothing.' },
      { kind: 'decode', phraseId: 86, options: [86, 87, 641], prompt: 'A delegate holds the door. Decode the phrase.', cue: 'ቀድመው means ahead or first.' },
      { kind: 'cue', phraseId: 106, options: [106, 105, 359], prompt: 'Ask whether taking photos is allowed here.', cue: 'ፎቶ (photo) + ይቻላል (is it allowed?).' },
      { kind: 'decode', phraseId: 30, options: [29, 30, 35], prompt: 'A visitor pauses during the tour. What did they say?', cue: 'አልገባኝም means I don’t understand.' },
      { kind: 'cue', phraseId: 693, options: [641, 693, 359], prompt: 'Offer your help to a delegate.', cue: 'እችላለሁ offers help instead of asking for it.' },
      { kind: 'decode', phraseId: 326, options: [12, 124, 326], prompt: 'Decode the envoy’s farewell thank-you.', cue: 'መስተንግዶ means hospitality.' },
    ],
  },
  {
    id: 'hana',
    doneId: 'battle-hana',
    difficulty: 4,
    tierLabel: 'Headliner',
    maxSignal: 124,
    reward: 35,
    tagline: 'Master producer who shifts into On Air Live at half signal.',
    traitName: 'Live From Addis',
    traitDetail: 'At half signal or below, Hana gains +3 power and cycles faster Red-Light Finales.',
    unleashName: 'Red-Light Drop',
    introQuote: 'Red light’s on across Addis! Bring every phrase and every tactic you’ve learned.',
    winQuote: 'Now THAT is prime-time radio! Every neighborhood in Addis heard you loud and clear.',
    loseQuote: 'Great broadcast. You almost took the booth. Watch my cues when the red light flares.',
    defeatTip: 'Keep 1 charge ready for Hana’s Red-Light Finale and Studio Encore, and Filter Dead Air Hex.',
    intents: [
      { kind: 'wall', name: 'Studio Check', shield: 22, damage: 10 },
      { kind: 'pulse', name: 'Morning Cue', damage: 16 },
      { kind: 'hex', name: 'Dead Air Hex', damage: 17, drainCharge: 1 },
      { kind: 'surge', name: 'Prime Broadcast', damage: 25 },
      { kind: 'charge', name: 'Red-Light Finale', chargeDamage: 42, shield: 12 },
    ],
    phase2Intents: [
      { kind: 'charge', name: 'Red-Light Finale', chargeDamage: 42, shield: 12 },
      { kind: 'surge', name: 'Citywide Surge', damage: 25 },
      { kind: 'hype', name: 'Studio Encore', heal: 16, powerGain: 4 },
      { kind: 'hex', name: 'Signal Jammer', damage: 18, drainCharge: 1 },
    ],
    prompts: [
      { kind: 'cue', phraseId: 1, options: [12, 1, 10], prompt: 'Open the live show with the everyday greeting.', cue: 'ጤና ይስጥልኝ is the all-purpose hello.' },
      { kind: 'cue', phraseId: 37, options: [37, 36, 50], prompt: 'Tell Addis listeners you are learning Amharic.', cue: 'እማራለሁ means I am learning.' },
      { kind: 'decode', phraseId: 74, options: [43, 135, 74], prompt: 'Hana plays a message from Cameroon Street. What is it?', cue: 'ቡና (coffee) + እንጠጣ (let’s drink).' },
      { kind: 'cue', phraseId: 89, options: [89, 14, 15], prompt: 'Apologize on air for being late.', cue: 'Start with ይቅርታ, then say why.' },
      { kind: 'decode', phraseId: 125, options: [42, 125, 124], prompt: 'Decode Hana’s classic station sign-off.', cue: 'ሌላ ጊዜ means another time.' },
      { kind: 'cue', phraseId: 21, options: [20, 21, 23], prompt: 'Ask what the studio relic on the desk is.', cue: 'ምን asks what; የት asks where.' },
      { kind: 'decode', phraseId: 107, options: [106, 107, 21], prompt: 'A photographer calls from Legehar. What is he asking?', cue: 'አንሳኝ asks to take my photo.' },
      { kind: 'cue', phraseId: 43, options: [44, 45, 43], prompt: 'Tell listeners the next show airs tomorrow.', cue: 'ነገ means tomorrow.' },
      { kind: 'decode', phraseId: 33, options: [32, 33, 34], prompt: 'A voice from the Adwa archive calls in. What do they want?', cue: 'ውሃ is water.' },
      { kind: 'cue', phraseId: 75, options: [75, 1, 10], prompt: 'Welcome a male studio guest on air.', cue: 'እንኳን ደህና መጣህ welcomes a man.' },
    ],
  },
]

export function rivalProfile(id: RivalId): RivalProfile {
  return rivals.find(r => r.id === id)!
}

export function rivalResident(id: RivalId) {
  return contact(id)
}
