// Emberfall Duels — the four suits, the ladder of duelists, and every
// balance number the rules read. One place to tune the whole game.

export const SUITS = {
  ember: {
    id: 'ember', name: 'Ember', shape: 'flame',
    color: '#ff7a2f', deep: '#8f2d07', glow: '#ffb03a', ink: '#fff3e2',
    creed: 'Burn bright, burn first.',
    resonance: 'deal 2 damage to the enemy duelist',
  },
  tide: {
    id: 'tide', name: 'Tide', shape: 'droplet',
    color: '#2fb7ff', deep: '#0a4d7a', glow: '#7fe0ff', ink: '#e8f7ff',
    creed: 'The deep always answers.',
    resonance: 'draw a card',
  },
  thorn: {
    id: 'thorn', name: 'Thorn', shape: 'leaf',
    color: '#57d95e', deep: '#1c5c26', glow: '#a8f07a', ink: '#eefce8',
    creed: 'Grow slow. Stand forever.',
    resonance: 'give your minions +1/+1',
  },
  gale: {
    id: 'gale', name: 'Gale', shape: 'spiral',
    color: '#b98cff', deep: '#4a2a86', glow: '#d9c2ff', ink: '#f4efff',
    creed: 'Never where they strike.',
    resonance: 'ready a friendly minion to attack again',
  },
};

export const SUIT_ORDER = ['ember', 'tide', 'thorn', 'gale'];

export const RULES = {
  heroLife: 30,
  openingHand: 4,
  handLimit: 7,
  boardLimit: 4,
  maxEmbers: 8,
  deckSize: 24,
};

// The ladder: five duelists between the player and the Hollow Dealer.
// skill 0..1 steers the AI brain (see ai.js); life and deck grow as you climb.
export const LADDER = [
  {
    id: 'pip', name: 'Pip the Spark-Keeper', suit: 'ember', life: 24, skill: 0.35,
    title: 'Keeper of the first flame',
    taunt: 'Mind your eyebrows, friend!',
    portrait: { hue: 24, motif: 'flame', eyes: 'round' },
  },
  {
    id: 'brine', name: 'Sister Brine', suit: 'tide', life: 27, skill: 0.5,
    title: 'Voice of the drowned bell',
    taunt: 'The tide has already decided.',
    portrait: { hue: 202, motif: 'droplet', eyes: 'calm' },
  },
  {
    id: 'mossback', name: 'Old Mossback', suit: 'thorn', life: 30, skill: 0.62,
    title: 'The grove that walks',
    taunt: 'Roots remember every duel.',
    portrait: { hue: 128, motif: 'leaf', eyes: 'heavy' },
  },
  {
    id: 'vex', name: 'Vex of the Crosswind', suit: 'gale', life: 29, skill: 0.78,
    title: 'Untouchable, allegedly',
    taunt: 'Catch me and the pot is yours.',
    portrait: { hue: 268, motif: 'spiral', eyes: 'sharp' },
  },
  {
    id: 'dealer', name: 'The Hollow Dealer', suit: 'prism', life: 38, skill: 0.95,
    title: 'It deals from every suit',
    taunt: 'Every card you play, I have already seen.',
    portrait: { hue: 280, motif: 'mask', eyes: 'hollow' },
  },
];

// Deck archetypes the player picks from on the title screen.
export const ARCHETYPES = [
  { id: 'ember', name: 'Ember Rush', suit: 'ember', blurb: 'Fast minions, burning Sparks, face damage. End it before it starts.' },
  { id: 'tide', name: 'Tide Control', suit: 'tide', blurb: 'Wards, healing and card draw. Outlast, then drown them.' },
  { id: 'thorn', name: 'Thorn Wall', suit: 'thorn', blurb: 'Huge Guards and growing roots. An immovable forest.' },
  { id: 'gale', name: 'Gale Tempo', suit: 'gale', blurb: 'Swift strikers that hit the turn they land. Blink and bleed.' },
  { id: 'prism', name: 'Prism Mix', suit: 'prism', blurb: 'All four suits in one deck. Every Resonance within reach.' },
];

export const KEYWORDS = {
  guard: { name: 'Guard', text: 'Enemies must attack this first.' },
  swift: { name: 'Swift', text: 'Can attack the turn it is played.' },
  leech: { name: 'Leech', text: 'Damage it deals heals your duelist.' },
  ward: { name: 'Ward', text: 'Blocks the first damage it would take.' },
  spark: { name: 'Spark', text: 'When it dies, deal its Spark to the enemy duelist.' },
};
