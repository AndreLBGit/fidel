import { StreetPhrases } from './StreetPhrases'
import { bearings } from './street-language'
import { directions, turnSymbol, type nextTurn } from './directions'
import type { Point } from './stories'
import './wayfinding.css'

export function Maneuver({ turn }: { turn: NonNullable<ReturnType<typeof nextTurn>> }) {
  return <div class="ride-turn">
    <span aria-hidden="true">{turnSymbol[turn.instruction]}</span>
    <div aria-live="polite" aria-atomic="true">
      <b>{turn.instruction}{turn.in > 1 && <span aria-hidden="true"> · {turn.in} m</span>}</b>
      <small>{turn.road}</small>
    </div>
  </div>
}

export function Directions({ here, path, name }: { here: Point; path: readonly Point[]; name: string }) {
  const { steps } = directions(here, path)
  return <details class="ride-directions">
    <summary>Directions</summary>
    <ol>{steps.map((step, i) => <li key={i}>
      <span aria-hidden="true">{turnSymbol[step.instruction]}</span>
      <div><small>{step.instruction} · {Math.round(step.length)} m</small>
        <b>{step.road}</b>
        {step.am && <span lang="am">{step.am}</span>}
      </div>
    </li>)}
      <li><span aria-hidden="true">⚑</span><div><small>Arrive at</small><b>{name}</b></div></li>
    </ol>
    <StreetPhrases clips={bearings} />
  </details>
}
