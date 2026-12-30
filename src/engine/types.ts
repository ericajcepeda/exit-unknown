export type ItemId = string;
export type ThingId = string;

export interface Item {
  id: ItemId;
  name: string;
  description: string;
  /** Readable text, shown when the item is inspected. */
  document?: string;
  icon: IconKind;
}
export type IconKind = 'letter' | 'key' | 'lens' | 'lamp' | 'uvlamp' | 'gem' | 'card';

export type PropKind =
  | 'door' | 'musicbox' | 'case' | 'safe' | 'desk' | 'cabinet' | 'clock' | 'mirror'
  | 'portrait' | 'bookshelf' | 'table' | 'stand' | 'armchair' | 'piano' | 'wardrobe';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type Lock =
  | { kind: 'digits'; answer: string }
  | { kind: 'letters'; answer: string }
  | { kind: 'directions'; answer: Direction[] }
  | { kind: 'dial'; answer: number[] }
  | { kind: 'symbols'; answer: string[] }
  | { kind: 'order'; options: Option[]; answer: string[] }
  | { kind: 'accuse'; options: Option[]; answer: string }
  | { kind: 'key'; item: ItemId };

export interface Option { id: string; label: string }

/**
 * Structured form of the information a clue conveys. The validator re-derives each lock's
 * answer from these, independently of the generator, so a bad clue fails validation.
 */
export type Evidence =
  | { kind: 'counts'; order: string[]; counts: Record<string, number> }
  | { kind: 'caesar'; cipher: string; shift: number }
  | { kind: 'steps'; steps: string[]; legend: Record<string, Direction> }
  | { kind: 'melody'; symbols: string[] }
  | { kind: 'dial'; values: number[] }
  | { kind: 'timeline'; minutes: Record<string, number> }
  | { kind: 'hiddenDigits'; digits: string }
  | { kind: 'suspects'; suspects: Suspect[] }
  | { kind: 'trait'; trait: Trait; value: string };

export type Trait = 'mask' | 'glove' | 'flower';
export interface Suspect { id: string; name: string; role: string; motive: string; traits: Record<Trait, string> }

export interface Clue { id: string; title: string; text: string; evidence?: Evidence }

/** A hotspot in the room. */
export interface Thing {
  id: ThingId;
  name: string;
  prop: PropKind;
  wall: number; // 0..3
  slot: number; // 0..2
  description: string;
  /** Readable information found by examining this. */
  clue?: Clue;
  /** Writing only visible when the named item is used on the thing. */
  hidden?: { item: ItemId; clue: Clue };
  lock?: Lock;
  /** Shown above the lock mechanism. */
  lockPrompt?: string;
  /** Clue ids needed to deduce the lock answer (for the validator and hints). */
  needsClues?: string[];
  /** Items obtained: on examining (no lock) or on unlocking. */
  gives?: ItemId[];
  openedText?: string;
}

export interface Recipe { a: ItemId; b: ItemId; result: ItemId }

export interface Puzzle {
  id: string;
  thingId: ThingId;
  title: string;
  hints: [string, string, string, string];
}

export interface Story {
  title: string;
  artifact: string;
  host: string;
  culprit: string;
  opening: string[];
  briefing: string;
  endings: { escape: string; secret: string; timeout: string };
}

export interface Scenario {
  seed: string;
  generatorVersion: number;
  story: Story;
  things: Thing[];
  items: Record<ItemId, Item>;
  recipes: Recipe[];
  puzzles: Puzzle[];
  /** Counted objects decorating each wall, for the tally puzzle. */
  decor: Record<string, number>[];
  exitId: ThingId;
  secretItem: ItemId;
}
