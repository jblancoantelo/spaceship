// ============================================================
//  Director de oleadas: genera sectores procedurales
// ============================================================
import { W, H } from './config.js';
import { clamp, rand, pick, chance, weightedPick } from './utils.js';

const PATTERNS = {
  // Filas de drones exploradores
  scoutsLine(t, wave) {
    const n = Math.min(7, (wave <= 2 ? 4 : 5) + (wave >= 7 ? 1 : 0));
    const row = pick([155, 360, 555]) + rand(-25, 25);
    const events = [];
    for (let i = 0; i < n; i++) {
      events.push({ t: t + i * 0.2, type: 'enemy', kind: 'scout', y: clamp(row + (i % 2 ? 26 : -26) + rand(-12, 12), 95, H - 95) });
    }
    return { events, dur: (n - 1) * 0.2 + 1.1 };
  },

  // Formación en V
  scoutsV(t, wave) {
    const n = 5 + (wave >= 6 ? 2 : 0);
    const cy = rand(230, 490);
    const events = [];
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2;
      events.push({ t: t + Math.abs(k) * 0.085, type: 'enemy', kind: 'scout', y: clamp(cy + k * 50, 92, H - 92) });
    }
    return { events, dur: n * 0.085 + 1.0 };
  },

  // Enjambre de avispas
  swarmWave(t, wave) {
    const clusters = wave >= 7 ? 3 : 2;
    const events = [];
    for (let c = 0; c < clusters; c++) {
      const cy = rand(160, H - 160);
      for (let i = 0; i < 5; i++) {
        const y = clamp(cy + (i - 2) * 15 + (i % 2 ? 42 : -42) + rand(-8, 8), 95, H - 95);
        events.push({ t: t + c * 0.72 + i * 0.06, type: 'enemy', kind: 'swarm', y });
      }
    }
    return { events, dur: (clusters - 1) * 0.72 + 1.0 };
  },

  // Pareja (o trío) de cazas
  fighterPair(t, wave) {
    const n = wave >= 6 ? 3 : 2;
    const events = [];
    for (let i = 0; i < n; i++) {
      const y = n === 2 ? (i === 0 ? rand(170, 250) : rand(470, 550)) : 150 + i * 210 + rand(-30, 30);
      events.push({ t: t + i * 0.45, type: 'enemy', kind: 'fighter', y });
    }
    return { events, dur: n * 0.45 + 0.7 };
  },

  // Cinturón de meteoritos
  asteroidBelt(t, wave) {
    const count = 4 + Math.min(4, Math.floor(wave / 3)) + (chance(0.4) ? 1 : 0);
    const events = [];
    let y = rand(110, H - 110);
    for (let i = 0; i < count; i++) {
      const kind = pickAsteroidKind(wave);
      let size = 0;
      if (kind === 'rock') size = weightedPick([[2, 0.5], [1, 0.4], [0, 0.1]]);
      events.push({
        t: t + i * rand(0.3, 0.5), type: 'asteroid', kind, size,
        y: clamp(y, 100, H - 100), opts: { offset: rand(20, 140) },
      });
      y += rand(160, 280);
      if (y > H - 100) y = 100 + (y - (H - 100));
    }
    return { events, dur: count * 0.48 + 0.8 };
  },

  // Torreta(s) + rocas de cobertura
  turretTrio(t, wave) {
    const two = wave >= 6 || chance(0.35);
    const events = [];
    if (two) {
      events.push({ t, type: 'enemy', kind: 'turret', y: rand(160, 250) });
      events.push({ t: t + 0.5, type: 'enemy', kind: 'turret', y: rand(470, 560) });
    } else {
      events.push({ t, type: 'enemy', kind: 'turret', y: rand(180, 540) });
    }
    events.push({ t: t + 0.9, type: 'asteroid', kind: 'rock', size: 1, y: rand(150, 560), opts: { offset: 90 } });
    events.push({ t: t + 1.35, type: 'asteroid', kind: pick(['rock', 'comet', 'cryo']), size: 0, y: rand(130, 580), opts: { offset: 60 } });
    return { events, dur: 2.3 };
  },

  // Cuchillas kamikaze
  kamikazeDuo(t, wave) {
    const n = Math.min(4, 2 + (wave >= 8 ? 1 : 0) + (chance(0.3) ? 1 : 0));
    const events = [];
    for (let i = 0; i < n; i++) {
      const y = n === 1 ? 360 : 150 + (i / (n - 1)) * (H - 300) + rand(-30, 30);
      events.push({ t: t + i * 0.38, type: 'enemy', kind: 'kamikaze', y });
    }
    return { events, dur: n * 0.38 + 0.9 };
  },

  // Minador(es) + rocas
  miner(t, wave) {
    const n = wave >= 7 ? 2 : 1;
    const events = [];
    for (let i = 0; i < n; i++) events.push({ t: t + i * 0.85, type: 'enemy', kind: 'miner', y: rand(260, 460) });
    events.push({ t: t + 0.5, type: 'asteroid', kind: 'rock', size: 2, y: rand(140, 260), opts: { offset: 70 } });
    events.push({ t: t + 1.2, type: 'asteroid', kind: pickAsteroidKind(wave), size: 0, y: rand(460, 580), opts: { offset: 50 } });
    return { events, dur: n * 0.9 + 1.3 };
  },

  // Portanaves con escolta
  carrierEscort(t, wave) {
    const events = [
      { t, type: 'enemy', kind: 'carrier', y: rand(310, 410) },
      { t: t + 0.8, type: 'asteroid', kind: 'rock', size: 1, y: rand(150, 250), opts: { offset: 60 } },
      { t: t + 1.6, type: 'enemy', kind: 'fighter', y: rand(150, 230) },
      { t: t + 2.1, type: 'enemy', kind: 'fighter', y: rand(500, 580) },
    ];
    return { events, dur: 3.0 };
  },

  // Asalto combinado
  mixedAssault(t, wave) {
    const events = [
      { t, type: 'enemy', kind: 'fighter', y: rand(160, 260) },
      { t: t + 0.45, type: 'enemy', kind: 'fighter', y: rand(460, 560) },
      { t: t + 0.4, type: 'asteroid', kind: pickAsteroidKind(wave), size: 0, y: rand(300, 420), opts: { offset: 80 } },
      { t: t + 1.0, type: 'enemy', kind: 'miner', y: rand(280, 440) },
      { t: t + 1.4, type: 'asteroid', kind: 'rock', size: 1, y: rand(120, 220), opts: { offset: 40 } },
    ];
    if (wave >= 8) events.push({ t: t + 1.9, type: 'enemy', kind: 'kamikaze', y: rand(200, 520) });
    return { events, dur: 2.4 };
  },
};

function patternWeights(wave) {
  return [
    ['scoutsLine', wave <= 2 ? 5 : 3],
    ['scoutsV', wave <= 2 ? 3.4 : 2.4],
    ['asteroidBelt', wave === 1 ? 4.2 : 3.2],
    ['fighterPair', wave <= 2 ? 2 : 3.2],
    ['swarmWave', wave >= 2 ? 2.6 : 0],
    ['turretTrio', wave >= 2 ? 2.2 : 0],
    ['miner', wave >= 3 ? 2.2 : 0],
    ['kamikazeDuo', wave >= 3 ? 2.4 : 0],
    ['carrierEscort', wave >= 4 ? 1.8 : 0],
    ['mixedAssault', wave >= 5 ? 2.6 : 0],
  ];
}

function pickAsteroidKind(wave) {
  return weightedPick([
    ['rock', 58],
    ['magma', wave >= 2 ? 12 : 0],
    ['cryo', wave >= 2 ? 12 : 0],
    ['comet', wave >= 3 ? 9 : 0],
    ['basalt', wave >= 3 ? 6 : 0],
    ['gold', wave >= 2 ? 3 : 0],
  ]);
}

export function buildWave(wave, mode) {
  const groups = Math.min(mode === 'practice' ? 8 : 10, 3 + Math.floor(wave * (mode === 'practice' ? 0.58 : 0.72)));
  const events = [];
  let t = 1.9;
  let last = '';
  let hasCarrier = false;
  const weights = patternWeights(wave);

  for (let g = 0; g < groups; g++) {
    let id = 'scoutsLine';
    for (let tries = 0; tries < 6; tries++) {
      const cand = weightedPick(weights);
      if (cand === last) continue;
      if (cand === 'carrierEscort' && hasCarrier && groups < 9) continue;
      id = cand;
      break;
    }
    last = id;
    if (id === 'carrierEscort') hasCarrier = true;
    const { events: ev, dur } = PATTERNS[id](t, wave, mode);
    for (const e of ev) events.push(e);
    t += dur + rand(0.6, 1.25);
  }
  events.sort((a, b) => a.t - b.t);
  return events;
}

export class Director {
  constructor(wave, mode) {
    this.wave = wave;
    this.mode = mode;
    this.events = buildWave(wave, mode);
    this.idx = 0;
    this.t = 0;
    this.finished = this.events.length === 0;
  }

  update(dt, game) {
    this.t += dt;
    while (this.idx < this.events.length && this.events[this.idx].t <= this.t) {
      game.applySpawn(this.events[this.idx]);
      this.idx++;
    }
    if (this.idx >= this.events.length) this.finished = true;
  }
}
