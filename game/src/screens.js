// Screens around the duel: title with deck picker and ladder, how-to-play,
// the card gallery, and the victory / defeat flourishes.

import { SUITS, SUIT_ORDER, LADDER, ARCHETYPES, KEYWORDS } from './config.js';
import { CARDS, CARD_BY_ID } from './cards.js';
import { suitGlyph, portraitSvg } from './art.js';
import { cardHtml } from './render.js';
import { duelScore } from './state.js';

const HERO_CARDS = ['pyre-phoenix', 'mother-of-tides', 'antler-stag', 'tempest-voice'];

export function renderTitle(root, meta) {
  const { archetype, ladderIndex, muted, champion } = meta;
  const fan = HERO_CARDS.map((id, i) =>
    `<div class="hero-fan-card" style="--i:${i}">${cardHtml(CARD_BY_ID[id])}</div>`).join('');
  const archCards = ARCHETYPES.map((a) => {
    const suit = a.suit === 'prism' ? null : SUITS[a.suit];
    return `<button class="arch-card ${archetype === a.id ? 'chosen' : ''}" data-action="archetype" data-id="${a.id}"
        style="--suit:${suit ? suit.color : '#c9a8ff'};--suit-deep:${suit ? suit.deep : '#3a2566'}">
      <div class="arch-glyph">${a.suit === 'prism'
        ? SUIT_ORDER.map((s) => suitGlyph(s, 20)).join('')
        : suitGlyph(a.suit, 30)}</div>
      <div class="arch-name">${a.name}</div>
      <div class="arch-blurb">${a.blurb}</div>
    </button>`;
  }).join('');
  const ladder = LADDER.map((d, i) => `
    <div class="ladder-rung ${i < ladderIndex ? 'beaten' : i === ladderIndex ? 'next' : 'locked'}">
      <div class="rung-portrait">${portraitSvg(d, 62)}${i < ladderIndex ? '<span class="rung-check">✓</span>' : ''}</div>
      <div class="rung-name">${d.name}</div>
      <div class="rung-title">${d.title}</div>
      <div class="rung-life">♥ ${d.life}</div>
    </div>${i < LADDER.length - 1 ? '<div class="rung-arrow">▸</div>' : ''}`).join('');

  root.innerHTML = `
  <div class="screen title-screen">
    <div class="title-glow"></div>
    <div class="title-left">
      <div class="title-kicker">A DUEL OF FOUR SUITS</div>
      <h1 class="game-logo">EMBERFALL<span>DUELS</span></h1>
      <p class="title-tag">Build Resonance. Read their Intent. Bring the Hollow Dealer down.</p>
      <div class="arch-row">${archCards}</div>
      <div class="title-actions">
        <button class="big-btn primary" data-action="start-duel">
          ${champion ? '⚔ DUEL AGAIN — CHAMPION' : `⚔ DUEL ${LADDER[Math.min(ladderIndex, LADDER.length - 1)].name.toUpperCase()}`}
        </button>
        <button class="big-btn" data-action="help">How to play</button>
        <button class="big-btn" data-action="gallery">Card gallery · 36</button>
        <button class="big-btn icon" data-action="mute" title="Sound (M)">${muted ? '🔇' : '🔊'}</button>
      </div>
      <div class="ladder-row">${ladder}</div>
    </div>
    <div class="title-right"><div class="hero-fan">${fan}</div>
      <div class="fan-caption">Four suits · 36 cards · one Resonance away from glory</div>
    </div>
    <div class="fx-layer"></div>
  </div>`;
}

export function renderHelp(root) {
  const suits = SUIT_ORDER.map((id) => {
    const s = SUITS[id];
    return `<div class="help-suit" style="--suit:${s.color}">${suitGlyph(id, 30)}
      <div><b>${s.name}</b> — ${s.creed}<br><span>Resonance: ${s.resonance}.</span></div></div>`;
  }).join('');
  const kws = Object.values(KEYWORDS).map((k) => `<div><b>${k.name}</b> — ${k.text}</div>`).join('');
  root.innerHTML = `
  <div class="screen help-screen">
    <h2 class="screen-title">How to play</h2>
    <div class="help-grid">
      <section>
        <h3>The duel</h3>
        <p>Reduce the enemy duelist from their life total to <b>0</b> before they do the same to you.
        Each turn your <b>Embers</b> grow by 1 (max 8) and refill — spend them on cards.
        Minions attack once per turn; <b>Guard</b> minions must be attacked first.
        Your board holds 4 minions, your hand 7 cards. Empty deck? Fatigue bites harder each draw.</p>
        <h3>Resonance — the combo heart</h3>
        <p>Play <b>two cards of the same suit</b> in one turn to trigger that suit's Resonance bonus.
        Sequence your hand to chain it every turn.</p>
        <h3>Intent — read and counter</h3>
        <p>The 👁 <b>Intent chip</b> shows the enemy's plan for next turn: face damage, trades, or a board flood.
        Answer with Guards, healing, or a pre-emptive trade.</p>
      </section>
      <section>
        <h3>The four suits</h3>${suits}
        <h3>Keywords</h3><div class="help-kws">${kws}</div>
        <h3>Controls</h3>
        <p>🖱 Click a glowing card to play it, click a ready minion then a target to attack.
        ⌨ <b>1–7</b> pick a card, <b>E</b> end turn, <b>Esc</b> cancel, <b>H</b> help, <b>M</b> mute.</p>
      </section>
    </div>
    <button class="big-btn primary" data-action="back">← Back</button>
    <div class="fx-layer"></div>
  </div>`;
}

export function renderGallery(root, meta) {
  const suitFilter = meta.gallerySuit || 'all';
  const tabs = ['all', ...SUIT_ORDER].map((id) =>
    `<button class="tab ${suitFilter === id ? 'chosen' : ''}" data-action="gallery-suit" data-id="${id}">
      ${id === 'all' ? 'All 36' : `${suitGlyph(id, 16)} ${SUITS[id].name}`}</button>`).join('');
  const cards = CARDS
    .filter((c) => suitFilter === 'all' || c.suit === suitFilter)
    .map((c) => `<div class="gallery-slot">${cardHtml(c)}</div>`).join('');
  root.innerHTML = `
  <div class="screen gallery-screen">
    <div class="gallery-head">
      <h2 class="screen-title">Card gallery</h2>
      <div class="gallery-tabs">${tabs}</div>
      <button class="big-btn" data-action="back">← Back</button>
    </div>
    <div class="gallery-grid">${cards}</div>
    <div class="fx-layer"></div>
  </div>`;
}

function statsGrid(state) {
  const p = state.player;
  const rows = [
    ['Rounds', state.round],
    ['Cards played', p.stats.played],
    ['Resonances', p.stats.resonances],
    ['Damage dealt', p.stats.damageDealt],
    ['Life remaining', Math.max(0, p.life)],
    ['Duel score', duelScore(state)],
  ];
  return `<div class="stats-grid">${rows.map(([k, v]) =>
    `<div class="stat-cell"><div class="stat-value">${v}</div><div class="stat-label">${k}</div></div>`).join('')}</div>`;
}

export function renderVictory(root, state, meta) {
  const { duelist, ladderIndex, champion } = meta;
  const next = LADDER[ladderIndex + 1];
  root.innerHTML = `
  <div class="screen end-screen victory">
    <div class="end-rays"></div>
    <div class="end-kicker">${champion ? 'THE LADDER IS YOURS' : `${duelist.name.toUpperCase()} FALLS`}</div>
    <h2 class="end-title win">VICTORY</h2>
    <div class="end-portraits">
      <div class="end-hero winner">${portraitSvg(meta.playerPersona, 110)}<span>You</span></div>
      <div class="end-vs">⚔</div>
      <div class="end-hero loser">${portraitSvg(duelist, 110)}<span>${duelist.name}</span></div>
    </div>
    <p class="end-quote">“${champion
      ? 'The Hollow Dealer folds its empty hands. Every suit bows to you, Champion.'
      : 'The table is yours — this time.'}”</p>
    ${statsGrid(state)}
    <div class="title-actions center">
      ${next && !champion
        ? `<button class="big-btn primary" data-action="next-duel">⚔ Next: ${next.name}</button>`
        : `<button class="big-btn primary" data-action="back">🏆 Back to title</button>`}
      <button class="big-btn" data-action="rematch">Rematch</button>
      <button class="big-btn" data-action="back">Title</button>
    </div>
    <div class="fx-layer"></div>
  </div>`;
}

export function renderDefeat(root, state, meta) {
  const { duelist } = meta;
  root.innerHTML = `
  <div class="screen end-screen defeat">
    <div class="end-kicker">THE EMBERS GO DARK</div>
    <h2 class="end-title lose">DEFEAT</h2>
    <div class="end-portraits">
      <div class="end-hero loser">${portraitSvg(meta.playerPersona, 110)}<span>You</span></div>
      <div class="end-vs">⚔</div>
      <div class="end-hero winner">${portraitSvg(duelist, 110)}<span>${duelist.name}</span></div>
    </div>
    <p class="end-quote">“${duelist.taunt}”</p>
    ${statsGrid(state)}
    <div class="title-actions center">
      <button class="big-btn primary" data-action="rematch">↻ Duel again</button>
      <button class="big-btn" data-action="back">Title</button>
    </div>
    <div class="fx-layer"></div>
  </div>`;
}
