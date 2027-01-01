// ============================================================
//  Interfaz: HUD, menús, manual, pausa, resultados y táctil
// ============================================================
import {
  W, H, WEAPONS, WEAPON_ORDER, weaponStats, PICKUPS, ENEMIES, ASTEROIDS, BOSSES,
  PRACTICE_MAX_SECTOR, MAX_SHIELD, MAX_EMP, sectorTag,
} from './config.js';
import { clamp, fmt, fmtTime, pad2, TAU, rand, withAlpha, saveJSON } from './utils.js';
import { drawGlow, drawWeaponGlyph } from './gfx.js';
import { Player } from './player.js';
import { SCORES_KEY } from './game.js';
import { CHANGELOG_ENTRIES } from './changelog-data.js';
import { APP_VERSION, BUILD_TIME } from './version.js';
import {
  updateState, subscribeUpdates, checkForUpdate, applyUpdate, formatBuildTime,
} from './update.js';

// ---------- Render de novedades (CHANGELOG.md incrustado) ----------
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function inlineMarkdown(text) {
  const escaped = escapeHtml(text);
  return escaped.replace(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g, (match) => {
    if (match.startsWith('**')) return `<strong>${match.slice(2, -2)}</strong>`;
    if (match.startsWith('`')) return `<code>${match.slice(1, -1)}</code>`;
    const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(match);
    return link ? `<a href="${link[2]}" target="_blank" rel="noopener noreferrer">${link[1]}</a>` : match;
  });
}

function renderChangelogTable(rows) {
  if (!rows.length) return '';
  const [head, ...body] = rows;
  const thead = `<thead><tr>${head.map((cell) => `<th>${inlineMarkdown(cell)}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>${body.map((row) => `<tr>${row.map((cell) => `<td>${inlineMarkdown(cell)}</td>`).join('')}</tr>`).join('')}</tbody>`;
  return `<table class="cl-table">${thead}${tbody}</table>`;
}

function formatChangelogDate(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(date);
}

function renderChangelogEntry(entry, current = false) {
  const parts = [];
  parts.push(`<div class="cl-head">
    <span class="cl-badge${current ? ' current' : ''}">${entry.version ? `v${escapeHtml(entry.version)}` : escapeHtml(entry.date)}</span>
    <span class="cl-date">${formatChangelogDate(entry.date)}</span>
    ${entry.title ? `<span class="cl-title">${inlineMarkdown(entry.title)}</span>` : ''}
  </div>`);
  if (entry.rows && entry.rows.length) parts.push(renderChangelogTable(entry.rows));
  if (entry.paragraphs && entry.paragraphs.length) {
    parts.push(entry.paragraphs.map((p) => `<p class="cl-p">${inlineMarkdown(p)}</p>`).join(''));
  }
  if (entry.items && entry.items.length) {
    parts.push(`<ul class="cl-list">${entry.items.map((item) => `<li>${inlineMarkdown(item)}</li>`).join('')}</ul>`);
  }
  for (const group of entry.groups || []) {
    parts.push('<div class="cl-group">');
    parts.push(`<div class="cl-group-title">${escapeHtml(group.title)}</div>`);
    if (group.paragraphs.length) {
      parts.push(group.paragraphs.map((p) => `<p class="cl-p">${inlineMarkdown(p)}</p>`).join(''));
    }
    if (group.rows.length) parts.push(renderChangelogTable(group.rows));
    if (group.items.length) {
      parts.push(`<ul class="cl-list">${group.items.map((item) => `<li>${inlineMarkdown(item)}</li>`).join('')}</ul>`);
    }
    parts.push('</div>');
  }
  return `<article class="cl-entry">${parts.join('')}</article>`;
}

function currentVersionEntry() {
  const matches = CHANGELOG_ENTRIES.filter((entry) => entry.version === APP_VERSION);
  return matches[0] || CHANGELOG_ENTRIES[0] || null;
}

const fmtNum = (v) => String(v).replace('.', ',');
const fmtMult = (m) => fmtNum(Math.round(m * 100) / 100);

const SHORT_NAMES = { nova: 'Nova', prisma: 'Prisma', enjambre: 'Misiles', tesla: 'Tesla', fusion: 'Fusión', riel: 'Riel', metralla: 'Metralla' };
const PICK_NAMES = { nova: 'Pulso Nova', prisma: 'Láser Prisma', enjambre: 'Misiles', tesla: 'Arco Tesla', fusion: 'Fusión', riel: 'Cañón de Riel', metralla: 'Metralla' };
const WEAPON_TAGS = {
  nova: 'Abanico de plasma',
  prisma: 'Haz perforante',
  enjambre: 'Misiles guiados',
  tesla: 'Rayo en cadena',
  fusion: 'Orbe explosivo',
  riel: 'Dardo hipersónico',
  metralla: 'Perdigones de corto alcance',
};

const LEVEL_FMT = {
  nova: (s) => `${s.count} proyectiles · daño ${fmtNum(s.damage)} · cd ${fmtNum(s.cd)} s`,
  prisma: (s) => `Perfora ${s.pierce} · daño ${fmtNum(s.damage)} · cd ${fmtNum(s.cd)} s`,
  enjambre: (s) => `${s.count} misiles · daño ${fmtNum(s.damage)} (+${fmtNum(s.splash)} área) · cd ${fmtNum(s.cd)} s`,
  tesla: (s) => `Daño ${fmtNum(s.damage)} · cadena ${s.chain} · alcance ${s.range} px`,
  fusion: (s) => `Daño ${fmtNum(s.damage)} (+${fmtNum(s.splash)} área) · radio ${s.splashRadius} px · cd ${fmtNum(s.cd)} s`,
  riel: (s) => `Perfora ${s.pierce} · daño ${fmtNum(s.damage)} · cd ${fmtNum(s.cd)} s`,
  metralla: (s) => `${s.count} perdigones · daño ${fmtNum(s.damage)} · cd ${fmtNum(s.cd)} s`,
};

const ASTEROID_DESC = {
  rock: ['Al destruirla se parte en tres fragmentos más pequeños.', 'Puntos 20–60 · Dureza media · Muy común'],
  magma: ['Al romperse estalla en una lluvia de 8 esquirlas ardientes.', 'Puntos 140 · Poca vida · Explosión en área'],
  cryo: ['Libera una nova de hielo que ralentiza tu nave unos segundos.', 'Puntos 150 · Nova de escarcha'],
  basalt: ['Núcleo rocoso muy duro y lento. Suelta dos recogibles asegurados.', 'Puntos 300 · Dureza alta · 2 recogibles'],
  comet: ['Cruza la pantalla a gran velocidad con un trazado en zigzag.', 'Puntos 120 · Muy rápido · Zigzag'],
  gold: ['Reliquia brillante y frágil. Siempre suelta un arma y una mejora.', 'Puntos 500 · 2 recogibles asegurados'],
};
const ENEMY_DESC = {
  scout: ['Dron ligero que avanza en trayectorias onduladas.', 'Puntos 100 · Vida baja'],
  swarm: ['Avispa muy rápida que ataca en enjambre y cae de un impacto.', 'Puntos 70 · Muy rápida'],
  fighter: ['Caza que se detiene a media pantalla y dispara ráfagas dirigidas.', 'Puntos 160 · Disparo dirigido'],
  turret: ['Torreta blindada que se ancla y bombardea con abanicos de orbes.', 'Puntos 240 · Blindada'],
  kamikaze: ['Cuchilla que te marca con una línea de aviso y se lanza en picado.', 'Puntos 200 · Embestida'],
  miner: ['Nave sombría que siembra minas flotantes que estallan en 6 esquirlas.', 'Puntos 220 · Siembra minas'],
  carrier: ['Portanaves lento y resistente que lanza drones exploradores.', 'Puntos 500 · Vida alta · 1 recogible seguro'],
};
const BOSS_DESC = {
  hidra: ['Acorazado de asalto. Combina abanicos de plasma, espirales, drones y un láser horizontal telegrafiado. Se enfurece en tres fases.', 'Sector 5 · 15 · 25… · 5.000+ pts'],
  golem: ['Núcleo de roca fundida. Lanza anillos de orbes, ráfagas dirigidas, meteoritos Ígneos y una espiral de fuego. Se enfurece en tres fases.', 'Sector 10 · 20… · 6.500+ pts'],
};

const SHIP_SVG = '<svg class="life" viewBox="0 0 24 18" aria-hidden="true"><path d="M1 9 L8 3.6 L11 4.6 L22 9 L11 13.4 L8 14.4 Z"/></svg>';

export class UI {
  constructor(game) {
    this.game = game;
    this.input = game.input;
    this.audio = game.audio;
    this.stage = document.getElementById('stage');
    this.$ = (id) => document.getElementById(id);
    this.screens = {
      menu: this.$('screen-menu'),
      practice: this.$('screen-practice'),
      manual: this.$('screen-manual'),
      pause: this.$('screen-pause'),
      results: this.$('screen-results'),
    };
    this.current = 'menu';
    this.last = {};
    this._stageKey = null;
    this.lastRun = { mode: 'arcade', opts: {} };
    this.setup = {
      sector: clamp(game.settings.practiceSector, 1, PRACTICE_MAX_SECTOR),
      weapon: game.settings.practiceWeapon,
    };
    this.manualTab = 'controls';
    this.manualBuilt = false;
    this.resetArmed = false;
    this._resetTimer = 0;
    this._bannerTimer = 0;
    this._resToken = 0;
    this._hudArt = { weapon: null, shield: null, emp: null, lives: null, dock: null, buffs: null, boss: null, combo: null, dash: -1, rocket: -1, drone: -1, droneCount: -1, bossW: -1 };

    this.bind();
    this.initHudArt();
    this.buildPracticeSetup();
    this.buildManualArt();
    this.buildUpdatesPanel();
    this.paintMenuShip();
    this.syncToggles();
    this.refreshRecords();
    this.showScreen('menu');
    this.syncStage();
    subscribeUpdates(() => this.renderUpdateState());
    this.renderUpdateState();

    // Primer gesto: desbloquea el audio (política de autoplay)
    this._kick = () => { this.audio.init(); this.audio.resume(); };
    window.addEventListener('pointerdown', this._kick, { capture: true, once: true });
    window.addEventListener('keydown', this._kick, { capture: true, once: true });
  }

  // ------------------------------------------------------------
  //  Eventos
  // ------------------------------------------------------------
  bind() {
    const $ = this.$;

    $('btn-arcade').addEventListener('click', () => this.startGame('arcade', {}));
    $('btn-practice-open').addEventListener('click', () => this.openPracticeSetup());
    $('btn-manual').addEventListener('click', () => this.openManual());
    $('btn-manual-close').addEventListener('click', () => this.closeManual());
    $('btn-news').addEventListener('click', () => this.openManual('updates'));
    $('btn-check-update').addEventListener('click', () => {
      this.audio.play('ui');
      checkForUpdate();
    });
    $('btn-apply-update').addEventListener('click', () => {
      this.audio.play('ui');
      applyUpdate();
    });

    $('btn-practice-back').addEventListener('click', () => this.closePracticeSetup());
    $('btn-practice-start').addEventListener('click', () => {
      const s = this.setup;
      this.game.settings.practiceSector = s.sector;
      this.game.settings.practiceWeapon = s.weapon;
      this.game.saveSettings();
      this.startGame('practice', { startSector: s.sector, weapon: s.weapon });
    });
    $('btn-sector-minus').addEventListener('click', () => this.setupSector(-1));
    $('btn-sector-plus').addEventListener('click', () => this.setupSector(1));
    $('setup-sector-pips').addEventListener('click', (e) => {
      const pip = e.target.closest('.spip');
      if (!pip) return;
      this.setup.sector = clamp(Number(pip.dataset.sector) | 0, 1, PRACTICE_MAX_SECTOR);
      this.audio.play('ui');
      this.renderPracticeSetup();
    });
    $('setup-weapons').addEventListener('click', (e) => {
      const btn = e.target.closest('.weapon-choice');
      if (!btn) return;
      this.setup.weapon = btn.dataset.weapon;
      this.audio.play('ui');
      this.renderPracticeSetup();
    });

    // Pestañas del manual
    this.screens.manual.querySelector('.tabs').addEventListener('click', (e) => {
      const tab = e.target.closest('.tab');
      if (!tab) return;
      this.audio.play('ui');
      this.setManualTab(tab.dataset.tab);
    });

    // Interruptores (delegación global)
    this.stage.addEventListener('click', (e) => {
      const t = e.target.closest('[data-toggle]');
      if (!t) return;
      this.toggleSetting(t.dataset.toggle);
    });

    // Pausa y resultados
    $('btn-pause').addEventListener('click', () => this.pauseGame());
    $('btn-resume').addEventListener('click', () => this.resumeGame());
    $('btn-finish-practice').addEventListener('click', () => this.game.finishPractice());
    $('btn-pause-exit').addEventListener('click', () => this.game.exitToMenu());
    $('btn-retry').addEventListener('click', () => {
      const r = this.lastRun || { mode: 'arcade', opts: {} };
      this.startGame(r.mode, { ...r.opts });
    });
    $('btn-results-menu').addEventListener('click', () => this.game.exitToMenu());

    // Borrar récords (doble confirmación)
    $('btn-reset-records').addEventListener('click', () => this.onResetRecords());

    // Muelle de armas de Práctica
    $('practice-dock').addEventListener('click', (e) => {
      const btn = e.target.closest('.dock-btn');
      if (!btn) return;
      this.game.selectWeapon(btn.dataset.weapon);
      btn.blur();
    });

    // Botones táctiles
    this.bindHold('t-fire', 'fire');
    this.bindHold('t-rocket', 'rocket');
    this.bindHold('t-drone', 'drone');
    this.bindHold('t-special', 'special');
    this.bindHold('t-dash', 'dash');

    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.game.state === 'playing') this.pauseGame();
    });
  }

  bindHold(id, name) {
    const el = this.$(id);
    if (!el) return;
    const down = (e) => {
      e.preventDefault();
      el.classList.add('down');
      this.input.pressButton(name);
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    };
    const up = (e) => {
      if (e) e.preventDefault();
      el.classList.remove('down');
      this.input.releaseButton(name);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  onKeyDown(e) {
    if (e.repeat) return;
    const g = this.game;
    const code = e.code;
    if (code === 'Escape') {
      if (this.current === 'manual') { e.preventDefault(); this.closeManual(); }
      else if (this.current === 'practice') { e.preventDefault(); this.closePracticeSetup(); }
      else if (g.state === 'playing') { e.preventDefault(); this.pauseGame(); }
      else if (g.state === 'paused' && this.current === 'pause') { e.preventDefault(); this.resumeGame(); }
      return;
    }
    if (code === 'KeyP') {
      if (g.state === 'playing') { e.preventDefault(); this.pauseGame(); }
      else if (g.state === 'paused' && this.current === 'pause') { e.preventDefault(); this.resumeGame(); }
    }
  }

  // ------------------------------------------------------------
  //  Navegación entre pantallas y estados
  // ------------------------------------------------------------
  showScreen(name) {
    this.current = name || null;
    for (const k in this.screens) this.screens[k].classList.toggle('active', k === this.current);
    const ae = document.activeElement;
    if (ae && ae !== document.body && typeof ae.blur === 'function') ae.blur();
  }

  syncStage() {
    const g = this.game;
    const touchOn = g.state === 'playing' && (g.isTouchDevice || this.input.usingTouch);
    const key = `${g.state}|${g.mode}|${touchOn ? 1 : 0}`;
    if (key === this._stageKey) return;
    this._stageKey = key;
    const cl = this.stage.classList;
    cl.remove('state-menu', 'state-playing', 'state-paused', 'state-gameover');
    cl.add('state-' + g.state);
    cl.toggle('mode-practice', g.mode === 'practice');
    cl.toggle('mode-arcade', g.mode !== 'practice');
    cl.toggle('touch-on', touchOn);
  }

  resetHudCache() {
    this.last = {};
    this._hudArt = { weapon: null, shield: null, emp: null, lives: null, dock: null, buffs: null, boss: null, combo: null, dash: -1, rocket: -1, drone: -1, droneCount: -1, bossW: -1 };
  }

  showMenu() {
    this.hideBanner();
    this.hideBossBar();
    this.disarmReset();
    this.resetHudCache();
    this.refreshRecords();
    this.syncToggles();
    this.showScreen('menu');
    this.syncStage();
  }

  startGame(mode, opts = {}) {
    this.lastRun = { mode, opts: { ...opts } };
    this.game.start(mode, opts);
    this.hideBanner();
    this.hideBossBar();
    this.showScreen(null);
    this.resetHudCache();
    this.syncStage();
    this._hudArt.lives = null;
  }

  pauseGame() {
    const g = this.game;
    if (g.state !== 'playing') return;
    g.pause();
    this.fillPauseStats();
    this.showScreen('pause');
    this.syncStage();
  }

  resumeGame() {
    const g = this.game;
    if (g.state !== 'paused') return;
    g.resume();
    this.showScreen(null);
    this.syncStage();
  }

  fillPauseStats() {
    const g = this.game;
    this.$('pause-score').textContent = fmt(Math.floor(g.score));
    this.$('pause-sector').textContent = pad2(g.wave);
    this.$('pause-time').textContent = fmtTime(g.runTime);
  }

  // ------------------------------------------------------------
  //  Menú
  // ------------------------------------------------------------
  refreshRecords() {
    const sc = this.game.scores;
    const a = fmt(sc.arcade || 0);
    const p = fmt(sc.practice || 0);
    this.$('menu-best-arcade').textContent = a;
    this.$('menu-best-practice').textContent = p;
    const sa = this.$('settings-best-arcade');
    const sp = this.$('settings-best-practice');
    if (sa) sa.textContent = a;
    if (sp) sp.textContent = p;
  }

  syncToggles() {
    const s = this.game.settings;
    document.querySelectorAll('[data-toggle]').forEach((el) => {
      const on = !!s[el.dataset.toggle];
      el.setAttribute('aria-checked', on ? 'true' : 'false');
      const st = el.querySelector('.tg-state');
      if (st) st.textContent = on ? 'SÍ' : 'NO';
    });
  }

  toggleSetting(key) {
    const g = this.game;
    if (!(key in g.settings)) return;
    g.settings[key] = !g.settings[key];
    this.audio.init();
    this.audio.resume();
    g.applySettings();
    this.syncToggles();
    this.audio.play('ui');
  }

  onResetRecords() {
    const btn = this.$('btn-reset-records');
    if (!this.resetArmed) {
      this.resetArmed = true;
      btn.classList.add('armed');
      btn.textContent = '¿SEGURO? PULSA OTRA VEZ';
      clearTimeout(this._resetTimer);
      this._resetTimer = setTimeout(() => this.disarmReset(), 3400);
      this.audio.play('ui');
      return;
    }
    this.disarmReset();
    this.game.scores.arcade = 0;
    this.game.scores.practice = 0;
    this.game.lastRecord = false;
    saveJSON(SCORES_KEY, this.game.scores);
    this.refreshRecords();
    this.audio.play('pickup');
  }

  disarmReset() {
    clearTimeout(this._resetTimer);
    this.resetArmed = false;
    const btn = this.$('btn-reset-records');
    if (btn) {
      btn.classList.remove('armed');
      btn.textContent = 'BORRAR RÉCORDS';
    }
  }

  paintMenuShip() {
    const canvas = this.$('menu-ship');
    if (!canvas) return;
    const w = 420, h = 230;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fondo del hangar
    const bg = ctx.createRadialGradient(210, 115, 10, 210, 115, 210);
    bg.addColorStop(0, 'rgba(26, 46, 110, 0.55)');
    bg.addColorStop(0.55, 'rgba(10, 16, 48, 0.3)');
    bg.addColorStop(1, 'rgba(4, 6, 20, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Estrellas
    let seed = 1337;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 46; i++) {
      const sx = rnd() * w, sy = rnd() * h, sr = rnd() * 1.3 + 0.3;
      ctx.globalAlpha = 0.25 + rnd() * 0.55;
      ctx.fillStyle = i % 5 === 0 ? '#ffd9f4' : i % 3 === 0 ? '#bff6ff' : '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Retícula decorativa
    ctx.save();
    ctx.translate(210, 115);
    ctx.strokeStyle = 'rgba(127, 242, 255, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 9]);
    ctx.beginPath(); ctx.arc(0, 0, 88, 0, TAU); ctx.stroke();
    ctx.setLineDash([2, 8]);
    ctx.strokeStyle = 'rgba(255, 63, 216, 0.2)';
    ctx.beginPath(); ctx.arc(0, 0, 104, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Trazos de disparo
    for (let i = 0; i < 5; i++) {
      const bx = 272 + (i % 2) * 34 + i * 16;
      const by = 115 + (i - 2) * 11 + (i % 2 ? 6 : -4);
      drawGlow(ctx, bx, by, 14, '#3ee8ff', 0.85);
      ctx.fillStyle = '#dffbff';
      ctx.beginPath();
      ctx.ellipse(bx, by, 12, 2.6, 0.06 * (i - 2), 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(62, 232, 255, 0.75)';
      ctx.beginPath();
      ctx.ellipse(bx + 2, by, 8, 3.6, 0.06 * (i - 2), 0, TAU);
      ctx.fill();
    }

    // Nave real (silueta de Player.draw) ampliada
    const stub = Object.create(Player.prototype);
    Object.assign(stub, {
      alive: true, invuln: 0, dashTime: 0, dashDirX: 1, dashDirY: 0, t: 1.3, overdrive: 0, roll: -0.05,
      x: 188, y: 115, shield: 5, permanentShield: false, maxShield: MAX_SHIELD, slow: 0, shieldFlash: 0, hitFlash: 0,
    });
    ctx.save();
    ctx.translate(188, 115);
    ctx.scale(1.5, 1.5);
    ctx.translate(-188, -115);
    stub.draw(ctx);
    ctx.restore();

    // Chispas del motor
    for (let i = 0; i < 9; i++) {
      const px = 140 - rnd() * 70;
      const py = 115 + (rnd() - 0.5) * 34;
      drawGlow(ctx, px, py, 6 + rnd() * 9, i % 2 ? '#3ee8ff' : '#9b6bff', 0.35 + rnd() * 0.4);
    }
  }

  // ------------------------------------------------------------
  //  Práctica: configuración previa
  // ------------------------------------------------------------
  buildPracticeSetup() {
    // Pips de sectores
    const pips = this.$('setup-sector-pips');
    let html = '';
    for (let n = 1; n <= PRACTICE_MAX_SECTOR; n++) {
      const boss = n % 5 === 0;
      html += `<i class="spip${boss ? ' boss' : ''}" data-sector="${n}" title="Sector ${pad2(n)} · ${sectorTag(n)}"></i>`;
    }
    pips.innerHTML = html;

    // Elección de arma
    const wrap = this.$('setup-weapons');
    let w = '';
    for (let i = 0; i < WEAPON_ORDER.length; i++) {
      const id = WEAPON_ORDER[i];
      const def = WEAPONS[id];
      w += `<button class="weapon-choice" type="button" data-weapon="${id}" style="--wcol:${def.color}" title="${def.name}: ${def.desc}">
        <canvas data-glyph="${id}" data-color="${def.color}" width="128" height="128" aria-hidden="true"></canvas>
        <span class="wc-name">${PICK_NAMES[id]}</span>
        <span class="wc-lv">Nv. 3</span>
      </button>`;
    }
    wrap.innerHTML = w;
    wrap.querySelectorAll('canvas[data-glyph]').forEach((c) => this.paintGlyph(c, c.dataset.glyph, c.dataset.color));
    this.renderPracticeSetup();
  }

  openPracticeSetup() {
    this.setup.sector = clamp(this.game.settings.practiceSector, 1, PRACTICE_MAX_SECTOR);
    this.setup.weapon = this.game.settings.practiceWeapon;
    this.renderPracticeSetup();
    this.showScreen('practice');
    this.audio.play('ui');
  }

  closePracticeSetup() {
    this.showScreen('menu');
    this.audio.play('ui');
  }

  setupSector(delta) {
    const next = clamp(this.setup.sector + delta, 1, PRACTICE_MAX_SECTOR);
    if (next === this.setup.sector) return;
    this.setup.sector = next;
    this.audio.play('ui');
    this.renderPracticeSetup();
  }

  renderPracticeSetup() {
    const n = this.setup.sector;
    const bossIndex = n % 5 === 0 ? Math.floor(n / 5) : 0;
    const bossKind = bossIndex ? (bossIndex % 2 === 1 ? 'hidra' : 'golem') : null;
    this.$('setup-sector-num').textContent = `SECTOR ${pad2(n)}`;
    this.$('setup-sector-tag').textContent = sectorTag(n);
    const bossEl = this.$('setup-sector-boss');
    bossEl.textContent = bossKind ? `JEFE: ${BOSSES[bossKind].name} · ${BOSSES[bossKind].title}` : 'Sin jefe · combate estándar';
    this.$('setup-sector-pips').parentElement.querySelector('.sector-stepper').classList.toggle('boss', !!bossKind);
    this.$('btn-sector-minus').disabled = n <= 1;
    this.$('btn-sector-plus').disabled = n >= PRACTICE_MAX_SECTOR;
    this.$('setup-sector-pips').querySelectorAll('.spip').forEach((p) => {
      p.classList.toggle('on', Number(p.dataset.sector) === n);
    });
    this.$('setup-weapons').querySelectorAll('.weapon-choice').forEach((b) => {
      b.classList.toggle('active', b.dataset.weapon === this.setup.weapon);
    });
  }

  // ------------------------------------------------------------
  //  Manual: arte generado
  // ------------------------------------------------------------
  paintGlyph(canvas, id, color) {
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.save();
    ctx.translate(64, 64);
    drawWeaponGlyph(ctx, id, 46, color);
    ctx.restore();
  }

  initHudArt() {
    // Arma del HUD
    this.paintGlyph(this.$('hud-glyph'), 'nova', WEAPONS.nova.color);

    // Celdas de escudo
    let s = '';
    for (let i = 0; i < MAX_SHIELD; i++) s += '<i class="cell"></i>';
    this.$('hud-shield').innerHTML = s;

    // Pips EMP
    let e = '';
    for (let i = 0; i < MAX_EMP; i++) e += '<i class="pip"></i>';
    this.$('hud-emp').innerHTML = e;

    // Muelle de armas de Práctica
    const dock = this.$('practice-dock');
    let d = '';
    WEAPON_ORDER.forEach((id, i) => {
      const def = WEAPONS[id];
      d += `<button class="dock-btn" type="button" data-weapon="${id}" style="--wcol:${def.color}" title="${def.name} [${i + 1}]">
        <span class="dk-key">${i + 1}</span>
        <canvas data-glyph="${id}" data-color="${def.color}" width="128" height="128" aria-hidden="true"></canvas>
        <span class="dk-name">${SHORT_NAMES[id]}</span>
      </button>`;
    });
    dock.innerHTML = d;
    dock.querySelectorAll('canvas[data-glyph]').forEach((c) => this.paintGlyph(c, c.dataset.glyph, c.dataset.color));
  }

  setManualTab(tab) {
    this.manualTab = tab;
    this.screens.manual.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
    this.screens.manual.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.dataset.panel === tab));
    const body = this.screens.manual.querySelector('.tab-body');
    if (body) body.scrollTop = 0;
  }

  openManual(tab) {
    if (tab) this.manualTab = tab;
    this.showScreen('manual');
    this.setManualTab(this.manualTab);
    this.audio.play('ui');
  }

  closeManual() {
    this.showScreen('menu');
    this.refreshRecords();
    this.audio.play('ui');
  }

  buildUpdatesPanel() {
    const versionEl = this.$('upd-version');
    if (versionEl) versionEl.textContent = `v${APP_VERSION}`;
    const buildEl = this.$('upd-build');
    if (buildEl) {
      buildEl.textContent = BUILD_TIME ? `Compilación: ${formatBuildTime(BUILD_TIME)}` : '';
    }
    const current = currentVersionEntry();
    const currentEl = this.$('upd-current');
    if (currentEl) {
      currentEl.innerHTML = current
        ? renderChangelogEntry(current, true)
        : '<p class="cl-p">No hay notas disponible para esta versión.</p>';
    }
    const historyEl = this.$('upd-history-list');
    if (historyEl) {
      historyEl.innerHTML = CHANGELOG_ENTRIES.length
        ? CHANGELOG_ENTRIES.map((entry) => renderChangelogEntry(entry, entry.version === APP_VERSION)).join('')
        : '<p class="cl-p">Todavía no hay historial de versiones.</p>';
    }
  }

  renderUpdateState(state = updateState) {
    const checkBtn = this.$('btn-check-update');
    const applyBtn = this.$('btn-apply-update');
    const statusEl = this.$('upd-status');
    const dot = this.$('menu-update-dot');
    if (checkBtn) {
      checkBtn.disabled = !!state.checking;
      checkBtn.textContent = state.checking ? 'BUSCANDO…' : 'BUSCAR ACTUALIZACIÓN';
    }
    if (applyBtn) {
      applyBtn.hidden = !state.updateAvailable;
      applyBtn.textContent = state.native ? 'DESCARGAR APK' : 'DESCARGAR ACTUALIZACIÓN';
      applyBtn.disabled = !!state.applying;
    }
    if (statusEl) {
      statusEl.className = `upd-status${state.status ? ' is-' + state.status : ''}`;
      statusEl.textContent = state.message || 'Pulsa «Buscar actualización» para consultar si hay una versión nueva.';
    }
    if (dot) dot.hidden = !state.updateAvailable;
  }

  buildManualArt() {
    if (this.manualBuilt) return;
    this.manualBuilt = true;

    // ---- Arsenal ----
    let html = '';
    WEAPON_ORDER.forEach((id) => {
      const def = WEAPONS[id];
      let levels = '';
      for (let lv = 1; lv <= 3; lv++) {
        levels += `<div class="ars-lv"><b>NV${lv}</b><span>${LEVEL_FMT[id](weaponStats(id, lv))}</span></div>`;
      }
      html += `<article class="ars-card" style="--wcol:${def.color}">
        <div class="ars-head">
          <canvas data-glyph="${id}" data-color="${def.color}" width="128" height="128" aria-hidden="true"></canvas>
          <div><div class="ars-name">${def.name}</div><div class="ars-tag">${WEAPON_TAGS[id]}</div></div>
        </div>
        <div class="ars-desc">${def.desc}</div>
        <div class="ars-levels">${levels}</div>
      </article>`;
    });
    const grid = this.$('arsenal-grid');
    grid.innerHTML = html;
    grid.querySelectorAll('canvas[data-glyph]').forEach((c) => this.paintGlyph(c, c.dataset.glyph, c.dataset.color));

    // ---- Bestiario ----
    const aCards = Object.keys(ASTEROIDS).map((id) => {
      const def = ASTEROIDS[id];
      const [desc, meta] = ASTEROID_DESC[id];
      return `<div class="bio-card" style="--bcol:${def.color}">
        <canvas data-bio="asteroid" data-kind="${id}" data-color="${def.color}" width="96" height="96" aria-hidden="true"></canvas>
        <div><div class="bio-name">${def.name}</div><div class="bio-desc">${desc}</div><div class="bio-meta">${meta}</div></div>
      </div>`;
    }).join('');
    const eCards = Object.keys(ENEMIES).map((id) => {
      const def = ENEMIES[id];
      const [desc, meta] = ENEMY_DESC[id];
      return `<div class="bio-card" style="--bcol:${def.color}">
        <canvas data-bio="enemy" data-kind="${id}" data-color="${def.color}" width="96" height="96" aria-hidden="true"></canvas>
        <div><div class="bio-name">${def.name}</div><div class="bio-desc">${desc}</div><div class="bio-meta">${meta}</div></div>
      </div>`;
    }).join('');
    const bCards = Object.keys(BOSSES).map((id) => {
      const def = BOSSES[id];
      const [desc, meta] = BOSS_DESC[id];
      return `<div class="bio-card" style="--bcol:${def.color}">
        <canvas data-bio="boss" data-kind="${id}" data-color="${def.color}" width="96" height="96" aria-hidden="true"></canvas>
        <div><div class="bio-name">${def.name} · ${def.title}</div><div class="bio-desc">${desc}</div><div class="bio-meta">${meta}</div></div>
      </div>`;
    }).join('');

    const body = this.$('bestiary-body');
    body.innerHTML = `
      <section>
        <div class="bio-section-title">METEORITOS</div>
        <div class="bio-grid">${aCards}</div>
      </section>
      <section>
        <div class="bio-section-title">NAVES ENEMIGAS</div>
        <div class="bio-grid">${eCards}</div>
      </section>
      <section>
        <div class="bio-section-title">JEFES DE SECTOR</div>
        <div class="bio-grid bosses">${bCards}</div>
      </section>`;
    body.querySelectorAll('canvas[data-bio]').forEach((c) => this.paintBioIcon(c, c.dataset.bio, c.dataset.kind, c.dataset.color));
  }

  // Iconos del bestiario dibujados a mano (48x48 lógicos, canvas 96x96)
  paintBioIcon(canvas, group, kind, color) {
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 48, 48);
    const poly = (pts, fill, stroke, lw = 1.6) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    const rad = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill(); };

    drawGlow(ctx, 24, 24, 24, color, 0.55);

    if (group === 'asteroid') {
      if (kind === 'rock') {
        poly([[9, 26], [13, 15], [23, 10], [35, 14], [40, 25], [34, 36], [21, 39], [12, 34]], '#241f3a', color, 2);
        rad(18, 22, 3.2); rad(29, 29, 2.4); rad(26, 17, 1.6);
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(15, 14); ctx.lineTo(24, 12); ctx.stroke();
      } else if (kind === 'magma') {
        poly([[8, 27], [13, 14], [24, 8], [37, 15], [41, 27], [33, 38], [19, 40], [11, 35]], '#3a1410', color, 2);
        ctx.strokeStyle = '#ffd27a';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(16, 18); ctx.lineTo(23, 24); ctx.lineTo(20, 31); ctx.moveTo(23, 24); ctx.lineTo(32, 19); ctx.lineTo(35, 29);
        ctx.stroke();
        drawGlow(ctx, 24, 27, 15, '#ff8a3d', 0.7);
      } else if (kind === 'cryo') {
        poly([[24, 5], [36, 19], [33, 36], [24, 43], [15, 36], [12, 19]], '#0e2a44', color, 2);
        ctx.strokeStyle = '#e8fbff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(24, 6); ctx.lineTo(24, 42); ctx.moveTo(13, 20); ctx.lineTo(35, 20); ctx.moveTo(24, 20); ctx.lineTo(16, 35); ctx.moveTo(24, 20); ctx.lineTo(32, 35);
        ctx.stroke();
      } else if (kind === 'basalt') {
        poly([[24, 6], [38, 14], [41, 28], [33, 40], [15, 40], [7, 28], [10, 14]], '#1c1236', color, 2);
        poly([[24, 16], [32, 21], [32, 30], [24, 35], [16, 30], [16, 21]], '#2c1b56', withAlpha(color, 0.9), 1.6);
        drawGlow(ctx, 24, 25, 12, color, 0.8);
        rad(24, 25, 3);
      } else if (kind === 'comet') {
        ctx.strokeStyle = withAlpha(color, 0.75);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          ctx.globalAlpha = 0.75 - i * 0.14;
          ctx.beginPath();
          ctx.moveTo(33, 20 + i * 1.5);
          ctx.lineTo(6 - i * 1.5, 34 + i * 2.6);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        rad(34, 19, 8);
        rad(32, 17, 3.2);
      } else {
        // gold
        poly([[24, 5], [29, 19], [43, 24], [29, 29], [24, 43], [19, 29], [5, 24], [19, 19]], color, '#fff6cf', 1.6);
        drawGlow(ctx, 24, 24, 14, '#fff3b0', 0.85);
        rad(24, 24, 3.4);
      }
    } else if (group === 'enemy') {
      if (kind === 'scout') {
        poly([[7, 24], [22, 17], [38, 20], [38, 28], [22, 31]], '#4a1620', color, 2);
        poly([[22, 18], [30, 8], [34, 19]], '#33101a', color, 1.4);
        poly([[22, 30], [30, 40], [34, 29]], '#33101a', color, 1.4);
        rad(14, 24, 2.6);
      } else if (kind === 'swarm') {
        poly([[16, 15], [32, 21], [36, 24], [32, 27], [16, 33], [25, 24]], '#4a3a10', color, 1.8);
        ctx.strokeStyle = withAlpha(color, 0.8);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(24, 22); ctx.lineTo(17, 9); ctx.moveTo(24, 26); ctx.lineTo(17, 39);
        ctx.stroke();
        rad(22, 24, 2.2);
      } else if (kind === 'fighter') {
        poly([[5, 24], [24, 18], [40, 14], [43, 24], [40, 34], [24, 30]], '#40113a', color, 2);
        poly([[22, 19], [30, 6], [36, 12], [30, 21]], '#2c0c2a', color, 1.5);
        poly([[22, 29], [30, 42], [36, 36], [30, 27]], '#2c0c2a', color, 1.5);
        rad(18, 24, 3);
      } else if (kind === 'turret') {
        poly([[16, 12], [32, 12], [40, 24], [32, 36], [16, 36], [8, 24]], '#3d2410', color, 2);
        ctx.strokeStyle = '#ffd9a8';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(22, 24); ctx.lineTo(5, 24); ctx.stroke();
        rad(26, 24, 4.5);
        ctx.strokeStyle = withAlpha(color, 0.7);
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(26, 24, 10, 0, TAU); ctx.stroke();
      } else if (kind === 'kamikaze') {
        poly([[6, 24], [22, 11], [40, 15], [42, 24], [40, 33], [22, 37]], '#4a0f1c', color, 2);
        ctx.strokeStyle = '#ffd0d6';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(10, 24); ctx.lineTo(36, 24); ctx.stroke();
        poly([[22, 13], [16, 6], [30, 12]], '#2e0912', color, 1.3);
        poly([[22, 35], [16, 42], [30, 36]], '#2e0912', color, 1.3);
        rad(12, 24, 2.8);
      } else if (kind === 'miner') {
        poly([[10, 24], [20, 13], [38, 15], [41, 24], [38, 33], [20, 35]], '#0e3a2c', color, 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(8, 22); ctx.moveTo(14, 32); ctx.lineTo(8, 26); ctx.stroke();
        rad(30, 24, 3.6);
        rad(10, 39, 4);
        ctx.strokeStyle = withAlpha(color, 0.8);
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + 0.4;
          ctx.beginPath(); ctx.moveTo(10 + Math.cos(a) * 5, 39 + Math.sin(a) * 5); ctx.lineTo(10 + Math.cos(a) * 7, 39 + Math.sin(a) * 7); ctx.stroke();
        }
      } else {
        // carrier
        poly([[4, 24], [18, 13], [34, 12], [44, 19], [44, 29], [34, 36], [18, 35]], '#21401a', color, 2);
        ctx.fillStyle = withAlpha(color, 0.55);
        for (let i = 0; i < 4; i++) ctx.fillRect(20 + i * 5, 21, 2.6, 6);
        rad(11, 24, 3.2);
        ctx.strokeStyle = withAlpha(color, 0.8);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(34, 12); ctx.lineTo(40, 7); ctx.moveTo(34, 36); ctx.lineTo(40, 41); ctx.stroke();
      }
    } else if (group === 'boss') {
      if (kind === 'hidra') {
        poly([[4, 24], [16, 14], [30, 9], [44, 15], [46, 24], [44, 33], [30, 39], [16, 34]], '#57143f', color, 2.2);
        poly([[8, 24], [18, 19], [24, 24], [18, 29]], '#ffd75e', '#fff0c0', 1.2);
        for (const s of [-1, 1]) {
          poly([[26, 24 + s * 10], [38, 24 + s * 17], [42, 24 + s * 12], [34, 24 + s * 6]], '#3a0d28', color, 1.4);
        }
        drawGlow(ctx, 33, 24, 12, '#ff5f9a', 0.9);
        rad(33, 24, 4.2);
        ctx.strokeStyle = withAlpha('#78e6ff', 0.85);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(33, 24, 8, 0.4, 2.2); ctx.stroke();
      } else {
        poly([[24, 5], [34, 9], [41, 18], [42, 29], [35, 39], [24, 44], [13, 39], [6, 29], [7, 18], [14, 9]], '#35161a', color, 2.2);
        ctx.strokeStyle = '#ffb347';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(12, 18); ctx.lineTo(20, 24); ctx.lineTo(16, 32);
        ctx.moveTo(36, 17); ctx.lineTo(29, 25); ctx.lineTo(34, 34);
        ctx.stroke();
        drawGlow(ctx, 24, 24, 16, '#ffb347', 0.9);
        rad(24, 24, 5.5);
        rad(24, 24, 2.6);
        ctx.fillStyle = '#fff6d6';
        ctx.beginPath(); ctx.ellipse(24, 24, 1.6, 3.2, 0, 0, TAU); ctx.fill();
      }
    }
  }

  // ------------------------------------------------------------
  //  Banner y barra de jefe
  // ------------------------------------------------------------
  banner(kicker, sub, kind = 'sector') {
    const el = this.$('banner');
    this.$('banner-kicker').textContent = kicker;
    this.$('banner-sub').textContent = sub || '';
    el.dataset.kind = kind;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  hideBanner() {
    clearTimeout(this._bannerTimer);
    this.$('banner').classList.remove('show');
  }

  hideBossBar() {
    this._hudArt.boss = null;
    const bar = this.$('bossbar');
    bar.classList.remove('show');
    bar.setAttribute('aria-hidden', 'true');
  }

  // ------------------------------------------------------------
  //  Resultados
  // ------------------------------------------------------------
  showResults(data) {
    const $ = this.$;
    $('res-kicker').textContent = data.kicker || '';
    $('res-title').textContent = data.title || 'FIN DE LA PARTIDA';
    $('res-record').classList.toggle('on', !!data.isRecord);
    $('res-sector').textContent = pad2(data.sector || 1);
    $('res-kills').textContent = fmt(data.kills || 0);
    $('res-time').textContent = fmtTime(data.time || 0);
    $('res-combo').textContent = '×' + fmtMult(data.bestCombo || 1);
    $('res-weapon').textContent = (WEAPONS[data.weapon] || WEAPONS.nova).name;
    $('res-best').textContent = fmt(data.record || 0);

    // Animar el contador de puntuación
    const target = Math.max(0, Math.floor(data.score || 0));
    const el = $('res-score');
    el.dataset.value = String(target);
    this._resToken++;
    const token = this._resToken;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || target === 0) {
      el.textContent = fmt(target);
    } else {
      el.textContent = '0';
      const t0 = performance.now();
      const dur = 850;
      const tick = (now) => {
        if (token !== this._resToken) return;
        const k = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(Math.round(target * e));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    this.hideBanner();
    this.hideBossBar();
    this.resetHudCache();
    this.refreshRecords();
    this.showScreen('results');
    this.syncStage();
  }

  // ------------------------------------------------------------
  //  HUD por frame
  // ------------------------------------------------------------
  _text(id, val) {
    if (this.last[id] === val) return;
    this.last[id] = val;
    const el = this.$(id);
    if (el) el.textContent = val;
  }

  updateHud(game) {
    this.syncStage();
    const p = game.player;
    if (!p) return;
    const mode = game.mode;

    // Marcador
    this._text('hud-score', fmt(Math.floor(game.score)));
    this._text('hud-best', fmt(game.scores[mode] || 0));
    this._text('hud-sector-num', `SECTOR ${pad2(game.wave)}`);
    const bossActive = !!(game.boss || game.pendingBoss);
    const bossKind = game.boss ? game.boss.kind : game.pendingBoss ? game.pendingBoss.kind : null;
    this._text('hud-sector-tag', bossKind ? BOSSES[bossKind].name : sectorTag(game.wave));
    if (this.last._secBoss !== bossActive) {
      this.last._secBoss = bossActive;
      this.stage.querySelector('.hud-sector').classList.toggle('boss', bossActive);
    }
    this._text('hud-mode', mode === 'practice' ? 'PRÁCTICA' : 'ARCADE');

    // Vidas
    const art = this._hudArt;
    const livesKey = mode === 'practice' ? 'inf' : String(Math.max(0, game.lives));
    if (art.lives !== livesKey) {
      art.lives = livesKey;
      const el = this.$('hud-lives');
      if (mode === 'practice') {
        el.innerHTML = '<span class="lives-inf">∞</span><span class="lives-tag">VIDAS</span>';
        el.title = 'Vidas infinitas';
      } else {
        let h = '';
        for (let i = 0; i < game.lives; i++) h += SHIP_SVG;
        el.innerHTML = h;
        el.title = `${game.lives} vidas`;
      }
    }
    const low = mode === 'arcade' && game.lives <= 2;
    if (this.last._lowLives !== low) {
      this.last._lowLives = low;
      this.$('hud-lives').classList.toggle('low', low);
    }

    // Arma
    const wKey = `${p.weapon}|${p.level}|${mode}`;
    if (art.weapon !== wKey) {
      art.weapon = wKey;
      const def = WEAPONS[p.weapon];
      this.$('hud-weapon-name').textContent = def.name;
      const pips = this.$('hud-weapon-pips').children;
      for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('on', i < p.level);
      const glyph = this.$('hud-glyph');
      glyph.style.color = def.color;
      this.paintGlyph(glyph, p.weapon, def.color);
    }
    if (art.dock !== p.weapon) {
      art.dock = p.weapon;
      this.$('practice-dock').querySelectorAll('.dock-btn').forEach((b) => b.classList.toggle('active', b.dataset.weapon === p.weapon));
    }

    // Escudo
    const shKey = `${mode}|${p.shield}|${p.maxShield}`;
    if (art.shield !== shKey) {
      art.shield = shKey;
      const wrap = this.$('hud-shield');
      wrap.classList.toggle('perm', !!p.permanentShield);
      wrap.classList.toggle('warn', !p.permanentShield && p.shield <= 1);
      const cells = wrap.children;
      for (let i = 0; i < cells.length; i++) cells[i].classList.toggle('on', i < p.shield);
    }

    // EMP
    const empKey = mode === 'practice' ? 'inf' : String(p.emp);
    if (art.emp !== empKey) {
      art.emp = empKey;
      const el = this.$('hud-emp');
      if (mode === 'practice') {
        el.innerHTML = '<span class="inf">∞</span>';
      } else {
        let h = '';
        for (let i = 0; i < MAX_EMP; i++) h += `<i class="pip${i < p.emp ? ' on' : ''}"></i>`;
        el.innerHTML = h;
      }
      const badge = this.$('t-special-count');
      if (badge) {
        badge.textContent = mode === 'practice' ? '∞' : String(p.emp);
        badge.classList.toggle('empty', mode === 'arcade' && p.emp <= 0);
      }
    }

    // Impulso
    const dashFrac = clamp(1 - p.dashCd / p.dashMaxCd, 0, 1);
    if (Math.abs(dashFrac - art.dash) > 0.015 || (dashFrac === 1 && art.dash !== 1)) {
      art.dash = dashFrac;
      this.$('hud-dash').style.width = `${Math.round(dashFrac * 100)}%`;
    }
    const dashReady = p.dashCd <= 0 && p.dashTime <= 0;
    if (this.last._dashReady !== dashReady) {
      this.last._dashReady = dashReady;
      this.$('hud-dash').parentElement.parentElement.classList.toggle('ready', dashReady);
    }

    // Cohetes tácticos
    const rocketFrac = clamp(1 - p.rocketCd / p.rocketMaxCd, 0, 1);
    if (Math.abs(rocketFrac - art.rocket) > 0.015 || (rocketFrac === 1 && art.rocket !== 1)) {
      art.rocket = rocketFrac;
      this.$('hud-rocket').style.width = `${Math.round(rocketFrac * 100)}%`;
    }
    const rocketReady = p.rocketCd <= 0;
    if (this.last._rocketReady !== rocketReady) {
      this.last._rocketReady = rocketReady;
      this.$('hud-rocket').parentElement.parentElement.classList.toggle('ready', rocketReady);
    }
    const rocketBadge = rocketReady ? '✓' : p.rocketCd.toFixed(1);
    if (art.rocketBadge !== rocketBadge) {
      art.rocketBadge = rocketBadge;
      const b = this.$('t-rocket-count');
      if (b) {
        b.textContent = rocketBadge;
        b.classList.toggle('empty', !rocketReady);
      }
    }

    // Dron auxiliar
    const droneActive = p.droneT > 0;
    const droneFrac = droneActive ? 1 : clamp(1 - p.droneCd / p.droneMaxCd, 0, 1);
    if (Math.abs(droneFrac - art.drone) > 0.015 || (droneFrac === 1 && art.drone !== 1)) {
      art.drone = droneFrac;
      this.$('hud-drone').style.width = `${Math.round(droneFrac * 100)}%`;
    }
    const droneReady = p.droneCd <= 0;
    if (this.last._droneReady !== droneReady || this.last._droneActive !== droneActive) {
      this.last._droneReady = droneReady;
      this.last._droneActive = droneActive;
      const meter = this.$('hud-drone').parentElement.parentElement;
      meter.classList.toggle('ready', droneReady);
      meter.classList.toggle('active', droneActive);
    }
    const droneBadge = droneActive ? `${Math.ceil(p.droneT)}` : droneReady ? `×${p.droneCount}` : `${Math.ceil(p.droneCd)}`;
    if (art.droneBadge !== droneBadge) {
      art.droneBadge = droneBadge;
      const b = this.$('t-drone-count');
      if (b) {
        b.textContent = droneBadge;
        b.classList.toggle('empty', !droneActive && !droneReady);
      }
    }
    if (art.droneCount !== p.droneCount) {
      art.droneCount = p.droneCount;
      const lbl = this.$('hud-drone-label');
      if (lbl) lbl.textContent = `DRON ×${p.droneCount}`;
    }

    // Combo
    const comboOn = game.combo >= 2;
    if (this.last._comboOn !== comboOn) {
      this.last._comboOn = comboOn;
      this.$('hud-combo').classList.toggle('on', comboOn);
    }
    if (comboOn) {
      const cKey = `${fmtMult(game.comboMult)}|${game.combo}`;
      if (art.combo !== cKey) {
        art.combo = cKey;
        this.$('hud-combo-mult').textContent = '×' + fmtMult(game.comboMult);
        this.$('hud-combo-count').textContent = `${game.combo} bajas`;
      }
      const frac = clamp(game.comboT / 2.6, 0, 1);
      if (Math.abs((art.comboBar ?? -1) - frac) > 0.01) {
        art.comboBar = frac;
        this.$('hud-combo-bar').style.transform = `scaleX(${frac.toFixed(3)})`;
      }
    }

    // Mejoras activas
    let buffs = '';
    if (p.retro) buffs += '<span class="buff" style="--bc:#ff4d6d">Retrodisparo</span>';
    if (p.droneT > 0) buffs += `<span class="buff" style="--bc:#7dffb0">Drones ×${p.droneCount} ${p.droneT.toFixed(1)} s</span>`;
    else if (p.droneCount > 1) buffs += `<span class="buff" style="--bc:#7dffb0">Drones ×${p.droneCount}</span>`;
    if (p.overdrive > 0) buffs += `<span class="buff" style="--bc:#ffb347">Sobrecarga ${p.overdrive.toFixed(1)} s</span>`;
    if (p.timewarp > 0) buffs += `<span class="buff" style="--bc:#7dffb0">Tiempo balístico ${p.timewarp.toFixed(1)} s</span>`;
    if (p.slow > 0) buffs += `<span class="buff" style="--bc:#8fe6ff">Congelado ${p.slow.toFixed(1)} s</span>`;
    if (art.buffs !== buffs) {
      art.buffs = buffs;
      this.$('hud-buffs').innerHTML = buffs;
    }

    // Barra del jefe
    const bar = this.$('bossbar');
    if (bossKind) {
      const boss = game.boss;
      const def = BOSSES[bossKind];
      const frac = boss ? clamp(boss.hpFrac, 0, 1) : 1;
      const phase = boss ? boss.phase : 1;
      const bKey = `${bossKind}|${phase}|${def.name}`;
      if (art.boss !== bKey) {
        art.boss = bKey;
        bar.dataset.boss = bossKind;
        this.$('boss-name').textContent = def.name;
        this.$('boss-title').textContent = def.title;
        this.$('boss-phase').textContent = `FASE ${phase}`;
        bar.classList.add('show');
        bar.setAttribute('aria-hidden', 'false');
      }
      if (Math.abs(frac - art.bossW) > 0.004 || frac === 0 || frac === 1) {
        art.bossW = frac;
        this.$('boss-fill').style.width = `${(frac * 100).toFixed(1)}%`;
      }
    } else if (art.boss !== null) {
      this.hideBossBar();
      art.bossW = -1;
    }
  }
}
