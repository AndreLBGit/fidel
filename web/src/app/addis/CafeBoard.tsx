import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { invitations, type Table } from './cafe-story'
import { replay, type Round } from './cafe-league'
import {
  chooseOpponentMove, isLegalMove, NORTH_HOMES, previewMove, resolveMove, SOUTH_HOMES,
  type GebetaEvent, type GebetaFinishedState, type GebetaScore, type GebetaSide,
  type GebetaState, type HomeIndex,
} from './gebeta'
import type { ComponentChildren } from 'preact'

const top = [...NORTH_HOMES].reverse()
const number = (home: HomeIndex) => home < 6 ? home + 1 : 12 - home
const rowName = (home: HomeIndex) => home < 6 ? 'Bottom' : 'Top'
const position = (home: HomeIndex) => rowName(home) + ' ' + number(home)
const pebbleLocations = [
  [31, 28], [68, 62], [67, 27], [32, 65], [50, 47], [51, 18],
  [18, 47], [81, 42], [52, 73], [32, 43], [66, 45], [48, 32],
]

function Pebbles({ count }: { count: number }) {
  return <span aria-hidden="true">
    {pebbleLocations.slice(0, count).map(([x, y], i) =>
      <i key={i} style={{ left: x + '%', top: y + '%', transform: 'translate(-50%, -50%) rotate(' + (i * 63 - 28) + 'deg)' }} />)}
    <b>{count}</b>
  </span>
}

interface Frame {
  board: readonly number[]
  captured: GebetaScore
  at?: HomeIndex
}

interface Motion {
  state: GebetaState
  events: readonly GebetaEvent[]
}

function useSowing(move: Motion | undefined, finish: () => void) {
  const [frame, show] = useState<Frame>()
  useLayoutEffect(() => {
    if (!move) return
    const { state, events } = move
    const board = [...state.board]
    let captured = state.captured, taken = 0, request = 0
    const start = performance.now()
    const duration = Math.min(1250, events.length * 74)
    function animate(time: number) {
      const count = Math.min(events.length, 1 + Math.floor((time - start) * events.length / duration))
      if (count > taken) {
        while (taken < count) {
          const event = events[taken++]!
          board[event.home] = event.pitAfter
          if (event.kind === 'capture') captured = event.capturedAfter
        }
        show({ board: [...board], captured, at: events[count - 1]!.home })
      }
      if (time - start >= duration) { show(undefined); finish() }
      else request = requestAnimationFrame(animate)
    }
    animate(start)
    return () => cancelAnimationFrame(request)
  }, [move])
  return frame
}

function previousMove(state: GebetaState, player: (side: GebetaSide) => string) {
  const move = state.lastMove
  if (!move) return 'Pick a lit home to see where its stones will land.'
  const took = [move.capturedBySouth && player('south') + ' +' + move.capturedBySouth,
    move.capturedByNorth && player('north') + ' +' + move.capturedByNorth].filter(Boolean)
  return position(move.home) + ' → ' + position(move.finalHome) + ' · ' + (took.join(' · ') || 'No capture')
}

function Score({ name, score, active }: { name: string; score: number; active: boolean }) {
  return <div class={'cafe-score' + (active ? ' playing' : '')}>
    <strong>{name}</strong>
    <span class="cafe-count" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} class={score > i * 4 ? 'taken' : ''} />)}</span>
    <b>{score} <span class="visually-hidden">stones</span></b>
  </div>
}

interface Props {
  table: Table
  round: Round
  onPlay: (move: HomeIndex) => void
  reduced: boolean
  paused: boolean
  result: (state: GebetaFinishedState) => ComponentChildren
}

export function CafeBoard({ table, round, onPlay, reduced, paused, result }: Props) {
  const state = useMemo(() => replay(round)!, [round])
  const [selected, select] = useState<HomeIndex>()
  const [motion, animate] = useState<Motion>()
  const frame = useSowing(motion, () => animate(undefined))
  const next = useRef<HTMLButtonElement>(null)
  const board = frame?.board ?? state.board, captured = frame?.captured ?? state.captured
  const active = state.status === 'active' && !motion && !paused
  const auto = table !== 'pair' && state.turn === 'north'
  const canChoose = active && !auto
  const player = (side: GebetaSide) => table === 'pair' ? (side === 'south' ? 'Player 1' : 'Player 2')
    : side === 'south' ? 'You' : invitations[table].name
  const preview = selected !== undefined && canChoose ? previewMove(state, selected) : undefined

  function play(home: HomeIndex) {
    if (!active || !isLegalMove(state, home)) return
    select(undefined)
    if (!reduced) animate({ state, events: resolveMove(state, home).events })
    onPlay(home)
  }

  useEffect(() => {
    if (!active || !auto) return
    const timer = window.setTimeout(() => play(chooseOpponentMove(state, invitations[table].opponent).move), reduced ? 100 : 480)
    return () => window.clearTimeout(timer)
  }, [active, auto, state, table, reduced])

  useLayoutEffect(() => {
    if (!canChoose || !next.current) return
    if (document.activeElement === document.body) next.current.focus({ preventScroll: true })
  }, [canChoose])

  function row(homes: readonly HomeIndex[]) {
    const first = homes.find(home => canChoose && isLegalMove(state, home))
    return <div class="cafe-row">
      {homes.map(home => {
        const count = board[home]!
        const lit = canChoose && isLegalMove(state, home)
        const landed = frame?.at === home || preview?.finalHome === home
        return <button key={home} class={'cafe-home' + (landed ? ' landing' : '')}
          disabled={!lit} ref={home === first ? next : undefined} aria-pressed={selected === home}
          aria-label={position(home) + ', ' + count + (count === 1 ? ' stone' : ' stones')}
          onClick={() => select(selected === home ? undefined : home)}>
          <Pebbles count={count} />
        </button>
      })}
    </div>
  }
  const who = player(state.turn)
  const over = state.status === 'finished' && !motion
  return <div class="cafe-play">
    <Score name={player('north')} score={captured.north} active={state.turn === 'north' && !over && !motion} />
    <div class="cafe-board" role="group" aria-label="Gebeta board">
      {row(top)}
      <div class="cafe-inlay" aria-hidden="true"><span>←</span> ◆ ◆ ◆ <span>→</span></div>
      {row(SOUTH_HOMES)}
    </div>
    <Score name={player('south')} score={captured.south} active={state.turn === 'south' && !over && !motion} />
    {over ? result(state) : <>
      <div class="cafe-explain" role="status" aria-atomic="true">
        {motion ? <b>{player(motion.state.turn)} · Sowing stones…</b>
          : preview ? <>
            <b>{position(preview.move)} → {position(preview.finalHome)} · {preview.relays} {preview.relays === 1 ? 'relay' : 'relays'}</b>
            <span>{player(state.turn)} +{preview.capturedByMover} · {player(state.turn === 'south' ? 'north' : 'south')} +{preview.capturedByOpponent}
              {preview.finishesMatch && ' · Last turn'}</span>
          </> : <>
            <b>{who === 'You' ? 'Your turn' : auto ? who + ' is thinking…' : who + '’s turn'} · {state.turn === 'south' ? 'Bottom row' : 'Top row'}</b>
            <span>{previousMove(state, player)}</span>
          </>}
      </div>
      <button class="ride-primary" disabled={!preview} onClick={() => preview && play(preview.move)}>
        {preview ? 'Sow ' + preview.initialStones + (preview.initialStones === 1 ? ' stone' : ' stones')
          : motion || auto ? 'Playing…' : 'Select a home'}
      </button>
    </>}
  </div>
}
