import type { Has, Tale } from './tales'

const introduced = (has: Has) =>
  (has('grand') ? '\nThe neighbors hear that he’s Director of Boarding. They ask how many people are under him. “Twelve at a time,” she says.'
    : has('plain') ? '\nShe tells the neighbors that he gets people home. None of them can think of a better job.' : '') +
  (has('calling') ? '\nHis picture hangs by her front door, where the noise is.'
    : has('wheel') ? '\nThe picture of him at the wheel hangs in her front room. She has written PARKED on the back.' : '')

export const seat: Tale = {
  id: 'seat', title: 'The front seat', color: '#1d5a94', reward: 12,
  hook: 'Nahom’s mother is coming to ride his minibus. She thinks he drives it.',
  scenes: [
    {
      id: 'news', at: 'nahom', lead: 'His mother arrives on Saturday.', action: 'Ask what’s wrong',
      open: () => true,
      intro: '“My mother is coming on Saturday,” says Nahom. “Two years ago I told her I worked on the minibuses. She heard ‘driver’. I heard her hear it.” He looks at the driver’s seat. There’s a driver in it.',
      ask: 'What’s the plan?',
      choices: [
        { id: 'bluffed', label: '“Then on Saturday, you’re the driver.”',
          reply: 'Bekele, who is the driver, says he’ll sit in the back row and cough if it goes badly.\n“I can do the parking,” says Nahom. “I’ve watched a lot of parking.”' },
        { id: 'owned', label: '“Then on Saturday, you tell her.”',
          reply: '“You tell her,” says Nahom. And then, “No. Me.” He tries it on you, and it comes out as an apology.\n“But it’s a good job,” he says, surprised. “Why does it come out like that?”' },
      ],
    },
    {
      id: 'saturday', at: 'nahom', lead: 'His mother’s bus is in.', action: 'Meet his mother',
      open: has => has('wheel', 'calling', 'grand', 'plain'),
      intro: has => has('bluffed')
        ? 'Nahom is in the driver’s seat with both hands on the wheel and the engine off. His mother stands on the sidewalk in her white shawl, admiring him. Behind her, three passengers are trying to get through one door.'
        : 'Nahom takes his mother’s bag. “Not the driver,” he says. “The door. It was always the door.” She hasn’t answered yet. Behind her, three passengers are trying to get through it at once.',
      errand: { kind: 'order', goal: 'Who should climb in first?', route: 'Route · Legehar, then Merkato, then Piassa',
        hint: 'Whoever gets off last should climb in first.',
        cards: [
          { label: 'A nurse', detail: 'to Legehar', place: 3 },
          { label: 'A student', detail: 'to Piassa', place: 1 },
          { label: 'A man with a mattress', detail: 'to Merkato', place: 2 },
        ] },
      after: has => has('bluffed')
        ? 'It nearly works. Then the mattress jams in the doorway, and Nahom is out of that seat and shouting directions before he remembers that he’s the driver.'
        : 'The van fills without a single elbow. Nahom swings up after them and calls the whole route in one breath. His mother puts her bag down to listen.',
      ask: 'His mother looks at you',
      choices: [
        { id: 'hushed', open: has => has('bluffed'), ending: 'front-seat', label: 'Say nothing',
          reply: has => '“You drive very quietly,” she tells Nahom, “for a man with that voice.” She climbs into the front seat, next to Bekele, and tells him not to move until her son says so.' + introduced(has) },
        { id: 'confessed', open: has => has('bluffed'), ending: 'at-the-door', label: '“Tell her, Nahom.”',
          reply: has => '“I do the door,” says Nahom. “I know,” says his mother. “You telephone me from the bus. I can hear you shouting Piassa.”' + introduced(has) },
        { id: 'seated', open: has => has('owned'), ending: 'at-the-door', label: 'Offer her the front seat',
          reply: has => 'She rides the line from end to end, twice. By the second lap she’s calling the stops herself, and she’s louder than he is.' + introduced(has) },
      ],
    },
    {
      id: 'picture', at: 'eli', lead: 'He’s printing a picture for her wall.', action: 'Look at the pictures',
      open: has => has('bluffed', 'owned'), optional: has => has('grand', 'plain'),
      intro: '“He came in at seven in the morning in an ironed shirt,” says Eli. “Twice.” Two prints are drying on the line.\nIn one, Nahom sits at the wheel as if he’s waiting for a dentist. In the other he’s hanging out of the door, mouth wide open, calling the stops.',
      ask: 'Which one goes in the frame?',
      choices: [
        { id: 'wheel', label: 'The one at the wheel',
          reply: '“She’ll like the shirt,” says Eli, which isn’t the same as liking the picture. He keeps the other one for his window.' },
        { id: 'calling', label: 'The one in the doorway',
          reply: '“Look at that,” says Eli. “You can hear it.” He signs the back, which he only does when he’s pleased.' },
      ],
    },
    {
      id: 'words', at: 'saba', lead: 'She can make any job sound right.', action: 'Ask for the right words',
      open: has => has('bluffed', 'owned'), optional: has => has('wheel', 'calling'),
      intro: '“Conductor,” says Saba, trying it out. “It’s a perfectly good word. But a mother has neighbors. She needs something she can say over a wall.”',
      ask: 'What should his mother say?',
      choices: [
        { id: 'grand', label: '“He’s the Director of Boarding.”',
          reply: 'Saba writes it on a conference badge, laminates it and adds a ribbon. “I’ve seen people run countries with less,” she says.' },
        { id: 'plain', label: '“He gets people home.”',
          reply: 'Saba writes it down, reads it, and puts the pen away. “I have nothing to add,” she says. “That never happens.”' },
      ],
    },
  ],
  endings: [
    { id: 'front-seat', name: 'A quiet driver', keepsake: 'A ticket for the front seat. PAID BY SON.', icon: 'ticket' },
    { id: 'at-the-door', name: 'Louder than he is', keepsake: 'The list of stops in his mother’s handwriting, with corrections.', icon: 'list' },
  ],
}

const packed = (has: Has) => has('boxed', 'counted', 'taken')

export const cups: Tale = {
  id: 'cups', title: 'Thirty cups', color: '#17655f', reward: 12,
  hook: 'Lily owns thirty coffee cups and can find eight. The whole street is coming for coffee.',
  cargo: { broken: 'rattled', open: packed, notice: 'Something in the box went crack.' },
  scenes: [
    {
      id: 'shelf', at: 'lily', lead: 'Eight cups on the shelf. There should be thirty.', action: 'Count the cups',
      open: () => true,
      intro: '“I lend them,” says Lily. “People ask so nicely. Now the whole street is coming for coffee, and I won’t pour the blessing into a jam jar.”\nShe gives you a list. Saba, twelve. Almaz, nine. One missing since the rains.',
      ask: 'What will you tell them?',
      choices: [
        { id: 'gentle', label: '“I’ll say you miss them.”',
          reply: '“I do miss them,” says Lily, as if she has just found out. Then she looks at your ride. “They’re old and thin. Bring them home yourself. The minibus would shake them to pieces.”' },
        { id: 'blunt', label: '“I’ll say you need them back.”',
          reply: '“Say it kindly,” says Lily. “No. Say it how you like. I’ve been kind for two years.” She looks at your ride. “Bring them home yourself. The minibus would shake them to pieces.”' },
      ],
    },
    {
      id: 'twelve', at: 'saba', lead: 'Twelve cups, borrowed for a delegation.', action: 'Ask for twelve cups',
      open: has => has('gentle', 'blunt'),
      intro: 'Twelve cups are drying on the window sill in two straight lines. “You may have them,” says Saba, “when you’ve thanked Mrs. Tigist. She washed every one by hand. Properly, please. She has met ministers.”',
      errand: { kind: 'say', goal: 'Thank Mrs. Tigist for her hospitality', options: [164, 326, 52], answer: 326,
        hint: 'Look for መስተንግዶዉ. It’s the word for “hospitality”.' },
      after: 'Mrs. Tigist pats your cheek and wraps each cup in a page of last year’s speeches. “At last,” says Saba, “they’re holding something together.”',
      ask: 'Ready to go?',
      choices: [
        { id: 'boxed', label: 'Pack them for the ride',
          reply: 'Twelve cups, one box, and two of Saba’s scarves for padding. “Slowly around the corners,” she says. “I’ll know.”' },
      ],
    },
    {
      id: 'nine', at: 'almaz', lead: 'Nine cups. She measures spice with them.', action: 'Ask for nine cups',
      open: has => has('gentle', 'blunt'),
      intro: has => (has('blunt')
        ? '“She needs them back,” says Almaz. “Does she. She could have told me that herself, any day in two years.”'
        : '“She misses them?” says Almaz. “They’re right here. They could have visited.”') +
        '\nThere are ten cups on the counter. Nine of them are Lily’s.',
      errand: { kind: 'find', goal: 'Lily’s cups all have a blue ring. Which one isn’t hers?', options: [
        { label: 'Full of berbere', detail: 'blue ring', art: 'berbere', hint: 'Look under the berbere. There’s a blue ring. It’s Lily’s.' },
        { label: 'Chipped lip', detail: 'blue ring', art: 'chipped', hint: 'Chipped, but the ring is blue. It’s Lily’s.' },
        { label: 'Spotless', detail: 'green ring', art: 'spotless' },
        { label: 'Holding a candle', detail: 'blue ring', art: 'candle', hint: 'There’s a candle in it and a blue ring around it. It’s Lily’s.' },
      ] },
      after: has => has('blunt')
        ? 'Almaz hands you the other nine one at a time, counting aloud so that the whole row can hear.'
        : 'Almaz rinses the berbere out twice. “That one will always be a little warm now. She can keep it for people who talk too much.”',
      ask: 'Anything for Lily?',
      choices: [
        { id: 'counted', label: 'Wrap them, and take her message',
          reply: has => has('blunt')
            ? '“Tell her I counted them out,” says Almaz. “And tell her I counted them in, two years ago, when there was no hurry.”'
            : '“Tell her I’m coming,” says Almaz. “I’ll bring the popcorn. I’d like to see them all in one place.”' },
      ],
    },
    {
      id: 'case', at: 'rahel', lead: 'One cup has been missing since the rains.', action: 'Ask about the last cup',
      open: has => has('gentle', 'blunt'),
      intro: 'There’s a small white cup with a blue ring in the glass case by the door. The card says CUP. EVERYDAY USE.\n“It was on my desk, with coffee in it,” Rahel admits. “Somebody tidied. Now the school groups stop there longer than anywhere.”',
      ask: 'What happens to the cup?',
      choices: [
        { id: 'taken', label: 'Take it home to Lily',
          reply: 'Rahel lifts it out with both hands and writes a new card for the empty case. CUP. OUT, BEING USED.\n“Honestly,” she says, “that’s the better exhibit.”' },
        { id: 'lent', label: 'Leave it on show',
          reply: 'Rahel breathes out. “Tell Lily it has its own lamp,” she says. “And a guard who says good morning to it.”' },
      ],
    },
    {
      id: 'pour', at: 'lily', lead: 'Carry the cups home. The minibus would break them.', action: 'Bring the cups home',
      open: has => has('boxed') && has('counted') && has('taken', 'lent'),
      intro: has => (has('rattled')
        ? 'You open the box slowly. One cup has come off the minibus in three pieces. Lily fits them together with her fingertips, out of habit, and says nothing at all.'
        : 'Lily unwraps them one at a time and sets them out in rows. There isn’t a chip that wasn’t there before.') +
        (has('taken') ? '\nThe last one still has a museum number on its foot.'
          : '\n“Its own lamp?” she says, about the last one. “I never gave it its own lamp.” She leaves a gap in the row.'),
      errand: { kind: 'order', goal: 'Coffee comes in three rounds. Tap them in order',
        hint: 'Abol is the strongest, so it goes first. Baraka is the blessing. Nobody leaves before it.',
        cards: [
          { label: 'Baraka', detail: 'the blessing', place: 3 },
          { label: 'Abol', detail: 'the strongest', place: 1 },
          { label: 'Tona', detail: 'the same grounds again', place: 2 },
        ] },
      after: has => 'The street arrives in its good shoes. ' + (has('blunt')
        ? 'Almaz stops at the door. “I was told I was needed,” she says. Lily gives her the best chair.'
        : 'Almaz comes first, with more popcorn than street.'),
      ask: 'Lily hands you the coffee pot',
      choices: [
        { id: 'thirty-out', open: has => has('taken'), ending: 'thirty', label: 'Pour for everyone',
          reply: has => (has('rattled') ? 'Twenty-nine cups go around, and the thirtieth sits in the middle, glued, holding sugar.' : 'Thirty cups go around, and around, and around again.') +
            '\nBy the third round nobody remembers who borrowed what. Somebody walks home with two cups in a coat pocket. Lily watches them do it.' },
        { id: 'gap-kept', open: has => has('lent'), ending: 'twenty-nine', label: 'Pour, and keep the gap',
          reply: has => (has('rattled') ? 'Twenty-eight cups go around three times, and the glued one holds the sugar.' : 'Twenty-nine cups go around three times.') +
            '\nRahel comes late with a folder. Forty schoolchildren have drawn the thirtieth cup, most of them with a crown on it. Lily pins them up over the gap.' },
      ],
    },
  ],
  endings: [
    { id: 'thirty', name: 'Every last one', keepsake: 'A coffee cup with a museum number on its foot.', icon: 'cup' },
    { id: 'twenty-nine', name: 'Everyday use', keepsake: 'A child’s drawing of a coffee cup. It’s wearing a crown.', icon: 'crown' },
  ],
}

export const frame: Tale = {
  id: 'frame', title: 'The man under the clock', color: '#7c4318', reward: 12,
  hook: 'The same stranger stands at the back of eleven years of Eli’s photographs.',
  scenes: [
    {
      id: 'prints', at: 'eli', lead: 'He keeps photographing the same stranger.', action: 'Look at three prints',
      open: () => true,
      intro: 'Eli lays out three prints of the old station, years apart. “Behind the bride. Behind the football team. Behind the goat.” The same man stands at the edge of all three, and he’s never looking at the camera.',
      errand: { kind: 'find', goal: 'What is he doing in every picture?', options: [
        { label: 'Holding an umbrella', hint: 'Twice. In the third it’s a rolled-up newspaper.' },
        { label: 'Looking up at the clock' },
        { label: 'Waiting with a suitcase', hint: 'That suitcase belongs to the bride.' },
      ] },
      after: '“The clock,” says Eli. “Eleven years it’s been sharp in my pictures, and I never read it.” In every print it says twelve minutes past four. It stopped when the trains did.',
      ask: 'How do you find him?',
      choices: [
        { id: 'carried', label: 'Take a print and ask around',
          reply: 'Eli gives you the one with the goat. “It’s the best likeness,” he says. “Of the man.”\nRahel keeps the station’s old books. Dawit keeps everything else.' },
        { id: 'noted', label: 'Pin a note under the clock',
          reply: 'You write WHO ARE YOU WAITING FOR? By the afternoon there’s an answer underneath, in square railway capitals. THE 4.12.\n“Rahel has the station’s old books,” says Eli. “And Dawit has everything else.”' },
      ],
    },
    {
      id: 'platform', at: 'eli', lead: 'It’s nearly twelve past four.', action: 'Wait under the clock',
      open: has => has('copied-name', 'keyed', 'borrowed', 'copied-tape'),
      intro: has => (has('copied-name', 'keyed')
        ? 'You call out “Girma Tadesse!” the way an announcer would, and the man under the clock turns around as if he’s been paged.'
        : has('noted') ? '“You left the note,” says the man under the clock. “Good handwriting. I’m Girma.”'
        : 'The man under the clock nods at the print in your hand. “The goat came out well,” he says. “I’m Girma.”') +
        '\n“I know it isn’t coming,” he says. “But I was the last one to look after that clock, and I left it wrong. I come to keep it company.”' +
        (has('borrowed') ? ' You play him the tape. “Listen to that,” he says. “I sounded so sure.”' : ''),
      ask: 'What would help?',
      choices: [
        { id: 'given', ending: 'album', label: 'Give him the photographs',
          reply: 'Eli brings all eleven years in a flat box. Girma goes through them slowly, past the bride and the team and the goat.\n“I thought I came here by myself,” he says.' },
        { id: 'climbed', open: has => has('keyed'), ending: 'clock-wound', label: '“You still have the key, don’t you?”',
          reply: 'It has been in his jacket for years. Eli finds a ladder, and Girma goes up it himself while half of Legehar holds the bottom.\nThe clock starts at twelve past four. For once, it’s right.' },
        { id: 'invited', open: has => has('copied-tape'), label: '“Hana needs somebody to read the time.”',
          reply: '“On the radio?” Girma looks down at his shoes. “What would I wear?”\nEli has already gone to get the camera.' },
      ],
    },
    {
      id: 'ledger', at: 'rahel', lead: 'The museum has the station’s duty books.', action: 'Read the duty books',
      open: has => has('carried', 'noted') && !has('given', 'climbed', 'invited'), optional: has => has('borrowed', 'copied-tape'),
      intro: 'Rahel brings out three duty books and a pair of white gloves. “One man signed for that clock every day for thirty-one years. He didn’t waste words. Find me his last day.”',
      errand: { kind: 'find', goal: 'Which entry is the last one?', options: [
        { label: '“Wound. Two minutes slow. G.T.”', hint: 'A slow clock still has somebody looking after it.' },
        { label: '“Wound. Heavy rain. G.T.”', hint: 'He wound it, so he was still at work.' },
        { label: '“Not wound. No train to set it by. G.T.”' },
      ] },
      after: '“Girma Tadesse,” Rahel reads from the pay sheet. “Clock keeper. And platform announcer whenever the announcer had a cold.” She turns back a page. “The winding key was never handed in.”',
      ask: 'What do you follow up?',
      choices: [
        { id: 'copied-name', label: 'Copy down his name',
          reply: '“Say it properly when you meet him,” says Rahel. “I don’t think anyone has called it out on that platform for a long time.”' },
        { id: 'keyed', label: 'Ask about the key',
          reply: '“I ought to write to him about that,” says Rahel. She closes the book and puts it on the highest shelf in the room. “I’ll never find it again now.”' },
      ],
    },
    {
      id: 'tape', at: 'dawit', lead: 'He saved a box of station recordings.', action: 'Hear the station tape',
      open: has => has('carried', 'noted') && !has('given', 'climbed', 'invited'), optional: has => has('copied-name', 'keyed'),
      intro: '“Platform recordings,” says Dawit. “They were throwing the box out, and I was walking past with two empty hands.” He threads a reel. Under the hiss, a passenger is asking for something.',
      errand: { kind: 'hear', goal: 'What is the passenger asking?', options: [276, 278, 274], answer: 278, hint: 'Listen again for ቦታየ. The passenger has a ticket and wants to sit down.' },
      after: 'A man’s voice answers, in no hurry at all. “Second carriage, by the window. You have time. You have plenty of time.”\n“He says that to everyone,” says Dawit. “Even the ones who are running.”',
      ask: 'What do you do with the tape?',
      choices: [
        { id: 'borrowed', label: 'Borrow it, so he can hear himself',
          reply: 'Dawit wraps it in a clean record sleeve. “Bring it back,” he says, “or bring me where he is. Either one.”' },
        { id: 'copied-tape', label: 'Make a copy for Hana',
          reply: 'Dawit is already threading the second machine. “She pays an actor to read the time,” he says. “An actor!”' },
      ],
    },
    {
      id: 'studio', at: 'hana', lead: 'Girma’s first time check.', action: 'Take Girma on air',
      open: has => has('invited'),
      intro: 'Girma has brought a clean shirt and his own watch. Hana slides the script across. It says THE TIME IS, and then there’s a gap. “Read it however you like,” she says.',
      ask: 'He looks at you before he starts',
      choices: [
        { id: 'straight', ending: 'time-check', label: 'Nod at the script',
          reply: '“The time is twelve past four,” says Girma, and people all over the city look up at their own clocks and believe him.\nHana turns to you with her hand over the microphone. “Where have you been keeping him?”' },
        { id: 'plenty', ending: 'time-check', label: '“Say the other part too.”',
          reply: '“The time is twelve past four,” says Girma. He looks at the microphone as if it were running for a train. “You have plenty of time.”\nFor nearly a minute, nobody in Addis uses their horn.' },
      ],
    },
  ],
  endings: [
    { id: 'album', name: 'Eleven years', keepsake: 'A photograph of a goat. Look behind it.', icon: 'photo' },
    { id: 'clock-wound', name: 'Twelve past four', keepsake: 'A winding key, on loan. Rahel hasn’t asked.', icon: 'key' },
    { id: 'time-check', name: 'Plenty of time', keepsake: 'Hana’s script. THE TIME IS, and then his handwriting.', icon: 'clock' },
  ],
}
