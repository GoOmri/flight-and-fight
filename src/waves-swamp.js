// Stage 2 (Swamp) wave DATA. Same format as src/waves.js (explained there). Positions are logical px on the 240x427 screen.
// Omri (29 Nov 2026): waves enter from the top or upper sides. After a play test: more of them straight from the top
// (columns, V shape, snake), and the floating skull that bursts a ring of shots.

const FIRE = (first, every, aim, shots = 1, spread = 0) => ({ first, every, aim, shots, spread });
// a shooter that drops in at x, stops at y for `stop` seconds (shooting), then leaves by the nearer side
const gunner = (x, at, stop, fire, y = 70) =>
  ({ type: 'shooter', n: 1, gap: 0, at, spd: 80, path: [['L', x, -20], ['L', x, y, { stop }], ['L', x < 120 ? -20 : 260, y + 40]], fire });

// from the upper sides (written coming from the right; mirror: true brings them from the left)
const DIAGONAL = (y = 10, end = 320) => [['L', 260, y], ['L', -20, end]];
const SWOOP = [['L', 200, -20], ['L', 200, 150], ['A', 130, 150, 70, 0, 180], ['L', 60, -30]]; // dips and goes back up on the other side
const ARC = [['L', 200, -20], ['L', 200, 110], ['A', 80, 110, 120, 0, 90], ['L', -20, 230]];     // a big curve down and out the other side

// from the top
const COLUMN = (x, at, n = 4, extra = {}) => ({ type: 'grunt', n, gap: 0.55, at, spd: 95, path: [['L', x, -20], ['L', x, 447]], coinEvery: 2, ...extra });
const SNAKE = (at, n = 8, extra = {}) => ({ type: 'zigzag', n, gap: 0.45, at, spd: 85, path: [['L', 120, -20], ['SIN', 120, 80, 220, 447, 0]], coinEvery: 2, ...extra });
// a V: 7 bats at the same speed; the ones further out start higher, so the shape holds. The tip leads; `drop` goes on the last one.
const VEE = (at, cx = 120, drop = null) => [0, -1, 1, -2, 2, -3, 3].map((k, i) => {
  const x = cx + k * 30;
  return { type: 'grunt', n: 1, gap: 0, at, spd: 90, path: [['L', x, -20 - Math.abs(k) * 26], ['L', x, 447]], coinEvery: i % 2 ? 0 : 1, ...(drop && i === 6 ? { drop } : {}) };
});
// the floating skull: comes down a bit, stops, bursts a ring of 10 big shots (every second ring turned half a step), goes back up
const RING = { first: 0.8, every: 1.9, aim: 'down', shots: 10, spread: 36, turn: 18, spd: 65, ball: true };
const skull = (x, at, stop = 4, y = 90) =>
  ({ type: 'skull', n: 1, gap: 0, at, spd: 60, path: [['L', x, -25], ['L', x, y, { stop }], ['L', x, -30]], fire: RING });

export const STAGE2 = [
  { // 1 Columns (the first wave always waits stage.firstWaveDelay from config.js)
    start: { after: 'clear', delay: 2 },
    groups: [COLUMN(60, 0), COLUMN(180, 1.4), COLUMN(120, 2.8, 4, { drop: 'weapon' })]
  },
  { // 2 V shape, twice
    start: { after: 'spawnEnd', delay: 5 },
    groups: [...VEE(0), ...VEE(3.2, 120, 'weapon')]
  },
  { // 3 The skull alone, so its ring can be learned
    start: { after: 'clear', delay: 2 },
    groups: [{ ...skull(120, 0, 6), drop: 'weapon' }]
  },
  { // 4 Snake + crate 1
    start: { after: 'clear', delay: 2 },
    groups: [SNAKE(0, 8, { drop: 'weapon' })],
    crate: { at: 1.0, spd: 45, path: [['L', 40, -20], ['L', 40, 447]], hp: 6, coins: 6 }
  },
  { // 5 From the sides: right, then left
    start: { after: 'spawnEnd', delay: 4 },
    groups: [
      { type: 'grunt', n: 5, gap: 0.45, at: 0, spd: 95, path: DIAGONAL(20, 280), coinEvery: 2 },
      { type: 'grunt', n: 5, gap: 0.45, at: 2.8, spd: 95, mirror: true, path: DIAGONAL(20, 280), coinEvery: 2, drop: 'weapon' }
    ]
  },
  { // 6 Columns between two gunners + crate 2
    start: { after: 'spawnEnd', delay: 4 },
    groups: [
      { ...gunner(200, 0, 4.5, FIRE(0.8, 1.8, 'player'), 60), drop: 'heart' },
      gunner(40, 0.8, 4.5, FIRE(0.8, 1.8, 'player'), 60),
      COLUMN(90, 1.5), COLUMN(150, 2.0, 4, { drop: 'weapon' })
    ],
    crate: { at: 0.5, spd: 40, path: [['L', 120, -20], ['L', 120, 447]], hp: 6, coins: 6 }
  },
  { // 7 Swoop under a skull
    start: { after: 'spawnEnd', delay: 6 },
    groups: [
      skull(70, 0, 4),
      { type: 'grunt', n: 7, gap: 0.45, at: 2.0, spd: 105, path: SWOOP, coinEvery: 3, drop: 'weapon' }
    ]
  },
  { // 8 Two skulls, then a V
    start: { after: 'spawnEnd', delay: 6 },
    groups: [skull(60, 0), skull(180, 1.2), ...VEE(3.5, 120, 'weapon')]
  },
  { // 9 Gauntlet: big arcs, a gunner and a skull, then a snake
    start: { after: 'spawnEnd', delay: 5 },
    groups: [
      { type: 'zigzag', n: 3, gap: 0.8, at: 0, spd: 85, path: ARC, coinEvery: 2 },
      { type: 'zigzag', n: 3, gap: 0.8, at: 0, spd: 85, mirror: true, path: ARC, coinEvery: 2 },
      { ...gunner(190, 1.5, 5, FIRE(0.8, 1.4, 'player'), 60), drop: 'heart' },
      skull(80, 2.0),
      SNAKE(5.0, 7, { drop: 'weapon' })
    ]
  },
  { // 10 Last rush (crate 3 falls during the calm before it)
    start: { after: 'clear', delay: 4 },
    groups: [
      skull(60, 0, 5.5), skull(180, 0.6, 5.5),
      gunner(120, 1.0, 5.5, FIRE(1.0, 2.2, 'player', 3, 20), 55),
      COLUMN(40, 2.5, 5), COLUMN(200, 2.5, 5),
      ...VEE(6.0),
      { type: 'grunt', n: 6, gap: 0.5, at: 8.0, spd: 115, path: SWOOP, coinEvery: 3 },
      { type: 'grunt', n: 6, gap: 0.5, at: 9.5, spd: 115, mirror: true, path: SWOOP, coinEvery: 3 },
      SNAKE(12.0, 8, { drop: 'weapon' })
    ],
    crate: { at: 'clear', spd: 40, path: [['L', 120, -20], ['L', 120, 447]], hp: 10, coins: 10 }
  }
];
