// Emberfall Duels — boot, screen routing and duel flow. Wires the rules
// engine, AI, renderer, animation and input into one playable game.

import { LADDER } from './config.js';
import { CARD_BY_ID, targetKind } from './cards.js';
import { buildDeck, buildOpponentDeck, makeRng } from './deck.js';
import { createDuel } from './state.js';
import { startTurn, canPlay, playCard, canAttack, attack, endTurn } from './rules.js';
import { takeAiStep, readIntent } from './ai.js';
import { renderDuel, currentTargets } from './render.js';
import { renderTitle, renderHelp, renderGallery, renderVictory, renderDefeat } from './screens.js';
import { playEvents, banner, confetti, flyCard, wait, startEmberField } from './anim.js';
import { attachInput } from './input.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { stageDuelShot, stageVictoryShot, stageDefeatShot } from './shots.js';

const root = document.getElementById('app');
const PLAYER_PERSONA = {
  id: 'you', name: 'You', portrait: { hue: 36, motif: 'flame', eyes: 'round' },
};

const meta = {
  screen: 'title',
  returnTo: 'title',
  archetype: 'prism',
  ladderIndex: 0,
  champion: false,
  gallerySuit: 'all',
  duelist: LADDER[0],
  intent: null,
  muted: false,
  get ladderPips() {
    return LADDER.map((d, i) =>
      `<span class="pip ${i < meta.ladderIndex ? 'beaten' : i === meta.ladderIndex ? 'next' : ''}" title="${d.name}"></span>`).join('');
  },
  playerPersona: PLAYER_PERSONA,
};

let state = null;
let rng = makeRng(Date.now() % 2147483647);
let busy = false;
const ui = { selectedHand: null, selectedAttacker: null, targeting: null, hint: null, targetUids: new Set(), targetHero: null };

function clearSelection() {
  ui.selectedHand = null;
  ui.selectedAttacker = null;
  ui.targeting = null;
  ui.hint = null;
  ui.targetUids = new Set();
  ui.targetHero = null;
}

function refreshTargets() {
  if (!state) return;
  const { uids, hero } = currentTargets(state, ui);
  ui.targetUids = uids;
  ui.targetHero = hero;
}

function draw() {
  if (meta.screen === 'duel') { refreshTargets(); renderDuel(root, state, ui, meta); }
  else if (meta.screen === 'title') renderTitle(root, meta);
  else if (meta.screen === 'help') renderHelp(root);
  else if (meta.screen === 'gallery') renderGallery(root, meta);
  else if (meta.screen === 'victory') renderVictory(root, state, meta);
  else if (meta.screen === 'defeat') renderDefeat(root, state, meta);
}

function drainEvents() {
  const events = state.events;
  state.events = [];
  return events;
}

async function settle(speed = 1) {
  const events = drainEvents();
  draw();
  await playEvents(root, events, speed);
  draw();
}

function startDuel(ladderIndex) {
  meta.ladderIndex = Math.min(ladderIndex, LADDER.length - 1);
  meta.duelist = LADDER[meta.ladderIndex];
  rng = makeRng((Date.now() % 100000) + meta.ladderIndex * 7919);
  state = createDuel({
    player: { name: 'You', suit: meta.archetype, life: 30, deckIds: buildDeck(meta.archetype) },
    enemy: {
      name: meta.duelist.name, suit: meta.duelist.suit,
      life: meta.duelist.life, deckIds: buildOpponentDeck(meta.duelist),
    },
    rng,
  });
  state.log.push(`${meta.duelist.name}: “${meta.duelist.taunt}”`);
  clearSelection();
  meta.screen = 'duel';
  startTurn(state, 'player');
  meta.intent = readIntent(state, 'enemy', meta.duelist.skill, rng);
  drainEvents();
  draw();
  banner(root, `⚔ ${meta.duelist.name.toUpperCase()} ⚔`, 'duel-start');
  sfx.turn();
}

async function finishDuelIfOver() {
  if (!state || state.phase !== 'over') return false;
  await wait(650);
  if (state.winner === 'player') {
    meta.screen = 'victory';
    if (meta.ladderIndex >= LADDER.length - 1) meta.champion = true;
    draw();
    sfx.victory();
    confetti(root, 110);
    if (meta.ladderIndex < LADDER.length - 1) meta.ladderIndex += 1;
  } else {
    meta.screen = 'defeat';
    draw();
    sfx.defeat();
  }
  return true;
}

async function doPlayCard(handIndex, target, sourceEl) {
  const fromRect = sourceEl?.getBoundingClientRect();
  const cardHtmlSnapshot = sourceEl?.innerHTML;
  if (!playCard(state, 'player', handIndex, target)) { sfx.error(); return; }
  clearSelection();
  busy = true;
  const events = drainEvents();
  draw();
  const summon = events.find((e) => e.type === 'summon');
  if (summon && fromRect) {
    flyCard(root, fromRect, root.querySelector(`[data-uid="${summon.uid}"]`), cardHtmlSnapshot);
  }
  await playEvents(root, events, 1);
  draw();
  busy = false;
  await finishDuelIfOver();
}

async function doAttack(attackerUid, target) {
  if (!attack(state, 'player', attackerUid, target)) { sfx.error(); return; }
  clearSelection();
  busy = true;
  await settle(1);
  busy = false;
  await finishDuelIfOver();
}

async function doEndTurn() {
  if (!state || state.active !== 'player' || state.phase !== 'play') return;
  clearSelection();
  busy = true;
  endTurn(state); // -> enemy turn begins (embers, draw)
  await settle(0.7);
  banner(root, `${meta.duelist.name.split(' ')[0].toUpperCase()}'S TURN`, 'enemy-turn');
  await wait(520);
  for (let step = 0; step < 40 && state.phase === 'play'; step++) {
    const taken = takeAiStep(state, 'enemy', meta.duelist.skill, rng);
    if (!taken) break;
    await settle(0.75);
    await wait(90);
  }
  if (await finishDuelIfOver()) { busy = false; return; }
  endTurn(state); // -> back to player
  meta.intent = readIntent(state, 'enemy', meta.duelist.skill, rng);
  await settle(0.7);
  banner(root, 'YOUR TURN', 'your-turn');
  sfx.turn();
  busy = false;
  await finishDuelIfOver();
}

function onHandCard(index, el) {
  if (!state || state.active !== 'player' || state.phase !== 'play') return;
  const held = state.player.hand[index];
  if (!held) return;
  if (!canPlay(state, 'player', index)) {
    const card = CARD_BY_ID[held.cardId];
    ui.hint = card.cost > state.player.embers
      ? `Need ${card.cost} embers for ${card.name} — you have ${state.player.embers}.`
      : 'Your board is full (4 minions).';
    sfx.error();
    draw();
    return;
  }
  const card = CARD_BY_ID[held.cardId];
  const need = targetKind(card);
  if (need) {
    ui.selectedHand = index;
    ui.selectedAttacker = null;
    ui.targeting = { handIndex: index, kind: need };
    ui.hint = need === 'friendly_minion'
      ? `Choose a friendly minion for ${card.name}.`
      : `Choose a target for ${card.name}.`;
    sfx.click();
    draw();
  } else {
    doPlayCard(index, null, el?.closest('.card') || el);
  }
}

function onMinion(side, minionUid) {
  if (!state || state.phase !== 'play' || state.active !== 'player') return;
  if (ui.targeting) {
    const { handIndex, kind } = ui.targeting;
    const okSide = kind === 'friendly_minion' ? side === 'player' : side === 'enemy';
    if (okSide) { doPlayCard(handIndex, { side, uid: minionUid }, null); return; }
    sfx.error();
    return;
  }
  if (ui.selectedAttacker && side === 'enemy') {
    doAttack(ui.selectedAttacker, { side: 'enemy', uid: minionUid });
    return;
  }
  if (side === 'player') {
    if (canAttack(state, 'player', minionUid)) {
      ui.selectedAttacker = ui.selectedAttacker === minionUid ? null : minionUid;
      ui.selectedHand = null;
      ui.hint = ui.selectedAttacker ? 'Choose a target — Guards must be attacked first.' : null;
      sfx.click();
      draw();
    } else {
      const m = state.player.board.find((x) => x.uid === minionUid);
      ui.hint = m?.stunned ? 'That minion is stunned.' : m?.sick ? 'Summoning sickness — it attacks next turn (Swift ignores this).' : 'That minion already attacked.';
      sfx.error();
      draw();
    }
  }
}

function onHero(side) {
  if (!state || state.phase !== 'play' || state.active !== 'player') return;
  if (ui.targeting?.kind === 'any' && side === 'enemy') {
    doPlayCard(ui.targeting.handIndex, { side: 'enemy', hero: true }, null);
  } else if (ui.selectedAttacker && side === 'enemy') {
    doAttack(ui.selectedAttacker, { side: 'enemy', hero: true });
  }
}

async function handle(intent) {
  const { action } = intent;
  if (action === 'mute') {
    meta.muted = !meta.muted;
    setMuted(meta.muted);
    draw();
    return;
  }
  if (busy && meta.screen === 'duel') return;
  switch (action) {
    case 'archetype': meta.archetype = intent.id; sfx.click(); draw(); break;
    case 'start-duel': sfx.click(); startDuel(meta.champion ? LADDER.length - 1 : meta.ladderIndex); break;
    case 'next-duel': sfx.click(); startDuel(meta.ladderIndex); break;
    case 'rematch': sfx.click(); startDuel(meta.champion && state?.winner === 'player' ? LADDER.length - 1 : LADDER.indexOf(meta.duelist)); break;
    case 'help': meta.returnTo = meta.screen === 'duel' ? 'duel' : 'title'; meta.screen = 'help'; sfx.click(); draw(); break;
    case 'gallery': meta.screen = 'gallery'; sfx.click(); draw(); break;
    case 'gallery-suit': meta.gallerySuit = intent.id; sfx.click(); draw(); break;
    case 'back':
      meta.screen = meta.returnTo === 'duel' && state && state.phase === 'play' ? 'duel' : 'title';
      meta.returnTo = 'title';
      sfx.click(); draw();
      break;
    case 'quit': meta.screen = 'title'; clearSelection(); sfx.click(); draw(); break;
    case 'hand-card': if (meta.screen === 'duel') onHandCard(intent.index, intent.el); break;
    case 'minion': if (meta.screen === 'duel') onMinion(intent.side, intent.uid); break;
    case 'hero': if (meta.screen === 'duel') onHero(intent.side); break;
    case 'end-turn': if (meta.screen === 'duel') doEndTurn(); break;
    case 'cancel': clearSelection(); draw(); break;
    case 'table-click':
      if (meta.screen === 'duel' && (ui.selectedAttacker || ui.targeting)) { clearSelection(); draw(); }
      break;
    default: break;
  }
}

// Fit the 1280×720 stage into any window while keeping proportions.
function fitStage() {
  const stage = document.querySelector('.stage');
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitStage);

// Screenshot staging: ?shot=duel|title|victory|defeat renders that scene.
function bootShot(shot) {
  if (shot === 'title') {
    meta.archetype = 'prism';
    meta.ladderIndex = 2;
    meta.screen = 'title';
    draw();
  } else if (shot === 'duel') {
    const staged = stageDuelShot();
    state = staged.state;
    meta.duelist = staged.duelist;
    meta.ladderIndex = 3;
    meta.intent = staged.intent;
    ui.selectedAttacker = staged.selectedAttacker;
    ui.hint = 'Magma Brute is ready — the Guard must fall first. Ember Resonance primed!';
    meta.screen = 'duel';
    draw();
  } else if (shot === 'victory') {
    const staged = stageVictoryShot();
    state = staged.state;
    meta.duelist = staged.duelist;
    meta.ladderIndex = 2;
    meta.screen = 'victory';
    draw();
    confetti(root, 90);
  } else if (shot === 'defeat') {
    const staged = stageDefeatShot();
    state = staged.state;
    meta.duelist = staged.duelist;
    meta.ladderIndex = 4;
    meta.screen = 'defeat';
    draw();
  }
}

const shot = new URLSearchParams(location.search).get('shot');
startEmberField(document.getElementById('ember-field'));
attachInput(root, handle);
if (shot) bootShot(shot);
else draw();
fitStage();

// Hooks for the headless autotest: play real duels through the same code
// paths a human uses, and report the outcome.
window.__emberfall = {
  get screen() { return meta.screen; },
  get state() { return state; },
  get busy() { return busy; },
  startDuel,
  async autoPlayDuel(maxRounds = 60) {
    // A simple honest policy: play what we can, attack face or trade up.
    for (let guard = 0; guard < maxRounds * 30; guard++) {
      if (!state || state.phase !== 'play') break;
      if (busy) { await wait(60); continue; }
      if (state.active !== 'player') { await wait(60); continue; }
      let acted = false;
      for (let i = 0; i < state.player.hand.length; i++) {
        if (canPlay(state, 'player', i)) {
          const card = CARD_BY_ID[state.player.hand[i].cardId];
          const need = targetKind(card);
          let target = null;
          if (need === 'any') target = { side: 'enemy', hero: true };
          if (need === 'enemy_minion') target = { side: 'enemy', uid: state.enemy.board[0].uid };
          if (need === 'friendly_minion') target = { side: 'player', uid: state.player.board[0].uid };
          await doPlayCard(i, target, null);
          acted = true;
          break;
        }
      }
      if (acted) continue;
      const attacker = state.player.board.find((m) => canAttack(state, 'player', m.uid));
      if (attacker) {
        const guards = state.enemy.board.filter((m) => m.keywords.includes('guard'));
        const target = guards.length
          ? { side: 'enemy', uid: guards[0].uid }
          : { side: 'enemy', hero: true };
        await doAttack(attacker.uid, target);
        continue;
      }
      await doEndTurn();
    }
    return { phase: state?.phase, winner: state?.winner, round: state?.round, screen: meta.screen };
  },
};
