# Steelgarrison

An original base-building, army-merging strategy game for phones and desktop browsers. React for the interface, a small hand-written WebGL 2 renderer for the 3D world, and no image, model or sound files: everything you see and hear is made in code.

## Play

Open `Steelgarrison.html` in Chrome, Edge, Safari or Firefox. It is one self-contained file and works offline. Progress saves in that browser; Settings has a backup code for moving it.

## Develop

Needs Node 20 or newer.

```
npm install
npm run dev      # http://localhost:5173, rebuilds on refresh
npm run build    # writes Steelgarrison.html
npm test         # 23 rules tests, including a 6,000-step random playthrough
```

## Where things are

| Path | What it holds |
| --- | --- |
| `src/game/config.js` | Every balance number: buildings, units, research, shops, land |
| `src/game/rules.js` | Pure questions: costs, rates, limits, power, enemy armies |
| `src/game/store.js` | The only place state changes. Actions check, charge, change, then notify |
| `src/game/battle.js` | Battle simulation, separate from how it is drawn |
| `src/game/missions.js`, `world.js`, `audio.js` | Missions, the world map, synthesised sound |
| `src/gfx/` | Renderer, terrain, particles, models, and the base, world and battle scenes |
| `src/ui/` | HUD, screens, windows, icons, portraits |
| `src/styles.css` | Design system |
| `tests/` | Rules tests |

To retune the game, start with `config.js`. To add a building, add it there and give it a model in `src/gfx/models/buildings.js`.

## What is simulated

This is a single-player game. Rival bases, alliance members and their help requests are run by the game and labelled as AI. There are no servers, accounts or purchases. Saves live in the browser, so a player can edit them; online play would need a server that owns the state.

## Fonts

Archivo Black and Fira Sans, embedded under the SIL Open Font License.
