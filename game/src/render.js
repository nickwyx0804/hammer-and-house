// All drawing: pebbled ice, painted house, granite stones with coloured
// handles, sweepers and their brush trail, the predicted line, and a
// scoreboard HUD showing end, hammer, stones left and the running score.
import { VIEW, SHEET, TEAMS, WEIGHT, weightLabel } from './config.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
function seeded(seed) { // deterministic speckle so the ice never shimmers
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export function makeIceCanvas() {
  const c = document.createElement('canvas');
  c.width = VIEW.w; c.height = VIEW.h;
  const g = c.getContext('2d');
  const rnd = seeded(20261228);
  // Arena surround
  const bg = g.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#0b1d33'); bg.addColorStop(1, '#071426');
  g.fillStyle = bg; g.fillRect(0, 0, VIEW.w, VIEW.h);
  // Ice sheet
  const ice = g.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#dceef7'); ice.addColorStop(0.5, '#eef7fb'); ice.addColorStop(1, '#d7e9f4');
  g.fillStyle = ice;
  roundRect(g, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 18);
  g.fill();
  g.save();
  roundRect(g, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 18);
  g.clip();
  // Pebble texture + skate scratches
  for (let i = 0; i < 5200; i++) {
    const x = SHEET.left + rnd() * (SHEET.right - SHEET.left);
    const y = SHEET.top + rnd() * (SHEET.bottom - SHEET.top);
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(140,175,200,0.28)';
    g.fillRect(x, y, 1.6, 1.6);
  }
  g.strokeStyle = 'rgba(120,160,190,0.16)'; g.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const x = SHEET.left + rnd() * 1100, y = SHEET.top + rnd() * 520;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + 40 + rnd() * 90, y + (rnd() - 0.5) * 46, x + 110 + rnd() * 130, y + (rnd() - 0.5) * 60);
    g.stroke();
  }
  // Painted lines
  g.strokeStyle = 'rgba(37,99,235,0.55)'; g.lineWidth = 3;
  line(g, SHEET.left + 8, SHEET.house.y, SHEET.right - 8, SHEET.house.y); // centre line
  g.strokeStyle = 'rgba(220,38,38,0.75)'; g.lineWidth = 5;
  line(g, SHEET.hogX, SHEET.top + 6, SHEET.hogX, SHEET.bottom - 6);       // hog line
  g.strokeStyle = 'rgba(15,45,80,0.6)'; g.lineWidth = 3;
  line(g, SHEET.house.x, SHEET.top + 6, SHEET.house.x, SHEET.bottom - 6); // tee line
  line(g, SHEET.backX, SHEET.top + 6, SHEET.backX, SHEET.bottom - 6);     // back line
  // The house: 12ft blue, 8ft white, 4ft red, button
  ring(g, SHEET.houseR, '#2563eb');
  ring(g, 104, '#f8fafc');
  ring(g, 60, '#dc2626');
  ring(g, 23, '#f8fafc');
  g.fillStyle = '#dc2626';
  g.beginPath(); g.arc(SHEET.house.x, SHEET.house.y, 7, 0, Math.PI * 2); g.fill();
  // Hacks (footholds) at the delivery end
  g.fillStyle = '#334155';
  for (const dy of [-16, 16]) {
    roundRect(g, SHEET.hack.x - 26, SHEET.hack.y + dy - 5, 34, 10, 4); g.fill();
  }
  g.fillStyle = 'rgba(15,45,80,0.55)';
  g.font = `700 15px ${FONT}`; g.textAlign = 'center';
  g.fillText('HOG LINE', SHEET.hogX, SHEET.top + 26);
  g.fillText('HOUSE', SHEET.house.x, SHEET.house.y + SHEET.houseR + 24);
  g.restore();
  // Boards with rink advertising
  g.fillStyle = '#0f2d50';
  g.fillRect(SHEET.left, SHEET.top - 15, SHEET.right - SHEET.left, 13);
  g.fillRect(SHEET.left, SHEET.bottom + 2, SHEET.right - SHEET.left, 13);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.font = `800 10px ${FONT}`; g.textAlign = 'center';
  const ads = 'FROSTLINE  •  HAMMER & HOUSE  •  PEBBLE & GRANITE  •  NORTH SHEET CURLING CLUB  •  ';
  g.fillText(ads.repeat(2), VIEW.w / 2, SHEET.top - 5);
  g.fillText(ads.repeat(2), VIEW.w / 2, SHEET.bottom + 12);
  return c;
}
function ring(g, r, color) {
  g.beginPath(); g.arc(SHEET.house.x, SHEET.house.y, r, 0, Math.PI * 2);
  g.fillStyle = color; g.globalAlpha = 0.92; g.fill(); g.globalAlpha = 1;
  g.strokeStyle = 'rgba(15,45,80,0.25)'; g.lineWidth = 1.5; g.stroke();
}
function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function drawStone(g, s, t, counting) {
  const r = SHEET.stoneR;
  // Shadow
  g.fillStyle = 'rgba(15,45,80,0.30)';
  g.beginPath(); g.ellipse(s.x + 4, s.y + 7, r * 1.02, r * 0.82, 0, 0, Math.PI * 2); g.fill();
  if (counting) { // gold halo on stones that are scoring
    g.strokeStyle = `rgba(245,179,1,${0.65 + 0.3 * Math.sin(t * 5)})`;
    g.lineWidth = 4;
    g.beginPath(); g.arc(s.x, s.y, r + 6, 0, Math.PI * 2); g.stroke();
  }
  // Granite body
  const body = g.createRadialGradient(s.x - 7, s.y - 8, 3, s.x, s.y, r);
  body.addColorStop(0, '#f4f1ea'); body.addColorStop(0.62, '#cfc9bd'); body.addColorStop(1, '#8d877a');
  g.fillStyle = body;
  g.beginPath(); g.arc(s.x, s.y, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(70,64,54,0.65)'; g.lineWidth = 1.6; g.stroke();
  // Striking band + speckle, rotating with the stone
  g.save(); g.translate(s.x, s.y); g.rotate(s.angle);
  g.strokeStyle = 'rgba(90,84,72,0.55)'; g.lineWidth = 3;
  g.beginPath(); g.arc(0, 0, r - 4.5, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(90,84,72,0.5)';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.399, d = 5 + (i % 4) * 3.4;
    g.fillRect(Math.cos(a) * d, Math.sin(a) * d, 2, 2);
  }
  // Handle: two posts and a coloured grip
  const team = TEAMS[s.team];
  g.fillStyle = team.dark;
  g.beginPath(); g.arc(-10, 0, 4.4, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(10, 0, 4.4, 0, Math.PI * 2); g.fill();
  const grip = g.createLinearGradient(-13, -6, 13, 6);
  grip.addColorStop(0, team.handle); grip.addColorStop(1, team.dark);
  g.fillStyle = grip;
  roundRect(g, -14, -5.5, 28, 11, 5.5); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.4)';
  roundRect(g, -12, -4.5, 24, 3.4, 1.7); g.fill();
  g.restore();
  // Ice shine
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.beginPath(); g.ellipse(s.x - 8, s.y - 10, 6, 3.4, -0.7, 0, Math.PI * 2); g.fill();
}

// Two sweepers working the ice in front of a running stone.
export function drawSweepers(g, s, t) {
  const sp = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / sp, uy = s.vy / sp;
  const team = TEAMS[s.team];
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 36 - uy * side * 38;
    const by = s.y + uy * 36 + ux * side * 38;
    const bob = Math.sin(t * 11 + side * 2) * 2.4;
    // Broom, scrubbing side to side ahead of the stone
    const scrub = Math.sin(t * 13 + side) * 13;
    const hx = s.x + ux * 30 - uy * (side * 6 + scrub);
    const hy = s.y + uy * 30 + ux * (side * 6 + scrub);
    g.strokeStyle = '#7c5a2e'; g.lineWidth = 3.4;
    line(g, bx, by - 8 + bob, hx, hy);
    g.save(); g.translate(hx, hy); g.rotate(Math.atan2(uy, ux));
    g.fillStyle = '#e8b13c'; roundRect(g, -4, -15, 9, 30, 3); g.fill();
    g.fillStyle = 'rgba(120,80,20,0.6)';
    for (let i = -12; i <= 12; i += 4) g.fillRect(3, i, 3.4, 2);
    g.restore();
    // Sweeper: jacket, head, cap
    g.fillStyle = 'rgba(15,45,80,0.28)';
    g.beginPath(); g.ellipse(bx + 3, by + 13, 13, 5.5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = team.jacket;
    roundRect(g, bx - 13, by - 14 + bob, 26, 30, 9); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillRect(bx - 13, by + 4 + bob, 26, 4.5);
    g.fillStyle = '#1e293b';
    g.fillRect(bx - 11, by + 16 + bob, 8, 13); g.fillRect(bx + 3, by + 16 + bob, 8, 13);
    g.fillStyle = '#f2c49b';
    g.beginPath(); g.arc(bx, by - 23 + bob, 9.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = team.dark;
    g.beginPath(); g.arc(bx, by - 25 + bob, 10, Math.PI, Math.PI * 2); g.fill();
    g.fillRect(bx - 10, by - 26 + bob, 20, 3.4);
  }
}

export function drawTrail(g, trail) {
  if (trail.length < 2) return;
  for (const [w, style] of [[48, 'rgba(255,255,255,0.30)'], [30, 'rgba(255,255,255,0.38)'], [11, 'rgba(255,255,255,0.55)']]) {
    g.strokeStyle = style; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(trail[0].x, trail[0].y);
    for (const p of trail) g.lineTo(p.x, p.y);
    g.stroke();
  }
}

export function drawAim(g, aim, t) {
  if (!aim) return;
  g.fillStyle = 'rgba(15,45,80,0.75)';
  aim.path.forEach((p, i) => {
    if (i % 2) return;
    g.beginPath(); g.arc(p.x, p.y, 3.1, 0, Math.PI * 2); g.fill();
  });
  if (aim.firstHit) {
    g.strokeStyle = '#dc2626'; g.lineWidth = 3.4;
    const { x, y } = aim.firstHit;
    line(g, x - 9, y - 9, x + 9, y + 9); line(g, x + 9, y - 9, x - 9, y + 9);
  } else if (aim.stop) {
    g.strokeStyle = `rgba(15,45,80,${0.6 + 0.35 * Math.sin(t * 6)})`;
    g.lineWidth = 3;
    g.beginPath(); g.arc(aim.stop.x, aim.stop.y, SHEET.stoneR + 3, 0, Math.PI * 2); g.stroke();
  }
}

function teamChip(g, x, team, score, hasHammer, stonesLeft, active) {
  const w = 212, h = 62;
  g.fillStyle = active ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
  roundRect(g, x, 16, w, h, 12); g.fill();
  if (active) { g.strokeStyle = '#f5b301'; g.lineWidth = 2.4; g.stroke(); }
  g.fillStyle = TEAMS[team].handle;
  g.beginPath(); g.arc(x + 26, 40, 13, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.font = `800 19px ${FONT}`; g.textAlign = 'left';
  g.fillText(TEAMS[team].name, x + 48, 38);
  g.font = `700 11.5px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.75)';
  g.fillText(hasHammer ? 'HAMMER - last stone' : 'throws first', x + 48, 58);
  g.fillStyle = '#fff'; g.font = `900 40px ${FONT}`; g.textAlign = 'right';
  g.fillText(String(score), x + w - 16, 58);
  // Stones remaining this end
  for (let i = 0; i < stonesLeft; i++) {
    g.fillStyle = TEAMS[team].handle;
    g.beginPath(); g.arc(x + 14 + i * 17, 92, 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; g.stroke();
  }
}

export function drawHud(g, v) {
  const bar = g.createLinearGradient(0, 0, 0, 104);
  bar.addColorStop(0, '#10283f'); bar.addColorStop(1, '#0a1a2c');
  g.fillStyle = bar; g.fillRect(0, 0, VIEW.w, 104);
  g.fillStyle = '#f5b301'; g.fillRect(0, 102, VIEW.w, 2.5);
  g.textAlign = 'left'; g.fillStyle = '#fff';
  g.font = `900 27px ${FONT}`;
  g.fillText('HAMMER & HOUSE', 26, 44);
  g.font = `700 13.5px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.72)';
  g.fillText('curling - you are RED, the AI skip is YELLOW', 27, 68);
  g.font = `800 15px ${FONT}`; g.fillStyle = '#f5b301';
  g.fillText(v.extraEnd ? 'EXTRA END' : `END ${v.end} OF ${v.endsTotal}`, 27, 92);
  teamChip(g, 392, 'red', v.score.red, v.hammer === 'red', v.stonesLeft.red, v.turnTeam === 'red');
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = `900 22px ${FONT}`; g.textAlign = 'center';
  g.fillText('-', 640, 56);
  teamChip(g, 678, 'yellow', v.score.yellow, v.hammer === 'yellow', v.stonesLeft.yellow, v.turnTeam === 'yellow');
  // End-by-end mini scoreboard
  const sx = 912;
  g.font = `700 11.5px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.65)'; g.textAlign = 'center';
  for (let e = 0; e < v.endsTotal; e++) {
    const x = sx + e * 44;
    g.fillText(`E${e + 1}`, x + 18, 30);
    const rec = v.endScores[e];
    for (const [row, team] of [[0, 'red'], [1, 'yellow']]) {
      g.fillStyle = rec && rec.team === team ? TEAMS[team].handle : 'rgba(255,255,255,0.10)';
      roundRect(g, x, 38 + row * 30, 37, 25, 6); g.fill();
      g.fillStyle = '#fff'; g.font = `800 15px ${FONT}`;
      g.fillText(rec ? String(rec.team === team ? rec.points : 0) : '-', x + 18, 56 + row * 30);
      g.font = `700 11.5px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.65)';
    }
  }
}

export function drawBottomBar(g, v) {
  g.fillStyle = '#0a1a2c'; g.fillRect(0, 662, VIEW.w, 58);
  g.fillStyle = '#f5b301'; g.fillRect(0, 662, VIEW.w, 2.5);
  // Weight meter with named zones
  const mx = 26, mw = 380, my = 690;
  g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,0.8)';
  g.font = `800 12px ${FONT}`;
  g.fillText(v.aiming ? `WEIGHT: ${weightLabel(v.weight)}` : 'WEIGHT', mx, 684);
  const zones = [[WEIGHT.min, 282, '#38bdf8', 'GUARD'], [282, 358, '#34d399', 'DRAW'],
    [358, 438, '#f5b301', 'HIT+ROLL'], [438, WEIGHT.max, '#f87171', 'TAKEOUT']];
  for (const [a, b, color, label] of zones) {
    const x = mx + (a - WEIGHT.min) / (WEIGHT.max - WEIGHT.min) * mw;
    const w = (b - a) / (WEIGHT.max - WEIGHT.min) * mw;
    g.fillStyle = color; g.globalAlpha = 0.85;
    g.fillRect(x, my, w - 2, 13); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `700 9.5px ${FONT}`;
    g.fillText(label, x + 3, my + 26);
  }
  if (v.aiming) {
    const x = mx + (v.weight - WEIGHT.min) / (WEIGHT.max - WEIGHT.min) * mw;
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(x, my - 6); g.lineTo(x - 6, my - 15); g.lineTo(x + 6, my - 15); g.fill();
    g.fillRect(x - 1.6, my - 4, 3.2, 21);
  }
  // Turn indicator + message + controls hint
  g.font = `800 14px ${FONT}`; g.fillStyle = '#fff';
  g.fillText(v.turn > 0 ? 'TURN: in-turn (curls right)' : 'TURN: out-turn (curls left)', 436, 686);
  g.font = `600 13.5px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.78)';
  g.fillText(v.message || '', 436, 708);
}

export function drawBanner(g, banner) {
  if (!banner) return;
  g.fillStyle = 'rgba(7,20,38,0.55)';
  g.fillRect(0, 288, VIEW.w, 150);
  g.fillStyle = '#f5b301'; g.fillRect(0, 288, VIEW.w, 3); g.fillRect(0, 435, VIEW.w, 3);
  g.textAlign = 'center'; g.fillStyle = '#fff';
  g.font = `900 54px ${FONT}`;
  g.fillText(banner.title, VIEW.w / 2, 356);
  g.font = `700 21px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.88)';
  g.fillText(banner.sub, VIEW.w / 2, 396);
}

export function drawMenu(g, help) {
  g.fillStyle = 'rgba(7,20,38,0.78)';
  roundRect(g, 56, 140, 560, 486, 20); g.fill();
  g.strokeStyle = '#f5b301'; g.lineWidth = 2.5; g.stroke();
  g.textAlign = 'left'; g.fillStyle = '#fff';
  g.font = `900 46px ${FONT}`;
  g.fillText('HAMMER & HOUSE', 92, 208);
  g.font = `700 18px ${FONT}`; g.fillStyle = '#f5b301';
  g.fillText('A 4-end curling match against the AI skip', 94, 240);
  g.font = `600 16.5px ${FONT}`; g.fillStyle = 'rgba(255,255,255,0.92)';
  const lines = help ? [
    'HOW TO PLAY',
    'Mouse aims, mouse wheel (or W/S) sets the weight.',
    'Q / E choose in-turn or out-turn: the stone curls',
    'that way, more as it slows. The dotted line is the',
    'predicted path; the ring is where it should stop.',
    'SPACE or the Deliver button throws the stone.',
    'While it runs, HOLD SPACE (or mouse) to sweep:',
    'sweeping makes it run farther and hold its line.',
    'Closest stone to the button scores the end.',
    'Win an end and the other team takes the hammer',
    '(last stone) next end. Blank ends keep the hammer.',
  ] : [
    'You throw RED. Closest to the button scores.',
    'Aim with the mouse, set weight with the wheel,',
    'pick a turn with Q / E, throw with SPACE.',
    'Hold SPACE while the stone runs to sweep it',
    'farther and straighter. Draw, guard, freeze,',
    'or smash their shot stone out of the house.',
    '',
    '4 ends, 6 stones each. Hammer throws last.',
  ];
  lines.forEach((s, i) => g.fillText(s, 94, 288 + i * 27));
  g.font = `900 20px ${FONT}`; g.fillStyle = '#f5b301';
  g.fillText(help ? 'Press H or click to go back' : 'Click or press ENTER to play', 94, 596);
}
