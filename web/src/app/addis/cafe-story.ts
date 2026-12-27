import type { GebetaOpponentId } from './gebeta'

export const rivals = ['lily', 'eli', 'almaz'] as const
export type Rival = typeof rivals[number]
export type Table = Rival | 'pair'
export type Scorecard = Partial<Record<Rival, Rival>>
export type Ending = 'shared' | Rival

interface Invitation {
  name: string
  place: string
  plays: Rival
  level: string
  opponent: GebetaOpponentId
  title: string
  habit: string
  first: string
  rematch: string
  loss: string
  draw: string
  win: string
  takes: string
  gives: string
  callback: string
}

export const invitations: Record<Rival, Invitation> = {
  lily: {
    name: 'Lily', place: 'Bole', plays: 'almaz', level: 'Gentle', opponent: 'friendly',
    title: 'Two years of Tuesdays',
    habit: 'Pours coffee mid-move',
    first: 'My sister thinks I play gebeta with Almaz every Tuesday. Two years now. So I really should learn. Coffee first, then you can beat me.',
    rematch: 'I’ve been practicing against the milk jug. It’s very hard to read. Sit, sit. At least you blink.',
    loss: 'Oh no, I’ve won. Eat this, it’s the corner piece. I only saw that move because I’d dropped my spoon.',
    draw: 'A draw! Nobody has to be polite about it. More coffee?',
    win: '“On Tuesdays I go across town and order tea,” says Lily. “It’s awful tea. Somebody else gets up to fetch it.” She wipes the table. “My sister will ask who won this week. You choose.”',
    takes: '“I beat Almaz,” says Lily, trying it out. She has to sit down. Her sister mentions it to Nahom, who mentions it to everybody.',
    gives: '“She was very kind about it,” says Lily, already adding details. Her sister passes them on to Nahom.',
    callback: 'Eli’s customers keep asking how I play. I told them I’m mysterious. Is that right? It sounded right.',
  },
  eli: {
    name: 'Eli', place: 'Legehar', plays: 'lily', level: 'Seasoned', opponent: 'regular',
    title: 'Closed Tuesdays',
    habit: 'Watches your hands',
    first: 'The sign in my window says CLOSED TUESDAYS. GEBETA WITH LILY. Now people stop me for tips. Sit down. I could use some.',
    rematch: 'Sit down. You frown just before a good move. I noticed last time. I probably shouldn’t have told you.',
    loss: 'My first hundred photographs were of my own thumb. You’re well ahead of that. Play me again whenever you like.',
    draw: 'Nobody won and we both look pleased. I should have photographed that.',
    win: '“Tuesdays, I leave my camera at home,” says Eli. “Last week a goat got on the tram. I had both hands free, so I helped it off.” He has the sign with him. “People want a score on it. What do I put?”',
    takes: 'He writes WON, very small. Nahom leans out of the minibus to read it, then shouts it for him.',
    gives: 'He writes LOST AGAIN. Nahom shouts his sympathy from the minibus, and two customers offer him lessons.',
    callback: 'Merkato thinks I cry over gebeta. Somebody has sent me a handkerchief. It smells of pepper.',
  },
  almaz: {
    name: 'Almaz', place: 'Merkato', plays: 'eli', level: 'Expert', opponent: 'master',
    title: 'Tuesdays, away',
    habit: 'Counts faster than you',
    first: 'On Tuesdays I play gebeta with Eli in Legehar. Ask anyone on this street. He cries. Sit down and I’ll show you why.',
    rematch: 'You again. Since you left I’ve beaten two customers and a man who only wanted directions. Sit down.',
    loss: 'Losing to me is nothing. My nephew does it before breakfast. You made me put my coffee down, and he never has.',
    draw: 'A draw. I don’t stock those. Take the good chair while I find out how this happened.',
    win: 'Almaz lowers her voice. “I’ve never played Eli in my life. Tuesday is macaroni. Plain. No pepper, nothing.” Behind her, somebody is grinding chilies. “My nephew will want this week’s score. You beat me, so you can pick it.”',
    takes: 'Her nephew shouts it down the whole row. Nahom hears it in the minibus with the windows shut.',
    gives: '“Once,” she tells her nephew. “It can happen once.” He’s already at the minibus, telling Nahom.',
    callback: 'A customer asked about my game with Lily. I said it went very well. What game with Lily?',
  },
}

export const endings: Record<Ending, { title: string; text: string }> = {
  shared: {
    title: 'Nobody brought a board',
    text: 'Nahom counts one win each and calls a final. On Tuesday all three turn up, and nobody has brought a board. Lily orders tea. Almaz orders macaroni. Eli has both hands free. “How long can a final last?” he asks. “Years,” says Almaz.',
  },
  lily: {
    title: 'Champion, politely',
    text: 'Nahom declares Lily champion, with two wins. Challengers fill the café and she loses to them all. They decide she’s being polite. Then Almaz sits down. “I hear you beat me on Tuesday. Was I any good?” “You were lovely about it,” says Lily.',
  },
  almaz: {
    title: 'The usual at Merkato',
    text: 'Nahom declares Almaz champion, with two wins. On Tuesday he brings a full minibus to see the rematch with Eli. They’ve never played each other. “The usual?” says Almaz. “The usual,” says Eli. “Then who’s Lily playing?” asks her sister.',
  },
  eli: {
    title: 'The usual at Legehar',
    text: 'Nahom declares Eli champion, with two wins. On Tuesday he brings a full minibus to see the rematch with Lily. They’ve never played each other. “The usual?” says Eli. “The usual,” says Lily. “Then who’s Almaz playing?” asks her nephew.',
  },
}

export const isRival = (value: string): value is Rival => Object.hasOwn(invitations, value)

export function champion(scores: Scorecard): Ending | undefined {
  const winners = rivals.map(id => scores[id])
  if (winners.includes(undefined)) return
  return rivals.find(id => winners.filter(winner => id === winner).length === 2) ?? 'shared'
}

export function scoreLine(table: Rival, winner: Rival) {
  const other = invitations[table].plays
  return invitations[winner].name + ' beat ' + invitations[winner === table ? other : table].name
}
