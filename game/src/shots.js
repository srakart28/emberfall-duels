// Staged scenes for the entry screenshots (?shot=duel|title|victory|defeat).
// Each is a real game state rendered by the game's own code — boards,
// hands and life totals are set to the richest honest moment of a duel.

import { LADDER } from './config.js';
import { CARD_BY_ID } from './cards.js';
import { buildDeck, buildOpponentDeck, makeRng } from './deck.js';
import { createDuel, uid } from './state.js';
import { readIntent } from './ai.js';

function stagedMinion(cardId, { damage = 0, sick = false, attacked = false, buffAtk = 0, buffHp = 0 } = {}) {
  const card = CARD_BY_ID[cardId];
  return {
    uid: uid(), cardId, suit: card.suit,
    attack: card.attack + buffAtk,
    health: card.health + buffHp - damage,
    maxHealth: card.health + buffHp,
    keywords: [...card.keywords], spark: card.spark || 0,
    sick, attacked, stunned: false,
    wardUp: card.keywords.includes('ward'),
  };
}

function stagedDuel(duelistIndex) {
  const duelist = LADDER[duelistIndex];
  const rng = makeRng(20261218);
  const state = createDuel({
    player: { name: 'You', suit: 'prism', life: 30, deckIds: buildDeck('prism') },
    enemy: { name: duelist.name, suit: duelist.suit, life: duelist.life, deckIds: buildOpponentDeck(duelist) },
    rng,
  });
  return { state, duelist, rng };
}

// The cover: mid-duel against Vex, everything on the table at once.
export function stageDuelShot() {
  const { state, duelist, rng } = stagedDuel(3); // Vex of the Crosswind
  state.round = 7;
  state.active = 'player';
  Object.assign(state.player, {
    life: 21, embers: 5, maxEmbers: 7,
    hand: ['kindling-bolt', 'coral-guardian', 'pyre-phoenix', 'overgrowth', 'gust']
      .map((cardId) => ({ uid: uid(), cardId })),
    board: [
      stagedMinion('magma-brute', { damage: 1 }),
      stagedMinion('thornback-boar', { buffAtk: 1, buffHp: 1 }),
      stagedMinion('sky-dancer', { attacked: true }),
    ],
    playedSuits: { ember: 2, tide: 1 },
    resonanceDone: ['ember'],
  });
  state.player.deck = state.player.deck.slice(0, 11);
  state.player.stats = { played: 11, resonances: 3, damageDealt: 14, minionsLost: 4 };
  Object.assign(state.enemy, {
    life: 16, embers: 0, maxEmbers: 7,
    hand: ['crosswind-rogue', 'cyclone', 'dust-devil', 'second-wind']
      .map((cardId) => ({ uid: uid(), cardId })),
    board: [
      stagedMinion('crosswind-rogue'),
      stagedMinion('storm-herald', { damage: 2 }),
      stagedMinion('zephyr-roc'),
      stagedMinion('bramble-pup', { damage: 1 }),
    ],
  });
  state.enemy.deck = state.enemy.deck.slice(0, 10);
  state.log = [
    'Vex of the Crosswind plays Zephyr Roc.',
    'Magma Brute attacks Storm Herald.',
    'Ember Resonance — deal 2 damage to the enemy duelist!',
    'You play Sky Dancer. Gale Resonance primed…',
  ];
  const intent = readIntent(state, 'enemy', duelist.skill, rng);
  return { state, duelist, intent, selectedAttacker: state.player.board[0].uid };
}

export function stageVictoryShot() {
  const { state, duelist } = stagedDuel(2); // Old Mossback
  state.round = 9;
  state.phase = 'over';
  state.winner = 'player';
  state.player.life = 14;
  state.enemy.life = 0;
  state.player.stats = { played: 16, resonances: 5, damageDealt: 38, minionsLost: 6 };
  return { state, duelist };
}

export function stageDefeatShot() {
  const { state, duelist } = stagedDuel(4); // The Hollow Dealer
  state.round = 11;
  state.phase = 'over';
  state.winner = 'enemy';
  state.player.life = 0;
  state.enemy.life = 9;
  state.player.stats = { played: 19, resonances: 4, damageDealt: 41, minionsLost: 11 };
  return { state, duelist };
}
