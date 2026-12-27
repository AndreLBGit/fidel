import type { Has, Tale } from './tales'

const begun = (has: Has) => has('opened', 'tied')
const found = (has: Has) => has('told', 'covered')
const heard = (has: Has) => has('hummed', 'spiced', 'printed', 'unprinted', 'noticed', 'quoted', 'described')
const looked = (has: Has) => has('opened', 'told')
const trusted = (has: Has) => has('honest', 'sealed', 'tempted', 'mended')

const ask = '\n“She says the last page got wet, and she can’t read her own ending. And if she sang it once, all the way through, where would a person do that?”'

const lastLine = (has: Has) =>
  has('window') ? 'Then the last line. “Leave the window open. I’m only down the road.”'
    : has('burn') ? 'Then the last line. “And if the bread is burning, let it burn.”'
    : has('home') ? 'Then the last line. “Wait for me, last bus. I’m bringing everyone home.”'
    : 'She hums the last line, because nobody has found the words.'

export const notebook: Tale = {
  id: 'notebook', title: 'The blue notebook', color: '#28477f', reward: 24,
  hook: 'A blue notebook rode the last minibus home alone. Somebody in Addis wants it back, and hopes nobody has looked inside.',
  scenes: [
    {
      id: 'lost', at: 'nahom', lead: 'He found something on the last run of the night.', action: 'Ask what he found',
      open: () => true,
      intro: 'Nahom holds up a blue exercise book, tied shut with yellow thread. “Back row, last run of the night. Nobody has come asking.”\nA strip of photographs sticks out of the side. The cover smells of cardamom.',
      ask: 'What do you do with it?',
      choices: [
        { id: 'opened', label: 'Untie it and look for a name',
          reply: 'There’s no name. The left-hand pages are cake orders. On the right, in smaller writing, the lines rhyme.\nNahom reads one over your shoulder, then studies his shoes. “That isn’t a recipe.” You tie it up again as well as you can.' },
        { id: 'tied', label: 'Keep it tied and follow the clues',
          reply: '“Good,” says Nahom. “I’d want mine left alone too.” He turns the knot over with his thumb. Three neat turns.\nThen he writes LOST BOOK on the back of his hand, in case anyone asks.' },
      ],
    },
    {
      id: 'half', at: 'dawit', lead: 'He knows the tune, and he only has half of it.', action: 'Ask about the tune',
      open: has => heard(has) && !found(has),
      intro: 'Dawit has a record with a blank white label. “A test pressing. One side is a song. The other side is the beginning of one.” The speed switch on his player snapped off years ago, so he sets it by ear.',
      errand: { kind: 'speed', goal: 'Slide until she sounds like a person', from: 24, to: 84, start: 78, target: 45, slack: 2,
        notes: [[36, 'A very tired trombone.'], [43, 'Nearly. She sounds half asleep.'], [58, 'Nearly. She sounds late for something.'], [84, 'A sparrow in a terrible hurry.']] },
      after: 'A woman breathes in, sings two lines, and stops. “Sorry. Sorry! The oven.” Somebody laughs, and the needle runs out.\n“Meron,” says Dawit. “She bakes for Lily’s café. They’re sisters. I had drawn the sleeve already. The next morning she called and said don’t.”',
      ask: 'What do you promise him?',
      choices: [
        { id: 'safe', label: '“I’ll tell her you kept it safe.”',
          reply: 'Dawit slips the record back into its sleeve and holds on to it a moment longer than he needs to. “Tell her there’s no hurry. Tell her that part first.”' },
        { id: 'pressed', label: '“I’ll ask her to let you finish it.”',
          reply: '“Careful. The last time I asked, she walked the long way around my street for a year.” But he has already found a clean sleeve, and he’s sharpening a pencil.' },
      ],
    },
    {
      id: 'thread', at: 'almaz', lead: 'She ties her spice packets with the same yellow thread.', action: 'Show her the thread',
      open: has => begun(has) && !found(has), optional: heard,
      intro: '“That’s my thread,” says Almaz. “But people are waiting, and the pointer has come off my scale. Level this order for me and then I’ll think.”',
      errand: { kind: 'weigh', goal: 'Balance 270 g of cardamom', target: 270, weights: [200, 100, 50, 20, 10],
        light: 'Too light. The cardamom sits low.', heavy: 'Too heavy. The cardamom is up in the air.' },
      after: '“Level! Now, your thread. I tie it on a cardamom order every Thursday, for a woman with flour up to her elbows. She hums while she waits. Always the same song, and she always stops before the end.”',
      ask: 'What do you do?',
      choices: [
        { id: 'hummed', label: 'Ask how the song goes',
          reply: 'Almaz hums it, a little flat, tapping time on the scale. Her nephew looks up from his paper packets. “Dawit plays that one,” he says. “He only has half of it too.”' },
        { id: 'spiced', label: 'Buy a pinch of cardamom for the road',
          reply: 'She folds it into paper and ties it with three quick turns. “My mother tied three, so I tie three. Take that tune to Dawit. He’s been asking me about it for years.”' },
      ],
    },
    {
      id: 'strip', at: 'eli', lead: 'The strip of photographs looks like his work.', action: 'Show him the strip',
      open: has => begun(has) && !found(has), optional: heard,
      intro: '“One of mine,” says Eli, “but somebody has cut it up and shuffled it. One roll, noon until dark. Put the evening back together and I’ll know where I was standing.”',
      errand: { kind: 'order', goal: 'Tap the frames from first to last', hint: 'Look at the sky. The light only goes one way.',
        cards: [
          { label: 'A woman singing', detail: 'blue dusk', place: 3, art: 'dusk' },
          { label: 'Chairs going out', detail: 'sun overhead', place: 1, art: 'noon' },
          { label: 'An empty stool', detail: 'street lamps lit', place: 4, art: 'night' },
          { label: 'People at the gate', detail: 'long gold shadows', place: 2, art: 'gold' },
        ] },
      after: '“There. A yard in Piassa, four years ago. She sang half a song, heard something, and ran. I never got her face.” He taps the poster behind the stool. “That’s Dawit’s lettering.”',
      ask: 'What about the picture?',
      choices: [
        { id: 'printed', label: 'Ask for the frame of her singing',
          reply: 'Eli slides it into a paper sleeve. “Then it goes to her, not on a wall. I’ve waited four years to ask if I could print it. Dawit will know her name.”' },
        { id: 'unprinted', label: 'Leave the strip with him',
          reply: '“It’s safe here,” says Eli. “I don’t put people in my window until they’ve seen the picture themselves. Ask Dawit who she is. He never forgets a singer.”' },
      ],
    },
    {
      id: 'notice', at: 'hana', lead: 'She could read out a lost property notice.', action: 'Ask for a radio notice',
      open: has => begun(has) && !found(has), optional: heard,
      intro: 'Hana already has a pencil in her hand. “Lost property goes out just before the news. You get one sentence. What do I tell the city?”',
      ask: 'Choose the notice',
      choices: [
        { id: 'noticed', label: '“A blue notebook, tied with yellow thread.”',
          reply: 'She reads it twice, slowly, the way she reads football scores. The phone rings before the news starts. It’s Dawit, out of breath. “Did you say yellow thread?”' },
        { id: 'quoted', open: has => has('opened'), label: '“Read them a line from page nine.”',
          reply: 'Hana reads, “The last bus knows my window, and it slows.” For a second nobody says anything. Then every light on the phone comes on at once.\nDawit gets through first. “Where did you hear that?”' },
        { id: 'described', open: has => has('tied'), label: '“A notebook that smells of cardamom.”',
          reply: 'Three bakeries call, and a man who sells soap. Then Dawit, who wants to know if there was a tune in it.\n“A tune in a notebook?” says Hana, and writes that down too.' },
      ],
    },
    {
      id: 'sister', at: 'lily', lead: 'Meron is her sister.', action: 'Ask about Meron',
      open: has => has('safe', 'pressed'),
      intro: 'Lily knows the cover at once. “Meron’s order book! She has turned the kitchen upside down for that.” She holds out her hand, then stops. “It is only an order book? You look like you’re carrying an egg.”',
      ask: 'What do you tell Lily?',
      choices: [
        { id: 'told', label: has => has('opened') ? 'Show her the right-hand pages' : 'Untie it and look together',
          reply: 'Lily reads standing up. Behind her the coffee boils over, and she lets it.\n“Four years I’ve heard singing from that kitchen. She says it’s the radio.” She turns the page. “We don’t have a radio in the kitchen.” Meron is at Africa Hall tomorrow, she says. Saba lets her in at two.' },
        { id: 'covered', label: '“Only cakes. I’ll give it back to her myself.”',
          reply: 'Lily looks at you for one second too long. “Only cakes,” she says. “All right. She delivers to Africa Hall tomorrow. Saba lets her in at two.”\nYou’re at the door when she adds, “She hums when she’s happy. You might listen for it.”' },
      ],
    },
    {
      id: 'kitchen', at: 'saba', lead: 'Meron delivers cakes to Africa Hall at two.', action: 'Ask for the baker',
      open: found,
      intro: '“The baker? She comes at two,” says Saba. “Our two. We count the hours from sunrise.” She watches you set an alarm, and shakes her head.',
      errand: { kind: 'clock', goal: 'Set your alarm for two o’clock, counted from sunrise', from: 5, to: 18, start: 14, target: 8, slack: 0,
        notes: [[13, 'Sunrise is about six in the morning. Count two hours on from there.'], [14, 'That’s two on your own clock. The cakes will be long gone.'], [18, 'Sunrise is about six in the morning. Count two hours on from there.']] },
      after: has => 'At eight, Meron is behind the tea trolley with forty small cakes, and she isn’t coming out.' +
        (has('spiced') ? ' She smells the cardamom in your pocket, though, and her shoulders come down an inch.' : '') +
        ' So Saba does what she does for presidents. She stands between you and interprets.\n“She says thank you for the book. She says, did you read it?”',
      ask: 'What do you say?',
      choices: [
        { id: 'honest', open: looked, label: '“Yes. I’m sorry.”',
          reply: has => (has('quoted')
            ? 'There’s a long whisper. “She says she knows. She heard it in a taxi, and the driver turned it up.” Saba listens again. “She says it was the worst minute of her life, and what did people say?”'
            : 'There’s a long whisper. “She says most people would have said no. She says, which line?” You tell her. It goes very quiet behind the trolley.') + ask },
        { id: 'denied', open: looked, label: '“No. Not a word.”',
          reply: has => (has('told') ? '“She says her sister called last night,” says Saba. “And sang it to her. Down the phone.”'
            : has('quoted') ? '“She says it was on the radio,” says Saba. “Page nine.”'
            : 'Meron turns the knot over. “She says she ties three turns,” says Saba, quietly. “This has two.”') +
            '\nMeron puts the book under a tray and goes back to her cakes.' },
        { id: 'sealed', open: has => !looked(has), label: '“No. That’s still your knot.”',
          reply: 'Meron counts the turns with her thumbnail. Three. “She says nobody has ever not looked,” says Saba, and then, in her own voice, “I would have looked.”' + ask },
        { id: 'tempted', open: has => !looked(has), label: '“No. But I wanted to.”',
          reply: 'There’s a snort from behind the trolley. “She says that’s the first honest thing anyone has said in this building,” says Saba. “I’m choosing not to translate the rest.”' + ask },
      ],
    },
    {
      id: 'mend', at: 'almaz', lead: 'Put it right. Almaz has already heard.', action: 'Ask how to put it right',
      open: has => has('denied'),
      intro: '“So you told her no,” says Almaz. The news has beaten you to Merkato. “Meron learned that knot from my packets. Sit down. Three turns, and pull the last one toward you. Now, what will you say when you hand it over?”',
      errand: { kind: 'say', goal: 'Choose the apology', options: [40, 14, 13], answer: 14, hint: 'Look for ይቅርታ. It means “sorry”.' },
      after: 'Almaz makes you say it again without looking at your feet. Then she ties a packet of cardamom and holds out the loose end, so the third turn is yours.',
      ask: 'Is it ready?',
      choices: [
        { id: 'mended', label: 'Send the packet to Meron',
          reply: 'Her nephew takes it on his bicycle and is back before the kettle boils. “She counted the turns,” he says. “Then she laughed. She says the last page got wet, and she can’t read her own ending. And where would a person sing a song, if it was only once?”' },
      ],
    },
    {
      id: 'page', at: 'rahel', lead: 'The last page got wet, and Rahel is good with old paper.', action: 'Save the last page',
      open: trusted, optional: () => true,
      intro: 'Rahel lays the page under a lamp and tilts it. “The ink has gone, but the pen left a groove.” Three different last lines rise out of the gray. “She couldn’t choose. Or she was waiting for somebody to ask.”',
      ask: 'Which line ends the song?',
      choices: [
        { id: 'window', label: '“Leave the window open. I’m only down the road.”',
          reply: '“That one is for her sister,” says Rahel, copying it out in pencil. “You can tell who a line is looking at.”' },
        { id: 'burn', label: '“And if the bread is burning, let it burn.”',
          reply: '“Good,” says Rahel, copying it out in pencil. “I’d have picked the polite one and regretted it by supper.”' },
        { id: 'home', label: '“Wait for me, last bus. I’m bringing everyone home.”',
          reply: '“That’s a line for people who have stood in the rain,” says Rahel, who walked here in it. She copies it out in pencil.' },
      ],
    },
    {
      id: 'van', at: 'nahom', lead: 'Sing it on the last run, where the notebook was lost.', action: 'Board the last run',
      open: trusted,
      intro: has => 'Nahom has wiped the back row twice and switched off his own radio. Seven passengers, one of them asleep. Meron gets on with flour on her sleeve and the notebook in both hands.' +
        (has('told') ? ' Lily is already in the second row, pretending to read the fare board.' : ' Lily gets on behind her, asking why the oven is off.'),
      cameos: {
        'front-seat': 'Nahom’s mother has the front seat. She has told everyone to hush.',
        'at-the-door': 'Nahom’s mother has the front seat. She has told everyone to hush.',
      },
      ask: 'Where will you be?',
      choices: [
        { id: 'beside', ending: 'last-run', label: 'In the back row, next to her',
          reply: has => 'She sings it to the window. “The last bus knows my window, and it slows.” ' + lastLine(has) + ' Nobody gets off.\nNahom misses two stops. He says later that it was a mechanical fault.' },
        { id: 'doorway', ending: 'last-run', label: 'At the door, with Nahom',
          reply: has => 'From the door you can see all their faces. “The last bus knows my window, and it slows.” ' + lastLine(has) + '\nThe sleeping man opens one eye. “Again,” he says. Nahom takes the long way around so that there’s time.' },
      ],
    },
    {
      id: 'air', at: 'hana', lead: 'Sing it on the radio. Hana has kept four minutes free.', action: 'Go on air with Meron',
      open: has => trusted(has) && has('noticed', 'quoted', 'described'),
      intro: has => 'Hana has two microphones and a red bulb. “Four minutes before the news. No introduction unless she wants one.” Meron is wearing her apron over her good dress.' +
        (has('quoted') ? ' “A taxi driver called,” says Hana. “He wants to know how it ends.”' : ''),
      cameos: { 'time-check': 'Girma reads the time first. “You have plenty of time,” he adds, off the script.' },
      ask: 'What do you tell Meron?',
      choices: [
        { id: 'named', ending: 'on-air', label: '“Say your name. Just once.”',
          reply: has => '“Meron,” she tells the whole city, “from the kitchen.” Then she sings. ' + lastLine(has) + '\nHana lets the silence run until the news is eleven seconds late. It has never been late before.' },
        { id: 'nameless', ending: 'on-air', label: '“You don’t have to say who you are.”',
          reply: has => '“This was left on a bus,” says Hana, and nothing else. Meron sings. ' + lastLine(has) + '\nThe phone rings until supper. Hana tells every caller the same thing. She’s a baker, and she’s gone to see to the bread.' },
      ],
    },
    {
      id: 'press', at: 'dawit', lead: 'Let Dawit finish the record.', action: 'Finish side B',
      open: has => trusted(has) && has('pressed'),
      intro: has => 'Dawit has hung blankets over everything that rattles. “One take,” he says. “If the oven calls, then the oven is on the record.” Meron puts a kitchen timer on the stool beside her.' +
        (has('printed') ? ' Eli’s photograph of her is pinned to the new sleeve. She has said yes to it.' : ''),
      ask: 'You have the switch. When do you stop?',
      choices: [
        { id: 'rolling', ending: 'side-b', label: 'Let the tape run after she stops',
          reply: has => 'She sings it through. ' + lastLine(has) + ' You keep your hand off the switch.\nFour seconds later the timer rings, she says “Sorry! The oven,” and all three of you are laughing on the best record Dawit will ever sell.' },
        { id: 'clean', ending: 'side-b', label: 'Stop the tape on the last note',
          reply: has => 'She sings it through. ' + lastLine(has) + ' You stop the tape, and the timer rings for nobody.\nDawit writes her name on the white label. He has had four years to decide on the lettering.' },
      ],
    },
    {
      id: 'cafe', at: 'lily', lead: 'Sing it at the café, after closing.', action: 'Stay after closing',
      open: has => trusted(has) && has('told'),
      intro: has => 'Lily has turned the sign around and pushed the tables back. Meron stands where the cake stand goes. The sisters are being very careful not to look at each other.' +
        (has('printed') ? ' Eli’s photograph leans against the coffee jar.' : ''),
      cameos: {
        thirty: 'Thirty cups are out. For once, nobody has asked to borrow one.',
        'twenty-nine': 'Twenty-nine cups are out, with a gap in the row for the famous one.',
      },
      ask: 'The song ends. What do you do?',
      choices: [
        { id: 'clapped', ending: 'after-closing', label: 'Start the clapping',
          reply: has => 'She sings it to the coffee jar. ' + lastLine(has) + ' You start the clapping, and Lily stops it, because she’s crossing the room.\n“The radio,” she says into Meron’s shoulder. “You told me it was the radio.”' },
        { id: 'quiet', ending: 'after-closing', label: 'Let the quiet last',
          reply: has => 'She sings it to the coffee jar. ' + lastLine(has) + ' Nobody claps. The fridge hums the note she finished on.\n“Again,” says Lily at last. “And face this way.”' },
      ],
    },
    {
      id: 'left', at: 'nahom', lead: 'Leave it there. Nahom saw her home.', action: 'Ask how she was',
      open: has => has('denied') && !has('mended'),
      intro: '“She rode with me,” says Nahom. “Back row, book in her lap. She asked who found it, and I said a friend. She said a friend would have told her.” He straightens the fare board. “She took her window seat, though.”\nAlmaz might still know how to mend this.',
      ask: 'Is that how it ends?',
      choices: [
        { id: 'over', ending: 'returned', label: '“Then that’s the end of it.”',
          reply: '“Maybe,” says Nahom.\nA month later somebody passes you on the sidewalk with a tray of bread, humming. It still stops before the end.' },
      ],
    },
  ],
  endings: [
    { id: 'last-run', name: 'The last run', keepsake: 'A card from the back row. RESERVED FOR SINGING, in Nahom’s capitals.', icon: 'bus' },
    { id: 'on-air', name: 'Four minutes', keepsake: 'A page of Hana’s log. LEFT ON A BUS. DO NOT CUT.', icon: 'mic' },
    { id: 'side-b', name: 'Side B', keepsake: 'A white label with a floury thumbprint. Dawit wouldn’t let her wipe it.', icon: 'record' },
    { id: 'after-closing', name: 'After closing', keepsake: 'A bill from the café. One song, paid in full.', icon: 'note' },
    { id: 'returned', name: 'Returned to owner', keepsake: 'A loose end of yellow thread. You could still learn the knot.', icon: 'thread' },
  ],
}
