import type { Cue } from './street-language'

function item(am: string, gloss: string): Cue {
  return { am, gloss, kind: 'vocabulary', id: 'Food & Drink-' + am }
}

export const goods = {
  potato: item('ድንች', 'potato'),
  carrot: item('ካሮት', 'carrot'),
  tomato: item('ቲማቲም', 'tomato'),
  milk: item('ወተት', 'milk'),
  banana: item('ሙዝ', 'banana'),
  apple: item('ፖም', 'apple'),
  onion: item('ሽንኩርት', 'onion'),
  butter: item('ቅቤ', 'butter'),
  injera: item('እንጀራ', 'injera'),
  egg: item('እንቁላል', 'egg'),
  bread: item('ዳቦ', 'bread'),
  coffee: item('ቡና', 'coffee'),
  tea: item('ሻይ', 'tea'),
  honey: item('ማር', 'honey'),
  salt: item('ጨው', 'salt'),
  sugar: item('ስኳር', 'sugar'),
  ginger: item('ዝንጅብል', 'ginger'),
  lemon: item('ሎሚ', 'lemon'),
}
export type Good = keyof typeof goods

export const marketPhrases: Cue[] = [
  { am: 'ምን ያህል ነው?', gloss: 'How much is it?', kind: 'phrase', id: '22' },
  { am: 'ይሄን መግዛት እፈልጋለሁ', gloss: 'I want to buy this', kind: 'phrase', id: '169' },
  { am: 'እባክዎን ይጠቅልሉልኝ', gloss: 'Please wrap it.', kind: 'phrase', id: '381' },
]
