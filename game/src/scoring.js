// End scoring: the team with the stone closest to the button counts every
// stone of theirs that sits closer than the opponent's best, inside the house.
import { SHEET } from './config.js';

export function distToButton(s) {
  return Math.hypot(s.x - SHEET.house.x, s.y - SHEET.house.y);
}
export function inHouse(s) {
  return s.alive && distToButton(s) <= SHEET.houseR + SHEET.stoneR;
}
export function shotStone(stones) {
  let best = null;
  for (const s of stones) {
    if (!inHouse(s)) continue;
    if (!best || distToButton(s) < distToButton(best)) best = s;
  }
  return best;
}
// Returns { team, points, counting: [stoneIds] } or a blank end.
export function scoreEnd(stones) {
  const shot = shotStone(stones);
  if (!shot) return { team: null, points: 0, counting: [] };
  const other = shot.team === 'red' ? 'yellow' : 'red';
  const oppBest = Math.min(
    ...stones.filter(s => s.team === other && inHouse(s)).map(distToButton),
    Infinity,
  );
  const counting = stones.filter(
    s => s.team === shot.team && inHouse(s) && distToButton(s) < oppBest,
  );
  return { team: shot.team, points: counting.length, counting: counting.map(s => s.id) };
}
