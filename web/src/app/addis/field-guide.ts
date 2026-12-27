import { heritage, lake, landmarks, palace, pitch, towers } from './city-layout'
import { corridor, offset, streetAt, visitingRadius } from './city-plan'
import type { Journey } from './journey'
import type { Spot } from './navigation'
import type { Point } from './stories'

type Building = typeof heritage[number]['kind'] | 'trinity' | 'hall' | 'science' | 'union' | 'palace' | 'lake' | 'square' | 'pitch'

interface Entry {
  key: Building
  name: string
  am: string
  area: string
  sketch: string
  text: string
  question: string
  options: [string, string, string]
  answer: number
  source: string
  height: number
  framing?: { yaw?: number; lateral?: number; range?: number; lift?: number }
}

export const trails = ['Bole to the Union', 'The north road', 'Piassa to the railway', 'Places to gather'] as const
const entries: Entry[] = [
  {
    key: 'medhane', name: 'Medhane Alem', am: 'ቦሌ መድኃኔዓለም', area: 'Bole', height: 24,
    sketch: 'Look above the long rows of pale columns.',
    text: 'Bole’s cathedral stands close to Edna Mall. In the gaps between the shops you can pick out its blue-green domes. The largest rises above the centre.',
    question: 'What would you sketch above the columns?',
    options: ['A clock face', 'A cluster of domes', 'A glass pyramid'], answer: 1,
    source: 'https://real.et/churches/bole-medhane-alem-cathedral',
  },
  {
    key: 'dembel', name: 'Dembel City Center', am: 'ደምበል', area: 'Africa Avenue', height: 30,
    sketch: 'Follow the road from the airport towards Meskel Square.',
    text: 'Minibus passengers can use a shopping centre as a landmark. Dembel stands on Africa Avenue, the long diagonal also known as Bole Road.',
    question: 'Someone says “Bole Road”. Which street do you take?',
    options: ['Churchill Avenue', 'Niger Street', 'Africa Avenue'], answer: 2,
    source: 'https://real.et/malls/dembel-city-centre',
  },
  {
    key: 'hall', name: 'Africa Hall', am: 'አፍሪካ አዳራሽ', area: 'Menelik II Avenue', height: 15,
    sketch: 'Trace the long west face of the conference building.',
    text: 'In May 1963 African leaders met at Africa Hall to establish the Organization of African Unity. The glass façade faces Menelik II Avenue. Try the nearby radio for the charter story.',
    question: 'Which group began its work here in 1963?',
    options: ['The Organization of African Unity', 'The African Union', 'The League of Nations'], answer: 0,
    source: 'https://africahall.uneca.org/sites/default/files/documents/180809_africa-hall_executive-presentation_rev-c-edited.pdf',
  },
  {
    framing: { lateral: .64 },
    key: 'union', name: 'African Union', am: 'የአፍሪካ ህብረት', area: 'Roosevelt Street', height: 49,
    sketch: 'Look for a low meeting hall beside a tall office building.',
    text: 'Across town from Africa Hall, the African Union opened its headquarters complex in 2012. A conference centre sits beside a much taller office tower.',
    question: 'Which pair marks this part of the skyline?',
    options: ['A station and a clock', 'A tower and a low hall', 'Two obelisks'], answer: 1,
    source: 'https://au.int/sites/default/files/pressreleases/28946-pr-28_01_2012_18summit_pr_inauguration.pdf',
  },
  {
    key: 'martyrs', name: 'Yekatit 12', am: 'የካቲት ፲፪', area: 'Sidist Kilo', height: 21,
    sketch: 'Pause at the white obelisk in Sidist Kilo.',
    text: 'The memorial honours people killed in Addis Ababa in February 1937 during the Italian occupation. Yekatit 12 is the date in the Ethiopian calendar. The reliefs at the foot of the obelisk tell the story.',
    question: 'Which square holds this memorial?',
    options: ['Meskel Square', 'Mexico Square', 'Sidist Kilo'], answer: 2,
    source: 'https://www.visitethiopia.et/space/yekatit-square',
  },
  {
    key: 'victory', name: 'Victory Monument', am: 'ድላችን ሐውልት', area: 'Arat Kilo', height: 22,
    sketch: 'Follow King George VI Avenue south to Arat Kilo.',
    text: 'Meyazia 27 Square is also called Arat Kilo. Its column commemorates the end of the Italian occupation in 1941. A lion stands high above the figures at its base.',
    question: 'Which animal crowns the monument?',
    options: ['A lion', 'A horse', 'An eagle'], answer: 0,
    source: 'https://real.et/living/meyazia-27-square',
  },
  {
    framing: { lateral: .64 },
    key: 'trinity', name: 'Holy Trinity', am: 'ቅድስት ሥላሴ', area: 'Arat Kilo', height: 23.5,
    sketch: 'Head southeast from the Victory Monument. Look across the forecourt from Niger Street.',
    text: 'Holy Trinity Cathedral stands near Arat Kilo. Outside, statues line the approach. Inside, stained glass, wall paintings and a painted dome draw the eye upward.',
    question: 'What brings coloured daylight into the church?',
    options: ['A glass floor', 'Stained glass', 'A wall of lamps'], answer: 1,
    source: 'https://visitaddisababa.et/explore/holy-trinity-cathedral-museum',
  },
  {
    framing: { lift: 32 },
    key: 'science', name: 'Science Museum', am: 'የሳይንስ ሙዚየም', area: 'Menelik II Avenue', height: 15,
    sketch: 'See how many curves you can find on the museum roof.',
    text: 'The Science Museum opened in 2022. From above, a wide ring and a dome stand out against the nearby gardens. Solar panels help supply the building with electricity.',
    question: 'Which two shapes would you see from above?',
    options: ['A ring and a dome', 'A pair of triangles', 'Two square courtyards'], answer: 0,
    source: 'https://www.ena.et/web/eng/w/en_38788',
  },
  {
    key: 'stGeorge', name: 'St George Cathedral', am: 'አራዳ ጊዮርጊስ', area: 'Piassa', height: 26,
    sketch: 'Look for the corners beneath the roof in Arada.',
    text: 'At first glance St George looks round. Follow the eaves and count the straight sides of its octagon. The cathedral was the site of the 1930 imperial coronation.',
    question: 'How many sides does the plan have?',
    options: ['Six', 'Twelve', 'Eight'], answer: 2,
    source: 'https://www.visitethiopia.et/space/arada-gyorgis',
  },
  {
    key: 'taitu', name: 'Taitu Hotel', am: 'እቴጌ ጣይቱ ሆቴል', area: 'Piassa', height: 12,
    sketch: 'Find the wooden veranda off Churchill Avenue.',
    text: 'Empress Taytu founded this hotel in the early twentieth century. Look for the long balcony above the entrance. The dark wooden posts set it apart from the modern towers to the south.',
    question: 'Which detail belongs in a sketch of the hotel?',
    options: ['A railway clock', 'A wooden balcony', 'A glass office tower'], answer: 1,
    source: 'https://www.taituhotel.com/index.html',
  },
  {
    framing: { lateral: -.32 },
    key: 'anwar', name: 'Grand Anwar Mosque', am: 'አንዋር መስጊድ', area: 'Merkato', height: 26,
    sketch: 'Look for a minaret above the roofs of Merkato.',
    text: 'The green and white of Grand Anwar Mosque stand out among the shops of Merkato. The narrow tower is a minaret. Stay on the street for a view above the market stalls.',
    question: 'Which colours mark the mosque?',
    options: ['Green and white', 'Red and black', 'Ochre and blue'], answer: 0,
    source: 'https://www.visitethiopia.et/space/grand-anwar-mosque',
  },
  {
    framing: { range: 8 },
    key: 'lion', name: 'Lion of Judah', am: 'የይሁዳ አንበሳ', area: 'Legehar', height: 10,
    sketch: 'Look towards the old railway station for a flash of gold.',
    text: 'A gilded bronze lion stands on a dark granite base near the station. Taken to Rome during the Italian occupation, the statue returned to Addis Ababa in the 1960s.',
    question: 'What gives the lion its golden appearance?',
    options: ['Painted timber', 'Polished sandstone', 'Gilded bronze'], answer: 2,
    source: 'https://www.visitethiopia.et/space/the-lion-of-judah-statue',
  },
  {
    framing: { yaw: Math.PI - .21 },
    key: 'palace', name: 'Ethnological Museum', am: 'የብሔረሰቦች ሙዚየም', area: 'Sidist Kilo', height: 9,
    sketch: 'Look for green trim and a balcony above the entrance.',
    text: 'A palace became part of a university. The former home of Emperor Haile Selassie now houses the Ethnological Museum on Addis Ababa University’s Sidist Kilo campus. Look up from the broad steps to the shaded balcony.',
    question: 'What was the museum building before it became part of the university?',
    options: ['A palace', 'A sports club', 'A post office'], answer: 0,
    source: 'https://visitaddisababa.et/explore/ethnological-museum',
  },
  {
    framing: { yaw: -.61, lift: 39 },
    key: 'lake', name: 'Friendship Square', am: 'ወዳጅነት አደባባይ', area: 'Sheger Park', height: 5,
    sketch: 'Find the water garden between the flower beds.',
    text: 'At Friendship Square, paths and flower beds follow the sloping ground. Ducks share a man-made lake with fish. On special occasions the fountains put on a show. We’ve switched them on for your visit.',
    question: 'What lies between the flower beds in this view?',
    options: ['A railway cutting', 'A water garden', 'A running track'], answer: 1,
    source: 'https://visitethiopia.et/space/sheger-park',
  },
  {
    framing: { lift: 32 },
    key: 'square', name: 'Meskel Square', am: 'መስቀል አደባባይ', area: 'Meskel', height: 7,
    sketch: 'Trace the curve of the steps along the open ground.',
    text: 'Those terraces give a crowd a view across Meskel Square. The square takes its name from the Meskel festival. People gather here for Demera, when a great bonfire lights the evening.',
    question: 'What helps people in the back see across the square?',
    options: ['Balconies', 'A glass roof', 'The rising terraces'], answer: 2,
    source: 'https://www.addismayor.gov.et/cityprojects/mesquel-square-project',
  },
  {
    framing: { lift: 32 },
    key: 'pitch', name: 'Youth sports grounds', am: 'የእግር ኳስ ሜዳ', area: 'Ring Road', height: 2,
    sketch: 'Look for the white circle inside the green pitch.',
    text: 'The map marks the youth sports grounds inside the eastern arc of the Ring Road. On our small practice pitch, follow the halfway line to the centre circle. A player can point to the pitch and say ሜዳ, “field”.',
    question: 'Which word could a player use for the field?',
    options: ['ሜዳ', 'መኪና', 'ሰዓት'], answer: 0,
    source: 'https://www.openstreetmap.org/way/752401911',
  },
]

export type FieldStop = Entry & { id: string; trail: string; building: Point & { w: number; d: number }; point: Point }

export const fieldStops: FieldStop[] = entries.map((entry, i) => {
  const building = entry.key === 'palace' ? palace : entry.key === 'lake' ? lake : entry.key === 'pitch' ? pitch
    : [...heritage, ...landmarks, ...towers].find(l => l.kind === entry.key)!
  // The cathedral's forecourt and entrance road face west toward Niger Street.
  const entrance = entry.key === 'trinity' ? { x: -13.6, z: -158 } : building
  const { road, along, across } = streetAt(entrance)
  const king = corridor('King George VI Avenue')[0]!
  const point = entry.key === 'martyrs' ? offset(king, -9.1, king.length - 18)
    : entry.key === 'victory' ? offset(king, 9.1, 21)
    : offset(road, 9.1 * Math.sign(across), along)
  return { ...entry, id: 'field-' + entry.key, trail: trails[Math.floor(i / 4)]!, building, point }
})

export const fieldStop = (id: string | null) => fieldStops.find(p => p.id === id)
export const collected = (s: Journey) => fieldStops.filter(p => s.done.includes(p.id))
export const remaining = (s: Journey, trail: string) =>
  fieldStops.find(p => p.trail === trail && !s.done.includes(p.id))

export function fieldMarker(s: Journey, stop: FieldStop): Spot {
  const done = s.done.includes(stop.id)
  return { ...stop.point, kind: 'place', id: stop.id, name: stop.name, done, label: done ? 'Read field note' : 'Look closer' }
}

export function collectNote(s: Journey, stop: FieldStop, pick: number): Journey {
  if (s.era !== 'today' || s.done.includes(stop.id) || pick !== stop.answer ||
    Math.hypot(s.pose.x - stop.point.x, s.pose.z - stop.point.z) > visitingRadius) return s
  const next = { ...s, done: [...s.done, stop.id] }
  const reward = remaining(next, stop.trail) ? 6 : 18
  return { ...next, xp: s.xp + reward, earned: s.earned + reward }
}
