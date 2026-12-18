// The card pool: 36 original cards, nine per suit (six minions, three
// spells). Every card is data — rules.js interprets `effect` and
// `battlecry`, art.js draws `art` as a procedural scene.

function minion(id, suit, name, cost, attack, health, keywords, art, extra = {}) {
  return { id, suit, name, cost, kind: 'minion', attack, health, keywords, art, ...extra };
}
function spell(id, suit, name, cost, text, effect, art) {
  return { id, suit, name, cost, kind: 'spell', text, effect, art };
}

export const CARDS = [
  // ---- Ember: aggression and Sparks that burn on death ----
  minion('cinder-imp', 'ember', 'Cinder Imp', 1, 2, 1, ['spark'], 'imp', { spark: 1 }),
  minion('ash-hound', 'ember', 'Ash Hound', 2, 3, 2, [], 'hound'),
  minion('ember-acolyte', 'ember', 'Ember Acolyte', 2, 2, 3, ['spark'], 'acolyte', { spark: 2 }),
  minion('magma-brute', 'ember', 'Magma Brute', 4, 5, 4, [], 'brute'),
  minion('pyre-phoenix', 'ember', 'Pyre Phoenix', 5, 4, 4, ['swift', 'spark'], 'phoenix', { spark: 2 }),
  minion('furnace-heart', 'ember', 'Heart of the Furnace', 7, 8, 7, ['spark'], 'golem', { spark: 3 }),
  spell('kindling-bolt', 'ember', 'Kindling Bolt', 1, 'Deal 2 damage to any target.',
    { kind: 'damage_any', amount: 2 }, 'bolt'),
  spell('wildfire', 'ember', 'Wildfire', 3, 'Deal 2 damage to all enemy minions.',
    { kind: 'damage_all_enemy', amount: 2 }, 'wildfire'),
  spell('stoke-flames', 'ember', 'Stoke the Flames', 2, 'Give a friendly minion +2/+2.',
    { kind: 'buff', attack: 2, health: 2 }, 'stoke'),

  // ---- Tide: Wards, Leech, draw and healing ----
  minion('puddle-sprite', 'tide', 'Puddle Sprite', 1, 1, 2, ['ward'], 'sprite'),
  minion('reef-mender', 'tide', 'Reef Mender', 2, 2, 2, ['leech'], 'mender'),
  minion('mistcaller', 'tide', 'Mistcaller', 3, 2, 4, [], 'caller',
    { battlecry: { kind: 'draw', amount: 1 }, text: 'When played, draw a card.' }),
  minion('coral-guardian', 'tide', 'Coral Guardian', 4, 3, 6, ['guard'], 'coral'),
  minion('riptide-serpent', 'tide', 'Riptide Serpent', 5, 5, 5, ['ward'], 'serpent'),
  minion('mother-of-tides', 'tide', 'Mother of Tides', 7, 6, 8, ['leech'], 'mother',
    { battlecry: { kind: 'heal_hero', amount: 6 }, text: 'When played, restore 6 life.' }),
  spell('healing-rain', 'tide', 'Healing Rain', 2, 'Restore 6 life to your duelist.',
    { kind: 'heal_hero', amount: 6 }, 'rain'),
  spell('deep-insight', 'tide', 'Deep Insight', 3, 'Draw 2 cards.',
    { kind: 'draw', amount: 2 }, 'insight'),
  spell('undertow', 'tide', 'Undertow', 2, 'Return an enemy minion to its owner\u2019s hand.',
    { kind: 'bounce' }, 'undertow'),

  // ---- Thorn: enormous bodies behind Guards ----
  minion('sproutling', 'thorn', 'Sproutling', 1, 1, 3, [], 'sprout'),
  minion('bramble-pup', 'thorn', 'Bramble Pup', 2, 2, 3, ['guard'], 'pup'),
  minion('thornback-boar', 'thorn', 'Thornback Boar', 3, 4, 4, [], 'boar'),
  minion('grove-warden', 'thorn', 'Grove Warden', 4, 3, 7, ['guard'], 'warden'),
  minion('antler-stag', 'thorn', 'Antler Stag', 5, 6, 5, [], 'stag'),
  minion('oldest-tree', 'thorn', 'The Oldest Tree', 7, 7, 10, ['guard'], 'tree'),
  spell('barkskin', 'thorn', 'Barkskin', 1, 'Give a friendly minion +0/+4 and Guard.',
    { kind: 'buff', attack: 0, health: 4, guard: true }, 'bark'),
  spell('overgrowth', 'thorn', 'Overgrowth', 3, 'Give all your minions +1/+2.',
    { kind: 'buff_all', attack: 1, health: 2 }, 'overgrowth'),
  spell('snaring-roots', 'thorn', 'Snaring Roots', 2, 'Deal 1 damage to an enemy minion and stun it.',
    { kind: 'stun', amount: 1 }, 'roots'),

  // ---- Gale: Swift tempo and second chances ----
  minion('dust-devil', 'gale', 'Dust Devil', 1, 2, 1, ['swift'], 'devil'),
  minion('sky-dancer', 'gale', 'Sky Dancer', 2, 2, 2, ['swift'], 'dancer'),
  minion('crosswind-rogue', 'gale', 'Crosswind Rogue', 3, 4, 2, ['swift'], 'rogue'),
  minion('storm-herald', 'gale', 'Storm Herald', 4, 4, 4, [], 'herald',
    { battlecry: { kind: 'damage_all_enemy', amount: 1 }, text: 'When played, deal 1 to all enemy minions.' }),
  minion('zephyr-roc', 'gale', 'Zephyr Roc', 5, 5, 4, ['swift'], 'roc'),
  minion('tempest-voice', 'gale', 'Voice of the Tempest', 7, 7, 6, ['swift', 'ward'], 'tempest'),
  spell('gust', 'gale', 'Gust', 1, 'Deal 1 damage to any target. Draw a card.',
    { kind: 'damage_any', amount: 1, draw: 1 }, 'gust'),
  spell('second-wind', 'gale', 'Second Wind', 2, 'Give a friendly minion +1/+1 and ready it to attack again.',
    { kind: 'buff', attack: 1, health: 1, ready: true }, 'wind'),
  spell('cyclone', 'gale', 'Cyclone', 4, 'Deal 3 damage to ALL minions.',
    { kind: 'damage_all', amount: 3 }, 'cyclone'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function cardsOfSuit(suit) {
  return CARDS.filter((c) => c.suit === suit);
}

// Human-readable rules text for a card face: its effect, or what its
// keywords mean, or the suit's creed for a plain body.
const KEYWORD_TEXT = {
  guard: 'Guard: must be attacked first.',
  swift: 'Swift: attacks at once.',
  leech: 'Leech: heals you as it hits.',
  ward: 'Ward: blocks one hit.',
};
export function cardText(card) {
  if (card.text) return card.text;
  const parts = (card.keywords || []).map((kw) =>
    kw === 'spark' ? `Spark ${card.spark}: burns foe on death.` : KEYWORD_TEXT[kw]);
  return parts.join(' ');
}

// Does this card need a chosen target when played, and of what sort?
// Returns null, 'any', 'friendly_minion' or 'enemy_minion'.
export function targetKind(card) {
  if (card.kind !== 'spell') return null;
  switch (card.effect.kind) {
    case 'damage_any': return 'any';
    case 'buff': return 'friendly_minion';
    case 'bounce': case 'stun': return 'enemy_minion';
    default: return null;
  }
}
