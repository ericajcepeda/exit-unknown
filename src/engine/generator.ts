import * as C from '../content/masquerade';
import { createRng, type Rng } from './rng';
import { validate } from './validator';
import type { Clue, Item, ItemId, Puzzle, Recipe, Scenario, Suspect, Thing, Trait } from './types';

/** Bump whenever a change would alter what an existing seed produces. */
export const GENERATOR_VERSION = 1;

type Placed = Omit<Thing, 'wall' | 'slot'>;
interface Module {
  things: Placed[];
  items?: Item[];
  recipes?: Recipe[];
  puzzles: Puzzle[];
}
/** A puzzle module hides `reward` inside its container. */
type ModuleFactory = (rng: Rng, reward: ItemId[]) => Module;

const clue = (id: string, title: string, text: string, evidence?: Clue['evidence']): Clue => ({ id, title, text, evidence });

const hints = (a: string, b: string, c: string, d: string): Puzzle['hints'] => [a, b, c, d];

const tally: ModuleFactory = (rng, reward) => {
  const order = rng.shuffle(C.COUNTABLES);
  const counts = Object.fromEntries(C.COUNTABLES.map((k) => [k, rng.int(2, 9)])) as Record<string, number>;
  const answer = order.map((k) => counts[k]).join('');
  return {
    things: [
      { id: 'plaque', name: 'Engraved plaque', prop: 'stand', description: 'A brass plaque on a slender stand.',
        clue: clue('plaque', "The steward's inventory", `"Count only what stands upon the gilded shelves, and count it in this order: ${order.join(', ')}."`, { kind: 'counts', order, counts }) },
      { id: 'cabinet', name: "Steward's cabinet", prop: 'cabinet', description: 'A tall cabinet with a four-wheel number lock.',
        lock: { kind: 'digits', answer }, lockPrompt: 'Four brass number wheels.', needsClues: ['plaque'], gives: reward,
        openedText: 'The cabinet doors swing wide.' },
    ],
    puzzles: [{ id: 'tally', thingId: 'cabinet', title: "The steward's cabinet", hints: hints(
      'The house likes to show off its collection. Look at the gilded shelf on every wall.',
      'The engraved plaque tells you what to count, and in which order.',
      `Count the ${order.join(', ')} across all four walls. Each total is one wheel.`,
      `The code is ${answer}.`) }],
  };
};

const cipher: ModuleFactory = (rng, reward) => {
  const word = rng.pick(C.CIPHER_WORDS);
  const shift = rng.int(2, 9);
  const enc = [...word].map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift) % 26) + 65)).join('');
  return {
    things: [
      { id: 'clock', name: 'Stopped clock', prop: 'clock', description: 'A longcase clock. Its hands have not moved all night.',
        clue: clue('clock', 'Stopped clock', `The hands rest at exactly ${shift} o'clock. A card tucked in the case reads: "The Court writes in letters that have run ahead by the hour."`) },
      { id: 'desk', name: 'Writing desk', prop: 'desk', description: 'A writing desk with a locked drawer set with four letter wheels.',
        clue: clue('cipher', 'Note pinned to the desk', `"The word that opens me:  ${enc}"`, { kind: 'caesar', cipher: enc, shift }),
        lock: { kind: 'letters', answer: word }, lockPrompt: 'Four letter wheels.', needsClues: ['clock', 'cipher'], gives: reward,
        openedText: 'The drawer slides out.' },
    ],
    puzzles: [{ id: 'cipher', thingId: 'desk', title: 'The coded drawer', hints: hints(
      'The note on the desk is not nonsense. Something in the room tells you how to read it.',
      'The stopped clock shows how far the letters have "run ahead".',
      `Move each letter of ${enc} back ${shift} places in the alphabet.`,
      `The word is ${word}.`) }],
  };
};

const dance: ModuleFactory = (rng, reward) => {
  const legend = Object.fromEntries(C.DANCE_STEPS);
  const steps = Array.from({ length: 5 }, () => rng.pick(C.DANCE_STEPS)[0]);
  const answer = steps.map((s) => legend[s]!);
  return {
    things: [
      { id: 'portrait', name: 'Portrait of the dancers', prop: 'portrait', description: 'A painting of a waltz, with a diagram worked into the floor.',
        clue: clue('legend', 'The painted floor', `The diagram shows: ${C.DANCE_STEPS.map(([s, d]) => `${s} = ${d}`).join(', ')}.`) },
      { id: 'jewelcase', name: 'Jewel case', prop: 'case', description: 'A black lacquer case. A small brass lever can be pushed four ways.',
        clue: clue('dancecard', 'Dance card on the lid', `"The final waltz: ${steps.join(', ')}."`, { kind: 'steps', steps, legend }),
        lock: { kind: 'directions', answer }, lockPrompt: 'A lever that moves up, down, left and right.', needsClues: ['legend', 'dancecard'], gives: reward,
        openedText: 'Something clicks, and the lid lifts.' },
    ],
    puzzles: [{ id: 'dance', thingId: 'jewelcase', title: 'The last waltz', hints: hints(
      'The jewel case moves the way someone once danced.',
      'Read the dance card, then study the floor in the painting.',
      'Translate each step on the card into a direction using the painted diagram.',
      `Push: ${answer.join(', ')}.`) }],
  };
};

const melody: ModuleFactory = (rng, reward) => {
  const symbols = Array.from({ length: 5 }, () => rng.pick(C.SYMBOLS));
  return {
    things: [
      { id: 'musicbox', name: 'Music box', prop: 'musicbox', description: 'A silver music box. As it plays, tiny lit emblems rise one by one.',
        clue: clue('melody', 'The music box tune', 'Play the box and watch the emblems.', { kind: 'melody', symbols }) },
      { id: 'reliquary', name: 'Emblem chest', prop: 'case', description: 'An iron-bound chest with a row of emblem buttons.',
        lock: { kind: 'symbols', answer: symbols }, lockPrompt: 'Press the emblems in order.', needsClues: ['melody'], gives: reward,
        openedText: 'The chest sighs open.' },
    ],
    puzzles: [{ id: 'melody', thingId: 'reliquary', title: 'The emblem chest', hints: hints(
      'Something in this room remembers a sequence.',
      'Play the music box.',
      'Enter the emblems on the chest in the order the music box shows them. Replay it as often as you like.',
      `Press: ${symbols.join(', ')}.`) }],
  };
};

const safe: ModuleFactory = (rng, reward) => {
  const values = rng.shuffle(Array.from({ length: 40 }, (_, i) => i)).slice(0, 3);
  const [a, b, c] = values as [number, number, number];
  return {
    things: [
      { id: 'mirrorStand', name: 'Torn letter', prop: 'table', description: 'A letter torn into strips lies on a card table.',
        clue: clue('torn', 'The reassembled letter', `You piece the strips together: "If you must open it, turn right to ${a}, left to ${b}, and right again to ${c}."`, { kind: 'dial', values }) },
      { id: 'safe', name: 'Wall safe', prop: 'safe', description: 'A safe with a rotating dial marked 0 to 39.',
        lock: { kind: 'dial', answer: values }, lockPrompt: 'Turn right, then left, then right. Set each number.', needsClues: ['torn'], gives: reward,
        openedText: 'The safe door groans open.' },
    ],
    puzzles: [{ id: 'safe', thingId: 'safe', title: 'The wall safe', hints: hints(
      'Someone tried to destroy the instructions, not very thoroughly.',
      'Examine the torn letter and put its strips in order.',
      'Set the dial to each number in the letter, confirming each turn.',
      `Right ${a}, left ${b}, right ${c}.`) }],
  };
};

const timeline: ModuleFactory = (rng, reward) => {
  const events = rng.shuffle([
    { id: 'toast', label: 'The toast is raised' },
    { id: 'lights', label: 'The candles gutter out' },
    { id: 'scream', label: 'A glass shatters' },
    { id: 'door', label: 'The great doors are barred' },
  ]);
  let t = 9 * 60 + rng.int(0, 20);
  const minutes: Record<string, number> = {};
  for (const e of events) { minutes[e.id] = t; t += rng.int(7, 25); }
  const at = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  const report = rng.shuffle(events).map((e) => `• ${at(minutes[e.id]!)}: ${e.label.toLowerCase()}.`).join('\n');
  return {
    things: [
      { id: 'footman', name: "Footman's notebook", prop: 'stand', description: 'A notebook left open on a music stand.',
        clue: clue('notebook', "Footman's notebook", `Jotted as he remembered them, in no order:\n${report}`, { kind: 'timeline', minutes }) },
      { id: 'wardrobe', name: 'Cloak wardrobe', prop: 'wardrobe', description: 'Four sliding brass plates, each engraved with a moment of the evening.',
        lock: { kind: 'order', options: rng.shuffle(events), answer: events.map((e) => e.id) }, lockPrompt: 'Arrange the evening from first to last.', needsClues: ['notebook'], gives: reward,
        openedText: 'The plates lock into place and the wardrobe opens.' },
    ],
    puzzles: [{ id: 'timeline', thingId: 'wardrobe', title: 'The order of the evening', hints: hints(
      'The wardrobe wants to hear the story of tonight, told correctly.',
      "Find the footman's notebook.",
      'Sort the notebook entries by time and set the plates to match.',
      `Order: ${events.map((e) => e.label).join(' → ')}.`) }],
  };
};

/** Two extra steps: assemble a violet lamp, then use it to read hidden writing. */
const violet: ModuleFactory = (rng, reward) => {
  const digits = String(rng.int(100, 999));
  return {
    things: [
      { id: 'lampTable', name: 'Side table', prop: 'table', description: 'A side table holding a dark hand lamp.', gives: ['lamp'] },
      { id: 'maskStand', name: "Conjurer's stand", prop: 'stand', description: 'A stand draped in velvet. A violet glass lens rests on it.', gives: ['lens'] },
      { id: 'mirror', name: 'Clouded mirror', prop: 'mirror', description: 'A tall mirror. Faint smears cross the glass, as if someone wrote on it with a fingertip.',
        hidden: { item: 'uvlamp', clue: clue('mirrorDigits', 'Writing on the mirror', `In violet light, three numerals bloom on the glass: ${digits}.`, { kind: 'hiddenDigits', digits }) } },
      { id: 'coffer', name: 'Small coffer', prop: 'case', description: 'A coffer with three number wheels.',
        lock: { kind: 'digits', answer: digits }, lockPrompt: 'Three number wheels.', needsClues: ['mirrorDigits'], gives: reward,
        openedText: 'The coffer opens.' },
    ],
    items: [
      { id: 'lamp', name: 'Hand lamp', icon: 'lamp', description: 'A working hand lamp with an empty lens ring.' },
      { id: 'lens', name: 'Violet lens', icon: 'lens', description: 'A disc of deep violet glass, sized to fit a lamp.' },
      { id: 'uvlamp', name: 'Violet lamp', icon: 'uvlamp', description: 'Its light reveals what ordinary candles cannot.' },
    ],
    recipes: [{ a: 'lamp', b: 'lens', result: 'uvlamp' }],
    puzzles: [{ id: 'violet', thingId: 'coffer', title: 'The hidden numerals', hints: hints(
      'Some messages in this house are not written for candlelight.',
      'Collect the hand lamp and the violet lens, then look at the clouded mirror.',
      'Combine lamp and lens in your inventory, select the violet lamp, and examine the mirror.',
      `The coffer code is ${digits}.`) }],
  };
};

export const MODULES: Record<string, ModuleFactory> = { tally, cipher, dance, melody, safe, timeline, violet };

function build(seed: string): Scenario {
  const rng = createRng(`v${GENERATOR_VERSION}:${seed}`);
  const artifact = rng.pick(C.ARTIFACTS);
  const host = rng.pick(C.HOSTS);
  const traitKeys = Object.keys(C.TRAITS) as Trait[];

  // Suspects: the culprit, plus one decoy per trait that differs from the culprit in only that trait,
  // so all three testimonies are needed to name a single person.
  const culpritTraits = Object.fromEntries(traitKeys.map((k) => [k, rng.pick(C.TRAITS[k].values)])) as Record<Trait, string>;
  const decoys = traitKeys.map((k) => ({ ...culpritTraits, [k]: rng.pick(C.TRAITS[k].values.filter((v) => v !== culpritTraits[k])) }));
  const names = rng.shuffle(C.GUEST_NAMES).slice(0, 4);
  const roles = rng.shuffle(C.ROLES).slice(0, 4);
  const motives = rng.shuffle(C.MOTIVES).slice(0, 4);
  const suspects: Suspect[] = [culpritTraits, ...decoys].map((traits, i) => ({ id: `s${i}`, name: names[i]!, role: roles[i]!, motive: motives[i]!, traits }));
  const culprit = suspects[0]!;
  const listed = rng.shuffle(suspects);

  // Three puzzle modules, each hiding one piece of testimony.
  const chosen = rng.shuffle(Object.keys(MODULES)).slice(0, 3);
  const testimony: Item[] = rng.shuffle(traitKeys).map((k, i) => ({
    id: `testimony${i}`, icon: 'letter', name: ['Maid’s statement', 'Coachman’s statement', 'Waiter’s statement'][i]!,
    description: 'A witness statement about the person seen near the display case.',
    document: {
      mask: `"The one I saw wore a ${culpritTraits.mask} mask. I am certain of it."`,
      glove: `"Their hands, sir. ${culpritTraits.glove[0]!.toUpperCase() + culpritTraits.glove.slice(1)} gloves, up to the wrist."`,
      flower: `"There was a ${culpritTraits.flower} in the buttonhole. I smelled it as they passed."`,
    }[k],
  }));
  const modules = chosen.map((name, i) => MODULES[name]!(rng, [testimony[i]!.id]));

  // Optional secret: a small key in one module opens a compartment holding the artifact.
  const keyHost = modules[rng.int(0, 2)]!;
  const container = keyHost.things.find((t) => t.id === keyHost.puzzles[0]!.thingId)!;
  container.gives = [...(container.gives ?? []), 'smallkey'];

  const ledger: Thing['clue'] = clue('ledger', 'Guest ledger',
    'Four guests had leave to approach the display:\n' + listed.map((s) =>
      `• ${s.name}, ${s.role}: ${s.traits.mask} mask, ${s.traits.glove} gloves, ${s.traits.flower}. Rumoured motive: ${s.motive}.`).join('\n'),
    { kind: 'suspects', suspects: listed });

  const fixed: Placed[] = [
    { id: 'door', name: 'The great doors', prop: 'door', description: 'Barred from outside. A brass rail holds four name plaques: seat the thief’s name and the doors will answer.',
      lock: { kind: 'accuse', options: listed.map((s) => ({ id: s.id, label: s.name })), answer: culprit.id }, lockPrompt: 'Name the thief.', needsClues: ['ledger'],
      openedText: 'The bar lifts. Cold night air.' },
    { id: 'ledger', name: 'Guest ledger', prop: 'stand', description: 'The evening’s guest ledger on its lectern.', clue: ledger },
    { id: 'loosebook', name: 'Hollow bookshelf', prop: 'bookshelf', description: 'One volume sits proud of the others. Behind it, a tiny keyhole.',
      lock: { kind: 'key', item: 'smallkey' }, lockPrompt: 'A very small keyhole.', gives: ['artifact'], openedText: 'A hidden compartment swings open.' },
  ];

  const decoys2 = rng.shuffle(C.DECOY_NOTES).slice(0, 2);
  const herrings: Placed[] = decoys2.map((d, i) => ({ id: `decoy${i}`, name: d.title, prop: i === 0 ? 'armchair' : 'piano',
    description: i === 0 ? 'An armchair with something left on the seat.' : 'A silent piano with a paper on the lid.',
    clue: clue(`decoy${i}`, d.title, d.text) }));

  // Placement: the door is always centre of the first wall; everything else fills 12 slots.
  const movable = [...fixed.slice(1), ...modules.flatMap((m) => m.things), ...herrings].slice(0, 11);
  const slots = rng.shuffle(Array.from({ length: 12 }, (_, i) => i).filter((i) => i !== 1));
  const things: Thing[] = [{ ...fixed[0]!, wall: 0, slot: 1 }, ...movable.map((t, i) => ({ ...t, wall: Math.floor(slots[i]! / 3), slot: slots[i]! % 3 }))];

  // Counted decorations are spread over the four walls.
  const counting = modules.flatMap((m) => m.things).find((t) => t.clue?.evidence?.kind === 'counts')?.clue?.evidence;
  const totals = counting?.kind === 'counts' ? counting.counts : Object.fromEntries(C.COUNTABLES.map((k) => [k, rng.int(2, 9)]));
  const decor: Record<string, number>[] = [0, 1, 2, 3].map(() => Object.fromEntries(C.COUNTABLES.map((k) => [k, 0])));
  for (const [kind, n] of Object.entries(totals)) for (let i = 0; i < n; i++) decor[rng.int(0, 3)]![kind]!++;

  const items: Item[] = [
    ...testimony,
    ...modules.flatMap((m) => m.items ?? []),
    { id: 'smallkey', name: 'Tiny silver key', icon: 'key', description: 'Too small for any door. Something delicate, then.' },
    { id: 'artifact', name: artifact.replace(/^the /, 'The '), icon: 'gem', description: 'Never stolen at all, only hidden. Someone meant to collect it later.' },
  ];

  const finale: Puzzle = { id: 'finale', thingId: 'door', title: 'Name the thief', hints: hints(
    'The doors will open for the truth. Who was near the display, and what did the staff see?',
    'Compare the witness statements with the guest ledger.',
    'Only one guest matches the mask, the gloves and the flower.',
    `The thief is ${culprit.name}.`) };

  return {
    seed, generatorVersion: GENERATOR_VERSION,
    story: {
      title: `The Vanishing of ${artifact.replace(/^the /, 'the ')}`,
      artifact, host, culprit: culprit.name,
      opening: [
        `${host} promised an evening no guest would forget.`,
        `At the height of the masquerade the candles died. When they were lit again, ${artifact} was gone.`,
        'The doors have been barred. They will stay barred until the thief is named.',
      ],
      briefing: `You are the only guest without a mask to answer for. Gather what the staff saw, identify the thief, and leave the gallery.`,
      endings: {
        escape: `The doors part. ${culprit.name} is taken at the foot of the stairs, still insisting on ${culprit.motive}. But ${artifact} is not on them, and nobody can say where it went.`,
        secret: `You name ${culprit.name} and place ${artifact} in ${host}'s hands. It never left the room. ${host} thanks you a little too quickly, and you notice the Veiled Court's ring.`,
        timeout: `The last candle drowns in its own wax. By morning ${artifact} has left the house, and so has ${culprit.name}.`,
      },
    },
    things, items: Object.fromEntries(items.map((i) => [i.id, i])),
    recipes: modules.flatMap((m) => m.recipes ?? []),
    puzzles: [...modules.flatMap((m) => m.puzzles), finale],
    decor, exitId: 'door', secretItem: 'artifact',
  };
}

/** Generate a scenario, moving to a derived seed in the unlikely event validation fails. */
export function generate(seed: string): Scenario {
  for (let attempt = 0; attempt < 10; attempt++) {
    const scenario = build(attempt ? `${seed}#${attempt}` : seed);
    if (validate(scenario).ok) return { ...scenario, seed };
  }
  throw new Error(`Could not generate a solvable scenario for seed ${seed}`);
}
