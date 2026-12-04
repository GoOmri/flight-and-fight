// The slime's goo: a blob thrown at where the witch is, a ring that marks where it lands, a short splash, then a puddle that
// scrolls with the ground, bubbles (it is acid) and hurts her if she touches it. The pictures are in goo-art.js.
// All numbers are in config.js (goo).
import { CONFIG as C } from './config.js';
import { makeGooArt, insidePuddle, BUBBLE_FRAMES } from './goo-art.js';

// The goo in the air (a wobbly ball) or its landing mark (only an oval line). Same line widths as the puddles (goo-art.js):
// red 1 px, darker green 2 px.
function blobTexture(scene, key, rx, ry, ringOnly) {
  if (scene.textures.exists(key)) return;
  const w = rx * 2 + 4, h = ry * 2 + 4, cv = scene.textures.createCanvas(key, w, h), ctx = cv.getContext('2d');
  const inside = (x, y, ax, ay) => Math.hypot(x / ax, y / ay) <= 1;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const x = px + 0.5 - w / 2, y = py + 0.5 - h / 2;
    const wob = ringOnly ? 1 : 1 + 0.05 * Math.sin(Math.atan2(y, x) * 3) + 0.035 * Math.sin(Math.atan2(y, x) * 5); // soft, uneven edge
    const within = shrink => inside(x / wob, y / wob, rx - shrink, ry - shrink);
    let col = null;
    if (within(0)) col = ringOnly ? (within(1) ? null : '#e0342f') : !within(1) ? '#e0342f' : !within(3) ? '#5dc231' : '#84e046';
    if (col) { ctx.fillStyle = col; ctx.fillRect(px, py, 1, 1); }
  }
  cv.refresh();
}

export class Goo {
  constructor(scene) {
    const G = C.goo;
    this.scene = scene; this.list = [];
    this.puddles = makeGooArt(scene);
    blobTexture(scene, 'goo_blob', 9, 9); blobTexture(scene, 'goo_mark', G.rx, G.ry, true);
  }

  // keep = how a blob may be moved: upDown = never sideways (a sideways row can wall her in), avoid = {x, y, r}: not moved there.
  // A landing spot near (tx, ty) where the new puddle touches no other one, or null. Everything on the ground scrolls
  // together, so comparing where they are now (a blob in the air: its landing mark) is enough.
  freeSpot(tx, ty, keep = {}) {
    const A = C.goo.apart, edge = A.x / 2, w = C.game.width;
    for (const [dx, dy] of [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -2], [0, 2]]) {
      if (dx && keep.upDown) continue;
      const x = Math.max(edge, Math.min(w - edge, tx + dx * A.x)), y = Math.max(15, ty + dy * A.y);
      const a = keep.avoid;
      if (a && (dx || dy) && Math.hypot(x - a.x, y - a.y) < a.r) continue; // the spot asked for was already checked by the caller
      if (this.list.every(o => Math.abs((o.mark ? o.tx : o.img.x) - x) >= A.x || Math.abs((o.mark ? o.ty : o.img.y) - y) >= A.y)) return { x, y };
    }
    return null;
  }

  // throw a blob from (x, y) to (tx, ty), or next to it if a puddle is there. Returns it, or null when there is no room.
  spit(x, y, tx, ty, keep) {
    const s = this.scene, G = C.goo, spot = this.freeSpot(tx, ty, keep);
    if (!spot) return null;
    tx = spot.x; ty = spot.y;
    const img = s.add.image(x, y, 'goo_blob').setDepth(C.enemyBullet.depth);
    const mark = s.add.image(tx, ty, 'goo_mark').setDepth(G.depth);
    const used = new Set(this.list.map(o => o.puddle.family)), free = this.puddles.filter(p => !used.has(p.family)); // no two alike on screen
    const from = free.length ? free : this.puddles, puddle = from[Math.floor(Math.random() * from.length)]; // its shape
    const o = { img, mark, puddle, sx: x, sy: y, tx, ty, t: 0, state: 'air', bubbles: [], nextBubble: 0 };
    this.list.push(o);
    return o;
  }

  // dt = seconds, ground = how far the ground moved this frame (px). Returns true while (px, py) is inside a puddle.
  update(dt, ground, px, py) {
    const G = C.goo;
    let touch = false;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i];
      o.t += dt;
      if (o.state === 'air') { // the landing mark rides on the ground
        o.ty += ground; o.sy += ground;
        const u = Math.min(1, o.t / G.fly);
        o.mark.setPosition(o.tx, o.ty).setAlpha(0.4 + 0.6 * u);
        o.img.setPosition(o.sx + (o.tx - o.sx) * u, o.sy + (o.ty - o.sy) * u - Math.sin(u * Math.PI) * G.arc);
        if (u >= 1) { o.state = 'splash'; o.t = 0; o.mark.destroy(); o.mark = null; o.img.setTexture('goo_splash').setPosition(o.tx, o.ty).setDepth(G.depth); }
        continue;
      }
      o.img.y += ground;
      if (o.state === 'splash') { // the in-between picture: harmless
        if (o.t < G.splashS) continue;
        o.state = 'pool'; o.t = 0; o.img.setTexture(o.puddle.key); o.nextBubble = G.bubble.firstS;
      }
      const left = G.life - o.t, alpha = Math.max(0, Math.min(1, left / G.fadeS));
      o.img.setAlpha(alpha);
      if (left <= 0 || o.img.y > C.game.height + 30) { this.remove(o); this.list.splice(i, 1); continue; }
      this.bubble(o, dt, left, alpha);
      if (px !== undefined && left > G.fadeS && insidePuddle(o.puddle, px - o.img.x, py - o.img.y, G.hitInset)) touch = true; // a fading puddle is harmless
    }
    return touch;
  }

  // acid bubbles on a formed puddle: now and then one swells and pops, well inside the edge
  bubble(o, dt, left, alpha) {
    const B = C.goo.bubble;
    o.nextBubble -= dt;
    if (o.nextBubble <= 0 && left > C.goo.fadeS) {
      o.nextBubble = B.everyS[0] + Math.random() * (B.everyS[1] - B.everyS[0]);
      for (let tries = 0; tries < 20; tries++) {
        const dx = Math.round((Math.random() - 0.5) * 48), dy = Math.round((Math.random() - 0.5) * 28);
        if (!insidePuddle(o.puddle, dx, dy, B.inset) || !insidePuddle(o.puddle, dx, dy - B.rise, 2)) continue; // where it starts and where it pops
        const img = this.scene.add.image(o.img.x + dx, o.img.y + dy, 'goo_bubble0').setDepth(C.goo.depth + 0.01);
        o.bubbles.push({ img, dx, dy, t: 0 });
        break;
      }
    }
    for (let k = o.bubbles.length - 1; k >= 0; k--) {
      const b = o.bubbles[k];
      b.t += dt;
      if (b.t >= B.lifeS) { b.img.destroy(); o.bubbles.splice(k, 1); continue; }
      b.img.setTexture('goo_bubble' + Math.floor(b.t / B.lifeS * BUBBLE_FRAMES)).setPosition(o.img.x + b.dx, o.img.y + b.dy - Math.round(B.rise * b.t / B.lifeS)).setAlpha(alpha); // it rises a little
    }
  }

  remove(o) {
    o.img.destroy();
    if (o.mark) o.mark.destroy();
    o.bubbles.forEach(b => b.img.destroy());
  }

  clear() {
    for (const o of this.list) this.remove(o);
    this.list.length = 0;
  }
}
