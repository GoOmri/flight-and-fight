// The pictures of the slime's goo, drawn in code: several puddle shapes (like Omri's reference picture: long, wide, uneven, some
// with small drops beside them), the splash as it lands, and the little acid bubbles. Green with a red edge (red = danger).
// A shape is made of "capsules" [x1, y1, x2, y2, radius] in game px around its middle (a circle when both ends are the same).

const SHAPES = [
  { body: [[-19, 3, -9, -1, 7], [-9, -2, 3, -5, 7], [3, -2, 17, -1, 7.5]], drops: [[-10, 14, -5, 13, 2.5], [8, 13, 9, 13, 2.5]] },  // long bent one, two drops under it
  { body: [[-13, -3, 4, -3, 8], [-14, 5, 10, 5, 6.5], [10, 0, 14, 1, 10]], notch: [[-27, 1, -26, 1, 9]], drops: [] },                                // wide, with a soft dent in the left side
  { body: [[-8, -2, -3, -3, 11.5], [-10, 5, 15, 6, 6.5]], drops: [] },                                                          // a big lump with a tail to the right
];
const SPLASH = { body: [[-3, 1, 4, 0, 6], [-3, 1, -13, -5, 2], [4, 0, 11, 8, 1.5], [2, -1, 6, -9, 1.5], [-3, 2, -10, 6, 2.5]], drops: [[-19, -9, -19, -9, 2], [18, -4, 21, -5, 1.5], [15, 13, 15, 13, 1], [10, -14, 10, -14, 1.5], [-18, 11, -18, 11, 1]] }; // a thrown splat: uneven arms, drops flung out

// rim = the thin darker line inside the red edge, shade / lit = the lower and upper side (depth), glint = the shine (kept soft)
const COL = { edge: '#e0342f', rim: '#4fb42a', shade: '#66c836', fill: '#80de42', lit: '#94e652', glint: '#bcf184' };
const EDGE = 2; // width of the red edge (px)
const W = 64, H = 40; // size of every puddle picture (px)

function capsule(x, y, [x1, y1, x2, y2, r]) { // distance to the capsule's outline; below 0 = inside
  const dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len)) : 0;
  return Math.hypot(x - x1 - dx * t, y - y1 - dy * t) - r;
}
const nearest = (x, y, list) => list.reduce((d, c) => Math.min(d, capsule(x, y, c)), Infinity);
const bodyAt = (shape, x, y) => Math.max(nearest(x, y, shape.body), shape.notch ? -nearest(x, y, shape.notch) : -Infinity);

function draw(scene, key, shape) {
  if (scene.textures.exists(key)) return;
  const cv = scene.textures.createCanvas(key, W, H), ctx = cv.getContext('2d');
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = px + 0.5 - W / 2, y = py + 0.5 - H / 2, body = bodyAt(shape, x, y), d = Math.min(body, nearest(x, y, shape.drops));
    if (d > EDGE) continue;
    let col = d > 0 ? COL.edge : d > -1 ? COL.rim : COL.fill;
    if (d <= -1 && d > -6) { // near the edge: which way does the edge face here?
      const dist = (u, v) => Math.min(bodyAt(shape, u, v), nearest(u, v, shape.drops));
      const nx = dist(x + 1, y) - dist(x - 1, y), ny = dist(x, y + 1) - dist(x, y - 1), len = Math.hypot(nx, ny) || 1, down = ny / len;
      if (down > 0.35 && d > -5) col = COL.shade; // the lower side is darker
      else if (down < -0.35 && d > -3) col = COL.lit; // the upper side catches the light
      if (body > -5 && body <= -3 && x < -2 && (-0.55 * nx - 0.83 * ny) / len > 0.85) col = COL.glint; // the shine: a short line inside the upper left edge
    }
    ctx.fillStyle = col; ctx.fillRect(px, py, 1, 1);
  }
  cv.refresh();
}

// a bubble: 0 = small dot, 1 = swelling, 2 = big, 3 = popped
const BUBBLES = [
  ['gg', 'gg'],
  ['.ee.', 'eg.e', 'e..e', '.ee.'],
  ['.eee.', 'eg..e', 'e...e', 'e...e', '.eee.'],
  ['g...g', '.....', '.....', '.....', 'g...g'],
];
export const BUBBLE_FRAMES = BUBBLES.length;

function drawBubble(scene, i) {
  const key = 'goo_bubble' + i, rows = BUBBLES[i];
  if (scene.textures.exists(key)) return;
  const cv = scene.textures.createCanvas(key, rows[0].length, rows.length), ctx = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { ctx.fillStyle = ch === 'g' ? COL.glint : '#9fe862'; ctx.fillRect(x, y, 1, 1); } }));
  cv.refresh();
}

// Every shape also mirrored, so there are twice as many. Returns the list of puddles: their picture key and shape.
export function makeGooArt(scene) {
  const flip = list => list.map(([x1, y1, x2, y2, r]) => [-x1, y1, -x2, y2, r]);
  const all = SHAPES.flatMap(s => [s, { body: flip(s.body), notch: s.notch && flip(s.notch), drops: flip(s.drops) }]);
  const puddles = all.map((shape, i) => ({ key: 'goo_pool' + i, shape }));
  puddles.forEach(p => draw(scene, p.key, p.shape));
  draw(scene, 'goo_splash', SPLASH);
  BUBBLES.forEach((rows, i) => drawBubble(scene, i));
  return puddles;
}

// Is the point (x, y) from the puddle's middle at least `inset` px inside its main body? (The small drops beside it do not hurt.)
export const insidePuddle = (puddle, x, y, inset) => bodyAt(puddle.shape, x, y) <= -inset;
