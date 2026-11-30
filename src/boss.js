// The stage boss (Swamp: the Necromancer). Comes after the last wave. It appears, casts one of its attacks, rests, breaks
// apart and appears somewhere else, again and again. Attacks in turn: rings, spiral, goo rain. All numbers: config.js (boss).
import { CONFIG as C } from './config.js';
import { sfx } from './sound.js';

const W = C.game.width, TAU = Math.PI * 2;
// Frames of assets/enemies/necromancer.png: [first, count, frames per second, repeat]
const ANIMS = { idle: [0, 8, 9, -1], burst: [8, 13, 12, 0], raise: [21, 10, 12, 0], hand: [34, 17, 12, 0], death: [51, 10, 8, 0] };
const ATTACKS = ['rings', 'spiral', 'goo'];
const POSE = { rings: 'burst', spiral: 'raise', goo: 'hand' };

export function loadBossArt(scene) {
  const B = C.boss;
  scene.load.spritesheet('boss', 'assets/' + B.file, { frameWidth: B.frameW, frameHeight: B.frameH });
}

export class Boss {
  constructor(scene) {
    this.scene = scene;
    this.state = 'waiting'; this.t = 0; this.done = false; this.spr = null;
    this.turn = 0; this.spot = 1; this.hp = this.max = C.boss.hp; this.flashUntil = 0;
    scene.makeWhiteSheet('boss');
    for (const [name, [first, n, fps, repeat]] of Object.entries(ANIMS)) {
      const key = 'boss_' + name;
      if (!scene.anims.exists(key)) scene.anims.create({ key, frames: scene.anims.generateFrameNumbers('boss', { start: first, end: first + n - 1 }), frameRate: fps, repeat });
    }
    if (!scene.textures.exists('boss_glow')) { // a soft light behind it: the dark figure must stand out on the dark swamp
      const cv = scene.textures.createCanvas('boss_glow', 64, 64), cx = cv.getContext(), g = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
      const rgb = [16, 8, 0].map(b => (C.boss.glowColor >> b) & 255).join(','); // painted in: a tint does nothing in CANVAS mode
      g.addColorStop(0, 'rgba(' + rgb + ',0.9)'); g.addColorStop(0.5, 'rgba(' + rgb + ',0.4)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      cx.fillStyle = g; cx.fillRect(0, 0, 64, 64); cv.refresh(); cv.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }

  go(state) { this.state = state; this.t = 0; this.shots = 0; }

  // it can be shot, and touching it hurts
  get solid() { return this.state === 'wait' || this.state === 'attack' || this.state === 'rest'; }

  start() {
    const s = this.scene, B = C.boss;
    this.x = B.spots[this.spot]; this.y = B.y;
    this.glow = s.add.image(this.x, this.y, 'boss_glow').setScale(B.glowR / 32).setDepth(C.enemies.depth - 0.5); // normal paint: the ADD blend washed the figure out in CANVAS mode
    const spr = this.spr = s.physics.add.sprite(this.x, this.y, 'boss', 0).setOrigin(0.5, B.centreY / B.frameH).setScale(B.scale).setDepth(C.enemies.depth);
    spr.body.setSize(B.hitW, B.hitH, false).setOffset(B.frameW / 2 - B.hitW / 2, B.centreY - B.hitH / 2);
    spr.body.moves = false;
    this.white = s.add.sprite(this.x, this.y, 'boss_w', 0).setOrigin(spr.originX, spr.originY).setScale(B.scale).setDepth(C.enemies.depth + 0.01).setVisible(false);
    this.bar = s.add.graphics().setDepth(50);
    s.physics.add.overlap(spr, s.bullets, (boss, b) => this.hit(b));
    s.physics.add.overlap(s.ship, spr, () => { if (this.solid) s.hurtPlayer(); });
    s.enemiesSpawned++;
    this.drawBar();
    this.appear();
  }

  appear() {
    this.go('appear');
    this.spr.play('boss_idle');
    this.pieces(true);
  }

  // little squares: flying out when it breaks apart, flying in when it appears
  pieces(inward) {
    const s = this.scene, B = C.boss;
    for (let i = 0; i < B.pieces; i++) {
      const a = Math.random() * TAU, r = 18 + Math.random() * 40, life = inward ? B.appearS : B.vanishS, v = r / life;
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
    if (this.state === 'gone') return;
    this.t += dt;
    const bob = Math.sin(time / 420) * B.bob;
    let alpha = 1;
    if (this.state === 'appear') {
      alpha = Math.min(1, this.t / B.appearS);
      if (this.t >= B.appearS) this.go('wait');
    } else if (this.state === 'wait') {
      if (this.t >= B.waitS) {
        this.attack = ATTACKS[this.turn++ % ATTACKS.length];
        this.go('attack');
        this.spr.play('boss_' + POSE[this.attack]);
        s.ring(this.x, this.y, 0xffffff, 3, 350, 0.7); // the warning
      }
    } else if (this.state === 'attack') {
      this[this.attack]();
      if (this.t >= B[this.attack].lastS) { this.spr.play('boss_idle'); this.go('rest'); }
    } else if (this.state === 'rest') {
      if (this.t >= B.restS) { this.go('vanish'); this.pieces(false); }
    } else if (this.state === 'vanish') {
      alpha = Math.max(0, 1 - this.t / B.vanishS);
      if (this.t >= B.vanishS) { // somewhere else (never the same spot twice)
        this.spot = (this.spot + 1 + Math.floor(Math.random() * (B.spots.length - 1))) % B.spots.length;
        this.x = B.spots[this.spot]; this.y = B.y + Math.random() * B.yJitter;
        this.appear(); alpha = 0;
      }
    } else if (this.state === 'dying') {
      this.dying();
    }
    const y = this.state === 'dying' ? this.spr.y : this.y + bob;
    this.spr.setPosition(this.x, y).setAlpha(alpha);
    this.glow.setPosition(this.x, y).setAlpha(alpha * B.glowAlpha * (0.8 + 0.2 * Math.sin(time / 300)));
    const flash = time < this.flashUntil && alpha > 0;
    this.white.setVisible(flash);
    if (flash) this.white.setFrame(this.spr.frame.name).setPosition(this.x, y).setAlpha(B.flashAlpha * alpha);
  }

  // one red round shot
  shot(angle, speed) {
    const s = this.scene, E = C.enemyBullet, ball = s.textures.exists('eb_ball');
    const b = s.spawn(s.enemyBullets, ball ? 'eb_ball' : 'ebullet', this.x, this.spr.y, ball ? E.ball.scale : 2);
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
      s.goo.spit(this.x, this.spr.y - 10, x, y);
      this.shots++;
    }
  }

  hit(b) {
    if (!b.active || !this.solid) return;
    const s = this.scene;
    s.impact(b.x, b.y);
    s.kill(b);
    this.hp -= b.dmg;
    sfx('enemyHit');
    this.flashUntil = s.time.now + C.boss.flashMs; // short: she hits it all the time, a long flash would wash it out
    this.drawBar();
    if (this.hp <= 0) this.die();
  }

  die() {
    const s = this.scene;
    this.go('dying');
    this.spr.play('boss_death'); this.spr.body.enable = false;
    this.bar.clear();
    s.enemyBullets.children.iterate(b => { if (b && b.active) s.kill(b); }); // its shots and puddles go with it
    s.goo.clear();
    sfx('enemyDie');
    s.pop(this.x, this.y - 20, '+' + C.boss.score);
    s.addScore(C.boss.score);
    s.enemiesKilled++; s.medals.onKill(s.enemiesKilled); s.syncMedals();
  }

  // small blasts while it falls apart, then the coins burst out
  dying() {
    const s = this.scene, B = C.boss;
    while (this.shots < B.blasts && this.t >= this.shots * B.dieS / B.blasts) {
      s.explode(this.x + Phaser.Math.Between(-24, 24), this.spr.y + Phaser.Math.Between(-34, 34), true, B.pieceColors, false);
      s.bigShake(); sfx('enemyDie');
      this.shots++;
    }
    if (this.t < B.dieS) return;
    sfx('boxOpen');
    for (const f of B.coinFans) s.dropEnemyCoins(this.x, this.y, { ...f, delay: C.coin.thankDelayMs });
    this.spr.destroy(); this.glow.destroy(); this.white.destroy(); this.bar.destroy();
    this.state = 'gone'; this.done = true;
  }

  drawBar() {
    const g = this.bar, H = C.boss.bar, P = C.menu.pal, x = Math.round((W - H.w) / 2), k = Math.max(0, this.hp / this.max);
    g.clear();
    g.fillStyle(P.dark, 0.85).fillRect(x - 2, H.y - 2, H.w + 4, H.h + 4);
    g.fillStyle(H.color, 1).fillRect(x, H.y, Math.ceil(H.w * k), H.h);
    g.lineStyle(1, P.cream, 0.9).strokeRect(x - 2.5, H.y - 2.5, H.w + 5, H.h + 5);
  }
}
