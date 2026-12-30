import type { Evidence, Lock, Scenario, Thing } from './types';

export interface Report { ok: boolean; errors: string[]; order: string[] }

/**
 * Plays the scenario the way an exhaustive player would, using only information reachable at each
 * step, and re-derives every lock answer from clue evidence. Anything unreachable is an error.
 */
export function validate(s: Scenario): Report {
  const errors: string[] = [];
  const order: string[] = [];
  const items = new Set<string>();
  const clues = new Map<string, Evidence | undefined>();
  const open = new Set<string>();

  const occupied = new Set<string>();
  for (const t of s.things) {
    const key = `${t.wall}:${t.slot}`;
    if (occupied.has(key)) errors.push(`Two objects share slot ${key}`);
    occupied.add(key);
    if (t.wall < 0 || t.wall > 3 || t.slot < 0 || t.slot > 2) errors.push(`${t.id} is outside the room`);
  }

  let progressed = true;
  const learn = (id: string, ev?: Evidence) => { if (!clues.has(id)) { clues.set(id, ev); progressed = true; } };
  const take = (id: string) => {
    if (!s.items[id]) errors.push(`Unknown item ${id}`);
    if (!items.has(id)) { items.add(id); progressed = true; }
  };

  while (progressed) {
    progressed = false;
    for (const t of s.things) {
      if (t.clue) learn(t.clue.id, t.clue.evidence);
      if (t.hidden && items.has(t.hidden.item)) learn(t.hidden.clue.id, t.hidden.clue.evidence);
      if (!t.lock) { t.gives?.forEach(take); continue; }
      if (open.has(t.id)) continue;
      if (!(t.needsClues ?? []).every((c) => clues.has(c))) continue;
      if (t.lock.kind === 'key' && !items.has(t.lock.item)) continue;
      // The finale also requires every testimony to be in hand.
      if (t.lock.kind === 'accuse' && ![0, 1, 2].every((i) => items.has(`testimony${i}`))) continue;
      if (!solvable(s, t, t.lock, clues, items)) { errors.push(`Clues do not determine the answer for ${t.id}`); }
      open.add(t.id);
      order.push(t.id);
      t.gives?.forEach(take);
      progressed = true;
    }
    for (const r of s.recipes) if (items.has(r.a) && items.has(r.b)) take(r.result);
  }

  for (const t of s.things) if (t.lock && !open.has(t.id)) errors.push(`${t.id} can never be opened`);
  for (const id of Object.keys(s.items)) if (!items.has(id)) errors.push(`${id} can never be obtained`);
  for (const p of s.puzzles) if (!open.has(p.thingId)) errors.push(`Puzzle ${p.id} is unsolvable`);
  return { ok: errors.length === 0, errors, order };
}

function solvable(s: Scenario, t: Thing, lock: Lock, clues: Map<string, Evidence | undefined>, items: Set<string>): boolean {
  if (lock.kind === 'key') return true;
  const evidence = (t.needsClues ?? []).map((c) => clues.get(c)).filter((e): e is Evidence => !!e);
  const same = (a: unknown) => JSON.stringify(a) === JSON.stringify(lock.answer);
  return evidence.some((e) => {
    switch (e.kind) {
      case 'counts': {
        const total = (k: string) => s.decor.reduce((n, wall) => n + (wall[k] ?? 0), 0);
        return same(e.order.map(total).join(''));
      }
      case 'caesar':
        return same([...e.cipher].map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 - e.shift + 26) % 26) + 65)).join(''));
      case 'steps': return same(e.steps.map((step) => e.legend[step]));
      case 'melody': return same(e.symbols);
      case 'dial': return same(e.values);
      case 'timeline': return same(Object.keys(e.minutes).sort((a, b) => e.minutes[a]! - e.minutes[b]!));
      case 'hiddenDigits': return same(e.digits);
      case 'suspects': {
        const docs = [...items].map((i) => s.items[i]?.document ?? '').join(' ').toLowerCase();
        const matches = e.suspects.filter((p) =>
          docs.includes(`${p.traits.mask} mask`) && docs.includes(`${p.traits.glove} gloves`) && docs.includes(p.traits.flower));
        return matches.length === 1 && same(matches[0]!.id);
      }
      default: return false;
    }
  });
}
