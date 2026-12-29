// Sheet geometry and tuning for Hammer & House (all units are canvas pixels).
export const VIEW = { w: 1280, h: 720 };
export const SHEET = {
  left: 56, right: 1224, top: 118, bottom: 648,
  hack: { x: 168, y: 383 },
  house: { x: 1006, y: 383 },
  houseR: 148,          // outer (12-foot) ring
  hogX: 352,            // hog line: a stone stopping short of it is removed
  backX: 1186,          // back line behind the house
  stoneR: 21,
};
export const TEAMS = {
  red:    { id: 'red',    name: 'RED',    handle: '#d92b2b', dark: '#8f1414', jacket: '#b91c1c' },
  yellow: { id: 'yellow', name: 'YELLOW', handle: '#f5b301', dark: '#9a6d00', jacket: '#d97706' },
};
export const MATCH = { ends: 4, stonesPerEnd: 6 };
export const PHYSICS = {
  friction: 60,         // px/s^2 of ice drag at rest weight
  sweptFriction: 33,    // sweeping warms the ice: the stone runs farther
  curl: 7.6,           // peak lateral curl acceleration, px/s^2
  sweptCurl: 3.4,       // sweeping also holds the line straighter
  restitution: 0.93,    // granite on granite
  stopSpeed: 5,
};
export const WEIGHT = { min: 135, max: 565 }; // delivery speed range, px/s
export function weightLabel(speed) {
  if (speed < 282) return 'GUARD';
  if (speed < 358) return 'DRAW';
  if (speed < 438) return 'HIT & ROLL';
  return 'TAKEOUT';
}
