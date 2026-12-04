// Glows, tints, sparks, rings and warnings. Methods of PlayScene (added to it in PlayScene.js), so `this` is the scene.
import { sfx } from '../../sound.js';
import { CONFIG as C, hex } from '../../config.js';
import { PX } from '../../sprites.js';
import { boom } from '../../boom.js';
import { SHINE_KINDS, GLOW_MAX, RAYS_MAX, W, H, R, TAU, SHOT_TINTS } from './shared.js';

export class EffectsPart {
  // A copy of a sprite sheet with every visible pixel white (same frames). The hit flash shows it on top of the enemy.
  // (setTintFill, the usual way, only works in WebGL; some browsers draw in CANVAS mode, where it does nothing.)
  makeWhiteSheet(key) {
    const wk = key + '_w';
    if (this.textures.exists(wk)) return;
    const src = this.textures.get(key), img = src.getSourceImage(), cv = this.textures.createCanvas(wk, img.width, img.height), ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0); ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, img.width, img.height);
    cv.refresh();
    src.getFrameNames().forEach(n => { const f = src.get(n); cv.add(n, 0, f.cutX, f.cutY, f.cutWidth, f.cutHeight); });
  }

  // A copy of a sheet with every colour's hue turned by `deg` degrees (same frames, same brightness and see-through parts).
  makeHueSheet(key, newKey, deg, range = null, valueMul = 1, satMul = 1) { // range = [from, to] degrees: only colours with a hue inside it are turned (the cork and ribbon keep their colour)
    if (this.textures.exists(newKey)) return;
    const src = this.textures.get(key), img = src.getSourceImage(), cv = this.textures.createCanvas(newKey, img.width, img.height), ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, img.width, img.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
      if (c === 0) continue; // grey stays grey
      let h = mx === r ? ((g - b) / c) % 6 : (mx === g ? (b - r) / c + 2 : (r - g) / c + 4); h = (h * 60 + 360) % 360;
      if (range && (h < range[0] || h > range[1])) continue;
      h = ((h + deg) % 360 + 360) % 360;
      const v = mx * valueMul, sat = Math.min(1, (c / mx) * satMul), c2 = v * sat, x = c2 * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c2;
      const [rr, gg, bb] = h < 60 ? [c2, x, 0] : h < 120 ? [x, c2, 0] : h < 180 ? [0, c2, x] : h < 240 ? [0, x, c2] : h < 300 ? [x, 0, c2] : [c2, 0, x];
      p[i] = Math.round((rr + m) * 255); p[i + 1] = Math.round((gg + m) * 255); p[i + 2] = Math.round((bb + m) * 255);
    }
    ctx.putImageData(d, 0, 0); cv.refresh();
    src.getFrameNames().forEach(n => { const f = src.get(n); cv.add(n, 0, f.cutX, f.cutY, f.cutWidth, f.cutHeight); });
  }

  // Spinning rays: 8 wedges drawn as whole pixels. Next to the sprite a ray is S.widthStart px wide, at the tip S.widthEnd px, and it fades toward the tip (S.alphaEnd).
  // A pixel belongs to a ray when it lies along the ray (between inner and radius) and within half the ray's width at that distance. f = 0..2 turns the rays a bit further each picture.
  drawRays(ctx, S, f, color) {
    const n = ctx.canvas.width, M = (n - 1) / 2, R = Math.min(S.radius, M), w0 = S.widthStart || 2, w1 = S.widthEnd || 6, a1 = S.alphaEnd === undefined ? 0.2 : S.alphaEnd; // M = centre pixel of the fixed-size picture (so the tune panel can change the length live)
    ctx.clearRect(0, 0, n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - (M + 0.5), dy = y + 0.5 - (M + 0.5), r = Math.hypot(dx, dy);
      if (r < S.inner || r > R) continue;
      const t = (r - S.inner) / (R - S.inner), width = w0 + (w1 - w0) * t;
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + f * Math.PI / 12, along = dx * Math.cos(a) + dy * Math.sin(a), perp = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
        if (along > 0 && perp <= width / 2) { ctx.globalAlpha = 0.95 + (a1 - 0.95) * t; ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1); break; }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Draws the beams and glow of coin / heart / potion again from the current config numbers (the tune panel calls this after a change).
  rebuildRays() {
    for (const [kind, pre] of SHINE_KINDS) {
      const S = C.sprites[kind + 'Shine'];
      if (!S) continue;
      for (let f = 0; f < 3; f++) { const t = this.textures.get(pre + f); if (t && t.getContext) { this.drawRays(t.getContext(), S, f, S.rayColor); t.refresh(); } } // CanvasTexture: getContext() + refresh()
      const g = this.textures.get(kind + 'Glow');
      if (g && g.getContext) { this.drawGlow(g.getContext(), S); g.refresh(); }
    }
  }

  // The main colour of an enemy picture (cached per picture): the average of its solid pixels, weighted so strong colours count more than grey, then brightened a little for the glow.
  enemyGlowColor(e, fallback) {
    this.glowCache = this.glowCache || {};
    const fr = e.frame, key = e.texture.key + ':' + fr.name;
    if (this.glowCache[key] != null) return this.glowCache[key];
    let col = fallback;
    try {
      const cv = document.createElement('canvas'); cv.width = fr.cutWidth; cv.height = fr.cutHeight;
      const cx = cv.getContext('2d'); cx.drawImage(fr.source.image, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
      const d = cx.getImageData(0, 0, cv.width, cv.height).data; let r = 0, g = 0, b = 0, w = 0;
      for (let k = 0; k < d.length; k += 4) {
        if (d[k + 3] < 200) continue;
        const mx = Math.max(d[k], d[k + 1], d[k + 2]), mn = Math.min(d[k], d[k + 1], d[k + 2]), sat = mx ? (mx - mn) / mx : 0, wt = 0.05 + sat * sat * (mx / 255); // bright, saturated pixels decide; dark outlines and grey barely count
        r += d[k] * wt; g += d[k + 1] * wt; b += d[k + 2] * wt; w += wt;
      }
      if (w > 0) {
        r /= w; g /= w; b /= w; const mx = Math.max(r, g, b) || 1, f = 255 / mx; // stretch to full brightness (keeps the hue)
        col = (Math.min(255, Math.round(r * f)) << 16) | (Math.min(255, Math.round(g * f)) << 8) | Math.min(255, Math.round(b * f));
      }
    } catch (err) { /* keep the fallback */ }
    return (this.glowCache[key] = col);
  }

  // Small pixel-art pictures made in code (no files): the muzzle flash at the wand and the shine behind a coin.
  makeShineTextures() {
    const pix = (key, rows, pal) => { // rows of characters, '.' = empty
      if (this.textures.exists(key)) return;
      const w = rows[0].length, h = rows.length, cv = this.textures.createCanvas(key, w, h), ctx = cv.getContext('2d');
      rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { ctx.fillStyle = pal[ch]; ctx.fillRect(x, y, 1, 1); } }));
      cv.refresh();
    };
    const GL = C.enemies.glow; // soft aura behind enemies: flat rings (like the lantern glow) of one warm dark colour, made once
    if (GL.on && !this.textures.exists('enemyGlow')) {
      const n = GL.texels * 2 + 1, cv = this.textures.createCanvas('enemyGlow', n, n), cx = cv.getContext();
      const rgb = '255,255,255'; // the glow picture is white: every enemy tints it with its own main colour (enemyGlowColor)
      const grad = cx.createRadialGradient(GL.texels, GL.texels, 0, GL.texels, GL.texels, GL.texels); // a smooth soft glow (the lantern style rings are added on top: both effects mixed)
      grad.addColorStop(0, 'rgba(' + rgb + ',' + GL.soft + ')'); grad.addColorStop(0.35, 'rgba(' + rgb + ',' + GL.soft * 0.55 + ')'); grad.addColorStop(0.7, 'rgba(' + rgb + ',' + GL.soft * 0.15 + ')'); grad.addColorStop(1, 'rgba(' + rgb + ',0)');
      cx.fillStyle = grad; cx.fillRect(0, 0, n, n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const d = Math.hypot(x - GL.texels, y - GL.texels), ring = GL.rings.find(r => d <= r.r * GL.texels);
        if (ring) { cx.fillStyle = hex(GL.color); cx.globalAlpha = ring.a; cx.fillRect(x, y, 1, 1); }
      }
      cx.globalAlpha = 1; cv.refresh();
      cv.setFilter(Phaser.Textures.FilterMode.LINEAR); // a regular smooth glow (not pixel art): the picture is smoothed when it is scaled up
    }
    const fire = { y: '#bfe9ff', o: '#4aa3ff', w: '#ffffff' }; // the muzzle burst matches the blue shot
    pix('muzzleA', ['..y..', '.yoy.', 'yowoy', '.yoy.', '..y..'], fire); // smaller than before: the old 7x7 burst on every shot looked like flashing
    pix('muzzleB', ['...', '.y.', '...'].map((r, i) => i === 1 ? 'ywy' : '.y.'), fire);
    pix('glint0', ['..w..', '..w..', 'wwwww', '..w..', '..w..'], { w: '#ffffff' });
    pix('glint1', ['.w.', 'www', '.w.'], { w: '#ffffff' });
    for (const [kind, pre] of SHINE_KINDS) { // beams (3 turned pictures) and glow, one set per drop kind; fixed size so the tune panel can redraw them
      const S = C.sprites[kind + 'Shine'];
      if (!S || this.textures.exists(pre + '0')) continue;
      for (let f = 0; f < 3; f++) this.textures.createCanvas(pre + f, RAYS_MAX * 2 + 1, RAYS_MAX * 2 + 1);
      this.textures.createCanvas(kind + 'Glow', GLOW_MAX * 2 + 1, GLOW_MAX * 2 + 1);
    }
    this.rebuildRays();
  }

  // Draws the soft glow (flat rings, colours per drop) into its fixed-size picture.
  drawGlow(ctx, S) {
    const G = S.glow, n = ctx.canvas.width, M = (n - 1) / 2;
    ctx.clearRect(0, 0, n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dd = Math.hypot(x - M, y - M), i = G.rings.findIndex(r => dd <= r.r * G.size);
      if (i >= 0) { ctx.fillStyle = hex(S.glowColors[i]); ctx.globalAlpha = Math.min(1, G.rings[i].a * G.opacity); ctx.fillRect(x, y, 1, 1); }
    }
    ctx.globalAlpha = 1;
  }

  // EVERY drop on screen (coins, hearts, potions) gets the same shine: soft glow, spinning beams and a little twinkle.
  // One glow + beams + twinkle picture set per drop in a pool; each drop twinkles at its own moment.
  updateShine(time) {
    for (const [kind, pre, group] of [['coin', 'rays', this.coins], ['heart', 'raysh', this.heartUps], ['potion', 'praysg', this.weaponUps]]) {
      const S = C.sprites[kind + 'Shine'], pool = this.shinePools[kind];
      if (!S || !group) continue;
      let n = 0;
      const live = []; group.children.iterate(c => { if (c && c.active && c.y > -10 && c.y < H) live.push(c); });
      // coins in a stack (a chest spill): only the coin in FRONT (lowest on screen) of its stack gets the shine, so the effects do not pile up
      const front = kind === 'coin' && S.groupPx > 0 ? live.filter((c, i) => !live.some((d, j) => j !== i && (d.y > c.y || (d.y === c.y && j > i)) && Math.hypot(d.x - c.x, d.y - c.y) < S.groupPx)) : live;
      front.forEach(c => {
        let sh = pool[n];
        if (!sh) sh = pool[n] = {
          rays: this.add.image(0, 0, pre + '0').setBlendMode(Phaser.BlendModes.ADD).setDepth(C.pickup.depth - 0.5),
          glow: this.add.image(0, 0, kind + 'Glow').setScale(S.glow.cell).setBlendMode(Phaser.BlendModes.ADD).setDepth(C.pickup.depth - 0.6),
          glint: this.add.image(0, 0, 'glint0').setDepth(C.pickup.depth + 0.1) };
        n++;
        const x = Math.round(c.x), y = Math.round(c.y) + (S.offsetY || 0); // offsetY: move beams and glow down/up (the potion's cap makes it look taller than it is)
        sh.glow.setVisible(true).setPosition(x, y).setAlpha(S.glow.flicker[Math.floor(time / 1000 * S.glow.stepFps) % S.glow.flicker.length]);
        sh.rays.setVisible(true).setTexture(pre + (Math.floor(time / 1000 * S.fps) % 3)).setPosition(x, y).setAlpha(S.alpha);
        const t = (time + n * 370) % S.glintEveryMs; // the twinkle: bigger for a moment, then smaller, then gone
        if (t < S.glintMs) sh.glint.setTexture(t < S.glintMs / 2 ? 'glint0' : 'glint1').setPosition(x + S.glintDx, y + S.glintDy).setVisible(true);
        else sh.glint.setVisible(false);
      });
      for (let i = n; i < pool.length; i++) { pool[i].rays.setVisible(false); pool[i].glow.setVisible(false); pool[i].glint.setVisible(false); }
    }
  }

  // The falling heart pickup: every heart bobs (its fall speed swings a little up and down) and carries the pack's own shine layer over its idle loop.
  updateHeartShine(time) {
    const HS = C.sprites.heartShine;
    if (!HS) return;
    const shSp = C.sprites.heartPickup && C.sprites.heartPickup.shine ? (this.heartShineSp = this.heartShineSp || []) : null; // the pack's own shine layer: glints crossing the heart, same frame as the heart's Idle loop
    let ns = 0;
    const PB = C.sprites.potionShine; // the potion bobs like the heart
    if (PB && PB.bobAmp) this.weaponUps.children.iterate(p => { if (p && p.active && p.baseV && !p.mag) p.body.setVelocityY(p.baseV + PB.bobAmp * Math.sin(time / 1000 * PB.bobSpeed + p.bobPh)); });
    this.heartUps.children.iterate(p => {
      if (!p || !p.active) return;
      if (p.baseV && !p.mag) p.body.setVelocityY(p.baseV + HS.bobAmp * Math.sin(time / 1000 * HS.bobSpeed + p.bobPh));
      if (!shSp || !p.anims.currentAnim || p.anims.currentAnim.key !== 'heart_idle') return;
      const o = shSp[ns] || (shSp[ns] = this.add.image(0, 0, 'sp_heart_shine').setDepth(C.pickup.depth + 0.05));
      ns++;
      o.setFrame(Number(p.frame.name) || 0).setScale(p.scaleX).setPosition(p.x, p.y).setVisible(true);
    });
    if (shSp) for (let i = ns; i < shSp.length; i++) shSp[i].setVisible(false);
  }

  // The main colour of a sprite sheet: average of its solid pixels, favouring colourful ones over grey outlines, then brightened so smoke stays readable.
  mainColour(key) {
    const img = this.textures.get(key).getSourceImage(), cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let r = 0, g = 0, b = 0, w = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      const wt = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) + 20; // colourful pixels count more
      r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; w += wt;
    }
    if (!w) return 0xffffff;
    const k = 235 / Math.max(r / w, g / w, b / w, 1);
    return (Math.min(255, Math.round(r / w * k)) << 16) | (Math.min(255, Math.round(g / w * k)) << 8) | Math.min(255, Math.round(b / w * k));
  }

  // A copy of a sheet multiplied by a colour (the same frames). Not a game-object tint, so it works in WebGL and CANVAS alike.
  makeTintSheet(key, newKey, color) {
    if (this.textures.exists(newKey)) return;
    const src = this.textures.get(key), img = src.getSourceImage(), cv = this.textures.createCanvas(newKey, img.width, img.height), ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = hex(color); ctx.fillRect(0, 0, img.width, img.height);
    ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(img, 0, 0); // keep only the shape (and softness) of the original
    const px = ctx.getImageData(0, 0, img.width, img.height); for (let i = 3; i < px.data.length; i += 4) if (px.data[i] < 20) px.data[i] = 0; ctx.putImageData(px, 0, 0); // drop the nearly invisible leftovers: in front of everything they showed as a faint square
    cv.refresh();
    src.getFrameNames().forEach(n => { const f = src.get(n); cv.add(n, 0, f.cutX, f.cutY, f.cutWidth, f.cutHeight); });
  }

  // Show / move the white copy over a flashing enemy (same frame, flip, size, place).
  syncFlash(e) {
    if (!e.flashSpr) { e.flashSpr = this.flashPool.get(e.x, e.y, 'en_' + e.kind + '_w'); if (!e.flashSpr) return; e.flashSpr.setActive(true).setVisible(true); }
    e.flashSpr.setTexture('en_' + e.kind + '_w', e.frame.name).setPosition(e.x, e.y).setScale(e.scaleX, e.scaleY).setFlipX(e.flipX).setRotation(e.rotation).setDepth(e.depth + 0.01);
  }

  // red edges flash a few times, each with a knock
  lastHeartWarning() {
    const L = C.feel.lastHeart, key = 'warnEdge', H = C.game.height;
    if (!this.textures.exists(key)) {
      const cv = this.textures.createCanvas(key, W, H), x = cv.getContext();
      for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, L.width, 0, 0, 0, L.width, H], [W, 0, W - L.width, 0, W - L.width, 0, L.width, H], [0, 0, 0, L.width, 0, 0, W, L.width], [0, H, 0, H - L.width, 0, H - L.width, W, L.width]]) {
        const g = x.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, 'rgba(' + L.color + ',1)'); g.addColorStop(1, 'rgba(' + L.color + ',0)');
        x.fillStyle = g; x.fillRect(rx, ry, rw, rh);
      }
      cv.refresh();
    }
    const edge = this.add.image(0, 0, key).setOrigin(0, 0).setDepth(C.feel.flashDepth).setAlpha(0);
    this.tweens.add({ targets: edge, alpha: L.alpha, delay: L.delayMs, duration: L.ms, yoyo: true, repeat: L.flashes - 1, onStart: () => sfx('warn'), onRepeat: () => sfx('warn'), onComplete: () => edge.destroy() });
  }

  // every enemy of a group shot down
  groupWipe(x, y) {
    const G = C.feel.groupWipe;
    sfx('wipe');
    for (let i = 0; i < G.bits; i++) {
      const a = i / G.bits * TAU, v = G.speed * (0.5 + Math.random() * 0.6);
      this.emit(this.sparks, x, y, Math.cos(a) * v, Math.sin(a) * v, 0.55 + Math.random() * 0.35, G.size[0] + Math.random() * (G.size[1] - G.size[0]), G.colors[i % G.colors.length], G.depth, true, 60, true);
    }
    const ring = this.ring(x, y, G.colors[0], G.ringScale, G.ringMs);
    if (ring) ring.setDepth(G.depth);
  }

  bigShake() { this.cameras.main.shake(C.feel.bigShakeMs, C.feel.bigShakeAmount); }

  // Pop in the creature's colours plus a ring puff. big = imp / chest (more sparks, bigger ring).
  explode(x, y, big, tints, puff = true, smokeType = null) {
    const F = C.feel, P = C.sprites.poof;
    if (puff && boom(this, x, y, smokeType, tints, big)) return; // the bigger explosion replaces puff, sparks and ring
    if (P && puff) { // smoke puff under the sparks: in the colour of what died, turned a random way
      const has = smokeType && this.textures.exists('sp_poof_' + smokeType);
      const sm = this.playFx(this.poofPool, has ? 'sp_poof_' + smokeType : 'sp_poof', has ? 'poof_' + smokeType : 'poof', x, y, P.scale * (big ? P.bigMul : 1), P.depth, null);
      if (sm) sm.setOrigin(P.originX, P.originY).setRotation(Math.random() * TAU); // turn around the middle of the smoke itself, so it stays where the sparks start
    }
    this.burst(x, y, big ? F.bigExplosionCount : C.particles.perExplosion, tints, big ? F.bigExplosionSpeedMul : 1, big ? 5 : 4);
    if (F.deathRing) this.ring(x, y, tints[1], big ? F.bigDeathRingScale : F.deathRingScale, F.deathRingMs);
  }

  // Cyan-white sparks where a player shot lands.
  impact(x, y) {
    if (C.feel.impactSparks > 0) this.burst(x, y, C.feel.impactSparks, SHOT_TINTS, C.feel.impactSpeedMul, C.feel.impactSize, C.feel.impactLifeMul);
  }

  // n little squares flying out of (x, y); they come from a pool and fade out.
  burst(x, y, n, tints, speedMul, maxScale, lifeMul = 1) {
    const P = C.particles;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = P.speed * speedMul * (0.4 + Math.random() * 0.6);
      this.emit(this.sparks, x, y, Math.cos(a) * v, Math.sin(a) * v, P.lifeMs / 1000 * lifeMul, Phaser.Math.Between(2, maxScale),
        tints[(Math.random() * tints.length) | 0], 20, false);
    }
  }

  updateFx(dt) {
    for (const f of this.fxPool) if (f.active && f.anims.currentAnim && f.anims.currentAnim.key === 'crate_break') f.y += this.bgF.scroll * this.cloudMul * dt; // the opened chest keeps scrolling with the ground (also while it fades)
    if (this.stunFx) { // stars over the witch's head, fading out at the end
      const left = this.stunUntil - this.time.now, on = left > 0 && !this.over;
      this.stunFx.setVisible(on);
      if (on) this.stunFx.setPosition(this.ship.x, this.ship.y + C.sprites.stunned.offsetY).setAlpha(Math.min(1, left / C.sprites.stunned.fadeMs));
    }
    for (const grp of this.fxGroups) grp.children.iterate(s => {
      if (!s || !s.active) return;
      s.life -= dt;
      if (s.life <= 0) { s.setActive(false).setVisible(false); return; }
      const f = s.life / s.max;
      if (s.g) s.vy += s.g * dt; // bits of an explosion fall
      s.x += s.vx * dt; s.y += s.vy * dt; s.setAlpha(f);
      if (s.shrink) s.setScale(s.s0 * (0.35 + 0.65 * f));
    });
    this.rings.children.iterate(r => {
      if (!r || !r.active) return;
      r.life -= dt;
      if (r.life <= 0) { r.setActive(false).setVisible(false); return; }
      const f = 1 - r.life / r.max, e = 1 - (1 - f) * (1 - f); // grows fast, then slows
      this.shapeRing(r, e); r.setAlpha(r.a0 * (1 - f));
    });
    if (this.flashT > 0) {
      this.flashT = Math.max(0, this.flashT - dt * 1000 / C.feel.hitFlashMs);
      this.flash.setAlpha(C.feel.hitFlashStrength * this.flashT);
    }
    const F = C.feel, speed = F.popTextRise / (F.popTextMs / 1000);
    for (const p of this.pops) {
      if (!p.visible) continue;
      p.life -= dt;
      if (p.life <= 0) { p.setVisible(false); continue; }
      p.y -= speed * dt; p.setAlpha(Math.min(1, p.life / (F.popTextMs / 3000)));
    }
  }

  // A tiny square particle from a pool. shrink = it shrinks as it fades.
  emit(group, x, y, vx, vy, life, scale, tint, depth, shrink, g = 0, painted = false) {
    const s = group.get(x, y, 'square');
    if (!s) return;
    if (painted) { // a square of that colour (a tint does nothing in CANVAS mode)
      const key = 'sq_' + tint.toString(16);
      if (!this.textures.exists(key)) { const src = this.textures.get('square').getSourceImage(), cv = this.textures.createCanvas(key, src.width, src.height), cx = cv.getContext(); cx.fillStyle = '#' + tint.toString(16).padStart(6, '0'); cx.fillRect(0, 0, src.width, src.height); cv.refresh(); }
      s.setTexture(key); tint = 0xffffff;
    } else s.setTexture('square');
    s.setActive(true).setVisible(true).setScale(scale).setPosition(x, y).setTint(tint).setAlpha(1).setDepth(depth);
    s.vx = vx; s.vy = vy; s.life = s.max = life; s.s0 = scale; s.shrink = shrink; s.g = g;
  }

  // An expanding, fading ring. size = final scale in art pixels (PX each).
  // Design rule (Omri): a growing circle gets THINNER as it grows. So the ring is not one picture scaled up (its line would get
  // thick): there is a small picture for every radius, drawn once when first needed.
  // size = final size (4.5 * size * PX = radius in logical px); radius = give the final radius directly instead.
  ring(x, y, tint, size, ms, alpha = 0.9, radius = null) {
    const r = this.rings.get(x, y, 'fxRing');
    if (!r) return;
    r.full = radius || 4.5 * size * PX;
    this.shapeRing(r, 0);
    r.setActive(true).setVisible(true).setPosition(x, y).setTint(tint).setDepth(C.feel.ringDepth).setAlpha(alpha);
    r.a0 = alpha; r.life = r.max = ms / 1000;
    return r;
  }

  // grown: 0 = just appeared, 1 = full size
  shapeRing(r, grown) {
    const T = C.feel.ringThick, radius = Math.max(2, Math.round(r.full * (0.25 + 0.75 * grown)));
    r.setTexture(this.ringTexture(radius, Math.max(1, Math.round(T.from + (T.to - T.from) * grown))));
  }

  // All ring pictures of the stage, made while it loads: drawing them during a fight could make a phone stutter.
  // Every size ring() is called with must be in this list (a missed one is still drawn, just later).
  makeRingPictures() {
    const F = C.feel, B = C.boom, sizes = [F.deathRingScale, F.bigDeathRingScale, F.fireFlashScale, F.groupWipe.ringScale, B.ringScale, B.ringScale * B.bigMul];
    const radii = sizes.filter(v => v > 0).map(v => 4.5 * v * PX);
    if (F.potionRing) radii.push(F.potionRing.diameter / 2);
    for (const full of radii) for (let i = 0; i <= 200; i++) this.shapeRing({ full, setTexture() {} }, i / 200);
  }

  ringTexture(radius, thick) {
    const key = 'ring_' + radius + '_' + thick + 'px';
    if (this.textures.exists(key)) return key;
    const n = radius * 2, cv = this.textures.createCanvas(key, n, n), ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x + 0.5 - radius, y + 0.5 - radius); if (d <= radius && d > radius - thick) ctx.fillRect(x, y, 1, 1); }
    cv.refresh();
    return key;
  }

  // Floating text that drifts up and fades.
  pop(x, y, str) {
    if (!C.feel.popText) return;
    const p = this.pops.find(t => !t.visible);
    if (!p) return;
    p.setText(str).setPosition(Phaser.Math.Clamp(x, C.feel.popTextEdge, W - C.feel.popTextEdge), y).setAlpha(1).setVisible(true);
    p.life = C.feel.popTextMs / 1000;
  }
}
