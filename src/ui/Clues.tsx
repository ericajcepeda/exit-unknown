import { useEffect, useRef, useState } from 'react';
import { SYMBOL_GLYPH, SYMBOLS } from '../content/masquerade';
import { sfx } from '../audio/audio';
import { createRng } from '../engine/rng';

/** Music box: every note is shown as a named emblem, so it is solvable with sound off. */
export function MusicBox({ symbols }: { symbols: string[] }) {
  const [at, setAt] = useState(-1);
  const timers = useRef<number[]>([]);
  const stop = () => timers.current.forEach(clearTimeout);
  useEffect(() => stop, []);
  const play = () => {
    stop();
    timers.current = symbols.flatMap((s, i) => [
      window.setTimeout(() => { setAt(i); sfx.note(SYMBOLS.indexOf(s as never)); }, i * 900),
      window.setTimeout(() => setAt(-1), i * 900 + 750),
    ]);
  };
  const s = symbols[at];
  return (
    <div className="musicbox">
      <div className="emblem" aria-live="assertive">
        {s ? <><b>{SYMBOL_GLYPH[s]}</b><small>{at + 1}. {s}</small></> : <small>The box is still.</small>}
      </div>
      <button className="primary" onClick={play}>Wind and play</button>
    </div>
  );
}

/** Torn letter: tap two strips to swap them until the message reads in order. */
export function TornLetter({ seed, text, onAssembled }: { seed: string; text: string; onAssembled: () => void }) {
  const words = text.split(' ');
  const size = Math.ceil(words.length / 4);
  const strips = [0, 1, 2, 3].map((i) => words.slice(i * size, (i + 1) * size).join(' '));
  const [order, setOrder] = useState<number[]>(() => {
    const o = createRng(seed).shuffle([0, 1, 2, 3]);
    return o.every((v, i) => v === i) ? [1, 0, 3, 2] : o;
  });
  const [picked, setPicked] = useState<number | null>(null);
  const tap = (i: number) => {
    sfx.click();
    if (picked === null) return setPicked(i);
    const next = [...order];
    [next[picked], next[i]] = [next[i]!, next[picked]!];
    setOrder(next);
    setPicked(null);
    if (next.every((v, j) => v === j)) { sfx.take(); onAssembled(); }
  };
  return (
    <div className="strips">
      <p>Tap two strips to swap them.</p>
      {order.map((v, i) => <button key={v} aria-pressed={picked === i} onClick={() => tap(i)}>{strips[v]}</button>)}
    </div>
  );
}
