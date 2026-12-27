import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { portrait } from './art'
import { CafeBoard } from './CafeBoard'
import { addMove, fileScore, firstWin, gossip, league, openTable, replay, type League } from './cafe-league'
import { champion, endings, invitations, rivals, scoreLine, type Ending, type Rival, type Table } from './cafe-story'
import type { GebetaFinishedState } from './gebeta'
import type { Journey } from './journey'
import { Panel, Symbol } from './ui'
import './cafe.css'

type Screen = { kind: 'menu' }
  | { kind: 'invitation' | 'play'; id: Table }
  | { kind: 'paper'; ending?: Ending; report?: { id: Rival; winner: Rival; reward: number } }

function sit(current: League, id: Table): Screen {
  return { kind: current.games[id] ? 'play' : 'invitation', id }
}

function Rules() {
  return <section class="cafe-rules" aria-label="Café rules">
    <h3>How to play</h3>
    <ol>
      <li>Choose a lit home. Check the preview, then press <b>Sow</b>. Bottom plays right, top plays left. The stones go around the board one at a time.</li>
      <li>Land in an empty home and your turn ends. Land on other stones and pick them all up to keep sowing.</li>
      <li>Make exactly four with your <b>last stone</b> and you keep all four, even across the board. Your turn ends. Make four on the way and the owner of that row keeps them.</li>
      <li>Take 28 stones to win. If one row runs out on its turn, four or fewer stones remain or play stalls, the higher capture count wins.</li>
    </ol>
    <p class="ride-note">Gebeta has many local variations. These café rules adapt a two-row version for a single match, with limits on repeats and turns.</p>
    <a class="ride-source" target="_blank" rel="noopener noreferrer" href="https://www.mdpi.com/2227-7102/15/10/1365">Read about the board and rules</a>
  </section>
}

const reasons = {
  no_legal_moves: 'No move left', insufficient_stones: 'Four or fewer left',
  majority: 'A majority captured', position_cycle: 'Repeated position', stall_cap: 'No recent captures', turn_cap: 'Turn limit',
}

function outcome(match: GebetaFinishedState, pair: boolean) {
  if (!match.winner) return 'A draw'
  if (pair) return match.winner === 'south' ? 'Player 1 wins' : 'Player 2 wins'
  return match.winner === 'south' ? 'You win' : 'You lost this round'
}

export function Cafe({ s, save, at, reduced, close, back }: {
  s: Journey
  save: (s: Journey) => void
  at?: Rival
  reduced: boolean
  close: () => void
  back: () => void
}) {
  const current = league(s)
  const { scores, games, cuttings } = current
  const [screen, setScreen] = useState<Screen>(() => at ? sit(current, at) : { kind: 'menu' })
  const [rules, setRules] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const header = useRef<HTMLHeadingElement>(null)
  const [table, person] = screen.kind === 'invitation' || screen.kind === 'play'
    ? [screen.id, screen.id === 'pair' ? undefined : invitations[screen.id]] as const : []
  const round = table && games[table]
  const result = screen.kind === 'play' && round && replay(round)?.status === 'finished'

  useLayoutEffect(() => {
    header.current?.focus({ preventScroll: true })
    const dialog = header.current?.closest('dialog')
    if (dialog) dialog.scrollTop = 0
  }, [screen])
  function show(next: Screen) {
    setRules(false)
    setConfirm(false)
    setScreen(next)
  }
  function start(id: Table) {
    save(openTable(s, id, Math.floor(Math.random() * 0x100000000)))
    show({ kind: 'play', id })
  }
  function record(id: Rival, winner: Rival) {
    const next = fileScore(s, id, winner)
    if (next === s) return
    save(next)
    show({ kind: 'paper', report: { id, winner, reward: next.xp - s.xp }, ending: champion(league(next).scores) })
  }

  function finish(id: Table, state: GebetaFinishedState) {
    const rival = id !== 'pair' ? invitations[id] : null
    const won = rival && state.winner === 'south'
    return <section class="cafe-end" aria-label="Match result">
      <div role="status">
        <h3>{outcome(state, id === 'pair')} · {state.captured.south}–{state.captured.north}</h3>
        <small>{reasons[state.endReason]} · {state.turnCount} turns</small>
      </div>
      {won && rival && id !== 'pair' ? <>
        <p>{rival.win}</p>
        <b>Tell Nahom who won on Tuesday</b>
        <div class="ride-answers">
          {[id, rival.plays].map(winner =>
            <button key={winner} class="ride-answer" onClick={() => record(id, winner)}>{scoreLine(id, winner)}</button>)}
        </div>
      </> : <>
        {rival && <p class="ride-quote">“{state.winner ? rival.loss : rival.draw}”</p>}
        <button class="ride-primary" onClick={() => start(id)}>Play again</button>
      </>}
    </section>
  }

  const heading = screen.kind === 'menu' ? 'The Tuesday League' : screen.kind === 'paper' ? 'The Tuesday scores'
    : screen.kind === 'play' ? person ? 'Play ' + person.name : 'Two players' : person?.title ?? 'Share the board'
  return <Panel close={close} label="Café gebeta">
    <div class="cafe">
      <div class="ride-eyebrow"><span lang="am">ገበጣ</span> · Café gebeta{person && ' · ' + person.place}</div>
      <h2 ref={header} tabIndex={-1}>{heading}</h2>
      {screen.kind === 'menu' && <>
        <p>Three regulars swear they play each other every Tuesday. Beat them to find out what really happens.</p>
        <div class="cafe-tables">
          {rivals.map(id => {
            const p = invitations[id], winner = scores[id], game = games[id]
            return <button key={id} onClick={() => show(sit(current, id))}>
              <img src={portrait(id)} width="50" height="50" alt="" />
              <span><b>{p.name} · {p.place}</b>
                <small>{p.level} · {p.habit}</small>
                {game && <strong>{replay(game)?.status === 'finished' ? 'See result' : 'Resume · Turn ' + (game.moves.length + 1)}</strong>}
                {winner && <strong>{scoreLine(id, winner)}</strong>}
              </span>
              <Symbol name={winner ? 'check' : 'arrow'} />
            </button>
          })}
          <button onClick={() => show(sit(current, 'pair'))}>
            <span class="cafe-friends"><Symbol name="gebeta" /></span>
            <span><b>Two players</b><small>Take turns on this device</small>
              {games.pair && <strong>{replay(games.pair)?.status === 'finished' ? 'See result' : 'Resume · Turn ' + (games.pair.moves.length + 1)}</strong>}
            </span>
            <Symbol name="arrow" />
          </button>
        </div>
        {cuttings.length > 0 && <section aria-label="League endings">
          <h3>Nahom’s notebook · {cuttings.length} / 4</h3>
          {cuttings.map(ending => <div key={ending}>
            <button class="ride-link" onClick={() => show({ kind: 'paper', ending })}>{endings[ending].title}</button>
          </div>)}
        </section>}
      </>}
      {screen.kind === 'invitation' && <>
        {screen.id !== 'pair' && person ? <>
          <div class="ride-speaker">
            <img src={portrait(screen.id)} width="64" height="64" alt="" />
            <div><b>{person.name} · {person.level}</b><div><small>{person.habit}</small></div></div>
          </div>
          {gossip(current, screen.id) && <p>“{gossip(current, screen.id)}”</p>}
          <p class="ride-quote">“{current.played.includes(screen.id) ? person.rematch : person.first}”</p>
          <p class="ride-note">You play the bottom row. {scores[screen.id] ? 'Win to change this Tuesday’s score.' : 'Win and tell Nahom the score for +' + firstWin + ' game XP.'}</p>
        </> : <p>Player 1 starts at the bottom, Player 2 plays the top row. Play for bragging rights. Either of you can pause between turns.</p>}
        <button class="ride-primary" onClick={() => start(screen.id)}>Start match</button>
      </>}
      {screen.kind === 'play' && round && <CafeBoard key={screen.id + round.seed}
        table={screen.id} round={round} reduced={reduced} paused={confirm}
        onPlay={home => save(addMove(s, screen.id, home))} result={state => finish(screen.id, state)} />}
      {screen.kind === 'paper' && <>
        {screen.report && <section>
          <h3>{scoreLine(screen.report.id, screen.report.winner)}</h3>
          <p>{screen.report.id === screen.report.winner ? invitations[screen.report.id].takes : invitations[screen.report.id].gives}</p>
          <b role="status">{Object.keys(scores).length} / 3 scores{screen.report.reward ? ' · +' + screen.report.reward + ' game XP' : ''}</b>
        </section>}
        {screen.ending && <div class="cafe-cutting"><div class="ride-eyebrow">Nahom’s notebook</div>
          <h3>{endings[screen.ending].title}</h3><p>{endings[screen.ending].text}</p>
        </div>}
        {screen.report && <p class="ride-note">{screen.ending ? 'Beat a regular again to change the ending.' : 'Win at all three tables to hear the ending.'}</p>}
      </>}
      {confirm && screen.kind === 'play' && <div class="cafe-confirm">
        <p>Start over at this table? You’ll lose this match’s moves.</p>
        <div class="ride-actions">
          <button class="ride-secondary" onClick={() => setConfirm(false)}>Keep playing</button>
          <button class="ride-primary" onClick={() => start(screen.id)}>Start over</button>
        </div>
      </div>}
      <div class="cafe-controls">
        <button class="ride-link" onClick={() => screen.kind === 'menu' ? back() : show({ kind: 'menu' })}>
          {screen.kind === 'menu' ? 'Game modes' : screen.kind === 'play' && !result ? 'Pause match' : 'All tables'}
        </button>
        {screen.kind === 'play' && !result && !confirm && <button class="ride-link" onClick={() => setConfirm(true)}>Restart</button>}
        {screen.kind !== 'paper' && <button class="ride-link" aria-expanded={rules} onClick={() => setRules(!rules)}>
          {rules ? 'Hide rules' : 'How to play'}
        </button>}
      </div>
      {rules && <Rules />}
    </div>
  </Panel>
}
