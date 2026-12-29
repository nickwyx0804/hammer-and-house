// Stone physics: ice friction, curl that grows as the stone slows, sweeping
// that cuts both, and elastic granite collisions. Pure functions, no DOM,
// so the AI can simulate hundreds of candidate shots with the same code.
import { SHEET, PHYSICS } from './config.js';

let nextId = 1;
export function makeStone(team, x, y) {
  return {
    id: nextId++, team, x, y, vx: 0, vy: 0,
    turn: 1, angle: -Math.PI / 2, spin: 0,
    alive: true, moving: false, touched: false, sweeping: false,
  };
}
export function cloneStones(stones) {
  return stones.map(s => ({ ...s }));
}
export function speedOf(s) { return Math.hypot(s.vx, s.vy); }
export function anyMoving(stones) {
  return stones.some(s => s.alive && speedOf(s) > PHYSICS.stopSpeed);
}

// Advance every stone by dt seconds. Returns collision events for sound/fx.
export function stepStones(stones, dt) {
  const events = [];
  for (const s of stones) {
    if (!s.alive) continue;
    const sp = speedOf(s);
    if (sp <= 0) continue;
    const ux = s.vx / sp, uy = s.vy / sp;
    // Curl bends the stone sideways, stronger as it slows down.
    const curlAmp = (s.sweeping ? PHYSICS.sweptCurl : PHYSICS.curl)
      * Math.min(1.1, Math.max(0.22, 1.18 - sp / 520));
    const px = -uy * s.turn, py = ux * s.turn; // right of travel when turn=+1
    s.vx += px * curlAmp * dt;
    s.vy += py * curlAmp * dt;
    // Ice friction opposes travel; a swept path is slicker.
    const drag = s.sweeping ? PHYSICS.sweptFriction : PHYSICS.friction;
    const sp2 = speedOf(s);
    const ns = Math.max(0, sp2 - drag * dt);
    if (ns <= PHYSICS.stopSpeed && sp2 < 26) { s.vx = 0; s.vy = 0; }
    else { s.vx *= ns / sp2; s.vy *= ns / sp2; }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt;
    s.spin *= Math.max(0, 1 - 0.25 * dt);
    // Out of play: across a side line or through the back of the house.
    if (s.y < SHEET.top + 6 || s.y > SHEET.bottom - 6 || s.x > SHEET.backX + SHEET.stoneR) {
      s.alive = false; s.vx = 0; s.vy = 0;
      events.push({ type: 'out', stone: s });
    }
  }
  // Granite collisions: equal masses, near-elastic, spin partly transferred.
  const r2 = SHEET.stoneR * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.alive) continue;
      let dx = b.x - a.x, dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      if (d >= r2 || d === 0) continue;
      dx /= d; dy /= d;
      const overlap = (r2 - d) / 2;
      a.x -= dx * overlap; a.y -= dy * overlap;
      b.x += dx * overlap; b.y += dy * overlap;
      const rel = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
      if (rel <= 0) continue;
      const impulse = rel * (1 + PHYSICS.restitution) / 2;
      a.vx -= impulse * dx; a.vy -= impulse * dy;
      b.vx += impulse * dx; b.vy += impulse * dy;
      a.touched = b.touched = true;
      const spinKick = ((a.vx - b.vx) * -dy + (a.vy - b.vy) * dx) * 0.004;
      a.spin += spinKick; b.spin -= spinKick;
      events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: rel });
    }
  }
  return events;
}

// Simulate a delivery on a clone until everything rests (AI + aim preview).
export function simulate(stones, shot, dt = 1 / 60, maxSeconds = 14) {
  const sim = cloneStones(stones);
  const s = makeStone(shot.team, SHEET.hack.x, SHEET.hack.y);
  s.vx = Math.cos(shot.angle) * shot.speed;
  s.vy = Math.sin(shot.angle) * shot.speed;
  s.turn = shot.turn;
  s.spin = shot.turn * 0.55;
  s.sweeping = !!shot.sweeping;
  sim.push(s);
  const path = [{ x: s.x, y: s.y }];
  let firstHit = null;
  const steps = Math.floor(maxSeconds / dt);
  for (let i = 0; i < steps; i++) {
    const ev = stepStones(sim, dt);
    if (!firstHit) {
      const hit = ev.find(e => e.type === 'hit');
      if (hit) firstHit = { x: hit.x, y: hit.y };
    }
    if (i % 4 === 0) path.push({ x: s.x, y: s.y });
    if (!anyMoving(sim)) break;
  }
  path.push({ x: s.x, y: s.y });
  return { stones: sim, delivered: s, path, firstHit };
}

// A stone that stops short of the hog line without touching anything is hogged.
export function applyHogRule(stone) {
  if (stone.alive && !stone.touched && stone.x < SHEET.hogX) {
    stone.alive = false;
    return true;
  }
  return false;
}
