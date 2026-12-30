import { useState } from 'react';
import { SYMBOLS, SYMBOL_GLYPH } from '../content/masquerade';
import { sfx } from '../audio/audio';
import type { Direction, Lock } from '../engine/types';

type Submit = (answer: string | string[] | number[]) => boolean;
const ARROW: Record<Direction, string> = { up: '↑', down: '↓', left: '←', right: '→' };

export function LockPanel({ lock, onSubmit }: { lock: Exclude<Lock, { kind: 'key' }>; onSubmit: Submit }) {
  const [wrong, setWrong] = useState(0);
  const submit: Submit = (a) => {
    const ok = onSubmit(a);
    if (ok) sfx.open(); else { sfx.wrong(); setWrong((n) => n + 1); }
    return ok;
  };
  return (
    <div className="lock">
      <div key={wrong} className={wrong ? 'shake' : ''}>
        {lock.kind === 'digits' && <Wheels chars="0123456789" length={lock.answer.length} onSubmit={submit} />}
        {lock.kind === 'letters' && <Wheels chars="ABCDEFGHIJKLMNOPQRSTUVWXYZ" length={lock.answer.length} onSubmit={submit} />}
        {lock.kind === 'directions' && <Sequence length={lock.answer.length} onSubmit={submit}
          keys={(['up', 'left', 'down', 'right'] as const).map((d) => ({ id: d, face: ARROW[d], label: d }))} />}
        {lock.kind === 'symbols' && <Sequence length={lock.answer.length} onSubmit={submit}
          keys={SYMBOLS.map((s) => ({ id: s, face: SYMBOL_GLYPH[s]!, label: s }))} />}
        {lock.kind === 'dial' && <Dial onSubmit={submit} />}
        {lock.kind === 'order' && <Order options={lock.options} onSubmit={submit} />}
        {lock.kind === 'accuse' && (
          <div className="plaques">{lock.options.map((o) => <button key={o.id} onClick={() => submit(o.id)}>{o.label}</button>)}</div>
        )}
      </div>
      <p className="feedback" role="status">{wrong ? (lock.kind === 'accuse' ? 'The doors stay shut. A minute lost.' : 'It does not give.') : ''}</p>
    </div>
  );
}

function Wheels({ chars, length, onSubmit }: { chars: string; length: number; onSubmit: Submit }) {
  const [pos, setPos] = useState<number[]>(() => Array(length).fill(0));
  const spin = (i: number, by: number) => { sfx.click(); setPos((p) => p.map((v, j) => (j === i ? (v + by + chars.length) % chars.length : v))); };
  return (
    <>
      <div className="wheels">
        {pos.map((v, i) => (
          <div className="wheel" key={i}>
            <button aria-label={`Wheel ${i + 1} up`} onClick={() => spin(i, 1)}>▲</button>
            <output tabIndex={0} aria-label={`Wheel ${i + 1}: ${chars[v]}. Use arrow keys or type.`}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp') { e.preventDefault(); spin(i, 1); }
                else if (e.key === 'ArrowDown') { e.preventDefault(); spin(i, -1); }
                else {
                  const at = chars.indexOf(e.key.toUpperCase());
                  if (e.key.length === 1 && at >= 0) setPos((p) => p.map((x, j) => (j === i ? at : x)));
                }
              }}>{chars[v]}</output>
            <button aria-label={`Wheel ${i + 1} down`} onClick={() => spin(i, -1)}>▼</button>
          </div>
        ))}
      </div>
      <button className="primary" onClick={() => onSubmit(pos.map((v) => chars[v]).join(''))}>Try the latch</button>
    </>
  );
}

function Sequence({ keys, length, onSubmit }: { keys: { id: string; face: string; label: string }[]; length: number; onSubmit: Submit }) {
  const [seq, setSeq] = useState<string[]>([]);
  const press = (id: string) => {
    sfx.click();
    const next = [...seq, id];
    if (next.length < length) return setSeq(next);
    if (!onSubmit(next)) setSeq([]);
  };
  return (
    <>
      <div className="trail" aria-live="polite" aria-label={`Entered: ${seq.join(', ') || 'nothing'}`}>
        {Array.from({ length }, (_, i) => <span key={i}>{keys.find((k) => k.id === seq[i])?.face ?? '·'}</span>)}
      </div>
      <div className="keys">
        {keys.map((k) => <button key={k.id} onClick={() => press(k.id)}><b>{k.face}</b><small>{k.label}</small></button>)}
      </div>
      <button className="quiet" onClick={() => setSeq([])}>Reset</button>
    </>
  );
}

function Dial({ onSubmit }: { onSubmit: Submit }) {
  const [value, setValue] = useState(0);
  const [set, setSet] = useState<number[]>([]);
  const turn = (by: number) => { sfx.click(); setValue((v) => (v + by + 40) % 40); };
  const drag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    const angle = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) + Math.PI / 2;
    setValue((Math.round((angle / (2 * Math.PI)) * 40) + 40) % 40);
  };
  const confirm = () => {
    sfx.click();
    const next = [...set, value];
    if (next.length < 3) return setSet(next);
    if (!onSubmit(next)) setSet([]);
  };
  const direction = ['right', 'left', 'right'][set.length];
  return (
    <>
      <svg className="dial" viewBox="-60 -60 120 120" role="slider" tabIndex={0} aria-label="Safe dial" aria-valuemin={0} aria-valuemax={39} aria-valuenow={value}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={drag}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); turn(1); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); turn(-1); }
        }}>
        <circle r="56" className="dial-face" />
        {Array.from({ length: 40 }, (_, i) => <line key={i} y1={-52} y2={i % 5 ? -48 : -44} transform={`rotate(${i * 9})`} />)}
        <circle r="30" className="dial-knob" />
        <line className="needle" y1="-8" y2="-42" transform={`rotate(${value * 9})`} />
        <text y="8" textAnchor="middle">{value}</text>
      </svg>
      <p>Number {set.length + 1} of 3, turning {direction}. {set.length > 0 && `Set: ${set.join(', ')}`}</p>
      <div className="row">
        <button onClick={() => turn(-1)}>Turn left</button>
        <button onClick={() => turn(1)}>Turn right</button>
        <button className="primary" onClick={confirm}>Set number</button>
        <button className="quiet" onClick={() => setSet([])}>Reset</button>
      </div>
    </>
  );
}

function Order({ options, onSubmit }: { options: { id: string; label: string }[]; onSubmit: Submit }) {
  const [list, setList] = useState(options);
  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= list.length) return;
    sfx.click();
    const next = [...list];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setList(next);
  };
  return (
    <>
      <ol className="order">
        {list.map((o, i) => (
          <li key={o.id}><span>{o.label}</span>
            <button aria-label={`Move "${o.label}" earlier`} onClick={() => move(i, -1)} disabled={i === 0}>▲</button>
            <button aria-label={`Move "${o.label}" later`} onClick={() => move(i, 1)} disabled={i === list.length - 1}>▼</button>
          </li>
        ))}
      </ol>
      <button className="primary" onClick={() => onSubmit(list.map((o) => o.id))}>Set the plates</button>
    </>
  );
}
