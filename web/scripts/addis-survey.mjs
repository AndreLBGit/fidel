import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'

const { positionals: inputs, values } = parseArgs({ allowPositionals: true, options: { map: { type: 'string' } } })
if (!inputs.length) throw Error('Supply at least one local Overpass JSON download with road geometry. See ADDIS-MAP.md.')
const read = async path => JSON.parse(await readFile(path, 'utf8'))
const map = await read(values.map ?? new URL('../src/app/addis/addis-map.json', import.meta.url))
const { latitude, longitude, degreesPerUnit } = map.projection
const metresPerDegree = Math.PI * 6371008.8 / 180
const east = metresPerDegree * Math.cos(latitude * Math.PI / 180)
const point = ({ lat, lon }) => [(lon - longitude) * east, (latitude - lat) * metresPerDegree]
const game = ([x, z]) => [x * degreesPerUnit * east, z * degreesPerUnit * metresPerDegree]

function segment([x, z], [endX, endZ]) {
  const dx = endX - x, dz = endZ - z
  const length = Math.hypot(dx, dz)
  if (length > 0 && Number.isFinite(length)) return { x, z, length, ux: dx / length, uz: dz / length }
}

const ways = new Map(), sources = []
for (const input of inputs) {
  const data = await read(input)
  for (const { id, type, tags, geometry } of data.elements) {
    if (type !== 'way' || !tags?.highway || !geometry?.length) continue
    if (!/^(trunk|primary|secondary|tertiary|unclassified|residential|service)(_link)?$/.test(tags.highway)) continue
    ways.set(id, geometry)
  }
  sources.push(data.osm3s?.timestamp_osm_base ?? 'undated')
}
const roads = []
for (const [id, geometry] of ways) {
  for (let i = 1; i < geometry.length; i++) {
    if (!geometry[i] || !geometry[i - 1]) continue
    const edge = segment(point(geometry[i - 1]), point(geometry[i]))
    if (edge) roads.push({ ...edge, id })
  }
}
if (!roads.length) throw Error('No complete street geometry. Use out geom in Overpass.')

function nearest(link, t) {
  const x = link.x + t * link.length * link.ux, z = link.z + t * link.length * link.uz
  let best = Infinity, way
  for (const street of roads) {
    const dx = x - street.x, dz = z - street.z
    if (Math.abs(dx) > best + street.length || Math.abs(dz) > best + street.length) continue
    if (Math.abs(link.ux * street.ux + link.uz * street.uz) < Math.SQRT1_2) continue
    const along = Math.max(0, Math.min(street.length, dx * street.ux + dz * street.uz))
    const gap = Math.hypot(dx - along * street.ux, dz - along * street.uz)
    if (gap < best) { best = gap; way = street.id }
  }
  if (!Number.isFinite(best)) throw Error('The sample is missing roads on this bearing')
  return { metres: Math.round(best * 10) / 10, way }
}

const links = []
for (const { name, line, sections } of map.roads) {
  for (let i = 1; i < line.length; i++) {
    const start = line[i - 1], end = line[i]
    const edge = segment(game(start), game(end))
    if (!edge) throw Error('Invalid road link on ' + name)
    const samples = Array.from({ length: 11 }, (_, j) => nearest(edge, (j + 1) / 12))
    const sorted = samples.map(p => p.metres).sort((a, b) => a - b)
    links.push({ street: sections?.[i - 1] ?? name, start, end, median: sorted[5], maximum: sorted.at(-1), samples })
  }
}
const gaps = links.flatMap(link => link.samples.map(p => p.metres)).sort((a, b) => a - b)
const rank = p => gaps[Math.ceil(p * gaps.length) - 1]
console.log(JSON.stringify({
  attribution: map.source, copyright: map.copyright, license: map.license,
  timestamps: sources, ways: ways.size, links: links.length, points: gaps.length,
  metresToNearestRoad: { median: rank(.5), p95: rank(.95), max: gaps.at(-1) },
  byLargestGap: links.sort((a, b) => b.maximum - a.maximum),
}, null, 2))
