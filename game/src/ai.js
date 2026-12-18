// The opponent brain: greedy one-step decisions with a skill dial, plus
// the Intent reader that tells the player what is coming next turn so
// every enemy choice can be read and countered.

import { CARD_BY_ID, targetKind } from './cards.js';
import { otherSide } from './state.js';
import {
  canPlay, playCard, canAttack, legalTargets, attack,
} from './rules.js';

function clone(state) {
  const copy = structuredClone(state);
  copy.events = [];
  return copy;
}

function boardPower(side) {
  return side.board.reduce((sum, m) => sum + m.attack * 2 + m.health, 0);
}

// How good is this position for `sideName`? The AI's whole worldview.
export function evaluate(state, sideName) {
  const me = state[sideName];
  const foe = state[otherSide(sideName)];
  if (state.phase === 'over') return state.winner === sideName ? 1e6 : -1e6;
  return (me.life - foe.life) * 3
    + (boardPower(me) - boardPower(foe)) * 2
    + (me.hand.length - foe.hand.length) * 2
    + me.board.filter((m) => m.keywords.includes('guard')).length * 3;
}

function allTargets(state, sideName, card) {
  const need = targetKind(card);
  const foeName = otherSide(sideName);
  if (!need) return [null];
  if (need === 'friendly_minion') return state[sideName].board.map((m) => ({ side: sideName, uid: m.uid }));
  if (need === 'enemy_minion') return state[foeName].board.map((m) => ({ side: foeName, uid: m.uid }));
  return [
    { side: foeName, hero: true },
    ...state[foeName].board.map((m) => ({ side: foeName, uid: m.uid })),
    { side: sideName, hero: true },
  ];
}

// Every action the AI could take right now, each scored by simulating it.
function candidateActions(state, sideName) {
  const side = state[sideName];
  const out = [];
  side.hand.forEach((held, handIndex) => {
    if (!canPlay(state, sideName, handIndex)) return;
    const card = CARD_BY_ID[held.cardId];
    for (const target of allTargets(state, sideName, card)) {
      // Never waste a heal at full life or a bounce on a 1-drop at high skill.
      if (card.effect?.kind === 'heal_hero' && side.life > side.maxLife - 3) continue;
      const sim = clone(state);
      if (playCard(sim, sideName, handIndex, target)) {
        out.push({
          kind: 'play', handIndex, target, cardId: card.id,
          score: evaluate(sim, sideName) + card.cost * 0.6,
        });
      }
    }
  });
  for (const m of side.board) {
    if (!canAttack(state, sideName, m.uid)) continue;
    for (const target of legalTargets(state, sideName)) {
      const sim = clone(state);
      if (attack(sim, sideName, m.uid, target)) {
        out.push({
          kind: 'attack', uid: m.uid, target, cardId: m.cardId,
          score: evaluate(sim, sideName),
        });
      }
    }
  }
  return out;
}

// Perform one AI action. Returns a description, or null when the AI is
// done and wants to end its turn.
export function takeAiStep(state, sideName, skill, rng) {
  if (state.phase !== 'play' || state.active !== sideName) return null;
  const candidates = candidateActions(state, sideName);
  if (!candidates.length) return null;
  const baseline = evaluate(state, sideName);
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  // Passing is an option: only act when the best move actually helps,
  // unless it is developing a minion (board presence compounds).
  const develops = best.kind === 'play' && CARD_BY_ID[best.cardId].kind === 'minion';
  if (best.score <= baseline + 0.5 && !develops) return null;

  // Skill dial: weaker duelists sometimes take a lesser line.
  let chosen = best;
  if (rng() > skill && candidates.length > 1) {
    const pool = candidates.slice(0, Math.min(4, candidates.length));
    chosen = pool[Math.floor(rng() * pool.length)];
  }
  if (chosen.kind === 'play') {
    playCard(state, sideName, chosen.handIndex, chosen.target);
  } else {
    attack(state, sideName, chosen.uid, chosen.target);
  }
  return chosen;
}

export function runAiTurn(state, sideName, skill, rng, maxSteps = 40) {
  const taken = [];
  for (let i = 0; i < maxSteps; i++) {
    const step = takeAiStep(state, sideName, skill, rng);
    if (!step) break;
    taken.push(step);
    if (state.phase !== 'play') break;
  }
  return taken;
}

// Read the enemy's intent for its NEXT turn by simulating it on a clone:
// give it tomorrow's embers, ready its minions, and watch what it does.
// The player sees the summary and can counter it (Guard up, heal, trade).
export function readIntent(state, enemyName, skill, rng) {
  const sim = clone(state);
  const foe = sim[enemyName];
  sim.active = enemyName;
  foe.maxEmbers = Math.min(8, foe.maxEmbers + 1);
  foe.embers = foe.maxEmbers;
  foe.playedSuits = {};
  foe.resonanceDone = [];
  for (const m of foe.board) { m.sick = false; m.attacked = false; }
  const playerLifeBefore = sim[otherSide(enemyName)].life;
  const boardBefore = sim[otherSide(enemyName)].board.length;
  const steps = runAiTurn(sim, enemyName, Math.max(skill, 0.7), rng);
  const faceDamage = playerLifeBefore - sim[otherSide(enemyName)].life;
  const kills = boardBefore - sim[otherSide(enemyName)].board.length;
  const plays = steps.filter((s) => s.kind === 'play').length;

  if (sim.phase === 'over' && sim.winner === enemyName) {
    return { icon: 'skull', danger: 3, text: 'Lethal next turn — stop it or fall!' };
  }
  if (faceDamage >= 8) return { icon: 'flame', danger: 3, text: `Will strike your face for ~${faceDamage}` };
  if (kills >= 2) return { icon: 'swords', danger: 2, text: 'Will trade into your minions' };
  if (plays >= 2) return { icon: 'cards', danger: 1, text: 'Will flood the board with cards' };
  if (faceDamage > 0) return { icon: 'flame', danger: 1, text: `Will poke your face for ~${faceDamage}` };
  if (plays === 1) return { icon: 'cards', danger: 1, text: 'Is developing its board' };
  return { icon: 'eye', danger: 0, text: 'Is holding cards, waiting…' };
}
