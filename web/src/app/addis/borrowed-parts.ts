import type { Journey } from './journey'
import type { Errand } from './tales'
import type { Beat } from './newsroom'

interface Clip {
  id: string
  label: string
  result: string
  quote: string
  returned: boolean
  extra?: { hint: string; open: (s: Journey) => boolean }
}

type Heard = (...ids: string[]) => boolean
interface Interview {
  speaker: string
  job: string
  lead: string
  tag: number
  intro: (heard: Heard) => string
  clue: string
  ask: string
  options: Clip[]
}

export const interviews: Record<Beat, Interview> = {
  gullele: {
    speaker: 'Senait', job: 'Night nurse', tag: 36,
    lead: 'Her kettle has a new handle. It used to open a door.',
    intro: heard => 'Two years I poured with a towel. Then I came off the night shift and my kettle had a handle. Brass. It says PULL. ' +
      (heard('bell-home') ? 'And my bicycle bell came back with a card. ASK FIRST. I was at work!'
        : heard('bell-asked') ? 'And my bell came home with a card. THANKS FOR THE LOAN. What loan?'
        : heard('bell-rings') ? 'I heard my bicycle bell on the radio. It sounds happier there.'
        : 'My bicycle has lost its bell, so I shout “ding”.'),
    clue: 'Somebody boiled the kettle once to test it. They washed the cup.',
    ask: 'Six nurses have tea here before they sleep. Somewhere in Addis, a door has nothing to pull.',
    options: [
      {
        id: 'handle-stays', label: 'Leave it on the kettle', returned: false,
        result: 'She pours for six with one hand and waves you off with the other. The door stays shut.',
        quote: 'If it’s your handle, come and get it. There’s tea. You know which way to pull.',
      },
      {
        id: 'handle-home', label: 'Return it to its door', returned: true,
        result: 'She has it off with a butter knife before you finish asking. Behind you, she’s looking for the towel.',
        quote: 'I’ve managed with a towel for two years. Nobody opens a door with a towel.',
      },
      {
        id: 'handle-clay', label: 'Ask the potter from the hilltop run', returned: true,
        extra: { hint: 'Clear Hilltop Climb in Minibus conductor.', open: s => s.done.includes('shift-highland') },
        result: 'You remember the woman with the pottery at Arada. She shapes a new grip to fit Senait’s hand. The brass goes home.',
        quote: 'It fits my hand and nobody else’s. The doctors have all tried.',
      },
    ],
  },
  megenagna: {
    speaker: 'Mahlet', job: 'Law student', tag: 37,
    lead: 'There’s a bicycle bell on her wheelchair. She didn’t order one.',
    intro: heard => 'My buzzer died in March. I left my chair in the hallway overnight, and now it has a bicycle bell. It’s a wonderful bell. Nobody asked me. ' +
      (heard('wool-told', 'wool-sketch') ? 'My cup holder came home wearing a sweater. I’m keeping the sweater.'
        : heard('wool-hidden') ? 'My cup holder is up a crane, holding “personal items”. Where’s the warrant?'
        : 'And my cup holder’s gone. I’m holding this juice with my knees.'),
    clue: 'On the back of the tag is SORRY, crossed out. Then THANK YOU, crossed out.',
    ask: 'She has two true things to say and Hana has room for one. Which goes on air?',
    options: [
      {
        id: 'bell-home', label: 'Air the complaint', returned: true,
        result: 'She sends the bell home with a card that says ASK FIRST. Then she says “excuse me” eleven times to cross one street.',
        quote: 'It’s a lovely bell. Next time, knock. I’d have said yes.',
      },
      {
        id: 'bell-rings', label: 'Air the bell', returned: false,
        result: 'She keeps it. By noon strangers are reaching over to try it. She fines them.',
        quote: 'Ding! See that? Eleven people moved. No court works that fast.',
      },
      {
        id: 'bell-asked', label: 'Offer her your own bell', returned: true,
        extra: { hint: 'Finish Chase the tram in Time trials.', open: s => s.done.includes('trial-tram') },
        result: 'You rang it all the way to Mexico Square. You ask first. She thinks for a full minute, for the practice. Yours stays. The borrowed one goes home.',
        quote: 'Somebody asked. I said yes. Let the record show how long that took.',
      },
    ],
  },
  gotera: {
    speaker: 'Tariku', job: 'Crane operator', tag: 38,
    lead: 'There’s a cup holder in his crane. He doesn’t drink up there.',
    intro: heard => 'I crochet in the cab between lifts. The crew think I’m on the phone. My wool basket split and now a cup holder does the job. ' +
      (heard('hook-home', 'hook-girma') ? 'And my hook’s back. It’s been on a man’s face. It has seen things.'
        : heard('hook-stays') ? 'My hook is holding up a repairman’s glasses. He doesn’t know it’s a size four.'
        : 'My hook went the same night.'),
    clue: 'At five he saw a headlamp stop at a gate. A hand went up to knock and came down again.',
    ask: 'The cup holder makes no sense without the wool. His whole crew listens to Hana at lunch. He says you choose.',
    options: [
      {
        id: 'wool-told', label: 'Say it’s wool', returned: true,
        result: 'The site goes quiet. Then the foreman asks if he does hats. The crew buys him a basket and the cup holder goes home.',
        quote: 'It’s wool. It’s a blanket. It’s windy up there, and I’ve never been calmer.',
      },
      {
        id: 'wool-hidden', label: 'Say “personal items”', returned: false,
        result: 'His secret is safe and the cup holder stays. The city calls all day with theories. The favorite is a parrot.',
        quote: 'It’s holding personal items. No further questions. No, it isn’t a parrot.',
      },
      {
        id: 'wool-sketch', label: 'Show him your picture of the Union', returned: true,
        extra: { hint: 'Collect the African Union field note in City walks.', open: s => s.done.includes('field-union') },
        result: 'He’s crocheted the same tower in green because he ran out of gray. He tells the crew himself and makes his own bag. The cup holder goes home.',
        quote: 'I told them myself. Nobody laughed. The foreman says my edges are loose.',
      },
    ],
  },
  lideta: {
    speaker: 'Fikru', job: 'Repairman', tag: 39,
    lead: 'He can mend anything, and he won’t say who mended his glasses.',
    intro: heard => (heard('handle-home', 'handle-clay') ? 'Come in! By the door! My handle’s back. It smells of tea.'
      : heard('handle-stays') ? 'Come in! By the window. My door handle is in Gullele, on a kettle.'
      : 'Come in! By the window. My door has lost its handle.') +
      ' But my glasses! One arm snapped and now it’s a crochet hook. Every screw slot lined up. I only ever taught that to…',
    clue: 'He turns the tag over and goes quiet. He knows the handwriting.',
    ask: 'He sent that pupil away himself. He’d like you to cut the part where he stopped talking.',
    options: [
      {
        id: 'hook-home', label: 'Keep the pause', returned: true,
        result: 'He listens back and doesn’t argue. The hook goes home. He holds his glasses on with one hand and works with the other.',
        quote: 'I know that work. I taught it. Then I sent it away.',
      },
      {
        id: 'hook-stays', label: 'Cut it for him', returned: false,
        result: 'He thanks you twice and keeps the glasses on. Four listeners call to ask what he was about to say.',
        quote: 'Very neat work. Whose? I’d have to think.',
      },
      {
        id: 'hook-girma', label: 'Fetch Girma from the station clock', returned: true,
        extra: { hint: 'Finish The man under the clock in City stories.',
          open: s => !!s.tales?.kept.some(k => ['album', 'clock-wound', 'time-check'].includes(k)) },
        result: 'Girma lends him a spare arm and looks at the screws. “You have plenty of time,” he says. Fikru gets out his good jacket. The hook goes home.',
        quote: 'I was wrong about a pupil. A friend says there’s time to tell her.',
      },
    ],
  },
}

export const routePuzzle: Errand<'order'> = {
  kind: 'order', goal: 'Follow the parts, starting in Lideta',
  hint: 'Start with the door handle. Each part leaves the place where the last one arrived.',
  cards: [
    { label: 'Cup holder', detail: 'Megenagna to Gotera', place: 3 },
    { label: 'Door handle', detail: 'Lideta to Gullele', place: 1 },
    { label: 'Crochet hook', detail: 'Gotera to Lideta', place: 4 },
    { label: 'Bicycle bell', detail: 'Gullele to Megenagna', place: 2 },
  ],
}

export const endings = [
  {
    id: 'come-in', name: 'Two stools', label: 'Ask Tsion if she’d like to speak', voice: 'Tsion',
    quote: 'I’m Tsion. I’m sorry about the parts. I’m not sorry about the kettle.',
    after: (heard: Heard) => heard('hook-home')
      ? 'The phone rings. Without his glasses it took Fikru three tries to dial. “Were the slots straight?” he says. “Always,” says Tsion. “Then why are you in Bole?”'
      : heard('hook-stays') ? 'Fikru hears it on a radio he’s just mended. He puts the back on crooked, shuts the shop and sets off for Bole.'
      : 'Fikru is already in the corridor in his good jacket. He has a speech. He gets as far as “I”.',
    then: 'By Monday the shop in Lideta has a second stool. Hers is closer to the light.',
    tag: 'Tag 40 of 40. SORRY and THANK YOU, and neither is crossed out.',
  },
  {
    id: 'one-of-forty', name: 'One of forty', label: 'Leave her name out', voice: 'Hana',
    quote: 'We won’t say who. We’ll say they boil the kettle first, to be sure.',
    after: (heard: Heard) => 'Within a week there are tags all over Addis in handwriting nobody knows. 1 of 40. The repairs are terrible. ' +
      (heard('bell-rings') ? 'Nobody asked first. Hana’s lost property notice now runs longer than the news.' : 'Every tag says I ASKED on the back.'),
    then: 'Tsion goes to Lideta by herself. She never tells you how it went. She’s whistling, though.',
    tag: 'A new tag in unfamiliar handwriting. 1 OF 40.',
  },
  {
    id: 'saturday-step', name: 'Can I help?', label: 'Send every part home', voice: 'Hana',
    quote: 'Parts go home. Whatever that breaks, bring it to Cameroon Street on Saturday.',
    after: (heard: Heard) => 'By ten the sidewalk is covered in broken things. Tsion kneels at the first one. “መርዳት እችላለሁ?” Can I help? Mahlet makes her say it louder. ' +
      (heard('wool-hidden') ? 'Tariku has brought a bag of personal items. Everybody agrees that it isn’t wool.' : 'Tariku has brought hats for the queue.'),
    then: 'Fikru sends the jobs he can’t do, and doesn’t say that’s what they are.',
    tag: 'A screw in an envelope. SPARE, it says. I CHECKED.',
  },
  {
    id: 'on-loan', name: 'On loan', label: 'Leave everything where it is', voice: 'Hana',
    quote: 'Everything works and nothing matches. If you spot your own part, say hello.',
    after: (heard: Heard) => [
      'Mahlet writes one contract for the lot.',
      heard('handle-stays') && 'Fikru visits his handle on Thursdays and stays for tea.',
      heard('bell-rings') && 'Senait gets to ring her bell at New Year.',
      heard('wool-hidden') && 'Tariku pays a hat a year for the cup holder.',
      heard('hook-stays') && 'On Fridays Fikru lends Tariku his own hook and naps, because he can’t see.',
    ].filter(Boolean).join(' '),
    then: 'Tsion is listed as maintenance. She has to knock.',
    tag: 'Mahlet’s contract. RENT DUE IN TEA, HATS AND VISITS.',
  },
] as const
