import { describe, expect, it } from 'vitest';
import { CARDS, ITEMS } from '../src/core/data';
import { SCENES, SYMBOLS } from '../src/ui/backdrops';

describe('card backdrops', () => {
  it('has a scene for the first type of every Pokémon', () => {
    expect(CARDS.filter(c => !SCENES[c.types[0]]).map(c => c.name)).toEqual([]);
  });
  it('has a symbol for the type of every type item', () => {
    expect(ITEMS.filter(i => i.kind === 'Type' && !SYMBOLS[i.type!]).map(i => i.name)).toEqual([]);
  });
});
