// Procedural art: every card face, suit glyph and portrait is drawn by
// code as inline SVG — no image files, no network, fully offline.

import { SUITS } from './config.js';

function hash(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

// The four suit glyphs: told apart by shape as much as by colour.
export function suitGlyph(suitId, size = 20) {
  const s = SUITS[suitId];
  const paths = {
    flame: 'M12 1 C14 6 19 8 19 14 a7 7 0 1 1 -14 0 C5 9 9 7 10 3 C11 6 12.5 7 13.5 7 C12.8 5 12 3 12 1 Z',
    droplet: 'M12 1 C12 1 5 10 5 15 a7 7 0 0 0 14 0 C19 10 12 1 12 1 Z',
    leaf: 'M20 4 C11 4 4 10 4 20 C14 20 20 13 20 4 Z M4 20 C7 14 12 9 18 6',
    spiral: 'M12 12 m-2 0 a2 2 0 1 1 4 0 a4.5 4.5 0 1 1 -4.5 -4.5 a7.5 7.5 0 1 1 7.5 7.5',
  };
  const fill = s.shape === 'spiral' || s.shape === 'leaf' ? 'none' : s.color;
  const stroke = s.shape === 'spiral' || s.shape === 'leaf' ? s.color : 'none';
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">`
    + `<path d="${paths[s.shape]}" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
}

// Parametric creature silhouettes: body plan per art key, so 24 minions
// read as distinct beasts at thumbnail size.
const CREATURES = {
  imp:     { body: 'round', horns: 2, wings: 'small', tail: 'curl', ears: 'point' },
  hound:   { body: 'quad', ears: 'point', tail: 'up', snout: true },
  acolyte: { body: 'hood', staff: true },
  brute:   { body: 'hulk', horns: 2, arms: 'huge' },
  phoenix: { body: 'bird', wings: 'grand', crest: true, tail: 'plume' },
  golem:   { body: 'hulk', crown: 'flame', arms: 'huge' },
  sprite:  { body: 'round', wings: 'fin', crest: true },
  mender:  { body: 'hood', staff: true, halo: true },
  caller:  { body: 'hood', horns: 2 },
  coral:   { body: 'hulk', crown: 'coral', arms: 'huge' },
  serpent: { body: 'serpent', crest: true },
  mother:  { body: 'hood', halo: true, wings: 'grand' },
  sprout:  { body: 'round', crest: 'sprout', ears: 'leaf' },
  pup:     { body: 'quad', ears: 'leaf', tail: 'up', snout: true },
  boar:    { body: 'quad', tusks: true, crest: 'mohawk' },
  warden:  { body: 'hulk', crown: 'antler', arms: 'huge' },
  stag:    { body: 'quad', crown: 'antler', snout: true },
  tree:    { body: 'tree', crown: 'canopy', arms: 'branch' },
  devil:   { body: 'round', horns: 2, tail: 'curl', wings: 'small' },
  dancer:  { body: 'hood', wings: 'grand', crest: true },
  rogue:   { body: 'hood', ears: 'point', cloak: true },
  herald:  { body: 'bird', wings: 'grand', crest: 'mohawk' },
  roc:     { body: 'bird', wings: 'grand', tail: 'plume' },
  tempest: { body: 'serpent', wings: 'grand', crown: 'storm' },
};

function creatureSvg(plan, suit, seed) {
  const ink = suit.deep;
  const rim = suit.glow;
  const eye = '#fff8e6';
  const parts = [];
  const wing = (flip) => `<path d="M100 78 C ${flip ? 138 : 62} 40, ${flip ? 168 : 32} 34, ${flip ? 182 : 18} 22 C ${flip ? 168 : 32} 52, ${flip ? 150 : 50} 66, ${flip ? 128 : 72} 84 Z" fill="${ink}" opacity="0.92"/>`;
  if (plan.wings === 'grand') parts.push(wing(false), wing(true));
  if (plan.wings === 'small' || plan.wings === 'fin') {
    parts.push(`<path d="M82 70 C58 48 40 46 26 52 C42 62 58 76 78 84 Z" fill="${ink}" opacity="0.85"/>`);
    parts.push(`<path d="M118 70 C142 48 160 46 174 52 C158 62 142 76 122 84 Z" fill="${ink}" opacity="0.85"/>`);
  }
  if (plan.body === 'quad') {
    parts.push(`<ellipse cx="100" cy="96" rx="46" ry="26" fill="${ink}"/>`);
    parts.push(`<rect x="66" y="108" width="10" height="26" rx="5" fill="${ink}"/><rect x="124" y="108" width="10" height="26" rx="5" fill="${ink}"/>`);
    parts.push(`<circle cx="142" cy="76" r="20" fill="${ink}"/>`);
    if (plan.snout) parts.push(`<path d="M156 72 L182 82 L156 92 Z" fill="${ink}"/>`);
    if (plan.tusks) parts.push(`<path d="M168 88 q10 -2 12 -14 q-12 2 -14 10 Z" fill="${eye}"/>`);
    if (plan.tail === 'up') parts.push(`<path d="M56 88 C38 78 34 58 44 44 C52 60 58 72 66 80 Z" fill="${ink}"/>`);
    parts.push(`<circle cx="148" cy="72" r="3.4" fill="${eye}"/>`);
  } else if (plan.body === 'serpent') {
    parts.push(`<path d="M30 128 C60 96 84 128 106 100 C124 78 104 58 122 40 L142 30 L138 52 C156 66 146 96 122 116 C96 138 56 140 30 128 Z" fill="${ink}"/>`);
    parts.push(`<circle cx="132" cy="40" r="3.6" fill="${eye}"/>`);
    parts.push(`<path d="M142 34 l16 -4 l-12 8 Z" fill="${rim}"/>`);
  } else if (plan.body === 'bird') {
    parts.push(`<ellipse cx="100" cy="92" rx="30" ry="34" fill="${ink}"/>`);
    parts.push(`<circle cx="100" cy="52" r="17" fill="${ink}"/>`);
    parts.push(`<path d="M112 50 L140 58 L112 66 Z" fill="${rim}"/>`);
    if (plan.tail === 'plume') parts.push(`<path d="M84 120 C70 138 54 142 40 140 C56 128 68 118 78 108 Z M100 124 C96 142 84 150 72 152 C84 140 92 128 96 116 Z" fill="${ink}" opacity="0.9"/>`);
    parts.push(`<circle cx="105" cy="49" r="3.4" fill="${eye}"/>`);
  } else if (plan.body === 'tree') {
    parts.push(`<path d="M88 140 L94 84 L82 60 L96 76 L100 44 L106 76 L120 58 L108 84 L114 140 Z" fill="${ink}"/>`);
    parts.push(`<circle cx="100" cy="42" r="34" fill="${ink}"/><circle cx="68" cy="58" r="22" fill="${ink}"/><circle cx="134" cy="56" r="24" fill="${ink}"/>`);
    parts.push(`<circle cx="92" cy="96" r="3.4" fill="${eye}"/><circle cx="110" cy="96" r="3.4" fill="${eye}"/>`);
  } else if (plan.body === 'hood') {
    parts.push(`<path d="M100 26 C124 26 134 52 132 84 L140 140 L60 140 L68 84 C66 52 76 26 100 26 Z" fill="${ink}"/>`);
    parts.push(`<ellipse cx="100" cy="58" rx="17" ry="20" fill="#140d24"/>`);
    parts.push(`<circle cx="93" cy="56" r="3.2" fill="${rim}"/><circle cx="107" cy="56" r="3.2" fill="${rim}"/>`);
    if (plan.staff) parts.push(`<rect x="140" y="44" width="5" height="96" rx="2.5" fill="${ink}"/><circle cx="142" cy="38" r="10" fill="${rim}"/>`);
    if (plan.halo) parts.push(`<ellipse cx="100" cy="18" rx="20" ry="6" fill="none" stroke="${rim}" stroke-width="4"/>`);
  } else if (plan.body === 'hulk') {
    parts.push(`<path d="M62 140 L66 78 C66 52 80 38 100 38 C120 38 134 52 134 78 L138 140 Z" fill="${ink}"/>`);
    parts.push(`<path d="M66 76 C44 84 34 106 38 128 L58 124 C56 106 60 92 70 86 Z" fill="${ink}"/>`);
    parts.push(`<path d="M134 76 C156 84 166 106 162 128 L142 124 C144 106 140 92 130 86 Z" fill="${ink}"/>`);
    parts.push(`<circle cx="88" cy="60" r="4" fill="${eye}"/><circle cx="112" cy="60" r="4" fill="${eye}"/>`);
    parts.push(`<path d="M86 76 q14 8 28 0" stroke="${eye}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`);
  } else { // round
    parts.push(`<ellipse cx="100" cy="96" rx="38" ry="40" fill="${ink}"/>`);
    parts.push(`<circle cx="86" cy="88" r="5" fill="${eye}"/><circle cx="114" cy="88" r="5" fill="${eye}"/>`);
    parts.push(`<path d="M88 108 q12 8 24 0" stroke="${eye}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`);
    if (plan.tail === 'curl') parts.push(`<path d="M136 116 C158 116 164 96 152 86 C162 102 150 108 138 104 Z" fill="${ink}"/>`);
  }
  if (plan.horns) {
    parts.push(`<path d="M78 44 C66 30 62 16 66 4 C76 16 84 28 88 40 Z" fill="${rim}"/>`);
    parts.push(`<path d="M122 44 C134 30 138 16 134 4 C124 16 116 28 112 40 Z" fill="${rim}"/>`);
  }
  if (plan.ears === 'point' && plan.body !== 'quad') {
    parts.push(`<path d="M70 62 L52 34 L82 46 Z" fill="${ink}"/><path d="M130 62 L148 34 L118 46 Z" fill="${ink}"/>`);
  }
  if (plan.crown === 'antler') {
    parts.push(`<path d="M84 40 C74 24 66 18 54 16 M74 28 L62 30 M80 34 L70 40" stroke="${rim}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    parts.push(`<path d="M116 40 C126 24 134 18 146 16 M126 28 L138 30 M120 34 L130 40" stroke="${rim}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
  }
  if (plan.crown === 'coral' || plan.crown === 'flame' || plan.crown === 'storm') {
    for (let i = 0; i < 5; i++) {
      const x = 72 + i * 14;
      const h = 18 + hash(seed + i) * 20;
      parts.push(`<path d="M${x} 44 q4 -${h} 10 -${h + 6} q2 ${h - 4} 4 ${h + 4} Z" fill="${rim}"/>`);
    }
  }
  if (plan.crest === true || plan.crest === 'mohawk' || plan.crest === 'sprout') {
    parts.push(`<path d="M100 40 C92 24 96 10 108 2 C110 16 108 30 106 42 Z" fill="${rim}"/>`);
    if (plan.crest === 'sprout') parts.push(`<path d="M100 42 C88 32 76 32 66 38 C76 48 90 50 100 46 Z" fill="${rim}"/>`);
  }
  return parts.join('');
}

// Spell scenes: a bold central emblem with radiating suit energy.
function spellSvg(art, suit, seed) {
  const c = suit.color; const rim = suit.glow; const ink = suit.deep;
  const rays = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + hash(seed + i) * 0.4;
    const r1 = 34; const r2 = 58 + hash(seed + 'r' + i) * 26;
    rays.push(`<line x1="${100 + Math.cos(a) * r1}" y1="${74 + Math.sin(a) * r1 * 0.8}" x2="${100 + Math.cos(a) * r2}" y2="${74 + Math.sin(a) * r2 * 0.8}" stroke="${rim}" stroke-width="5" stroke-linecap="round" opacity="0.75"/>`);
  }
  const emblems = {
    bolt: `<path d="M108 14 L72 82 L98 82 L84 134 L132 58 L104 58 Z" fill="${rim}" stroke="${ink}" stroke-width="3"/>`,
    wildfire: `<path d="M100 8 C112 38 140 48 140 86 a40 40 0 1 1 -80 0 C60 56 84 44 88 22 C94 36 102 42 108 42 C102 30 100 18 100 8 Z" fill="${c}"/><path d="M100 58 C108 76 122 82 122 100 a22 22 0 1 1 -44 0 C78 84 94 76 100 58 Z" fill="${rim}"/>`,
    stoke: `<circle cx="100" cy="78" r="34" fill="${c}"/><path d="M100 30 C106 50 122 56 122 78 a22 22 0 1 1 -44 0 C78 58 94 50 100 30 Z" fill="${rim}"/>`,
    rain: `<path d="M62 62 a26 26 0 1 1 10 -50 a30 30 0 0 1 56 8 a22 22 0 1 1 -6 42 Z" fill="${ink}"/>`
      + [70, 92, 114, 134].map((x) => `<line x1="${x}" y1="82" x2="${x - 8}" y2="118" stroke="${rim}" stroke-width="6" stroke-linecap="round"/>`).join(''),
    insight: `<ellipse cx="100" cy="74" rx="52" ry="30" fill="${ink}"/><circle cx="100" cy="74" r="20" fill="${rim}"/><circle cx="100" cy="74" r="9" fill="#140d24"/>`,
    undertow: `<path d="M100 74 m-8 0 a8 8 0 1 1 16 0 a18 18 0 1 1 -18 -18 a32 32 0 1 1 32 32 a48 48 0 1 1 -48 -48" fill="none" stroke="${rim}" stroke-width="8" stroke-linecap="round"/>`,
    bark: `<path d="M100 10 L140 34 L140 84 C140 112 122 130 100 140 C78 130 60 112 60 84 L60 34 Z" fill="${ink}"/><path d="M100 26 L126 42 L126 82 C126 102 114 116 100 124 C86 116 74 102 74 82 L74 42 Z" fill="${c}"/>`,
    overgrowth: `<path d="M100 140 C100 96 100 70 100 40" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>`
      + `<path d="M100 84 C76 84 58 68 54 42 C80 44 98 58 100 84 Z" fill="${c}"/><path d="M100 64 C124 64 142 48 146 22 C120 24 102 38 100 64 Z" fill="${rim}"/>`,
    roots: `<path d="M40 140 C50 96 74 84 100 84 C126 84 150 96 160 140 L138 140 C132 112 118 102 100 102 C82 102 68 112 62 140 Z" fill="${ink}"/><circle cx="100" cy="64" r="24" fill="${c}"/>`,
    gust: `<path d="M30 52 H128 a16 16 0 1 0 -16 -16 M20 84 H150 a16 16 0 1 1 -16 16 M44 114 H112" fill="none" stroke="${rim}" stroke-width="9" stroke-linecap="round"/>`,
    wind: `<path d="M100 16 a58 58 0 1 1 -58 58" fill="none" stroke="${rim}" stroke-width="9" stroke-linecap="round"/><path d="M34 44 L42 78 L74 62 Z" fill="${c}"/>`,
    cyclone: `<path d="M52 26 H148 L118 62 H140 L104 96 H122 L100 140 L82 96 H96 L66 62 H86 Z" fill="${c}" opacity="0.95"/>`,
  };
  return rays.join('') + (emblems[art] || emblems.bolt);
}

// Full art window for a card: suit-tinted sky, moon, hills, the subject.
export function cardArt(card) {
  const suit = SUITS[card.suit];
  const seed = card.id;
  const gid = `sky-${card.id}`;
  const stars = [];
  for (let i = 0; i < 14; i++) {
    const x = hash(seed + 'x' + i) * 200;
    const y = hash(seed + 'y' + i) * 84;
    const r = 0.9 + hash(seed + 's' + i) * 1.6;
    stars.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#ffffff" opacity="${(0.35 + hash(seed + i) * 0.55).toFixed(2)}"/>`);
  }
  const moonX = 24 + hash(seed + 'moon') * 150;
  const subject = card.kind === 'minion'
    ? creatureSvg(CREATURES[card.art] || CREATURES.imp, suit, seed)
    : spellSvg(card.art, suit, seed);
  return `<svg class="card-art" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${suit.deep}"/><stop offset="0.62" stop-color="${suit.color}"/>`
    + `<stop offset="1" stop-color="${suit.glow}"/></linearGradient></defs>`
    + `<rect width="200" height="150" fill="url(#${gid})"/>`
    + stars.join('')
    + `<circle cx="${moonX.toFixed(0)}" cy="30" r="15" fill="#fff6dd" opacity="0.92"/>`
    + `<path d="M0 122 C40 104 70 118 104 110 C140 102 168 112 200 104 L200 150 L0 150 Z" fill="${suit.deep}" opacity="0.55"/>`
    + subject
    + `</svg>`;
}

// Duelist portrait: hooded silhouette with the duelist's motif and eyes.
export function portraitSvg(duelist, size = 84) {
  const { hue, motif, eyes } = duelist.portrait;
  const robe = `hsl(${hue} 55% 26%)`;
  const trim = `hsl(${hue} 90% 64%)`;
  const eyeColor = motif === 'mask' ? '#ffd76a' : trim;
  const eyeShapes = {
    round: '<circle cx="42" cy="46" r="4" fill="' + eyeColor + '"/><circle cx="58" cy="46" r="4" fill="' + eyeColor + '"/>',
    calm: '<path d="M36 46 q6 4 12 0 M52 46 q6 4 12 0" stroke="' + eyeColor + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
    heavy: '<path d="M35 42 h13 M52 42 h13" stroke="' + eyeColor + '" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="49" r="3" fill="' + eyeColor + '"/><circle cx="58" cy="49" r="3" fill="' + eyeColor + '"/>',
    sharp: '<path d="M35 43 l13 4 M65 43 l-13 4" stroke="' + eyeColor + '" stroke-width="3.6" stroke-linecap="round"/>',
    hollow: '<ellipse cx="42" cy="46" rx="5" ry="7" fill="#0a0616"/><ellipse cx="58" cy="46" rx="5" ry="7" fill="#0a0616"/><circle cx="42" cy="46" r="1.8" fill="' + eyeColor + '"/><circle cx="58" cy="46" r="1.8" fill="' + eyeColor + '"/>',
  };
  const motifSvg = motif === 'mask'
    ? `<ellipse cx="50" cy="44" rx="21" ry="26" fill="#efe6d0"/><path d="M50 18 v52 M32 34 q18 10 36 0" stroke="#b9a888" stroke-width="2.4" fill="none"/>`
    : `<ellipse cx="50" cy="46" rx="17" ry="20" fill="#160f28"/>`;
  return `<svg class="portrait" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">`
    + `<defs><radialGradient id="pg-${duelist.id}" cx="0.5" cy="0.34" r="0.85">`
    + `<stop offset="0" stop-color="hsl(${hue} 70% 42%)"/><stop offset="1" stop-color="hsl(${hue} 65% 14%)"/></radialGradient></defs>`
    + `<rect width="100" height="100" fill="url(#pg-${duelist.id})"/>`
    + `<path d="M50 8 C72 8 82 30 80 56 L88 100 L12 100 L20 56 C18 30 28 8 50 8 Z" fill="${robe}"/>`
    + motifSvg + (eyeShapes[eyes] || eyeShapes.round)
    + `<path d="M30 100 C36 82 44 76 50 76 C56 76 64 82 70 100 Z" fill="${trim}" opacity="0.85"/>`
    + `</svg>`;
}

// Card back: deep violet weave with the four suit glyphs in a diamond.
export function cardBackSvg() {
  return `<svg class="card-back-art" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `<rect width="100" height="140" fill="#241243"/>`
    + `<rect x="6" y="6" width="88" height="128" rx="8" fill="none" stroke="#8f6fe8" stroke-width="2"/>`
    + `<path d="M50 22 L78 70 L50 118 L22 70 Z" fill="none" stroke="#5a3fa8" stroke-width="2.4"/>`
    + `<circle cx="50" cy="70" r="17" fill="#31205e" stroke="#c9a8ff" stroke-width="2"/>`
    + `<path d="M50 56 C53 63 58 65 58 72 a8 8 0 1 1 -16 0 C42 66 47 63 48 59 C49 62 50.6 63 51.6 63 C51 60.6 50.4 58.4 50 56 Z" fill="#ffb03a"/>`
    + `</svg>`;
}
