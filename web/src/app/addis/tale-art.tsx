import type { JSX } from 'preact'

const icons: Record<string, string> = {
  bus: 'M4 5h16v12H4zM4 11h16M9 5v6m6-6v6M7 17v2m10-2v2M7 14h.1M17 14h.1',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 10a7 7 0 0 0 14 0M12 17v4m-3 0h6',
  record: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 12a6 6 0 0 1 6-6M18 12a6 6 0 0 1-6 6',
  note: 'M9 18V5l10-2v12M9 18a2.7 2.7 0 1 1-5.4 0A2.7 2.7 0 0 1 9 18Zm10-3a2.7 2.7 0 1 1-5.4 0A2.7 2.7 0 0 1 19 15Z',
  thread: 'M2 8c4 0 5 7 9 7s5-9 1-9-4 9 1 9 6-9 2-9-3 11 7 11',
  ticket: 'M3 7h18v3.5a1.8 1.8 0 0 0 0 3.5V17H3v-3a1.8 1.8 0 0 0 0-3.5ZM14 7v2m0 2v2m0 2v2',
  list: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',
  cup: 'M5 7h14l-2 9a5 3 0 0 1-10 0zM5 10.5h14M8 21h8M9 4c0-1 1-1 1-2m4 2c0-1 1-1 1-2',
  crown: 'M4 18h16M4 15 3 6l5 4 4-6 4 6 5-4-1 9Z',
  photo: 'M4 4h16v16H4zM4 15l5-5 5 6 2.5-2.5L20 17M16 8.5h.1',
  key: 'M12.5 11.5 20 4m-3 3 2.5 2.5M14.5 9.5l2 2M13 15.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3.5 2',
  pot: 'M10 3h4M10.5 3v6.2a6 6 0 1 0 3 0V3M13.5 5c5-.6 6.4 3.6 4 7.4M6.3 13 3 9.5M7 17.5h10',
  football: 'M15.5 9a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM9 6.2l2.7 2-1 3.1H7.3l-1-3.1ZM9 6.2V2.5M11.7 8.2l3.5-1.1M10.7 11.3l2.1 3M7.3 11.3l-2.1 3M6.3 8.2 2.8 7.1M15.3 10.5c2.7 0 3.7 1 3.7 3M19 13.5l2.5 2.5v5.5h-5V16Z',
  lid: 'M3 16h18M5 16a7 7 0 0 1 14 0M7 19.5h10M12 9V7.5M14 5.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  'arrow-sign': 'M3 4h14.5L22 9l-4.5 5H3zM7 9h8m-2.5-2.5L15 9l-2.5 2.5M10 14v7m-3 0h6',
  glove: 'M7.5 21v-4.5L4 12.2a1.6 1.6 0 0 1 2.5-2L8 12V5.5a1.5 1.5 0 0 1 3 0V11 4a1.5 1.5 0 0 1 3 0v7-5.5a1.5 1.5 0 0 1 3 0V12 8a1.5 1.5 0 0 1 3 0v6c0 1.5-1 2-1 3.5V21ZM7.5 17.5H19',
}

export function TaleIcon({ name }: { name: string }) {
  return <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>
}

export function Thread() {
  return <svg class="tale-thread" viewBox="0 0 300 18" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M0 9H122c10 0 14 6 20 6s7-12 0-12-5 12 2 12 9-12 2-12-5 12 2 12 9-12 2-12-3 6 8 6H300" />
  </svg>
}

const skies: Record<string, [string, string, string]> = {
  noon: ['#8ccbe2', '#e6f3ea', '#d9b87f'],
  gold: ['#f0a94e', '#fce3aa', '#b8763a'],
  dusk: ['#243c6b', '#a58fb4', '#3b3550'],
  night: ['#0d1730', '#26345f', '#1c2036'],
}

const person = (x: number, y: number) => <path d={`M${x} ${y}a4 4 0 1 1 .1 0ZM${x - 6} ${y + 24}c0-14 1-21 6-21s6 7 6 21Z`} />

const scenes: Record<string, JSX.Element> = {
  noon: <>
    <circle cx="96" cy="13" r="7" fill="#fff4c2" />
    <path fill="#5f3f24" opacity=".25" d="M18 66h20v3H18zM50 66h20v3H50zM82 66h20v3H82z" />
    {[20, 52, 84].map(x => <path key={x} stroke="#6b3f22" stroke-width="3" fill="none" d={`M${x} 66V38M${x} 53h15v13M${x} 43h2`} />)}
  </>,
  gold: <>
    <circle cx="13" cy="48" r="9" fill="#fff0b8" />
    <path fill="#5a3216" opacity=".38" d="m46 66 46 9H78l-38-9Zm22 0 46 9h-14l-38-9Z" />
    <path stroke="#6b3b1b" stroke-width="5" fill="none" d="M31 66V24h54v42" />
    <g fill="#432312">{person(45, 45)}{person(58, 41)}{person(71, 45)}</g>
  </>,
  dusk: <>
    <path stroke="#e8c776" stroke-width=".8" fill="none" d="M-20 10q40 18 80 6t80 0" />
    {[[14, 19], [32, 21], [50, 18], [70, 13], [88, 13], [106, 16]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.2" fill="#ffdf8c" />)}
    <path fill="#e48f7f" opacity=".7" d="M-20 50h160v4h-160z" />
    <path fill="#17152a" d="M60 28a5.5 5.5 0 1 1 .1 0ZM50 68c0-10 4-14 4-24 0-9 2-14 6-14s6 5 6 14c0 10 4 14 4 24Z" />
    <path stroke="#17152a" stroke-width="2" fill="none" d="M65 38l11-6M77 68V29M72 68h10" />
    <circle cx="77" cy="28" r="2.6" fill="#17152a" />
  </>,
  night: <>
    {[[14, 12], [34, 22], [52, 9], [104, 15], [70, 24]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1" fill="#e6ecff" />)}
    <path fill="#ffdc86" opacity=".28" d="M86 24 62 68h50Z" />
    <path stroke="#080d1c" stroke-width="3" fill="none" d="M100 68V22H87" />
    <circle cx="86" cy="24" r="4" fill="#ffe7a6" />
    <path stroke="#c98d4e" stroke-width="3" fill="none" d="M72 53h16M75 54l-3 14m13-14 3 14M74 62h12" />
  </>,
}

function Frame({ name }: { name: string }) {
  const [top, low, ground] = skies[name]!
  return <svg viewBox="-20 0 160 80" aria-hidden="true">
    <defs><linearGradient id={'tale-sky-' + name} x2="0" y2="1"><stop stop-color={top} /><stop offset="1" stop-color={low} /></linearGradient></defs>
    <path fill={`url(#tale-sky-${name})`} d="M-20 0h160v80h-160z" />
    {name === 'dusk' ? null : <path fill={ground} d="M-20 62h160v18h-160z" />}
    {scenes[name]}
    {name === 'dusk' && <path fill={ground} d="M-20 67h160v13h-160z" />}
  </svg>
}

const contents: Record<string, JSX.Element> = {
  berbere: <path fill="#b5371f" d="M19 16q13-15 26 0Z" />,
  chipped: <path fill="#eef3e8" d="m35 11 4 9 3-4 4 1 1-6Z" />,
  spotless: <path stroke="#d49a1d" stroke-width="2" fill="none" d="M52 4v8m-4-4h8" />,
  candle: <><path fill="#f7ecc9" d="M28 3h8v12h-8z" /><path fill="#ec8b22" d="M32 3c-3-3 0-5 0-7 3 3 3 5 0 7Z" /></>,
}

function Cup({ name }: { name: string }) {
  return <svg viewBox="0 -6 64 60" aria-hidden="true">
    {name !== 'chipped' && contents[name]}
    <path fill="#fffdf5" stroke="#8b9a90" stroke-width="1.5" d="M13 15h38l-6 27q-13 7-26 0Z" />
    <path fill="none" stroke={name === 'spotless' ? '#2f8a4d' : '#2c62b4'} stroke-width="4" d="M15.5 24h33" />
    {name === 'chipped' && contents[name]}
    <path fill="#dfe5da" d="M23 45h18l2 4H21z" />
  </svg>
}

const print = (x: number, y: number, turn: number) => <path fill="#7a4a24" transform={`translate(${x} ${y}) rotate(${turn})`}
  d="M-4-1c-1-9 1-13 4.5-13S6-10 5-1ZM-3 2h7c0 4-1 6-3.5 6S-3 6-3 2Z" />

const ball = (x: number, y: number, r: number) => <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
  <circle r="10" fill="#fffdf5" stroke="#3a3330" stroke-width="1.5" />
  <path fill="#3a3330" d="m0-4 3.8 2.8L2.4 3.2h-4.8l-1.4-4.4ZM-2.5-9.6h5L0-7.5ZM9.3-3.6l.4 5-2.4-1.9ZM-9.3-3.6l-.4 5 2.4-1.9ZM3 9.5l3.8-3-.3 3ZM-3 9.5l-3.8-3 .3 3Z" />
</g>

const pitch = <>
  <path fill="#e8d3a2" d="M0 0h160v80H0z" />
  <path fill="#93a878" d="M0 34q18-12 38-4t44-5 42 6 36-4v18H0Z" />
  <path fill="#c98f55" d="M0 40h160v40H0z" />
  <path fill="#fff7e2" opacity=".8" d="M0 47h160v2.5H0z" />
</>

const boot = <>
  <path fill="#231c1a" d="M-9-15H5q1 6 9 7.5 9 1.5 9 7.5H-9q-2-7 0-15Z" />
  <path fill="#fffdf5" d="M-9-1.5h32v2.5H-9zM4-12l6 4-1.5 1.5-6-4zM1-9l6 4-1.5 1.5-6-4z" />
</>

const props: Record<string, JSX.Element> = {
  eyes: <>
    {pitch}
    <path fill="#8a5536" d="M66 60h28v20H66zM42 30q0-24 38-24t38 24c0 26-16 42-38 42S42 56 42 30Z" />
    <path fill="#1d1512" d="M39 33C36 6 56-4 80-4s44 10 41 37q-5-14-12-17-29 7-58 0-7 3-12 17Z" />
    <path stroke="#1d1512" stroke-width="3.5" stroke-linecap="round" fill="none" d="M52 29q9-5 18-1M90 28q9-4 18 1" />
    <path fill="#fffdf5" d="M50 39q11-9 22 0-11 8-22 0ZM88 39q11-9 22 0-11 8-22 0Z" />
    <circle cx="56" cy="38.5" r="4.2" fill="#1d1512" /><circle cx="94" cy="38.5" r="4.2" fill="#1d1512" />
    <path stroke="#5f3620" stroke-width="2.5" stroke-linecap="round" fill="none" d="M80 41q-4 9-4 11 3 3 8 1M70 62q10 3 19-1" />
    <path fill="#bfe3ee" d="M112 22q5 7 0 10-5-3 0-10Z" />
  </>,
  sock: <>
    {pitch}
    <path fill="#8a5536" d="M46 0h17l-2 46H50ZM93 0h17l-4 52H96Z" />
    <path fill="#b5371f" d="M46 8h17l-2 48H50Z" />
    <path fill="#e9b53b" d="M46.5 12h16l-.4 5H47ZM47.5 22h14.5l-.3 5H48Z" />
    <path fill="#b5371f" d="M91 41q10 4 20 0 3 4 0 7 3 4-1 7H93q-4-3-1-7-4-3-1-7Z" />
    <path stroke="#e9b53b" stroke-width="2.5" stroke-linecap="round" fill="none" d="M92 48q10 3.5 18.5 0" />
    <g transform="translate(57 70)">{boot}</g><g transform="translate(103 70)">{boot}</g>
  </>,
  foot: <>
    {pitch}
    <path stroke="#fffdf5" stroke-width="3" fill="none" d="M126 44V13h40" />
    <path stroke="#fffdf5" stroke-width=".8" opacity=".7" d="M133 14v30M141 14v30M149 14v30M157 14v30M126 21h34M126 29h34M126 37h34" />
    <path fill="#b5371f" opacity=".45" d="M20-2h18L24 34l-13-4Z" />
    <path fill="#231c1a" opacity=".45" d="m11 29 14 5-6 12q-8 9-13 4-2-4 3-9Z" />
    <path fill="#b5371f" d="M56-2h19l-4 58H58Z" /><path fill="#e9b53b" d="M56.5 8h18l-.4 5H57ZM57 19h16.5l-.3 5H57.3Z" />
    <g transform="translate(67 70)">{boot}</g>
    {ball(48, 66, 8)}
  </>,
  steps: <>
    <path fill="#c98f55" d="M0 0h160v80H0z" />
    <path stroke="#fff7e2" stroke-width="2.5" opacity=".8" fill="none" d="M136-2v84" />
    <path fill="#a8713c" opacity=".5" d="M18 12h9v2h-9zM60 70h12v2H60zM92 14h7v2h-7zM150 60h8v2h-8z" />
    {print(20, 60, 62)}{print(46, 34, 72)}{print(72, 47, 84)}{print(98, 28, 94)}
    <circle cx="124" cy="39" r="13" fill="#fff7e2" opacity=".6" />
    {ball(124, 39, 9.5)}
  </>,
  post: <>
    <path fill="#9fd2e2" d="M0 0h160v80H0z" /><path fill="#7fa35a" d="M0 66h160v14H0z" />
    <path stroke="#fffdf5" stroke-width="1" opacity=".85" d="M84 12v56M98 12v56M112 12v56M126 12v56M140 12v56M154 12v56M70 22h90M70 34h90M70 46h90M70 58h90" />
    <path fill="#fffdf5" stroke="#9aa79f" d="M62 4h100v8H71v60h-9Z" />
    <path stroke="#26302f" stroke-width="3" stroke-linecap="round" fill="none" d="M57 45q-10 10-6 22t-22 9" />
    <g transform="rotate(-24 50 34)">
      <path fill="#3b4644" d="M46 32h9l-1.5 20h-6Z" />
      <circle cx="50.5" cy="25" r="9.5" fill="#a3afa9" />
      <path stroke="#59655f" stroke-width="1.2" fill="none" d="M41 25h19M43 19.5h15M43 30.5h15M46 17v16M50.5 15.5v19M55 17v16" />
    </g>
    <path stroke="#e3a920" stroke-width="2.8" stroke-linecap="round" fill="none" d="m52 38 21 3M52 42l21 3M53 46l20 3M73 41q8-3 9 3M73 47q7 5 10 1" />
  </>,
  drum: <>
    <path fill="#ead9b0" d="M0 0h160v80H0z" /><path fill="#8a5a34" d="M0 60h160v20H0z" /><path fill="#6d4426" d="M0 60h160v3H0z" />
    <path stroke="#26302f" stroke-width="4" stroke-linecap="round" fill="none" d="M96 58q14 14 32 9t34 3" />
    <path fill="#26302f" d="M62 14h36v48H62z" />
    <path stroke="#59655f" stroke-width="1.5" d="M67 14v48M72 14v48M77 14v48M82 14v48M87 14v48M92 14v48" />
    <path fill="#b9824c" stroke="#7a5128" stroke-width="1.5" d="M50 6h11q4 32 0 64H50q-5-32 0-64ZM99 6h11q5 32 0 64H99q-4-32 0-64Z" />
    <path stroke="#7a5128" stroke-width="1.2" fill="none" d="M55 7q-4 31 0 62M105 7q4 31 0 62" />
    <path stroke="#26302f" stroke-width="4" stroke-linecap="round" fill="none" d="M64 58Q40 78-2 70" />
  </>,
  desk: <>
    <path fill="#2b3a4f" d="M0 0h160v80H0z" /><path fill="#8a5a34" d="M0 64h160v16H0z" /><circle cx="137" cy="36" r="26" fill="#ff6a4d" opacity=".22" />
    <path fill="#8d9a94" d="M133 46h8v16h-8zM126 61h22v6h-22z" /><path fill="#e2452c" d="M128 47q-4-21 9-21t9 21Z" /><path fill="#ffd5c6" d="M132 41q-1-8 4-10-1 5-1 10Z" />
    <path fill="#d9cfb4" d="M14 40h94l10 30H4Z" /><path fill="#a99b78" d="M4 70h114v5H4z" />
    {[[24, 48], [40, 58], [56, 51], [72, 61]].map(([x, y]) => <g key={x}>
      <path stroke="#4b5653" stroke-width="2" d={`M${x} 45v21`} /><path fill="#b0432a" d={`M${x! - 5} ${y! - 2.5}h10v5h-10z`} /></g>)}
    <circle cx="93" cy="55" r="9" fill="#fffdf5" stroke="#4b5653" stroke-width="2" /><path stroke="#b0432a" stroke-width="2" stroke-linecap="round" d="m93 55 5-6" />
    <path stroke="#8d9a94" stroke-width="3" stroke-linecap="round" fill="none" d="M34 40Q34 14 58 16" /><path stroke="#a3afa9" stroke-width="13" stroke-linecap="round" d="m60 17 9 2" /><path stroke="#59655f" stroke-width="1.2" d="m60 11-2 12M65 12l-2 12M70 13l-2 12" />
  </>,
  aerial: <>
    <path fill="#f0a94e" d="M0 0h160v80H0z" /><path fill="#fce3aa" d="M0 34h160v46H0z" />
    <path fill="#8d6b7c" opacity=".6" d="M0 52q24-20 48-8t52-8 60 10v40H0Z" />
    <path fill="#3b3550" d="M0 62h28V50h22v12h60V54h26v10h24v16H0z" /><path fill="#ffdc86" d="M33 55h5v5h-5zM42 55h5v5h-5zM116 59h5v5h-5zM126 59h5v5h-5zM14 68h5v5h-5zM92 68h5v5h-5z" />
    <path stroke="#26213a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none" d="M70 62 80 14l10 48M73 48h14M75 38h10M77 28h6M73 48l12-10M87 48 75 38M75 38l8-10M80 14V7" />
    <circle cx="80" cy="6" r="3" fill="#e2452c" />
    <path stroke="#b0432a" stroke-width="2.5" stroke-linecap="round" fill="none" d="M69 14q-6-8 0-16M60 19q-11-13 0-26M91 14q6-8 0-16M100 19q11-13 0-26" />
  </>,
}

export const TaleArt = ({ name }: { name: string }) => name in skies ? <Frame name={name} />
  : name in props ? <svg viewBox="0 0 160 80" aria-hidden="true">{props[name]}</svg> : <Cup name={name} />

export function Balance({ target, total, weights }: { target: number; total: number; weights: number[] }) {
  const off = total - target
  const lean = Math.sign(off) * Math.min(9, 2 + Math.abs(off) / 25)
  const drop = 80 * Math.sin(lean * Math.PI / 180)
  let top = 72
  return <svg class="tale-balance" viewBox="0 0 220 92" aria-hidden="true">
    <path class="post" d="M106 22h8v60h-8zM84 82h52v6H84z" />
    <path class="beam" style={{ transform: `rotate(${lean}deg)` }} d="M28 21h164v5H28zM108 12h4v12h-4z" />
    <circle cx="110" cy="23" r="5" class="post" />
    {[{ x: 30, y: -drop }, { x: 190, y: drop }].map(({ x, y }, side) =>
      <g key={x} class="pan" style={{ transform: `translateY(${y}px)` }}>
        <path fill="none" stroke="#6b7a70" stroke-width="1.5" d={`M${x} 24 ${x - 24} 62M${x} 24l24 38`} />
        {side === 0
          ? <><path fill="#7f9254" d={`M${x - 19} 62q19-26 38 0Z`} /><path stroke="#5e7038" stroke-width="2" stroke-linecap="round" d={`m${x - 8} 55 4-4m3 7 5-5m1 6 4-3`} /></>
          : weights.map((weight, i) => {
              const h = 5 + weight / 32, w = 14 + weight / 9
              top -= h
              return <rect key={i} x={x - w / 2} y={top - 10} width={w} height={h - 1} rx="1.5" class="brass" />
            })}
        <path class="dish" d={`M${x - 27} 62h54q-6 11-27 11t-27-11Z`} />
      </g>)}
  </svg>
}

export function Turntable({ rpm }: { rpm: number }) {
  return <svg class="tale-dial" viewBox="0 0 120 120" aria-hidden="true">
    <g class="spin" style={{ animationDuration: (60 / rpm).toFixed(2) + 's' }}>
      <circle cx="60" cy="60" r="56" fill="#1c2326" />
      <path fill="none" stroke="#475257" d="M60 14a46 46 0 0 1 46 46M60 106a46 46 0 0 1-46-46M60 24a36 36 0 0 1 36 36M60 96a36 36 0 0 1-36-36" />
      <circle cx="60" cy="60" r="21" fill="#fbf6e6" />
      <path stroke="#28477f" stroke-width="3" stroke-linecap="round" d="M51 52h18M54 69h9" />
      <circle cx="60" cy="60" r="3" fill="#1c2326" />
    </g>
    <path fill="none" stroke="#d6dcd4" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M112 10v34L92 66" />
    <circle cx="112" cy="10" r="6" fill="#8b9a90" />
  </svg>
}

export function ClockFace({ hour }: { hour: number }) {
  return <svg class="tale-dial" viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="54" fill="#fffdf5" stroke="#154942" stroke-width="6" />
    {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30} 60 60)`} stroke="#154942"
      stroke-width={i % 3 ? 2 : 4} stroke-linecap="round" d="M60 14v7" />)}
    <path stroke="#536559" stroke-width="3.5" stroke-linecap="round" d="M60 60V25" />
    <path class="hand" style={{ transform: `rotate(${hour * 30}deg)` }} stroke="#b0432a" stroke-width="6" stroke-linecap="round" d="M60 60V37" />
    <circle cx="60" cy="60" r="4.5" fill="#152e30" />
  </svg>
}
