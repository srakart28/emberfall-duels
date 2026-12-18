// Duel state: plain cloneable data only (the AI simulates on copies).
// rules.js mutates it; render.js only reads it.

import { RULES } from './config.js';
import { shuffle } from './deck.js';

let nextUid = 1;
export function uid() { return nextUid++; }

function makeSide({ name, suit, life, deckIds, rng }) {
  return {
    name, suit,
    life, maxLife: life,
    embers: 0, maxEmbers: 0,
    deck: shuffle(deckIds, rng),
    hand: [],           // [{uid, cardId}]
    board: [],          // [minion]
    fatigue: 0,
    playedSuits: {},    // suit -> cards played this turn (Resonance)
    resonanceDone: [],  // suits whose Resonance already fired this turn
    stats: { played: 0, resonances: 0, damageDealt: 0, minionsLost: 0 },
  };
}

export function createDuel({ player, enemy, rng }) {
  const state = {
    round: 1,
    active: 'player',
    phase: 'play',
    winner: null,
    player: makeSide({ ...player, rng }),
    enemy: makeSide({ ...enemy, rng }),
    log: [],
    events: [],
  };
  // Opening hands; the second duelist draws one extra as compensation.
  for (let i = 0; i < RULES.openingHand; i++) drawOpening(state.player);
  for (let i = 0; i < RULES.openingHand + 1; i++) drawOpening(state.enemy);
  return state;
}

function drawOpening(side) {
  const cardId = side.deck.pop();
  if (cardId) side.hand.push({ uid: uid(), cardId });
}

export function otherSide(sideName) {
  return sideName === 'player' ? 'enemy' : 'player';
}

export function findMinion(state, sideName, minionUid) {
  return state[sideName].board.find((m) => m.uid === minionUid) || null;
}

// A compact score for the duel so far, shown on the win/loss screens.
export function duelScore(state) {
  const p = state.player;
  const lifeSwing = p.life - state.enemy.life;
  return Math.max(0,
    1000 + lifeSwing * 25 + p.stats.resonances * 60
    + p.stats.damageDealt * 4 - (state.round - 1) * 15);
}
