import { isRoundabout, offset, streetEdges, type Bearing, type Junction } from './city-plan'

export const signals = streetEdges.flatMap(({ road, start, end }) => {
  if (road.length - start.paint - end.paint < 1) return []
  return [road.a, road.b].flatMap((at, i) => {
    const line = i ? end.paint : start.paint
    if (isRoundabout(at) || !(i ? end : start).crossing) return []
    const side = i ? -1 : 1
    const sin = side * road.sin, cos = side * road.cos
    return [{ at, road, line, sin, cos, yaw: Math.atan2(sin, cos), ...offset({ ...at, sin, cos }, 8.24, line - .23) }]
  })
})

export const lightColors = { stop: '#ff3d33', wait: '#ffba25', go: '#3affad' }
export const lightHeight = { stop: 5.93, wait: 5.51, go: 5.09 }

const halfCycle = 10

export function signalAt(time: number, at: Junction, approach: Bearing) {
  const vertical = Math.abs(approach.cos) > Math.abs(approach.sin)
  const phase = (time + Math.abs(at.x + at.z) % 12 + (vertical ? 0 : halfCycle)) % (halfCycle * 2)
  if (phase >= halfCycle) return 'stop'
  return phase >= halfCycle - 1.1 ? 'wait' : 'go'
}
