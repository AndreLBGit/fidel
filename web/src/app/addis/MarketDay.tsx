import { useEffect, useState } from 'preact/hooks'
import { playContent, playing, stop } from '../audio'
import { Panel, Symbol } from './ui'
import { StreetPhrases } from './StreetPhrases'
import { goods, marketPhrases, type Good } from './market-stock'
import { besideStall, deliver, marketPin, marketReward, orders, pack, worku } from './market'
import { market, stalls } from './city-layout'
import type { Journey } from './journey'
import { distance } from './stories'
import './market.css'

type Visit = (order: number, item: number, quick: boolean) => void

function StallPlan({ order, selected, packed }: { order: number; selected: number; packed: number[] }) {
  const sellers = orders[order]!.sellers
  return <div class="market-plan" aria-hidden="true">
    {stalls.map((stall, i) => {
      const n = sellers.findIndex(v => v.stall === i)
      const home = i === worku
      const target = home ? selected === sellers.length : n === selected
      return <span class={target ? 'here' : ''} key={i} style={{
        gridColumn: stall.col + 1, gridRow: stall.row + 1, '--cloth': '#' + stall.color.toString(16),
      }}>{home ? 'W' : n >= 0 ? packed.includes(n) ? '✓' : n + 1 : ''}</span>
    })}
  </div>
}

export function MarketDay({ s, close, counter, save, visit }: {
  s: Journey; close: () => void; counter: boolean; save: (state: Journey) => void; visit: Visit
}) {
  const log = s.market
  const basket = log?.basket
  const finished = log?.finished ?? 0
  const [index, choose] = useState(basket?.order ?? Math.min(finished, orders.length - 1))
  const [next, select] = useState(basket?.next ?? 0)
  const [atCounter, shop] = useState(counter)
  const [wrong, miss] = useState<Good>()
  const [packed, receive] = useState<Good>()
  const [prize, reward] = useState<number>()
  const [silent, failed] = useState(false)
  const order = orders[index]!
  const picked = basket?.picked ?? []
  const seller = order.sellers[next]
  const pin = marketPin(s)
  useEffect(() => () => stop(), [])
  function showList() {
    stop()
    shop(false)
    miss(undefined)
    select(basket?.next ?? 0)
  }
  if (prize !== undefined) return <Panel key="receipt" label="Order delivered" close={close}>
    <div class="ride-eyebrow">Worku’s stall · Order {index + 1}</div>
    <h2>Order delivered</h2>
    <p>{order.ending}</p>
    <div class="market-receipt">
      {order.sellers.map(({ name, need }) => <div key={name}>
        <span>{name}</span><b lang="am">{goods[need].am}</b><span>{goods[need].gloss}</span>
      </div>)}
      <strong>{prize ? '+' + prize + ' game XP' : 'Replay · already delivered'}</strong>
    </div>
    <div class="ride-actions">
      <button class="ride-primary" onClick={() => {
        choose((index + 1) % orders.length)
        select(0)
        reward(undefined)
        receive(undefined)
        shop(false)
      }}>{index + 1 === orders.length ? 'Replay an order' : 'Next order'}</button>
      <button class="ride-secondary" onClick={close}>Explore Merkato</button>
    </div>
  </Panel>
  if (atCounter && basket && pin && besideStall(s.pose, pin) && s.follow === 'market') {
    const here = order.sellers[basket.next]
    if (!here) return <Panel key="finish" label="Worku’s stall" close={close}>
      <div class="ride-eyebrow">Merkato · {order.title}</div>
      <h2>Back at Worku’s</h2>
      <p>Almaz counts the packages. “Tell me what’s in the bag.”</p>
      <StreetPhrases clips={order.sellers.map(v => goods[v.need])} />
      <button class="ride-primary" onClick={() => {
        const updated = deliver(s)
        if (updated !== s) {
          save(updated)
          reward(updated.xp - s.xp)
        }
      }}>Hand over the bag</button>
    </Panel>
    const prompt = goods[here.need]
    const speak = async () => {
      if (playing.value === prompt.kind + ':' + prompt.id) return stop()
      failed(false)
      if (await playContent(prompt.kind, prompt.id) === 'failed') failed(true)
    }
    return <Panel key="counter" label={here.name + '’s stall'} close={close}>
      <div class="ride-eyebrow">Merkato · {picked.length}/{order.sellers.length} packed</div>
      <h2>{here.name}’s stall</h2>
      <div class="market-counter">
        <p>Find the label for <strong>{prompt.gloss}</strong>.</p>
        <button class="ride-link" aria-pressed={playing.value === prompt.kind + ':' + prompt.id} onClick={speak}>
          <Symbol name="speaker" /> Generated pronunciation
        </button>
        {silent && <small role="status">Recording unavailable. You can still read the labels.</small>}
      </div>
      <div class="ride-answers" role="group" aria-label="Stall labels">
        {here.choices.map(g => <button key={g} class="ride-answer" onClick={() => {
          const updated = pack(s, g)
          if (updated === s) { miss(g); return }
          stop()
          save(updated)
          receive(g)
          select(updated.market!.basket!.next)
          shop(false)
          miss(undefined)
        }}><b lang="am">{goods[g].am}</b><Symbol name="arrow" /></button>)}
      </div>
      {wrong && <p role="status"><b lang="am">{goods[wrong].am}</b> means {goods[wrong].gloss}. Try another label.</p>}
      <button class="ride-link" onClick={showList}>See the shopping list</button>
    </Panel>
  }
  const far = distance(s.pose, market) > 28
  return <Panel key={'list' + index} label="Worku’s stall" close={close} wide>
    <div class="ride-eyebrow">Worku’s stall · Merkato · {finished}/3 orders</div>
    <h2>{order.title}</h2>
    <div class="market-layout">
      <div>
        {!basket && <div role="group" class="market-chapters" aria-label="Orders">
          {orders.map((item, i) => <button key={item.title} disabled={i > finished} aria-pressed={i === index}
            onClick={() => { choose(i); select(0) }}>Order {i + 1}{i < finished ? ' ✓' : ''}</button>)}
        </div>}
        {packed && <div class="market-success" role="status">Packed <span lang="am">{goods[packed].am}</span> · {goods[packed].gloss}</div>}
        {!basket || !picked.length ? <p>{order.intro}</p> : <details><summary>Read the order again</summary><p>{order.intro}</p></details>}
        <p class="ride-note">Pick a seller and read the label at their stall. {index >= finished && '+' + marketReward + ' game XP.'}</p>
      </div>
      <details class="market-practice"><summary>Practice shopping phrases</summary><StreetPhrases clips={marketPhrases} /></details>
      <div class="market-order">
        <StallPlan order={index} selected={next} packed={picked} />
        <div class="market-list" role="group" aria-label="Shopping list">
          {order.sellers.map((v, i) => <button key={v.name} disabled={picked.includes(i)} aria-pressed={next === i}
            onClick={() => select(i)}><span>{picked.includes(i) ? '✓' : i + 1}</span>
            {v.name}<b>{goods[v.need].gloss}</b>
          </button>)}
        </div>
        <button class="ride-primary" onClick={() => visit(index, next, false)}>
          <Symbol name={far ? 'bus' : 'walk'} /> {far ? 'Minibus to Merkato' : seller ? 'Walk to ' + seller.name : 'Return to Worku'}
        </button>
        <button class="ride-link" onClick={() => visit(index, next, true)}>Skip to the stall</button>
      </div>
    </div>
  </Panel>
}
