// Stage 2 (Swamp) wave DATA. Same format as src/waves.js (explained there). Positions are logical px on the 240x427 screen.
// Omri (29 Nov 2026): waves enter from the top or upper sides, many straight from the top. After play tests: calmer (at most
// two groups at a time), the same enemy never twice in a row, the slime (first, alone) instead of the skull, vultures too.

const FIRE = (first, every, aim, shots = 1, spread = 0) => ({ first, every, aim, shots, spread });
// a shooter that drops in at x, stops at y for `stop` seconds (shooting), then leaves by the nearer side
const gunner = (x, at, stop, fire, y = 70) =>
  ({ type: 'shooter', n: 1, gap: 0, at, spd: 80, path: [['L', x, -20], ['L', x, y, { stop }], ['L', x < 120 ? -20 : 260, y + 40]], fire });

const DIAGONAL = (y = 10, end = 320) => [['L', 260, y], ['L', -20, end]]; // from the upper right (mirror: true = upper left)

// bats
const COLUMN = (x, at, n = 4, extra = {}) => ({ type: 'grunt', n, gap: 0.6, at, spd: 90, path: [['L', x, -20], ['L', x, 447]], coinEvery: 1, ...extra });
// a V: 5 bats at the same speed; the ones further out start higher, so the shape holds. `drop` goes on the last one.
const VEE = (at, cx = 120, drop = null) => [0, -1, 1, -2, 2].map((k, i) => {
  const x = cx + k * 34;
  return { type: 'grunt', n: 1, gap: 0, at, spd: 85, path: [['L', x, -20 - Math.abs(k) * 28], ['L', x, 447]], coinEvery: 1, ...(drop && i === 4 ? { drop } : {}) };
});
// ghosts: a snake down the middle
const SNAKE = (at, n = 6, extra = {}) => ({ type: 'zigzag', n, gap: 0.6, at, spd: 70, path: [['L', 120, -20], ['SIN', 120, 70, 240, 447, 0]], coinEvery: 2, ...extra });
// vultures: one wide, slow curve across the screen (cx = middle of the curve)
const GLIDE = (at, cx, phase, n = 3, extra = {}) => ({ type: 'vulture', n, gap: 1.1, at, spd: 75, path: [['L', cx, -25], ['SIN', cx, 65, 330, 447, phase]], coinEvery: 1, ...extra });
// the slime: sits on the ground (its speed is the ground's), lobs goo at where she is
const GOO = { first: 1.2, every: 3.2, goo: true };
const slime = (x, at, extra = {}) => ({ type: 'slime', n: 1, gap: 0, at, spd: 40, path: [['L', x, -20], ['L', x, 447]], fire: GOO, ...extra });
const LEFT = 55, RIGHT = 185;

export const STAGE2 = [
  { // 1 One slime alone, so its goo can be learned (the first wave always waits stage.firstWaveDelay from config.js)
    start: { after: 'clear', delay: 2 },
    groups: [slime(LEFT, 0, { drop: 'weapon' })]
  },
  { // 2 Bats: two columns
    start: { after: 'clear', delay: 2 },
    groups: [COLUMN(70, 0), COLUMN(170, 2.0, 4, { drop: 'weapon' })]
  },
  { // 3 Vultures + crate 1
    start: { after: 'spawnEnd', delay: 5 },
    groups: [GLIDE(0, 120, 0, 3, { drop: 'weapon' })],
    crate: { at: 1.0, spd: 45, path: [['L', 40, -20], ['L', 40, 447]], hp: 6, coins: 6 }
  },
  { // 4 Ghost snake
    start: { after: 'spawnEnd', delay: 5 },
    groups: [SNAKE(0, 6, { drop: 'weapon' })]
  },
  { // 5 A slime on the right, bats from the upper left
    start: { after: 'spawnEnd', delay: 5 },
    groups: [
      slime(RIGHT, 0),
      { type: 'grunt', n: 5, gap: 0.5, at: 3.0, spd: 90, mirror: true, path: DIAGONAL(20, 280), coinEvery: 1, drop: 'weapon' }
    ]
  },
  { // 6 Two gunners, then vultures + crate 2
    start: { after: 'spawnEnd', delay: 6 },
    groups: [
      { ...gunner(190, 0, 4, FIRE(0.8, 2.0, 'player'), 60), drop: 'heart' },
      gunner(50, 1.5, 4, FIRE(0.8, 2.0, 'player'), 60),
      GLIDE(6.0, 80, 0, 2, { drop: 'weapon' })
    ],
    crate: { at: 0.5, spd: 40, path: [['L', 120, -20], ['L', 120, 447]], hp: 6, coins: 6 }
  },
  { // 7 Bats: V shape, twice
    start: { after: 'spawnEnd', delay: 6 },
    groups: [...VEE(0), ...VEE(4.0, 120, 'weapon')]
  },
  { // 8 A slime on the left, ghosts
    start: { after: 'spawnEnd', delay: 5 },
    groups: [slime(LEFT, 0), SNAKE(3.0, 5, { drop: 'weapon' })]
  },
  { // 9 The one slime pair (right, a moment later left), then vultures
    start: { after: 'spawnEnd', delay: 6 },
    groups: [
      slime(RIGHT, 0, { drop: 'heart' }),
      slime(LEFT, 2.5),
      GLIDE(8.0, 160, 180, 3, { drop: 'weapon' })
    ]
  },
  { // 10 Last rush, one thing after another (crate 3 falls during the calm before it)
    start: { after: 'clear', delay: 4 },
    groups: [
      gunner(120, 0, 5, FIRE(1.0, 2.4, 'player', 3, 20), 55),
      ...VEE(3.0),
      GLIDE(7.0, 80, 0, 2), GLIDE(7.5, 160, 180, 2),
      SNAKE(12.0, 6),
      COLUMN(60, 16.0), COLUMN(180, 16.0, 4, { drop: 'weapon' })
    ],
    crate: { at: 'clear', spd: 40, path: [['L', 120, -20], ['L', 120, 447]], hp: 10, coins: 10 }
  }
];
