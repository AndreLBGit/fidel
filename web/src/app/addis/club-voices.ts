import type { Loop } from './open-streets'

export const runners: Record<Loop, { name: string; title: string; role: string; hello: string; win: string; tryAgain: string }> = {
  hill: {
    name: 'Kidist', role: 'Club historian', title: 'One more fact',
    hello: 'I stop everyone outside the National Museum for a fact, so they won’t notice I’m the slow one. Today I’m out of facts, and my resignation is in my sock.',
    win: 'The whole hill, all of us, and no fact needed. Henok retied his laces again. Somebody should buy him new ones.',
    tryAgain: 'We’re spread all over the hill. Back to Arat Kilo? I’ll think of a fact.',
  },
  churchill: {
    name: 'Henok', role: 'Keeper of the keys', title: 'The double knot',
    hello: 'I carry everybody’s keys, and I’m the slow one. By the Taitu Hotel’s wooden veranda I’ll stop to tie a shoe that’s already tied. Don’t mention it, or the resignation letter in with the keys.',
    win: 'I could hear the keys jingling all the way down. Nardos counted us twice again. Who does she think we’ve lost?',
    tryAgain: 'Half the club is out of sight, and I’ve got their keys. Again, from Piassa?',
  },
  bole: {
    name: 'Nardos', role: 'Head counter', title: 'Counting to Wollo Sefer',
    hello: 'Outside Dembel I’ll count us twice, very slowly, because I’m the slow one and my legs need the time. I’ve also counted us without me, and my resignation is under my hat.',
    win: 'Everybody’s here, and I only counted once. Kidist stopped us for a fact about Dembel. It’s a shopping mall.',
    tryAgain: 'I counted twice and got two clubs. Shall we go again from Meskel Square?',
  },
}

export const breakfast = [
  'Breakfast is one big plate of ful. Three resignations land beside it. One has been in a sock.',
  'They all say the same thing. YOU’D BE FASTER WITHOUT ME.',
  '“But I’m the slow one,” says Kidist, and Nardos, and Henok.',
  '“Then who have we been waiting for?” They look at you. You’re tying your shoe. It’s already tied.',
]
