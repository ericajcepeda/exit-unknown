import type { Direction, Trait } from '../engine/types';

export const HOSTS = ['Countess Isolde Vane', 'Lord Ambrose Thorne', 'Madame Celestine Arkwright', 'Baron Lucan Vey'];
export const ARTIFACTS = ['the Nocturne Sapphire', 'the Ashen Crown', 'the Ledger of the Veiled Court', 'the Moonwater Pearl'];
export const GUEST_NAMES = ['Dorian Ashby', 'Vivienne Rook', 'Percival Lyme', 'Marguerite Sable', 'Cassius Wren', 'Ottilie Graves', 'Lysander Holt', 'Seraphine Crane'];
export const ROLES = ['the patron', 'the violinist', 'the art dealer', 'the physician', 'the heiress', 'the archivist', 'the diplomat', 'the illusionist'];
export const MOTIVES = [
  'debts that fall due at dawn',
  'a family claim older than the house itself',
  'a promise made to the Veiled Court',
  'revenge for a name struck from the guest list',
  'a buyer waiting across the river',
  'a secret the host has been paid to keep',
];
export const TRAITS: Record<Trait, { label: string; values: string[] }> = {
  mask: { label: 'mask', values: ['raven', 'gilded', 'porcelain', 'lace'] },
  glove: { label: 'gloves', values: ['ivory', 'crimson', 'midnight', 'emerald'] },
  flower: { label: 'buttonhole flower', values: ['white rose', 'violet', 'black lily', 'red carnation'] },
};
export const CIPHER_WORDS = ['VEIL', 'MASK', 'OATH', 'DUSK', 'ROOK', 'SWAN', 'MOTH', 'WINE', 'HUSH', 'LYRE'];
export const SYMBOLS = ['moon', 'star', 'key', 'rose', 'eye', 'flame'] as const;
export const SYMBOL_GLYPH: Record<string, string> = { moon: '☾', star: '✦', key: '⚷', rose: '❀', eye: '◉', flame: '♦' };
export const DANCE_STEPS: [string, Direction][] = [['Advance', 'up'], ['Retire', 'down'], ['Glide', 'left'], ['Turn', 'right']];
export const COUNTABLES = ['candles', 'masks', 'roses', 'goblets'] as const;
export const DECOY_NOTES = [
  { title: 'Crumpled invitation', text: '"Arrive after nine. Speak to no one in feathers." The back is stained with wine and tells you nothing more.' },
  { title: 'Seating card', text: 'Table seven, chair three. Someone has drawn a small, very bad swan in the corner.' },
  { title: "Caterer's bill", text: 'Forty bottles of claret, two hundred oysters, one ice sculpture (melted on arrival, disputed).' },
  { title: 'Love letter', text: '"Meet me where the music is loudest, so nobody hears us." Unsigned, and a week old by the date.' },
];
