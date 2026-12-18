// The rules engine: turns, playing cards, combat, Resonance, death.
// Pure logic — every visible consequence is also pushed to state.events
// so the UI can animate exactly what the rules decided.

import { RULES, SUITS } from './config.js';
import { CARD_BY_ID, targetKind } from './cards.js';
import { uid, otherSide, findMinion } from './state.js';

function emit(state, event) { state.events.push(event); }
function log(state, line) { state.log.push(line); if (state.log.length > 40) state.log.shift(); }

export function startTurn(state, sideName) {
  const side = state[sideName];
  side.maxEmbers = Math.min(RULES.maxEmbers, side.maxEmbers + 1);
  side.embers = side.maxEmbers;
  side.playedSuits = {};
  side.resonanceDone = [];
  for (const m of side.board) {
    m.sick = false;
    m.attacked = false;
    if (m.stunned) { m.stunned = false; m.attacked = true; }
  }
  emit(state, { type: 'turn', side: sideName, round: state.round });
  drawCard(state, sideName);
}

export function drawCard(state, sideName) {
  const side = state[sideName];
  const cardId = side.deck.pop();
  if (!cardId) {
    side.fatigue += 1;
    log(state, `${side.name} is out of cards — fatigue ${side.fatigue}!`);
    damageHero(state, sideName, side.fatigue, 'fatigue');
    return null;
  }
  if (side.hand.length >= RULES.handLimit) {
    log(state, `${side.name}'s hand is full — ${CARD_BY_ID[cardId].name} burns away.`);
    emit(state, { type: 'burn', side: sideName, cardId });
    return null;
  }
  const card = { uid: uid(), cardId };
  side.hand.push(card);
  emit(state, { type: 'draw', side: sideName, uid: card.uid, cardId });
  return card;
}

export function canPlay(state, sideName, handIndex) {
  if (state.phase !== 'play' || state.active !== sideName) return false;
  const side = state[sideName];
  const held = side.hand[handIndex];
  if (!held) return false;
  const card = CARD_BY_ID[held.cardId];
  if (card.cost > side.embers) return false;
  if (card.kind === 'minion' && side.board.length >= RULES.boardLimit) return false;
  const need = targetKind(card);
  if (need === 'friendly_minion' && side.board.length === 0) return false;
  if (need === 'enemy_minion' && state[otherSide(sideName)].board.length === 0) return false;
  return true;
}

// target: {side, uid} for a minion, {side, hero:true} for a duelist, or null.
export function playCard(state, sideName, handIndex, target = null) {
  if (!canPlay(state, sideName, handIndex)) return false;
  const side = state[sideName];
  const [held] = side.hand.splice(handIndex, 1);
  const card = CARD_BY_ID[held.cardId];
  side.embers -= card.cost;
  side.stats.played += 1;
  emit(state, { type: 'play', side: sideName, uid: held.uid, cardId: card.id, target });
  log(state, `${side.name} plays ${card.name}.`);

  if (card.kind === 'minion') {
    const minion = {
      uid: uid(), cardId: card.id, suit: card.suit,
      attack: card.attack, health: card.health, maxHealth: card.health,
      keywords: [...card.keywords], spark: card.spark || 0,
      sick: !card.keywords.includes('swift'), attacked: false, stunned: false,
      wardUp: card.keywords.includes('ward'),
    };
    side.board.push(minion);
    emit(state, { type: 'summon', side: sideName, uid: minion.uid, cardId: card.id });
    if (card.battlecry) applyEffect(state, sideName, card.battlecry, target, card);
  } else {
    applyEffect(state, sideName, card.effect, target, card);
  }

  sweepDeaths(state);
  checkGameOver(state);
  maybeResonance(state, sideName, card.suit);
  sweepDeaths(state);
  checkGameOver(state);
  return true;
}

function applyEffect(state, sideName, effect, target, sourceCard) {
  const side = state[sideName];
  const foeName = otherSide(sideName);
  const foe = state[foeName];
  switch (effect.kind) {
    case 'damage_any':
      if (target?.hero) damageHero(state, target.side, effect.amount, sourceCard.id);
      else if (target) damageMinion(state, target.side, target.uid, effect.amount);
      if (effect.draw) for (let i = 0; i < effect.draw; i++) drawCard(state, sideName);
      break;
    case 'damage_all_enemy':
      for (const m of [...foe.board]) damageMinion(state, foeName, m.uid, effect.amount);
      break;
    case 'damage_all':
      for (const m of [...side.board]) damageMinion(state, sideName, m.uid, effect.amount);
      for (const m of [...foe.board]) damageMinion(state, foeName, m.uid, effect.amount);
      break;
    case 'heal_hero': healHero(state, sideName, effect.amount); break;
    case 'draw': for (let i = 0; i < effect.amount; i++) drawCard(state, sideName); break;
    case 'buff': {
      const m = target && findMinion(state, sideName, target.uid);
      if (m) {
        m.attack += effect.attack; m.health += effect.health; m.maxHealth += effect.health;
        if (effect.guard && !m.keywords.includes('guard')) m.keywords.push('guard');
        if (effect.ready) { m.sick = false; m.attacked = false; }
        emit(state, { type: 'buff', side: sideName, uid: m.uid, attack: effect.attack, health: effect.health });
      }
      break;
    }
    case 'buff_all':
      for (const m of side.board) {
        m.attack += effect.attack; m.health += effect.health; m.maxHealth += effect.health;
        emit(state, { type: 'buff', side: sideName, uid: m.uid, attack: effect.attack, health: effect.health });
      }
      break;
    case 'bounce': {
      const idx = foe.board.findIndex((m) => m.uid === target?.uid);
      if (idx >= 0) {
        const [m] = foe.board.splice(idx, 1);
        if (foe.hand.length < RULES.handLimit) foe.hand.push({ uid: uid(), cardId: m.cardId });
        emit(state, { type: 'bounce', side: foeName, uid: m.uid, cardId: m.cardId });
        log(state, `${CARD_BY_ID[m.cardId].name} is swept back to hand.`);
      }
      break;
    }
    case 'stun': {
      const m = target && findMinion(state, foeName, target.uid);
      if (m) {
        m.stunned = true;
        emit(state, { type: 'stun', side: foeName, uid: m.uid });
        damageMinion(state, foeName, m.uid, effect.amount);
      }
      break;
    }
  }
}

// Resonance: the second card of a suit in one turn triggers that suit's
// bonus, once per suit per turn. This is the combo heart of the game.
function maybeResonance(state, sideName, suit) {
  const side = state[sideName];
  side.playedSuits[suit] = (side.playedSuits[suit] || 0) + 1;
  if (side.playedSuits[suit] < 2 || side.resonanceDone.includes(suit)) return;
  side.resonanceDone.push(suit);
  side.stats.resonances += 1;
  emit(state, { type: 'resonance', side: sideName, suit });
  log(state, `${SUITS[suit].name} Resonance — ${SUITS[suit].resonance}!`);
  const foeName = otherSide(sideName);
  switch (suit) {
    case 'ember': damageHero(state, foeName, 2, 'resonance'); break;
    case 'tide': drawCard(state, sideName); break;
    case 'thorn':
      for (const m of side.board) {
        m.attack += 1; m.health += 1; m.maxHealth += 1;
        emit(state, { type: 'buff', side: sideName, uid: m.uid, attack: 1, health: 1 });
      }
      break;
    case 'gale': {
      // Ready the strongest minion that already attacked; else un-sick one.
      const spent = side.board.filter((m) => m.attacked)
        .sort((a, b) => b.attack - a.attack)[0];
      const ready = spent || side.board.find((m) => m.sick);
      if (ready) { ready.sick = false; ready.attacked = false; }
      break;
    }
  }
}

export function canAttack(state, sideName, minionUid) {
  if (state.phase !== 'play' || state.active !== sideName) return false;
  const m = findMinion(state, sideName, minionUid);
  return !!m && !m.sick && !m.attacked && !m.stunned && m.attack > 0;
}

// Legal targets for an attacker: Guards first, otherwise anything.
export function legalTargets(state, sideName) {
  const foeName = otherSide(sideName);
  const foe = state[foeName];
  const guards = foe.board.filter((m) => m.keywords.includes('guard'));
  if (guards.length) return guards.map((m) => ({ side: foeName, uid: m.uid }));
  return [
    { side: foeName, hero: true },
    ...foe.board.map((m) => ({ side: foeName, uid: m.uid })),
  ];
}

export function attack(state, sideName, attackerUid, target) {
  if (!canAttack(state, sideName, attackerUid)) return false;
  const legal = legalTargets(state, sideName);
  const ok = legal.some((t) => t.side === target.side
    && (t.hero ? target.hero : t.uid === target.uid));
  if (!ok) return false;
  const attacker = findMinion(state, sideName, attackerUid);
  attacker.attacked = true;
  emit(state, { type: 'attack', side: sideName, uid: attackerUid, target });
  const attackerName = CARD_BY_ID[attacker.cardId].name;

  if (target.hero) {
    log(state, `${attackerName} strikes ${state[target.side].name} for ${attacker.attack}!`);
    damageHero(state, target.side, attacker.attack, attacker.cardId);
    if (attacker.keywords.includes('leech')) healHero(state, sideName, attacker.attack);
  } else {
    const defender = findMinion(state, target.side, target.uid);
    log(state, `${attackerName} attacks ${CARD_BY_ID[defender.cardId].name}.`);
    const dealt = damageMinion(state, target.side, defender.uid, attacker.attack);
    if (attacker.keywords.includes('leech') && dealt > 0) healHero(state, sideName, dealt);
    damageMinion(state, sideName, attacker.uid, defender.attack);
  }
  sweepDeaths(state);
  checkGameOver(state);
  return true;
}

export function damageHero(state, sideName, amount, source) {
  if (amount <= 0 || state.phase !== 'play') return;
  const side = state[sideName];
  side.life -= amount;
  state[otherSide(sideName)].stats.damageDealt += amount;
  emit(state, { type: 'hero_damage', side: sideName, amount, source, life: side.life });
}

export function healHero(state, sideName, amount) {
  const side = state[sideName];
  const healed = Math.min(amount, side.maxLife - side.life);
  if (healed <= 0) return;
  side.life += healed;
  emit(state, { type: 'hero_heal', side: sideName, amount: healed, life: side.life });
}

// Returns the damage that actually landed (Ward eats the first hit).
export function damageMinion(state, sideName, minionUid, amount) {
  const m = findMinion(state, sideName, minionUid);
  if (!m || amount <= 0) return 0;
  if (m.wardUp) {
    m.wardUp = false;
    emit(state, { type: 'ward', side: sideName, uid: m.uid });
    log(state, `${CARD_BY_ID[m.cardId].name}'s Ward shatters, blocking the blow.`);
    return 0;
  }
  m.health -= amount;
  emit(state, { type: 'minion_damage', side: sideName, uid: m.uid, amount, health: m.health });
  return amount;
}

function sweepDeaths(state) {
  for (const sideName of ['player', 'enemy']) {
    const side = state[sideName];
    const dead = side.board.filter((m) => m.health <= 0);
    if (!dead.length) continue;
    side.board = side.board.filter((m) => m.health > 0);
    for (const m of dead) {
      side.stats.minionsLost += 1;
      emit(state, { type: 'death', side: sideName, uid: m.uid, cardId: m.cardId });
      log(state, `${CARD_BY_ID[m.cardId].name} falls.`);
      if (m.spark > 0) {
        log(state, `Its Spark burns ${state[otherSide(sideName)].name} for ${m.spark}.`);
        damageHero(state, otherSide(sideName), m.spark, 'spark');
      }
    }
  }
}

function checkGameOver(state) {
  if (state.phase !== 'play') return;
  const p = state.player.life;
  const e = state.enemy.life;
  if (p > 0 && e > 0) return;
  state.phase = 'over';
  state.winner = p === e ? (state.active === 'player' ? 'enemy' : 'player')
    : (p > e ? 'player' : 'enemy');
  emit(state, { type: 'gameover', winner: state.winner });
  log(state, state.winner === 'player' ? 'Victory!' : 'Defeat.');
}

export function endTurn(state) {
  if (state.phase !== 'play') return;
  const next = otherSide(state.active);
  if (next === 'player') state.round += 1;
  state.active = next;
  startTurn(state, next);
  checkGameOver(state);
}
