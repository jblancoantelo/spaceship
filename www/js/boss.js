// ============================================================
//  Jefes: HIDRA-9 (acorazado) y GÓLEM MAGMA (núcleo viviente)
// ============================================================
import { W, H, BOSSES } from './config.js';
import { TAU, clamp, rand, approach, withAlpha, chance } from './utils.js';
import { drawGlow } from './gfx.js';

function flame(ctx, x, y, len, w, out = '#ff7ab0', inner = '#d8fbff') {
  const f = 0.75 + Math.random() * 0.5;
  ctx.fillStyle = out;
  ctx.beginPath();
  ctx.moveTo(x, y - w);
  ctx.lineTo(x + len * f, y);
  ctx.lineTo(x, y + w);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.moveTo(x, y - w * 0.45);
  ctx.lineTo(x + len * 0.55 * f, y);
  ctx.lineTo(x, y + w * 0.45);
  ctx.closePath();
  ctx.fill();
}

export class Boss {
  constructor(kind, index, wave) {
    const def = BOSSES[kind];
    this.kind = kind;
    this.index = index;
    this.wave = wave;
    this.name = def.name;
    this.title = def.title;
    this.color = def.color;
    this.maxHp = kind === 'hidra' ? 430 + 215 * (index - 1) : 510 + 230 * (index - 1);
    this.hp = this.maxHp;
    this.score = 5000 + 1500 * (index - 1);
    this.collide = 3;
    this.x = W + 280;
    this.y = 360;
    this.targetX = kind === 'hidra' ? W - 250 : W - 245;
    this.r = kind === 'hidra' ? 92 : 86;
    this.t = 0;
    this.age = 0;
    this.flash = 0;
    this.state = 'enter'; // enter → fight → dying → dead
    this.dead = false;
    this.phase = 1;
    this.lastPhase = 1;
    this.spd = 1;
    this.attackT = 1.0;
    this.action = null;
    this.actionIdx = -1;
    this.laser = null;
    this.dyingT = 0;
    this.deathFxT = 0;
    this.smokeT = 0;
    this.satRot = 0;
    this.verts = [];
    for (let i = 0; i < 12; i++) this.verts.push(rand(0.84, 1.08));
  }

  get radius() {
    return this.r;
  }

  get hpFrac() {
    return clamp(this.hp / this.maxHp, 0, 1);
  }

  fire(game, x, y, ang, speed, color) {
    const v = speed * game.bulletSpeedScale();
    game.spawnEnemyBullet('orb', x, y, Math.cos(ang) * v, Math.sin(ang) * v, { color, fromBoss: true });
  }

  aimAt(p, ox, oy) {
    return p && p.alive ? Math.atan2(p.y - oy, p.x - ox) : Math.PI;
  }

  update(dt, game) {
    this.t += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);
    const p = game.player;

    if (this.state === 'enter') {
      this.x = approach(this.x, this.targetX, 210 * dt);
      this.y = 360 + Math.sin(this.t * 1.2) * 30;
      if (this.x <= this.targetX + 0.5) {
        this.x = this.targetX;
        this.state = 'fight';
        this.attackT = 0.85;
      }
      return;
    }

    if (this.state === 'dying') {
      this.dyingT -= dt;
      this.deathFxT -= dt;
      if (this.deathFxT <= 0) {
        this.deathFxT = 0.085;
        const ex = this.x + rand(-90, 90);
        const ey = this.y + rand(-58, 58);
        game.addExplosion(ex, ey, rand(16, 34), chance(0.5) ? this.color : '#ffd75e', 0.95);
        game.audio.play('explode');
        game.shake(8, 0.22);
      }
      if (this.dyingT <= 0) {
        this.state = 'dead';
        this.dead = true;
      }
      return;
    }
    if (this.dead) return;

    // ---- Fase de combate ----
    const frac = this.hp / this.maxHp;
    this.phase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
    this.spd = [1, 1.14, 1.3][this.phase - 1];
    if (this.phase !== this.lastPhase) {
      this.lastPhase = this.phase;
      this.onPhaseChange(game);
    }

    // Movimiento
    if (this.kind === 'hidra') {
      if (!this.laser) this.y = 350 + Math.sin(this.t * 0.8) * (100 - (3 - this.phase) * 10);
    } else {
      this.y = 360 + Math.sin(this.t * 0.7) * 82;
      this.satRot += dt * this.spd * 0.85;
      if (this.phase >= 2 && chance(dt * 8)) {
        const i = (Math.random() * 3) | 0;
        const a = this.satRot + i * (TAU / 3);
        game.addParticle({
          x: this.x + Math.cos(a) * 150, y: this.y + Math.sin(a) * 150, vx: rand(-30, 10), vy: rand(-45, 5),
          life: rand(0.3, 0.6), size: rand(2, 4), color: chance(0.5) ? '#ff8a3d' : '#ffd27a', kind: 'dot', glow: true, drag: 1.4,
        });
      }
    }

    // Humo cuando está dañado
    if (frac < 0.5) {
      this.smokeT -= dt;
      if (this.smokeT <= 0) {
        this.smokeT = 0.1;
        game.addParticle({
          x: this.x + rand(-60, 70), y: this.y + rand(-34, 34), vx: rand(-45, -10), vy: rand(-38, -8),
          life: rand(0.6, 1.1), size: rand(7, 13), color: chance(0.3) ? '#ff8a3d' : '#3a3348', kind: 'smoke', glow: false, drag: 0.8,
        });
      }
    }

    // Control de ataques
    if (this.action) {
      this.updateAction(dt, game, p);
    } else {
      this.attackT -= dt * this.spd;
      if (this.attackT <= 0) this.chooseAction(game, p);
    }
  }

  onPhaseChange(game) {
    game.ring(this.x, this.y, 40, 290, this.color, 0.65, 6);
    game.ring(this.x, this.y, 20, 190, '#ffffff', 0.4, 3);
    game.flashScreen(0.1, this.color);
    game.shake(10, 0.35);
    game.audio.play('bossAlarm');
    game.floatingText(this.x, this.y - 110, this.phase === 2 ? '¡FASE 2!' : '¡FASE 3!', '#ffe68a', 26);
    this.flash = 0.3;
    // Descarga de orbes al cambiar de fase
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + this.t;
      this.fire(game, this.x - 20, this.y, a, 250, this.kind === 'hidra' ? '#ff7aa8' : '#ff8a3d');
    }
  }

  chooseAction(game, p) {
    const list = this.kind === 'hidra' ? ['fan', 'laser', 'spiral', 'summon'] : ['burst', 'spiral', 'aimed', 'summon'];
    let type = 'fan';
    for (let k = 0; k < list.length; k++) {
      this.actionIdx = (this.actionIdx + 1) % list.length;
      type = list[(this.actionIdx + (this.index - 1)) % list.length];
      if (type !== 'summon' || game.enemies.length < 10) break;
    }
    this.startAction(type, game, p);
  }

  startAction(type, game, p) {
    const t = this.t;
    switch (type) {
      case 'fan':
        this.action = { type, t: 0, shots: 0, volleys: this.phase >= 2 ? 3 : 2, interval: 0.27, next: 0.05 };
        break;
      case 'spiral':
        this.action = {
          type, t: 0, tick: 0, ang: rand(0, TAU), dur: this.kind === 'hidra' ? 2.1 + this.phase * 0.25 : 2.3 + this.phase * 0.25,
          arms: this.kind === 'hidra' ? (this.phase >= 3 ? 3 : 2) : this.phase >= 2 ? 3 : 2,
        };
        break;
      case 'laser':
        this.action = { type, t: 0, y0: this.y };
        this.laser = { phase: 'charge', y: this.y, y0: this.y, t: 0 };
        game.audio.play('laserCharge');
        break;
      case 'summon':
        this.action = { type, t: 0, done: false };
        break;
      case 'burst':
        this.action = { type, t: 0, ringsDone: 0, rings: this.phase + 1, interval: 0.5, next: 0.05 };
        break;
      case 'aimed':
        this.action = { type, t: 0, volleysDone: 0, volleys: this.phase === 1 ? 3 : 4, interval: 0.22, next: 0.05 };
        break;
      default:
        this.action = { type: 'fan', t: 0, shots: 0, volleys: 2, interval: 0.27, next: 0.05 };
        break;
    }
  }

  endAction(cooldown) {
    this.action = null;
    this.attackT = cooldown / this.spd + rand(0, 0.2);
  }

  updateAction(dt, game, p) {
    const a = this.action;
    a.t += dt * this.spd;
    const phase = this.phase;

    switch (a.type) {
      case 'fan': {
        if (a.shots < a.volleys && a.t >= a.next) {
          a.shots++;
          a.next += a.interval;
          const side = a.shots % 2 === 1 ? -1 : 1;
          const ox = this.x - 140;
          const oy = this.y + side * 36;
          const base = this.aimAt(p, ox, oy);
          const count = phase === 1 ? 7 : phase === 2 ? 9 : 11;
          const spread = 0.95;
          for (let i = 0; i < count; i++) {
            const ang = base + (i / (count - 1) - 0.5) * spread;
            this.fire(game, ox, oy, ang, 300, '#ff5f8a');
          }
          game.sparkBurst(ox, oy, '#ffd0dc', 6);
        }
        if (a.shots >= a.volleys) this.endAction(1.1);
        break;
      }

      case 'spiral': {
        a.tick -= dt * this.spd;
        if (a.tick <= 0) {
          a.tick = 0.095;
          a.ang += this.kind === 'hidra' ? 0.2 : 0.17;
          const ox = this.kind === 'hidra' ? this.x - 60 : this.x - 14;
          const color = this.kind === 'hidra' ? '#ff7aa8' : '#ff8a3d';
          for (let i = 0; i < a.arms; i++) {
            const ang = a.ang + i * (TAU / a.arms);
            this.fire(game, ox, this.y, ang, this.kind === 'hidra' ? 240 : 236, color);
            this.fire(game, ox, this.y, -ang + i * 0.6, this.kind === 'hidra' ? 215 : 212, color);
          }
        }
        if (a.t >= a.dur) this.endAction(1.05);
        break;
      }

      case 'laser': {
        if (a.t < 0.95) {
          this.laser = { phase: 'charge', y: a.y0, y0: a.y0, t: a.t };
          if (chance(dt * 30)) {
            game.addParticle({
              x: this.x - 140 + rand(-16, 16), y: a.y0 + rand(-16, 16), vx: rand(-60, 60), vy: rand(-60, 60),
              life: 0.3, size: rand(2, 4), color: '#ffd0dc', kind: 'dot', glow: true, drag: 2,
            });
          }
        } else if (a.t < 0.95 + 1.9) {
          if (!this.laser || this.laser.phase !== 'fire') {
            this.laser = { phase: 'fire', y: a.y0, y0: a.y0, t: 0 };
            game.audio.play('laserFire');
            game.shake(6, 0.3);
          }
          const ft = a.t - 0.95;
          const yb = clamp(a.y0 + Math.sin(ft * 2.6) * 232, 52, H - 52);
          this.laser.y = yb;
          this.laser.t = ft;
          if (p && p.alive && Math.abs(p.y - yb) < 31 && p.x < this.x - 30) {
            p.takeHit(2, p.x, yb, game);
          }
          if (chance(dt * 40)) {
            game.addParticle({
              x: this.x - 80 + rand(-14, 14), y: yb + rand(-16, 16), vx: -rand(150, 420), vy: rand(-90, 90),
              life: rand(0.18, 0.35), size: rand(2, 4.5), color: chance(0.5) ? '#ffd0dc' : '#ff5f8a', kind: 'dot', glow: true, drag: 1.2,
            });
          }
        } else {
          this.laser = null;
          this.endAction(1.2);
        }
        break;
      }

      case 'summon': {
        if (!a.done) {
          a.done = true;
          const ox = this.x - 86;
          if (this.kind === 'hidra') {
            const offs = [-56, 0, 56];
            const n = phase >= 3 ? 3 : 2;
            for (let i = 0; i < n; i++) {
              const dy = n === 2 ? (i === 0 ? -34 : 34) : offs[i];
              game.spawnEnemy('scout', clamp(this.y + dy, 95, H - 95), { x: ox, phase: rand(0, TAU), sineAmp: 30, vx: -(300 + Math.min(130, this.wave * 8)) });
            }
          } else {
            const n = phase >= 3 ? 2 : 1;
            for (let i = 0; i < n; i++) {
              const kind = chance(0.6) ? 'magma' : 'cryo';
              game.spawnAsteroidAt(kind, 0, ox, clamp(this.y + (i === 0 ? -50 : 60), 100, H - 100), -rand(120, 165), rand(-30, 30), 1);
            }
          }
          game.ring(ox, this.y, 16, 100, this.color, 0.35, 4);
          game.sparkBurst(ox, this.y, '#ffd0dc', 8);
        }
        if (a.t >= 0.55) this.endAction(0.95);
        break;
      }

      case 'burst': {
        if (a.ringsDone < a.rings && a.t >= a.next) {
          a.ringsDone++;
          a.next += a.interval;
          const count = phase === 1 ? 14 : phase === 2 ? 17 : 20;
          const off = a.ringsDone * (Math.PI / count) + this.t * 0.25;
          for (let i = 0; i < count; i++) {
            const ang = off + (i / count) * TAU;
            this.fire(game, this.x - 14, this.y, ang, 236, '#ff8a3d');
          }
          game.ring(this.x - 14, this.y, 30, 120, '#ff8a3d', 0.35, 4);
        }
        if (a.ringsDone >= a.rings) this.endAction(1.05);
        break;
      }

      case 'aimed': {
        if (a.volleysDone < a.volleys && a.t >= a.next) {
          a.volleysDone++;
          a.next += a.interval;
          const ox = this.x - 74;
          const oy = this.y + (a.volleysDone % 2 ? -22 : 22);
          const base = this.aimAt(p, ox, oy);
          const count = phase === 1 ? 5 : phase === 2 ? 6 : 7;
          const spread = 0.56;
          for (let i = 0; i < count; i++) {
            const ang = base + (i / (count - 1) - 0.5) * spread;
            this.fire(game, ox, oy, ang, 335, '#ffb347');
          }
          game.sparkBurst(ox, oy, '#ffd27a', 5);
        }
        if (a.volleysDone >= a.volleys) this.endAction(0.85);
        break;
      }

      default:
        this.endAction(0.8);
        break;
    }
  }

  takeDamage(dmg, game) {
    if (this.dead || this.state !== 'fight') return;
    this.hp -= dmg;
    this.flash = 0.07;
    if (this.hp <= 0) {
      this.hp = 0;
      this.startDeath(game);
    }
  }

  startDeath(game) {
    this.state = 'dying';
    this.dyingT = 2.3;
    this.deathFxT = 0;
    this.action = null;
    this.laser = null;
    game.onBossKilled(this);
  }

  // ---------- Dibujo ----------
  draw(ctx) {
    if (this.state === 'dead') return;
    const alpha = this.state === 'enter' ? clamp((W + 280 - this.x) / 120, 0.2, 1) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (this.kind === 'hidra') this._drawHidra(ctx);
    else this._drawGolem(ctx);
    ctx.restore();

    if (this.laser) this._drawLaser(ctx);

    if (this.flash > 0) {
      drawGlow(ctx, this.x, this.y, this.r * 2.1, '#ffffff', Math.min(0.7, this.flash * 6));
    }
  }

  _drawHidra(ctx) {
    const t = this.t;
    ctx.save();
    ctx.translate(this.x, this.y);

    drawGlow(ctx, 0, 0, 205, '#ff3f7a', 0.26 + (this.phase - 1) * 0.07);

    // Motores
    for (const ey of [-44, 0, 44]) {
      ctx.fillStyle = '#2a0d2e';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(96, ey - 11, 20, 22, 5) : ctx.rect(96, ey - 11, 20, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,215,0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      flame(ctx, 114, ey, 34 + (this.phase - 1) * 8, 8, '#ff7ab0', '#d8fbff');
    }

    // Aletas superiores e inferiores
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#57143f';
      ctx.strokeStyle = 'rgba(255,180,210,0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(30, s * 64);
      ctx.lineTo(72, s * 96);
      ctx.lineTo(92, s * 92);
      ctx.lineTo(74, s * 56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Franja luminosa del ala
      ctx.strokeStyle = 'rgba(120,230,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(48, s * 70);
      ctx.lineTo(76, s * 88);
      ctx.stroke();
    }

    // Cañones frontales (mandíbulas)
    for (const s of [-1, 1]) {
      const cg = ctx.createLinearGradient(-156, 0, -84, 0);
      cg.addColorStop(0, '#ffd75e');
      cg.addColorStop(0.4, '#c9482f');
      cg.addColorStop(1, '#4a1028');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-86, s * 22);
      ctx.lineTo(-140, s * 30);
      ctx.lineTo(-154, s * 40);
      ctx.lineTo(-148, s * 46);
      ctx.lineTo(-94, s * 40);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,190,0.7)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawGlow(ctx, -148, s * 40, 16, '#ffb347', 0.8);
    }

    // Casco principal
    const g = ctx.createLinearGradient(0, -72, 0, 72);
    g.addColorStop(0, '#ffd0dc');
    g.addColorStop(0.22, '#e0447a');
    g.addColorStop(0.6, '#8a1f4f');
    g.addColorStop(1, '#2c0b26');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-124, 0);
    ctx.lineTo(-88, -34);
    ctx.lineTo(-20, -56);
    ctx.lineTo(60, -72);
    ctx.lineTo(104, -52);
    ctx.lineTo(116, -22);
    ctx.lineTo(116, 22);
    ctx.lineTo(104, 52);
    ctx.lineTo(60, 72);
    ctx.lineTo(-20, 56);
    ctx.lineTo(-88, 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,226,0.85)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Placas de blindaje
    ctx.fillStyle = 'rgba(24,8,30,0.42)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-70, s * 30);
      ctx.lineTo(-16, s * 46);
      ctx.lineTo(58, s * 58);
      ctx.lineTo(92, s * 42);
      ctx.lineTo(62, s * 28);
      ctx.lineTo(-10, s * 24);
      ctx.closePath();
      ctx.fill();
    }
    // Líneas de panel
    ctx.strokeStyle = 'rgba(30,8,30,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, -50);
    ctx.lineTo(-24, 50);
    ctx.moveTo(34, -66);
    ctx.lineTo(34, 66);
    ctx.moveTo(74, -52);
    ctx.lineTo(74, 52);
    ctx.stroke();

    // Rejillas
    ctx.fillStyle = 'rgba(10,4,18,0.6)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(46 + i * 9, -14, 4, 28);
    }

    // Visores cian
    ctx.fillStyle = '#bff6ff';
    for (const [vx, vy, vw] of [[-64, -28, 14], [-46, -33, 14], [-28, -37, 12]]) {
      ctx.save();
      ctx.translate(vx, vy);
      ctx.rotate(0.24);
      ctx.fillRect(-vw / 2, -3, vw, 6);
      ctx.restore();
    }
    for (const [vx, vy, vw] of [[-64, 28, 14], [-46, 33, 14], [-28, 37, 12]]) {
      ctx.save();
      ctx.translate(vx, vy);
      ctx.rotate(-0.24);
      ctx.fillRect(-vw / 2, -3, vw, 6);
      ctx.restore();
    }

    // Núcleo reactivo
    const pulse = 0.86 + 0.14 * Math.sin(t * 6);
    drawGlow(ctx, 6, 0, 64, '#ff5f9a', 0.6 * pulse);
    const cg2 = ctx.createRadialGradient(0, -4, 1, 6, 0, 27);
    cg2.addColorStop(0, '#ffffff');
    cg2.addColorStop(0.4, '#ffd0e4');
    cg2.addColorStop(1, '#ff2f6e');
    ctx.fillStyle = cg2;
    ctx.beginPath();
    ctx.arc(6, 0, 26 * pulse, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3a0d28';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.save();
    ctx.translate(6, 0);
    ctx.rotate(t * 1.4);
    ctx.strokeStyle = 'rgba(120,230,255,0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 36, i * (TAU / 3) + 0.15, i * (TAU / 3) + 0.8);
      ctx.stroke();
    }
    ctx.restore();

    // Marcas y luces
    ctx.fillStyle = 'rgba(255,214,226,0.5)';
    ctx.font = '900 15px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H-9', 88, 0);
    for (let i = 0; i < 4; i++) {
      const on = Math.sin(t * 7 + i * 1.7) > 0;
      ctx.fillStyle = on ? '#ffd75e' : '#6a4a1e';
      ctx.beginPath();
      ctx.arc(-44 + i * 24, 62, 2.6, 0, TAU);
      ctx.fill();
    }

    // Daño visible
    if (this.hpFrac < 0.4) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,120,60,${0.14 + 0.1 * Math.sin(t * 14)})`;
      ctx.beginPath();
      ctx.arc(-10, 20, 70, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.restore();
  }

  _drawGolem(ctx) {
    const t = this.t;
    ctx.save();
    ctx.translate(this.x, this.y);

    drawGlow(ctx, 0, 0, 215, '#ff7a2f', 0.3 + (this.phase - 1) * 0.08);

    // Órbitas punteadas
    ctx.save();
    ctx.strokeStyle = 'rgba(255,150,70,0.24)';
    ctx.lineWidth = 2;
    ctx.setLineDash([16, 14]);
    ctx.rotate(this.satRot * 0.4);
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([7, 16]);
    ctx.rotate(-this.satRot * 0.9);
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Pinchos rocosos
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.35;
      const w = 0.17;
      ctx.fillStyle = '#2b0f15';
      ctx.strokeStyle = 'rgba(255,138,61,0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - w) * 80, Math.sin(a - w) * 80);
      ctx.lineTo(Math.cos(a) * 120, Math.sin(a) * 120);
      ctx.lineTo(Math.cos(a + w) * 80, Math.sin(a + w) * 80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Cuerpo de roca fundida
    const R = 88;
    const n = this.verts.length;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const rr = R * this.verts[i];
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(-R, -R, R, R);
    g.addColorStop(0, '#6a3526');
    g.addColorStop(0.5, '#35161a');
    g.addColorStop(1, '#170a10');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,150,70,0.8)';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.save();
    ctx.clip();
    // Grietas incandescentes
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.78 + 0.22 * Math.sin(t * 5);
    ctx.strokeStyle = withAlpha('#ff7a2f', 0.62 * pulse);
    ctx.lineWidth = 7;
    this._cracks(ctx, R);
    ctx.stroke();
    ctx.strokeStyle = withAlpha('#ffe0a0', 0.95 * pulse);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Núcleo
    drawGlow(ctx, 0, 0, 105, '#ff8a3d', 0.75 * pulse);
    const cg = ctx.createRadialGradient(-6, -6, 2, 0, 0, 36);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.35, '#ffe680');
    cg.addColorStop(0.75, '#ff8a3d');
    cg.addColorStop(1, '#c22a1a');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, 33 * pulse, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = withAlpha('#1c0a10', 0.85);
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    // Pupila de brasa
    ctx.fillStyle = '#fff6d6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 17 * pulse, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Satélites de roca
    for (let i = 0; i < 3; i++) {
      const a = this.satRot + i * (TAU / 3) + i * 0.4;
      const sx = Math.cos(a) * 152;
      const sy = Math.sin(a) * 152;
      drawGlow(ctx, sx, sy, 44, '#ff8a3d', 0.45);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a * 1.5 + i);
      ctx.beginPath();
      for (let k = 0; k < 7; k++) {
        const ka = (k / 7) * TAU;
        const kr = 25 * (0.8 + 0.25 * Math.sin(k * 2.7 + i * 3.1));
        if (k === 0) ctx.moveTo(Math.cos(ka) * kr, Math.sin(ka) * kr);
        else ctx.lineTo(Math.cos(ka) * kr, Math.sin(ka) * kr);
      }
      ctx.closePath();
      const sg = ctx.createLinearGradient(-25, -25, 25, 25);
      sg.addColorStop(0, '#8a4428');
      sg.addColorStop(0.6, '#3a1818');
      sg.addColorStop(1, '#1a0a10');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,179,71,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = withAlpha('#ffb347', 0.85 * pulse);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.lineTo(-2, 2);
      ctx.lineTo(3, -6);
      ctx.lineTo(12, 6);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    }

    ctx.restore();
  }

  _cracks(ctx, R) {
    const n = this.verts.length;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + 0.4;
      const a2 = a + 0.3;
      ctx.moveTo(Math.cos(a + 0.4) * R * 0.3, Math.sin(a + 0.4) * R * 0.3);
      ctx.lineTo(Math.cos(a2) * R * 0.62, Math.sin(a2) * R * 0.62);
      ctx.lineTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
    }
  }

  _drawLaser(ctx) {
    const L = this.laser;
    if (!L) return;
    ctx.save();
    if (L.phase === 'charge') {
      const prog = clamp(L.t / 0.95, 0, 1);
      const y = L.y0;
      ctx.globalAlpha = 0.3 + 0.35 * Math.abs(Math.sin(L.t * 26));
      ctx.strokeStyle = '#ff5f8a';
      ctx.lineWidth = 3;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.x - 140, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      drawGlow(ctx, this.x - 148, y, 26 + prog * 60, '#ffb3c7', 0.95);
      drawGlow(ctx, this.x - 148, y, 10 + prog * 18, '#ffffff', 0.9);
    } else {
      const y = L.y;
      const x2 = this.x - 104;
      // Halo
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = withAlpha('#ff3f7a', 0.22);
      ctx.fillRect(-20, y - 44, x2 + 40, 88);
      ctx.fillStyle = withAlpha('#ff3f7a', 0.42);
      ctx.fillRect(-20, y - 26, x2 + 20, 52);
      const g = ctx.createLinearGradient(0, y - 15, 0, y + 15);
      g.addColorStop(0, 'rgba(255,63,122,0)');
      g.addColorStop(0.3, 'rgba(255,120,170,0.95)');
      g.addColorStop(0.5, '#ffffff');
      g.addColorStop(0.7, 'rgba(255,120,170,0.95)');
      g.addColorStop(1, 'rgba(255,63,122,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-20, y - 15, x2 + 20, 30);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-20, y - 4.5, x2 + 20, 9);
      // Ondas
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= x2; x += 22) {
        const yy = y + Math.sin(x * 0.06 + this.t * 40) * 11;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
      // Origen
      drawGlow(ctx, x2, y, 86, '#ffffff', 0.85);
      drawGlow(ctx, x2, y, 130, '#ff5f8a', 0.6);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }
}
