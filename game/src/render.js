// Rendering the duel table: hero panels, both boards, both hands, the
// intent chip, Resonance tracker and battle log. Pure view — input.js
// owns clicks, main.js owns the flow.

import { SUITS, SUIT_ORDER, RULES } from './config.js';
import { CARD_BY_ID, cardText } from './cards.js';
import { suitGlyph, cardArt, cardBackSvg, portraitSvg } from './art.js';
import { canPlay, canAttack, legalTargets } from './rules.js';
import { duelScore } from './state.js';

const KEYWORD_ICON = { guard: '⛨', swift: '»', leech: '♥', ward: '◍', spark: '✦' };

export function keywordBadges(minion) {
  return minion.keywords.map((kw) => {
    const label = kw === 'spark' ? `✦ Spark ${minion.spark}` : `${KEYWORD_ICON[kw]} ${kw[0].toUpperCase() + kw.slice(1)}`;
    return `<span class="kw kw-${kw}">${label}</span>`;
  }).join('');
}

// A full card face, as seen in hand and in the gallery.
export function cardHtml(card, { playable = false, selected = false, handIndex = null, dimmed = false } = {}) {
  const suit = SUITS[card.suit];
  const stats = card.kind === 'minion'
    ? `<div class="stat stat-atk" title="Attack"><span>${card.attack}</span></div>
       <div class="stat stat-hp" title="Health"><span>${card.health}</span></div>`
    : `<div class="spell-ribbon">SPELL</div>`;
  const kws = (card.keywords || []).map((kw) =>
    `<span class="kw kw-${kw}">${kw === 'spark' ? `✦ Spark ${card.spark}` : `${KEYWORD_ICON[kw]} ${kw[0].toUpperCase() + kw.slice(1)}`}</span>`).join('');
  return `<div class="card suit-${card.suit}${playable ? ' playable' : ''}${selected ? ' selected' : ''}${dimmed ? ' dimmed' : ''}"
      ${handIndex !== null ? `data-action="hand-card" data-index="${handIndex}"` : ''}
      style="--suit:${suit.color};--suit-deep:${suit.deep};--suit-glow:${suit.glow}">
    <div class="card-frame">
      <div class="card-top">
        <div class="cost-gem" title="Ember cost">${card.cost}</div>
        <div class="card-name">${card.name}</div>
        <div class="suit-badge" title="${suit.name}">${suitGlyph(card.suit, 22)}</div>
      </div>
      <div class="card-art-wrap">${cardArt(card)}</div>
      <div class="card-body">
        ${kws ? `<div class="kw-row">${kws}</div>` : ''}
        <div class="card-text">${cardText(card) || suit.creed}</div>
      </div>
      ${stats}
    </div>
  </div>`;
}

// A minion standing on the board: same readable face, compact frame.
export function minionHtml(state, sideName, minion, ui) {
  const card = CARD_BY_ID[minion.cardId];
  const suit = SUITS[card.suit];
  const mine = sideName === 'player';
  const ready = mine && canAttack(state, 'player', minion.uid);
  const targeted = ui.targetUids?.has(minion.uid);
  const selected = ui.selectedAttacker === minion.uid;
  const hurt = minion.health < minion.maxHealth;
  const classes = ['minion', `suit-${card.suit}`,
    ready ? 'ready' : '', selected ? 'selected' : '', targeted ? 'targeted' : '',
    minion.sick ? 'sick' : '', minion.attacked ? 'spent' : '', minion.stunned ? 'stunned' : '',
  ].join(' ');
  return `<div class="${classes}" data-action="minion" data-side="${sideName}" data-uid="${minion.uid}"
      style="--suit:${suit.color};--suit-deep:${suit.deep};--suit-glow:${suit.glow}">
    <div class="card-frame">
      <div class="card-top">
        <div class="cost-gem small">${card.cost}</div>
        <div class="card-name">${card.name}</div>
        <div class="suit-badge">${suitGlyph(card.suit, 18)}</div>
      </div>
      <div class="card-art-wrap">${cardArt(card)}</div>
      <div class="kw-row board-kws">${keywordBadges(minion)}</div>
      <div class="stat stat-atk"><span>${minion.attack}</span></div>
      <div class="stat stat-hp${hurt ? ' hurt' : ''}"><span>${minion.health}</span></div>
      ${minion.wardUp ? '<div class="ward-bubble" title="Ward up"></div>' : ''}
      ${minion.sick ? '<div class="status-tag">💤</div>' : ''}
      ${minion.stunned ? '<div class="status-tag">✶ stunned</div>' : ''}
      ${targeted ? '<div class="target-ring"></div>' : ''}
    </div>
  </div>`;
}

function boardHtml(state, sideName, ui) {
  const side = state[sideName];
  const slots = [];
  for (let i = 0; i < RULES.boardLimit; i++) {
    const m = side.board[i];
    slots.push(m
      ? minionHtml(state, sideName, m, ui)
      : `<div class="board-slot empty"><span>${suitGlyph(side.suit === 'prism' ? 'ember' : side.suit, 26)}</span></div>`);
  }
  return `<div class="board board-${sideName}">${slots.join('')}</div>`;
}

function emberPips(side) {
  let pips = '';
  for (let i = 0; i < RULES.maxEmbers; i++) {
    const cls = i < side.embers ? 'lit' : (i < side.maxEmbers ? 'spent' : 'locked');
    pips += `<span class="ember-pip ${cls}"></span>`;
  }
  return `<div class="ember-pips" title="Embers ${side.embers}/${side.maxEmbers}">${pips}<b>${side.embers}/${side.maxEmbers}</b></div>`;
}

function heroHtml(state, sideName, duelist, ui) {
  const side = state[sideName];
  const isEnemy = sideName === 'enemy';
  const targeted = ui.targetHero === sideName;
  const lowLife = side.life <= 8;
  return `<div class="hero hero-${sideName}${targeted ? ' targeted' : ''}${state.active === sideName && state.phase === 'play' ? ' active-turn' : ''}"
      data-action="hero" data-side="${sideName}">
    <div class="hero-portrait">${portraitSvg(duelist, 76)}
      <div class="life-orb${lowLife ? ' low' : ''}" title="Life"><span>${side.life}</span></div>
    </div>
    <div class="hero-info">
      <div class="hero-name">${side.name}</div>
      <div class="hero-title">${isEnemy ? duelist.title : 'Challenger of the four suits'}</div>
      ${emberPips(side)}
      <div class="hero-counts">
        <span title="Cards in deck">🂠 ${side.deck.length}</span>
        <span title="Cards in hand">✋ ${side.hand.length}</span>
        ${side.fatigue ? `<span class="fatigue" title="Fatigue">☠ ${side.fatigue}</span>` : ''}
      </div>
    </div>
    ${targeted ? '<div class="target-ring"></div>' : ''}
  </div>`;
}

function enemyHandHtml(state) {
  const n = state.enemy.hand.length;
  const backs = Array.from({ length: n }, (_, i) =>
    `<div class="hand-back" style="--i:${i};--n:${n}">${cardBackSvg()}</div>`).join('');
  return `<div class="enemy-hand" title="Enemy hand: ${n} cards">${backs}</div>`;
}

function playerHandHtml(state, ui) {
  const hand = state.player.hand;
  const cards = hand.map((held, i) => {
    const card = CARD_BY_ID[held.cardId];
    const playable = state.active === 'player' && canPlay(state, 'player', i);
    const angle = (i - (hand.length - 1) / 2) * 3.2;
    const lift = Math.abs(i - (hand.length - 1) / 2) * 5;
    return `<div class="hand-slot" style="--angle:${angle}deg;--lift:${lift}px;--i:${i}">
      ${cardHtml(card, { playable, selected: ui.selectedHand === i, handIndex: i, dimmed: !playable && state.active === 'player' })}
    </div>`;
  }).join('');
  return `<div class="player-hand">${cards || '<div class="hand-empty">No cards in hand</div>'}</div>`;
}

function resonanceHtml(state) {
  const side = state.player;
  const pips = SUIT_ORDER.map((suitId) => {
    const suit = SUITS[suitId];
    const played = side.playedSuits[suitId] || 0;
    const done = side.resonanceDone.includes(suitId);
    return `<div class="res-pip${done ? ' done' : played ? ' primed' : ''}" title="${suit.name} Resonance: ${suit.resonance}"
      style="--suit:${suit.color}">${suitGlyph(suitId, 18)}<span>${done ? '✓' : played ? '1/2' : '0/2'}</span></div>`;
  }).join('');
  return `<div class="resonance-tracker"><div class="res-label">RESONANCE</div>${pips}</div>`;
}

export function renderDuel(root, state, ui, meta) {
  const { duelist, playerPersona, intent, ladderIndex } = meta;
  const myTurn = state.active === 'player' && state.phase === 'play';
  const logLines = state.log.slice(-3).map((l) => `<div>${l}</div>`).join('');
  root.innerHTML = `
  <div class="table ${ui.shake ? 'shake' : ''}">
    <div class="table-felt"></div>
    <header class="top-bar">
      ${heroHtml(state, 'enemy', duelist, ui)}
      ${enemyHandHtml(state)}
      <div class="top-right">
        <div class="logo-mini">EMBERFALL<span>DUELS</span></div>
        <div class="ladder-pips" title="Ladder progress">${meta.ladderPips}</div>
        <div class="round-chip">Round ${state.round} · Score ${duelScore(state)}</div>
        <div class="icon-btns">
          <button data-action="help" title="How to play (H)">?</button>
          <button data-action="mute" title="Sound (M)">${meta.muted ? '🔇' : '🔊'}</button>
          <button data-action="quit" title="Abandon duel">✕</button>
        </div>
      </div>
    </header>
    ${boardHtml(state, 'enemy', ui)}
    <div class="mid-strip">
      <div class="intent-chip danger-${intent?.danger ?? 0}" title="The enemy's plan for next turn — counter it!">
        <span class="intent-eye">👁 INTENT</span> ${intent ? intent.text : '…'}
      </div>
      ${resonanceHtml(state)}
      <div class="turn-chip ${myTurn ? 'mine' : 'theirs'}">${state.phase === 'over' ? 'DUEL OVER' : myTurn ? 'YOUR TURN' : `${duelist.name.split(' ')[0].toUpperCase()}'S TURN`}</div>
    </div>
    ${boardHtml(state, 'player', ui)}
    <footer class="bottom-bar">
      ${heroHtml(state, 'player', playerPersona, ui)}
      ${playerHandHtml(state, ui)}
      <div class="bottom-right">
        <div class="battle-log">${logLines}</div>
        <button class="end-turn ${myTurn ? '' : 'disabled'}" data-action="end-turn" ${myTurn ? '' : 'disabled'}>
          ${myTurn ? 'END TURN ▸' : 'ENEMY TURN…'}
        </button>
        <div class="hint-line">${ui.hint || 'Click a glowing card, or a ready minion to attack. Keys 1–7, E = end turn.'}</div>
      </div>
    </footer>
    <div class="fx-layer"></div>
    <div class="banner-layer"></div>
  </div>`;
}

// Which enemy minions / hero can currently be clicked as a target?
export function currentTargets(state, ui) {
  const uids = new Set();
  let hero = null;
  if (ui.selectedAttacker) {
    for (const t of legalTargets(state, 'player')) {
      if (t.hero) hero = t.side; else uids.add(t.uid);
    }
  } else if (ui.targeting) {
    const { kind } = ui.targeting;
    if (kind === 'any') {
      hero = 'enemy';
      for (const m of state.enemy.board) uids.add(m.uid);
    } else if (kind === 'enemy_minion') {
      for (const m of state.enemy.board) uids.add(m.uid);
    } else if (kind === 'friendly_minion') {
      for (const m of state.player.board) uids.add(m.uid);
    }
  }
  return { uids, hero };
}
