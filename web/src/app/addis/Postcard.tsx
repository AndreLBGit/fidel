import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Lens } from './view'
import { Symbol } from './ui'

type Place = { place: string; am: string; date?: string }

function postcard(scene: HTMLCanvasElement, place: Place) {
  const card = document.createElement('canvas')
  const { width: w, height: h } = scene
  const unit = Math.min(w, h) / 410
  const bar = Math.round(unit * 66)
  card.width = w
  card.height = h + bar
  const pen = card.getContext('2d')!
  pen.drawImage(scene, 0, 0)
  pen.fillStyle = '#123936'
  pen.fillRect(0, h, w, bar)
  pen.translate(0, h)
  pen.scale(unit, unit)
  const end = w / unit - 17
  pen.font = '700 19px "Noto Sans Ethiopic", sans-serif'
  pen.fillStyle = '#ffce63'
  pen.fillText(place.am, 17, 26, end - 120)
  pen.font = '600 15px system-ui, sans-serif'
  pen.fillStyle = '#fffae9'
  pen.fillText(place.place + ' · ' + (place.date || 'Addis Ababa'), 17, 49, end - 117)
  pen.textAlign = 'right'
  pen.font = '700 11px system-ui, sans-serif'
  pen.fillText('Echoes of Addis', end, 49)
  pen.font = '700 20px "Noto Sans Ethiopic", sans-serif'
  pen.fillStyle = '#ffce63'
  pen.fillText('ፊ', end, 27)
  return card.toDataURL('image/jpeg', .94)
}

type CameraProps = {
  place: Place
  draw: (lens?: Lens) => HTMLCanvasElement | null
  close: () => void
}

export function Postcard({ place, draw, close }: CameraProps) {
  const [lens, change] = useState<Lens>({ yaw: 0, pitch: 0, zoom: 1, portrait: false })
  const [image, setImage] = useState('')
  const [problem, setProblem] = useState(false)
  const frame = useRef<HTMLElement>(null)
  const origin = useRef<{ x: number; y: number; starting: Lens }>()
  const aim = (starting: Lens, dx: number, dy: number) => change({
    ...starting, yaw: starting.yaw + dx,
    pitch: Math.min(starting.portrait ? .38 : 1.13, Math.max(-.86, starting.pitch + dy)),
  })
  const current = useRef(lens)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => draw(current.current))
    observer.observe(frame.current!)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => { frame.current?.focus({ preventScroll: true }) }, [image])
  useLayoutEffect(() => {
    current.current = lens
    draw(lens)
  }, [lens])
  function exit() {
    draw()
    close()
  }
  function capture() {
    try {
      setProblem(false)
      const canvas = draw(lens)
      if (canvas) setImage(postcard(canvas, place))
      else setProblem(true)
    } catch { setProblem(true) }
  }
  return <section class="ride-photo" ref={frame} aria-label="Photo mode" tabIndex={-1} onKeyDown={e => {
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
      e.stopPropagation()
      if (!e.repeat) exit()
      return
    }
    if (image || e.target instanceof HTMLInputElement) return
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    if (dx || dy) { e.preventDefault(); aim(lens, dx * .13, dy * .09) }
  }}>
    {image ? <img class="ride-print" src={image} alt={'Postcard of ' + place.place} /> :
      <div class="ride-framing" onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId)
        origin.current = { x: e.clientX, y: e.clientY, starting: lens }
      }} onPointerMove={e => {
        const first = origin.current
        if (!first || !e.currentTarget.hasPointerCapture(e.pointerId)) return
        aim(first.starting, (first.x - e.clientX) * .007 / lens.zoom, (e.clientY - first.y) * .005 / lens.zoom)
      }} onLostPointerCapture={() => { origin.current = undefined }} />}
    <div class="ride-reel">
      <span><Symbol name="camera" /> {place.place}</span>
      <button class="ride-circle" aria-label="Close camera" onClick={exit}><Symbol name="x" /></button>
    </div>
    <div class="ride-camera-controls">
      {problem && <span role="alert">Couldn’t create a postcard. Try a smaller window.</span>}
      {image ? <>
        <button class="ride-secondary" onClick={() => setImage('')}>Retake</button>
        <a class="ride-primary" download={'Fidel-' + place.place.replaceAll(' ', '-') + '.jpg'} href={image}>Save postcard</a>
      </> : <>
        <button class="ride-secondary" aria-pressed={lens.portrait}
          onClick={() => change({ portrait: !lens.portrait, yaw: 0, pitch: 0, zoom: 1 })}>
          {lens.portrait ? 'Street' : 'Selfie'}
        </button>
        <button class="ride-shutter" onClick={capture} aria-label="Take photo"><Symbol name="camera" /></button>
        <label>Zoom <input type="range" min="1" max="2.5" step=".1" value={lens.zoom}
          onInput={e => change({ ...lens, zoom: Number(e.currentTarget.value) })} /></label>
      </>}
    </div>
  </section>
}
