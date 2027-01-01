// ============================================================
//  Proyectiles (jugador y enemigos) y recogibles
// ============================================================
import { W, H, WEAPONS, PICKUPS, MAX_SHIELD } from './config.js';
import { TAU, clamp, rand, approach, withAlpha } from './utils.js';
import { drawGlow, drawWeaponGlyph, hexPath, shieldPath, shipSilhouette } from './gfx.js';

export function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}

// ------------------------------------------------------------
//  Proyectil del jugador
// ------------------------------------------------------------
export class PlayerBullet {
  constructor(kind, x, y, vx, vy, opts = {}) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.angle = opts.angle ?? Math.atan2(vy, vx);
    this.r = opts.r ?? 6;
    this.dmg = opts.dmg ?? 1;
    this.pierce = opts.pierce ?? 0;
    this.hitSet = new Set();
    this.splash = opts.splash ?? 0;
    this.splashRadius = opts.splashRadius ?? 50;
    this.life = opts.life ?? 1.4;
    this.maxLife = this.life;
    this.color = opts.color ?? '#3ee8ff';
    this.dead = false;
    this.homing = !!opts.homing;
    this.target = null;
    this.retarget = 0;
    this.speed = Math.hypot(vx, vy);
    this.maxSpeed = opts.maxSpeed ?? 1100;
    this.accel = opts.accel ?? 1000;
    this.turn = opts.turn ?? 4.2;
    this.trailT = 0;
    this.age = 0;
  }

  update(dt, game) {
    this.age += dt;
    this.life -= dt;

    if (this.homing) {
      this.retarget -= dt;
      if (this.retarget <= 0 || !this.target || this.target.dead) {
        this.target = game.findNearestTarget(this.x, this.y, 760);
        this.retarget = 0.12;
      }
      let desired = Math.atan2(this.vy, this.vx);
      if (this.target) {
        const want = Math.atan2(this.target.y - this.y, this.target.x - this.x);
        const diff = wrapAngle(want - desired);
        desired += clamp(diff, -this.turn * dt, this.turn * dt);
      }
      this.speed = Math.min(this.maxSpeed, this.speed + this.accel * dt);
      this.vx = Math.cos(desired) * this.speed;
      this.vy = Math.sin(desired) * this.speed;
      this.angle = desired;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle = Math.atan2(this.vy, this.vx);

    // Estelas
    if (this.kind === 'missile') {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.028;
        const bx = this.x - Math.cos(this.angle) * 10;
        const by = this.y - Math.sin(this.angle) * 10;
        game.addParticle({
          x: bx + rand(-2, 2), y: by + rand(-2, 2), vx: rand(-25, 25), vy: rand(-25, 25),
          life: rand(0.18, 0.34), size: rand(2.5, 4.5), color: Math.random() < 0.5 ? '#ffb347' : '#ff6a3d',
          kind: 'dot', glow: true, drag: 2,
        });
      }
    } else if (this.kind === 'fusion') {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.03;
        game.addParticle({
          x: this.x + rand(-7, 7), y: this.y + rand(-7, 7), vx: rand(-30, 30), vy: rand(-30, 30),
          life: rand(0.2, 0.4), size: rand(3, 6), color: Math.random() < 0.5 ? '#ff5fa2' : '#ff9a3d',
          kind: 'dot', glow: true, drag: 2.4,
        });
      }
    } else if (this.kind === 'prism') {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.03;
        game.addParticle({
          x: this.x - Math.cos(this.angle) * rand(10, 34), y: this.y - Math.sin(this.angle) * rand(10, 34) + rand(-3, 3),
          vx: rand(-20, 20), vy: rand(-20, 20), life: rand(0.12, 0.22), size: rand(1.6, 2.6),
          color: '#b388ff', kind: 'dot', glow: true, drag: 2,
        });
      }
    } else if (this.kind === 'rocket') {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.024;
        const bx = this.x - Math.cos(this.angle) * 14;
        const by = this.y - Math.sin(this.angle) * 14;
        game.addParticle({
          x: bx + rand(-3, 3), y: by + rand(-3, 3), vx: rand(-30, 30) - Math.cos(this.angle) * 40, vy: rand(-30, 30) - Math.sin(this.angle) * 40,
          life: rand(0.2, 0.38), size: rand(3, 5.5), color: Math.random() < 0.5 ? '#ffb347' : '#ff5f4a',
          kind: 'dot', glow: true, drag: 2,
        });
        if (Math.random() < 0.4) {
          game.addParticle({
            x: bx + rand(-3, 3), y: by + rand(-3, 3), vx: rand(-18, 18), vy: rand(-18, 18),
            life: rand(0.3, 0.55), size: rand(3, 5), color: '#8a8f9c', kind: 'smoke', drag: 1.6,
          });
        }
      }
    } else if (this.kind === 'slug') {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.02;
        game.addParticle({
          x: this.x - Math.cos(this.angle) * rand(12, 42), y: this.y + rand(-2, 2),
          vx: -Math.cos(this.angle) * rand(60, 140), vy: rand(-20, 20), life: rand(0.1, 0.2), size: rand(2, 3.4),
          color: '#ffe68a', kind: 'dot', glow: true, drag: 2.4,
        });
      }
    }

    if (this.life <= 0) {
      if (this.kind === 'fusion') game.explodeFusion(this, null);
      else if (this.kind === 'missile') game.explodeMissile(this, null);
      else if (this.kind === 'rocket') game.explodeRocket(this, null);
      this.dead = true;
      return;
    }
    if (this.x < -80 || this.x > W + 140 || this.y < -80 || this.y > H + 80) this.dead = true;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    switch (this.kind) {
      case 'bolt': {
        drawGlow(ctx, 0, 0, 22, '#3ee8ff', 0.85);
        ctx.fillStyle = '#dffbff';
        ctx.beginPath();
        ctx.ellipse(0, 0, 13, 3.4, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#3ee8ff';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(1, 0, 9, 4.6, 0, 0, TAU);
        ctx.globalAlpha = 0.55;
        ctx.fill();
        break;
      }
      case 'prism': {
        drawGlow(ctx, 4, 0, 30, '#b388ff', 0.9);
        const g = ctx.createLinearGradient(-34, 0, 30, 0);
        g.addColorStop(0, 'rgba(179,136,255,0)');
        g.addColorStop(0.45, 'rgba(179,136,255,0.85)');
        g.addColorStop(1, '#ffffff');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(32, 0);
        ctx.lineTo(6, -5);
        ctx.lineTo(-36, -2.2);
        ctx.lineTo(-36, 2.2);
        ctx.lineTo(6, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(8, 0, 15, 2, 0, 0, TAU);
        ctx.fill();
        break;
      }
      case 'slug': {
        drawGlow(ctx, 4, 0, 34, '#ffd75e', 0.95);
        const g = ctx.createLinearGradient(-42, 0, 34, 0);
        g.addColorStop(0, 'rgba(255,215,94,0)');
        g.addColorStop(0.5, 'rgba(255,215,94,0.85)');
        g.addColorStop(1, '#ffffff');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(34, 0);
        ctx.lineTo(10, -6);
        ctx.lineTo(-44, -2.4);
        ctx.lineTo(-44, 2.4);
        ctx.lineTo(10, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fffbe6';
        ctx.beginPath();
        ctx.ellipse(12, 0, 15, 2.6, 0, 0, TAU);
        ctx.fill();
        break;
      }
      case 'pellet': {
        drawGlow(ctx, 0, 0, 13, '#ff6f61', 0.85);
        ctx.fillStyle = '#ffe3d6';
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 2.8, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ff6f61';
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.ellipse(1.5, 0, 4.4, 3.2, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
        break;
      }
      case 'drone': {
        drawGlow(ctx, 0, 0, 14, '#7dffb0', 0.85);
        ctx.fillStyle = '#eafff3';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-6, -3.2);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7dffb0';
        ctx.beginPath();
        ctx.arc(1, 0, 2.4, 0, TAU);
        ctx.fill();
        break;
      }
      case 'rocket': {
        drawGlow(ctx, -8, 0, 24, '#ff7a59', 0.9);
        // Llama del motor
        const fl = 16 + Math.random() * 8;
        ctx.fillStyle = '#ffd75e';
        ctx.beginPath();
        ctx.moveTo(-10, -3.4);
        ctx.lineTo(-10 - fl, 0);
        ctx.lineTo(-10, 3.4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ff7a59';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(-10, -1.8);
        ctx.lineTo(-4 - fl * 0.6, 0);
        ctx.lineTo(-10, 1.8);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        // Aletas
        ctx.fillStyle = '#ff5f4a';
        ctx.beginPath();
        ctx.moveTo(-6, -4);
        ctx.lineTo(-13, -8);
        ctx.lineTo(-10, -2);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-6, 4);
        ctx.lineTo(-13, 8);
        ctx.lineTo(-10, 2);
        ctx.closePath();
        ctx.fill();
        // Cuerpo y ojiva
        ctx.fillStyle = '#fff1e6';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(4, -5);
        ctx.lineTo(-10, -4);
        ctx.lineTo(-10, 4);
        ctx.lineTo(4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ff7a59';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(5, -5);
        ctx.lineTo(5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd75e';
        ctx.fillRect(-2, -3.4, 4, 6.8);
        break;
      }
      case 'missile': {
        drawGlow(ctx, -8, 0, 18, '#ffb347', 0.8);
        // Llama
        ctx.fillStyle = '#ffd75e';
        ctx.beginPath();
        ctx.moveTo(-8, -3);
        ctx.lineTo(-20 - Math.random() * 7, 0);
        ctx.lineTo(-8, 3);
        ctx.closePath();
        ctx.fill();
        // Cuerpo
        ctx.fillStyle = '#fff1d6';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(1, -4.5);
        ctx.lineTo(-9, -3.5);
        ctx.lineTo(-9, 3.5);
        ctx.lineTo(1, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.moveTo(-5, -3.5);
        ctx.lineTo(-11, -7);
        ctx.lineTo(-9, -1);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-5, 3.5);
        ctx.lineTo(-11, 7);
        ctx.lineTo(-9, 1);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'fusion':
      default: {
        const pulse = 1 + Math.sin(this.age * 22) * 0.12;
        drawGlow(ctx, 0, 0, 42 * pulse, '#ff5fa2', 0.95);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = withAlpha('#ff9a3d', 0.85);
        ctx.lineWidth = 2.2;
        ctx.rotate(this.age * 7);
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0.2, 2.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 13, 3.3, 5.3);
        ctx.stroke();
        ctx.rotate(-this.age * 7);
        ctx.globalCompositeOperation = 'source-over';
        const g = ctx.createRadialGradient(-2, -2, 0, 0, 0, 10);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, '#ff9ad2');
        g.addColorStop(1, '#ff3f8e');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 9.5 * pulse, 0, TAU);
        ctx.fill();
        break;
      }
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------
//  Proyectil enemigo
// ------------------------------------------------------------
export class EnemyBullet {
  constructor(kind, x, y, vx, vy, opts = {}) {
    this.kind = kind; // 'orb' | 'shard' | 'mine'
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.r = opts.r ?? (kind === 'mine' ? 15 : kind === 'shard' ? 7 : 6.5);
    this.color = opts.color ?? (kind === 'shard' ? '#ff8a3d' : '#ff5f7a');
    this.life = opts.life ?? 9;
    this.fuse = opts.fuse ?? 0;
    this.maxFuse = this.fuse;
    this.age = 0;
    this.rot = rand(0, TAU);
    this.spin = opts.spin ?? (kind === 'mine' ? 0.8 : 0);
    this.dead = false;
    this.fromBoss = !!opts.fromBoss;
    this.shardSpeed = opts.shardSpeed ?? 235;
    this.scale = opts.scale ?? 1;
  }

  update(dt, game) {
    this.age += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rot += this.spin * dt;

    if (this.kind === 'mine') {
      this.vx = approach(this.vx, -34, 50 * dt);
      this.vy = approach(this.vy, 26, 34 * dt);
      this.fuse -= dt;
      if (this.fuse <= 0) {
        this.explode(game);
        return;
      }
      this.life -= dt;
      if (this.life <= 0) this.dead = true;
      return;
    }

    this.life -= dt;
    if (this.life <= 0) {
      this.dead = true;
      return;
    }
    if (this.x < -50 || this.x > W + 70 || this.y < -70 || this.y > H + 70) this.dead = true;
  }

  // Las minas estallan en 6 esquirlas
  explode(game) {
    if (this.dead) return;
    this.dead = true;
    if (this.kind !== 'mine') return;
    game.ring(this.x, this.y, 12, 78, '#ff8a3d', 0.35, 3);
    game.addExplosion(this.x, this.y, 16, '#ff8a3d', 0.55);
    game.audio.play('explode');
    if (this.x > -20 && this.x < W + 20) {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + game.time * 0.3;
        const sp = this.shardSpeed * this.scale;
        game.enemyBullets.push(new EnemyBullet('shard', this.x, this.y, Math.cos(a) * sp, Math.sin(a) * sp, { color: '#ff8a3d', scale: this.scale, life: 6 }));
      }
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    switch (this.kind) {
      case 'orb': {
        drawGlow(ctx, 0, 0, 24, this.color, 0.9);
        const g = ctx.createRadialGradient(-1.5, -1.5, 0, 0, 0, this.r + 1.5);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.5, this.color);
        g.addColorStop(1, withAlpha(this.color, 0.65));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, this.r, 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = withAlpha('#ffffff', 0.5);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, this.r + 3.5 + Math.sin(this.age * 9) * 1.2, 0, TAU);
        ctx.stroke();
        break;
      }
      case 'shard': {
        drawGlow(ctx, 0, 0, 20, this.color, 0.85);
        ctx.rotate(this.rot + this.age * 4);
        ctx.fillStyle = '#fff0d0';
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(0, -6);
        ctx.lineTo(-8, 0);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }
      case 'mine': {
        const blink = this.fuse < 1.6 ? Math.sin(this.age * 26) > 0 : Math.sin(this.age * 8) > 0;
        const armed = this.maxFuse - this.fuse > 0.8;
        drawGlow(ctx, 0, 0, 34, blink ? '#ff4d4d' : '#ff8a3d', blink ? 0.85 : 0.4);
        ctx.rotate(this.rot);
        // Pinchos
        ctx.strokeStyle = '#6b7280';
        ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
          ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
          ctx.stroke();
        }
        // Cuerpo
        const g = ctx.createRadialGradient(-4, -4, 1, 0, 0, 12);
        g.addColorStop(0, '#5b6478');
        g.addColorStop(1, '#1a1f2e');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#93a0b8';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Luz
        ctx.fillStyle = armed ? (blink ? '#ff4d4d' : '#ffb0a0') : '#ffd75e';
        ctx.beginPath();
        ctx.arc(0, 0, blink ? 4.5 : 3.4, 0, TAU);
        ctx.fill();
        ctx.rotate(-this.rot);
        // Anillo de cuenta atrás
        const frac = clamp(this.fuse / this.maxFuse, 0, 1);
        ctx.strokeStyle = withAlpha('#ff8a3d', 0.9);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + frac * TAU);
        ctx.stroke();
        break;
      }
      default:
        break;
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------
//  Recogible (cápsula hexagonal)
// ------------------------------------------------------------
export class Pickup {
  constructor(x, y, data) {
    this.x = x;
    this.y = y;
    this.vx = rand(-95, -55);
    this.vy = rand(-35, 35);
    this.r = 22;
    this.data = data; // { kind: 'weapon', weapon } | { kind: 'shield' | 'retro' | 'drone' | 'emp' | 'overdrive' | 'timewarp' | 'life' }
    this.t = rand(0, TAU);
    this.life = 12;
    this.dead = false;
    if (data.kind === 'weapon') {
      this.color = WEAPONS[data.weapon].color;
      this.name = WEAPONS[data.weapon].name;
      this.short = WEAPONS[data.weapon].name.split(' ')[0].toUpperCase();
    } else {
      this.color = PICKUPS[data.kind].color;
      this.name = PICKUPS[data.kind].name;
      this.short = data.kind === 'overdrive' ? 'SOBRECARGA' : data.kind === 'timewarp' ? 'TIEMPO' : data.kind === 'life' ? 'VIDA' : data.kind === 'emp' ? 'EMP' : data.kind === 'retro' ? 'RETRO' : data.kind === 'drone' ? 'DRON' : 'ESCUDO';
    }
  }

  update(dt, game) {
    this.t += dt;
    this.life -= dt;
    if (this.life <= 0) {
      this.dead = true;
      return;
    }
    const p = game.player;
    if (p && p.alive) {
      const dx = p.x - this.x;
      const dy = p.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 200) {
        const pull = clamp((200 - d) / 200, 0, 1) * 1750 + 240;
        this.vx = approach(this.vx, (dx / d) * pull, 1500 * dt);
        this.vy = approach(this.vy, (dy / d) * pull, 1500 * dt);
      } else {
        this.vx = approach(this.vx, -52, 90 * dt);
        this.vy = approach(this.vy, 0, 90 * dt);
        this.vy += Math.sin(this.t * 1.7) * 14 * dt;
      }
      if (d < 36) {
        game.collectPickup(this);
        return;
      }
    } else {
      this.vx = approach(this.vx, -52, 90 * dt);
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y < 42) {
      this.y = 42;
      this.vy = Math.abs(this.vy);
    } else if (this.y > H - 42) {
      this.y = H - 42;
      this.vy = -Math.abs(this.vy);
    }
    if (this.x < -60) this.dead = true;
  }

  draw(ctx) {
    const bob = Math.sin(this.t * 4) * 4;
    let alpha = 1;
    if (this.life < 2.5) alpha = 0.35 + 0.65 * Math.abs(Math.sin(this.t * 11));
    const y = this.y + bob;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawGlow(ctx, this.x, y, 48, this.color, 0.45 + 0.12 * Math.sin(this.t * 6));

    // Hexágono
    ctx.save();
    ctx.translate(this.x, y);
    ctx.rotate(Math.sin(this.t * 1.6) * 0.16);
    hexPath(ctx, 24, Math.PI / 6);
    ctx.fillStyle = 'rgba(7,10,26,0.9)';
    ctx.fill();
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    hexPath(ctx, 19.5, Math.PI / 6);
    ctx.strokeStyle = withAlpha(this.color, 0.35);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Icono
    ctx.save();
    ctx.translate(this.x, y);
    if (this.data.kind === 'weapon') {
      drawWeaponGlyph(ctx, this.data.weapon, 10, this.color);
    } else {
      this._drawIcon(ctx);
    }
    ctx.restore();

    // Etiqueta
    ctx.font = '700 11px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(3,5,14,0.9)';
    ctx.strokeText(this.short, this.x, y + 41);
    ctx.fillStyle = this.color;
    ctx.fillText(this.short, this.x, y + 41);
    ctx.restore();
  }

  _drawIcon(ctx) {
    const col = this.color;
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    switch (this.data.kind) {
      case 'shield': {
        shieldPath(ctx, 10.5);
        ctx.fill();
        ctx.strokeStyle = '#07101f';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-4.5, 0);
        ctx.lineTo(4.5, 0);
        ctx.moveTo(0, -4.5);
        ctx.lineTo(0, 4.5);
        ctx.stroke();
        break;
      }
      case 'emp': {
        drawWeaponGlyph(ctx, 'tesla', 10, col);
        break;
      }
      case 'retro': {
        drawWeaponGlyph(ctx, 'retro', 10, col);
        break;
      }
      case 'drone': {
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + Math.PI / 6;
          const px = Math.cos(a) * 8.5;
          const py = Math.sin(a) * 8.5;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-8, -3);
        ctx.lineTo(-14, 0);
        ctx.lineTo(-8, 3);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'overdrive': {
        ctx.lineWidth = 3.4;
        for (const ox of [-5, 3]) {
          ctx.beginPath();
          ctx.moveTo(ox - 3, -7);
          ctx.lineTo(ox + 5, 0);
          ctx.lineTo(ox - 3, 7);
          ctx.stroke();
        }
        break;
      }
      case 'timewarp': {
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -6);
        ctx.moveTo(0, 0);
        ctx.lineTo(4.5, 2.5);
        ctx.stroke();
        break;
      }
      case 'life': {
        shipSilhouette(ctx, 12);
        ctx.fill();
        break;
      }
      default:
        break;
    }
  }
}
