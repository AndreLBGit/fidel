import { useMemo, useState } from 'preact/hooks'
import { addresses, matchName, type Address } from './addresses'
import { fieldStop } from './field-guide'
import { pinStreet, type Block, type Spot } from './navigation'
import { contact, distance, type Point } from './stories'
import { Panel, Pin, Symbol } from './ui'

const filters = ['All', 'People', 'Places', 'Streets', 'Rail'] as const
type Filter = typeof filters[number]
type Result = {
  name: string
  am: string
  detail: string
  category: Filter
  at: Point
} & ({ spot: Spot } | { address: Address })

function fixed(a: Address): Result {
  return { name: a.name, am: a.am, at: a.at, detail: a.kind === 'Station' ? 'Light rail' : a.kind,
    category: a.kind === 'Street' ? 'Streets' : a.kind === 'Station' ? 'Rail' : 'Places', address: a }
}

function stop(s: Spot): Result {
  const entry = fieldStop(s.id)
  const person = s.kind === 'talk' ? contact(s.id) : undefined
  const detail = entry ? 'City walk · ' + entry.area : person ? person.role : s.label
  return { name: s.name, am: entry?.am ?? '', category: entry ? 'Places' : 'People', detail, spot: s, at: s }
}

export function MapFinder({ here, sites, blocks, select, back }: {
  here: Point; sites: Spot[]; blocks: Block[]; select: (spot: Spot) => void; back: () => void
}) {
  const [query, text] = useState('')
  const [category, filter] = useState<Filter>('All')
  const [error, warn] = useState('')
  const index = useMemo(() => [
    ...sites.filter(s => s.kind !== 'waypoint').map(stop), ...addresses.map(fixed),
  ], [sites])
  const rows = index.filter(row => category === 'All' || category === row.category)
    .map(row => ({ row, score: matchName(row.name, row.am, query, row.detail), metres: distance(here, row.at) }))
    .filter(item => item.score)
    .sort((a, b) => b.score - a.score || a.metres - b.metres)

  function open(row: Result) {
    const site = 'spot' in row ? row.spot : pinStreet(row.at, sites, blocks, row.address)
    if (site) select(site)
    else warn('No open sidewalk at this stop. Try the adjoining street.')
  }

  return <Panel label="Find a place" close={back}>
    <button class="ride-link" onClick={back}><Symbol name="back" /> Back to map</button>
    <h2>Find a place</h2>
    <form class="ride-find" role="search" onSubmit={e => { e.preventDefault(); if (rows.length) open(rows[0]!.row) }}>
      <Symbol name="find" />
      <input type="search" aria-label="Search Addis in English or Amharic" placeholder="Bole Road, መርካቶ, Hana…" value={query}
        autoComplete="off" enterKeyHint="search" autoFocus spellcheck={false} onInput={e => { text(e.currentTarget.value); warn('') }} />
    </form>
    <div class="ride-find-categories" role="group" aria-label="Search categories">
      {filters.map(label => <button key={label} aria-pressed={category === label} onClick={() => {
        filter(label); warn('')
      }}>{label}</button>)}
    </div>
    <div class="ride-note" role="status">{error || (rows.length ? rows.length + (rows.length === 1 ? ' match' : ' matches') +
      ' · Straight-line distance' : 'No match. Try a shorter name or another category.')}</div>
    <div class="ride-find-results" role="group" aria-label="Search results">
      {rows.map(({ row, metres }) => <button key={row.category + row.name} onClick={() => open(row)}>
        {'spot' in row ? <Pin site={row.spot} /> : <Symbol name={row.category === 'Rail' ? 'train' : row.category === 'Streets' ? 'trail' : 'target'} />}
        <span><strong>{row.name}</strong>{row.am && <span lang="am">{row.am}</span>}<small>{row.detail}</small></span>
        <small>{Math.round(metres)} m</small>
      </button>)}
    </div>
  </Panel>
}
