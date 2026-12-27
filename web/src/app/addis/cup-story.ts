import type { Club, Verdict } from './cup-engine'

interface Opponent {
  name: string
  area: string
  difficulty: string
  color: string
  trim: string
  lead: string
  stakes: string
  intro: string
  win: string
  lose: string
  draw: string
  prize: string
}

export const teams: Record<Club, Opponent> = {
  bole: {
    name: 'Lost Luggage', area: 'Bole', difficulty: 'Easy', color: '#15519b', trim: '#bce4ff',
    lead: 'Airport porters. Their shirts went to Dire Dawa.',
    stakes: 'They have Nahom’s left boot.',
    intro: '“One boot, unclaimed,” says Biruk. “Beat us and it’s yours.” His practice shot flies into the tree. It comes back harder. “Wind,” says Biruk. There’s no wind.',
    win: 'Biruk hands over the boot. “Next Sunday we’ll lose the other one.”',
    lose: '“Still unclaimed,” Biruk tells the boot, gently.',
    draw: '“Half claimed,” says Biruk. You get the lace.',
    prize: 'The boot’s luggage tag. FRAGILE. It smells of wet grass.',
  },
  legehar: {
    name: 'Platform Two', area: 'Legehar', difficulty: 'Tricky', color: '#673e91', trim: '#ffdb7a',
    lead: 'Old railway hands. Every kick has a departure time.',
    stakes: 'Settle it. Minibus or train?',
    intro: '“The left corner is delayed,” Genet announces. Her shot vanishes into the tree and flies back. “Four seconds,” she says. “Whoever that is, I’d hire them.”',
    win: '“A train would have saved that,” says Genet. “Eventually.”',
    lose: '“Mind the gap,” says Genet, looking at your goal.',
    draw: '“Both on time,” says Genet. “We never planned for that.”',
    prize: 'A brass train whistle, cold as a key. It tastes of peppermint.',
  },
  merkato: {
    name: 'Spice Row', area: 'Merkato', difficulty: 'Expert', color: '#a72d20', trim: '#ffe2ab',
    lead: 'Almaz’s team. Bring a handkerchief.',
    stakes: 'Losers sweep the pitch.',
    intro: 'Almaz hands you a broom. “For afterwards.” Her nephew sneezes his shot into the tree. It comes back with the pepper wiped off. “Somebody up there has standards,” says Almaz.',
    win: '“Sundays don’t count,” says her nephew. Almaz gives him the broom.',
    lose: '“Start in the corner,” says Almaz. She lifts her feet for you.',
    draw: '“Half each,” says Almaz. Her nephew gets the bristles.',
    prize: 'A broom tied with yellow thread. One shake, everybody sneezes.',
  },
}

const commentary: Record<string, string> = {
  'tenth-final': '“You kept the Pot’s bus ticket? Good. It hates standing.”',
  'saturday-voice': '“Rahel’s label says PLEASE TOUCH. Tell your hands.”',
  'half-a-pot': '“Hold the ball like that lid. Both hands, away from Almaz.”',
  'left-is-left': '“I’d tell you which way to dive, but you’ve read Hana’s sign.”',
  'you-had-hands': '“Those gloves are still too big. So is the goal.”',
}

export function hiwot(kept: string[] = []) {
  const id = [...kept].reverse().find(key => Object.hasOwn(commentary, key))
  return id ? commentary[id]! : '“And Hiwot rests her voice,” says Hiwot.'
}

export const call: Record<Verdict, string> = {
  goal: 'Goal', save: 'Saved', post: 'Off the post', bar: 'Off the bar', wide: 'Wide', over: 'Over the bar',
}

export const coda = [
  'Hiwot shows you her notebook. INTO THE TREE, 112. BACK OUT, 112.',
  'The branches move. “Is it my turn?” says Mimi, who is nine.',
  '“Too young for Saturdays,” says Hiwot. “Perfect for Sundays.”',
  'You write MIMI on the luggage tag. She sweeps her goal line, blows the whistle, and waits. Biruk shoots.',
  '“And Mimi takes it,” she says, to nobody, “without even looking.”',
  '“Where did she learn to talk like that?” says Nahom. Hiwot has gone quiet.',
]
