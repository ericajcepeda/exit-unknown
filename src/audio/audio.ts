/** All sound is synthesised with the Web Audio API, so there are no audio assets to license. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let drone: OscillatorNode[] = [];
let volume = 0.6;

function ensure() {
  if (!ctx) {
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    } catch { return null; }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setVolume(v: number) { volume = v; if (master) master.gain.value = v; }

function tone(freq: number, at: number, length: number, gain: number, type: OscillatorType = 'sine') {
  const c = ensure();
  if (!c || !master) return;
  const o = c.createOscillator(), g = c.createGain();
  const t = c.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + length);
}

export const sfx = {
  click: () => tone(320, 0, 0.07, 0.12, 'triangle'),
  take: () => { tone(660, 0, 0.18, 0.15); tone(990, 0.07, 0.25, 0.1); },
  wrong: () => { tone(110, 0, 0.3, 0.2, 'sawtooth'); tone(104, 0.05, 0.3, 0.15, 'sawtooth'); },
  open: () => { tone(180, 0, 0.12, 0.2, 'square'); [392, 494, 587].forEach((f, i) => tone(f, 0.12 + i * 0.11, 0.6, 0.12)); },
  note: (i: number) => tone([523, 587, 659, 784, 880, 988][i] ?? 523, 0, 0.55, 0.18, 'triangle'),
};

export function setAmbience(on: boolean) {
  if (!on) { drone.forEach((o) => o.stop()); drone = []; return; }
  if (drone.length) return;
  const c = ensure();
  if (!c || !master) return;
  const g = c.createGain();
  g.gain.value = 0.035;
  g.connect(master);
  drone = [55, 82.4, 110.6].map((f) => { const o = c.createOscillator(); o.frequency.value = f; o.connect(g); o.start(); return o; });
}
