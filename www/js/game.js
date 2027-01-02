// ============================================================
//  VANGUARDIA NEBULAR · Núcleo del juego
// ============================================================
import {
  W, H, ARCADE_LIVES, MAX_SHIELD, START_SHIELD, MAX_EMP, EXTRA_LIFE_EVERY, PRACTICE_MAX_SECTOR,
  WEAPON_ORDER, WEAPONS, PICKUPS, BUFF_DURATION, BOSSES, ENEMIES, ASTEROIDS, DRONE,
  sectorTag, enemyHpScale, enemyBulletSpeed,
} from './config.js';
import {
  TAU, clamp, lerp, rand, chance, pick, weightedPick, fmt, pad2, withAlpha, loadJSON, saveJSON,
} from './utils.js';
import { drawGlow, glowSprite, boltPath } from './gfx.js';
import { Background } from './background.js';
import { Player } from './player.js';
import { Enemy } from './enemies.js';
import { Asteroid } from './asteroids.js';
import { Boss } from './boss.js';
import { Pickup, EnemyBullet } from './projectiles.js';
import { Director } from './waves.js';

export const SETTINGS_KEY = 'vn_settings_v1';
export const SCORES_KEY = 'vn_scores_v1';

const fmtMult = (m) => (Math.round(m * 100) / 100).toString().replace('.', ',');

export class Game {
  constructor(canvas, ui, input, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ui = ui;
    this.input = input;
    this.audio = audio;

    this.dpr = 1;
    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.bg = new Background();
    this.isTouchDevice =
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      (navigator.maxTouchPoints || 0) > 0;

    // Ajustes y récords
    const saved = loadJSON(SETTINGS_KEY, {}) || {};
    this.settings = Object.assign(
      { music: true, sfx: true, autoFire: this.isTouchDevice, practiceSector: 1, practiceWeapon: 'nova' },
      saved
    );
    if (!WEAPON_ORDER.includes(this.settings.practiceWeapon)) this.settings.practiceWeapon = 'nova';
    this.settings.practiceSector = clamp(this.settings.practiceSector | 0, 1, PRACTICE_MAX_SECTOR);
    const sc = Object.assign({ arcade: 0, practice: 0 }, loadJSON(SCORES_KEY, {}) || {});
    this.scores = { arcade: Number(sc.arcade) || 0, practice: Number(sc.practice) || 0 };
    this.audio.musicOn = !!this.settings.music;
    this.audio.sfxOn = !!this.settings.sfx;

    // Estado general
    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
    this.mode = 'arcade';
    this.time = 0; // tiempo visual (no se detiene en pausa si no se actualiza)
    this.realTime = 0;

    // Entidades
    this.player = null;
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.asteroids = [];
    this.pickups = [];
    this.particles = [];
    this.rings = [];
    this.floats = [];
    this.beams = [];
    this.ambient = [];
    this.boss = null;
    this.director = null;

    // Progreso de la partida
    this.score = 0;
    this.lives = ARCADE_LIVES;
    this.wave = 1;
    this.startSector = 1;
    this.kills = 0;
    this.runTime = 0;
    this.combo = 0;
    this.comboT = 0;
    this.comboMax = 0;
    this.comboMult = 1;
    this.comboMultMax = 1;
    this.sectorState = 'active';
    this.interT = 0;
    this.pendingBoss = null;
    this.bossDeathT = -1;
    this.nextLifeAt = EXTRA_LIFE_EVERY;
    this.scoreCommitted = false;
    this.runOpts = {};

    // Efectos
    this.shakeMag = 0;
    this.flashA = 0;
    this.flashCol = '#ffffff';
    this.slowmoT = 0;
    this.ambientSpawnT = 0.5;
    this.ambientSpawnInit = false;

    this.lastFrame = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  resize() {
    // En pantallas pequeñas o táctiles basta con 1.5: ahorra ~44 % de píxeles
    // por frame frente a dpr 2 sin pérdida apreciable en un móvil.
    const small =
      window.innerWidth < 900 ||
      window.innerHeight < 560 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    this.dpr = Math.min(small ? 1.5 : 2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(W * this.dpr);
    this.canvas.height = Math.round(H * this.dpr);
  }

  saveSettings() {
    saveJSON(SETTINGS_KEY, this.settings);
  }

  applySettings() {
    this.audio.setMusic(this.settings.music);
    this.audio.setSfx(this.settings.sfx);
    this.saveSettings();
  }

  // ------------------------------------------------------------
  //  Ciclo principal
  // ------------------------------------------------------------
  loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.realTime += dt;

    if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else if (this.state === 'menu' || this.state === 'gameover') {
      this.updateAmbient(dt);
    }

    this.input.endFrame();
    this.render();
    requestAnimationFrame(this.loop);
  }

  // ------------------------------------------------------------
  //  Control de partida
  // ------------------------------------------------------------
  start(mode, opts = {}) {
    this.mode = mode === 'practice' ? 'practice' : 'arcade';
    this.audio.init();
    this.audio.resume();

    this.runOpts = { ...opts };
    this.startSector = this.mode === 'practice' ? clamp(opts.startSector || 1, 1, PRACTICE_MAX_SECTOR) : 1;

    this.player = new Player(this, this.mode);
    if (this.mode === 'practice') {
      const wid = WEAPON_ORDER.includes(opts.weapon) ? opts.weapon : this.settings.practiceWeapon;
      this.player.setWeapon(WEAPON_ORDER.includes(wid) ? wid : 'nova', 'practice');
    }

    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.asteroids = [];
    this.pickups = [];
    this.particles = [];
    this.rings = [];
    this.floats = [];
    this.beams = [];
    this.ambient = [];
    this.boss = null;
    this.director = null;
    this.pendingBoss = null;
    this.bossDeathT = -1;

    this.score = 0;
    this.lives = this.mode === 'arcade' ? ARCADE_LIVES : Infinity;
    this.wave = this.startSector;
    this.kills = 0;
    this.runTime = 0;
    this.combo = 0;
    this.comboT = 0;
    this.comboMax = 0;
    this.comboMult = 1;
    this.comboMultMax = 1;
    this.sectorState = 'active';
    this.interT = 0;
    this.nextLifeAt = EXTRA_LIFE_EVERY;
    this.scoreCommitted = false;
    this.shakeMag = 0;
    this.flashA = 0;
    this.slowmoT = 0;

    this.state = 'playing';
    this.input.setEnabled(true);
    this.audio.setMood('game');
    this.beginSector(this.startSector);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.setEnabled(false);
    this.input.resetState();
    this.audio.setMood('menu');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.input.setEnabled(true);
    this.lastFrame = performance.now();
    this.audio.setMood(this.boss ? 'boss' : 'game');
  }

  commitScore() {
    if (this.scoreCommitted) return this.lastRecord || false;
    this.scoreCommitted = true;
    const s = Math.floor(this.score);
    const best = this.scores[this.mode] || 0;
    const isRecord = s > best;
    if (isRecord) {
      this.scores[this.mode] = s;
      saveJSON(SCORES_KEY, this.scores);
    }
    this.lastRecord = isRecord;
    return isRecord;
  }

  buildResult(title, kicker) {
    return {
      mode: this.mode,
      title,
      kicker,
      score: Math.floor(this.score),
      isRecord: !!this.lastRecord,
      record: this.scores[this.mode] || 0,
      sector: this.wave,
      kills: this.kills,
      time: this.runTime,
      bestCombo: this.comboMultMax,
      weapon: this.player ? this.player.weapon : 'nova',
    };
  }

  gameOver() {
    if (this.state !== 'playing') return;
    this.state = 'gameover';
    this.input.setEnabled(false);
    this.audio.setMood('menu');
    this.audio.play('gameOver');
    this.input.releaseAllButtons();
    const isRecord = this.commitScore();
    const data = this.buildResult('NAVE DESTRUIDA', 'ARCADE · FIN DE LA PARTIDA');
    data.isRecord = isRecord;
    data.died = true;
    this.ui.showResults(data);
  }

  finishPractice() {
    if (this.state !== 'playing' && this.state !== 'paused') return;
    this.state = 'gameover';
    this.input.setEnabled(false);
    this.audio.setMood('menu');
    this.audio.play('sectorClear');
    this.input.releaseAllButtons();
    const isRecord = this.commitScore();
    const data = this.buildResult('PRÁCTICA COMPLETADA', 'PRÁCTICA · SESIÓN DE ENTRENAMIENTO');
    data.isRecord = isRecord;
    data.died = false;
    this.ui.showResults(data);
  }

  exitToMenu() {
    const wasRunning = this.state === 'playing' || this.state === 'paused';
    if (wasRunning) this.commitScore();
    this.state = 'menu';
    this.input.setEnabled(false);
    this.input.resetState();
    this.player = null;
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.asteroids = [];
    this.pickups = [];
    this.particles = [];
    this.rings = [];
    this.floats = [];
    this.beams = [];
    this.boss = null;
    this.director = null;
    this.pendingBoss = null;
    this.shakeMag = 0;
    this.flashA = 0;
    this.slowmoT = 0;
    this.audio.setMood('menu');
    this.ui.showMenu();
  }

  selectWeapon(id, silent = false) {
    if (this.mode !== 'practice' || this.state !== 'playing' || !this.player || !this.player.alive) return;
    if (!WEAPONS[id]) return;
    this.player.setWeapon(id, 'practice');
    this.settings.practiceWeapon = id;
    this.saveSettings();
    if (!silent) this.audio.play('ui');
    this.floatingText(this.player.x, this.player.y - 46, WEAPONS[id].name.toUpperCase(), WEAPONS[id].color, 18);
  }

  // ------------------------------------------------------------
  //  Sectores y oleadas
  // ------------------------------------------------------------
  beginSector(n) {
    this.wave = n;
    this.sectorState = 'active';
    this.interT = 0;
    this.director = null;
    this.pendingBoss = null;
    this.audio.setMood('game');

    if (n % 5 === 0) {
      const index = Math.floor(n / 5);
      const kind = index % 2 === 1 ? 'hidra' : 'golem';
      const def = BOSSES[kind];
      this.pendingBoss = { kind, index, t: 2.2 };
      this.ui.banner('¡ALERTA DE JEFE!', `${def.name} · ${def.title}`, 'danger');
      this.audio.play('bossAlarm');
    } else {
      this.director = new Director(n, this.mode);
      this.ui.banner(`SECTOR ${pad2(n)}`, sectorTag(n), 'sector');
      this.audio.play('sectorStart');
    }
  }

  applySpawn(ev) {
    if (ev.type === 'enemy') {
      if (this.enemies.length < 20) this.spawnEnemy(ev.kind, ev.y, ev.opts || {});
    } else if (ev.type === 'asteroid') {
      if (this.asteroids.length < 48) this.spawnAsteroid(ev.kind, ev.size, ev.y, ev.opts || {});
    }
  }

  spawnEnemy(kind, y, opts = {}) {
    const def = ENEMIES[kind];
    if (!def) return null;
    const scale = enemyHpScale(this.wave, this.mode) * (opts.hpMul ?? 1);
    const x = opts.x ?? W + def.radius + 40;
    const yy = clamp(y ?? H / 2, 80, H - 80);
    const e = new Enemy(kind, x, yy, opts, scale, this.wave, this.mode);
    this.enemies.push(e);
    return e;
  }

  spawnAsteroid(kind, size = null, y = null, opts = {}) {
    const def = ASTEROIDS[kind];
    if (!def) return null;
    const s = size == null ? def.maxSize : clamp(size | 0, 0, def.maxSize);
    const r = def.radius[s];
    const x = opts.x ?? W + r + 30 + (opts.offset ?? rand(10, 70));
    const yy = clamp(y ?? rand(110, H - 110), 80, H - 80);
    const spd = this.asteroidSpeedMul();
    let vx = opts.vx;
    let vy = opts.vy;
    if (vx == null) {
      const base = {
        rock: rand(95, 185) * (1.15 - 0.1 * s),
        magma: rand(82, 132),
        cryo: rand(82, 132),
        basalt: rand(52, 84),
        comet: rand(370, 530),
        gold: rand(170, 235),
      }[kind] || 120;
      vx = -base * spd;
    }
    if (vy == null) {
      vy = (kind === 'comet' ? rand(-75, 75) : rand(-44, 44)) * spd + (opts.vyBias ?? 0);
    }
    const a = new Asteroid(kind, s, x, yy, vx, vy, { hpMul: opts.hpMul ?? this.asteroidHpMul() });
    this.asteroids.push(a);
    return a;
  }

  spawnAsteroidAt(kind, size, x, y, vx, vy, hpMul) {
    const def = ASTEROIDS[kind];
    if (!def) return null;
    const s = clamp(size | 0, 0, def.maxSize);
    const a = new Asteroid(kind, s, x, y, vx, vy, { hpMul: hpMul ?? this.asteroidHpMul() });
    this.asteroids.push(a);
    return a;
  }

  spawnEnemyBullet(kind, x, y, vx, vy, opts = {}) {
    if (this.enemyBullets.length > 360) return null;
    const b = new EnemyBullet(kind, x, y, vx, vy, opts);
    this.enemyBullets.push(b);
    return b;
  }

  asteroidHpMul() {
    const per = this.mode === 'practice' ? 0.04 : 0.06;
    return clamp(1 + (this.wave - 1) * per, 1, 2.4);
  }

  asteroidSpeedMul() {
    const per = this.mode === 'practice' ? 0.008 : 0.014;
    return clamp(1 + (this.wave - 1) * per, 1, 1.5);
  }

  bulletSpeedScale() {
    return enemyBulletSpeed(this.wave, this.mode);
  }

  worldScale() {
    let s = 1;
    if (this.player && this.player.alive && this.player.timewarp > 0) s *= 0.42;
    if (this.slowmoT > 0) s *= 0.4;
    return s;
  }

  // ------------------------------------------------------------
  //  Actualización de la partida
  // ------------------------------------------------------------
  updatePlaying(dt) {
    const p = this.player;
    this.time += dt;
    this.runTime += dt;
    this.slowmoT = Math.max(0, this.slowmoT - dt);
    const wdt = dt * this.worldScale();

    if (this.mode === 'practice') {
      for (let i = 0; i < WEAPON_ORDER.length; i++) {
        if (this.input.consumeJust('weapon' + i)) this.selectWeapon(WEAPON_ORDER[i], true);
      }
    }

    p.update(dt, this.input, this);
    this.bg.update(dt, 0.9);

    if (this.pendingBoss) {
      this.pendingBoss.t -= dt;
      if (this.pendingBoss.t <= 0) {
        const { kind, index } = this.pendingBoss;
        this.boss = new Boss(kind, index, this.wave);
        this.bossDeathT = -1;
        this.pendingBoss = null;
        this.audio.setMood('boss');
      }
    }
    if (this.director) this.director.update(dt, this);
    if (this.boss) this.boss.update(wdt, this);

    for (const b of this.bullets) b.update(dt, this);
    for (const b of this.enemyBullets) b.update(wdt, this);
    for (const e of this.enemies) e.update(wdt, this);
    for (const a of this.asteroids) a.update(wdt, this);
    for (const pk of this.pickups) pk.update(dt, this);

    this.collide(dt);
    this.updateFx(dt);
    this.updateCombo(dt);

    // Limpieza
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemyBullets = this.enemyBullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.asteroids = this.asteroids.filter((a) => !a.dead);
    this.pickups = this.pickups.filter((x) => !x.dead);
    this.beams = this.beams.filter((b) => (b.life -= dt) > 0);

    if (this.state === 'playing') this.updateSector(dt);

    this.shakeMag *= Math.exp(-dt * 7);
    if (this.shakeMag < 0.05) this.shakeMag = 0;
    this.flashA = Math.max(0, this.flashA - dt * 2.2);
    this.ui.updateHud(this);
  }

  updateAmbient(dt) {
    this.bg.update(dt, this.state === 'menu' ? 0.8 : 0.5);
    this.updateFx(dt);
    this.shakeMag *= Math.exp(-dt * 7);
    if (this.shakeMag < 0.05) this.shakeMag = 0;
    this.flashA = Math.max(0, this.flashA - dt * 2.2);

    if (!this.ambientSpawnInit) {
      this.ambientSpawnInit = true;
      // Rocas iniciales para que el menú no esté vacío
      for (let i = 0; i < 4; i++) {
        const kind = i === 3 ? 'gold' : i === 2 ? 'cryo' : 'rock';
        const def = ASTEROIDS[kind];
        const size = kind === 'rock' ? (i === 0 ? 2 : 1) : 0;
        const r = def.radius[size];
        const a = new Asteroid(kind, size, W * (0.35 + i * 0.22), rand(120, H - 120), -rand(22, 46), rand(-18, 18), { hpMul: 1 });
        a.ambient = true;
        this.ambient.push(a);
      }
    }

    this.ambientSpawnT -= dt;
    if (this.ambientSpawnT <= 0) {
      this.ambientSpawnT = rand(1.1, 2.4);
      if (this.ambient.length < 9) {
        const kind = pick(['rock', 'rock', 'rock', 'comet', 'cryo', 'magma', 'rock', 'gold']);
        const def = ASTEROIDS[kind];
        const size = kind === 'rock' ? (chance(0.5) ? 2 : 1) : 0;
        const r = def.radius[size];
        const a = new Asteroid(kind, size, W + r + 30, rand(90, H - 90), -(kind === 'comet' ? rand(170, 260) : rand(42, 92)), rand(-24, 24), { hpMul: 1 });
        a.ambient = true;
        this.ambient.push(a);
      }
    }

    for (const a of this.ambient) {
      a.age += dt;
      a.rot += a.vrot * dt;
      a.x += a.vx * dt;
      if (a.zig) a.vy = a.baseVy + Math.cos(a.age * a.zig.freq + a.zig.phase) * a.zig.amp;
      a.y += a.vy * dt;
      if (a.x < -a.radius - 80 || a.y < -a.radius * 2 - 60 || a.y > H + a.radius * 2 + 60) a.dead = true;
    }
    this.ambient = this.ambient.filter((a) => !a.dead);
  }

  updateSector(dt) {
    if (this.pendingBoss) return;

    if (this.sectorState === 'intermission') {
      this.interT -= dt;
      if (this.interT <= 0) this.beginSector(this.wave + 1);
      return;
    }

    let cleared = false;
    if (this.boss) {
      if (this.boss.dead) {
        if (this.bossDeathT < 0) this.bossDeathT = 0.55;
        this.bossDeathT -= dt;
        if (this.bossDeathT <= 0) {
          this.boss = null;
          cleared = true;
        }
      }
    } else if (this.director && this.director.finished && this.enemies.length === 0) {
      cleared = true;
    }

    if (cleared) this.onSectorClear();
  }

  onSectorClear() {
    this.sectorState = 'intermission';
    this.interT = 2.7;
    const bonus = 500 + 100 * this.wave + (this.wave % 5 === 0 ? 1500 : 0);
    this.score += bonus;
    this.checkExtraLife();
    this.audio.setMood('game');
    this.audio.play('sectorClear');
    this.ui.banner(`SECTOR ${pad2(this.wave)} DESPEJADO`, `Bonificación +${fmt(bonus)}`, 'clear');
    // Limpia proyectiles enemigos para dar un respiro
    for (const b of this.enemyBullets) {
      if (b.dead || b.kind === 'mine') continue;
      b.dead = true;
      if (chance(0.4)) this.addParticle({ x: b.x, y: b.y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.3, size: 3, color: '#8ff4ff', kind: 'dot', glow: true, drag: 2 });
    }
    this.breakComboQuiet();
  }

  // ------------------------------------------------------------
  //  Colisiones
  // ------------------------------------------------------------
  getTargets() {
    const list = [];
    for (const e of this.enemies) if (!e.dead) list.push(e);
    for (const a of this.asteroids) if (!a.dead) list.push(a);
    if (this.boss && !this.boss.dead && this.boss.state === 'fight') list.push(this.boss);
    return list;
  }

  findNearestTarget(x, y, maxDist, exclude = null) {
    let best = null;
    let bd = maxDist * maxDist;
    for (const e of this.enemies) {
      if (e.dead || (exclude && exclude.has(e))) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d = dx * dx + dy * dy;
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    if (this.boss && !this.boss.dead && this.boss.state === 'fight' && !(exclude && exclude.has(this.boss))) {
      const dx = this.boss.x - x;
      const dy = this.boss.y - y;
      const d = dx * dx + dy * dy;
      if (d < bd) {
        bd = d;
        best = this.boss;
      }
    }
    if (best) return best;
    for (const a of this.asteroids) {
      if (a.dead || (exclude && exclude.has(a))) continue;
      const dx = a.x - x;
      const dy = a.y - y;
      const d = dx * dx + dy * dy;
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    return best;
  }

  collide(dt) {
    const p = this.player;

    // Balas del jugador
    const targets = this.getTargets();
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const t of targets) {
        if (t.dead || b.dead) continue;
        if (b.hitSet && b.hitSet.has(t)) continue;
        const rr = t.radius + b.r;
        const dx = t.x - b.x;
        const dy = t.y - b.y;
        if (dx * dx + dy * dy <= rr * rr) this.bulletHit(b, t);
      }
    }

    if (!p) return;

    // Balas enemigas contra el jugador
    for (const b of this.enemyBullets) {
      if (b.dead) continue;
      const rr = b.r + p.radius;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      if (dx * dx + dy * dy > rr * rr) continue;

      if (b.kind === 'mine') {
        if (p.alive && !p.invulnerable) p.takeHit(1, b.x, b.y, this);
        b.explode(this);
      } else {
        const invBefore = p.invuln;
        const hit = p.alive ? p.takeHit(1, b.x, b.y, this) : false;
        // Si el golpe se absorbe o la nave está en invulnerabilidad, la bala desaparece.
        // Si está en pleno impulso (dash), la bala la atraviesa.
        if (!p.alive || invBefore > 0 || hit) b.dead = true;
      }
    }

    // Colisión física con naves enemigas
    if (p.alive && !p.invulnerable) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        const rr = e.radius * 0.82 + p.radius;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (dx * dx + dy * dy <= rr * rr) {
          p.takeHit(e.collide, e.x, e.y, this);
          e.takeDamage(999, this, e.x, e.y, false);
          break;
        }
      }
    }

    // Colisión física con meteoritos
    if (p.alive && !p.invulnerable) {
      for (const a of this.asteroids) {
        if (a.dead) continue;
        const rr = a.radius * 0.86 + p.radius;
        const dx = a.x - p.x;
        const dy = a.y - p.y;
        if (dx * dx + dy * dy <= rr * rr) {
          p.takeHit(a.collide, a.x, a.y, this);
          a.dead = true;
          a.die(this, false);
          break;
        }
      }
    }

    // Colisión con el jefe
    if (p.alive && !p.invulnerable && this.boss && this.boss.state === 'fight') {
      const c = this.boss;
      const rr = c.radius * 0.85 + p.radius;
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      if (dx * dx + dy * dy <= rr * rr) p.takeHit(3, p.x + 24, p.y, this);
    }
  }

  bulletHit(b, t) {
    b.hitSet.add(t);
    switch (b.kind) {
      case 'fusion':
        t.takeDamage(b.dmg, this, b.x, b.y);
        this.explodeFusion(b, t);
        b.dead = true;
        break;
      case 'missile':
        t.takeDamage(b.dmg, this, b.x, b.y);
        this.explodeMissile(b, t);
        b.dead = true;
        break;
      case 'rocket':
        t.takeDamage(b.dmg, this, b.x, b.y);
        this.explodeRocket(b, t);
        b.dead = true;
        break;
      default:
        t.takeDamage(b.dmg, this, b.x, b.y);
        this.sparks(b.x, b.y, b.color || '#bff6ff', 3);
        this.audio.play('hit');
        if (b.pierce > 0) {
          b.pierce--;
          b.dmg *= 0.85;
        } else {
          b.dead = true;
        }
        break;
    }
  }

  explodeFusion(b, direct) {
    const R = b.splashRadius || 90;
    this.ring(b.x, b.y, 14, R + 20, '#ff5fa2', 0.4, 4);
    this.ring(b.x, b.y, 6, R * 0.6, '#ffd0e8', 0.3, 2);
    this.addExplosion(b.x, b.y, 22, '#ff5fa2', 0.85);
    this.flashScreen(0.05, '#ff5fa2');
    this.shake(5, 0.2);
    this.audio.play('explode');
    if (direct) b.hitSet.add(direct);
    const list = this.getTargets();
    for (const t of list) {
      if (t.dead || b.hitSet.has(t)) continue;
      if (Math.hypot(t.x - b.x, t.y - b.y) <= R + t.radius) {
        b.hitSet.add(t);
        t.takeDamage(b.splash, this, t.x, t.y);
      }
    }
  }

  explodeMissile(b, direct) {
    const R = b.splashRadius || 55;
    if (direct) b.hitSet.add(direct);
    this.ring(b.x, b.y, 6, R, '#ffb347', 0.32, 3);
    this.addExplosion(b.x, b.y, R * 0.5, '#ffb347', 0.7);
    this.audio.play('explode');
    const list = this.getTargets();
    for (const t of list) {
      if (t.dead || b.hitSet.has(t)) continue;
      if (Math.hypot(t.x - b.x, t.y - b.y) <= R + t.radius * 0.9) {
        b.hitSet.add(t);
        t.takeDamage(b.splash, this, t.x, t.y);
      }
    }
  }

  explodeRocket(b, direct) {
    const R = b.splashRadius || 90;
    if (direct) b.hitSet.add(direct);
    this.ring(b.x, b.y, 8, R + 10, '#ff7a59', 0.36, 4);
    this.ring(b.x, b.y, 4, R * 0.55, '#ffe0c8', 0.26, 2);
    this.addExplosion(b.x, b.y, R * 0.5, '#ff7a59', 0.85);
    this.shake(5, 0.18);
    this.audio.play('explode');
    const list = this.getTargets();
    for (const t of list) {
      if (t.dead || b.hitSet.has(t)) continue;
      if (Math.hypot(t.x - b.x, t.y - b.y) <= R + t.radius * 0.9) {
        b.hitSet.add(t);
        t.takeDamage(b.splash, this, t.x, t.y);
      }
    }
  }

  damageArea(x, y, radius, dmg) {
    for (const t of this.getTargets()) {
      if (t.dead) continue;
      if (Math.hypot(t.x - x, t.y - y) <= radius + t.radius) t.takeDamage(dmg, this, t.x, t.y);
    }
  }

  // ------------------------------------------------------------
  //  Puntuación y combate
  // ------------------------------------------------------------
  updateCombo(dt) {
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        this.combo = 0;
        this.comboMult = 1;
      }
    }
  }

  breakCombo() {
    if (this.combo >= 4 && this.player) {
      this.floatingText(this.player.x, this.player.y - 62, 'COMBO PERDIDO', '#9fd8ff', 14);
    }
    this.combo = 0;
    this.comboT = 0;
    this.comboMult = 1;
  }

  breakComboQuiet() {
    this.combo = 0;
    this.comboT = 0;
    this.comboMult = 1;
  }

  registerKill(target, x, y) {
    this.kills++;
    this.combo++;
    this.comboT = 2.6;
    if (this.combo > this.comboMax) this.comboMax = this.combo;
    this.comboMult = Math.min(4, 1 + 0.25 * Math.floor(this.combo / 4));
    if (this.comboMult > this.comboMultMax) this.comboMultMax = this.comboMult;
    const pts = Math.max(1, Math.round((target.score || 50) * this.comboMult));
    this.addScore(pts, x, y);
    if (this.combo > 0 && this.combo % 4 === 0 && this.comboMult > 1) {
      this.floatingText(clamp(x, 80, W - 80), y - 40, `¡COMBO x${fmtMult(this.comboMult)}!`, '#ffe68a', 18, 1.0);
    }
  }

  addScore(pts, x, y) {
    this.score += pts;
    if (x != null) {
      this.floatingText(clamp(x, 60, W - 60), y, `+${fmt(pts)}`, this.comboMult > 1 ? '#ffe68a' : '#c9f2ff', this.comboMult > 1 ? 18 : 16);
    }
    this.checkExtraLife();
  }

  checkExtraLife() {
    if (this.mode !== 'arcade') return;
    while (this.score >= this.nextLifeAt) {
      this.nextLifeAt += EXTRA_LIFE_EVERY;
      const p = this.player;
      const x = p ? p.x : W / 2;
      const y = p ? p.y : H / 2;
      if (this.lives < 9) {
        this.lives++;
        this.audio.play('life');
        this.floatingText(x, y - 66, '¡VIDA EXTRA!', '#7dffb0', 24, 1.5);
        this.ring(x, y, 20, 170, '#7dffb0', 0.5, 4);
      } else {
        this.score += 2000;
        this.floatingText(x, y - 66, '¡VIDAS AL MÁXIMO! +2.000', '#7dffb0', 20, 1.5);
      }
    }
  }

  empBlast(p) {
    this.audio.play('emp');
    this.flashScreen(0.3, '#bff6ff');
    this.shake(16, 0.45);
    this.rings.push({ x: p.x, y: p.y, r: 20, maxR: 640, life: 0.6, maxLife: 0.6, color: '#8ff4ff', width: 8 });
    this.rings.push({ x: p.x, y: p.y, r: 10, maxR: 420, life: 0.42, maxLife: 0.42, color: '#ffffff', width: 4 });
    this.floatingText(p.x, p.y - 52, '¡PULSO EMP!', '#bff6ff', 22);
    this.sparks(p.x, p.y, '#bff6ff', 34);

    // Desintegra proyectiles enemigos (las minas se desactivan sin estallar)
    let n = 0;
    for (const b of this.enemyBullets) {
      if (b.dead) continue;
      b.dead = true;
      n++;
      if (n % 2 === 0) {
        this.addParticle({ x: b.x, y: b.y, vx: rand(-50, 50), vy: rand(-50, 50), life: 0.32, size: 4, color: '#8ff4ff', kind: 'dot', glow: true, drag: 2 });
      }
    }
    // Daño en pantalla
    const list = this.getTargets();
    for (const t of list) {
      if (t.dead) continue;
      t.takeDamage(t === this.boss ? 16 : 8, this, t.x, t.y);
    }
    this.ui.updateHud(this);
  }

  onPlayerDestroyed(p) {
    this.breakComboQuiet();
    this.addExplosion(p.x, p.y, 46, '#3ee8ff', 2.2);
    this.addExplosion(p.x, p.y, 26, '#ffffff', 1.5);
    this.ring(p.x, p.y, 20, 250, '#3ee8ff', 0.6, 6);
    this.audio.play('playerDie');
    this.shake(28, 0.7);
    this.flashScreen(0.28, '#bff6ff');

    if (this.mode === 'arcade') {
      this.lives = Math.max(0, this.lives - 1);
      if (this.lives <= 0) this.gameOver();
    } else {
      // Práctica: vida infinita, reaparición automática
      this.floatingText(p.x, p.y - 50, 'RECONSTRUYENDO...', '#8ff4ff', 18, 1.2);
    }
  }

  onPlayerRevived() {}

  onAsteroidDestroyed(a) {
    if (a.kind === 'gold') {
      this.dropPickup(a.x - 12, a.y - 6, 'weapon');
      this.dropPickup(a.x + 16, a.y + 10);
    } else if (a.kind === 'basalt') {
      this.dropPickup(a.x, a.y - 8, chance(0.5) ? 'weapon' : undefined);
      this.dropPickup(a.x + 22, a.y + 14);
    }
  }

  onBossKilled(boss) {
    this.registerKill(boss, boss.x, boss.y);
    this.audio.play('bossDown');
    this.slowmoT = 1.6;
    this.flashScreen(0.45, '#ffffff');
    this.shake(30, 1.0);

    // Recompensas garantizadas
    const drops = ['weapon', 'shield', 'emp', 'overdrive'];
    const p = this.player;
    if (this.mode === 'arcade' && p && p.shield >= MAX_SHIELD - 1) drops[1] = 'timewarp';
    if (this.mode === 'arcade' && this.lives < 9 && chance(0.75)) drops.push('life');
    else drops.push('timewarp');
    const offs = [[0, -56], [10, 46], [-34, -8], [30, 6], [0, 104]];
    drops.forEach((kind, i) => {
      this.dropPickup(boss.x - 70 + offs[i][0], clamp(boss.y + offs[i][1], 80, H - 80), kind);
    });
  }

  // ------------------------------------------------------------
  //  Recogibles
  // ------------------------------------------------------------
  rollWeapon() {
    const p = this.player;
    const cur = p ? p.weapon : 'nova';
    if (p && this.mode === 'arcade' && p.level < 3 && chance(0.4)) return cur;
    const others = WEAPON_ORDER.filter((id) => id !== cur);
    return pick(others.length ? others : WEAPON_ORDER);
  }

  pickupData(forced) {
    const p = this.player;
    if (forced === 'weapon') return { kind: 'weapon', weapon: this.rollWeapon() };
    if (forced && PICKUPS[forced]) return { kind: forced };
    if (this.mode === 'practice') {
      return weightedPick([
        [{ kind: 'weapon', weapon: this.rollWeapon() }, 18],
        [{ kind: 'shield' }, 26],
        [{ kind: 'retro' }, 8],
        [{ kind: 'drone' }, p && p.droneCount >= DRONE.max ? 0 : 12],
        [{ kind: 'overdrive' }, 16],
        [{ kind: 'timewarp' }, 16],
        [{ kind: 'emp' }, 8],
        [{ kind: 'life' }, 16],
      ]);
    }
    return weightedPick([
      [{ kind: 'weapon', weapon: this.rollWeapon() }, 38],
      [{ kind: 'shield' }, 20],
      [{ kind: 'retro' }, 8],
      [{ kind: 'drone' }, p && p.droneCount >= DRONE.max ? 0 : 12],
      [{ kind: 'overdrive' }, 10],
      [{ kind: 'timewarp' }, 10],
      [{ kind: 'emp' }, 10],
      [{ kind: 'life' }, p && this.lives < 9 ? 4 : 0],
    ]);
  }

  dropPickup(x, y, forced) {
    const data = this.pickupData(forced);
    const pk = new Pickup(clamp(x, 50, W - 70), clamp(y, 70, H - 70), data);
    this.pickups.push(pk);
    return pk;
  }

  collectPickup(pk) {
    if (pk.dead) return;
    const p = this.player;
    if (!p || !p.alive) return;
    pk.dead = true;
    const d = pk.data;
    const fx = (text, color) => {
      this.floatingText(p.x, p.y - 46, text, color, 19);
      this.sparks(pk.x, pk.y, pk.color, 10);
    };

    switch (d.kind) {
      case 'weapon': {
        const w = WEAPONS[d.weapon];
        if (this.mode === 'practice') {
          this.score += 300;
          fx(`+300 · ${w.name.toUpperCase()}`, pk.color);
          this.audio.play('pickup');
          this.checkExtraLife();
        } else {
          const res = p.setWeapon(d.weapon, 'pickup');
          if (res === 'new') {
            fx(`¡${w.name.toUpperCase()}!`, pk.color);
            this.floatingText(p.x, p.y - 72, 'Arma nueva · Nv.1', '#bff6ff', 14);
            this.audio.play('pickup');
          } else if (res === 'level') {
            fx(`${w.name.toUpperCase()} · Nv.${p.level}`, pk.color);
            this.audio.play('pickup');
          } else {
            this.score += 300;
            fx(`¡${w.name.toUpperCase()} AL MÁXIMO! +300`, pk.color);
            this.audio.play('pickup');
            this.checkExtraLife();
          }
        }
        break;
      }
      case 'retro': {
        if (p.retro) {
          this.score += 300;
          fx('RETRODISPARO ACTIVO +300', '#ff4d6d');
          this.audio.play('pickup');
          this.checkExtraLife();
        } else {
          p.retro = true;
          fx('¡RETRODISPARO!', '#ff4d6d');
          this.floatingText(p.x, p.y - 72, 'Tu arma dispara también por detrás', '#ffd0d8', 14);
          this.audio.play('pickup');
        }
        break;
      }
      case 'drone': {
        if (p.addDrone()) {
          fx(`¡DRON ×${p.droneCount}!`, '#7dffb0');
          this.floatingText(p.x, p.y - 72, `Escuadrón de drones: ${p.droneCount}/${DRONE.max}`, '#d6ffe8', 14);
          this.audio.play('pickup');
        } else {
          this.score += 300;
          fx(`DRONES AL MÁXIMO +300`, '#7dffb0');
          this.audio.play('pickup');
          this.checkExtraLife();
        }
        break;
      }
      case 'shield': {
        if (p.permanentShield) {
          this.score += 250;
          fx('ESCUDO AL MÁXIMO +250', '#8ff4ff');
          this.audio.play('pickup');
          this.checkExtraLife();
        } else {
          const g = p.addShield(2);
          if (g > 0) {
            fx(`ESCUDO +${g}`, '#8ff4ff');
            this.audio.play('shieldUp');
          } else {
            this.score += 250;
            fx('ESCUDO AL MÁXIMO +250', '#8ff4ff');
            this.audio.play('pickup');
            this.checkExtraLife();
          }
        }
        break;
      }
      case 'emp': {
        if (this.mode === 'practice') {
          this.score += 150;
          fx('EMP SIEMPRE LISTO +150', '#c49bff');
          this.audio.play('pickup');
          this.checkExtraLife();
        } else if (p.addEmp()) {
          fx('PULSO EMP +1', '#c49bff');
          this.audio.play('pickup');
        } else {
          this.score += 200;
          fx('EMP AL MÁXIMO +200', '#c49bff');
          this.audio.play('pickup');
          this.checkExtraLife();
        }
        break;
      }
      case 'overdrive': {
        p.overdrive = Math.min(16, p.overdrive + BUFF_DURATION.overdrive);
        fx('¡SOBRECARGA!', '#ffb347');
        this.audio.play('pickup');
        break;
      }
      case 'timewarp': {
        p.timewarp = Math.min(12, p.timewarp + BUFF_DURATION.timewarp);
        fx('¡TIEMPO BALÍSTICO!', '#7dffb0');
        this.audio.play('pickup');
        break;
      }
      case 'life': {
        if (this.mode === 'arcade' && this.lives < 9) {
          this.lives++;
          fx('¡VIDA EXTRA!', '#ff8fa8');
          this.audio.play('life');
        } else {
          this.score += 1000;
          fx(`VIDA EXTRA → +1.000`, '#ff8fa8');
          this.audio.play('pickup');
          this.checkExtraLife();
        }
        break;
      }
      default:
        break;
    }
    this.ui.updateHud(this);
  }

  frostNova(x, y, radius) {
    this.ring(x, y, 20, radius, '#8fe6ff', 0.55, 5);
    this.ring(x, y, 10, radius * 0.7, '#ffffff', 0.36, 2);
    for (let i = 0; i < 16; i++) {
      const a = rand(0, TAU);
      const sp = rand(60, radius * 1.8);
      this.addParticle({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.35, 0.6),
        size: rand(2, 4.5), color: chance(0.5) ? '#8fe6ff' : '#e8fbff', kind: 'dot', glow: true, drag: 2.4,
      });
    }
    const p = this.player;
    if (p && p.alive && Math.hypot(p.x - x, p.y - y) < radius + 12) {
      p.applySlow(2.6);
      this.floatingText(p.x, p.y - 48, '¡CONGELADO!', '#8fe6ff', 18);
      this.audio.play('freeze');
    }
  }

  // ------------------------------------------------------------
  //  Efectos
  // ------------------------------------------------------------
  shake(mag) {
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  flashScreen(a, color = '#ffffff') {
    if (a >= this.flashA) {
      this.flashA = a;
      this.flashCol = color;
    }
  }

  ring(x, y, r, maxR, color, life = 0.4, width = 3) {
    if (this.rings.length > 40) this.rings.shift();
    this.rings.push({ x, y, r, maxR, color, life, maxLife: life, width });
  }

  addParticle(p) {
    if (this.particles.length > 560) this.particles.splice(0, 32);
    p.life = p.life ?? 0.4;
    p.maxLife = p.life;
    p.vx = p.vx ?? 0;
    p.vy = p.vy ?? 0;
    p.size = p.size ?? 3;
    p.color = p.color ?? '#ffffff';
    p.kind = p.kind ?? 'dot';
    p.drag = p.drag ?? 0;
    p.grav = p.grav ?? 0;
    this.particles.push(p);
  }

  addExplosion(x, y, size, color, power = 1) {
    this.ring(x, y, size * 0.4, size * 2.5, color, 0.3 + 0.1 * Math.min(1.5, power), 3);
    this.ring(x, y, size * 0.2, size * 1.5, '#ffffff', 0.2, 2);
    const count = Math.round(6 + size * 0.7 * Math.min(2, power));
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const sp = rand(30, 120) + size * rand(1.5, 4.2) * Math.min(1.8, power);
      this.addParticle({
        x: x + rand(-size * 0.3, size * 0.3), y: y + rand(-size * 0.3, size * 0.3),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(0.3, 0.65) + Math.min(0.5, power * 0.18),
        size: rand(2.4, 4.6) + Math.min(4, power),
        color: chance(0.7) ? color : '#ffffff',
        kind: chance(0.6) ? 'dot' : 'spark', glow: true, drag: 2.2,
      });
    }
    this.addParticle({ x, y, vx: 0, vy: 0, life: 0.2, size: size * 2.0 + 10, color, kind: 'flash', glow: true, drag: 0 });
  }

  sparks(x, y, color, n = 4) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const sp = rand(90, 280);
      this.addParticle({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.14, 0.3),
        size: rand(2, 3.6), color: chance(0.6) ? color : '#ffffff', kind: 'spark', glow: true, drag: 1.6,
      });
    }
  }

  sparkBurst(x, y, color, n = 6) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const sp = rand(40, 150);
      this.addParticle({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.2, 0.4),
        size: rand(2, 4), color, kind: 'dot', glow: true, drag: 2,
      });
    }
  }

  floatingText(x, y, text, color = '#ffffff', size = 16, life = 0.95) {
    if (this.floats.length > 40) this.floats.shift();
    this.floats.push({ x: clamp(x, 70, W - 70), y: clamp(y, 70, H - 40), text, color, size, life, maxLife: life, vy: -46 });
  }

  updateFx(dt) {
    // Partículas
    const parts = this.particles;
    let w = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.drag) {
        const f = Math.exp(-p.drag * dt);
        p.vx *= f;
        p.vy *= f;
      }
      if (p.grav) p.vy += p.grav * dt;
      parts[w++] = p;
    }
    parts.length = w;

    // Anillos
    for (const r of this.rings) {
      r.life -= dt;
      r.r += (r.maxR - r.r) * Math.min(1, dt * 10);
    }
    this.rings = this.rings.filter((r) => r.life > 0);

    // Textos
    for (const f of this.floats) {
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= Math.exp(-dt * 2.2);
    }
    this.floats = this.floats.filter((f) => f.life > 0);
  }

  // ------------------------------------------------------------
  //  Render
  // ------------------------------------------------------------
  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#05030f';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    const sh = this.shakeMag;
    if (sh > 0.1) ctx.translate(rand(-sh, sh), rand(-sh, sh));

    this.bg.draw(ctx);

    if (this.state === 'menu' || this.state === 'gameover') {
      for (const a of this.ambient) a.draw(ctx);
    } else if (this.state === 'playing' || this.state === 'paused') {
      this.drawWorld(ctx);
    }
    ctx.restore();

    if (this.flashA > 0.01) {
      ctx.fillStyle = withAlpha(this.flashCol, Math.min(0.85, this.flashA));
      ctx.fillRect(0, 0, W, H);
    }

    if (this.state === 'playing') {
      if (this.input.touch.active) this.drawJoystick(ctx);
      else if (this.isTouchDevice) this.drawJoystickHint(ctx);
    }
  }

  drawWorld(ctx) {
    for (const pk of this.pickups) pk.draw(ctx);
    for (const a of this.asteroids) a.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    if (this.boss) this.boss.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);
    this.drawBeams(ctx);
    if (this.player) this.player.draw(ctx);
    for (const b of this.enemyBullets) b.draw(ctx);
    this.drawParticles(ctx);
    this.drawRings(ctx);
    this.drawFloats(ctx);
  }

  drawBeams(ctx) {
    if (!this.beams.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const b of this.beams) {
      const alpha = clamp(b.life / b.maxLife, 0, 1);
      let px = b.ox;
      let py = b.oy;
      for (const hop of b.hops) {
        ctx.globalAlpha = 0.45 * alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 7;
        ctx.beginPath();
        boltPath(ctx, px, py, hop.x, hop.y, 15);
        ctx.stroke();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        boltPath(ctx, px, py, hop.x, hop.y, 13);
        ctx.stroke();
        ctx.globalAlpha = 0.8 * alpha;
        const spr = glowSprite(b.color);
        ctx.drawImage(spr, hop.x - 20, hop.y - 20, 40, 40);
        px = hop.x;
        py = hop.y;
      }
      ctx.globalAlpha = 0.7 * alpha;
      const spr = glowSprite(b.color);
      ctx.drawImage(spr, b.ox - 24, b.oy - 24, 48, 48);
    }
    ctx.restore();
  }

  drawParticles(ctx) {
    const list = this.particles;
    if (!list.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.kind === 'smoke') continue;
      const fr = clamp(p.life / p.maxLife, 0, 1);
      if (p.kind === 'spark') {
        ctx.globalAlpha = fr;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.size * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
        ctx.stroke();
      } else {
        const spr = glowSprite(p.color);
        const rad = p.kind === 'flash' ? p.size * (1.5 - fr * 0.7) : p.size * (0.55 + fr * 0.6) * 2.0;
        ctx.globalAlpha = Math.min(1, fr * 1.5);
        ctx.drawImage(spr, p.x - rad, p.y - rad, rad * 2, rad * 2);
      }
    }
    ctx.restore();

    ctx.save();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.kind !== 'smoke') continue;
      const fr = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = fr * 0.32;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.5 - fr * 0.6), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  drawRings(ctx) {
    if (!this.rings.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const fr = clamp(r.life / r.maxLife, 0, 1);
      ctx.globalAlpha = fr * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1, r.width * (0.35 + fr * 0.65));
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(1, r.r), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFloats(ctx) {
    if (!this.floats.length) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const f of this.floats) {
      const fr = clamp(f.life / f.maxLife, 0, 1);
      const a = Math.min(1, fr * 2.2);
      const pop = f.life > f.maxLife - 0.1 ? 1 + (f.life - (f.maxLife - 0.1)) * 2 : 1;
      ctx.globalAlpha = a;
      ctx.font = `700 ${Math.round(f.size * pop)}px Orbitron, Rajdhani, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(4,6,18,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  drawJoystick(ctx) {
    const j = this.input.joyVisual();
    if (!j) return;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = 'rgba(8,18,40,0.4)';
    ctx.beginPath();
    ctx.arc(j.bx, j.by, 72, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#7ff2ff';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(j.bx, j.by, 72, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.9;
    drawGlow(ctx, j.kx, j.ky, 42, '#3ee8ff', 0.5);
    ctx.fillStyle = 'rgba(10,24,52,0.9)';
    ctx.beginPath();
    ctx.arc(j.kx, j.ky, 28, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#bff6ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(j.kx, j.ky, 28, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#bff6ff';
    ctx.beginPath();
    ctx.arc(j.kx, j.ky, 8, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawJoystickHint(ctx) {
    const x = 192;
    const y = H - 224;
    ctx.save();
    ctx.globalAlpha = 0.24 + 0.08 * Math.sin(this.realTime * 2.4);
    ctx.strokeStyle = '#7ff2ff';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.arc(x, y, 58, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(8,18,40,0.35)';
    ctx.beginPath();
    ctx.arc(x, y, 58, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#bff6ff';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.font = '700 13px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MOVER', x, y + 84);
    ctx.restore();
  }
}
