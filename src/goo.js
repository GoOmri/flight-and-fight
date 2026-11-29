// The slime's goo: a blob thrown at where the witch is, a ring that marks where it lands, then a puddle that scrolls with
// the ground and hurts her if she touches it. Drawn in code (green with a red edge, because red means danger).
// All numbers are in config.js (goo).
import { CONFIG as C } from './config.js';

const PX = 2; // one goo "pixel" in game px

// An oval blob of whole pixels with a wobbly edge. phase moves the wobble (two pictures are enough).
function blobTexture(scene, key, rx, ry, phase, ringOnly) {
  if (scene.textures.exists(key)) return;
  const w = Math.ceil(rx * 2.5 / PX), h = Math.ceil(ry * 2.5 / PX), cv = scene.textures.createCanvas(key, w, h), ctx = cv.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - w / 2) * PX, dy = (y + 0.5 - h / 2) * PX;
    const a = Math.atan2(dy * rx / ry, dx), wob = ringOnly ? 1 : 1 + 0.05 * Math.sin(a * 3 + phase) + 0.035 * Math.sin(a * 5 - phase); // soft, uneven edge
    const d = Math.hypot(dx / rx, dy / ry) / wob; // 1 = on the edge
    let col = null;
    if (ringOnly) { if (d <= 1.05 && d > 0.8) col = '#e0342f'; }
    else if (d <= 0.55) col = '#b8ff6a';
    else if (d <= 1) col = '#6fd83a';
    else if (d <= 1 + 3 / rx) col = '#e0342f'; // the red edge
    if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
  }
  cv.refresh();
}

export class Goo {
  constructor(scene) {
    const G = C.goo;
    this.scene = scene; this.list = [];
    blobTexture(scene, 'goo_pool0', G.rx, G.ry, 0); blobTexture(scene, 'goo_pool1', G.rx, G.ry, Math.PI);
    blobTexture(scene, 'goo_blob', 8, 8, 0); blobTexture(scene, 'goo_mark', G.rx, G.ry, 0, true);
  }

  // throw a blob from (x, y) to (tx, ty)
  spit(x, y, tx, ty) {
    const s = this.scene, G = C.goo;
    const img = s.add.image(x, y, 'goo_blob').setScale(PX).setDepth(C.enemyBullet.depth);
    const mark = s.add.image(tx, ty, 'goo_mark').setScale(PX).setDepth(G.depth);
    this.list.push({ img, mark, sx: x, sy: y, tx, ty, t: 0, pool: false });
  }

  // dt = seconds, ground = how far the ground moved this frame (px). Returns true while (px, py) is inside a puddle.
  update(dt, ground, px, py) {
    const G = C.goo;
    let touch = false;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i];
      o.t += dt;
      if (!o.pool) { // in the air; the landing mark rides on the ground
        o.ty += ground; o.sy += ground;
        const u = Math.min(1, o.t / G.fly);
        o.mark.setPosition(o.tx, o.ty).setAlpha(0.4 + 0.6 * u);
        o.img.setPosition(o.sx + (o.tx - o.sx) * u, o.sy + (o.ty - o.sy) * u - Math.sin(u * Math.PI) * G.arc);
        if (u >= 1) { o.pool = true; o.t = 0; o.mark.destroy(); o.mark = null; o.img.setTexture('goo_pool0').setPosition(o.tx, o.ty).setDepth(G.depth); }
        continue;
      }
      o.img.y += ground;
      o.img.setTexture('goo_pool' + (Math.floor(o.t * 4) % 2));
      const left = G.life - o.t;
      o.img.setAlpha(Math.max(0, Math.min(1, left / G.fadeS)));
      if (left <= 0 || o.img.y > C.game.height + 30) { o.img.destroy(); this.list.splice(i, 1); continue; }
      if (px !== undefined && left > G.fadeS && Math.hypot((px - o.img.x) / G.hitRx, (py - o.img.y) / G.hitRy) <= 1) touch = true; // a fading puddle is harmless
    }
    return touch;
  }

  clear() {
    for (const o of this.list) { o.img.destroy(); if (o.mark) o.mark.destroy(); }
    this.list.length = 0;
  }
}
