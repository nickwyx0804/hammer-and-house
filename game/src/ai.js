// The AI skip: it simulates a grid of candidate deliveries with the real
// physics (angle x weight x turn), scores the resting position each one
// leaves, and plays the best with a little human wobble. Draws, guards,
// freezes and takeouts all emerge from the position evaluation.
import { SHEET } from './config.js';
import { simulate } from './physics.js';
import { distToButton, inHouse, scoreEnd } from './scoring.js';

// How good is this resting position for `team`? Points dominate, then
// closeness to the button, then guards parked in front of the house.
export function evaluate(stones, team, stonesLeftAfter) {
  const other = team === 'red' ? 'yellow' : 'red';
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === team) value += result.points * 130;
  if (result.team === other) value -= result.points * 130;
  for (const s of stones) {
    if (!s.alive) continue;
    const d = distToButton(s);
    const sign = s.team === team ? 1 : -1;
    if (inHouse(s)) value += sign * Math.max(0, 175 - d) * 0.55;
    // A guard on the centre line in front of the house is worth having.
    const guardZone = s.x > SHEET.house.x - SHEET.houseR - 190
      && s.x < SHEET.house.x - SHEET.houseR + 10
      && Math.abs(s.y - SHEET.house.y) < 78;
    if (guardZone && !inHouse(s)) value += sign * 26;
  }
  // With the last stone of the end, only the score matters.
  if (stonesLeftAfter === 0) value = value * 0.25
    + (result.team === team ? result.points * 300 : result.team === other ? -result.points * 300 : 0);
  return value;
}

export function chooseShot(stones, team, stonesLeftAfter, rng = Math.random) {
  const baseAngle = Math.atan2(SHEET.house.y - SHEET.hack.y, SHEET.house.x - SHEET.hack.x);
  let best = null;
  for (const turn of [1, -1]) {
    for (let da = -0.075; da <= 0.0751; da += 0.0125) {
      for (let speed = 215; speed <= 545; speed += 22) {
        const shot = { team, angle: baseAngle + da, speed, turn };
        const { stones: after } = simulate(stones, shot, 1 / 30, 12);
        const value = evaluate(after, team, stonesLeftAfter);
        if (!best || value > best.value) best = { ...shot, value };
      }
    }
  }
  // Human wobble: the skip is good, not perfect.
  best.angle += (rng() - 0.5) * 0.0075;
  best.speed += (rng() - 0.5) * 13;
  return best;
}
