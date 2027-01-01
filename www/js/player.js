// ============================================================
//  Nave del jugador: HALCÓN-7 (movimiento, armas, escudo, EMP)
// ============================================================
import { W, H, MAX_SHIELD, START_SHIELD, MAX_EMP, WEAPONS, weaponStats, BUFF_DURATION, ROCKET, DRONE } from './config.js';
import { TAU, clamp, lerp, rand, chance, withAlpha } from './utils.js';
import { drawGlow } from './gfx.js';
import { PlayerBullet } from './projectiles.js';

// Posiciones de la formación de drones alrededor de la nave (máximo 10)
const DRONE_OFFSETS = [
  [-44, -38], [-44, 38], [-76, -20], [-76, 20], [-76, 0],
  [-104, -40], [-104, 40], [-104, 0], [-16, -52], [-16, 52],
];

export class Player {
  constructor(game, mode) {
    this.game = game;
    this.mode = mode;
    this.x = 230;
    this.y = H / 2;
    this.radius = 10; // hitbox justa (la silueta es más grande)
    this.alive = true;
    this.invuln = 2.4;
    this.vx = 0;
    this.vy = 0;
    this.ax = 0;
    this.ay = 0;
    this.roll = 0;
    this.speed = 455;

    this.weapon = 'nova';
    this.level = mode === 'practice' ? 3 : 1;
    // Complemento Retrodisparo: replica hacia atrás la salva del arma activa
    this.retro = mode === 'practice';

    this.maxShield = MAX_SHIELD;
    this.permanentShield = mode === 'practice';
    this.shield = mode === 'arcade' ? START_SHIELD : MAX_SHIELD;

    this.maxEmp = MAX_EMP;
    this.emp = mode === 'arcade' ? 1 : Infinity;
    this.empCd = 0;

    // Complementos lanzables a voluntad: cohetes y dron auxiliar
    this.rocketCd = 0;
    this.rocketMaxCd = mode === 'practice' ? ROCKET.cooldownPractice : ROCKET.cooldownArcade;
    this.droneCd = 0;
    this.droneMaxCd = mode === 'practice' ? DRONE.cooldownPractice : DRONE.cooldownArcade;
    this.droneT = 0;
    this.droneCount = DRONE.start;
    this.drones = [];

    this.fireCd = 0;
    this.dashCd = 0;
    this.dashMaxCd = mode === 'arcade' ? 2.2 : 1.1;
    this.dashTime = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.dashTrailT = 0;

    this.slow = 0;
    this.overdrive = 0;
    this.timewarp = 0;
    this.hitFlash = 0;
    this.shieldFlash = 0;
    this.respawnT = 0;
    this.t = 0;
    this.thrustT = 0;
  }

  get invulnerable() {
    return this.invuln > 0 || this.dashTime > 0;
  }

  update(dt, input, game) {
    this.t += dt;
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.shieldFlash = Math.max(0, this.shieldFlash - dt);
    this.empCd = Math.max(0, this.empCd - dt);
    this.rocketCd = Math.max(0, this.rocketCd - dt);
    this.droneCd = Math.max(0, this.droneCd - dt);

    if (!this.alive) {
      this.respawnT -= dt;
      if (this.respawnT <= 0) this.revive(game);
      return;
    }

    this.invuln = Math.max(0, this.invuln - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.overdrive = Math.max(0, this.overdrive - dt);
    this.timewarp = Math.max(0, this.timewarp - dt);
    this.slow = Math.max(0, this.slow - dt);

    const axis = input.axis();
    this.ax = axis.x;
    this.ay = axis.y;

    // Impulso (dash)
    if (input.consumeJust('dash') && this.dashTime <= 0 && this.dashCd <= 0) {
      this.startDash(game);
    }
    // Pulso EMP
    if (input.consumeJust('special')) {
      this.useEmp(game);
    }
    // Complementos lanzables a voluntad
    if (input.consumeJust('rocket')) {
      this.fireRockets(game);
    }
    if (input.consumeJust('drone')) {
      this.deployDrone(game);
    }

    if (this.dashTime > 0) {
      this.dashTime -= dt;
      const ds = 1250;
      this.x += this.dashDirX * ds * dt;
      this.y += this.dashDirY * ds * dt;
      this.dashTrailT -= dt;
      if (this.dashTrailT <= 0) {
        this.dashTrailT = 0.018;
        game.addParticle({
          x: this.x - this.dashDirX * 22 + rand(-6, 6), y: this.y - this.dashDirY * 22 + rand(-6, 6),
          vx: -this.dashDirX * rand(20, 90), vy: -this.dashDirY * rand(20, 90),
          life: rand(0.22, 0.42), size: rand(3, 6), color: chance(0.5) ? '#3ee8ff' : '#b388ff',
          kind: 'dot', glow: true, drag: 2,
        });
      }
    } else {
      const sp = this.speed * (this.slow > 0 ? 0.56 : 1) * (this.overdrive > 0 ? 1.06 : 1);
      const k = 1 - Math.exp(-dt * 22);
      this.vx = lerp(this.vx, this.ax * sp, k);
      this.vy = lerp(this.vy, this.ay * sp, k);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }

    this.x = clamp(this.x, 42, W - 48);
    this.y = clamp(this.y, 54, H - 36);
    this.roll = lerp(this.roll, this.ay * 0.26, 1 - Math.exp(-dt * 10));

    // Estela del motor
    this.thrustT -= dt;
    if (this.thrustT <= 0) {
      this.thrustT = 0.03;
      game.addParticle({
        x: this.x - 26 + rand(-3, 3), y: this.y + this.roll * 12 + rand(-3, 3),
        vx: -rand(70, 140) - Math.abs(this.vx) * 0.3, vy: rand(-16, 16) - this.vy * 0.15,
        life: rand(0.18, 0.36), size: rand(2, 4.2),
        color: this.overdrive > 0 ? (chance(0.5) ? '#ffb347' : '#ffe68a') : chance(0.5) ? '#3ee8ff' : '#9b6bff',
        kind: 'dot', glow: true, drag: 1.6,
      });
    }

    // Escuadrón de drones: cada dron sigue su posición y dispara solo al objetivo más cercano
    if (this.droneT > 0) {
      this.droneT -= dt;
      if (this.droneT <= 0) {
        for (const d of this.drones) game.ring(d.x, d.y, 8, 52, DRONE.color, 0.3, 2);
        this.drones = [];
      } else {
        const kd = 1 - Math.exp(-dt * 9);
        for (let i = 0; i < this.drones.length; i++) {
          const d = this.drones[i];
          const off = DRONE_OFFSETS[i % DRONE_OFFSETS.length];
          const tx = clamp(this.x + off[0], 18, W - 18);
          const ty = clamp(this.y + off[1] + Math.sin(this.t * 3.2 + i * 1.1) * 7, 18, H - 18);
          d.x = lerp(d.x, tx, kd);
          d.y = lerp(d.y, ty, kd);
          d.fireCd -= dt;
          if (d.fireCd <= 0) {
            const tgt = game.findNearestTarget(d.x, d.y, DRONE.range);
            if (tgt) {
              const a = Math.atan2(tgt.y - d.y, tgt.x - d.x);
              const vx = Math.cos(a) * DRONE.speed;
              const vy = Math.sin(a) * DRONE.speed;
              game.bullets.push(new PlayerBullet('drone', d.x, d.y, vx, vy, {
                r: 5, dmg: DRONE.damage, color: DRONE.color, life: 0.85,
              }));
              game.addParticle({
                x: d.x, y: d.y, vx: vx * 0.08, vy: vy * 0.08,
                life: 0.12, size: 4, color: '#d6ffe8', kind: 'dot', glow: true, drag: 3,
              });
              game.audio.play('droneShot');
              d.fireCd = DRONE.fireCd * (this.overdrive > 0 ? 0.7 : 1) * (this.slow > 0 ? 1.5 : 1);
            } else {
              d.fireCd = 0.1;
            }
          }
        }
      }
    }

    // Disparo
    const rate = (this.slow > 0 ? 0.58 : 1) * (this.overdrive > 0 ? 1.75 : 1);
    this.fireCd -= dt * rate;
    const firing = game.settings.autoFire || input.fireHeld();
    if (firing && this.fireCd <= 0) this.fire(game);
  }

  startDash(game) {
    let dx = this.ax;
    let dy = this.ay;
    const m = Math.hypot(dx, dy);
    if (m < 0.25) {
      dx = 1;
      dy = 0;
    } else {
      dx /= m;
      dy /= m;
    }
    this.dashDirX = dx;
    this.dashDirY = dy;
    this.dashTime = 0.17;
    this.dashCd = this.dashMaxCd;
    this.dashTrailT = 0;
    game.audio.play('dash');
    game.floatingText(this.x, this.y - 36, '¡IMPULSO!', '#8ff4ff', 15);
  }

  useEmp(game) {
    if (!this.alive || this.empCd > 0) return false;
    if (this.mode === 'arcade') {
      if (this.emp <= 0) {
        game.audio.play('deny');
        game.floatingText(this.x, this.y - 36, 'SIN EMP', '#ff9a9a', 15);
        return false;
      }
      this.emp--;
    }
    this.empCd = this.mode === 'practice' ? 1.0 : 0.6;
    game.empBlast(this);
    return true;
  }

  // Salva de cohetes de área hacia delante, disponible cuando la recarga está lista
  fireRockets(game) {
    if (!this.alive) return false;
    if (this.rocketCd > 0) {
      game.audio.play('deny');
      return false;
    }
    this.rocketCd = this.rocketMaxCd;
    const n = ROCKET.count;
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : (i / (n - 1) - 0.5) * 0.26;
      const yy = this.y + (i - (n - 1) / 2) * 16;
      game.bullets.push(new PlayerBullet('rocket', this.x + 30, yy, Math.cos(off) * ROCKET.speed, Math.sin(off) * ROCKET.speed, {
        r: 9, dmg: ROCKET.damage, splash: ROCKET.splash, splashRadius: ROCKET.splashRadius,
        color: ROCKET.color, life: 1.8, homing: true, speed: ROCKET.speed, maxSpeed: ROCKET.maxSpeed, accel: 900, turn: 1.5,
      }));
    }
    game.addParticle({
      x: this.x + 34, y: this.y, vx: rand(120, 240), vy: rand(-50, 50),
      life: 0.16, size: 8, color: '#ffb08a', kind: 'dot', glow: true, drag: 3,
    });
    game.shake(4, 0.14);
    game.audio.play('shoot_rocket');
    return true;
  }

  // Añade un dron al escuadrón (máximo DRONE.max)
  addDrone() {
    if (this.droneCount >= DRONE.max) return false;
    this.droneCount++;
    return true;
  }

  // Despliega el escuadrón de drones, que escolta y dispara durante unos segundos
  deployDrone(game) {
    if (!this.alive) return false;
    if (this.droneCd > 0) {
      game.audio.play('deny');
      return false;
    }
    this.droneCd = this.droneMaxCd;
    this.droneT = DRONE.duration;
    const n = this.droneCount;
    this.drones = [];
    for (let i = 0; i < n; i++) {
      const off = DRONE_OFFSETS[i % DRONE_OFFSETS.length];
      this.drones.push({
        x: clamp(this.x + off[0], 18, W - 18),
        y: clamp(this.y + off[1], 18, H - 18),
        fireCd: 0.18 + i * 0.035,
      });
    }
    game.ring(this.x, this.y, 10, 76, DRONE.color, 0.32, 3);
    const msg = n > 1 ? `¡${n} DRONES DESPLEGADOS!` : '¡DRON DESPLEGADO!';
    game.floatingText(this.x, this.y - 48, msg, DRONE.color, 16);
    game.audio.play('drone');
    return true;
  }

  // Devuelve true si el golpe ha sido absorbido
  takeHit(amount, sx, sy, game) {
    if (!this.alive || this.invuln > 0 || this.dashTime > 0) return false;
    game.breakCombo();
    this.hitFlash = 0.35;
    this.shieldFlash = 0.5;
    this.invuln = this.mode === 'practice' ? 0.9 : 1.2;
    game.shake(12, 0.34);
    game.audio.play('shieldHit');
    game.addExplosion(sx ?? this.x + 20, sy ?? this.y, 18, '#4fe9ff', 0.6);

    if (this.mode === 'practice') {
      this.shield = this.maxShield;
      game.floatingText(this.x, this.y - 38, 'ESCUDO PERMANENTE', '#8ff4ff', 15);
      return true;
    }

    this.shield -= amount;
    if (this.shield <= 0) {
      this.shield = 0;
      this.destroy(game);
      return true;
    }
    game.floatingText(this.x, this.y - 38, `-${amount} ESCUDO`, '#8ff4ff', 16);
    return true;
  }

  destroy(game) {
    this.alive = false;
    this.shield = 0;
    this.dashTime = 0;
    this.dashCd = 0;
    this.fireCd = 0;
    if (this.droneT > 0) {
      for (const d of this.drones) game.addExplosion(d.x, d.y, 12, DRONE.color, 0.5);
      this.droneT = 0;
    }
    this.drones = [];
    this.respawnT = this.mode === 'practice' ? 1.0 : 1.5;
    this.vx = 0;
    this.vy = 0;
    game.onPlayerDestroyed(this);
  }

  revive(game) {
    this.alive = true;
    this.x = 230;
    this.y = H / 2;
    this.vx = 0;
    this.vy = 0;
    this.slow = 0;
    this.overdrive = 0;
    this.timewarp = 0;
    this.shield = this.mode === 'arcade' ? START_SHIELD : this.maxShield;
    this.invuln = this.mode === 'practice' ? 2.0 : 2.6;
    this.fireCd = 0.35;
    if (this.mode === 'arcade') {
      this.weapon = 'nova';
      this.level = 1;
      this.retro = false;
      this.rocketCd = 0;
      this.droneCd = 0;
      this.droneT = 0;
      this.droneCount = DRONE.start;
      this.drones = [];
    }
    // Limpia proyectiles cercanos al reaparacer
    for (const b of game.enemyBullets) {
      if (!b.dead && b.kind !== 'mine' && Math.hypot(b.x - this.x, b.y - this.y) < 250) b.dead = true;
    }
    game.ring(this.x, this.y, 20, 190, '#3ee8ff', 0.45, 4);
    game.audio.play('shieldUp');
    game.onPlayerRevived();
  }

  applySlow(t) {
    if (this.slow < t) this.slow = t;
  }

  // Cambia de arma. Devuelve 'new' | 'level' | 'max'
  setWeapon(id, mode = 'pickup') {
    if (!WEAPONS[id]) return 'new';
    if (mode === 'practice') {
      this.weapon = id;
      this.level = 3;
      return 'practice';
    }
    if (this.weapon === id) {
      if (this.level < 3) {
        this.level++;
        return 'level';
      }
      return 'max';
    }
    this.weapon = id;
    this.level = 1;
    return 'new';
  }

  addShield(n) {
    if (this.permanentShield) return 0;
    const before = this.shield;
    this.shield = Math.min(this.maxShield, this.shield + n);
    return this.shield - before;
  }

  addEmp() {
    if (this.mode !== 'arcade') return true;
    if (this.emp >= this.maxEmp) return false;
    this.emp++;
    return true;
  }

  fire(game) {
    const stats = weaponStats(this.weapon, this.level);
    // Con Retrodisparo se replica la misma salva espejada hacia atrás
    const dirs = this.retro ? [1, -1] : [1];
    let fired = false;
    for (const dir of dirs) {
      if (this.fireSalvo(game, stats, dir)) fired = true;
    }
    if (!fired) {
      this.fireCd = 0.06;
      return;
    }
    this.fireCd = stats.cd;
    game.audio.play(this.weapon === 'enjambre' ? 'shoot_missile' : `shoot_${this.weapon}`);
  }


  // Dispara una salva del arma activa hacia delante (dir = 1) o hacia atrás (dir = -1)
  fireSalvo(game, stats, dir) {
    const my = this.y;
    const mx = this.x + 34 * dir;

    switch (this.weapon) {
      case 'nova': {
        const n = stats.count;
        for (let i = 0; i < n; i++) {
          const off = n === 1 ? 0 : (i / (n - 1) - 0.5) * stats.spread;
          const vy = Math.sin(off) * stats.speed;
          const vx = dir * Math.cos(off) * stats.speed;
          game.bullets.push(new PlayerBullet('bolt', mx, my + off * 52, vx, vy, {
            r: 6, dmg: stats.damage, color: '#3ee8ff', life: 1.5,
          }));
        }
        game.addParticle({ x: mx, y: my, vx: dir * rand(80, 190), vy: rand(-40, 40), life: 0.12, size: 4, color: '#bff6ff', kind: 'dot', glow: true, drag: 3 });
        return true;
      }
      case 'prisma': {
        game.bullets.push(new PlayerBullet('prism', mx, my, dir * stats.speed, 0, {
          r: 10, dmg: stats.damage, pierce: stats.pierce, color: '#b388ff', life: 0.95,
        }));
        game.addParticle({ x: mx + 6 * dir, y: my, vx: dir * rand(120, 260), vy: rand(-30, 30), life: 0.14, size: 5, color: '#d9c8ff', kind: 'dot', glow: true, drag: 3 });
        return true;
      }
      case 'enjambre': {
        const n = stats.count;
        for (let i = 0; i < n; i++) {
          const off = i - (n - 1) / 2;
          const a = off * 0.24;
          game.bullets.push(new PlayerBullet('missile', mx, my + off * 10, dir * Math.cos(a) * stats.speed, Math.sin(a) * stats.speed, {
            r: 7, dmg: stats.damage, splash: stats.splash, splashRadius: stats.splashRadius,
            color: '#ffb347', life: 2.4, homing: true, speed: stats.speed, maxSpeed: 1150, accel: 1150, turn: 4.4,
          }));
        }
        return true;
      }
      case 'tesla': {
        const ox = this.x + 22 * dir;
        const first = game.findNearestTarget(ox, my, stats.range);
        if (!first) return false;
        let dmg = stats.damage;
        const hit = new Set();
        const hops = [];
        hit.add(first);
        first.takeDamage(dmg, game, first.x, first.y);
        hops.push({ x: first.x, y: first.y });
        let last = first;
        for (let k = 0; k < stats.chain; k++) {
          dmg *= stats.decay;
          const next = game.findNearestTarget(last.x, last.y, stats.chainRange, hit);
          if (!next) break;
          hit.add(next);
          next.takeDamage(dmg, game, next.x, next.y);
          hops.push({ x: next.x, y: next.y });
          last = next;
        }
        game.beams.push({ ox: ox + 6 * dir, oy: my, hops, life: 0.1, maxLife: 0.1, color: '#b6ff7a' });
        return true;
      }
      case 'fusion': {
        game.bullets.push(new PlayerBullet('fusion', mx + 6 * dir, my, dir * stats.speed, 0, {
          r: 13, dmg: stats.damage, splash: stats.splash, splashRadius: stats.splashRadius,
          color: '#ff5fa2', life: 1.35,
        }));
        game.addParticle({ x: mx + 8 * dir, y: my, vx: -dir * rand(70, 140), vy: rand(-40, 40), life: 0.22, size: 7, color: '#ff9ad2', kind: 'dot', glow: true, drag: 2 });
        return true;
      }
      case 'riel': {
        game.bullets.push(new PlayerBullet('slug', mx + 8 * dir, my, dir * stats.speed, 0, {
          r: 9, dmg: stats.damage, pierce: stats.pierce, color: '#ffd75e', life: 0.9,
        }));
        game.addParticle({ x: mx + 10 * dir, y: my, vx: -dir * rand(140, 280), vy: rand(-30, 30), life: 0.16, size: 6, color: '#fff3b0', kind: 'dot', glow: true, drag: 3 });
        return true;
      }
      case 'metralla': {
        const n = stats.count;
        for (let i = 0; i < n; i++) {
          const off = n === 1 ? 0 : (i / (n - 1) - 0.5) * stats.spread;
          const vy = Math.sin(off) * stats.speed;
          const vx = dir * Math.cos(off) * stats.speed;
          game.bullets.push(new PlayerBullet('pellet', mx, my + off * 24, vx, vy, {
            r: 4, dmg: stats.damage, color: '#ff6f61', life: 0.42,
          }));
        }
        game.addParticle({ x: mx, y: my, vx: dir * rand(100, 220), vy: rand(-60, 60), life: 0.12, size: 6, color: '#ffb3a0', kind: 'dot', glow: true, drag: 3 });
        return true;
      }
      default:
        return false;
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    const blink = this.invuln > 0 && this.dashTime <= 0 && this.roll === this.roll && Math.floor(this.t * 18) % 2 === 0;
    const xt = this.x;
    const yt = this.y;

    if (this.dashTime > 0) {
      drawGlow(ctx, xt - this.dashDirX * 30, yt - this.dashDirY * 30, 52, '#3ee8ff', 0.75);
    }

    ctx.save();
    ctx.translate(xt, yt);
    ctx.rotate(this.roll);
    if (!blink) {
      drawGlow(ctx, -4, 0, 64, this.overdrive > 0 ? '#ffb347' : '#3ee8ff', 0.34 + (this.overdrive > 0 ? 0.22 : 0));

      // Llama del motor
      const fl = 24 + Math.sin(this.t * 44) * 5 + (this.dashTime > 0 ? 28 : 0) + (this.overdrive > 0 ? 10 : 0);
      const fg = ctx.createLinearGradient(-22, 0, -24 - fl, 0);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.35, this.overdrive > 0 ? '#ffd75e' : '#3ee8ff');
      fg.addColorStop(1, 'rgba(155,107,255,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-22, -7);
      ctx.lineTo(-24 - fl, 0);
      ctx.lineTo(-22, 7);
      ctx.closePath();
      ctx.fill();

      // Alas / estabilizadores
      const wg = ctx.createLinearGradient(-26, -18, 4, 18);
      wg.addColorStop(0, '#26407a');
      wg.addColorStop(1, '#1a2a55');
      ctx.fillStyle = wg;
      ctx.strokeStyle = 'rgba(160,235,255,0.8)';
      ctx.lineWidth = 1.6;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-2, s * 7);
        ctx.lineTo(-13, s * 21);
        ctx.lineTo(-27, s * 21);
        ctx.lineTo(-22, s * 7);
        ctx.lineTo(-10, s * 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Franjas magenta en las alas
      ctx.strokeStyle = '#ff3fd8';
      ctx.lineWidth = 2.4;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-22, s * 18);
        ctx.lineTo(-12, s * 18);
        ctx.stroke();
      }

      // Casco principal
      const hg = ctx.createLinearGradient(-24, 0, 38, 0);
      hg.addColorStop(0, '#1b4f93');
      hg.addColorStop(0.45, '#3ee8ff');
      hg.addColorStop(0.8, '#d9fbff');
      hg.addColorStop(1, '#ffffff');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(38, 0);
      ctx.lineTo(14, -6);
      ctx.lineTo(0, -8);
      ctx.lineTo(-10, -11);
      ctx.lineTo(-24, -10);
      ctx.lineTo(-21, -4);
      ctx.lineTo(-21, 4);
      ctx.lineTo(-24, 10);
      ctx.lineTo(-10, 11);
      ctx.lineTo(0, 8);
      ctx.lineTo(14, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(220,250,255,0.9)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Cabina
      ctx.fillStyle = '#081a33';
      ctx.beginPath();
      ctx.ellipse(6, 0, 10, 4.2, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(190,245,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(4, -1.2, 5, 1.6, 0, 0, TAU);
      ctx.fill();

      // Detalle central
      ctx.fillStyle = '#ff3fd8';
      ctx.fillRect(-14, -1.6, 9, 3.2);
      // Toberas
      ctx.fillStyle = '#c9f6ff';
      ctx.beginPath();
      ctx.arc(-23, -7, 2.2, 0, TAU);
      ctx.arc(-23, 7, 2.2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    if (this.droneT > 0) {
      for (let i = 0; i < this.drones.length; i++) this.drawDrone(ctx, this.drones[i], i);
    }

    // Anillo de escudo (celdas)
    if (this.shield > 0 || this.permanentShield) {
      const flash = this.shieldFlash > 0 ? this.shieldFlash * 1.6 : 0;
      const cells = this.maxShield;
      const col = this.slow > 0 ? '#8fe6ff' : '#7ff2ff';
      ctx.save();
      ctx.translate(xt, yt);
      ctx.globalCompositeOperation = 'lighter';
      drawGlow(ctx, 0, 0, 60, col, 0.14 + 0.06 * Math.sin(this.t * 4) + flash * 0.5);
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.4;
      for (let i = 0; i < cells; i++) {
        const a0 = -Math.PI / 2 + (i / cells) * TAU + 0.11;
        const a1 = a0 + TAU / cells - 0.22;
        if (i < this.shield) {
          ctx.strokeStyle = withAlpha(flash > 0 ? '#ffffff' : col, 0.62 + 0.22 * Math.sin(this.t * 5 + i * 1.3));
        } else {
          ctx.strokeStyle = 'rgba(110,150,180,0.16)';
        }
        ctx.beginPath();
        ctx.arc(0, 0, 47, a0, a1);
        ctx.stroke();
      }
      // Destello de impacto
      if (flash > 0) {
        ctx.strokeStyle = withAlpha('#ffffff', Math.min(0.85, flash));
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 47, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.hitFlash > 0) {
      drawGlow(ctx, xt, yt, 70, '#ffffff', Math.min(0.7, this.hitFlash * 1.8));
    }
  }

  drawDrone(ctx, drone, index = 0) {
    const x = drone.x;
    const y = drone.y;
    const blink = this.droneT < 1.5 && Math.floor(this.t * 16 + index * 0.5) % 2 === 0;
    if (blink) return;
    drawGlow(ctx, x, y, 28, DRONE.color, 0.55 + 0.12 * Math.sin(this.t * 6 + index));
    ctx.save();
    ctx.translate(x, y);
    // Pequeño casco hexagonal
    ctx.fillStyle = '#0a2a24';
    ctx.strokeStyle = '#c9ffe0';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + Math.PI / 6;
      const px = Math.cos(a) * 9;
      const py = Math.sin(a) * 9;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Núcleo y tobera
    ctx.fillStyle = DRONE.color;
    ctx.beginPath();
    ctx.arc(0, 0, 3.4 + Math.sin(this.t * 9) * 0.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#eafff3';
    ctx.beginPath();
    ctx.arc(-0.8, -0.8, 1.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = withAlpha(DRONE.color, 0.7);
    ctx.beginPath();
    ctx.moveTo(-8, -3);
    ctx.lineTo(-16 - Math.sin(this.t * 30) * 3, 0);
    ctx.lineTo(-8, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
