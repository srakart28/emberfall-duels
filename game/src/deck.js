// Deck recipes: how each archetype and each ladder duelist builds a
// 24-card deck from the pool, plus the shuffle and draw plumbing.

import { cardsOfSuit, CARDS } from './cards.js';
import { SUIT_ORDER } from './config.js';

// A seeded PRNG so duels can be replayed and tests stay deterministic.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Splash picks: the three off-suit cards each archetype borrows, one copy
// each twice over, so Resonance still mostly comes from the home suit.
const SPLASH = {
  ember: ['dust-devil', 'gust', 'sky-dancer'],
  tide: ['sproutling', 'barkskin', 'bramble-pup'],
  thorn: ['puddle-sprite', 'healing-rain', 'mistcaller'],
  gale: ['cinder-imp', 'kindling-bolt', 'ash-hound'],
};

export function buildDeck(archetypeId) {
  if (archetypeId === 'prism') {
    // Three signature cards per suit, two copies each: 24 cards, every
    // Resonance on the table.
    const picks = {
      ember: ['ash-hound', 'magma-brute', 'kindling-bolt'],
      tide: ['mistcaller', 'coral-guardian', 'deep-insight'],
      thorn: ['thornback-boar', 'grove-warden', 'overgrowth'],
      gale: ['sky-dancer', 'crosswind-rogue', 'gust'],
    };
    const deck = [];
    for (const suit of SUIT_ORDER) for (const id of picks[suit]) deck.push(id, id);
    return deck;
  }
  const deck = [];
  for (const card of cardsOfSuit(archetypeId)) deck.push(card.id, card.id); // 18
  for (const id of SPLASH[archetypeId]) deck.push(id, id); // +6 = 24
  return deck;
}

// Ladder duelists play their suit straight; the Hollow Dealer plays a
// sharpened prism deck with extra copies of the finishers.
export function buildOpponentDeck(duelist) {
  if (duelist.suit !== 'prism') return buildDeck(duelist.suit);
  const deck = buildDeck('prism');
  const sharpen = ['furnace-heart', 'mother-of-tides', 'oldest-tree', 'tempest-voice'];
  for (let i = 0; i < sharpen.length; i++) deck[i] = sharpen[i];
  return deck;
}

export function deckCurve(deckIds) {
  const curve = {};
  for (const id of deckIds) {
    const cost = CARDS.find((c) => c.id === id).cost;
    curve[cost] = (curve[cost] || 0) + 1;
  }
  return curve;
}
