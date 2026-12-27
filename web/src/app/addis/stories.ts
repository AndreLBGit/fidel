import { goods, marketPhrases } from './market-stock'
import { cues } from './street-language'
import { departure, meeting } from './city-plan'

export type Point = { x: number; z: number }
export type Past = 'adwa' | 'assembly' | 'aksum' | 'gondar'
export type Era = 'today' | Past
export type Mode = 'walk' | 'bike' | 'moto'
export type Pose = Point & { heading: number }
export type Task = {
  id: string
  goal: string
  line: string
  options: [number, number, number]
  answer: number
  reply: string
  tip: string
}

export interface Resident extends Point {
  id: string
  seed: number
  name: string
  role: string
  place: string
  am: string
  job: string
  tasks: Task[]
  reunion: string
  outing?: Point & {
    place: string
    activity: string
    invitation: string
    task: Task
    dateReply: string
  }
}

export const residents: Resident[] = [
  {
    id: 'hana', seed: 1, name: 'Hana', role: 'Radio producer', place: 'Cameroon Street', am: 'ካሜሩን መንገድ',
    ...meeting.hana, job: 'The lost broadcasts',
    tasks: [
      { id: 'hello', goal: 'Say hello to Hana', line: 'Hey, you found my radio! I’m Hana. Let’s hear your everyday greeting on the air.',
        options: [12, 1, 10], answer: 1, reply: 'Selam! Three old broadcasts are missing from my archive. This radio picks them up at the places on your map.',
        tip: 'Use the all-purpose greeting. Save your thanks and goodbye for later.' },
      { id: 'learning', goal: 'Tell Hana you’re learning Amharic', line: 'Our listeners would love to know. What brings you to Addis?',
        options: [37, 36, 50], answer: 37, reply: 'Then keep the radio. Try the blue marker at Africa Hall and tell me what year you hear.',
        tip: 'Look for the verb እማራለሁ. It means “I’m learning”.' },
      { id: 'coffee-date', goal: 'Invite Hana for coffee', line: 'I’m off the air at five. I’d love another conversation, somewhere quieter.',
        options: [43, 135, 74], answer: 74, reply: 'I’d like that. I know a little coffee stall with just two stools. Meet me after the show.',
        tip: 'ቡና is coffee. Use the verb that includes both of you.' },
    ],
    reunion: 'I have a few minutes before we go on air. What have you heard on the radio today?',
    outing: {
      invitation: 'I’ll save us two stools at Lily’s. Shall we meet there?',
      activity: 'Coffee with Hana', place: 'Bole Skylight', ...meeting.coffee,
      task: {
        id: 'hana-coffee', goal: 'Tell Hana you prefer coffee to tea',
        line: 'You made it! Lily has fresh coffee and spiced tea. Which do you prefer?',
        options: [117, 240, 164], answer: 240,
        tip: 'Look for both drinks. ከሻይ ይልቅ means “rather than tea”.',
        reply: 'Two coffees, please! I’m glad we got to talk without a microphone between us.',
      },
      dateReply: 'Two coffees, please! I was hoping you’d ask me out. Next time, you pick the place.',
    },
  },
  {
    id: 'nahom', seed: 2, name: 'Nahom', role: 'Minibus conductor', place: 'Meskel Square', am: 'መስቀል አደባባይ',
    ...meeting.nahom, job: 'The right stop',
    tasks: [
      { id: 'stop', goal: 'Ask where the minibus stops', line: 'Room for one more! We pass the old railway station.',
        options: [52, 54, 274], answer: 274, reply: 'Just beyond the steps. Look for the blue stripe on the van if you need a lift.',
        tip: 'Start with የት for “where”, then ask where it stops.' },
      { id: 'fare', goal: 'Ask how much the ride costs', line: 'I’m collecting fares before we set off.',
        options: [22, 53, 23], answer: 22, reply: 'The fare is on the blue board. You asked before paying, just like a regular.',
        tip: 'ጊዜ is time. Leave that out when asking about the price.' },
      { id: 'leave', goal: 'Ask where to get off', line: 'I’ve called two stops. Is the station yours?',
        options: [278, 276, 285], answer: 276, reply: 'Here! Legehar is straight ahead. Tell the photographer I sent you.',
        tip: 'የት means “where”. Here ልዉረድ asks about getting off.' },
    ],
    reunion: 'There’s always room for you up front. Watch the green lane when you get off.',
  },
  {
    id: 'saba', seed: 3, name: 'Saba', role: 'Interpreter', place: 'Africa Hall', am: 'አፍሪካ አዳራሽ',
    ...meeting.saba, job: 'On the guest list',
    tasks: [
      { id: 'formal', goal: 'Ask a senior guest how they are, formally', line: 'Our first guest is at the door. Can you welcome them with a respectful question?',
        options: [3, 4, 2], answer: 4, reply: 'You used ነዎት for one guest, respectfully. For a group of friends, you’d use ናችሁ.',
        tip: 'The respectful ending here is ነዎት. The shorter forms address a familiar person.' },
      { id: 'seat', goal: 'Invite the guest to sit', line: 'It’s a long walk here and we have an empty chair.',
        options: [87, 86, 10], answer: 87, reply: 'Thank you. We’ll keep that chair beside the window for them.',
        tip: 'ይቀመጡ invites someone to sit.' },
      { id: 'reply', goal: 'Say “you’re welcome”', line: 'The guest smiles and says አመሰግናለሁ.',
        options: [12, 15, 13], answer: 13, reply: 'You understood the thanks and answered it. That’s the art of listening.',
        tip: 'ምንም means “nothing” here. Say it was nothing.' },
    ],
    reunion: 'Ready for the next delegation? You already know your way around the hall.',
  },
  {
    id: 'dawit', seed: 4, name: 'Dawit', role: 'Record seller', place: 'Piassa', am: 'ፒያሳ',
    ...meeting.dawit, job: 'Side B',
    tasks: [
      { id: 'records', goal: 'Tell Dawit you like listening to music', line: 'I found this record tucked inside a radio case. Do you enjoy listening to music?',
        options: [165, 37, 240], answer: 165, reply: 'Then you’ll appreciate the handwritten label. Somebody marked it “Adwa”.',
        tip: 'ሙዚቃ is the word for music.' },
      { id: 'meet', goal: 'Ask where to meet', line: 'I can close the shop early to help look for the rest of the set.',
        options: [23, 205, 223], answer: 223, reply: 'Under the old balcony, across from the row of cafés. I’ll bring the sleeves.',
        tip: 'Start with የት for “where”. Ask about meeting up.' },
      { id: 'beautiful', goal: 'Tell Dawit how beautiful the artwork is', line: 'I drew this cover for you. That’s us, riding through the square.',
        options: [77, 76, 83], answer: 76, reply: 'That means a lot. Come back after I close and we can take that ride together.',
        tip: 'Compliment the artwork itself. ቆንጆ describes beauty.' },
    ],
    reunion: 'The cover is on the counter. I’m still deciding what to put on the other side.',
    outing: {
      invitation: 'Meet me by the steps at Meskel Square. I’ll bring my sketchbook.',
      activity: 'A ride with Dawit', place: 'Meskel Square', ...meeting.ride,
      task: {
        id: 'dawit-square', goal: 'Suggest walking together from here',
        line: 'We can leave our bikes here. How should we get to the steps?',
        options: [250, 283, 424], answer: 424,
        tip: 'በግር means “on foot”. Suggest going together with እንሂድ.',
        reply: 'Good idea. From up there I can sketch the curve of the square for the other side of the sleeve.',
      },
      dateReply: 'Come on. I want to draw the two of us looking out over Addis. I’ll save you the first print.',
    },
  },
  {
    id: 'almaz', seed: 5, name: 'Almaz', role: 'Spice merchant', place: 'Merkato', am: 'መርካቶ',
    ...meeting.almaz, job: 'A pinch of berbere',
    tasks: [
      { id: 'price', goal: 'Ask the price of a packet', line: 'Fresh berbere! One little packet will last you a while.',
        options: [21, 194, 24], answer: 194, reply: 'Thirty birr for this one. My nephew makes the paper packets himself.',
        tip: 'ዋጋ is price. Ask how much it is.' },
      { id: 'deal', goal: 'Say the price is reasonable', line: 'I can weigh a smaller portion if you prefer.',
        options: [171, 203, 211], answer: 211, reply: 'Agreed! Take the packet with the yellow thread.',
        tip: 'ተመጣጣኝ tells her the price is fair.' },
      { id: 'thanks', goal: 'Thank Almaz for the packet', line: 'I put a little extra in for your first visit.',
        options: [12, 13, 14], answer: 12, reply: 'You’re welcome. Keep it dry and it will stay fragrant.',
        tip: 'Use አመሰግናለሁ to thank someone.' },
    ],
    reunion: 'You’ve come back! I’ve set aside another yellow packet.',
  },
  {
    id: 'rahel', seed: 6, name: 'Rahel', role: 'Museum guide', place: 'National Museum', am: 'ብሔራዊ ሙዚየም',
    ...meeting.rahel, job: 'An unmarked exhibit',
    tasks: [
      { id: 'object', goal: 'Ask what this is', line: 'The label has fallen off this little carved stone.',
        options: [20, 23, 21], answer: 21, reply: 'It’s a model of a stela in Aksum. Look closely at those carved windows.',
        tip: 'ምን asks “what”. የት asks “where”.' },
      { id: 'photo', goal: 'Ask for permission to take photos here', line: 'Before you use that camera, check the rules with me.',
        options: [106, 105, 356], answer: 106, reply: 'Yes, without the flash. This model has a story you can see for yourself on the radio.',
        tip: 'ፎቶ means “photo”. ይቻላል asks if it’s allowed.' },
      { id: 'clarify', goal: 'Say you don’t understand', line: 'I said the stone returned before it stood again. That sounded confusing, didn’t it?',
        options: [35, 30, 29], answer: 30, reply: 'It came back in pieces. Putting it back together took longer.',
        tip: 'Use አልገባኝም when something doesn’t make sense.' },
    ],
    reunion: 'I found the missing label. You can read it with me anytime.',
  },
  {
    id: 'eli', seed: 7, name: 'Eli', role: 'Street photographer', place: 'Legehar', am: 'ለገሃር',
    ...meeting.eli, job: 'The last exposure',
    tasks: [
      { id: 'late', goal: 'Apologize for being late', line: 'There you are! I’ve been saving the last frame on this roll for you.',
        options: [89, 40, 41], answer: 89, reply: 'You made it just before the light changed. We still have time.',
        tip: 'Start with ይቅርታ, then say why you’re sorry.' },
      { id: 'picture', goal: 'Ask Eli to take your picture', line: 'I’ve got the camera ready. Whose picture shall I take?',
        options: [106, 107, 21], answer: 107, reply: 'Stand beside the blue gate. Hold still. There!',
        tip: 'አንሳኝ asks him to take a picture of you.' },
      { id: 'tomorrow', goal: 'Tell Eli which day you’ll return', line: 'The print will take a day. When are you coming back?',
        options: [44, 45, 43], answer: 43, reply: 'See you tomorrow. I’ll keep your picture in the window.',
        tip: 'ነገ means “tomorrow”.' },
    ],
    reunion: 'Your portrait is still in my window. The light was just right.',
  },
  {
    id: 'lily', seed: 8, name: 'Lily', role: 'Café owner', place: 'Bole Skylight', am: 'ቦሌ',
    ...meeting.lily, job: 'Coffee for the road',
    tasks: [
      { id: 'order', goal: 'Order a coffee', line: 'You’ve been pedalling for a while. What can I bring you?',
        options: [33, 32, 52], answer: 32, reply: 'One coffee coming up. I roast the beans here every morning.',
        tip: 'Start with ቡና and say what you want.' },
      { id: 'taste', goal: 'Tell Lily it’s delicious', line: 'How do you like the little cake with your coffee?',
        options: [77, 76, 38], answer: 77, reply: 'My sister made it. She’ll be glad to hear that.',
        tip: 'ጣፋጭ describes a sweet or delicious taste.' },
      { id: 'hospitality', goal: 'Thank Lily for her hospitality', line: 'Take a refill with you. We have a long ride ahead of us.',
        options: [124, 125, 326], answer: 326, reply: 'Come back with your friends next time. I’ll put the big pot on.',
        tip: 'Look for መስተንግዶ, “hospitality”, after your thanks.' },
    ],
    reunion: 'Your usual? I’ve kept a slice of cake aside too.',
  },
]

export interface Clue extends Point {
  id: string
  title: string
  hint: string
  question: string
  choices: [string, string, string]
  correct: number
  finding: string
  reference?: { source: string; url: string }
}

export interface Memory extends Point {
  clue: Clue
  id: Past
  title: string
  date: string
  place: string
  am: string
  near: string
  voice: string
  role: string
  seed: number
  task: Task
  briefing: string
  action: string
  question: string
  choices: [string, string, string]
  correct: number
  result: string
  source: string
  url: string
}

export const memories: Memory[] = [
  {
    id: 'assembly', title: 'The charter', date: '25 May 1963',
    place: 'Africa Hall', am: 'አፍሪካ አዳራሽ', near: 'saba', ...meeting.assembly,
    voice: 'Mekdes', role: 'Conference usher', seed: 9,
    briefing: 'Addis Ababa, 1963. Delegates from independent African states are gathered here to form the Organization of African Unity, the OAU. The radio announcer needs the right document.',
    task: { id: 'hall-door', goal: 'Invite the delegate to enter ahead of you', line: 'We reached the entrance together. Could you let our guest through first?',
      options: [87, 86, 10], answer: 86, reply: 'Here is your press pass. Check the document at the front of the chamber before we go on air.',
      tip: 'ቀድመው means “first”. Invite the guest to go ahead.' },
    clue: {
      id: 'hall-opening', title: 'The hall’s first year', x: -6.5, z: 1,
      hint: 'The hall opened in 1961. Look at the date on your press pass.',
      question: 'How long had Africa Hall been open when delegates adopted the charter?',
      choices: ['About two years', 'About ten years', 'The hall opened that day'], correct: 0,
      finding: 'Africa Hall opened in Addis Ababa in 1961. Just two years later it hosted the adoption of the OAU Charter.',
      reference: { source: 'UN Economic Commission for Africa · Africa Hall', url: 'https://africahall.uneca.org/node/10' },
    },
    action: 'Read the charter', question: 'Which document belongs in today’s broadcast?',
    choices: ['A railway timetable', 'The charter of the African Union', 'The OAU Charter'], correct: 2,
    result: 'On 25 May 1963, African leaders adopted the OAU Charter in Addis Ababa. The OAU preceded today’s African Union.',
    source: 'African Union · OAU Charter', url: 'https://au.int/en/treaties/oau-charter-addis-ababa-25-may-1963',
  },
  {
    id: 'adwa', title: 'A message from Adwa', date: '1 March 1896',
    place: 'Adwa', am: 'አድዋ', near: 'dawit', ...meeting.adwa,
    voice: 'Aster', role: 'Messenger', seed: 11,
    briefing: 'Northern Ethiopia, 1896. News is spreading across the camp. Ethiopian forces at Adwa have defeated an Italian army attempting to conquer the country.',
    task: { id: 'get-water', goal: 'Ask for water for the walk', line: 'The message must reach the next ridge before sunset. What would you like to drink before you go?',
      options: [33, 32, 34], answer: 33, reply: 'Here, take my flask. Bring this account to the signal post. Tell them why the victory matters.',
      tip: 'ውሃ is water. Follow it with “I want”.' },
    clue: {
      id: 'adwa-frontier', title: 'Beyond the ridge', x: -10, z: 14,
      hint: 'The victory halted the invasion of the interior. Italy still occupied Eritrea to the north.',
      question: 'Which detail should the messenger add about the region after Adwa?',
      choices: ['Italy now held Addis Ababa', 'Italian rule continued in Eritrea', 'Italy left the whole region'], correct: 1,
      finding: 'The Ethiopian victory at Adwa stopped Italy’s advance into the interior. Italian colonial rule in neighbouring Eritrea continued.',
    },
    action: 'Send the signal', question: 'What news does the messenger carry?',
    choices: ['Ethiopia defended its independence', 'An obelisk returned to Aksum', 'A new railway opened'], correct: 0,
    result: 'Ethiopia’s victory at Adwa on 1 March 1896 stopped Italy’s attempt at conquest and helped secure international recognition of Ethiopian independence.',
    source: 'The Open University · Resistance at Adwa', url: 'https://www.open.edu/openlearn/mod/oucontent/view.php?id=142149&section=2',
  },
  {
    id: 'aksum', title: 'The final stone', date: '31 July 2008',
    place: 'Aksum', am: 'አክሱም', near: 'rahel', ...meeting.aksum,
    voice: 'Yonas', role: 'Site guide', seed: 10,
    briefing: 'Aksum, 2008. Taken to Rome in 1937, this carved stone monument returned to Ethiopia in 2005. Today a team is fitting the last of its three sections.',
    task: { id: 'stone-time', goal: 'Ask when the lift will happen', line: 'The camera team wants to record the last section going into place.',
      options: [25, 20, 23], answer: 23, reply: 'Today. Follow the path to the viewing point and stay behind the barrier.',
      tip: 'መቼ is the question word for time.' },
    clue: {
      id: 'aksum-survey', title: 'The surveyor’s notebook', x: 11.8, z: 12,
      hint: 'The reinstated stone stands 24 metres tall. One stela at Aksum is larger.',
      question: 'Your producer calls this the largest stela at Aksum. How would you correct the script?',
      choices: ['It is the smallest', 'It is the only stela here', 'It is the second largest'], correct: 2,
      finding: 'At 24 metres high and weighing 150 tonnes, the reinstalled obelisk is the second largest stela at Aksum.',
    },
    action: 'Record the lift', question: 'Which part of the story are you seeing today?',
    choices: ['The stone leaving for Rome', 'The final section going back into place', 'The stone returning to Ethiopia in 2005'], correct: 1,
    result: 'On 31 July 2008, the team set the last block of the Aksum obelisk in place. Three years had passed since its return from Italy.',
    source: 'UNESCO · Reinstalling the Aksum Obelisk', url: 'https://whc.unesco.org/en/news/456/',
  },
]

export const gondar: Memory = {
  id: 'gondar', title: 'Stone by stone', date: 'From 1636',
  place: 'Gondar', am: 'ጎንደር', near: 'eli', ...meeting.gondar,
  voice: 'Abel', role: 'Apprentice mason', seed: 12,
  briefing: 'A listener heard a fourth signal. In 1636 Gondar became a permanent capital. Join the builders and watch decades of work unfold at Fasil Ghebbi.',
  task: {
    id: 'mason', goal: 'Offer to help Abel',
    line: 'There are two of us to carry all this stone. We could use another pair of hands.',
    options: [641, 693, 359], answer: 693,
    reply: 'Take the short end. They’re building a home for the court that will stand long after we set these stones.',
    tip: 'Look for እችላለሁ, “I can”. Offer your help instead of asking Abel to help you.',
  },
  clue: {
    id: 'gondar-gates', title: 'The gatekeeper’s tally', x: -10, z: 7,
    hint: 'A later plan of the royal enclosure shows twelve entrances and three bridges.',
    question: 'Which count belongs to the entrances?',
    choices: ['Three', 'Twelve', 'Nine'], correct: 1,
    finding: 'As Fasil Ghebbi grew, a wall about 900 metres long enclosed the complex. Twelve entrances and three bridges gave access to it.',
    reference: { source: 'UNESCO · Palaces and castles', url: 'https://whc.unesco.org/en/activities/156/' },
  },
  action: 'Raise the towers',
  question: 'Why did successive generations keep building here?',
  choices: ['The site was a seasonal camp', 'Gondar became a permanent capital', 'The court left Gondar in 1636'], correct: 1,
  result: 'Gondar became a permanent capital in 1636. Successive rulers added to Fasil Ghebbi. The time lapse imagines that growth over generations.',
  source: 'UNESCO · Fasil Ghebbi, Gondar Region', url: 'https://whc.unesco.org/en/list/19',
}

export const allMemories = [...memories, gondar]

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const flashback = (era: Past) => allMemories.find(m => m.id === era)!
const greetings = new Set(['hello', 'formal', 'coffee-date', 'meet', 'thanks', 'beautiful'])
const localLines = new Set(['stop', 'fare', 'price', 'deal', 'object', 'order', 'taste'])

export function streetLines(done: string[], at: Point) {
  const phrases: number[] = []
  for (const person of residents) {
    const local = distance(person, at) < 72
    for (const task of person.tasks) {
      if (done.includes(task.id) && (greetings.has(task.id) || (local && localLines.has(task.id)))) phrases.push(task.answer)
    }
  }
  return phrases
}

export const signOff: Task = {
  id: 'sign-off', goal: 'Promise the listeners you’ll meet again',
  line: 'The red light is on. All of Addis just heard the news from Adwa, the charter at Africa Hall and the last stone in Aksum. The final words are yours.',
  options: [42, 125, 12], answer: 125,
  tip: 'ሌላ ጊዜ means “another time”. Look for a promise about the future.',
  reply: 'And we’re off the air! Three voices, three moments. You brought them all home.',
}

const replies = [
  ...residents.flatMap(person => {
    const tasks = [...person.tasks]
    if (person.outing) tasks.push(person.outing.task)
    if (person.id === 'hana') tasks.push(signOff)
    return tasks.map(task => ({ task, speaker: person.id, name: person.name }))
  }),
  ...allMemories.map(story => ({ task: story.task, speaker: story.id, name: story.voice })),
]
const byTask = new Map(replies.map(reply => [reply.task.id, reply]))

export function learnedReplies(done: string[]) {
  return done.flatMap(id => byTask.get(id) ?? []).reverse()
}

export const gamePhrases = [...new Set([1, 4, 75, 524, ...replies.flatMap(reply => reply.task.options),
  ...[...marketPhrases, ...cues].filter(c => c.kind === 'phrase').map(c => Number(c.id))])]
export const gameClips = [...gamePhrases.map(id => ({ kind: 'phrase' as const, id: String(id) })),
  ...[...cues, ...Object.values(goods)].filter(c => c.kind !== 'phrase').map(({ kind, id }) => ({ kind, id }))]

export const contact = (id: string) => residents.find(r => r.id === id)!
export const pastGuide = { x: 2, z: 12 }
export const pastEvent = { x: -2, z: -7 }
export const pastGate = { x: 0, z: 21 }
export const start: Pose = departure
