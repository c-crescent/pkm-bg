/** The cards a card's text names, which the popup shows beside it. */
import { describe, expect, it } from 'vitest';
import { CARDS, ITEMS, TRAINERS, card, item } from '../src/core/data';
import { cardRefs } from '../src/ui/refs';

const names = (text: string, skip: string[] = []) => cardRefs(text, skip).map(r => `${r.name} (${r.kind})`);

describe('cardRefs', () => {
  it('finds the Pokémon a card summons, and the items it gets, plural or not', () => {
    expect(names(card('Houndoom').text)).toEqual(['Zubat (card)']);
    expect(names(card('Snorlax').text)).toEqual(['Poké Doll (item)']);
    expect(names('get 2 Jungle Healings.')).toEqual(['Jungle Healing (item)']);
  });
  it('takes the longest name', () => {
    expect(names(card('Hoopa').text)).toEqual(['Alolan Rattata (card)']);
    expect(names(item('Weather Ball').text)).toEqual(['Deerling (Summer Form) (card)', 'Deerling (Winter Form) (card)']);
    expect(names('Choose One: Gem Day.')).toEqual(['Gem Day (item)']);
  });
  it('names each card once, in reading order, and leaves out the card itself', () => {
    expect(names('Get a Pearl, then a Honey, then a Pearl.')).toEqual(['Pearl (item)', 'Honey (item)']);
    expect(names(card('Beedrill').text, ['Beedrill'])).toEqual(['Kakuna (card)']);
    expect(names('Summon a Kakuna.', ['Kakuna'])).toEqual([]);
  });
  it('finds no names inside other words', () => {
    expect(names('Your Pokémon gain +1/+1. Discover a Badge 4 Pokémon.')).toEqual([]);
  });
  it('finds Ogerpon in Gardenia\'s skill', () => {
    expect(names(TRAINERS.find(t => t.name === 'Gardenia')!.text)).toContain('Ogerpon (card)');
  });
  it('knows every card and item by name', () => {
    for (const c of CARDS) expect(names(`get a ${c.name}.`)).toEqual([`${c.name} (card)`]);
    for (const i of ITEMS) expect(names(`get a ${i.name}.`)).toEqual([`${i.name} (item)`]);
  });
});
