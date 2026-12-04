// The slime's goo: a blob thrown at where the witch is, a ring that marks where it lands, a short splash, then a puddle that
// scrolls with the ground, bubbles (it is acid) and hurts her if she touches it. The pictures are in goo-art.js.
// All numbers are in config.js (goo).
import { CONFIG as C } from './config.js';
import { makeGooArt, insidePuddle, BUBBLE_FRAMES } from './goo-art.js';

const PX = 2; // one goo "pixel" in game px

// An oval blob of whole pixels with a wobbly edge (the goo in the air), or only its ring (the landing mark).
function blobTexture(scene, key, rx, ry, ringOnly) {
  if (scene.textures.exists(key)) return;
  const w = Math.ceil(rx * 2.5 / PX), h = Math.ceil(ry * 2.5 / PX), cv = scene.textures.createCanvas(key, w, h), ctx = cv.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - w / 2) * PX, dy = (y + 0.5 - h / 2) * PX;
    const a = Math.atan2(dy * rx / ry, dx), wob = ringOnly ? 1 : 1 + 0.05 * Math.sin(a * 3) + 0.035 * Math.sin(a * 5); // soft, uneven edge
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
    this.puddles = makeGooArt(scene);
    blobTexture(scene, 'goo_blob', 8, 8); blobTexture(scene, 'goo_mark', G.rx, G.ry, true);
  }

  // throw a blob from (x, y) to (tx, ty)
  spit(x, y, tx, ty) {
    const s = this.scene, G = C.goo;
    const img = s.add.image(x, y, 'goo_blob').setScale(PX).setDepth(C.enemyBullet.depth);
    const mark = s.add.image(tx, ty, 'goo_mark').setScale(PX).setDepth(G.depth);
    const puddle = this.puddles[Math.floor(Math.random() * this.puddles.length)]; // its shape
    this.list.push({ img, mark, puddle, sx: x, sy: y, tx, ty, t: 0, state: 'air', bubbles: [], nextBubble: 0 });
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
        if (u >= 1) { o.state = 'splash'; o.t = 0; o.mark.destroy(); o.mark = null; o.img.setTexture('goo_splash').setScale(1).setPosition(o.tx, o.ty).setDepth(G.depth); }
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
