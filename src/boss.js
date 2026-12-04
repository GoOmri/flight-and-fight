// The stage boss (Swamp: the Necromancer). Comes after the last wave. It floats down from above while its health bar wipes in.
// Then it casts one of its attacks while sliding sideways, rests, and teleports (a white streak shows where to), again and
// again. Attacks in turn: rings, spiral, goo rain. Every shot leaves from the tip of its staff, which glows first. Dying:
// jumps that get quicker while it turns white, all white in the middle, it shakes, explodes and crumbles. Numbers: config.js (boss).
import { CONFIG as C } from './config.js';
import { sfx } from './sound.js';
import { FONT } from './hud.js';

const W = C.game.width, TAU = Math.PI * 2;
// Frames of assets/enemies/necromancer.png: [first, count, frames per second, repeat]
const ANIMS = { idle: [0, 8, 9, -1], burst: [8, 13, 12, 0], raise: [21, 10, 12, 0], hand: [34, 17, 12, 0], death: [51, 10, 8, 0] };
const ATTACKS = ['rings', 'spiral', 'goo'];
const POSE = { rings: 'raise', spiral: 'raise', goo: 'hand' };
// The tip of the staff (the red flame) in every frame of the sheet, in frame pixels (measured from the picture).
const TIP = [[72,60],[71,59],[72,58],[71,57],[72,56],[71,56],[72,60],[72,61],[71,61],[69,55],[70,48],[70,36],[71,35],[71,34],[71,32],[71,32],[71,33],[71,33],[71,33],[71,33],
  [72,60],[71,61],[70,55],[70,48],[70,36],[71,35],[71,34],[71,32],[71,32],[70,33],[70,34],[70,36],[69,54],[72,60],[72,61],[71,59],[72,58],[71,57],[72,55],[71,54],[72,54],[72,55],[72,56],[71,56],[72,56],[72,55],[72,55],[73,53],[72,62],[72,63],[72,62]];

// a soft round light, painted in its colours (a tint does nothing in CANVAS mode)
function lightTexture(scene, key, stops) {
  if (scene.textures.exists(key)) return;
  const cv = scene.textures.createCanvas(key, 64, 64), cx = cv.getContext(), g = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, col] of stops) g.addColorStop(at, col);
  cx.fillStyle = g; cx.fillRect(0, 0, 64, 64); cv.refresh(); cv.setFilter(Phaser.Textures.FilterMode.LINEAR);
}

export function loadBossArt(scene) {
  const B = C.boss;
  scene.load.spritesheet('boss', 'assets/' + B.file + '?v=' + C.version, { frameWidth: B.frameW, frameHeight: B.frameH });
}

export class Boss {
  constructor(scene) {
    this.scene = scene;
    this.state = 'waiting'; this.t = 0; this.done = false; this.spr = null;
    this.turn = 0; this.hp = this.max = C.boss.hp; this.flashUntil = 0; this.ghost = this.max; this.ghostHold = 0; this.smokeT = 0;
    this.dir = 0; this.lines = []; this.deadFor = 0; this.bits = 0;
    scene.makeWhiteSheet('boss');
    for (const [name, [first, n, fps, repeat]] of Object.entries(ANIMS)) {
      const key = 'boss_' + name;
      if (!scene.anims.exists(key)) scene.anims.create({ key, frames: scene.anims.generateFrameNumbers('boss', { start: first, end: first + n - 1 }), frameRate: fps, repeat });
    }
    const rgb = [16, 8, 0].map(b => (C.boss.glowColor >> b) & 255).join(',');
    lightTexture(scene, 'boss_glow', [[0, 'rgba(' + rgb + ',0.9)'], [0.5, 'rgba(' + rgb + ',0.4)'], [1, 'rgba(' + rgb + ',0)']]); // behind it: the dark figure must stand out on the dark swamp
    lightTexture(scene, 'boss_charge', [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,200,190,0.95)'], [0.55, 'rgba(240,50,60,0.7)'], [1, 'rgba(220,20,40,0)']]); // the staff tip: red = shots are coming
  }

  go(state) { this.state = state; this.t = 0; this.shots = 0; }

  // it can be shot, and touching it hurts
  get solid() { return this.state === 'wait' || this.state === 'attack' || this.state === 'rest'; }

  start() {
    const s = this.scene, B = C.boss;
    this.x = B.spots[1]; this.y = B.enterY;
    this.glow = s.add.image(this.x, this.y, 'boss_glow').setScale(B.glowR / 32).setDepth(C.enemies.depth - 0.5); // normal paint: the ADD blend washed the figure out in CANVAS mode
    const spr = this.spr = s.physics.add.sprite(this.x, this.y, 'boss', 0).setOrigin(0.5, B.centreY / B.frameH).setScale(B.scale).setDepth(C.enemies.depth);
    spr.body.setSize(B.hitW, B.hitH, false).setOffset(B.frameW / 2 - B.hitW / 2, B.centreY - B.hitH / 2);
    spr.body.moves = false;
    this.white = s.add.sprite(this.x, this.y, 'boss_w', 0).setOrigin(spr.originX, spr.originY).setScale(B.scale).setDepth(C.enemies.depth + 0.01).setVisible(false);
    this.charge = s.add.image(this.x, this.y, 'boss_charge').setDepth(C.enemies.depth + 0.03).setVisible(false);
    this.bar = s.add.graphics().setDepth(50);
    this.name = s.add.text(W / 2, B.bar.y - B.bar.nameUp, B.name, { ...FONT, fontSize: C.smallPx + 'px', color: '#ffffff', strokeThickness: 0 }).setOrigin(0.5).setDepth(50).setShadow(1, 1, '#1a0830', 0);
    s.physics.add.overlap(spr, s.bullets, (boss, b) => this.hit(b));
    s.physics.add.overlap(s.ship, spr, () => { if (this.solid) s.hurtPlayer(); });
    s.enemiesSpawned++;
    this.name.setAlpha(0);
    this.spr.play('boss_idle');
    this.startDrift(); this.face(); // which way it will slide, and so which way round it comes down
    this.go('enter');
  }

  appear() {
    this.go('appear');
    this.spr.play('boss_idle');
    this.pieces(true);
  }

  // the staff is on the picture's right side: on the right half of the screen it is mirrored, so the staff points inward.
  // Decided when it arrives somewhere, by where it will be a little way into its slide (it does not turn while sliding)
  face() {
    const left = this.x + this.dir * C.boss.driftEdge > W / 2;
    this.spr.setFlipX(left); this.white.setFlipX(left);
  }

  // slide toward the witch's side, so she cannot stay in one place; at the edge it turns back
  startDrift() {
    const [lo, hi] = C.boss.driftX, edge = C.boss.driftEdge;
    this.dir = this.scene.ship.x < this.x ? -1 : 1;
    if (this.x + this.dir * edge < lo || this.x + this.dir * edge > hi) this.dir = -this.dir;
  }

  drift(dt) {
    const B = C.boss, [lo, hi] = B.driftX;
    this.x += this.dir * B.drift * dt;
    if (this.x <= lo || this.x >= hi) { this.x = Math.max(lo, Math.min(hi, this.x)); this.dir = -this.dir; }
  }

  // a streak from where it is to where it is going: it shoots out in growS, then thins away
  streak(x, y, growS) {
    this.lines.push({ g: this.scene.add.graphics().setDepth(C.enemies.depth + 0.04), a: [this.x, this.y], b: [x, y], growS, t: 0 });
  }

  updateLines(dt) {
    const L = C.boss.line;
    for (let i = this.lines.length - 1; i >= 0; i--) {
      const l = this.lines[i];
      l.t += dt;
      const head = Math.min(1, l.t / l.growS), k = 1 - Math.max(0, l.t - l.growS) / L.fadeS;
      if (k <= 0) { l.g.destroy(); this.lines.splice(i, 1); continue; }
      const [ax, ay] = l.a, x = ax + (l.b[0] - ax) * head, y = ay + (l.b[1] - ay) * head;
      l.g.clear();
      l.g.lineStyle(L.w * k, L.color, 0.6 * k).lineBetween(ax, ay, x, y);
      l.g.lineStyle(Math.max(1, L.w * 0.35 * k), 0xffffff, k).lineBetween(ax, ay, x, y);
      l.g.fillStyle(0xffffff, k).fillCircle(x, y, L.w * 0.6 * k);
    }
  }

  // little squares: flying out when it breaks apart, flying in when it appears
  pieces(inward, secs) {
    const s = this.scene, B = C.boss;
    for (let i = 0; i < B.pieces; i++) {
      const a = Math.random() * TAU, r = 18 + Math.random() * 40, life = secs || (inward ? B.appearS : B.vanishS), v = r / life;
      const px = this.x + (inward ? Math.cos(a) * r : (Math.random() - 0.5) * 30), py = this.y + (inward ? Math.sin(a) * r : (Math.random() - 0.5) * 55);
      s.emit(s.sparks, px, py, Math.cos(a) * v * (inward ? -1 : 1), Math.sin(a) * v * (inward ? -1 : 1), life, 2 + Math.random() * 2, B.pieceColors[i % B.pieceColors.length], C.enemies.depth + 0.05, !inward, 0, true);
    }
  }

  update(dt, time) {
    const s = this.scene, B = C.boss;
    if (this.state === 'waiting') { // for the field to be empty
      if (!s.runner.finished || s.enemyCount > 0 || s.crates.countActive(true) > 0 || !s.cats.idle()) { this.t = 0; return; }
      this.t += dt;
      if (this.t >= B.arriveDelayS) this.start();
      return;
    }
    this.updateLines(dt); // also after it is gone: the last streak must still fade
    if (this.state === 'gone') return;
    this.t += dt;
    if (this.hp > 0 && this.state !== 'enter') { // the pale lost piece of the bar drains; smoke when hurt
      if (this.ghost > this.hp) {
        if (this.ghostHold > 0) this.ghostHold -= dt; else this.ghost = Math.max(this.hp, this.ghost - this.max * B.chip.drain * dt);
        this.drawBar();
      }
      if (this.state !== 'flee' && this.state !== 'dying' && this.state !== 'crumble') this.hurtSmoke(dt);
    }
    const bob = Math.sin(time / 420) * B.bob;
    let alpha = 1;
    if (this.state === 'wait' || this.state === 'attack' || this.state === 'rest') this.drift(dt);
    if (this.state === 'enter') { // floats down from above, slowing as it arrives; on the way the name fades in and the bar wipes in
      const k = Math.min(1, this.t / B.enterS), shown = Math.min(1, this.t / B.barS);
      this.y = B.enterY + (B.y - B.enterY) * Math.sin(k * Math.PI / 2);
      this.name.setAlpha(Math.min(1, shown * 2));
      this.drawBar(shown);
      if (k >= 1 && shown >= 1) this.go('wait');
    } else if (this.state === 'appear') {
      alpha = Math.min(1, this.t / B.appearS);
      if (this.t >= B.appearS) this.go('wait');
    } else if (this.state === 'wait') {
      if (this.t >= B.waitS) {
        this.attack = ATTACKS[this.turn++ % ATTACKS.length];
        this.go('attack');
        this.spr.play('boss_' + POSE[this.attack]);
      }
    } else if (this.state === 'attack') {
      this[this.attack]();
      if (this.t >= B[this.attack].lastS) { this.spr.play('boss_idle'); this.go('rest'); }
    } else if (this.state === 'rest') {
      if (this.t >= B.restS) { // pick where to (well away from here) and show it with the streak
        const far = B.spots.filter(x => Math.abs(x - this.x) >= B.jumpMin);
        this.next = [far[Math.floor(Math.random() * far.length)], B.y + Math.random() * B.yJitter];
        this.go('vanish'); this.pieces(false); this.streak(this.next[0], this.next[1], B.vanishS);
      }
    } else if (this.state === 'vanish') {
      alpha = Math.max(0, 1 - this.t / B.vanishS);
      if (this.t >= B.vanishS) {
        [this.x, this.y] = this.next;
        this.startDrift(); this.face();
        this.appear(); alpha = 0;
      }
    } else if (this.state === 'flee') {
      alpha = this.flee();
    }
    let x = this.x, y = this.y + (this.state === 'flee' || this.state === 'crumble' ? 0 : bob), white = time < this.flashUntil ? B.flashAlpha : 0, pulse = 0.8 + 0.2 * Math.sin(time / 300);
    if (this.state === 'dying') {
      const k = this.dying(dt); // 0..1 how far through the finale
      pulse = 1 + 0.9 * k + 0.25 * Math.sin(time / 50);
    }
    if (this.state === 'crumble') {
      const k = this.crumble(dt); // 0..1 how far fallen apart
      if (this.state === 'gone') return;
      white = Math.max(0, 1 - this.t / 0.4); // the white drains away as the pieces start to fall
      alpha = Math.min(1, (1 - k) * 2.5);
      pulse = 1 - k;
    }
    if (this.state === 'flee' || this.state === 'dying') { // whiter during the jumps (flickering faster and faster), shakier all the way
      this.deadFor += dt;
      const jumpS = B.hopS.reduce((a, b) => a + b, 0), d = Math.min(1, this.deadFor / jumpS), h = Math.min(1, Math.max(0, this.deadFor - jumpS) / B.shakeS);
      const amp = B.shake[0] + (B.shake[1] - B.shake[0]) * d + (B.shake[2] - B.shake[1]) * h;
      x += (Math.random() - 0.5) * amp; y += (Math.random() - 0.5) * amp * 0.7;
      white = (B.white[0] + (B.white[1] - B.white[0]) * d) * (d < 1 && Math.floor(this.deadFor * (8 + 16 * d)) % 2 === 0 ? 0.7 : 1);
    }
    this.spr.setPosition(x, y).setAlpha(alpha);
    this.glow.setPosition(x, y).setScale(B.glowR / 32 * Math.max(1, pulse)).setAlpha(alpha * B.glowAlpha * Math.max(0, Math.min(1, pulse)));
    this.white.setVisible(white > 0 && alpha > 0);
    if (white > 0) this.white.setFrame(this.spr.frame.name).setPosition(x, y).setAlpha(white * alpha);
    this.chargeUpdate(time);
  }

  // where the end of the staff is right now
  tip() {
    const B = C.boss, p = TIP[this.spr.frame.name] || TIP[0];
    return { x: this.spr.x + (p[0] - B.frameW / 2) * B.scale * (this.spr.flipX ? -1 : 1), y: this.spr.y + (p[1] - B.centreY) * B.scale };
  }

  // the light on the staff: grows before the first shot (sparks are drawn into it), beats while it shoots, then fades
  chargeUpdate(time) {
    const s = this.scene, B = C.boss, c = this.charge;
    if (this.state !== 'attack') { c.setVisible(false); return; }
    const A = B[this.attack], endS = A.firstS + ((A.count || A.shots || A.lanes.length) - 1) * A.everyS; // time of the last shot
    const grow = Math.min(1, this.t / A.firstS), fade = Math.max(0, 1 - Math.max(0, this.t - endS) / 0.35), p = this.tip();
    const size = B.charge.r * (0.25 + 0.75 * grow) * (1 + 0.18 * Math.sin(time / 45));
    c.setVisible(fade > 0).setPosition(p.x, p.y).setScale(size / 32).setAlpha(fade * (0.5 + 0.5 * grow));
    if (this.t < A.firstS && Math.random() < 0.6) {
      const a = Math.random() * TAU, r = 16 + Math.random() * 18, life = 0.28;
      s.emit(s.sparks, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, -Math.cos(a) * r / life, -Math.sin(a) * r / life, life, 2 + Math.random(), B.charge.colors[(Math.random() * B.charge.colors.length) | 0], C.enemies.depth + 0.06, false, 0, true);
    }
  }

  // one red round shot
  shot(angle, speed) {
    const s = this.scene, E = C.enemyBullet, ball = s.textures.exists('eb_ball');
    const p = this.tip(), b = s.spawn(s.enemyBullets, ball ? 'eb_ball' : 'ebullet', p.x, p.y, ball ? E.ball.scale : 2);
    if (!b) return;
    b.setDepth(E.depth);
    b.body.setSize(E.ball.hitSize, E.ball.hitSize);
    const v = speed * C.difficulty.shotSpeed;
    b.body.setVelocity(Math.cos(angle) * v, Math.sin(angle) * v);
  }

  rings() {
    const A = C.boss.rings;
    while (this.shots < A.count && this.t >= A.firstS + this.shots * A.everyS) {
      const turn = this.shots % 2 ? 0.5 : 0; // every second ring is turned half a step, so it fills the gaps
      this.spr.play({ key: 'boss_burst', startFrame: 6 }); // the staff flashes with every ring
      for (let i = 0; i < A.shots; i++) this.shot((i + turn) / A.shots * TAU, A.speed);
      this.shots++;
    }
  }

  spiral() {
    const A = C.boss.spiral;
    while (this.shots < A.shots && this.t >= A.firstS + this.shots * A.everyS) {
      this.shot(Math.PI / 2 + this.shots * A.step, A.speed);
      this.shots++;
    }
  }

  // blobs fall in the left, middle and right lane, in a random order; not onto the witch
  goo() {
    const A = C.boss.goo, s = this.scene;
    while (this.shots < A.lanes.length && this.t >= A.firstS + this.shots * A.everyS) {
      if (!this.shots) this.order = Phaser.Utils.Array.Shuffle(A.lanes.slice());
      const x = this.order[this.shots];
      let y = Phaser.Math.Between(A.y[0], A.y[1]);
      if (Math.hypot(x - s.ship.x, y + A.drift - s.ship.y) < A.clear) y = s.ship.y > (A.y[0] + A.y[1]) / 2 + A.drift ? A.y[0] : A.y[1];
      const p = this.tip();
      s.goo.spit(p.x, p.y, x, y, { avoid: { x: s.ship.x, y: s.ship.y - A.drift, r: A.clear } }); // a blob moved off another puddle stays off her too
      this.shots++;
    }
  }

  hit(b) {
    if (!b.active || !this.solid) return;
    const s = this.scene;
    s.impact(b.x, b.y);
    s.kill(b);
    if (this.ghost <= this.hp) this.ghostHold = C.boss.chip.holdS; // a new chip: the lost piece stays pale a moment (steady fire does not keep it from draining)
    this.hp -= b.dmg;
    this.chipBits();
    sfx('enemyHit');
    this.flashUntil = s.time.now + C.boss.flashMs; // short: she hits it all the time, a long flash would wash it out
    this.drawBar();
    if (this.hp <= 0) this.die();
  }

  // a few bits fall off the bar where the health ended
  chipBits() {
    const s = this.scene, K = C.boss.chip, H = C.boss.bar, x0 = Math.round((W - H.w) / 2), edge = x0 + H.w * Math.max(0, this.hp) / this.max, r = Math.random;
    for (let i = 0; i < K.bits; i++) s.emit(s.sparks, edge - r() * 8, H.y + H.h / 2, (r() - 0.5) * 50, -25 - r() * 25, K.bitLife[0] + r() * (K.bitLife[1] - K.bitLife[0]), K.bitSize[0] + r() * (K.bitSize[1] - K.bitSize[0]), K.bitColor, 51, true, K.bitGravity, true);
  }

  // hurt: dark puffs from its body, more the less health it has
  hurtSmoke(dt) {
    const s = this.scene, U = C.boss.hurt, k = this.hp / this.max;
    let lvl = 0; U.at.forEach(a => { if (k <= a) lvl++; });
    if (!lvl) return;
    this.smokeT -= dt;
    if (this.smokeT > 0) return;
    this.smokeT = U.everyS[lvl - 1] * (0.7 + Math.random() * 0.6);
    const col = U.colors[Math.floor(Math.random() * U.colors.length)];
    s.emit(s.sparks, this.x + (Math.random() - 0.5) * 36, this.y + (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 14, -18 - Math.random() * 14, 0.7 + Math.random() * 0.4, 3 + Math.random() * 2, col, C.enemies.depth + 0.05, true, 0, true);
  }

  die() {
    const s = this.scene, B = C.boss;
    this.go('flee');
    this.spr.play('boss_idle'); this.spr.body.enable = false;
    this.bar.clear(); this.name.setVisible(false); this.charge.setVisible(false); this.white.setVisible(false);
    s.enemyBullets.children.iterate(b => { if (b && b.active) s.kill(b); }); // its shots and puddles go with it
    s.goo.clear();
    sfx('enemyDie');
    s.pop(this.x, this.y - 20, '+' + B.score);
    s.addScore(B.score);
    s.enemiesKilled++; s.medals.onKill(s.enemiesKilled); s.syncMedals();
    this.hops = [...Phaser.Utils.Array.Shuffle(B.fleeSpots.slice()), B.dieAt]; // quick jumps, then the middle
    this.hop = -1; this.moved = false; this.dir = 0; // no sliding while dying
  }

  // each hop: break apart where it is, appear at the next spot; every hop is quicker than the one before. Returns how visible it is.
  flee() {
    const B = C.boss;
    let n = 0, from = 0; // the hop going on now, and when it began
    while (n < this.hops.length && this.t >= from + B.hopS[n]) from += B.hopS[n++];
    if (n >= this.hops.length) { [this.x, this.y] = B.dieAt; this.face(); /* a slow frame can skip the very short last jump */ this.go('dying'); this.nextBlast = 0.1; this.rays = this.scene.add.graphics().setDepth(C.enemies.depth - 0.4); return 1; }
    const half = B.hopS[n] / 2;
    if (n !== this.hop) { this.hop = n; this.moved = false; this.pieces(false, half); this.streak(...this.hops[n], half); }
    const into = this.t - from;
    if (into < half) return 1 - into / half;
    if (!this.moved) { this.moved = true; [this.x, this.y] = this.hops[n]; this.face(); this.pieces(true, half); sfx('enemyHit'); }
    return (into - half) / half;
  }

  // all white in the middle: it shudders harder, light breaks out of it, the rumble comes faster; then the explosion
  dying(dt) {
    const s = this.scene, B = C.boss, k = Math.min(1, this.t / B.shakeS);
    if (this.t >= B.shakeS) { this.finale(); return 1; }
    const g = this.rays, len = 45 + 130 * k * k, turn = this.t * (0.8 + 2 * k);
    g.clear();
    for (let i = 0; i < B.rays; i++) { // beams of light turning behind it
      const a = turn + i / B.rays * TAU, w = 0.05 + 0.05 * k, l = len * (i % 2 ? 0.7 : 1);
      g.fillStyle(i % 2 ? 0xc89cff : 0xffffff, 0.2 + 0.35 * k).fillTriangle(this.x, this.y, this.x + Math.cos(a - w) * l, this.y + Math.sin(a - w) * l, this.x + Math.cos(a + w) * l, this.y + Math.sin(a + w) * l);
    }
    this.nextBlast -= dt;
    if (this.nextBlast <= 0) {
      this.nextBlast = 0.34 - 0.24 * k;
      s.cameras.main.shake(90, 0.003 + 0.006 * k); sfx('enemyDie');
    }
    return k;
  }

  // white flash, rings, a shower of sparks, the coins burst out
  finale() {
    const s = this.scene, B = C.boss, x = this.x, y = this.y;
    const flash = s.add.rectangle(W / 2, C.game.height / 2, W, C.game.height, 0xffffff, 0.7).setDepth(40);
    s.tweens.add({ targets: flash, alpha: 0, duration: 450, onComplete: () => flash.destroy() });
    for (const [grow, ms] of [[4, 350], [6, 550], [9, 800]]) { // three circles racing outwards, thinner as they grow (redrawn each step, so they stay round)
      const o = s.add.graphics({ x, y }).setDepth(C.enemies.depth + 0.06), T = C.feel.ringThick;
      const draw = k => o.clear().lineStyle(T.from + (T.to - T.from) * k, 0xffffff, 1 - k).strokeCircle(0, 0, 22 * (1 + (grow - 1) * k));
      draw(0);
      s.tweens.addCounter({ from: 0, to: 1, duration: ms, ease: 'Quad.easeOut', onUpdate: tw => draw(tw.getValue()), onComplete: () => o.destroy() });
    }
    for (let i = 0; i < B.finaleBits; i++) {
      const a = Math.random() * TAU, v = 60 + Math.random() * 190;
      s.emit(s.sparks, x, y, Math.cos(a) * v, Math.sin(a) * v - 50, 0.8 + Math.random() * 0.8, 2 + Math.random() * 3, B.pieceColors[i % B.pieceColors.length], C.enemies.depth + 0.07, true, 150, true);
    }
    s.cameras.main.shake(500, 0.014);
    sfx('boxOpen'); sfx('enemyDie');
    for (const f of B.coinFans) s.dropEnemyCoins(x, y, { ...f, delay: C.coin.thankDelayMs });
    const rays = this.rays;
    s.tweens.add({ targets: rays, alpha: 0, duration: 500, onComplete: () => rays.destroy() });
    this.go('crumble'); // what is left of it falls apart
    this.spr.play('boss_death');
  }

  // after the explosion: the figure comes apart (death animation) and its pieces drop. Returns how far (0..1).
  crumble(dt) {
    const s = this.scene, B = C.boss, k = Math.min(1, this.t / B.crumbleS);
    if (k >= 1) {
      this.spr.destroy(); this.glow.destroy(); this.white.destroy(); this.charge.destroy(); this.bar.destroy(); this.name.destroy();
      this.state = 'gone'; this.done = true;
      return 1;
    }
    for (this.bits += B.crumbleBits * dt; this.bits >= 1; this.bits--) { // from the top first, lower and lower
      const x = this.x + Phaser.Math.Between(-28, 28), y = this.y - 55 + 100 * k + Phaser.Math.Between(-14, 14);
      s.emit(s.sparks, x, y, Math.random() * 30 - 15, Math.random() * 30, 0.5 + Math.random() * 0.5, 2 + Math.random() * 3, B.pieceColors[(Math.random() * B.pieceColors.length) | 0], C.enemies.depth + 0.05, true, 220, true);
    }
    return k;
  }

  // shown = how much of the bar is wiped in so far, from the left (1 = all of it)
  drawBar(shown = 1) {
    const g = this.bar, H = C.boss.bar, P = C.menu.pal, x = Math.round((W - H.w) / 2), k = Math.max(0, this.hp / this.max);
    g.clear();
    if (shown <= 0) return;
    const w = H.w * shown;
    g.fillStyle(P.cream, 0.9).fillRect(x - 1, H.y - 1, w + 2, H.h + 2); // a thin light frame
    g.fillStyle(P.dark, 1).fillRect(x - 0.5, H.y - 0.5, w + 1, H.h + 1);
    g.fillStyle(H.color, 1).fillRect(x, H.y, Math.ceil(Math.min(w, H.w * k)), H.h);
    const gk = Math.min(1, this.ghost / this.max), K = C.boss.chip;
    if (gk > k) g.fillStyle(K.color, K.alpha).fillRect(x + Math.ceil(Math.min(w, H.w * k)), H.y, Math.max(0, Math.ceil(Math.min(w, H.w * gk)) - Math.ceil(Math.min(w, H.w * k))), H.h); // the part just lost
  }
}
