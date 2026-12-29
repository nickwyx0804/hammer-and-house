// Hammer & House: match flow, input and the game loop. You throw RED over
// 4 ends (6 stones each) against an AI skip that searches real simulated
// shots. Aim + weight + turn to deliver, hold to sweep while it runs.
import { SHEET, MATCH, WEIGHT } from './config.js';
import { makeStone, stepStones, simulate, applyHogRule, anyMoving, speedOf } from './physics.js';
import { scoreEnd, shotStone } from './scoring.js';
import { chooseShot } from './ai.js';
import { makeIceCanvas, drawStone, drawSweepers, drawTrail, drawAim, drawHud, drawBottomBar, drawBanner, drawMenu } from './render.js';
import { initAudio, setRumble, clack, swish, release, chime, toggleSound } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const ice = makeIceCanvas();
const BASE_ANGLE = Math.atan2(SHEET.house.y - SHEET.hack.y, SHEET.house.x - SHEET.hack.x);
const other = t => (t === 'red' ? 'yellow' : 'red');

const S = {
  mode: 'menu', help: false, frozen: false,
  end: 1, extraEnd: false, score: { red: 0, yellow: 0 }, endScores: [],
  hammer: 'yellow', stones: [], thrown: { red: 0, yellow: 0 }, turnTeam: 'red',
  aim: { angle: BASE_ANGLE, weight: 322, turn: 1 }, aimPreview: null,
  active: null, sweeping: false, aiSweeps: false, trail: [],
  message: '', banner: null, timer: 0, lastSwish: 0,
};

function stonesLeft(team) { return MATCH.stonesPerEnd - S.thrown[team]; }
function setMessage(m) { S.message = m; }

function startMatch() {
  S.end = 1; S.extraEnd = false;
  S.score = { red: 0, yellow: 0 }; S.endScores = [];
  S.hammer = 'yellow'; // you throw first; the AI holds the first hammer
  startEnd();
}
function startEnd() {
  S.stones = []; S.thrown = { red: 0, yellow: 0 };
  S.trail = []; S.banner = null; S.active = null;
  S.turnTeam = other(S.hammer);
  setMessage(S.extraEnd ? 'Extra end - winner takes the match!'
    : `End ${S.end}: ${S.hammer === 'red' ? 'you hold' : 'YELLOW holds'} the hammer.`);
  nextTurn(700);
}
function nextTurn(delay = 0) {
  if (stonesLeft('red') === 0 && stonesLeft('yellow') === 0) return finishEnd();
  S.mode = 'pause'; S.timer = performance.now() + delay;
}
function beginTurn() {
  if (S.turnTeam === 'red') {
    S.mode = 'aim';
    S.aim = { angle: BASE_ANGLE, weight: 322, turn: S.aim.turn };
    S.aimPreview = null;
    const shot = shotStone(S.stones);
    setMessage(shot
      ? (shot.team === 'red' ? 'You lie shot. Guard it, or draw another in.'
        : 'YELLOW lies shot. Take it out or out-draw it.')
      : 'Your stone: aim, set the weight, SPACE to deliver.');
  } else {
    S.mode = 'aiwait'; S.timer = performance.now() + 950;
    setMessage('The YELLOW skip is reading the ice...');
  }
}
function deliver(team, shot) {
  const s = makeStone(team, SHEET.hack.x, SHEET.hack.y);
  s.vx = Math.cos(shot.angle) * shot.speed;
  s.vy = Math.sin(shot.angle) * shot.speed;
  s.turn = shot.turn; s.spin = shot.turn * 0.55; s.angle = shot.angle;
  S.stones.push(s);
  S.active = s; S.trail = [];
  S.aiSweeps = team === 'yellow' && shot.speed < 385;
  S.mode = 'slide';
  release();
  setMessage(team === 'red' ? 'Stone away - HOLD SPACE to sweep!' : 'YELLOW delivers...');
}
function aiThrow() {
  const leftAfter = stonesLeft('red') + stonesLeft('yellow') - 1;
  const shot = chooseShot(S.stones, 'yellow', leftAfter);
  deliver('yellow', shot);
}
function stoneRested() {
  const s = S.active;
  const hogged = applyHogRule(s);
  S.thrown[s.team]++;
  const shot = shotStone(S.stones);
  if (hogged) setMessage('Hogged! It stopped short of the hog line and comes off.');
  else if (shot) setMessage(`${shot.team === 'red' ? 'RED' : 'YELLOW'} lies shot.`);
  S.active = null; S.sweeping = false;
  S.turnTeam = other(s.team);
  nextTurn(650);
}
function finishEnd() {
  const result = scoreEnd(S.stones);
  S.endScores[S.end - 1] = result.team ? { team: result.team, points: result.points } : { team: null, points: 0 };
  if (result.team) S.score[result.team] += result.points;
  const label = result.team
    ? `${result.team === 'red' ? 'RED' : 'YELLOW'} SCORES ${result.points}`
    : 'BLANK END';
  S.banner = {
    title: label,
    sub: `End ${S.end} done - RED ${S.score.red} : ${S.score.yellow} YELLOW`
      + (result.team ? ` - ${result.team === 'red' ? 'YELLOW' : 'RED'} takes the hammer` : ' - hammer stays'),
  };
  chime(result.team === 'red');
  if (result.team) S.hammer = other(result.team);
  S.mode = 'banner'; S.timer = performance.now() + 3000;
}
function afterBanner() {
  S.banner = null;
  const matchDone = S.end >= MATCH.ends && S.score.red !== S.score.yellow;
  if (matchDone) {
    const won = S.score.red > S.score.yellow;
    S.banner = {
      title: won ? 'RED WINS THE MATCH' : 'YELLOW WINS THE MATCH',
      sub: `Final: RED ${S.score.red} : ${S.score.yellow} YELLOW - click or press ENTER to play again`,
    };
    S.mode = 'over';
    chime(won);
    return;
  }
  if (S.end >= MATCH.ends) S.extraEnd = true;
  S.end++;
  startEnd();
}

// ---- input ---------------------------------------------------------------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height };
}
canvas.addEventListener('mousemove', e => {
  if (S.mode !== 'aim') return;
  const p = canvasPos(e);
  const a = Math.atan2(p.y - SHEET.hack.y, p.x - SHEET.hack.x);
  S.aim.angle = Math.max(BASE_ANGLE - 0.17, Math.min(BASE_ANGLE + 0.17, a));
  S.aimPreview = null;
});
canvas.addEventListener('wheel', e => {
  if (S.mode !== 'aim') return;
  e.preventDefault();
  S.aim.weight = clampWeight(S.aim.weight - Math.sign(e.deltaY) * 7);
  S.aimPreview = null;
}, { passive: false });
canvas.addEventListener('mousedown', () => {
  initAudio();
  if (S.help) { S.help = false; return; }
  if (S.mode === 'menu' || S.mode === 'over') { startMatch(); return; }
  if (S.mode === 'aim') playerDeliver();
  else if (S.mode === 'slide') S.sweeping = true;
});
window.addEventListener('mouseup', () => { S.sweeping = false; });
function clampWeight(w) { return Math.max(WEIGHT.min, Math.min(WEIGHT.max, w)); }
function playerDeliver() {
  deliver('red', { angle: S.aim.angle, speed: S.aim.weight, turn: S.aim.turn });
}
window.addEventListener('keydown', e => {
  if (e.repeat && e.code !== 'Space') { /* allow held keys below */ }
  initAudio();
  if (S.help && (e.code === 'KeyH' || e.code === 'Escape')) { S.help = false; return; }
  switch (e.code) {
    case 'Enter':
      if (S.mode === 'menu' || S.mode === 'over') startMatch();
      break;
    case 'KeyH': S.help = !S.help; break;
    case 'KeyM': document.getElementById('btn-sound').textContent = toggleSound() ? 'Sound: on' : 'Sound: off'; break;
    case 'KeyR': startMatch(); break;
    case 'KeyQ': if (S.mode === 'aim') { S.aim.turn = -1; S.aimPreview = null; } break;
    case 'KeyE': if (S.mode === 'aim') { S.aim.turn = 1; S.aimPreview = null; } break;
    case 'KeyA': case 'ArrowLeft':
      if (S.mode === 'aim') { S.aim.angle -= 0.0035; S.aimPreview = null; } break;
    case 'KeyD': case 'ArrowRight':
      if (S.mode === 'aim') { S.aim.angle += 0.0035; S.aimPreview = null; } break;
    case 'KeyW': case 'ArrowUp':
      if (S.mode === 'aim') { S.aim.weight = clampWeight(S.aim.weight + 6); S.aimPreview = null; } break;
    case 'KeyS': case 'ArrowDown':
      if (S.mode === 'aim') { S.aim.weight = clampWeight(S.aim.weight - 6); S.aimPreview = null; } break;
    case 'Space':
      e.preventDefault();
      if (S.mode === 'aim' && !e.repeat) playerDeliver();
      else if (S.mode === 'slide') S.sweeping = true;
      break;
  }
});
window.addEventListener('keyup', e => { if (e.code === 'Space') S.sweeping = false; });
document.getElementById('btn-deliver').addEventListener('click', e => {
  e.stopPropagation(); initAudio();
  if (S.mode === 'menu' || S.mode === 'over') startMatch();
  else if (S.mode === 'aim') playerDeliver();
});
document.getElementById('btn-turn').addEventListener('click', e => {
  e.stopPropagation();
  if (S.mode === 'aim') { S.aim.turn *= -1; S.aimPreview = null; }
});
document.getElementById('btn-help').addEventListener('click', e => { e.stopPropagation(); S.help = !S.help; });
document.getElementById('btn-sound').addEventListener('click', e => {
  e.stopPropagation(); initAudio();
  e.target.textContent = toggleSound() ? 'Sound: on' : 'Sound: off';
});
document.getElementById('btn-restart').addEventListener('click', e => { e.stopPropagation(); startMatch(); });

// ---- preset scenes for screenshots (#demo / #aim / #score / #menu) -------
function place(team, x, y, angle = -Math.PI / 2) {
  const s = makeStone(team, x, y); s.angle = angle; S.stones.push(s); return s;
}
function presetCommon() {
  S.end = 3; S.score = { red: 3, yellow: 2 };
  S.endScores = [{ team: 'red', points: 2 }, { team: 'yellow', points: 2 }, null, null];
  S.hammer = 'red'; S.thrown = { red: 3, yellow: 4 }; S.turnTeam = 'red';
}
function presetDemo() {
  presetCommon();
  place('yellow', 1002, 378, 0.6);            // shot stone on the button
  place('red', 1052, 424, 2.2);
  place('yellow', 948, 448, -0.4);
  place('red', 838, 352, 1.1);                // centre guard
  place('yellow', 880, 470, 2.8);
  place('red', 1096, 330, -1.9);
  const run = place('red', 646, 404, 0.2);    // the running stone, mid-sheet
  run.vx = 190; run.vy = -14; run.turn = 1; run.sweeping = true;
  S.active = run; S.sweeping = true; S.mode = 'demo'; S.frozen = true;
  S.trail = [];
  for (let i = 0; i <= 26; i++) {
    const f = i / 26;
    S.trail.push({ x: 356 + f * 282, y: 438 - Math.sin(f * 2.4) * 30 - f * 8 });
  }
  setMessage('Sweeping hard - holding the line to the button!');
}
function presetAim() {
  presetCommon();
  S.end = 2; S.score = { red: 2, yellow: 0 };
  S.endScores = [{ team: 'red', points: 2 }, null, null, null];
  S.hammer = 'yellow'; S.thrown = { red: 2, yellow: 2 };
  place('yellow', 1018, 366, 0.9);
  place('red', 962, 430, 2.4);
  place('yellow', 856, 330, -0.8);
  place('red', 1078, 452, 1.7);
  S.mode = 'aim'; S.frozen = true;
  S.aim = { angle: BASE_ANGLE - 0.028, weight: 336, turn: 1 };
  setMessage('Your stone: aim, set the weight, SPACE to deliver.');
}
function presetScore() {
  presetCommon();
  S.thrown = { red: 6, yellow: 6 };
  place('red', 1004, 380, 0.4);
  place('red', 1058, 418, 2.1);
  place('yellow', 952, 442, -0.6);
  place('red', 842, 356, 1.2);
  place('yellow', 1102, 326, -2.0);
  place('yellow', 896, 486, 2.9);
  S.banner = { title: 'RED SCORES 2', sub: 'End 3 done - RED 5 : 2 YELLOW - YELLOW takes the hammer' };
  S.score = { red: 5, yellow: 2 };
  S.endScores[2] = { team: 'red', points: 2 };
  S.mode = 'banner'; S.frozen = true;
  setMessage('Two counting stones, gold-ringed in the house.');
}
const hash = location.hash.replace('#', '');
if (hash === 'demo') presetDemo();
else if (hash === 'aim') presetAim();
else if (hash === 'score') presetScore();
else if (hash === 'menu') { presetDemo(); S.mode = 'menu'; S.active = null; S.sweeping = false; setMessage('Draw, guard, freeze or take out - closest to the button scores.'); }

// ---- loop ------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!S.frozen) update(dt, now);
  draw(t);
  requestAnimationFrame(frame);
}
function update(dt, now) {
  if ((S.mode === 'pause' || S.mode === 'aiwait') && now >= S.timer) {
    if (S.mode === 'pause') beginTurn(); else aiThrow();
  }
  if (S.mode === 'banner' && now >= S.timer) afterBanner();
  if (S.mode === 'slide' && S.active) {
    const sweepingNow = S.active.team === 'red' ? S.sweeping
      : S.aiSweeps && speedOf(S.active) < 230;
    S.active.sweeping = sweepingNow;
    if (sweepingNow) {
      S.trail.push({ x: S.active.x, y: S.active.y });
      if (S.trail.length > 220) S.trail.shift();
      if (now - S.lastSwish > 190) { swish(); S.lastSwish = now; }
    }
    const sub = 4;
    for (let i = 0; i < sub; i++) {
      for (const ev of stepStones(S.stones, dt / sub)) {
        if (ev.type === 'hit') clack(ev.power);
      }
    }
    if (!anyMoving(S.stones)) stoneRested();
  }
  const fastest = Math.max(0, ...S.stones.filter(s => s.alive).map(speedOf));
  setRumble(S.mode === 'slide' ? fastest / 560 : 0);
}
function draw(t) {
  g.drawImage(ice, 0, 0);
  drawTrail(g, S.trail);
  if (S.mode === 'aim') {
    if (!S.aimPreview) {
      const sim = simulate(S.stones, { team: 'red', angle: S.aim.angle, speed: S.aim.weight, turn: S.aim.turn });
      S.aimPreview = { path: sim.path, stop: sim.delivered.alive ? sim.delivered : null, firstHit: sim.firstHit };
    }
    drawAim(g, S.aimPreview, t);
    const preview = makeStone('red', SHEET.hack.x, SHEET.hack.y);
    preview.angle = S.aim.angle;
    drawStone(g, preview, t, false);
  }
  const counting = new Set(scoreEnd(S.stones).counting);
  for (const s of [...S.stones].filter(s => s.alive).sort((a, b) => a.y - b.y)) {
    drawStone(g, s, t, counting.has(s.id));
  }
  const sweepingStone = S.active && (S.sweeping || S.mode === 'demo') ? S.active : null;
  if (sweepingStone && sweepingStone.alive) drawSweepers(g, sweepingStone, t);
  drawHud(g, {
    end: Math.min(S.end, MATCH.ends), endsTotal: MATCH.ends, extraEnd: S.extraEnd,
    score: S.score, endScores: S.endScores, hammer: S.hammer,
    stonesLeft: { red: stonesLeft('red'), yellow: stonesLeft('yellow') },
    turnTeam: S.mode === 'menu' ? null : S.turnTeam,
  });
  drawBottomBar(g, {
    aiming: S.mode === 'aim', weight: S.aim.weight, turn: S.aim.turn, message: S.message,
  });
  drawBanner(g, S.banner);
  if (S.mode === 'menu' || S.help) drawMenu(g, S.help);
}
requestAnimationFrame(frame);
