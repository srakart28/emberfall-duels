# Emberfall Duels

![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/srakart28/emberfall-duels/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/srakart28/emberfall-duels/reward.svg)

An original four-suit card duel game, built for the make.fun bounty
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

**Emberfall Duels** — build Resonance, read their Intent, bring the Hollow
Dealer down. Climb a ladder of five duelists, each with their own suit and
temperament, from Pip the Spark-Keeper to the Hollow Dealer who deals from
every suit at once.

## How it plays

- **Four suits, told apart by colour and shape**: Ember ▲ burns, Tide ●
  heals and draws, Thorn ❧ walls up behind Guards, Gale ◎ strikes Swift.
  36 original cards — every face, portrait and sound drawn and synthesised
  by code; no image or audio files, no network.
- **Resonance**: play two cards of the same suit in one turn to trigger that
  suit's bonus — Ember burns the enemy duelist, Tide draws, Thorn grows your
  whole board, Gale readies a minion to attack again. Sequencing your hand
  is the game.
- **Intent**: the enemy's plan for next turn is shown on the table — face
  damage, trades, or a board flood — so every choice can be read and
  countered with Guards, healing or a pre-emptive trade.
- **Keywords**: Guard, Swift, Leech, Ward, Spark. Fatigue when the deck runs
  dry. Five deck archetypes (Ember Rush, Tide Control, Thorn Wall, Gale
  Tempo, Prism Mix) and a card gallery of all 36.
- Keyboard + mouse (1–7 pick a card, E ends the turn, H help, M mute),
  animated card flight, damage numbers, particle bursts and a WebAudio
  synth score of effects.

## Run it

Open `game/index.html` in a desktop browser — it plays fully offline from
static files. To hand the entry in, `node main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

## Layout

- `main.ts` — the hand-in program (validates, copies, builds the dossier)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `game/index.html` — page shell and all styling
- `game/src/config.js` — suits, ladder, balance numbers
- `game/src/cards.js` — the 36-card pool
- `game/src/deck.js` — deck recipes, shuffle, seeded RNG
- `game/src/state.js` / `rules.js` — duel state and the rules engine
- `game/src/ai.js` — opponent brain and the Intent reader
- `game/src/art.js` — procedural SVG card art and portraits
- `game/src/render.js` / `screens.js` — duel table and menu screens
- `game/src/anim.js` / `audio.js` / `input.js` — feel, synth sound, controls
- `screenshots/` — four real renders of the game

## License

MIT — see `LICENSE`.
