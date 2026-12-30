import { describe, expect, it } from 'vitest';
import { generate, MODULES } from '../src/engine/generator';
import { validate } from '../src/engine/validator';
import { availablePuzzles, DEFAULT_SETTINGS, newGame, reduce, type GameState } from '../src/engine/game';
import { parseSave } from '../src/storage/save';
import type { Scenario } from '../src/engine/types';

/** Solve a scenario through the real game reducer, as a player would. */
function play(s: Scenario, takeSecret: boolean): GameState {
  let g = newGame(DEFAULT_SETTINGS);
  for (let round = 0; round < 20 && !g.outcome; round++) {
    for (const t of s.things) {
      g = reduce(s, g, { type: 'examine', thing: t.id, withItem: t.hidden?.item });
      for (const r of s.recipes) g = reduce(s, g, { type: 'combine', a: r.a, b: r.b });
      if (!t.lock || (t.id === s.exitId && round < 3)) continue;
      if (!takeSecret && t.lock.kind === 'key') continue;
      g = reduce(s, g, { type: 'attempt', thing: t.id, answer: t.lock.kind === 'key' ? t.lock.item : t.lock.answer });
    }
  }
  return g;
}

const seeds = Array.from({ length: 5000 }, (_, i) => `TEST${i}`);

describe('generation', () => {
  it('is deterministic for a seed', () => {
    expect(generate('ABCD1234')).toEqual(generate('ABCD1234'));
  });
  it('produces solvable, completable scenarios across 5000 seeds', () => {
    const used = new Set<string>();
    for (const seed of seeds) {
      const s = generate(seed);
      expect(validate(s).errors).toEqual([]);
      expect(s.puzzles.length).toBeGreaterThanOrEqual(3);
      expect(s.puzzles.length).toBeLessThanOrEqual(5);
      s.puzzles.forEach((p) => used.add(p.id));
    }
    expect([...used].sort()).toEqual([...Object.keys(MODULES), 'finale'].sort());
  });
  it('can be played to both endings through the game rules', () => {
    for (const seed of seeds.slice(0, 500)) {
      const s = generate(seed);
      expect(play(s, false).outcome).toBe('escape');
      expect(play(s, true).outcome).toBe('secret');
    }
  });
  it('varies the story and puzzle mix', () => {
    const shapes = new Set(seeds.slice(0, 300).map((x) => generate(x).puzzles.map((p) => p.id).sort().join()));
    expect(shapes.size).toBeGreaterThan(20);
  });
});

describe('validator', () => {
  it('rejects a clue that does not lead to the answer', () => {
    const s = generate('BROKEN01');
    const t = s.things.find((x) => x.lock && x.lock.kind !== 'key' && x.id !== 'door')!;
    t.lock = { ...t.lock!, answer: 'ZZZZ' } as never;
    expect(validate(s).ok).toBe(false);
  });
  it('rejects a key that can never be found', () => {
    const s = generate('BROKEN02');
    s.things.forEach((t) => { t.gives = t.gives?.filter((i) => i !== 'smallkey'); });
    expect(validate(s).ok).toBe(false);
  });
});

describe('rules', () => {
  it('ends the game when a countdown expires', () => {
    const s = generate('TIME0001');
    const g = reduce(s, newGame({ ...DEFAULT_SETTINGS, timer: 'countdown', limitMinutes: 1 }), { type: 'tick', ms: 61_000 });
    expect(g.outcome).toBe('timeout');
  });
  it('does not accept the right name before testimony is found', () => {
    const s = generate('EARLY001');
    const door = s.things.find((t) => t.id === 'door')!;
    const g = reduce(s, newGame(DEFAULT_SETTINGS), { type: 'attempt', thing: 'door', answer: door.lock!.kind === 'accuse' ? door.lock!.answer : '' });
    expect(g.outcome).toBeNull();
  });
  it('limits hints and keeps the finale hint until last', () => {
    const s = generate('HINT0001');
    let g = newGame({ ...DEFAULT_SETTINGS, hints: 'limited' });
    expect(availablePuzzles(s, g).some((p) => p.id === 'finale')).toBe(false);
    for (let i = 0; i < 12; i++) g = reduce(s, g, { type: 'hint', puzzle: s.puzzles[i % s.puzzles.length]!.id });
    expect(Object.values(g.hintLevels).reduce((a, b) => a + b, 0)).toBe(6);
  });
  it('discards corrupted saves', () => {
    expect(parseSave({ saveVersion: 1 })).toBeNull();
    expect(parseSave('garbage')).toBeNull();
    expect(parseSave(null)).toBeNull();
  });
});
