import { lazy, Suspense, useEffect, useState } from 'react';
import { sfx } from '../audio/audio';
import { availablePuzzles, hintsUsed, HINT_LIMIT, isCorrect, type Action, type GameState } from '../engine/game';
import type { Scenario, Thing } from '../engine/types';
import type { Prefs } from '../storage/save';
import { MusicBox, TornLetter } from './Clues';
import { LockPanel } from './Locks';
import { Modal } from './Modal';
import { Room, wallName } from './Room';

const Scene3D = lazy(() => import('./Scene3D'));

export const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const ICONS = { letter: '✉', key: '⚷', lens: '◍', lamp: '♜', uvlamp: '✺', gem: '◆', card: '▤' };

type Panel = null | { kind: 'thing'; id: string } | { kind: 'item'; id: string } | { kind: 'notebook' } | { kind: 'hints' } | { kind: 'pause' };

export function Play({ scenario, game, prefs, dispatch, onQuit, onSettings }:
  { scenario: Scenario; game: GameState; prefs: Prefs; dispatch: (a: Action) => void; onQuit: () => void; onSettings: () => void }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const paused = panel?.kind === 'pause';
  const [no3d, setNo3d] = useState(false);
  const simple = prefs.simpleGraphics || no3d;
  const { timer, limitMinutes } = game.settings;

  useEffect(() => {
    if (paused) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      if (!document.hidden) dispatch({ type: 'tick', ms: now - last });
      last = now;
    }, 500);
    return () => clearInterval(id);
  }, [paused, dispatch]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (panel || (e.target as HTMLElement).closest('.modal, .scrim')) return;
      if (e.key === 'ArrowLeft') dispatch({ type: 'turn', by: -1 });
      if (e.key === 'ArrowRight') dispatch({ type: 'turn', by: 1 });
      if (e.key === 'Escape') setPanel({ kind: 'pause' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, dispatch]);

  const opened3d = [...game.opened, ...game.collected];
  const held = selected && game.inventory.includes(selected) ? selected : null;
  const examine = (t: Thing) => {
    sfx.click();
    // The torn letter only counts as read once reassembled.
    if (t.clue?.evidence?.kind !== 'dial') {
      const fresh = !game.collected.includes(t.id) && !t.lock && t.gives;
      dispatch({ type: 'examine', thing: t.id, withItem: held ?? undefined });
      if (fresh) sfx.take();
    }
    setPanel({ kind: 'thing', id: t.id });
  };
  const thing = panel?.kind === 'thing' ? scenario.things.find((t) => t.id === panel.id) : undefined;
  const item = panel?.kind === 'item' ? scenario.items[panel.id] : undefined;
  const solved = scenario.puzzles.filter((p) => game.opened.includes(p.thingId)).length;

  const combine = (other: string) => {
    if (!held) return;
    const recipe = scenario.recipes.find((r) => [r.a, r.b].includes(held) && [r.a, r.b].includes(other) && held !== other);
    if (!recipe) return;
    dispatch({ type: 'combine', a: held, b: other });
    sfx.take();
    setSelected(recipe.result);
    setPanel({ kind: 'item', id: recipe.result });
  };

  const clues = [
    ...scenario.things.flatMap((t) => [t.clue, t.hidden?.clue]).filter((c) => c && game.seenClues.includes(c.id)),
    ...game.inventory.map((i) => scenario.items[i]!).filter((i) => i.document).map((i) => ({ id: i.id, title: i.name, text: i.document! })),
  ];

  return (
    <main className="play">
      <header className="hud">
        <div><strong>{scenario.story.title}</strong><span>{wallName(game.wall)} · {solved}/{scenario.puzzles.length} solved</span></div>
        {timer !== 'untimed' && (
          <time aria-label="Timer">{clock(timer === 'countdown' ? limitMinutes * 60_000 - game.elapsedMs + 999 : game.elapsedMs)}</time>
        )}
        <nav>
          <button onClick={() => setPanel({ kind: 'notebook' })}>Notebook</button>
          {game.settings.hints !== 'none' && <button onClick={() => setPanel({ kind: 'hints' })}>Hints</button>}
          <button onClick={() => setPanel({ kind: 'pause' })}>Pause</button>
        </nav>
      </header>

      <div className="stage">
        <button className="turn" aria-label="Turn left" onClick={() => dispatch({ type: 'turn', by: -1 })}>‹</button>
        <div className={`view${paused ? ' hidden' : ''}`}>
          {simple ? <Room scenario={scenario} wall={game.wall} opened={game.opened} highlight={prefs.highlight} onSelect={examine} /> : (
            <Suspense fallback={<p className="loading">Lighting the candles…</p>}>
              <Scene3D scenario={scenario} wall={game.wall} opened={opened3d} highlight={prefs.highlight} calm={prefs.reducedMotion} onSelect={examine} onFail={() => setNo3d(true)} />
            </Suspense>
          )}
        </div>
        <button className="turn" aria-label="Turn right" onClick={() => dispatch({ type: 'turn', by: 1 })}>›</button>
      </div>

      <footer className="inventory" aria-label="Inventory">
        {game.inventory.length === 0 && <span>Your pockets are empty.</span>}
        {game.inventory.map((id) => {
          const it = scenario.items[id]!;
          return (
            <button key={id} aria-pressed={held === id} onClick={() => {
              sfx.click();
              if (held && held !== id && scenario.recipes.some((r) => [r.a, r.b].includes(held) && [r.a, r.b].includes(id))) return combine(id);
              setSelected(held === id ? null : id);
            }}><b>{ICONS[it.icon]}</b>{it.name}</button>
          );
        })}
        {held && <button className="quiet" onClick={() => setPanel({ kind: 'item', id: held })}>Inspect</button>}
      </footer>

      {thing && (
        <Modal title={thing.name} onClose={() => setPanel(null)}>
          <p>{thing.description}</p>
          {thing.clue?.evidence?.kind === 'melody' ? <MusicBox symbols={thing.clue.evidence.symbols} />
            : thing.clue?.evidence?.kind === 'dial' && !game.seenClues.includes(thing.clue.id)
              ? <TornLetter seed={scenario.seed} text={thing.clue.text} onAssembled={() => dispatch({ type: 'examine', thing: thing.id })} />
              : thing.clue && <blockquote>{thing.clue.text}</blockquote>}
          {thing.hidden && game.seenClues.includes(thing.hidden.clue.id) && <blockquote className="uv">{thing.hidden.clue.text}</blockquote>}
          {!thing.lock && thing.gives && <p className="note">You take: {thing.gives.map((i) => scenario.items[i]!.name).join(', ')}.</p>}
          {thing.lock && game.opened.includes(thing.id) && (
            <p className="note">{thing.openedText} {thing.gives && `You found: ${thing.gives.map((i) => scenario.items[i]!.name).join(', ')}.`}</p>
          )}
          {thing.lock && !game.opened.includes(thing.id) && (
            <>
              <p className="prompt">{thing.lockPrompt}</p>
              {thing.lock.kind === 'key' ? (
                held === thing.lock.item
                  ? <button className="primary" onClick={() => { sfx.open(); dispatch({ type: 'attempt', thing: thing.id, answer: held }); }}>Use {scenario.items[held]!.name}</button>
                  : <p className="note">{held ? 'That does not fit.' : 'Select a key in your inventory first.'}</p>
              ) : thing.lock.kind === 'accuse' && ![0, 1, 2].every((i) => game.inventory.includes(`testimony${i}`)) ? (
                <p className="note">You need all three witness statements before naming anyone.</p>
              ) : (
                <LockPanel lock={thing.lock} onSubmit={(answer) => {
                  const ok = isCorrect(thing.lock!, answer, game.inventory);
                  dispatch({ type: 'attempt', thing: thing.id, answer });
                  return ok;
                }} />
              )}
            </>
          )}
        </Modal>
      )}

      {item && (
        <Modal title={item.name} onClose={() => setPanel(null)}>
          <div className="relic" aria-hidden="true">{ICONS[item.icon]}</div>
          <p>{item.description}</p>
          {item.document && <blockquote>{item.document}</blockquote>}
          {scenario.recipes.some((r) => [r.a, r.b].includes(item.id)) && <p className="note">This might join with something else. Select one, then select the other.</p>}
        </Modal>
      )}

      {panel?.kind === 'notebook' && (
        <Modal title="Notebook" onClose={() => setPanel(null)} wide>
          {clues.length === 0 && <p>Nothing recorded yet. Examine the room.</p>}
          {clues.map((c) => <section key={c!.id}><h3>{c!.title}</h3><blockquote>{c!.text}</blockquote></section>)}
        </Modal>
      )}

      {panel?.kind === 'hints' && (
        <Modal title="Hints" onClose={() => setPanel(null)}>
          {game.settings.hints === 'limited' && <p className="note">{HINT_LIMIT - hintsUsed(game)} hints remain.</p>}
          {availablePuzzles(scenario, game).map((p) => {
            const level = game.hintLevels[p.id] ?? 0;
            return (
              <section key={p.id}>
                <h3>{p.title}</h3>
                <ol>{p.hints.slice(0, level).map((h) => <li key={h}>{h}</li>)}</ol>
                {level < 4 && (game.settings.hints === 'unlimited' || hintsUsed(game) < HINT_LIMIT) && (
                  <button onClick={() => dispatch({ type: 'hint', puzzle: p.id })}>{['Nudge me', 'Point me to it', 'Explain the method', 'Reveal the answer'][level]}</button>
                )}
              </section>
            );
          })}
        </Modal>
      )}

      {paused && (
        <Modal title="Paused" onClose={() => setPanel(null)}>
          <p>The clock is stopped. Your progress is saved automatically.</p>
          <p className="note">Seed {scenario.seed}</p>
          <div className="row">
            <button className="primary" onClick={() => setPanel(null)}>Resume</button>
            <button onClick={onSettings}>Settings</button>
            <button onClick={onQuit}>Save and quit</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
