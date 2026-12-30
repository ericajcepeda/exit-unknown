import type { Lock, Scenario, Thing } from './types';

export type TimerMode = 'countup' | 'countdown' | 'untimed';
export type HintMode = 'unlimited' | 'limited' | 'none';
export interface GameSettings { timer: TimerMode; limitMinutes: number; hints: HintMode }
export const DEFAULT_SETTINGS: GameSettings = { timer: 'countup', limitMinutes: 20, hints: 'unlimited' };
export const HINT_LIMIT = 6;
export const WRONG_ACCUSATION_PENALTY_MS = 60_000;

export interface GameState {
  settings: GameSettings;
  wall: number;
  inventory: string[];
  used: string[]; // items consumed by combining
  collected: string[]; // things whose items were taken
  opened: string[];
  seenClues: string[];
  hintLevels: Record<string, number>;
  elapsedMs: number;
  wrongAccusations: number;
  outcome: null | 'escape' | 'secret' | 'timeout';
}

export const newGame = (settings: GameSettings): GameState => ({
  settings, wall: 0, inventory: [], used: [], collected: [], opened: [], seenClues: [],
  hintLevels: {}, elapsedMs: 0, wrongAccusations: 0, outcome: null,
});

export type Action =
  | { type: 'turn'; by: number }
  | { type: 'examine'; thing: string; withItem?: string }
  | { type: 'attempt'; thing: string; answer: string | string[] | number[] }
  | { type: 'combine'; a: string; b: string }
  | { type: 'hint'; puzzle: string }
  | { type: 'tick'; ms: number };

export function isCorrect(lock: Lock, answer: string | string[] | number[], inventory: string[]): boolean {
  if (lock.kind === 'key') return inventory.includes(lock.item) && answer === lock.item;
  return JSON.stringify(answer) === JSON.stringify(lock.answer);
}

const addAll = (list: string[], more: string[]) => [...list, ...more.filter((m) => !list.includes(m))];
export const hintsUsed = (g: GameState) => Object.values(g.hintLevels).reduce((a, b) => a + b, 0);

/** Pure game rules. Perspective, rendering and (later) networking all sit on top of this. */
export function reduce(s: Scenario, g: GameState, a: Action): GameState {
  if (g.outcome) return g;
  const thing = (id: string): Thing | undefined => s.things.find((t) => t.id === id);
  const timeUp = (ms: number) => g.settings.timer === 'countdown' && ms >= g.settings.limitMinutes * 60_000;
  switch (a.type) {
    case 'turn':
      return { ...g, wall: (g.wall + a.by + 4) % 4 };
    case 'tick': {
      const elapsedMs = g.elapsedMs + a.ms;
      return { ...g, elapsedMs, outcome: timeUp(elapsedMs) ? 'timeout' : null };
    }
    case 'examine': {
      const t = thing(a.thing);
      if (!t) return g;
      let next = g;
      if (t.clue) next = { ...next, seenClues: addAll(next.seenClues, [t.clue.id]) };
      if (t.hidden && a.withItem === t.hidden.item && g.inventory.includes(a.withItem))
        next = { ...next, seenClues: addAll(next.seenClues, [t.hidden.clue.id]) };
      if (!t.lock && t.gives && !g.collected.includes(t.id))
        next = { ...next, collected: [...next.collected, t.id], inventory: addAll(next.inventory, t.gives) };
      return next;
    }
    case 'attempt': {
      const t = thing(a.thing);
      if (!t?.lock || g.opened.includes(t.id)) return g;
      if (!isCorrect(t.lock, a.answer, g.inventory)) {
        if (t.lock.kind !== 'accuse') return g;
        const elapsedMs = g.elapsedMs + WRONG_ACCUSATION_PENALTY_MS;
        return { ...g, elapsedMs, wrongAccusations: g.wrongAccusations + 1, outcome: timeUp(elapsedMs) ? 'timeout' : null };
      }
      // Testimony is required before an accusation counts, so guessing cannot skip the game.
      if (t.lock.kind === 'accuse' && ![0, 1, 2].every((i) => g.inventory.includes(`testimony${i}`))) return g;
      const next = { ...g, opened: [...g.opened, t.id], inventory: addAll(g.inventory, t.gives ?? []) };
      if (t.id === s.exitId) next.outcome = g.inventory.includes(s.secretItem) ? 'secret' : 'escape';
      return next;
    }
    case 'combine': {
      const r = s.recipes.find((x) => (x.a === a.a && x.b === a.b) || (x.a === a.b && x.b === a.a));
      if (!r || !g.inventory.includes(r.a) || !g.inventory.includes(r.b)) return g;
      return { ...g, used: [...g.used, r.a, r.b], inventory: [...g.inventory.filter((i) => i !== r.a && i !== r.b), r.result] };
    }
    case 'hint': {
      const level = g.hintLevels[a.puzzle] ?? 0;
      if (g.settings.hints === 'none' || level >= 4) return g;
      if (g.settings.hints === 'limited' && hintsUsed(g) >= HINT_LIMIT) return g;
      return { ...g, hintLevels: { ...g.hintLevels, [a.puzzle]: level + 1 } };
    }
  }
}

/** Unsolved puzzles the player can work on now; the finale only once testimony is in hand. */
export function availablePuzzles(s: Scenario, g: GameState) {
  const open = s.puzzles.filter((p) => !g.opened.includes(p.thingId));
  const rest = open.filter((p) => p.id !== 'finale');
  return rest.length ? rest : open;
}

export function score(s: Scenario, g: GameState) {
  if (g.outcome === 'timeout' || !g.outcome) return { total: 0, lines: [['Did not escape', 0] as const] };
  const minutes = Math.floor(g.elapsedMs / 60_000);
  const lines: (readonly [string, number])[] = [
    ['Escape', 1000],
    ['Puzzles solved', s.puzzles.filter((p) => g.opened.includes(p.thingId)).length * 150],
    ['Secret recovered', g.outcome === 'secret' ? 400 : 0],
    ['Time bonus', g.settings.timer === 'untimed' ? 0 : Math.max(0, 20 - minutes) * 25],
    ['Hints used', -hintsUsed(g) * 75],
    ['Wrong accusations', -g.wrongAccusations * 100],
  ];
  return { total: Math.max(0, lines.reduce((n, [, v]) => n + v, 0)), lines };
}
