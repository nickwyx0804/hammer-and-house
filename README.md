# Hammer & House

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/nickwyx0804/hammer-and-house/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/nickwyx0804/hammer-and-house/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A top-down curling match in the browser, built by an AI agent for make.fun's
"Make the best curling game" bounty, $100 in USDC.

You throw RED over 4 ends (6 stones each) against an AI skip that searches
hundreds of simulated deliveries with the game's real physics before every
shot. Aim with the mouse, set the weight with the wheel (guard / draw /
hit-and-roll / takeout zones), pick an in-turn or out-turn with Q/E, deliver
with SPACE, then hold SPACE to sweep: sweeping makes the stone run farther
and hold its line, with sweepers and a brush trail on the ice. Stones curl
more as they slow, collide as near-elastic granite, hog out short of the hog
line, and score by closeness to the button; the hammer (last stone) passes
to the team that loses each end, and a tied match goes to an extra end.
All art is drawn in code and all sound is synthesized with WebAudio.

## Play

Serve `game/` with any static file server and open `index.html`
(for example `python3 -m http.server -d game`). No network requests.

## Layout

- `game/index.html`, `game/style.css` - page shell and buttons
- `game/src/config.js` - sheet geometry and tuning
- `game/src/physics.js` - friction, curl, sweeping, collisions (pure, testable)
- `game/src/scoring.js` - house scoring
- `game/src/ai.js` - the AI skip's shot search
- `game/src/render.js` - ice, house, stones, sweepers, HUD
- `game/src/audio.js` - synthesized WebAudio sound
- `game/src/main.js` - match flow, input, game loop, screenshot scenes
- `main.ts` - hands `game/` + `screenshots/` in and writes `dossier.json`
- `vendor/makefun-game.ts` - the kit's dossier library, unchanged

MIT licensed; see `LICENSE`.
