import { useEffect, useRef, useState } from 'preact/hooks'
import { requireContent } from '../store'
import type { makeFitting } from './fitting'
import { coats, type Journey } from './journey'
import { riderStyles } from './rider-style'
import { Symbol } from './ui'

type Wardrobe = { s: Journey; save: (state: Journey) => void }

export function Jackets({ s, save }: Wardrobe) {
  return <div class="ride-swatches">Jacket
    {coats.map((color, i) => (i < 3 || s.owned.includes('weave')) && <button style={{ backgroundColor: color }} key={color}
      aria-label={['Clay jacket', 'Teal jacket', 'Indigo jacket', 'Festival jacket'][i]}
      aria-pressed={s.jacket === i} onClick={() => save({ ...s, jacket: i })}>
      {s.jacket === i && <Symbol name="check" />}</button>)}
  </div>
}

export function Appearance({ s, save, back }: Wardrobe & { back: () => void }) {
  const style = s.style ?? 0
  const active = riderStyles[style]!
  const [mirror, setMirror] = useState<ReturnType<typeof makeFitting>>()
  const [unavailable, fail] = useState(false)
  const [degrees, rotate] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const returnButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    returnButton.current?.focus()
    let stop = false
    let view: ReturnType<typeof makeFitting> | undefined
    import('./fitting').then(({ makeFitting }) => {
      if (stop || !canvas.current) return
      view = makeFitting(canvas.current)
      setMirror(view)
    }).catch(() => { if (!stop) fail(true) })
    return () => {
      stop = true
      view?.dispose()
    }
  }, [])
  useEffect(() => {
    if (!mirror || unavailable) return
    try {
      mirror.draw(style, coats[s.jacket]!, degrees * Math.PI / 180)
    } catch {
      fail(true)
    }
  }, [mirror, unavailable, style, s.jacket, degrees])
  return <>
    <button ref={returnButton} class="ride-link" onClick={back}><Symbol name="back" /> Back to gear</button>
    <div class="ride-studio">
      <div class="ride-mirror">
        <canvas aria-hidden="true" width="280" height="320" ref={canvas} />
        {unavailable && <span>3D preview unavailable</span>}
      </div>
      <div>
        <div class="ride-eyebrow">Your rider</div>
        <h3 aria-live="polite">{active.name}</h3>
        {!unavailable && <label>Turn rider
          <input type="range" min="-180" max="180" step="5" value={degrees}
            onInput={event => rotate(Number(event.currentTarget.value))} />
        </label>}
      </div>
    </div>
    <div class="ride-looks" role="group" aria-label="Rider style">
      {riderStyles.map((look, index) => <button key={look.name} class="ride-secondary" aria-pressed={style === index}
        onClick={() => save({ ...s, style: index })}>
        {style === index && <Symbol name="check" />}{look.name}
      </button>)}
    </div>
    <Jackets s={s} save={save} />
    <h3>How friends greet you</h3>
    <div class="ride-answers" role="group" aria-label="Welcome phrase">
      {([1, 75, 524] as const).map((id, i) => <button key={id} class="ride-secondary"
        aria-pressed={(s.greeting ?? 1) === id} onClick={() => save({ ...s, greeting: id })}>
        <span lang="am">{requireContent().phrases.find(p => p.id === id)?.amharic}</span>
        {['Hello', 'Welcome · masculine', 'Welcome · feminine'][i]}
      </button>)}
    </div>
    <p class="ride-note">Your helmet goes on automatically when you ride the motorcycle.</p>
  </>
}
