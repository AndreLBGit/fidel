import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { Journey } from './journey'
import { Panel, Symbol } from './ui'
import {
  AMHARIC_SIGN_BONUS,
  BUNDLE_BONUS,
  FRAGILE_BONUS,
  FULL_VAN_BONUS,
  OFF_ROUTE_PENALTY,
  PRIORITY_BONUS,
  PRIORITY_SKIP_PENALTY,
  alightingCounts,
  claimShiftReward,
  clearSelection,
  clearedShifts,
  coachingTip,
  departStop,
  isShiftCleared,
  previewDeparture,
  seatBreakdown,
  shiftById,
  shiftRank,
  shifts,
  startShift,
  toggleGroup,
  type CurbGroup,
  type DeparturePreview,
  type SeatSlot,
  type ShiftDefinition,
  type ShiftRank,
  type ShiftReward,
  type ShiftState,
  type SignMode,
} from './conductor-engine'
import './conductor.css'

const rankLabels: Record<ShiftRank, string> = {
  gold: 'Gold',
  silver: 'Silver',
  bronze: 'Bronze',
  short: 'Short',
}

function requestTag(group: CurbGroup): { cls: string; text: string; am: string } | null {
  switch (group.request) {
    case 'priority':
      return { cls: 'priority', am: 'ቅድሚያ', text: `Priority +${PRIORITY_BONUS} / -${PRIORITY_SKIP_PENALTY}` }
    case 'bundles':
      return { cls: 'bundles', am: 'ዕቃ', text: `Bundle +${BUNDLE_BONUS}` }
    case 'fragile':
      return { cls: 'fragile', am: 'ጥንቃቄ', text: `Leave 1 seat +${FRAGILE_BONUS}` }
    case 'none':
      return null
  }
}

function MinibusVisual({
  shift,
  slots,
  preview,
}: {
  shift: ShiftDefinition
  slots: readonly SeatSlot[]
  preview: DeparturePreview
}) {
  const terminus = shift.stops.at(-1)!
  const cols = Math.ceil(shift.capacity / 2)
  const slotWidth = 34
  const gap = 8
  const gridWidth = cols * slotWidth + (cols - 1) * gap
  const startX = 48 + Math.round((212 - gridWidth) / 2)

  const summary = `Blue and white minibus to ${terminus.place}: ${preview.occupiedNow} of ${shift.capacity} seats occupied, ${preview.selectedSeats} selected to board, ${preview.freeAfter} free, ${preview.nextAlightingSeats} freeing at next stop.`

  return (
    <svg class="conductor-bus-svg" viewBox="0 0 360 112" role="img" aria-label={summary}>
      <g aria-hidden="true">
        <rect x="82" y="4" width="166" height="22" rx="5" fill="#fff2ce" stroke="#183242" stroke-width="2" />
        <rect x="84" y="6" width="8" height="6" fill="#13905e" />
        <rect x="84" y="12" width="8" height="6" fill="#f6b932" />
        <rect x="84" y="18" width="8" height="6" fill="#d03336" />
        <rect x="238" y="6" width="8" height="6" fill="#13905e" />
        <rect x="238" y="12" width="8" height="6" fill="#f6b932" />
        <rect x="238" y="18" width="8" height="6" fill="#d03336" />
        <text
          x="165"
          y="19"
          text-anchor="middle"
          fill="#102e64"
          font-size="11.5"
          font-weight="800"
          lang="am"
        >
          {terminus.am}
        </text>

        <path d="M26 30 Q26 24 38 24 H278 Q298 24 316 42 L338 66 Q344 72 344 82 V92 H18 V44 Q18 30 26 30 Z" fill="#fff9e8" />
        <path d="M18 76 H344 V92 Q344 96 336 96 H26 Q18 96 18 92 Z" fill="#1263cb" />
        <rect x="18" y="71" width="326" height="6" fill="#fff9e8" />
        <rect x="26" y="77" width="308" height="3" fill="#0d4da0" />

        <rect x="34" y="32" width="234" height="38" rx="6" fill="#183242" />
        <path d="M276 32 H296 L326 64 H276 Z" fill="#183242" />
        <rect x="333" y="76" width="9" height="8" rx="2" fill="#ffe68a" />
        <rect x="18" y="78" width="6" height="8" rx="1" fill="#e55243" />

        {slots.map((slot, idx) => {
          const row = Math.floor(idx / cols)
          const col = idx % cols
          const x = startX + col * (slotWidth + gap)
          const y = 36 + row * 16
          const isBundle = slot.kind === 'bundle' || slot.kind === 'alighting-bundle' || slot.kind === 'boarding-bundle'
          const fill =
            slot.kind === 'empty'
              ? 'none'
              : slot.kind === 'alighting' || slot.kind === 'alighting-bundle'
                ? '#7ce8c8'
                : slot.kind === 'boarding' || slot.kind === 'boarding-bundle'
                  ? '#7ad7ff'
                  : isBundle
                    ? '#f29f4b'
                    : '#ffd15d'

          return (
            <g key={slot.index}>
              <rect
                x={x}
                y={y}
                width={slotWidth}
                height="13"
                rx="4"
                fill={slot.kind === 'empty' ? '#ffffff0d' : '#ffffff1c'}
                stroke={slot.kind === 'empty' ? '#8ec3ff88' : fill}
                stroke-width={slot.kind === 'empty' ? '1.2' : '1.4'}
                stroke-dasharray={slot.kind === 'empty' ? '3 2' : undefined}
              />
              {slot.kind !== 'empty' &&
                (isBundle ? (
                  <>
                    <rect x={x + 11} y={y + 2.5} width="12" height="8" rx="1.5" fill={fill} />
                    <path d={`M${x + 17} ${y + 2.5} V${y + 10.5} M${x + 11} ${y + 6.5} H${x + 23}`} stroke="#183242" stroke-width="1.2" />
                  </>
                ) : (
                  <>
                    <circle cx={x + 13} cy={y + 5} r="2.7" fill={fill} />
                    <path d={`M${x + 8.5} ${y + 11.2} Q${x + 13} ${y + 7.5} ${x + 17.5} ${y + 11.2}`} fill={fill} />
                    {(slot.kind === 'alighting' || slot.kind === 'alighting-bundle') && (
                      <path d={`M${x + 24} ${y + 4.5} l2.5 3.5 2.5-3.5`} stroke="#7ce8c8" stroke-width="1.5" fill="none" stroke-linecap="round" />
                    )}
                    {slot.kind === 'boarding' && (
                      <path d={`M${x + 24} ${y + 6.5} h5 m-2.5-2.5 v5`} stroke="#7ad7ff" stroke-width="1.5" stroke-linecap="round" />
                    )}
                  </>
                ))}
            </g>
          )
        })}

        <circle cx="88" cy="96" r="13" fill="#171e29" />
        <circle cx="88" cy="96" r="6" fill="#c9d4d4" />
        <circle cx="284" cy="96" r="13" fill="#171e29" />
        <circle cx="284" cy="96" r="6" fill="#c9d4d4" />
      </g>
    </svg>
  )
}

export function Conductor({ s, save, close }: { s: Journey; save: (s: Journey) => void; close: () => void }) {
  const [shiftState, setShiftState] = useState<ShiftState | null>(null)
  const [reward, setReward] = useState<ShiftReward | null>(null)
  const [signMode, setSignMode] = useState<SignMode>('bilingual')
  const [showRules, setShowRules] = useState(false)
  const seedRef = useRef(0)
  const resultRef = useRef<HTMLHeadingElement>(null)
  const routeRef = useRef<HTMLHeadingElement>(null)
  const sRef = useRef(s)
  sRef.current = s
  const [systemReduced] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )
  const reduced = s.reducedMotion ?? systemReduced
  const clearedCount = useMemo(() => clearedShifts(s), [s])
  const recommendedId = useMemo(
    () => shifts.find(shift => !isShiftCleared(s, shift.id))?.id ?? shifts[0]!.id,
    [s],
  )

  useLayoutEffect(() => {
    const target = shiftState?.phase === 'finished' ? resultRef.current : routeRef.current
    if (!target) return
    const panel = target.closest('dialog')
    if (panel) panel.scrollTop = 0
    target.focus({ preventScroll: true })
  }, [shiftState?.phase, shiftState?.stopIndex])

  function beginShift(id: ShiftDefinition['id'], mode = signMode) {
    const seed = seedRef.current++
    setReward(null)
    setShowRules(false)
    setShiftState(startShift(id, { signMode: mode, seed }))
  }

  function handleDepart() {
    if (!shiftState || shiftState.phase !== 'active') return
    const next = departStop(shiftState)
    setShiftState(next)
    if (next.phase === 'finished') {
      const claimed = claimShiftReward(sRef.current, next)
      setReward(claimed)
      if (claimed.firstClear) save(claimed.state)
    }
  }

  if (!shiftState) {
    return (
      <Panel label="Minibus conductor" close={close}>
        <div class={'conductor' + (reduced ? ' reduced' : '')}>
          <div class="ride-eyebrow">Echoes of Addis · Fictional routes</div>
          <h2>Minibus conductor</h2>
          <p class="conductor-lead">
            Read Amharic and English destination signs, pack free seats and plan drop-offs across six stops.
          </p>

          <div class="conductor-bar">
            <span class="conductor-pill">{clearedCount} / {shifts.length} shifts cleared</span>
            <button
              type="button"
              class="conductor-mini-btn"
              aria-expanded={showRules}
              onClick={() => setShowRules(v => !v)}
            >
              <Symbol name="hint" /> {showRules ? 'Hide rules' : 'Rules'}
            </button>
          </div>

          <div class="conductor-bar">
            <div class="conductor-switch" role="group" aria-label="Destination sign mode">
              <button
                type="button"
                aria-pressed={signMode === 'bilingual'}
                onClick={() => setSignMode('bilingual')}
              >
                Bilingual signs
              </button>
              <button
                type="button"
                aria-pressed={signMode === 'amharic'}
                onClick={() => setSignMode('amharic')}
              >
                Amharic signs
              </button>
            </div>
            {signMode === 'amharic' && <span class="conductor-pill">+{AMHARIC_SIGN_BONUS} per clean stop</span>}
          </div>

          {showRules && (
            <ul class="conductor-rules">
              <li>Board groups heading to stops ahead on your route. Off-route or passed stops cost {OFF_ROUTE_PENALTY} points.</li>
              <li>Short hops free seats for busy stops ahead. Long rides keep seats occupied longer.</li>
              <li>Priority pays +{PRIORITY_BONUS} when boarded and costs -{PRIORITY_SKIP_PENALTY} if left behind. Bundles take 1 extra seat (+{BUNDLE_BONUS}).</li>
              <li>Fragile riders pay +{FRAGILE_BONUS} when at least 1 seat stays open. Filling all seats cleanly pays +{FULL_VAN_BONUS}.</li>
            </ul>
          )}

          <div class="conductor-shifts">
            {shifts.map(shift => {
              const done = isShiftCleared(s, shift.id)
              const first = shift.stops[0]!
              const last = shift.stops.at(-1)!
              return (
                <button
                  key={shift.id}
                  type="button"
                  class={'conductor-shift' + (done ? ' cleared' : shift.id === recommendedId ? ' next' : '')}
                  onClick={() => beginShift(shift.id)}
                >
                  <div class="conductor-shift-head">
                    <strong>{shift.name}</strong>
                    <span class={'conductor-badge' + (done ? ' done' : '')}>
                      {done ? <><Symbol name="check" /> Cleared</> : `+${shift.reward} XP`}
                    </span>
                  </div>
                  <div class="conductor-shift-route">
                    <span class="conductor-am" lang="am">{first.am} → {last.am}</span>
                    <span class="conductor-en">{first.place} to {last.place}</span>
                  </div>
                  <p class="conductor-shift-tagline">{shift.tagline}</p>
                  <div class="conductor-shift-meta">
                    <span>{shift.capacity} seats</span>
                    <span>{shift.stops.length} stops</span>
                    <span>Target {shift.target}</span>
                  </div>
                </button>
              )
            })}
          </div>

          <p class="ride-note">
            Fictional Echoes shifts and points. Routes do not represent real Addis Ababa transit service or fares.
          </p>
        </div>
      </Panel>
    )
  }

  const shift = shiftById(shiftState.shiftId)

  if (shiftState.phase === 'finished') {
    const rank = shiftRank(shiftState)
    const nextUncleared = shifts.find(item => item.id !== shift.id && !isShiftCleared(s, item.id))
    const fillPct = shiftState.stats.seatLegsTotal > 0
      ? Math.round((shiftState.stats.seatLegsUsed / shiftState.stats.seatLegsTotal) * 100)
      : 0

    return (
      <Panel label="Shift results" close={close}>
        <div class={'conductor conductor-result' + (reduced ? ' reduced' : '')}>
          <div class="conductor-result-head">
            <div>
              <div class="ride-eyebrow">{shift.name} · Fictional shift</div>
              <h2 ref={resultRef} tabIndex={-1}>
                {shiftState.cleared ? 'Shift cleared' : 'Fell short of target'}
              </h2>
            </div>
            <span class={'conductor-rank ' + rank} aria-label={`Rank ${rankLabels[rank]}`}>
              {rankLabels[rank]}
            </span>
          </div>

          <div class="conductor-score-hero">
            <strong>{shiftState.score} pts</strong>
            <small>Target {shift.target} · Silver {shift.silver} · Gold {shift.gold}</small>
          </div>

          {shiftState.cleared ? (
            <div class="ride-changes success">
              {reward?.firstClear
                ? <span>+{reward.xp} game XP · First clear saved</span>
                : <span>Shift cleared · First-clear XP already claimed</span>}
              {shiftState.signMode === 'amharic' && <span>Amharic signs</span>}
            </div>
          ) : (
            <p class="conductor-tip">{coachingTip(shiftState)}</p>
          )}

          {shiftState.lastLeg && (
            <div class="conductor-feedback" role="status">
              {shiftState.lastLeg.notes.map((note, idx) => (
                <div key={idx} class={'conductor-feedback-line ' + note.kind}>{note.text}</div>
              ))}
            </div>
          )}

          <dl class="conductor-stats">
            <div><dt>Riders served</dt><dd>{shiftState.stats.ridersServed}</dd></div>
            <div><dt>Requests met</dt><dd>{shiftState.stats.requestsMet}</dd></div>
            <div><dt>Off-route slips</dt><dd>{shiftState.stats.offRouteMistakes}</dd></div>
            <div><dt>Seat fill</dt><dd>{fillPct}%</dd></div>
          </dl>

          <div class="ride-actions conductor-result-actions">
            {shiftState.cleared && nextUncleared ? (
              <>
                <button
                  type="button"
                  class="ride-primary"
                  onClick={() => beginShift(nextUncleared.id, shiftState.signMode)}
                >
                  Next shift · {nextUncleared.name} <Symbol name="arrow" />
                </button>
                <button
                  type="button"
                  class="ride-secondary"
                  onClick={() => beginShift(shift.id, shiftState.signMode)}
                >
                  Drive again
                </button>
              </>
            ) : (
              <button
                type="button"
                class="ride-primary"
                onClick={() => beginShift(shift.id, shiftState.signMode)}
              >
                <Symbol name="refresh" /> Drive again
              </button>
            )}
            <button type="button" class="ride-secondary" onClick={() => setShiftState(null)}>
              All shifts
            </button>
          </div>

          <button type="button" class="ride-link" onClick={close}>Back to Addis</button>
        </div>
      </Panel>
    )
  }

  const currentStop = shift.stops[shiftState.stopIndex]!
  const nextStop = shift.stops[shiftState.stopIndex + 1]!
  const isFinalLeg = shiftState.stopIndex === shift.stops.length - 2
  const preview = previewDeparture(shiftState)
  const slots = seatBreakdown(shiftState)
  const dropCounts = alightingCounts(shiftState)
  const progressPct = Math.min(100, Math.round((shiftState.score / shift.target) * 100))
  const railPct = Math.round((shiftState.stopIndex / (shift.stops.length - 1)) * 100)

  return (
    <Panel label={`${shift.name} conductor shift`} close={close} wide>
      <div class={'conductor conductor-active' + (reduced ? ' reduced' : '')}>
        <div class="conductor-topbar">
          <button
            type="button"
            class="conductor-mini-btn"
            onClick={() => setShiftState(null)}
          >
            <Symbol name="back" /> Routes
          </button>
          <div class="conductor-top-title">
            <h2 ref={routeRef} tabIndex={-1}>{shift.name}</h2>
            <small>Stop {shiftState.stopIndex + 1} of {shift.stops.length}</small>
          </div>
        </div>

        <div
          class={'conductor-score' + (shiftState.score >= shift.target ? ' cleared' : '')}
          aria-label={`Score ${shiftState.score} of ${shift.target} target`}
        >
          <span>Score <strong>{shiftState.score}</strong> / {shift.target} target</span>
          <span class="conductor-score-track" aria-hidden="true">
            <span class="conductor-score-fill" style={{ width: `${progressPct}%` }} />
          </span>
        </div>

        <section class="conductor-stage" aria-label="Minibus and route status">
          <MinibusVisual shift={shift} slots={slots} preview={preview} />
          <div class="conductor-van-meta">
            <span>
              <strong>{preview.occupiedAfter}/{shift.capacity}</strong> seats · {preview.freeAfter} free
            </span>
            <span>
              <strong>{preview.nextAlightingSeats}</strong> free up next
            </span>
          </div>
          <div class="conductor-legend" aria-hidden="true">
            <span><i class="conductor-dot aboard" /> Aboard</span>
            <span><i class="conductor-dot alighting" /> Off next</span>
            <span><i class="conductor-dot boarding" /> Selected</span>
            <span><i class="conductor-dot vacant" /> Open</span>
          </div>

          <div class="conductor-rail" aria-hidden="true">
            <span class="conductor-rail-track">
              <span class="conductor-rail-fill" style={{ width: `${railPct}%` }} />
            </span>
            {shift.stops.map((stop, idx) => (
              <span
                key={stop.place}
                class={
                  'conductor-rail-dot' +
                  (idx < shiftState.stopIndex ? ' passed' : idx === shiftState.stopIndex ? ' current' : '')
                }
              />
            ))}
          </div>

          <ol class="conductor-route" aria-label="Route stops">
            {shift.stops.map((stop, idx) => {
              const status = idx < shiftState.stopIndex ? 'passed' : idx === shiftState.stopIndex ? 'current' : 'ahead'
              const off = dropCounts[idx]!
              return (
                <li
                  key={stop.place}
                  class={'conductor-stop ' + status}
                  aria-current={status === 'current' ? 'step' : undefined}
                >
                  <div class="conductor-stop-head">
                    <span class="conductor-stop-num" aria-hidden="true">{idx + 1}</span>
                    {off.seats > 0 && (
                      <span class="conductor-stop-off" aria-label={`${off.seats} seats freeing`}>
                        ↓{off.seats}
                      </span>
                    )}
                    {status === 'passed' && <span class="conductor-sr">Passed</span>}
                    {status === 'current' && <span class="conductor-sr">Current stop</span>}
                    {idx === shift.stops.length - 1 && <span class="conductor-sr">Terminus</span>}
                  </div>
                  <span class="conductor-stop-am" lang="am">{stop.am}</span>
                  <span class="conductor-stop-en">{stop.place}</span>
                </li>
              )
            })}
          </ol>
        </section>

        <div class="conductor-feedback" role="status" aria-live="polite">
          {shiftState.lastLeg ? (
            <details key={shiftState.stopIndex}>
              <summary>
                From {shiftState.lastLeg.fromStop.place} · {shiftState.lastLeg.netPoints > 0 && '+'}{shiftState.lastLeg.netPoints} points
                {shiftState.lastLeg.penaltyPoints > 0 && ' · Penalty'}
              </summary>
              {shiftState.lastLeg.notes.map((note, idx) => (
                <div key={idx} class={'conductor-feedback-line ' + note.kind}>{note.text}</div>
              ))}
            </details>
          ) : (
            <div class="conductor-feedback-line">
              Pick groups going to stops ahead.
            </div>
          )}
        </div>

        <section class="conductor-waiting" aria-label={`Waiting groups at ${currentStop.place}`}>
          <div class="conductor-queue-head">
            <h3>Waiting at {currentStop.place}</h3>
            <span lang="am">{currentStop.am}</span>
          </div>

          <div class="conductor-queue">
            {shiftState.queue.map(g => {
              const selected = shiftState.selectedIds.includes(g.id)
              const tooBig = !selected && g.seats > preview.freeAfter
              const tag = requestTag(g)
              const seatText = g.seats > g.riders
                ? `${g.riders} ${g.riders === 1 ? 'rider' : 'riders'} + bundle · ${g.seats} seats`
                : `${g.riders} ${g.riders === 1 ? 'rider' : 'riders'} · ${g.seats} ${g.seats === 1 ? 'seat' : 'seats'}`

              return (
                <button
                  key={g.id}
                  type="button"
                  class="conductor-group"
                  aria-pressed={selected}
                  disabled={tooBig}
                  onClick={() => setShiftState(prev => (prev ? toggleGroup(prev, g.id) : prev))}
                >
                  <span class="conductor-group-info">
                    <span class="conductor-group-name">{g.label}</span>
                    <span class="conductor-group-meta">{seatText}</span>
                    {(tag || tooBig) && (
                      <span class="conductor-group-tags">
                        {tag && (
                          <span class={'conductor-tag ' + tag.cls}>
                            <span lang="am">{tag.am}</span> · {tag.text}
                          </span>
                        )}
                        {tooBig && <span class="conductor-tag full">Needs {g.seats} free</span>}
                      </span>
                    )}
                  </span>
                  <span class="conductor-sign">
                    <strong lang="am">{g.destination.am}</strong>
                    {shiftState.signMode === 'bilingual' && <small>{g.destination.place}</small>}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <div class="conductor-dispatch">
          <div class="conductor-preview">
            <span>{preview.selectedCount === 0 ? 'No new riders selected' : `Boarding ${preview.selectedRiders} (${preview.selectedSeats} seats)`}</span>
            {preview.fullVan && <span class="good">Full van +{FULL_VAN_BONUS}</span>}
            {preview.roomyCount > 0 && <span class="good">Roomy +{preview.roomyCount * FRAGILE_BONUS}</span>}
            {preview.roomyLost > 0 && <span class="warn">Full van drops fragile bonus</span>}
            {preview.prioritySkipped > 0 && (
              <span class="warn">Priority waiting (-{preview.prioritySkipped * PRIORITY_SKIP_PENALTY})</span>
            )}
          </div>

          <div class="conductor-dispatch-bar">
            {shiftState.selectedIds.length > 0 && (
              <button
                type="button"
                class="ride-secondary"
                aria-label="Clear selected groups"
                onClick={() => setShiftState(prev => (prev ? clearSelection(prev) : prev))}
              >
                Clear
              </button>
            )}
            <button type="button" class="ride-primary" onClick={handleDepart}>
              {isFinalLeg ? `Finish at ${nextStop.place}` : `Depart to ${nextStop.place}`} <Symbol name="arrow" />
            </button>
          </div>
        </div>
      </div>
    </Panel>
  )
}
