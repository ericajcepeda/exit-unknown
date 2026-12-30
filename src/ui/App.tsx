import { useCallback, useEffect, useMemo, useState } from 'react';
import { setAmbience, setVolume, sfx } from '../audio/audio';
import { DEFAULT_SETTINGS, hintsUsed, newGame, reduce, score, type Action, type GameSettings, type GameState } from '../engine/game';
import { generate } from '../engine/generator';
import { randomSeed } from '../engine/rng';
import type { Scenario } from '../engine/types';
import { clearSave, loadGame, loadPrefs, saveGame, savePrefs, type Prefs } from '../storage/save';
import { Modal } from './Modal';
import { clock, Play } from './Play';

type Screen = 'menu' | 'setup' | 'intro' | 'play' | 'results';
type Run = { scenario: Scenario; game: GameState };

const cleanSeed = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
const linkSeed = () => cleanSeed(new URLSearchParams(window.location.search).get('seed') ?? '');

export default function App() {
  const [screen, setScreen] = useState<Screen>(linkSeed() ? 'setup' : 'menu');
  const [run, setRun] = useState<Run | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [overlay, setOverlay] = useState<null | 'how' | 'settings' | 'credits'>(null);

  useEffect(() => { savePrefs(prefs); setVolume(prefs.volume); }, [prefs]);
  useEffect(() => { setAmbience(prefs.ambience && screen === 'play'); }, [prefs.ambience, screen]);

  useEffect(() => {
    if (!run || screen === 'menu' || screen === 'setup') return;
    if (run.game.outcome) { clearSave(); setScreen('results'); }
    else saveGame(run.scenario.seed, run.game);
  }, [run, screen]);

  const dispatch = useCallback((a: Action) => setRun((r) => (r ? { ...r, game: reduce(r.scenario, r.game, a) } : r)), []);
  const start = (seed: string, settings: GameSettings) => {
    setRun({ scenario: generate(seed), game: newGame(settings) });
    setScreen('intro');
  };
  const resume = () => {
    const save = loadGame();
    if (!save) return;
    setRun({ scenario: generate(save.seed), game: save.state });
    setScreen('play');
  };
  const saved = useMemo(() => (screen === 'menu' ? loadGame() : null), [screen]);

  return (
    <div className={['app', prefs.reducedMotion && 'calm', prefs.largeText && 'large'].filter(Boolean).join(' ')}>
      {screen === 'menu' && (
        <main className="menu">
          <Corridor />
          <div className="menu-panel">
            <h1>Exit Unknown</h1>
            <p className="tagline">Every door tells a different story.</p>
            <nav>
              {saved && <button className="primary" onClick={() => { sfx.click(); resume(); }}>Continue game</button>}
              <button className={saved ? '' : 'primary'} onClick={() => { sfx.click(); setScreen('setup'); }}>Play</button>
              <button onClick={() => setOverlay('how')}>How to play</button>
              <button onClick={() => setOverlay('settings')}>Settings</button>
              <button onClick={() => setOverlay('credits')}>Credits</button>
            </nav>
          </div>
        </main>
      )}
      {screen === 'setup' && <Setup initialSeed={linkSeed()} hasSave={!!loadGame()} onBack={() => setScreen('menu')} onStart={start} />}
      {screen === 'intro' && run && (
        <main className="page story">
          <h1>{run.scenario.story.title}</h1>
          {run.scenario.story.opening.map((p) => <p key={p}>{p}</p>)}
          <p className="note">{run.scenario.story.briefing}</p>
          <button className="primary" onClick={() => { sfx.open(); setScreen('play'); }}>Enter the gallery</button>
        </main>
      )}
      {screen === 'play' && run && (
        <Play scenario={run.scenario} game={run.game} prefs={prefs} dispatch={dispatch}
          onQuit={() => setScreen('menu')} onSettings={() => setOverlay('settings')} />
      )}
      {screen === 'results' && run && (
        <Results run={run} onReplay={() => start(run.scenario.seed, run.game.settings)}
          onNew={() => start(randomSeed(), run.game.settings)} onMenu={() => setScreen('menu')} />
      )}

      {overlay === 'how' && (
        <Modal title="How to play" onClose={() => setOverlay(null)}>
          <ul>
            <li>Turn with the side arrows or your arrow keys. The room has four walls.</li>
            <li>Drag to look around. Zoom with the + and − buttons, a pinch, the scroll wheel or the + and − keys.</li>
            <li>Select any object to examine it. Clues are kept in your notebook.</li>
            <li>Select an inventory item to hold it, then examine an object to use it there.</li>
            <li>To combine two items, select one and then the other.</li>
            <li>Name the thief at the great doors to escape. A wrong name costs a minute.</li>
            <li>One secret is optional, and changes the ending.</li>
          </ul>
        </Modal>
      )}
      {overlay === 'settings' && (
        <Modal title="Settings" onClose={() => setOverlay(null)}>
          <label className="field">Volume
            <input type="range" min="0" max="1" step="0.05" value={prefs.volume} onChange={(e) => setPrefs({ ...prefs, volume: Number(e.target.value) })} />
          </label>
          {([['ambience', 'Ambient sound'], ['highlight', 'Highlight interactive objects'], ['reducedMotion', 'Reduce motion'], ['largeText', 'Larger text'], ['simpleGraphics', 'Simple graphics (no 3D)']] as const).map(([k, label]) => (
            <label className="check" key={k}><input type="checkbox" checked={prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} />{label}</label>
          ))}
        </Modal>
      )}
      {overlay === 'credits' && (
        <Modal title="Credits" onClose={() => setOverlay(null)}>
          <p>Exit Unknown, an original game. All models, textures and artwork are generated by the game’s own code, and all sound is synthesised in the browser.</p>
        </Modal>
      )}
    </div>
  );
}

function Setup({ initialSeed, hasSave, onBack, onStart }:
  { initialSeed: string; hasSave: boolean; onBack: () => void; onStart: (seed: string, s: GameSettings) => void }) {
  const [s, setS] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [seed, setSeed] = useState(initialSeed);
  return (
    <main className="page">
      <h1>Masquerade</h1>
      <p>Beginner · one room · about 10 to 20 minutes</p>
      <label className="field">Timer
        <select value={s.timer} onChange={(e) => setS({ ...s, timer: e.target.value as GameSettings['timer'] })}>
          <option value="countup">Count up</option><option value="countdown">Countdown</option><option value="untimed">Untimed</option>
        </select>
      </label>
      {s.timer === 'countdown' && (
        <label className="field">Time limit
          <select value={s.limitMinutes} onChange={(e) => setS({ ...s, limitMinutes: Number(e.target.value) })}>
            {[10, 15, 20, 30].map((m) => <option key={m} value={m}>{m} minutes</option>)}
          </select>
        </label>
      )}
      <label className="field">Hints
        <select value={s.hints} onChange={(e) => setS({ ...s, hints: e.target.value as GameSettings['hints'] })}>
          <option value="unlimited">Unlimited</option><option value="limited">Limited to six</option><option value="none">None</option>
        </select>
      </label>
      <label className="field">Seed (leave empty for a new scenario)
        <input value={seed} onChange={(e) => setSeed(cleanSeed(e.target.value))} placeholder="Random" />
      </label>
      {hasSave && <p className="note">Starting a new game replaces your saved game.</p>}
      <div className="row">
        <button className="primary" onClick={() => onStart(seed || randomSeed(), s)}>Begin</button>
        <button className="quiet" onClick={onBack}>Back</button>
      </div>
    </main>
  );
}

function Results({ run: { scenario, game }, onReplay, onNew, onMenu }: { run: Run; onReplay: () => void; onNew: () => void; onMenu: () => void }) {
  const [copied, setCopied] = useState('');
  const result = score(scenario, game);
  const link = `${window.location.origin}${window.location.pathname}?seed=${scenario.seed}`;
  const share = async () => {
    try { await navigator.clipboard.writeText(link); setCopied('Link copied.'); }
    catch { setCopied(link); }
  };
  const outcome = game.outcome!;
  return (
    <main className="page story">
      <h1>{outcome === 'timeout' ? 'Time has run out' : outcome === 'secret' ? 'Escaped, with the truth' : 'Escaped'}</h1>
      <p>{scenario.story.endings[outcome]}</p>
      <dl>
        <dt>Theme</dt><dd>Masquerade, Beginner</dd>
        <dt>Time</dt><dd>{clock(game.elapsedMs)}</dd>
        <dt>Puzzles solved</dt><dd>{scenario.puzzles.filter((p) => game.opened.includes(p.thingId)).length} of {scenario.puzzles.length}</dd>
        <dt>Secret found</dt><dd>{game.inventory.includes(scenario.secretItem) ? 'Yes' : 'No'}</dd>
        <dt>Hints used</dt><dd>{hintsUsed(game)}</dd>
        <dt>Seed</dt><dd>{scenario.seed}</dd>
      </dl>
      <table><tbody>
        {result.lines.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
        <tr className="total"><th>Final score</th><td>{result.total}</td></tr>
      </tbody></table>
      <div className="row">
        <button className="primary" onClick={onNew}>New scenario</button>
        <button onClick={onReplay}>Replay this one</button>
        <button onClick={share}>Share challenge</button>
        <button className="quiet" onClick={onMenu}>Main menu</button>
      </div>
      <p role="status" className="note">{copied}</p>
    </main>
  );
}

function Corridor() {
  return (
    <svg className="corridor" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="1000" height="600" fill="#0b0d16" />
      <path d="M0 0L420 210H580L1000 0M0 600L420 390H580L1000 600M420 210V390M580 210V390" stroke="#2a3048" fill="none" />
      {[[40, 140, '#8a6d3b'], [190, 100, '#5c3b7a'], [300, 68, '#2f6d6a']].map(([x, w, c]) => {
        const left = x as number, width = w as number;
        return [left, 1000 - left - width].map((px, side) => (
          <g key={`${left}-${side}`}>
            <rect x={px} y={left * 0.5 + 100} width={width} height={500 - left} fill="#05060a" stroke={c as string} strokeWidth="3" />
            <rect x={side ? px : px + width - 4} y={left * 0.5 + 100} width="4" height={500 - left} fill={c as string} className="flicker" />
          </g>
        ));
      })}
      <path d="M470 390V270Q500 230 530 270V390Z" fill="#1a1622" stroke="#c9a55a" />
      <line x1="500" y1="252" x2="500" y2="390" stroke="#ffd98a" strokeWidth="3" className="flicker" />
    </svg>
  );
}
