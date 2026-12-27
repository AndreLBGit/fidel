import { useMemo } from 'preact/hooks'
import { buildings, heritage, lake, landmarks, palace, towers } from './city-layout'
import { districts, mapData, mapExtent, offset, roads, roundabouts } from './city-plan'
import type { Block } from './footprints'
import { altitude } from './terrain'
import { stations } from './railway'
import type { Point } from './stories'

const line = (points: number[][]) => 'M' + points.map(p => p.join(',')).join('L')
const green = mapData.greenSpaces.map(park => line(park.ring) + 'Z').join('')
const water = mapData.rivers.map(r => line(r.line)).join('')
const rail = Object.values(mapData.rail).map(line).join('')
const arteries = mapData.roads.map(r => line(r.line)).join('')
const avenues = roads.filter(r => ['Africa Avenue', 'Churchill Avenue', 'Ras Mekonnen Avenue',
  'Menelik II Avenue', 'Haile Gebreselassie Avenue', 'Ring Road', 'Jomo Kenyatta Avenue'].includes(r.streetName))
  .map(r => line([[r.x, r.z], [r.b.x, r.b.z]])).join('')
const neighborhoods = [
  'Arada', 'Bole', 'Lideta', 'Yeka', 'Kirkos', 'Gullele', 'Sar Bet', 'Merkato', 'Kebena',
  'Gotera', 'Bole Airport', 'Jan Meda', 'Sidist Kilo', 'Kazanchis', 'Mexico Square', 'Megenagna', 'Friendship Square',
].map(name => districts.find(d => d.place === name)!)

function contourLines() {
  const point = (x: number, z: number) => ({ x, z, h: altitude(x, z) })
  let path = ''
  for (let x = -400; x < 400; x += 80) for (let z = -400; z < 400; z += 80) {
    const ne = point(x + 80, z), sw = point(x, z + 80)
    for (const end of [point(x, z), point(x + 80, z + 80)]) {
      const triangle = [ne, sw, end]
      for (let h = Math.ceil(Math.min(ne.h, sw.h, end.h) / 40) * 40; h <= Math.max(ne.h, sw.h, end.h); h += 40) {
        const ends: string[] = []
        let a = triangle[2]!
        for (const b of triangle) {
          if ((a.h < h) !== (b.h < h)) {
            const t = (h - a.h) / (b.h - a.h)
            ends.push(Math.round(a.x + (b.x - a.x) * t) + ',' + Math.round(a.z + (b.z - a.z) * t))
          }
          a = b
        }
        if (ends.length === 2) path += 'M' + ends.join('L')
      }
    }
  }
  return path
}

const contours = contourLines()

export function outlines(blocks: readonly Block[]) {
  return blocks.map(b => {
    const f = { x: b.x, z: b.z, sin: b.axis?.sin ?? 0, cos: b.axis?.cos ?? 1 }
    const p = offset(f, -b.w / 2, -b.d / 2)
    const x = Math.round(b.w * f.cos), z = Math.round(-b.w * f.sin)
    return `M${Math.round(p.x)},${Math.round(p.z)}l${x},${z} ${Math.round(b.d * f.sin)},${Math.round(b.d * f.cos)} ${-x},${-z}Z`
  }).join('')
}

export function StreetPlan({ detail = false }: { detail?: boolean }) {
  const lots = useMemo(() => outlines(buildings), [])
  return <>
    <rect x={-mapExtent} y={-mapExtent} width={2 * mapExtent} height={2 * mapExtent} fill="#294e49" />
    <path fill="#21473f" d="M-408-281l82-16 67 15 37-47 81 39 69-28 47 46 77-63 93 65 107-37 86 35 70-38V-408H-408Z" />
    <path d={green} fill="#4d8861" />
    <path d={outlines([lake])} fill="#72c2c7" />
    <path d={contours} fill="none" stroke="#96c69f" stroke-width="1.5" opacity=".28" />
    <path d={lots} fill="#34625a" stroke="#406b62" stroke-width="1.25" />
    <path d={outlines([...landmarks, ...towers, ...heritage, palace])} fill="#67977c" stroke="#adbc91" stroke-width="1.4" />
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path d={water} stroke="#256567" stroke-width="14" />
      <path d={water} stroke="#6bc3c4" stroke-width="4.5" />
      {detail && <path d={arteries} stroke="#567a6a" stroke-width="24" />}
      <path d={arteries} stroke="#20413d" stroke-width={detail ? 16 : 11} />
      {detail && <path d={arteries} stroke="#348578" stroke-width="15.2" />}
      <path d={arteries} stroke={detail ? '#3c5e59' : '#83a096'} stroke-width={detail ? 11 : 5.5} />
      <path d={avenues} stroke={detail ? '#766749' : '#ecd7a2'} stroke-width={detail ? 11 : 8.5} />
      {detail && <path d={arteries} stroke="#c2cbb0" stroke-width=".5" stroke-dasharray="3 5" />}
      {roundabouts.map(({ x, z, kind }) => <g key={kind}>
        <circle cx={x} cy={z} r={10.6} fill="#3c5e59" stroke="#479685" stroke-width="2.7" />
        <circle cx={x} cy={z} r={5} fill="#b4cb95" stroke="#253e38" stroke-width="1.3" />
      </g>)}
      <path d={rail} stroke="#183c3d" stroke-width="4" />
      <path d={rail} stroke="#b6f6de" stroke-width="2.5" stroke-dasharray="4 9" />
    </g>
    {detail && <g stroke="#20413d" fill="#9bf9de" stroke-width="1">
      {stations.map(s => <circle key={s.name} cx={s.x} cy={s.z} r="2.9" />)}
    </g>}
  </>
}

export function MapLabels({ width, pins, here, amharic }: { width: number; pins: Point[]; here: Point; amharic: boolean }) {
  const used: Array<{ x: number; z: number; half: number }> = []
  return <>{neighborhoods.map(d => {
    const label = amharic ? d.am : d.place
    const half = label.length * (amharic ? 5.2 : 3.4)
    const anchorX = Math.min(width - half - 6, Math.max(half + 6, width * (.5 + d.x / (2 * mapExtent))))
    const anchorZ = width * (.5 + d.z / (2 * mapExtent))
    for (const [dx, dz] of [[0, 0], [0, -15], [0, 15], [0, -23], [0, 23], [-22, -8], [22, 8], [-25, 12], [25, -12]] as const) {
      const x = anchorX + dx, z = anchorZ + dz
      if (x < half + 5 || x > width - half - 5 || z < 14 || z > width - 14 || x + half > width - 52 && z < 42 ||
        Math.abs(here.z - z) < 15 && Math.abs(here.x - x) < 12 + half ||
        pins.some(p => Math.abs(p.z - z) < 21 && Math.abs(p.x - x) < 18 + half) ||
        used.some(p => Math.abs(p.z - z) < 21 && Math.abs(p.x - x) < p.half + half + 8)) continue
      used.push({ x, z, half })
      return <span key={d.place} lang={amharic ? 'am' : 'en'} style={{ left: x, top: z }} class="ride-map-place">{label}</span>
    }
    return null
  })}</>
}

const data = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(mapData, null, 2))

export function MapCredit() {
  return <div class="ride-map-credit">
    <a href={mapData.copyright} target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
    <span> · </span><a href={mapData.license} target="_blank" rel="noopener noreferrer">ODbL</a>
    <span> · </span><a href={data} download="echoes-addis-map.json">Map data</a>
    <div>Elevation · <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener noreferrer">Mapzen Terrain Tiles</a> · SRTM courtesy of USGS</div>
  </div>
}
