import { GENERATOR_VERSION } from '../engine/generator';
import type { GameState } from '../engine/game';

const SAVE_KEY = 'exit-unknown:save';
const PREF_KEY = 'exit-unknown:prefs';
export const SAVE_VERSION = 1;

export interface Save { saveVersion: number; generatorVersion: number; seed: string; state: GameState; savedAt: number }
export interface Prefs { volume: number; ambience: boolean; reducedMotion: boolean; highlight: boolean; largeText: boolean; simpleGraphics: boolean }
export const DEFAULT_PREFS: Prefs = { volume: 0.6, ambience: true, reducedMotion: false, highlight: false, largeText: false, simpleGraphics: false };

// Storage can be unavailable or full; the game must keep working either way.
const read = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

export function parseSave(raw: unknown): Save | null {
  const s = raw as Save | null;
  const g = s?.state;
  if (!s || s.saveVersion !== SAVE_VERSION || s.generatorVersion !== GENERATOR_VERSION || typeof s.seed !== 'string') return null;
  if (!g || !g.settings || ![g.inventory, g.used, g.collected, g.opened, g.seenClues].every(Array.isArray)) return null;
  if (typeof g.elapsedMs !== 'number' || typeof g.wall !== 'number' || !g.hintLevels) return null;
  return s;
}
export const loadGame = () => parseSave(read(SAVE_KEY));
export const saveGame = (seed: string, state: GameState) =>
  write(SAVE_KEY, { saveVersion: SAVE_VERSION, generatorVersion: GENERATOR_VERSION, seed, state, savedAt: Date.now() } satisfies Save);
export const clearSave = () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } };
export const loadPrefs = (): Prefs => ({ ...DEFAULT_PREFS, ...(read(PREF_KEY) as Partial<Prefs> | null) });
export const savePrefs = (p: Prefs) => write(PREF_KEY, p);
