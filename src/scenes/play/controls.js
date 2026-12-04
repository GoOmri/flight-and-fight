// Moving the witch (stick, drag, mouse). Methods of PlayScene (added to it in PlayScene.js), so `this` is the scene.
import { CONFIG as C, z } from '../../config.js';
import { W, H, R } from './shared.js';

export class ControlsPart {
  makeStickArt() {
    const T = C.stick;
    this.stickRing = this.add.graphics().setDepth(T.depth);
    this.stickRing.lineStyle(1.5, 0xffffff, 1).strokeCircle(0, 0, T.radius);
    this.stickKnob = this.add.graphics().setDepth(T.depth);
    this.stickKnob.fillStyle(0xffffff, 1).fillCircle(0, 0, T.knobRadius);
    this.stickRing.setVisible(this.stickMode && T.show); this.stickKnob.setVisible(this.stickMode && T.show); // T.show false = invisible stick (it still works)
  }

  // Soft walls: 1 = full speed; flying toward a wall (v points at it) inside stick.edgeZone px of it the speed eases down to stick.edgeSpeed at the wall. Used by the stick and by the drag.
  softWall(pos, v, lo, hi) { const T = C.stick; if (!(T.edgeZone > 0) || T.edgeSpeed >= 1 || !v) return 1; const d = v > 0 ? hi - pos : pos - lo, k = Phaser.Math.Clamp(d / T.edgeZone, 0, 1); return T.edgeSpeed + (1 - T.edgeSpeed) * k * k * (3 - 2 * k); }

  // Stick: pushing the knob away from the ring centre sets a speed. The ship's easing and tilt below still apply.
  stickTarget(dt) {
    const T = C.stick, S = C.ship, held = this.dragId !== null && !this.over;
    let dx = 0, dy = 0, len = 0;
    if (held) { dx = this.finger.x - this.stickC.x; dy = this.finger.y - this.stickC.y; len = Math.hypot(dx, dy); }
    const push = Math.min(len / T.radius, 1);
    // Wanted speed from the push (0 inside the dead zone). The witch follows it directly: only a very short ramp, no extra easing.
    let wx = 0, wy = 0;
    if (held && push > T.deadZone) {
      const m = Math.pow((push - T.deadZone) / (1 - T.deadZone), T.curve); // 0..1 after the dead zone
      wx = dx / len * m * T.speed; wy = dy / len * m * T.speed;
    }
    const s = this.ship;
    if (wx || wy) {
      this.stopping = false;
      const a = 1 - Math.exp(-T.response * dt);
      this.stickV.x += (wx - this.stickV.x) * a; this.stickV.y += (wy - this.stickV.y) * a;
    } else {
      // Thumb lifted (or resting in the dead zone): she glides a little further and settles with a small overshoot, like a soft spring,
      // instead of stopping dead. The rest point is where she would be after stopGlide seconds; a damped spring (stopOmega, stopDamping) pulls her there.
      if (!this.stopping) {
        this.stopping = true;
        this.stopDirX = Math.sign(this.stickV.x); // remember which way she was flying: the bounce back must not turn her
        this.stopT.set(Phaser.Math.Clamp(s.x + this.stickV.x * T.stopGlide, S.margin, W - S.margin), Phaser.Math.Clamp(s.y + this.stickV.y * T.stopGlide, S.margin, H - S.margin));
      }
      const sd = Math.min(dt, 0.04), w2 = T.stopOmega * T.stopOmega, c = 2 * T.stopDamping * T.stopOmega;
      this.stickV.x += (w2 * (this.stopT.x - s.x) - c * this.stickV.x) * sd;
      this.stickV.y += (w2 * (this.stopT.y - s.y) - c * this.stickV.y) * sd;
      if (Math.abs(this.stickV.x) < 1 && Math.abs(this.stickV.y) < 1 && Math.hypot(this.stopT.x - s.x, this.stopT.y - s.y) < 0.5) this.stickV.set(0, 0);
    }
    // Soft walls: flying TOWARD an edge she slows down smoothly inside edgeZone px of it (down to edgeSpeed at the wall); flying away or along is not slowed.
    const soft = (pos, v, lo, hi) => this.softWall(pos, v, lo, hi);
    this.target.x = Phaser.Math.Clamp(s.x + this.stickV.x * dt * soft(s.x, this.stickV.x, S.margin, W - S.margin), S.margin, W - S.margin);
    this.target.y = Phaser.Math.Clamp(s.y + this.stickV.y * dt * soft(s.y, this.stickV.y, S.margin, H - S.margin), S.margin, H - S.margin);
    const k = len > T.radius ? T.radius / len : 1; // knob stays inside the ring
    this.stickRing.setPosition(this.stickC.x, this.stickC.y).setAlpha(held ? T.ringAlpha : T.restAlpha);
    this.stickKnob.setPosition(this.stickC.x + dx * k, this.stickC.y + dy * k).setAlpha(held ? T.ringAlpha + 0.1 : T.restAlpha);
  }

  moveShip(dt) {
    const S = C.ship, s = this.ship;
    if (this.stickMode) this.stickTarget(dt);
    else if (this.mouseMode) {
      if (this.mouseSeen && !this.over) { const m = this.input.activePointer; this.target.x = Phaser.Math.Clamp(m.x / R, S.margin, W - S.margin); this.target.y = Phaser.Math.Clamp(m.y / R, S.margin, H - S.margin); }
    } else if (this.dragId !== null && !this.over) {
      // RELATIVE DRAG: the witch moves by the finger's movement x dragSensitivity (touch anywhere, swipe to reposition, a resting thumb moves nothing),
      // slowed near the walls when she flies toward them. No pull toward the finger, so she never drifts by herself.
      if (!this.dragLive) { if (Math.hypot(this.finger.x - this.dragFrom.x, this.finger.y - this.dragFrom.y) > S.dragSlopPx) this.dragLive = true; this.lastFinger.copy(this.finger); }
      else {
        const fx = (this.finger.x - this.lastFinger.x) * S.dragSensitivity, fy = (this.finger.y - this.lastFinger.y) * S.dragSensitivity;
        if (Math.abs(fx) + Math.abs(fy) > 0.2) this.lastMoveAt = this.time.now; // the finger is moving (the spring below catches up fast; it settles lazily when the finger rests)
        this.lastFinger.copy(this.finger);
        this.target.x = Phaser.Math.Clamp(this.target.x + fx * this.softWall(this.target.x, fx, S.margin, W - S.margin), S.margin, W - S.margin);
        this.target.y = Phaser.Math.Clamp(this.target.y + fy * this.softWall(this.target.y, fy, S.margin, H - S.margin), S.margin, H - S.margin);
      }
    }
    const SPR = S.spring, spring = SPR && !this.stickMode && !this.mouseMode;
    const px = s.x, py = s.y;
    if (spring) {
      // Spring toward the target: stiff and calm while the finger moves or after it is lifted, soft and a little bouncy only while the thumb is DOWN and resting (she coasts past, then drifts back slowly).
      const moving = this.dragId === null || this.time.now - (this.lastMoveAt || 0) < SPR.idleMs, w = moving ? SPR.fastW : SPR.slowW, z = moving ? SPR.fastZ : SPR.slowZ; // thumb lifted = the quick calm spring (she stops where the swipe put her); the soft bouncy one is only for a thumb that is down but resting
      this.shipV = this.shipV || { x: 0, y: 0 };
      const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
      for (let i = 0; i < n; i++) {
        this.shipV.x += (w * w * (this.target.x - s.x) - 2 * z * w * this.shipV.x) * h;
        this.shipV.y += (w * w * (this.target.y - s.y) - 2 * z * w * this.shipV.y) * h;
        s.x += this.shipV.x * h; s.y += this.shipV.y * h;
      }
      if (s.x < S.margin) { s.x = S.margin; this.shipV.x = 0; } else if (s.x > W - S.margin) { s.x = W - S.margin; this.shipV.x = 0; }
      if (s.y < S.margin) { s.y = S.margin; this.shipV.y = 0; } else if (s.y > H - S.margin) { s.y = H - S.margin; this.shipV.y = 0; }
      if (Math.abs(this.target.x - s.x) < 0.1 && Math.abs(this.shipV.x) < 2) { s.x = this.target.x; this.shipV.x = 0; }
      if (Math.abs(this.target.y - s.y) < 0.1 && Math.abs(this.shipV.y) < 2) { s.y = this.target.y; this.shipV.y = 0; }
    } else {
      const k = this.stickMode ? 1 : 1 - Math.exp(-S.followRate * dt); // stick: no extra easing, the stick already sets the speed
      s.x += (this.target.x - s.x) * k;
      s.y += (this.target.y - s.y) * k;
      if (Math.abs(this.target.x - s.x) < 0.25) s.x = this.target.x;
      if (Math.abs(this.target.y - s.y) < 0.25) s.y = this.target.y;
    }
    const vx = dt > 0 ? (s.x - px) / dt : 0;
    this.vx = vx; this.vy = dt > 0 ? (s.y - py) / dt : 0;
    // Look (side view + tilt): during the soft stop only the forward glide counts, never the bounce back (it would turn her the other way).
    const vl = (this.stickMode && this.stopping && vx * this.stopDirX <= 0) ? 0 : vx;
    const dirKey = vl > S.sideSpeed ? 'witch_e' : (vl < -S.sideSpeed ? 'witch_w' : 'witch_n'); // side view when she flies sideways
    if (dirKey !== this.witchAnim) { this.witchAnim = dirKey; s.play(dirKey, true); }
    const want = Phaser.Math.Clamp(vl / S.bankSpeed, -1, 1) * Phaser.Math.DegToRad(S.bankDeg);
    s.rotation += (want - s.rotation) * (1 - Math.exp(-S.bankEase * dt));
  }
}
