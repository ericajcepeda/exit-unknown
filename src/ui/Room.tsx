import type { Scenario, Thing } from '../engine/types';

const WALL_NAMES = ['The entrance', 'The long gallery', 'The orchestra end', 'The garden windows'];
const WALL_TINT = ['#1d1a2b', '#221827', '#16202e', '#1b2226'];
export const wallName = (i: number) => WALL_NAMES[i]!;

export function Room({ scenario, wall, opened, highlight, onSelect }:
  { scenario: Scenario; wall: number; opened: string[]; highlight: boolean; onSelect: (t: Thing) => void }) {
  const things = scenario.things.filter((t) => t.wall === wall).sort((a, b) => a.slot - b.slot);
  const decor = Object.entries(scenario.decor[wall]!).flatMap(([kind, n]) => Array<string>(n).fill(kind));
  // Interleave the collection so counting takes a second look.
  const mixed = decor.map((_, i) => decor[(i * 7) % decor.length]!);
  const collection = decor.length % 7 ? mixed : decor;
  const perRow = 16;
  return (
    <svg className={`room${highlight ? ' highlight' : ''}`} viewBox="0 0 1000 600" key={wall} role="group" aria-label={wallName(wall)}>
      <defs>
        <radialGradient id="glow"><stop offset="0" stopColor="#ffd98a" stopOpacity=".35" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1d1a" /><stop offset="1" stopColor="#0c0908" /></linearGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".55" /><stop offset=".45" stopColor="#000" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="1000" height="600" fill={WALL_TINT[wall]} />
      {Array.from({ length: 11 }, (_, i) => <rect key={i} x={i * 100 - 3} width="6" height="470" fill="#000" opacity=".16" />)}
      <rect y="420" width="1000" height="50" fill="#120e14" /><rect y="418" width="1000" height="3" fill="#8a6d3b" />
      <rect y="470" width="1000" height="130" fill="url(#floor)" />
      {[-2, -1, 0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={250 * i} y1="600" x2={500 + (250 * i - 500) * 0.55} y2="470" stroke="#000" opacity=".4" />)}
      <rect width="1000" height="600" fill="url(#shade)" />
      {[345, 655].map((x) => <circle key={x} cx={x} cy="270" r="150" fill="url(#glow)" className="flicker" />)}
      <g role="img" aria-label={`On display: ${Object.entries(scenario.decor[wall]!).map(([k, n]) => `${n} ${k}`).join(', ')}`}>
        <line x1="30" x2="970" y1="100" y2="100" stroke="#8a6d3b" strokeWidth="2" />
        {decor.length > perRow && <line x1="30" x2="970" y1="170" y2="170" stroke="#8a6d3b" strokeWidth="2" />}
        {collection.map((kind, i) => <Ornament key={i} kind={kind} x={60 + (i % perRow) * 58} y={i < perRow ? 98 : 168} />)}
      </g>
      {things.map((t) => {
        const open = opened.includes(t.id);
        return (
          <g key={t.id} className="hotspot" transform={`translate(${[190, 500, 810][t.slot]}, 520)`} role="button" tabIndex={0}
            aria-label={`${t.name}${open ? ' (opened)' : ''}`}
            onClick={() => onSelect(t)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(t); } }}>
            <rect x="-115" y="-315" width="230" height="345" fill="transparent" className="hit" />
            <ellipse rx="95" ry="12" fill="#000" opacity=".5" />
            <Prop thing={t} open={open} />
            <text y="34" textAnchor="middle">{t.name}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Ornament({ kind, x, y }: { kind: string; x: number; y: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {kind === 'candles' && <><rect x="-4" y="-30" width="8" height="30" fill="#e8dcc0" /><path d="M0-48Q7-38 0-31Q-7-38 0-48" fill="#ffb94a" /></>}
      {kind === 'masks' && <><path d="M-20-34Q0-44 20-34Q18-14 8-14Q3-20 0-20Q-3-20-8-14Q-18-14-20-34Z" fill="#b9a2d8" /><ellipse cx="-9" cy="-28" rx="5" ry="3" fill="#15101c" /><ellipse cx="9" cy="-28" rx="5" ry="3" fill="#15101c" /></>}
      {kind === 'roses' && <><line y2="-24" stroke="#3f6b4a" strokeWidth="3" /><circle cy="-31" r="11" fill="#a3263c" /><path d="M-5-31Q0-39 6-31Q1-26-2-31" fill="none" stroke="#f08a9b" strokeWidth="2" /><path d="M0-10Q10-18 14-10Q6-6 0-10" fill="#3f6b4a" /></>}
      {kind === 'goblets' && <path d="M-13-38H13Q12-20 2-18V-4H10V0H-10V-4H-2V-18Q-12-20-13-38Z" fill="#c9a55a" />}
    </g>
  );
}

const wood = '#4a2c22', woodDark = '#2b1812', gold = '#b8934e', metal = '#59606e';

function Prop({ thing, open }: { thing: Thing; open: boolean }) {
  switch (thing.prop) {
    case 'door': return (
      <g><path d="M-100 0V-220Q0-330 100-220V0Z" fill={woodDark} stroke={gold} strokeWidth="6" />
        <line y1="-274" y2="0" stroke={gold} strokeWidth={open ? 26 : 3} />
        <circle cx="-16" cy="-130" r="9" fill={gold} /><circle cx="16" cy="-130" r="9" fill={gold} />
        {!open && <rect x="-86" y="-112" width="172" height="16" fill={metal} />}</g>);
    case 'cabinet': case 'wardrobe': return (
      <g><rect x="-80" y="-265" width="160" height="260" fill={wood} stroke={gold} strokeWidth="3" />
        <path d="M-90-265H90L70-290H-70Z" fill={woodDark} />
        {open ? <rect x="-66" y="-250" width="132" height="230" fill="#090607" /> : <><line y1="-265" y2="-5" stroke={woodDark} strokeWidth="5" /><circle cx="-12" cy="-135" r="6" fill={gold} /><circle cx="12" cy="-135" r="6" fill={gold} /></>}</g>);
    case 'desk': return (
      <g fill={wood}><rect x="-105" y="-150" width="210" height="24" /><rect x="-95" y="-126" width="190" height="46" fill={woodDark} />
        <rect x="-95" y="-126" width="14" height="126" /><rect x="81" y="-126" width="14" height="126" />
        <rect x="-35" y={open ? -108 : -118} width="70" height="30" stroke={gold} /><rect x="-30" y="-178" width="44" height="28" fill="#d8ccae" transform="rotate(-8)" /></g>);
    case 'table': return (
      <g><rect x="-90" y="-150" width="180" height="18" fill={wood} /><path d="M-70-132L-84 0M70-132L84 0" stroke={woodDark} strokeWidth="12" />
        <path d="M-50-160h40l-6 10h-40zM0-165l42 6-6 12-40-4z" fill="#d8ccae" /></g>);
    case 'clock': return (
      <g><rect x="-48" y="-300" width="96" height="300" rx="6" fill={wood} stroke={gold} strokeWidth="3" />
        <circle cy="-245" r="38" fill="#e8dcc0" /><path d="M0-245V-275M0-245h18" stroke="#111" strokeWidth="4" />
        <rect x="-24" y="-185" width="48" height="130" fill="#0d0a0c" /><line y1="-185" y2="-95" stroke={gold} strokeWidth="3" /><circle cy="-85" r="13" fill={gold} /></g>);
    case 'mirror': return (
      <g><ellipse cy="-160" rx="78" ry="128" fill="#44566a" stroke={gold} strokeWidth="9" />
        <path d="M-40-220Q-10-250 25-245M-48-170Q-30-200 5-215" stroke="#cfe0f0" strokeWidth="5" opacity=".25" fill="none" />
        <path d="M-40-34L-60 0M40-34L60 0" stroke={gold} strokeWidth="8" /></g>);
    case 'portrait': return (
      <g><rect x="-90" y="-295" width="180" height="200" fill="#14101a" stroke={gold} strokeWidth="11" />
        <circle cx="-22" cy="-235" r="17" fill="#c9a58f" /><circle cx="24" cy="-228" r="17" fill="#c9a58f" />
        <path d="M-45-130L-22-218L2-130ZM6-130L24-210L52-130Z" fill="#6d2338" /><rect x="-90" y="-60" width="180" height="60" fill={woodDark} /></g>);
    case 'case': return (
      <g><rect x="-70" y="-110" width="140" height="110" fill={woodDark} /><rect x="-60" y="-180" width="120" height="70" fill="#17121a" stroke={gold} strokeWidth="4" />
        <path d={open ? 'M-60-180L-40-230H80L60-180' : 'M-60-180Q0-215 60-180Z'} fill="#2a2230" stroke={gold} strokeWidth="3" />
        {thing.id === 'reliquary' ? <text y="-135" textAnchor="middle" fill={gold} fontSize="26">☾ ✦ ◉</text> : <circle cy="-145" r="8" fill={gold} />}</g>);
    case 'safe': return (
      <g><rect x="-85" y="-270" width="170" height="160" fill={metal} stroke="#2b2f38" strokeWidth="10" />
        {open ? <rect x="-65" y="-250" width="130" height="120" fill="#07080a" /> : <><circle cy="-190" r="40" fill="#2b2f38" stroke="#aab" strokeWidth="4" /><line y1="-190" y2="-222" stroke="#eee" strokeWidth="4" /></>}
        <rect x="-70" y="-60" width="140" height="60" fill={woodDark} /></g>);
    case 'stand': return (
      <g><path d="M-6 0L-6-150H6V0M-40 0H40" stroke={gold} strokeWidth="6" fill={gold} />
        <path d="M-62-155L62-175L66-150L-58-132Z" fill={wood} /><path d="M-52-162L50-180L53-165L-48-148Z" fill="#d8ccae" /></g>);
    case 'bookshelf': return (
      <g><rect x="-85" y="-280" width="170" height="280" fill={woodDark} stroke={wood} strokeWidth="8" />
        {[-205, -135, -65, -4].map((y) => <g key={y}>{[0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
          <rect key={i} x={-72 + i * 18} y={y - 52 - (i % 3) * 4} width="13" height={52 + (i % 3) * 4} fill={['#5b2333', '#23405b', '#3f5b32', '#6b5320'][(i + Math.abs(y)) % 4]} />)}</g>)}
        {open && <rect x="-30" y="-135" width="60" height="62" fill="#000" stroke={gold} />}</g>);
    case 'armchair': return (
      <g fill="#5a1f30"><rect x="-62" y="-190" width="124" height="130" rx="30" /><rect x="-85" y="-100" width="40" height="80" rx="14" /><rect x="45" y="-100" width="40" height="80" rx="14" />
        <rect x="-55" y="-80" width="110" height="45" rx="10" fill="#76293f" /><path d="M-65-20v20M65-20v20" stroke={woodDark} strokeWidth="10" /></g>);
    case 'piano': return (
      <g><path d="M-105-150H105V-100H-105Z" fill="#0b0a0d" stroke={gold} strokeWidth="2" /><rect x="-95" y="-105" width="190" height="16" fill="#e8dcc0" />
        {Array.from({ length: 14 }, (_, i) => <rect key={i} x={-90 + i * 13} y="-105" width="6" height="10" fill="#111" />)}
        <path d="M-90-90V0M90-90V0" stroke="#0b0a0d" strokeWidth="14" /></g>);
    case 'musicbox': return (
      <g><rect x="-50" y="-120" width="100" height="120" fill={woodDark} /><rect x="-45" y="-165" width="90" height="45" fill="#8d97a8" stroke={gold} strokeWidth="3" />
        <path d="M-45-165L-30-200H60L45-165" fill="#b6c0d0" /><text x="0" y="-135" textAnchor="middle" fill="#222" fontSize="24">♪</text></g>);
  }
}
