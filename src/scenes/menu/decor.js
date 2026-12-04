// The sky, the little friends, effects and tilt. Methods of MenuScene (added to it in MenuScene.js), so `this` is the scene.
import { CONFIG as C, hex } from '../../config.js';
import { FONT_TITLE, titleShadow } from '../../hud.js';
import { W, H, M, P } from './shared.js';

export class DecorPart {
  // Animated sky and the little Halloween friends. They sit around the path and take no input. Animations are made once.
  // Each friend moves through a small position object (pos): the bob / sway tweens change pos, and update() puts pos + the tilt shift on the sprite.
  addArt() {
    const mk = (key, tex, fps, frames) => { if (!this.anims.exists(key)) this.anims.create({ key, frames: this.anims.generateFrameNumbers(tex, { start: 0, end: frames - 1 }), frameRate: fps, repeat: -1 }); };
    const sky = M.sky;
    this.cutMoon();
    mk('menu_sky', 'menu_sky', sky.fps, sky.frames);
    this.skySprite = this.add.sprite(W / 2, H / 2, 'menu_sky').setScale(W / sky.frameW * sky.cover).setDepth(-10).play('menu_sky'); // bigger than the screen (sky.cover) so the tilt and the stage scroll can shift it without showing an edge
    this.moon = this.add.image(sky.moon.x, sky.moon.y, 'menu_moon').setScale(this.skySprite.scaleX).setDepth(-9);
    this.decorItems = [];
    for (const d of M.decor) {
      mk('menu_' + d.key, 'menu_' + d.key, d.fps, d.frames);
      const s = this.add.sprite(d.x, d.y, 'menu_' + d.key).setOrigin(d.originX, d.originY).setScale(d.scale).setFlipX(!!d.flipX).setDepth(d.depth ?? -5); // depth: higher = in front (the four friends are in front of everything)
      s.play('menu_' + d.key);
      s.anims.setCurrentFrame(s.anims.currentAnim.frames[Phaser.Math.Between(0, d.frames - 1)]);
      const pos = { x: d.x, y: d.y };
      this.decorItems.push({ s, pos, par: d.par || 0, key: d.key });
      const motion = () => { // the little constant motion (bob, sway, tilt, fade); starts after a fly-in
        if (d.bob) this.tweens.add({ targets: pos, y: d.y + d.bob, duration: d.bobMs / 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Phaser.Math.Between(0, 600) });
        // a little sway in every direction (sideways, tilt) on top of the up-down bob; each runs at its own pace so the path never repeats exactly. swayX = px, swayDeg = degrees, swayMs = full swing time.
        if (d.swayX) this.tweens.add({ targets: pos, x: d.x + d.swayX, duration: d.swayMs / 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Phaser.Math.Between(0, 600) });
        if (d.swayDeg) { s.setAngle(-d.swayDeg); this.tweens.add({ targets: s, angle: d.swayDeg, duration: d.swayMs * 0.7, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); }
        if (d.fade) { s.setAlpha(d.fade[1]); this.tweens.add({ targets: s, alpha: d.fade[0], duration: d.fadeMs / 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Phaser.Math.Between(0, 800) }); } // fades in and out a little (the ghost)
      };
      if (d.introX) { pos.x = d.x + d.introX; this.tweens.add({ targets: pos, x: d.x, duration: 1100, delay: 350, ease: 'Cubic.easeOut', onComplete: motion }); } else motion();
    }
  }

  // The orange moon is painted into every frame of the sky: paint it out (with the sky colour beside it) and keep one copy as its own
  // picture 'menu_moon', so it can sit anywhere. Done once; the textures stay for later visits to the menu.
  cutMoon() {
    const T = this.textures, S = M.sky, [bx, by, bw, bh] = S.moon.box;
    if (T.exists('menu_moon')) return;
    const src = T.get('menu_sky').getSourceImage(), cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
    const cx = cv.getContext('2d'); cx.drawImage(src, 0, 0);
    const moon = T.createCanvas('menu_moon', bw, bh), mx = moon.getContext(), out = mx.createImageData(bw, bh);
    for (let f = 0; f < S.frames; f++) {
      const fx = (f % S.cols) * S.frameW + bx, fy = Math.floor(f / S.cols) * S.frameH + by, d = cx.getImageData(fx, fy, bw, bh), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        if (p[i] < 200 || p[i + 1] < 100) continue; // not moon orange
        if (f === 0) out.data.set(p.slice(i, i + 4), i);
        const edge = i - (i % (bw * 4)); // the first pixel of this row: plain sky
        p.set(p.slice(edge, edge + 4), i);
      }
      cx.putImageData(d, fx, fy);
    }
    mx.putImageData(out, 0, 0); moon.refresh();
    T.remove('menu_sky'); T.addSpriteSheet('menu_sky', cv, { frameWidth: S.frameW, frameHeight: S.frameH });
  }

  // The word SHOP on the cauldron's pot (title font) and the gold glow behind it (showBank turns the glow on and off). Both move with the cauldron when the phone tilts.
  // The glow is a picture painted once (a radial fade), so it also works in canvas mode.
  makeShopSign() {
    const S = C.shop.sign, G = C.shop.glow, par = this.decorItems.find(i => i.key === 'boiler').par;
    if (!this.textures.exists('menu_shopglow')) {
      const cv = this.textures.createCanvas('menu_shopglow', 64, 64), c = cv.getContext(), f = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      const rgb = [(G.color >> 16) & 255, (G.color >> 8) & 255, G.color & 255].join(',');
      f.addColorStop(0, 'rgba(' + rgb + ',1)'); f.addColorStop(0.55, 'rgba(' + rgb + ',0.65)'); f.addColorStop(1, 'rgba(' + rgb + ',0)');
      c.fillStyle = f; c.fillRect(0, 0, 64, 64); cv.refresh();
    }
    this.shopGlow = this.add.image(G.x, G.y, 'menu_shopglow').setDisplaySize(G.rx * 2, G.ry * 2).setDepth(49).setAlpha(G.alphaMin).setVisible(false); // just behind the cauldron (50)
    this.tweens.add({ targets: this.shopGlow, alpha: G.alphaMax, duration: G.ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.shopSign = titleShadow(this.add.text(S.x, S.y, 'Shop', { ...FONT_TITLE, fontSize: S.size + 'px', color: hex(S.color), stroke: hex(P.shadow), strokeThickness: 0}).setOrigin(0.5).setDepth(52)); // the title drop shadow
    this.decorItems.push({ s: this.shopGlow, pos: { x: G.x, y: G.y }, par, key: 'shopglow' }, { s: this.shopSign, pos: { x: S.x, y: S.y }, par, key: 'shopsign' });
    const WG = C.shop.wordGlow; // its own picture: canvas mode cannot tint the gold one
    if (!this.textures.exists('menu_wordglow')) {
      const cv = this.textures.createCanvas('menu_wordglow', 64, 64), c = cv.getContext(), f = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      const rgb = [(WG.color >> 16) & 255, (WG.color >> 8) & 255, WG.color & 255].join(',');
      f.addColorStop(0, 'rgba(' + rgb + ',1)'); f.addColorStop(0.5, 'rgba(' + rgb + ',0.6)'); f.addColorStop(1, 'rgba(' + rgb + ',0)');
      c.fillStyle = f; c.fillRect(0, 0, 64, 64); cv.refresh();
    }
    const glow = this.add.image(S.x, S.y, 'menu_wordglow').setDisplaySize(WG.rx * 2, WG.ry * 2).setDepth(51.5).setAlpha(WG.alphaMin); // over the pot and its bubbles, under the word
    this.tweens.add({ targets: glow, alpha: WG.alphaMax, duration: C.shop.glow.ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.decorItems.push({ s: glow, pos: { x: S.x, y: S.y }, par, key: 'wordglow' });
  }

  // ---- little pictures and effects -------------------------------------------------------------------------------------------------
  // One 2x2 white square, tinted and scaled for every spark, bubble, firefly and star (pooled: the same few pictures are used again and again).
  makeBits() {
    if (!this.textures.exists('menu_px')) { const cv = this.textures.createCanvas('menu_px', 2, 2), cx = cv.getContext(); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, 2, 2); cv.refresh(); }
    this.bitPool = [];
  }

  // One bit flies from (x, y) with speed (vx, vy) px/s for life ms, shrinking from scale s0 to s1 and fading from alpha a0 to 0.
  bit(x, y, o) {
    let im = this.bitPool.find(b => !b.busy);
    if (!im) { im = this.add.image(0, 0, 'menu_px'); im.busy = false; this.bitPool.push(im); }
    im.busy = true;
    im.setVisible(true).setPosition(x, y).setTint(o.tint).setScale(o.s0).setAlpha(o.a0).setDepth(o.depth === undefined ? 51 : o.depth).setBlendMode(o.add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    this.tweens.add({ targets: im, x: x + o.vx * o.life / 1000, y: y + o.vy * o.life / 1000, alpha: 0, scale: o.s1, duration: o.life, ease: 'Sine.easeOut', onComplete: () => { im.busy = false; im.setVisible(false); } });
  }

  startEffects() {
    if (this.fxLow) return;
    const B = M.bits, rnd = (a, b) => Phaser.Math.Between(a, b), pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const boiler = this.decorItems.find(i => i.key === 'boiler'), witch = this.decorItems.find(i => i.key === 'witch');
    if (boiler) this.time.addEvent({ delay: B.cauldron.every, loop: true, callback: () => { // bubbles rise from the cauldron
      const s = boiler.s;
      this.bit(s.x + rnd(-B.cauldron.spread, B.cauldron.spread), s.y - s.displayHeight + B.cauldron.dy + rnd(-1, 2), { tint: pick(B.cauldron.tints), vx: rnd(-6, 6), vy: -rnd(20, 34), life: rnd(1200, 1900), s0: 1.6, s1: 0.5, a0: 0.9, add: true, depth: 51.7 }); // over the pot and the word's glow, under the word
    } });
    if (witch) this.time.addEvent({ delay: B.trail.every, loop: true, callback: () => { // sparks fall behind her broom
      const s = witch.s;
      const front = Math.random() < B.trail.front; // in front: starts on the bristles and is drawn over the witch (depth 50)
      this.bit(s.x + B.trail.dx + (front ? rnd(-9, 1) : rnd(-4, 4)), s.y + B.trail.dy + (front ? rnd(-6, 3) : rnd(-4, 4)), { tint: pick(B.trail.tints), vx: -rnd(10, 26), vy: rnd(2, 18), life: rnd(900, 1500), s0: front ? B.trail.frontSize : B.trail.size, s1: 0.6, a0: 1, add: B.trail.add, depth: front ? 50.5 : 49 }); // bigger, longer lived and (not additive) clearly visible on the light sky
    } });
    // fireflies: a few dots wander slowly and blink
    const F = B.fireflies;
    for (let i = 0; i < F.count; i++) {
      const f = this.add.image(rnd(F.area[0], F.area[2]), rnd(F.area[1], F.area[3]), 'menu_px').setTint(F.color).setScale(1.5).setDepth(-2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.1);
      const wander = () => this.tweens.add({ targets: f, x: Phaser.Math.Clamp(f.x + rnd(-34, 34), F.area[0], F.area[2]), y: Phaser.Math.Clamp(f.y + rnd(-34, 34), F.area[1], F.area[3]), duration: rnd(2200, 4200), ease: 'Sine.easeInOut', onComplete: wander });
      wander();
      this.tweens.add({ targets: f, alpha: 0.9, duration: rnd(700, 1500), yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: rnd(0, 1500) });
    }
    // a shooting star every now and then
    const next = () => this.time.delayedCall(rnd(B.star.everyMs[0], B.star.everyMs[1]), () => { this.shootingStar(); next(); });
    next();
  }

  // A streak across the sky: a bright head flies, and leaves a short trail that fades (behind the path line).
  shootingStar() {
    const S = M.bits.star, x0 = Phaser.Math.Between(S.x[0], S.x[1]), y0 = Phaser.Math.Between(S.y[0], S.y[1]), head = { t: 0 };
    this.tweens.add({ targets: head, t: 1, duration: S.ms, ease: 'Sine.easeIn', onUpdate: () => this.bit(x0 + S.dx * head.t, y0 + S.dy * head.t, { tint: 0xffffff, vx: 0, vy: 0, life: 380, s0: 1.6, s1: 0.2, a0: 1, add: true, depth: -3 }) });
  }

  // A burst of little sparks where the player touches.
  sparks(x, y) {
    if (this.fxLow) return;
    const T = M.bits.tap;
    for (let i = 0; i < T.count; i++) {
      const a = (i / T.count) * Math.PI * 2 + Math.random() * 0.6, dist = Phaser.Math.Between(T.dist[0], T.dist[1]), speed = dist / (T.ms / 1000);
      this.bit(x, y, { tint: T.tints[i % T.tints.length], vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: T.ms, s0: 1.8, s1: 0.4, a0: 1, add: true, depth: 60 });
    }
  }

  // A small pop on a pressed button (UPDATE's text, the gear picture).
  bounce(c) {
    const t = [c.label, c.img && !c.img.sliced ? c.img : null].filter(Boolean);
    if (t.length) this.tweens.add({ targets: t, scale: 1.18, duration: 90, yoyo: true, ease: 'Sine.easeOut' });
  }

  // ---- tilt parallax: when the phone is tilted the friends and the sky shift a few pixels (near ones more, and the other way)
  setupTilt() {
    const T = M.tilt;
    this.tilt = { x: 0, y: 0 }; this.tiltTarget = { x: 0, y: 0 }; this.tiltLast = null;
    if (!T.on || this.fxLow || typeof window === 'undefined' || !window.addEventListener) return;
    // Only CHANGES count (how the phone is held does not matter) and the shift drifts back to the middle. The angles wrap around
    // when the phone is tipped far (e.g. 89 becomes -89): that is taken the short way, and a sudden big leap is ignored.
    const short = (d, span) => ((d + span / 2) % span + span) % span - span / 2;
    const on = e => {
      if (e.gamma == null || e.beta == null) return;
      const last = this.tiltLast; this.tiltLast = { g: e.gamma, b: e.beta };
      if (!last) return;
      const dg = short(e.gamma - last.g, 180), db = short(e.beta - last.b, 360);
      if (Math.abs(dg) > T.jump || Math.abs(db) > T.jump) return;
      this.tiltTarget.x = Phaser.Math.Clamp(this.tiltTarget.x * 0.98 + dg / T.range, -1, 1);
      this.tiltTarget.y = Phaser.Math.Clamp(this.tiltTarget.y * 0.98 + db / T.range, -1, 1);
    };
    window.addEventListener('deviceorientation', on);
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') this.input.once('pointerdown', () => { try { DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) { /* no permission */ } }); // iPhones ask once
    this.events.once('shutdown', () => window.removeEventListener('deviceorientation', on));
  }

  tiltStep(delta) {
    if (!this.tilt || !this.decorItems) return;
    const T = M.tilt, k = 1 - Math.exp(-T.ease * Math.min(delta, 50) / 1000);
    this.tilt.x += (this.tiltTarget.x - this.tilt.x) * k; this.tilt.y += (this.tiltTarget.y - this.tilt.y) * k;
    for (const it of this.decorItems) it.s.setPosition(it.pos.x - this.tilt.x * it.par, it.pos.y - this.tilt.y * it.par);
    if (this.skySprite) this.skySprite.setPosition(W / 2 + this.tilt.x * T.sky, H / 2 + this.tilt.y * T.sky + this.scroll * M.sky.scrollPar); // the sky follows the stage scroll, slowly: parallax
    if (this.skySprite && this.moon) this.moon.setPosition(M.sky.moon.x + this.skySprite.x - W / 2, M.sky.moon.y + this.skySprite.y - H / 2); // the moon belongs to the sky
    if (this.moon) this.moon.setPosition(M.sky.moon.x + this.skySprite.x - W / 2, M.sky.moon.y + this.skySprite.y - H / 2); // the moon moves with the sky
  }
}
