// ============================================================
//  Naves enemigas: 7 arquetipos con patrones propios
// ============================================================
import { W, H, ENEMIES } from './config.js';
import { TAU, clamp, lerp, rand, approach, withAlpha, chance } from './utils.js';
import { drawGlow } from './gfx.js';

function flame(ctx, x, y, len, w, out = '#ffd75e', inner = '#ffffff') {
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

export class Enemy {
  constructor(kind, x, y, opts, scale, wave, mode) {
    const def = ENEMIES[kind];
    this.kind = kind;
    this.def = def;
    this.x = x;
    this.y = y;
    this.baseY = y;
    this.r = def.radius;
    this.maxHp = Math.max(1, Math.round(def.hp * scale));
    this.hp = this.maxHp;
    this.score = def.score;
    this.color = def.color;
    this.dropChance = def.drop;
    this.collide = def.collide;
    this.wave = wave;
    this.mode = mode;
    this.age = 0;
    this.phase = opts.phase ?? rand(0, TAU);
    this.vx = opts.vx ?? -240;
    this.vy = 0;
    this.flash = 0;
    this.dead = false;
    this.state = 'enter';
    this.holdT = 0;
    this.fireT = opts.fireDelay ?? rand(1.0, 2.0);
    this.tilt = 0;
    this.aim = Math.PI;
    this.spin = 0;
    this.sineAmp = opts.sineAmp ?? 60;
    this.sineFreq = rand(1.4, 2.2);

    switch (kind) {
      case 'scout':
        this.vx = opts.vx ?? -(290 + Math.min(140, wave * 9));
        this.sineAmp = opts.sineAmp ?? rand(45, 72);
        this.sineFreq = rand(2.2, 3.0);
        break;
      case 'swarm':
        this.vx = opts.vx ?? -(408 + Math.min(120, wave * 10));
        this.sineAmp = opts.sineAmp ?? rand(12, 26);
        this.sineFreq = rand(4.2, 6.0);
        break;
      case 'fighter':
        this.vx = -280;
        this.targetX = opts.targetX ?? W - rand(210, 370);
        this.sineAmp = opts.sineAmp ?? rand(70, 115);
        this.sineFreq = rand(1.3, 1.8);
        this.fireT = opts.fireDelay ?? rand(0.9, 1.6);
        break;
      case 'turret':
        this.vx = -250;
        this.targetX = opts.targetX ?? W - rand(120, 250);
        this.fireT = opts.fireDelay ?? rand(0.9, 1.5);
        break;
      case 'kamikaze':
        this.vx = -285;
        this.state = 'approach';
        this.lockT = rand(0.6, 0.85);
        this.chargeT = 0;
        this.chargeVx = 0;
        this.chargeVy = 0;
        this.chargeAng = Math.PI;
        this.targetY = y;
        this.trailT = 0;
        break;
      case 'miner':
        this.vx = -(150 + Math.min(40, wave * 3));
        this.baseY = clamp(y, 150, H - 330);
        this.sineAmp = opts.sineAmp ?? 205;
        this.sineFreq = rand(1.05, 1.4);
        this.fireT = rand(0.7, 1.2);
        this.y = this.baseY + this.sineAmp;
        break;
      case 'carrier':
        this.vx = -120;
        this.targetX = opts.targetX ?? W - 215;
        this.baseY = clamp(y, 200, H - 200);
        this.fireT = 2.2;
        this.spawnT = 1.7;
        this.sineFreq = 0.9;
        this.sineAmp = 62;
        break;
      default:
        break;
    }
  }

  get radius() {
    return this.r;
  }

  // Dispara 'count' proyectiles en abanico apuntando a la nave
  shootAimed(game, count, speed, color, spread = 0.22, kind = 'orb', fromX, fromY) {
    const p = game.player;
    if (!p || !p.alive) return;
    const ox = fromX ?? this.x - this.r * 0.6;
    const oy = fromY ?? this.y;
    const base = Math.atan2(p.y - oy, p.x - ox);
    for (let i = 0; i < count; i++) {
      const a = base + (count === 1 ? 0 : (i - (count - 1) / 2) * spread);
      game.spawnEnemyBullet(kind, ox, oy, Math.cos(a) * speed, Math.sin(a) * speed, { color });
    }
  }

  update(dt, game) {
    this.age += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);
    const p = game.player;
    const alive = p && p.alive;

    switch (this.kind) {
      case 'scout':
      case 'swarm': {
        this.x += this.vx * dt;
        const osc = Math.sin(this.age * this.sineFreq + this.phase);
        this.y = this.baseY + osc * this.sineAmp;
        this.tilt = Math.cos(this.age * this.sineFreq + this.phase) * 0.28;
        if (this.x < -60) this.dead = true;
        break;
      }

      case 'fighter': {
        if (this.state === 'enter') {
          this.x += this.vx * dt;
          if (this.x <= this.targetX) {
            this.x = this.targetX;
            this.state = 'hold';
            this.t = 0;
          }
        } else if (this.state === 'hold') {
          this.holdT += dt;
          this.x = this.targetX + Math.sin(this.age * 0.9 + this.phase) * 42;
          this.y = clamp(this.baseY + Math.sin(this.age * this.sineFreq + this.phase) * this.sineAmp * 0.8, 74, H - 74);
          this.tilt = Math.cos(this.age * this.sineFreq + this.phase) * 0.22;
          this.aim = alive ? Math.atan2(p.y - this.y, p.x - this.x) : Math.PI;
          this.fireT -= dt;
          if (this.fireT <= 0 && alive) {
            this.fireT = Math.max(1.15, 2.0 - this.wave * 0.035) + rand(0, 0.45);
            const sp = 390 * game.bulletSpeedScale();
            this.shootAimed(game, 1, sp, '#ff5fd2', 0, 'orb', this.x - 24, this.y);
            if (this.wave >= 6) {
              const a = Math.atan2(p.y - this.y, p.x - this.x);
              for (const off of [-0.18, 0.18]) {
                game.spawnEnemyBullet('orb', this.x - 24, this.y, Math.cos(a + off) * sp, Math.sin(a + off) * sp, { color: '#ff5fd2' });
              }
            }
          }
          if (this.holdT > 13) {
            this.state = 'leave';
          }
        } else {
          this.x += 330 * dt;
          this.tilt = 0;
          if (this.x > W + 80) this.dead = true;
        }
        break;
      }

      case 'turret': {
        if (this.state === 'enter') {
          this.x += this.vx * dt;
          if (this.x <= this.targetX) {
            this.x = this.targetX;
            this.state = 'hold';
            this.holdT = 0;
          }
        } else if (this.state === 'hold') {
          this.holdT += dt;
          this.y = clamp(this.baseY + Math.sin(this.age * 1.1 + this.phase) * 38, 70, H - 70);
          this.aim = alive ? Math.atan2(p.y - this.y, p.x - this.x) : Math.PI;
          this.spin += dt * 0.8;
          this.fireT -= dt;
          if (this.fireT <= 0 && alive) {
            this.fireT = Math.max(1.3, 2.1 - this.wave * 0.04);
            this.spin += 0.9;
            const sp = 305 * game.bulletSpeedScale();
            this.shootAimed(game, this.wave >= 7 ? 5 : 3, sp, '#ff9a3d', 0.21, 'orb', this.x - 26, this.y);
            game.sparkBurst(this.x - 28, this.y, '#ffb347', 5);
          }
          if (this.holdT > 15) this.state = 'leave';
        } else {
          this.x += 300 * dt;
          this.y -= 46 * dt;
          if (this.x > W + 90) this.dead = true;
        }
        break;
      }

      case 'kamikaze': {
        if (this.state === 'approach') {
          this.x += this.vx * dt;
          if (alive) this.y = approach(this.y, p.y, 200 * dt);
          this.y += Math.sin(this.age * 5 + this.phase) * 22 * dt;
          this.y = clamp(this.y, 56, H - 56);
          this.tilt = Math.sin(this.age * 6) * 0.1;
          this.lockT -= dt;
          if (this.lockT <= 0) {
            this.state = 'lock';
            this.lockT = 0.45;
            this.chargeAng = alive ? Math.atan2(p.y - this.y, p.x - this.x) : Math.PI;
          }
          if (this.x < -40) this.dead = true;
        } else if (this.state === 'lock') {
          this.lockT -= dt;
          this.x += -70 * dt;
          this.y = approach(this.y, clamp(alive ? p.y : this.y, 50, H - 50), 170 * dt);
          if (this.lockT <= 0) {
            this.state = 'charge';
            this.chargeT = 1.8;
            const sp = (560 + Math.min(140, this.wave * 12)) * (this.mode === 'practice' ? 0.88 : 1);
            this.chargeVx = Math.cos(this.chargeAng) * sp;
            this.chargeVy = Math.sin(this.chargeAng) * sp;
          }
        } else {
          this.chargeT -= dt;
          this.x += this.chargeVx * dt;
          this.y += this.chargeVy * dt;
          this.trailT -= dt;
          if (this.trailT <= 0) {
            this.trailT = 0.022;
            game.addParticle({
              x: this.x + rand(-6, 6), y: this.y + rand(-6, 6), vx: -this.chargeVx * 0.12 + rand(-25, 25), vy: -this.chargeVy * 0.12 + rand(-25, 25),
              life: rand(0.2, 0.4), size: rand(2, 4.5), color: Math.random() < 0.5 ? '#ff3b5c' : '#ff9a8a', kind: 'dot', glow: true, drag: 2,
            });
          }
          if (this.chargeT <= 0 || this.x < -50 || this.x > W + 70 || this.y < -50 || this.y > H + 50) this.dead = true;
        }
        break;
      }

      case 'miner': {
        this.x += this.vx * dt;
        this.y = clamp(H / 2 + Math.sin(this.age * this.sineFreq + this.phase) * this.sineAmp, 85, H - 85);
        this.tilt = Math.cos(this.age * this.sineFreq + this.phase) * 0.12;
        this.fireT -= dt;
        if (this.fireT <= 0 && this.x < W - 40 && this.x > 60) {
          this.fireT = Math.max(0.95, 1.65 - this.wave * 0.035);
          let mines = 0;
          for (const b of game.enemyBullets) if (b.kind === 'mine' && !b.dead) mines++;
          if (mines < 12) {
            game.spawnEnemyBullet('mine', this.x, this.y + 16, this.vx * 0.45, 16, {
              fuse: 4.4, life: 9, color: '#59f0b0', scale: game.bulletSpeedScale(),
            });
            game.sparkBurst(this.x, this.y + 18, '#59f0b0', 4);
          }
        }
        if (this.x < -70) this.dead = true;
        break;
      }

      case 'carrier': {
        if (this.state === 'enter') {
          this.x += this.vx * dt;
          if (this.x <= this.targetX) {
            this.x = this.targetX;
            this.state = 'hold';
            this.holdT = 0;
          }
        } else if (this.state === 'hold') {
          this.holdT += dt;
          this.x = this.targetX + Math.sin(this.age * 0.6) * 22;
          this.y = clamp(this.baseY + Math.sin(this.age * this.sineFreq + this.phase) * this.sineAmp, 150, H - 150);
          this.spawnT -= dt;
          if (this.spawnT <= 0) {
            this.spawnT = Math.max(2.5, 3.6 - this.wave * 0.04);
            if (game.enemies.length < 16) {
              for (const dy of [-24, 24]) {
                if (game.enemies.length >= 17) break;
                game.spawnEnemy('scout', clamp(this.y + dy, 95, H - 95), {
                  x: this.x - 66, phase: rand(0, TAU), vx: -(250 + Math.min(90, this.wave * 6)), sineAmp: 24, sineFreq: rand(2.5, 3.2),
                });
              }
              game.sparkBurst(this.x - 62, this.y, '#c8ff8a', 6);
            }
          }
          this.fireT -= dt;
          if (this.fireT <= 0 && alive) {
            this.fireT = 2.5;
            this.shootAimed(game, 1, 335 * game.bulletSpeedScale(), '#9be564', 0, 'orb', this.x - 66, this.y);
          }
          if (this.holdT > 17) this.state = 'leave';
        } else {
          this.x += 250 * dt;
          this.y = clamp(this.y + Math.sin(this.age * 1.3) * 30 * dt, 150, H - 150);
          if (this.x > W + 110) this.dead = true;
        }
        break;
      }

      default:
        break;
    }
  }

  takeDamage(dmg, game, hx, hy, byPlayer = true) {
    if (this.dead) return;
    this.hp -= dmg;
    this.flash = 0.09;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.die(game, byPlayer);
    }
  }

  die(game, byPlayer) {
    if (byPlayer) game.registerKill(this, this.x, this.y);
    const big = this.kind === 'carrier';
    game.addExplosion(this.x, this.y, this.r * 1.15, this.color, big ? 1.6 : this.r > 25 ? 0.95 : 0.65);
    game.audio.play(big ? 'explodeBig' : 'explode');
    if (big) {
      game.shake(12, 0.4);
      game.flashScreen(0.07, '#9be564');
    }
    if (byPlayer) {
      if (big) {
        game.dropPickup(this.x, this.y - 24, 'weapon');
        game.dropPickup(this.x, this.y + 24, 'shield');
      } else if (chance(this.dropChance)) {
        game.dropPickup(this.x, this.y);
      }
    }
  }

  // ---------- Dibujo ----------
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.kind === 'kamikaze') this._drawKamikazeTelegraph(ctx);

    ctx.save();
    ctx.rotate(this.tilt);
    switch (this.kind) {
      case 'scout': this._drawScout(ctx); break;
      case 'swarm': this._drawSwarm(ctx); break;
      case 'fighter': this._drawFighter(ctx); break;
      case 'turret': this._drawTurret(ctx); break;
      case 'kamikaze': this._drawKamikaze(ctx); break;
      case 'miner': this._drawMiner(ctx); break;
      case 'carrier': this._drawCarrier(ctx); break;
      default: break;
    }
    if (this.flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = withAlpha('#ffffff', Math.min(0.75, this.flash * 8));
      ctx.beginPath();
      ctx.arc(0, 0, this.r * 1.05, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    // Barra de vida para enemigos resistentes
    if (this.maxHp >= 5 && this.hp < this.maxHp && this.hp > 0) {
      const w = Math.max(34, this.r * 1.5);
      const y = -this.r - 14;
      ctx.fillStyle = 'rgba(4,6,18,0.75)';
      ctx.fillRect(-w / 2 - 1, y - 1, w + 2, 6);
      ctx.fillStyle = this.color;
      ctx.fillRect(-w / 2, y, w * (this.hp / this.maxHp), 4);
    }
    ctx.restore();
  }

  _drawScout(ctx) {
    drawGlow(ctx, 14, 0, 34, '#ff6b5e', 0.42);
    flame(ctx, 20, 0, 16, 4, '#ffb347', '#fff3c4');
    // Alas
    const g = ctx.createLinearGradient(-22, -14, 20, 14);
    g.addColorStop(0, '#ffb199');
    g.addColorStop(0.5, '#e8464a');
    g.addColorStop(1, '#7e1d3a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-23, 0);
    ctx.lineTo(-8, -6);
    ctx.lineTo(4, -7);
    ctx.lineTo(18, -15);
    ctx.lineTo(22, -13);
    ctx.lineTo(17, -3);
    ctx.lineTo(21, 0);
    ctx.lineTo(17, 3);
    ctx.lineTo(22, 13);
    ctx.lineTo(18, 15);
    ctx.lineTo(4, 7);
    ctx.lineTo(-8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,200,0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Cabina
    ctx.fillStyle = '#bff6ff';
    ctx.beginPath();
    ctx.ellipse(-7, 0, 5, 2.6, 0, 0, TAU);
    ctx.fill();
    // Franja
    ctx.fillStyle = 'rgba(40,10,30,0.55)';
    ctx.fillRect(2, -1.5, 14, 3);
  }

  _drawSwarm(ctx) {
    drawGlow(ctx, 8, 0, 26, '#ffd23e', 0.5);
    flame(ctx, 10, 0, 12, 3, '#ffb347', '#fff3c4');
    const g = ctx.createLinearGradient(-14, 0, 12, 0);
    g.addColorStop(0, '#fff6b8');
    g.addColorStop(0.55, '#ffd23e');
    g.addColorStop(1, '#c9751c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(2, -6);
    ctx.lineTo(13, -11);
    ctx.lineTo(9, -1.5);
    ctx.lineTo(12, 0);
    ctx.lineTo(9, 1.5);
    ctx.lineTo(13, 11);
    ctx.lineTo(2, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a1c08';
    ctx.beginPath();
    ctx.ellipse(-3, 0, 3, 1.8, 0, 0, TAU);
    ctx.fill();
  }

  _drawFighter(ctx) {
    drawGlow(ctx, 6, 0, 44, '#ff4fd8', 0.4);
    flame(ctx, 24, -6, 20, 4, '#ff7ae0', '#fff0ff');
    flame(ctx, 24, 6, 20, 4, '#ff7ae0', '#fff0ff');
    // Motores
    ctx.fillStyle = '#5b1f63';
    ctx.fillRect(14, -10, 13, 7);
    ctx.fillRect(14, 3, 13, 7);
    // Alas en flecha
    const g = ctx.createLinearGradient(-26, -22, 24, 22);
    g.addColorStop(0, '#ffb3ee');
    g.addColorStop(0.45, '#e33fbf');
    g.addColorStop(1, '#551a66');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-29, 0);
    ctx.lineTo(-12, -6);
    ctx.lineTo(2, -7);
    ctx.lineTo(24, -23);
    ctx.lineTo(28, -21);
    ctx.lineTo(15, -5);
    ctx.lineTo(25, -4);
    ctx.lineTo(25, 4);
    ctx.lineTo(15, 5);
    ctx.lineTo(28, 21);
    ctx.lineTo(24, 23);
    ctx.lineTo(2, 7);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,245,0.75)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Detalle central
    ctx.fillStyle = 'rgba(30,8,44,0.6)';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(16, -2.5);
    ctx.lineTo(16, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9fbff';
    ctx.beginPath();
    ctx.ellipse(-11, 0, 6, 2.8, 0, 0, TAU);
    ctx.fill();
    // Puntas de ala
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(26, -22, 2.2, 0, TAU);
    ctx.arc(26, 22, 2.2, 0, TAU);
    ctx.fill();
  }

  _drawTurret(ctx) {
    drawGlow(ctx, 0, 0, 50, '#ff9a3d', 0.42);
    // Anillo exterior giratorio
    ctx.save();
    ctx.rotate(this.spin);
    ctx.strokeStyle = 'rgba(255,179,71,0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 34, i * (TAU / 4) + 0.2, i * (TAU / 4) + 0.95);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd75e';
    for (let i = 0; i < 4; i++) {
      const a = i * (TAU / 4);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 34, Math.sin(a) * 34, 2.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Base hexagonal
    ctx.save();
    ctx.rotate(this.spin * 0.4);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const px = Math.cos(a) * 25;
      const py = Math.sin(a) * 25;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(-20, -20, 20, 20);
    g.addColorStop(0, '#ffcf8a');
    g.addColorStop(0.5, '#d9772a');
    g.addColorStop(1, '#5a2513');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,170,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Núcleo
    ctx.fillStyle = '#2c1320';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cañón orientado hacia la nave
    ctx.save();
    ctx.rotate(this.aim);
    ctx.fillStyle = '#ffe0b0';
    ctx.fillRect(4, -4.5, 34, 9);
    ctx.fillStyle = '#ff8a3d';
    ctx.fillRect(30, -5.5, 8, 11);
    ctx.fillStyle = '#ffd75e';
    ctx.fillRect(36, -3, 4, 6);
    ctx.restore();

    // Sensor
    const blink = 0.6 + 0.4 * Math.sin(this.age * 7);
    ctx.fillStyle = withAlpha('#ff4d4d', blink);
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, TAU);
    ctx.fill();
  }

  _drawKamikazeTelegraph(ctx) {
    if (this.state === 'lock') {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(this.age * 30);
      ctx.strokeStyle = '#ff3b5c';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(this.chargeAng) * 1000, Math.sin(this.chargeAng) * 1000);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(0, 0, 34 + Math.sin(this.age * 30) * 4, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawKamikaze(ctx) {
    const charging = this.state === 'charge';
    const locking = this.state === 'lock';
    drawGlow(ctx, 0, 0, charging ? 46 : 30, '#ff3b5c', charging ? 0.75 : 0.45);
    if (charging) {
      // Estela de llama tras la hoja
      flame(ctx, 24, 0, 34, 7, '#ff3b5c', '#ffe1e1');
    }
    const g = ctx.createLinearGradient(-32, 0, 30, 0);
    if (locking && Math.sin(this.age * 34) > 0) {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#ff8095');
    } else {
      g.addColorStop(0, '#ffd0d6');
      g.addColorStop(0.4, '#ff3b5c');
      g.addColorStop(1, '#6e0f2a');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-4, -6);
    ctx.lineTo(18, -13);
    ctx.lineTo(34, -25);
    ctx.lineTo(30, -8);
    ctx.lineTo(14, 0);
    ctx.lineTo(30, 8);
    ctx.lineTo(34, 25);
    ctx.lineTo(18, 13);
    ctx.lineTo(-4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,220,0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#2a0714';
    ctx.beginPath();
    ctx.ellipse(-8, 0, 7, 2.6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-14, 0, 2.2, 0, TAU);
    ctx.fill();
  }

  _drawMiner(ctx) {
    drawGlow(ctx, 0, 0, 54, '#59f0b0', 0.36);
    // Propulsores traseros
    flame(ctx, 25, -8, 14, 3.5, '#59f0b0', '#eafff5');
    flame(ctx, 25, 8, 14, 3.5, '#59f0b0', '#eafff5');
    // Casco
    const g = ctx.createLinearGradient(0, -20, 0, 20);
    g.addColorStop(0, '#9ef5d0');
    g.addColorStop(0.4, '#2f8f7a');
    g.addColorStop(1, '#102c3a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(-20, -16, 0, -18);
    ctx.lineTo(22, -12);
    ctx.quadraticCurveTo(32, -6, 32, 0);
    ctx.quadraticCurveTo(32, 6, 22, 12);
    ctx.lineTo(0, 18);
    ctx.quadraticCurveTo(-20, 16, -30, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,255,230,0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Cúpula
    ctx.fillStyle = '#0d2233';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 12, 9, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(140,255,220,0.75)';
    ctx.beginPath();
    ctx.ellipse(-7, -3, 5, 2.6, -0.3, 0, TAU);
    ctx.fill();
    // Compuerta de minas
    ctx.fillStyle = '#07141c';
    ctx.fillRect(-10, 14, 26, 8);
    ctx.fillStyle = withAlpha('#59f0b0', 0.6 + 0.4 * Math.sin(this.age * 8));
    ctx.fillRect(-6, 16, 18, 4);
    // Luces
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = withAlpha(i % 2 ? '#ffd75e' : '#59f0b0', 0.5 + 0.5 * Math.sin(this.age * 6 + i * 2));
      ctx.beginPath();
      ctx.arc(10 + i * 6, -5 + (i % 2) * 8, 1.8, 0, TAU);
      ctx.fill();
    }
  }

  _drawCarrier(ctx) {
    drawGlow(ctx, 10, 0, 105, '#9be564', 0.3);
    // Motores
    flame(ctx, 70, -17, 26, 6, '#9be564', '#f2ffe0');
    flame(ctx, 70, 17, 26, 6, '#9be564', '#f2ffe0');

    // Casco principal
    const g = ctx.createLinearGradient(0, -36, 0, 36);
    g.addColorStop(0, '#d6f5a8');
    g.addColorStop(0.3, '#6fae4a');
    g.addColorStop(0.7, '#2f5a34');
    g.addColorStop(1, '#12251c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-68, 0);
    ctx.lineTo(-52, -20);
    ctx.lineTo(-10, -32);
    ctx.lineTo(46, -34);
    ctx.lineTo(72, -20);
    ctx.lineTo(72, 20);
    ctx.lineTo(46, 34);
    ctx.lineTo(-10, 32);
    ctx.lineTo(-52, 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,255,190,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hangar
    ctx.fillStyle = '#071410';
    ctx.fillRect(-58, -14, 20, 28);
    const hangarGlow = 0.55 + 0.35 * Math.sin(this.age * 4);
    ctx.fillStyle = withAlpha('#c8ff8a', hangarGlow);
    ctx.fillRect(-54, -9, 12, 18);
    ctx.fillStyle = 'rgba(4,10,8,0.85)';
    for (let i = 0; i < 3; i++) ctx.fillRect(-58, -11 + i * 9, 20, 2.4);

    // Paneles
    ctx.strokeStyle = 'rgba(8,22,14,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-28, -24);
    ctx.lineTo(-28, 24);
    ctx.moveTo(18, -30);
    ctx.lineTo(18, 30);
    ctx.moveTo(46, -30);
    ctx.lineTo(46, 30);
    ctx.moveTo(-10, 0);
    ctx.lineTo(64, 0);
    ctx.stroke();

    // Puente de mando
    ctx.fillStyle = '#0d2b33';
    ctx.beginPath();
    ctx.moveTo(26, -16);
    ctx.lineTo(42, -22);
    ctx.lineTo(56, -14);
    ctx.lineTo(56, -4);
    ctx.lineTo(26, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9fbff';
    ctx.fillRect(31, -13, 8, 4);
    ctx.fillRect(43, -15, 8, 4);

    // Torretas
    for (const ty of [-22, 22]) {
      ctx.fillStyle = '#254a36';
      ctx.beginPath();
      ctx.arc(0, ty, 8, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#c8f29a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#e8ffd0';
      ctx.fillRect(-22, ty - 2.5, 18, 5);
    }

    // Luces de posición
    for (let i = 0; i < 5; i++) {
      const on = Math.sin(this.age * 5 + i * 1.3) > 0;
      ctx.fillStyle = on ? '#ffd75e' : '#7a5a1a';
      ctx.beginPath();
      ctx.arc(-38 + i * 20, 27, 2.4, 0, TAU);
      ctx.fill();
    }

    // Emblema
    ctx.fillStyle = 'rgba(220,255,190,0.85)';
    ctx.beginPath();
    ctx.moveTo(-16, -4);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-16, 4);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
  }
}
