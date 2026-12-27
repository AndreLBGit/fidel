import type { Has, Tale } from './tales'

const heard = (has: Has) => has('named', 'mystery')
const struck = (has: Has) => has('asked', 'promised')
const signed = (has: Has) => has('sacks', 'shout')
const covered = (has: Has) => has('gloved', 'roped')
const wired = (has: Has) => has('loud', 'airwaves')

const settled = (has: Has, result: 'won' | 'lost' | 'level') =>
  has('shout') ? '\nAlmaz shouted for ninety minutes. On Monday she sells pepper in a whisper.'
    : !has('sacks') ? ''
    : result === 'won' ? '\nOn Sunday Almaz’s nephew washes the minibus. Nahom shows him the parts he missed.'
    : result === 'lost' ? '\nOn Monday you carry your first sack up Spice Row, sneezing all the way.'
    : '\n“A draw means everybody pays,” says Almaz. You carry the sacks, and her nephew washes the minibus.'

const dive = (has: Has) =>
  has('tipped') ? 'She watches the foot that stays still, and goes where it points.'
    : has('handed') ? 'Thanks to you, his foot doesn’t give him away any more. She gets one fingernail to the ball, and it’s enough.'
    : 'She guesses right, and gets both hands to the ball.'

export const derby: Tale = {
  id: 'derby', title: 'The talking goalkeeper', color: '#8f2d2a', reward: 24,
  hook: 'Last Stop have lost nine finals. Their goalkeeper would like to be on the radio, describing the tenth.',
  scenes: [
    {
      id: 'cassette', at: 'nahom', lead: 'Last Stop have a final on Saturday. They’ve lost nine.', action: 'Ask about the final',
      open: () => true,
      intro: '“Saturday, four o’clock,” says Nahom. “Last Stop against Spice Row, for the Coffee Pot. We’ve lost nine finals.” Behind him, somebody throws the goalkeeper an orange.\n“And Hiwot takes it,” says the goalkeeper, to nobody, “without even looking.” Nahom shrugs. “She talks all match. You stop hearing it.”\nWhen he goes to count shirts, Hiwot gives you a cassette. “Hana needs a voice for the final. Will you take her mine?”',
      ask: 'It’s the same final. What do you say?',
      choices: [
        { id: 'hush', label: '“I’ll take it, and I won’t tell Nahom.”',
          reply: '“I’ll tell him myself,” says Hiwot. “After the final.” You point out that it’s the same final. “I know which final it is!”\nShe goes back to her goal. Three oranges go past her, and she doesn’t say a word about any of them.' },
        { id: 'spoken', label: '“I’ll take it, once you’ve told Nahom.”',
          reply: 'She tells him very fast, with her gloves still on. Nahom nods, the way he nods at a passenger with the wrong change.\n“On the radio,” he says. “During the match. Good. That’s good.” He folds the same shirt four times.' },
      ],
    },
    {
      id: 'audition', at: 'hana', lead: 'She needs a voice for Saturday’s final.', action: 'Play her the cassette',
      open: has => has('hush', 'spoken') && !heard(has),
      intro: '“My commentator has moved to Hawassa,” says Hana. “I have ninety minutes of football and nobody to say it.” She puts the cassette in. There’s wind, then boots, then Hiwot, out of breath, describing a match from the middle of it.\nA striker is coming straight at her. Something goes thud. Then, very politely, she speaks to him.',
      errand: { kind: 'hear', goal: 'What does Hiwot tell the striker?', options: [86, 87, 10], answer: 87,
        hint: 'Listen again for ይቀመጡ. He’s on the ground, and she’s being a good host.' },
      after: '“He’s flat on his back,” says Hana, “and she’s offering him a seat.” She plays it again. She plays it a third time with her eyes shut.\n“Who is that? And why is somebody kicking a ball at her?”',
      ask: 'What do you tell Hana?',
      choices: [
        { id: 'named', label: '“Hiwot. She keeps goal for Last Stop.”',
          reply: 'Hana writes GOAL next to four o’clock, and RADIO next to four o’clock, and looks at them both for a while.\n“The chair is hers if she wants it,” she says. “I won’t breathe a word on air. I’ll only telephone her team, to check how she spells her name.”' },
        { id: 'mystery', label: '“Play it to the city, and let them guess.”',
          reply: 'By five o’clock it’s on the air. “Saturday. The final. A voice you’ve never heard.” Then ten seconds of tape, with the thud and the offer of a seat.\nThe telephone doesn’t stop. Everybody wants to know who she is, and every minibus in Addis has Hana on.' },
      ],
    },
    {
      id: 'crossed-out', at: 'nahom', lead: 'He’s been at the team sheet with a pen.', action: 'Ask about the team sheet',
      open: heard,
      intro: has => has('spoken')
        ? 'Nahom looks pleased with himself, and close to tears. “I’ve crossed Hiwot off the team sheet,” he says. “Saba has it now. So she can go on the radio and not worry about us.”\nYou ask what Hiwot said. “It’s a surprise,” says Nahom. Hiwot is standing right behind him with her gloves on. The final is tomorrow, and Last Stop have nobody in goal.'
        : (has('mystery')
          ? '“I had the radio on for the traffic,” says Nahom. “Then a voice asked a striker to sit down. I’ve had that voice behind me for six years.” He looks at you. “And somebody carried it to Hana.”'
          : '“A woman from the radio telephoned,” says Nahom. “She wanted to know how our goalkeeper spells her name. So I asked her why.” He looks at you. “She said you’d been very helpful.”') +
          '\nHe has crossed Hiwot off the team sheet, and Saba has the sheet. Hiwot is sitting in the empty goal. The final is tomorrow.',
      ask: 'What do you do?',
      choices: [
        { id: 'asked', label: 'Ask Hiwot what she wants',
          reply: has => '“The goal,” says Hiwot. Then, “The microphone.” Then, loud enough for the whole square, “Both! I want both!” She stops. “Nobody’s asked me before. I didn’t know it would come out like that.”\nNahom is still holding the pen. ' +
            (has('hush') ? '“You could have told me,” he says.' : '“I could have asked you that,” he says. “Before I found a pen.”') +
            ' And then, “How long is a microphone cable?”' },
        { id: 'promised', label: '“Leave it with me, Nahom.”',
          reply: '“The sheet can’t change unless Almaz signs it,” says Nahom, “and Almaz has won nine finals. So find me somebody with hands.” He shakes yours for a long time.\nHiwot takes one glove off, and puts it on again. You’re halfway across the square before you notice that nobody asked her.' },
      ],
    },
    {
      id: 'goalpost', at: 'saba', lead: 'Tie the microphone to the goalpost. She’s the referee, and she’ll allow it.', action: 'Walk out with the referee',
      open: has => signed(has) && wired(has),
      intro: has => '“A goalkeeper may not leave the field,” says Saba, who has read the rules in three languages. “It doesn’t say she may not broadcast from it.” ' +
        (has('loud') ? 'There’s a loudspeaker behind the goal, and Hiwot’s voice goes twice around the square.'
          : 'Hiwot’s voice comes out of two hundred pocket radios, all around the square.') +
        '\nLast Stop are winning, two goals to one, with a minute to go. Then Nahom grabs the ball, the way he’d grab a late passenger. “Penalty,” Hiwot tells the city. “Oh, Nahom.”',
      cameos: { 'side-b': 'Dawit played Meron’s record at half-time. Nobody went for coffee.' },
      ask: 'Almaz’s nephew can hear every word she says',
      choices: [
        { id: 'bluff', ending: 'left-is-left', label: '“Say left. Then go right.”',
          reply: has => (has('tipped')
            ? '“His foot says left,” Hiwot tells the city. It doesn’t. He looks down to check, and by the time he has kicked it she’s lying on the ball.'
            : '“I’m going left,” Hiwot tells the city. The nephew aims right, and she’s already there, holding the ball like a hot loaf.') +
            '\nLast Stop have the Pot. Then Hana arrives, still in her headphones. “You told my listeners left. On my radio, left is left.”\n“Off the air for a month,” says Hiwot, into the microphone. “And she takes it well.”' + settled(has, 'won') },
        { id: 'truth', ending: 'half-a-pot', label: '“Tell them the truth.”',
          reply: has => (has('tipped')
            ? '“His foot says right,” Hiwot tells the city. The nephew looks down at his foot, moves it, and scores on the left.'
            : has('handed')
            ? '“I’m going left,” Hiwot tells the city. The nephew leans in to the microphone. “Then I’ll go right. Thank you for the pictures.” They both keep their word.'
            : '“I’m going left,” Hiwot tells the city. The nephew thinks about it until Saba looks at her watch. Then he believes her, and scores on the right.') +
            '\nTwo all, and it’s getting dark. Spice Row take the Pot, and Last Stop take the lid. “Every Saturday,” says Hana. “From the goal, if you like.”' + settled(has, 'level') },
      ],
    },
    {
      id: 'commentary', at: 'hana', lead: 'Give Hiwot the microphone, and let Rahel keep goal.', action: 'Take Hiwot on air',
      open: covered,
      intro: has => 'Hana has carried a table, two chairs and a red bulb to the top of the steps. Hiwot sits down in her goalkeeper’s gloves, out of habit.' +
        (has('promised') ? ' You ask her, a day late, if this is what she wanted. “Half of it,” she says.' : '') +
        '\nBelow, Rahel ' +
        (has('roped') ? 'has put her rope across the goal, and the Spice Row forwards have stopped to read the sign.'
          : 'is showing the Spice Row forwards where to wipe their feet.') +
        ' Saba has let her hang a small radio in the net, for company. The bulb goes red.',
      cameos: {
        'time-check': 'Girma gives the time at kick-off. “Four o’clock,” he says. “You have ninety minutes.”',
        thirty: 'Lily has carried thirty cups up the steps for half-time. She’s counting them.',
      },
      ask: 'Rahel can hear every word she says',
      choices: [
        { id: 'fair', ending: 'saturday-voice', label: '“Call it straight, for both sides.”',
          reply: has => 'She does. Rahel stops five and lets three in, and asks each scorer to put the ball back where it was found. Last Stop lose their tenth final, three goals to two.\nNahom listens to his own mistakes on somebody’s radio. In her voice they sound heroic. He climbs all the way up the steps to ask if there’s a tape.' + settled(has, 'lost') },
        { id: 'coached', ending: 'saturday-voice', label: '“Help Rahel. Tell her where to stand.”',
          reply: has => '“Rahel takes two steps left,” says Hiwot, and Rahel takes two steps left. Spice Row soon find a radio of their own. By half-time all twenty-two players are doing whatever Hiwot says.\n“And everybody sits down,” she says, just to see. Everybody sits down. It ends three all, and Saba rules that the goalkeeper on the steps was the best player on the field.' + settled(has, 'level') },
      ],
    },
    {
      id: 'signature', at: 'almaz', lead: 'She runs Spice Row. Hiwot can’t play unless she signs the sheet.', action: 'Ask for her signature',
      open: has => struck(has) && !signed(has), optional: covered,
      intro: has => (has('mystery') ? '“She told my nephew to sit down,” says Almaz. “On the radio.” She sounds almost pleased.\n' : '') +
        'The Coffee Pot is on the shelf above her scale. “If I sign, my nephew has to get past Hiwot,” says Almaz. “If I don’t, he has to get past nobody.” She picks up a pen all the same.\n“Everything on this street has a price. If we win, you carry my sacks for a month.”',
      errand: { kind: 'say', goal: 'Tell Almaz it’s a fair price', options: [171, 194, 211], answer: 211,
        hint: 'Look for ተመጣጣኝ. It means that a price is reasonable.' },
      after: '“It’s a shocking price,” says Almaz. “You were supposed to argue.” She looks up at the Pot. “Nine finals. I watched the last seven sitting down.”',
      ask: 'What do you ask for in return?',
      choices: [
        { id: 'sacks', label: '“If we win, your nephew washes the minibus.”',
          reply: '“Done,” says Almaz, and signs. Her nephew looks up from his paper packets. Nobody asked him, either.\n“Inside and out,” you say. “Every sack,” says Almaz. You shake on it, and you sneeze until supper.' },
        { id: 'shout', label: '“Nothing. Just come and shout.”',
          reply: 'Almaz turns the pen over. “I haven’t shouted at a match since the second final,” she says. “There’s been no need.”\nShe signs, crosses out the sacks, and goes into the back to practice. Two streets away, a dog starts barking.' },
      ],
    },
    {
      id: 'cable', at: 'dawit', lead: 'Hiwot wants the goal and the microphone. He sells long cables.', action: 'Ask for a long cable',
      open: has => has('asked') && !wired(has), optional: () => true,
      intro: '“From the goalpost to Hana’s table is sixty-two paces,” says Dawit, before you’ve finished asking. “I measure it every year. I always thought that one day somebody would want to talk from there.”\nHe puts everything on the counter at once, and then he can’t remember what plugs into what.',
      errand: { kind: 'order', goal: 'Follow her voice from the goal to the city', hint: 'Start with whatever is closest to Hiwot. The aerial comes last.',
        cards: [
          { label: 'The aerial', detail: 'on the radio station’s roof', place: 4, art: 'aerial' },
          { label: 'The microphone', detail: 'tied to the goalpost', place: 1, art: 'post' },
          { label: 'Hana’s desk', detail: 'with the red bulb', place: 3, art: 'desk' },
          { label: 'The cable', detail: 'sixty-two paces of it', place: 2, art: 'drum' },
        ] },
      after: '“One, two,” says Dawit into the microphone. In the café next door, the radio says “One, two.” Somebody in there says “Three.”',
      ask: 'Who gets to hear her?',
      choices: [
        { id: 'loud', label: 'Put a loudspeaker by the goal as well',
          reply: 'Dawit brings out one the size of a goat. “Then the strikers will hear everything she says about them,” he says. He thinks it over. “And so will Nahom.”\nHe goes back in for the bigger one.' },
        { id: 'airwaves', label: 'Anybody with a radio',
          reply: '“So, everybody,” says Dawit. “Half the crowd brings a radio anyway. They like to be told what they’re looking at.”\nHe puts the loudspeaker back on its shelf, and gives it a pat.' },
      ],
    },
    {
      id: 'in-goal', at: 'nahom', lead: 'Put Hiwot in goal, and win it.', action: 'Go to the final',
      open: signed,
      intro: 'Saba has the signed sheet in her top pocket. Up on the steps, Hana is describing the match herself. “Something has happened,” she tells the city. “People are pleased.”\nLast Stop are winning, two goals to one, with a minute to go. Then a high ball comes over, and Nahom, who has spent six years pulling people in through a moving door, pulls it in. Penalty. Hiwot hasn’t said a word all afternoon.',
      cameos: {
        'front-seat': 'Nahom’s mother has the best place on the steps. She has told the referee where to stand.',
        'at-the-door': 'Nahom’s mother has the best place on the steps. She has told the referee where to stand.',
      },
      ask: 'Almaz’s nephew puts the ball on the spot',
      choices: [
        { id: 'talk', ending: 'tenth-final', label: '“Talk, Hiwot! Talk!”',
          reply: has => '“And here he comes,” says Hiwot, and her shoulders drop. ' + dive(has) + ' She’s still describing it when she lands.\nTen finals, and Last Stop have the Pot. Hana heard her from the top of the steps. “Next season,” she says, and writes it down in ink.' + settled(has, 'won') },
        { id: 'silence', ending: 'tenth-final', label: 'Say nothing, and let her think',
          reply: has => 'The whole square goes quiet. ' + dive(has) + ' She stands up and says the first thing she’s said all day. “Is that it?”\nTen finals, and Last Stop have the Pot. The chair at the radio goes to a man who tells the city that football has occurred.' + settled(has, 'won') },
      ],
    },
    {
      id: 'keeper', at: 'rahel', lead: 'She could keep goal. Nobody gets past her at the museum.', action: 'Ask her to keep goal',
      open: has => struck(has) && !covered(has), optional: signed,
      intro: 'Forty children are running at a glass case. Rahel takes one step to her left, and they stop. “Bags off first,” she says. The bags come off.\nYou tell her about Saturday. “I’ve never played football,” says Rahel. “What does a goalkeeper do?” You say that she stops people touching the net. “But that’s my job,” says Rahel. “Outdoors.”',
      ask: 'What does she bring?',
      choices: [
        { id: 'gloved', label: 'Lend her Hiwot’s spare gloves',
          reply: 'She puts them on over her white cotton ones. “One pair for the ball,” she says, “and one in case it’s old.”\nThen she asks how many goals are normal. You say two or three. “A year?” says Rahel.' },
        { id: 'roped', label: 'Her own rope, and the sign',
          reply: 'She packs two brass posts, a red rope and a sign that says PLEASE DO NOT TOUCH. “Will the referee mind?”\nYou say that the referee is Saba. “Then I’ll bring the good rope,” says Rahel.' },
      ],
    },
    {
      id: 'penalties', at: 'eli', lead: 'He has photographed every penalty this season.', action: 'Study the penalties',
      open: has => has('hush', 'spoken') && !has('tipped', 'handed'), optional: () => true,
      intro: 'Eli has four prints on the line. “Almaz’s nephew. Four penalties, four goals,” he says. “And look at the goalkeepers.” All four are diving the wrong way, beautifully.\n“He gives himself away every time. I had to print these twice before I saw it.”',
      errand: { kind: 'find', goal: 'What gives him away?', options: [
        { label: 'His eyes', detail: 'looking left', art: 'eyes', hint: 'He looks left in all four. The ball only goes left in two of them.' },
        { label: 'His lucky sock', detail: 'rolled down', art: 'sock', hint: 'It’s rolled down in all four. It’s rolled down at weddings.' },
        { label: 'His standing foot', detail: 'pointing at a corner', art: 'foot' },
        { label: 'His run-up', detail: 'four steps', art: 'steps', hint: 'Four steps, four times. It doesn’t tell you a thing.' },
      ] },
      after: '“The foot that stays still,” says Eli. “It points where the ball is going. Nobody looks at it, because nothing is happening there.”',
      ask: 'Who should see these?',
      choices: [
        { id: 'tipped', label: '“Hiwot. She’s the one diving.”',
          reply: 'Hiwot looks at the four prints, and then at the four goalkeepers, and winces for each of them.\n“His foot,” she says. “All season I’ve been looking him in the eye.” She keeps the best print inside her glove.' },
        { id: 'handed', label: '“Almaz’s nephew. They’re his feet.”',
          reply: '“You do know which side you’re on?” says Eli. He wraps them up all the same.\nThe nephew looks at his own foot for a long time. The next morning somebody has left you a packet of pepper, tied with yellow thread. There’s no note.' },
      ],
    },
    {
      id: 'no-keeper', at: 'nahom', lead: 'Go to the final as you are, with nobody in goal.', action: 'Go as you are',
      open: has => struck(has) && !signed(has) && !covered(has),
      intro: 'It’s Saturday. Last Stop have ten players and a bag of gloves. Nahom looks along the line, and then he looks at you. He keeps looking.\n“You have hands,” he says.\nKick-off isn’t until four. Almaz still has a pen, and Rahel has stopped bigger crowds than this.',
      ask: 'Is that the plan?',
      choices: [
        { id: 'hands', ending: 'you-had-hands', label: 'Put the gloves on',
          reply: has => 'Seven nil. The first five aren’t your fault. You stop the sixth with your face, and it goes in anyway.\nHiwot is on the steps, telling a man without his glasses what he’s missing. By half-time a hundred people have moved closer. “And our friend goes the wrong way,” she says. “But look how far!”' +
            (has('promised') ? '\nNobody mentions “Leave it with me”. They’re very kind about not mentioning it.'
              : '\nNahom sits down beside her for the last goal. “Next season,” he says, “I’ll ask first.”') },
      ],
    },
  ],
  endings: [
    { id: 'tenth-final', name: 'Ten finals, one Pot', keepsake: 'A minibus ticket made out to THE COFFEE POT. Window seat.', icon: 'pot' },
    { id: 'saturday-voice', name: 'The voice of Saturday', keepsake: 'Rahel’s label for the match ball. LEATHER AND MUD. PLEASE TOUCH.', icon: 'football' },
    { id: 'half-a-pot', name: 'The lid', keepsake: 'The lid of the Coffee Pot, until next year. Spice Row have the rest.', icon: 'lid' },
    { id: 'left-is-left', name: 'Left is left', keepsake: 'The new sign in Hana’s studio. LEFT IS LEFT. The arrow points right.', icon: 'arrow-sign' },
    { id: 'you-had-hands', name: 'You had hands', keepsake: 'Goalkeeper’s gloves, one size too big. Nahom says there’s no hurry to bring them back.', icon: 'glove' },
  ],
}
