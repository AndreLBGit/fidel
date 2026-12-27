// A frame under 22 ms has room to add detail. The ride also runs on displays
// capped at 30 Hz. Keep their steady cadence out of the downgrade window.
const raiseDetailBelowMs = 22
const lowerDetailAboveMs = 38
// A resting scene may be drawn less often on purpose. Only a frame this long
// shows that the device itself is struggling.
const strugglingMs = 500
export const renderOrder = { sky: 9, ridge: 10, rain: 14 } as const

export const detailLevels = [
  { pixels: 320_000, near: 64, middle: 134, far: 312 },
  { pixels: 530_000, near: 84, middle: 165, far: 352 },
  { pixels: 960_000, near: 108, middle: 206, far: 410 },
  { pixels: 1_800_000, near: 149, middle: 248, far: 550 },
] as const

export type Detail = typeof detailLevels[number]

export function pixelRatio(detail: Detail, width: number, height: number, density: number) {
  return Math.min(Math.max(density, 1.25), 1.8, Math.sqrt(detail.pixels / (width * height)))
}

export function renderBudget() {
  let level = detailLevels.length - 1
  let slow = 0, quick = 0
  return (elapsed: number, moving: boolean) => {
    if (elapsed > 0 && (moving || elapsed > strugglingMs)) {
      slow = elapsed > lowerDetailAboveMs ? slow + (elapsed > 65 ? 2 : 1) : Math.max(0, slow - 1)
      quick = elapsed < raiseDetailBelowMs ? quick + 1 : Math.max(0, quick - 8)
      if (level && slow >= 6) {
        level = elapsed > 115 ? 0 : level - 1
        slow = quick = 0
      } else if (level < detailLevels.length - 1 && quick >= 120) {
        level++
        slow = quick = 0
      }
    } else {
      slow = quick = 0
    }
    return detailLevels[level]!
  }
}
