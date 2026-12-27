import { describe, expect, it } from 'vitest'
import { begin, type Journey } from '../../src/app/addis/journey'
import { TaleArt, TaleIcon } from '../../src/app/addis/tale-art'
import { derby } from '../../src/app/addis/tale-derby'
import { openTale, pickChoice, progress, sceneAt, tell } from '../../src/app/addis/tales'

const play = (picks: string[]) => picks.reduce((s, choice) => {
  const result = pickChoice(s, 'derby', choice)
  expect(result, 'cannot reach ' + choice).toBeDefined()
  return result!.state
}, openTale(begin(), 'derby'))

const stops = (s: Journey) => progress(s, derby).leads.map(lead => lead.at).sort()
const last = (picks: string[]) => pickChoice(play(picks.slice(0, -1)), 'derby', picks.at(-1)!)!
const opening = (picks: string[], person: string) => {
  const s = play(picks)
  return tell(sceneAt(s, person)!.scene.intro, progress(s, derby).has)
}

const crossedOut = ['hush', 'named', 'asked']

describe('Before the final', () => {
  it('lets the rider see Hana and Eli in either order', () => {
    expect(stops(play(['hush']))).toEqual(['eli', 'hana'])
    expect(stops(play(['hush', 'tipped', 'named']))).toEqual(stops(play(['hush', 'named', 'tipped'])))
  })

  it('crosses Hiwot off the sheet for a reason that follows from what the rider did', () => {
    expect(opening(['hush', 'mystery'], 'nahom')).toContain('I had the radio on')
    expect(opening(['hush', 'named'], 'nahom')).toContain('spells her name')
    for (const told of ['named', 'mystery']) expect(opening(['spoken', told], 'nahom')).toContain('It’s a surprise')
  })

  it('offers Dawit’s cable only to a rider who asks Hiwot what she wants', () => {
    expect(stops(play(['hush', 'named', 'asked']))).toEqual(['almaz', 'dawit', 'eli', 'nahom', 'rahel'])
    expect(stops(play(['hush', 'named', 'promised']))).toEqual(['almaz', 'eli', 'nahom', 'rahel'])
    expect(opening(['hush', 'named', 'promised', 'gloved'], 'hana')).toContain('Half of it')
    expect(opening([...crossedOut, 'gloved'], 'hana')).not.toContain('Half of it')
  })
})

describe('Losing the goalkeeper', () => {
  it('can be left alone, and the rider ends up in goal', () => {
    expect(last([...crossedOut, 'hands'])).toMatchObject({ ending: { id: 'you-had-hands' }, reply: expect.stringMatching(/^Seven nil/) })
  })

  it('can be put right through Almaz, Rahel or both, in any order', () => {
    const finals = (picks: string[]) => progress(play(picks), derby).leads.filter(lead => lead.choices.some(choice => choice.ending)).map(lead => lead.at).sort()
    expect(finals([...crossedOut, 'sacks'])).toEqual(['nahom'])
    expect(finals([...crossedOut, 'roped'])).toEqual(['hana'])
    expect(finals([...crossedOut, 'loud'])).toEqual(['nahom'])
    expect(finals([...crossedOut, 'loud', 'shout'])).toEqual(['nahom', 'saba'])
    expect(finals([...crossedOut, 'roped', 'shout', 'loud'])).toEqual(['hana', 'nahom', 'saba'])
    expect(finals([...crossedOut, 'loud', 'roped', 'shout'])).toEqual(['hana', 'nahom', 'saba'])
    for (const fix of ['sacks', 'shout', 'gloved', 'roped']) {
      expect(pickChoice(play([...crossedOut, fix]), 'derby', 'hands'), fix).toBeUndefined()
    }
  })
})

describe('The final', () => {
  const live = [...crossedOut, 'sacks', 'airwaves']

  it.each([
    ['talk', 'tenth-final'], ['silence', 'tenth-final'], ['bluff', 'left-is-left'], ['truth', 'half-a-pot'],
  ])('ends %s with %s', (choice, id) => {
    expect(last([...live, choice])).toMatchObject({ ending: { id }, xp: 24, leads: [] })
  })

  it.each(['fair', 'coached'])('gives Hiwot the microphone when Rahel keeps goal and the rider picks %s', choice => {
    expect(last([...crossedOut, 'gloved', choice])).toMatchObject({ ending: { id: 'saturday-voice' }, xp: 24 })
  })

  it('makes Eli’s prints matter, depending on who has them', () => {
    const replies = (choice: string) => [[], ['tipped'], ['handed']].map(prints => last([...live, ...prints, choice]).reply)
    const [guess, tipped, handed] = replies('talk')
    expect(guess).toContain('She guesses right')
    expect(tipped).toContain('the foot that stays still')
    expect(handed).toContain('one fingernail')
    const [believed, moved, thanked] = replies('truth')
    expect(believed).toContain('he believes her')
    expect(moved).toContain('moves it, and scores on the left')
    expect(thanked).toContain('Thank you for the pictures')
  })

  it('settles the bet with Almaz by the result', () => {
    for (const win of ['talk', 'bluff']) expect(last([...live, win]).reply).toContain('nephew washes the minibus. Nahom')
    expect(last([...live, 'truth']).reply).toContain('You carry the sacks, and her nephew washes the minibus')
    expect(last([...live, 'gloved', 'fair']).reply).toContain('carry your first sack')
    expect(last([...crossedOut, 'gloved', 'fair']).reply).not.toContain('sack')
    expect(last([...crossedOut, 'shout', 'talk']).reply).toContain('sells pepper in a whisper')
  })
})

function drawn(node: unknown): string {
  if (Array.isArray(node)) return node.map(drawn).join('')
  if (!node || typeof node !== 'object') return ''
  const { type, props } = node as { type: unknown; props: Record<string, unknown> }
  if (typeof type === 'function') return drawn(type(props))
  return [props.d, props.cx, props.cy, props.transform].filter(Boolean).join() + drawn(props.children)
}

it('has a drawing of its own for every picture and keepsake', () => {
  const pictures = derby.scenes.flatMap(({ errand }) =>
    errand?.kind === 'order' ? errand.cards.map(card => card.art!) : errand?.kind === 'find' ? errand.options.map(option => option.art!) : [])
  expect(pictures).toHaveLength(8)
  const blank = drawn(TaleArt({ name: 'no such picture' }))
  const art = pictures.map(name => drawn(TaleArt({ name })))
  expect(art).not.toContain(blank)
  expect(new Set(art).size).toBe(pictures.length)
  const icons = derby.endings.map(end => drawn(TaleIcon({ name: end.icon })))
  expect(icons).not.toContain('')
  expect(new Set(icons).size).toBe(derby.endings.length)
})
