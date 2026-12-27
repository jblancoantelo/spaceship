// ============================================================
//  Meteoritos (estilo Asteroids) con variantes y comportamientos
// ============================================================
import { W, H, ASTEROIDS } from './config.js';
import { TAU, clamp, rand, randInt, chance, withAlpha } from './utils.js';
import { drawGlow } from './gfx.js';

export class Asteroid {
  constructor(kind, size, x, y, vx, vy, opts = {}) {
    const def = ASTEROIDS[kind];
    this.kind = kind;
    this.def = def;
    this.size = clamp(size | 0, 0, def.maxSize);
    this.radius = def.radius[this.size];
    this.hpMul = opts.hpMul ?? 1;
    this.maxHp = def.hp[this.size] * this.hpMul;
    this.hp = this.maxHp;
    this.score = def.score[this.size];
    this.collide = def.collide[this.size];
    this.color = def.color;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.baseVy = vy;
    this.rot = rand(0, TAU);
    this.vrot = rand(-0.8, 0.8) * (this.size === 0 ? 1.7 : 1);
    this.flash = 0;
    this.age = 0;
    this.dead = false;
    this.zig = kind === 'comet' ? { amp: rand(45, 85), freq: rand(2.2, 3.4), phase: rand(0, TAU) } : null;

    // Forma procedural
    const n = kind === 'cryo' ? 7 : kind === 'gold' ? 8 : randInt(8, 11);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      this.verts.push(kind === 'cryo' || kind === 'gold' ? rand(0.82, 1.05) : rand(0.76, 1.12));
    }
    this.craters = [];
    const nc = kind === 'basalt' ? 5 : kind === 'rock' || kind === 'magma' ? randInt(2, 4) : 0;
    for (let i = 0; i < nc; i++) {
      this.craters.push({ a: rand(0, TAU), d: rand(0.18, 0.6), r: rand(0.1, 0.22) });
    }
    this.trailT = 0;
    this.sparkT = 0;
  }

  get isTargetable() {
    return true;
  }

  update(dt, game) {
    this.age += dt;
    this.rot += this.vrot * dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);

    if (this.zig) {
      this.vy = this.baseVy + Math.cos(this.age * this.zig.freq + this.zig.phase) * this.zig.amp;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Estelas
    if (this.kind === 'comet' || this.kind === 'gold') {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = this.kind === 'comet' ? 0.022 : 0.07;
        game.addParticle({
          x: this.x + this.radius * 0.8 + rand(-4, 4), y: this.y + rand(-this.radius * 0.5, this.radius * 0.5),
          vx: rand(10, 55), vy: rand(-18, 18), life: rand(0.25, 0.55),
          size: this.kind === 'comet' ? rand(2.5, 5.5) : rand(1.5, 3),
          color: this.kind === 'comet' ? (Math.random() < 0.5 ? '#aef4ff' : '#ffffff') : '#ffd75e',
          kind: 'dot', glow: true, drag: 1.2,
        });
      }
    } else if (this.kind === 'magma') {
      this.sparkT -= dt;
      if (this.sparkT <= 0) {
        this.sparkT = 0.09;
        game.addParticle({
          x: this.x + rand(-this.radius, this.radius) * 0.7, y: this.y + rand(-this.radius, this.radius) * 0.7,
          vx: rand(-20, 30), vy: rand(-35, 15), life: rand(0.25, 0.5), size: rand(1.5, 3),
          color: Math.random() < 0.5 ? '#ff9a3d' : '#ffd27a', kind: 'dot', glow: true, drag: 1.5,
        });
      }
    }

    const R = this.radius;
    if (this.x < -R - 80 || this.y < -R * 2 - 60 || this.y > H + R * 2 + 60 || this.x > W + R + 400) {
      this.dead = true;
    }
  }

  takeDamage(dmg, game, hx, hy) {
    if (this.dead) return;
    this.hp -= dmg;
    this.flash = 0.09;
    if (this.hp <= 0) {
      this.dead = true;
      this.die(game, true);
    }
  }

  die(game, byPlayer) {
    const R = this.radius;
    if (byPlayer) game.registerKill(this, this.x, this.y);

    // Explosión base
    game.addExplosion(this.x, this.y, R * 0.9, this.color, clamp(0.35 + R / 90, 0.4, 1.1));
    game.audio.play(R > 34 ? 'explodeBig' : 'explode');
    if (byPlayer) game.onAsteroidDestroyed(this);

    switch (this.kind) {
      case 'rock': {
        if (this.size > 0 && game.asteroids.length < 46) {
          const n = 2;
          for (let i = 0; i < n; i++) {
            const side = i === 0 ? -1 : 1;
            const nx = this.x + rand(-R * 0.25, R * 0.25);
            const ny = this.y + side * R * 0.35;
            const vx = this.vx * 1.05 - rand(10, 70);
            const vy = this.vy * 0.8 + side * rand(70, 150);
            game.spawnAsteroidAt('rock', this.size - 1, nx, ny, vx, vy, this.hpMul);
          }
        }
        break;
      }
      case 'magma': {
        // Explosión ígnea en anillo de 8 esquirlas
        game.ring(this.x, this.y, 16, 120, '#ff8a3d', 0.4, 4);
        game.ring(this.x, this.y, 8, 78, '#ffd27a', 0.3, 2);
        game.addExplosion(this.x, this.y, 26, '#ff8a3d', 0.9);
        game.flashScreen(0.08, '#ff7a2f');
        game.shake(6, 0.25);
        const n = 8;
        const sp = 235 * game.bulletSpeedScale();
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + this.age;
          game.spawnEnemyBullet('shard', this.x, this.y, Math.cos(a) * sp, Math.sin(a) * sp, { color: '#ff8a3d', scale: sp / 235 });
        }
        break;
      }
      case 'cryo': {
        game.frostNova(this.x, this.y, 170);
        break;
      }
      case 'basalt': {
        game.ring(this.x, this.y, 20, 190, '#b07dff', 0.5, 5);
        game.flashScreen(0.1, '#b07dff');
        game.shake(10, 0.35);
        if (game.asteroids.length < 44) {
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU + 0.5;
            game.spawnAsteroidAt('rock', 0, this.x + Math.cos(a) * 30, this.y + Math.sin(a) * 30, this.vx + Math.cos(a) * 150 - 30, this.vy + Math.sin(a) * 150, this.hpMul);
          }
        }
        break;
      }
      case 'gold': {
        game.ring(this.x, this.y, 14, 130, '#ffd75e', 0.45, 4);
        game.addExplosion(this.x, this.y, 30, '#ffd75e', 1);
        game.floatingText(this.x, this.y - 30, '¡RELIQUIA!', '#ffe68a', 22);
        break;
      }
      default:
        break;
    }
  }

  // ---------- Dibujo ----------
  draw(ctx) {
    const R = this.radius;
    ctx.save();
    ctx.translate(this.x, this.y);

    // Resplandor exterior según tipo
    if (this.kind !== 'rock') {
      const glowCol = { magma: '#ff7a2f', cryo: '#7fe3ff', basalt: '#b07dff', comet: '#aef4ff', gold: '#ffd75e' }[this.kind];
      const baseA = { magma: 0.5, cryo: 0.4, basalt: 0.45, comet: 0.55, gold: 0.55 }[this.kind];
      const pulse = 0.85 + 0.15 * Math.sin(this.age * 4);
      drawGlow(ctx, 0, 0, R * 2.1, glowCol, baseA * pulse);
    }

    ctx.rotate(this.rot);
    const n = this.verts.length;

    // Cuerpo del asteroide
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
    switch (this.kind) {
      case 'magma':
        g.addColorStop(0, '#5a2a20');
        g.addColorStop(0.55, '#34151a');
        g.addColorStop(1, '#1c0b10');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,138,61,0.75)';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        break;
      case 'cryo':
        g.addColorStop(0, '#d9f7ff');
        g.addColorStop(0.45, '#6fc3ee');
        g.addColorStop(1, '#1d4f80');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(225,250,255,0.85)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        break;
      case 'basalt':
        g.addColorStop(0, '#3d315c');
        g.addColorStop(0.5, '#231a3a');
        g.addColorStop(1, '#0f0b1c');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(155,107,255,0.75)';
        ctx.lineWidth = 3;
        ctx.stroke();
        break;
      case 'comet':
        g.addColorStop(0, '#e8fdff');
        g.addColorStop(0.5, '#7fd4f2');
        g.addColorStop(1, '#235a80');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(220,250,255,0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      case 'gold':
        g.addColorStop(0, '#fff3b8');
        g.addColorStop(0.45, '#ffc94a');
        g.addColorStop(1, '#8f5b12');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,240,180,0.95)';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        break;
      case 'rock':
      default:
        g.addColorStop(0, this.size === 0 ? '#928aa9' : '#7f7899');
        g.addColorStop(0.5, '#4c4661');
        g.addColorStop(1, '#272338');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(180,172,210,0.5)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        break;
    }

    // Detalles internos (recortados al polígono)
    ctx.save();
    ctx.clip();

    if (this.kind === 'rock' || this.kind === 'magma' || this.kind === 'basalt') {
      // Grietas / vetas
      if (this.kind === 'magma') {
        ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.75 + 0.25 * Math.sin(this.age * 5);
        ctx.strokeStyle = withAlpha('#ff7a2f', 0.55 * pulse);
        ctx.lineWidth = 5;
        this._crackPath(ctx, R, 1);
        ctx.stroke();
        ctx.strokeStyle = withAlpha('#ffe0a0', 0.95 * pulse);
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      } else if (this.kind === 'basalt') {
        // Núcleo pulsante
        const pulse = 0.8 + 0.2 * Math.sin(this.age * 4);
        drawGlow(ctx, 0, 0, R * 0.95, '#b07dff', 0.75 * pulse);
        const cg = ctx.createRadialGradient(-R * 0.06, -R * 0.06, 1, 0, 0, R * 0.34);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.4, '#d7b6ff');
        cg.addColorStop(1, '#7a3cff');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.3 * pulse, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(190,150,255,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.46, 0, TAU);
        ctx.stroke();
      }

      // Cráteres
      for (const c of this.craters) {
        if (this.kind === 'basalt' && c.d < 0.42) continue;
        const cx = Math.cos(c.a) * c.d * R * 0.85;
        const cy = Math.sin(c.a) * c.d * R * 0.85;
        const cr = c.r * R;
        ctx.fillStyle = 'rgba(10,8,20,0.34)';
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, cr, Math.PI * 0.9, Math.PI * 1.9);
        ctx.stroke();
      }

      // Luz superior
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.ellipse(-R * 0.28, -R * 0.38, R * 0.55, R * 0.3, -0.5, 0, TAU);
      ctx.fill();
    } else if (this.kind === 'cryo') {
      // Facetas de hielo
      ctx.strokeStyle = 'rgba(240,252,255,0.5)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < n; i += 2) {
        const a = (i / n) * TAU;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * R * this.verts[i] * 0.9, Math.sin(a) * R * this.verts[i] * 0.9);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(-R * 0.1, -R * 0.15);
      ctx.lineTo(R * 0.5, -R * 0.42);
      ctx.lineTo(R * 0.3, R * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(10,40,80,0.25)';
      ctx.beginPath();
      ctx.moveTo(-R * 0.05, R * 0.1);
      ctx.lineTo(R * 0.28, R * 0.56);
      ctx.lineTo(-R * 0.42, R * 0.5);
      ctx.closePath();
      ctx.fill();
    } else if (this.kind === 'gold') {
      // Rombo interior + destellos
      ctx.strokeStyle = 'rgba(255,252,225,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.62);
      ctx.lineTo(R * 0.45, 0);
      ctx.lineTo(0, R * 0.62);
      ctx.lineTo(-R * 0.45, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.62);
      ctx.lineTo(R * 0.45, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Brillo de impacto
    if (this.flash > 0) {
      ctx.fillStyle = withAlpha('#ffffff', Math.min(1, this.flash * 9));
      ctx.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
    }
    ctx.restore();

    // Destellos dorados
    if (this.kind === 'gold') {
      const tw = Math.abs(Math.sin(this.age * 6));
      ctx.strokeStyle = withAlpha('#fff7cf', 0.85 * tw);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(R * 0.3, -R * 0.85);
      ctx.lineTo(R * 0.3, -R * 0.45);
      ctx.moveTo(R * 0.1, -R * 0.65);
      ctx.lineTo(R * 0.5, -R * 0.65);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Recorrido de grietas (3 vetas desde el centro hacia el borde)
  _crackPath(ctx, R, w) {
    const n = this.verts.length;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const idx = (Math.floor(n * (k / 3)) + 1) % n;
      const a = (idx / n) * TAU;
      const a2 = a + 0.35;
      ctx.moveTo(Math.cos(a + 0.5) * R * 0.08, Math.sin(a + 0.5) * R * 0.08);
      ctx.lineTo(Math.cos(a2) * R * 0.42, Math.sin(a2) * R * 0.42);
      ctx.lineTo(Math.cos(a) * R * this.verts[idx] * 0.82, Math.sin(a) * R * this.verts[idx] * 0.82);
    }
  }
}
