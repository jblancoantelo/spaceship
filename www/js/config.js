// ============================================================
//  VANGUARDIA NEBULAR · Configuración y balance
// ============================================================

export const W = 1280;
export const H = 720;

export const ARCADE_LIVES = 5;
export const MAX_SHIELD = 5;
export const START_SHIELD = 3;
export const MAX_EMP = 3;
export const EXTRA_LIFE_EVERY = 30000;
export const PRACTICE_MAX_SECTOR = 25;

export const WEAPON_ORDER = ['nova', 'prisma', 'enjambre', 'tesla', 'fusion', 'riel', 'metralla'];

export const WEAPONS = {
  nova: {
    name: 'Pulso Nova',
    color: '#3ee8ff',
    desc: 'Abanico de plasma. Equilibrado y fiable a cualquier distancia.',
  },
  prisma: {
    name: 'Láser Prisma',
    color: '#b388ff',
    desc: 'Haz perforante que atraviesa varios objetivos en línea.',
  },
  enjambre: {
    name: 'Misiles Enjambre',
    color: '#ffb347',
    desc: 'Misiles guiados con explosión en área. Ideales contra blancos escurridizos.',
  },
  tesla: {
    name: 'Arco Tesla',
    color: '#8dff6a',
    desc: 'Rayo encadenado de corto alcance que salta entre enemigos cercanos.',
  },
  fusion: {
    name: 'Cañón de Fusión',
    color: '#ff5fa2',
    desc: 'Orbe lento que detona en una gran explosión. Devastador contra grupos.',
  },
  riel: {
    name: 'Cañón de Riel',
    color: '#ffd75e',
    desc: 'Dardo hipersónico que atraviesa varios objetivos en fila. Potente pero lento.',
  },
  metralla: {
    name: 'Metralla',
    color: '#ff6f61',
    desc: 'Abanico de perdigones de corto alcance. Devastadora a bocajarro.',
  },
};

// Complementos que se lanzan a voluntad con su propia tecla o botón
export const ROCKET = {
  name: 'Cohetes Tácticos',
  color: '#ff7a59',
  count: 2,
  damage: 3.5,
  splash: 4.5,
  splashRadius: 92,
  speed: 1040,
  maxSpeed: 1380,
  cooldownPractice: 1.0,
  cooldownArcade: 2.8,
};

export const DRONE = {
  name: 'Dron Auxiliar',
  color: '#7dffb0',
  max: 10,
  start: 1,
  duration: 10,
  fireCd: 0.32,
  damage: 1.1,
  range: 620,
  speed: 980,
  cooldownPractice: 6.0,
  cooldownArcade: 13.0,
};

// Estadísticas de arma según nivel (1..3)
export function weaponStats(id, lvl) {
  const L = Math.max(1, Math.min(3, lvl | 0));
  switch (id) {
    case 'prisma':
      return {
        cd: [0.24, 0.21, 0.18][L - 1],
        damage: [2.2, 2.8, 3.4][L - 1],
        pierce: [3, 4, 5][L - 1],
        speed: 1600,
      };
    case 'enjambre':
      return {
        cd: [0.46, 0.42, 0.38][L - 1],
        count: [2, 3, 4][L - 1],
        damage: [2.0, 2.4, 2.8][L - 1],
        splash: [0.85, 1.05, 1.25][L - 1],
        splashRadius: [52, 58, 64][L - 1],
        speed: 560,
      };
    case 'tesla':
      return {
        cd: [0.10, 0.095, 0.09][L - 1],
        damage: [0.42, 0.52, 0.64][L - 1],
        range: [340, 390, 440][L - 1],
        chain: [2, 3, 4][L - 1],
        chainRange: 175,
        decay: 0.8,
      };
    case 'fusion':
      return {
        cd: [0.60, 0.56, 0.50][L - 1],
        damage: [3.0, 4.0, 5.0][L - 1],
        splash: [2.0, 2.6, 3.2][L - 1],
        splashRadius: [92, 112, 132][L - 1],
        speed: 560,
      };
    case 'riel':
      return {
        cd: [0.42, 0.36, 0.30][L - 1],
        damage: [6.0, 7.5, 9.0][L - 1],
        pierce: [3, 4, 5][L - 1],
        speed: 2200,
      };
    case 'metralla':
      return {
        cd: [0.40, 0.36, 0.32][L - 1],
        count: [5, 7, 9][L - 1],
        damage: [1.0, 1.15, 1.3][L - 1],
        spread: 0.62,
        speed: 860,
      };
    case 'nova':
    default:
      return {
        cd: [0.155, 0.142, 0.13][L - 1],
        count: [3, 4, 5][L - 1],
        damage: [1.0, 1.25, 1.5][L - 1],
        spread: [0.24, 0.29, 0.34][L - 1],
        speed: 980,
      };
  }
}

// ------------------------------------------------------------
//  Enemigos
// ------------------------------------------------------------
export const ENEMIES = {
  scout: { name: 'Dron Explorador', hp: 2, radius: 17, score: 100, drop: 0.07, collide: 1, color: '#ff6b5e' },
  swarm: { name: 'Avispa', hp: 1, radius: 13, score: 70, drop: 0.03, collide: 1, color: '#ffd23e' },
  fighter: { name: 'Caza Vanguardia', hp: 5, radius: 24, score: 160, drop: 0.16, collide: 1, color: '#ff4fd8' },
  turret: { name: 'Torreta Orbitante', hp: 10, radius: 30, score: 240, drop: 0.30, collide: 1, color: '#ff9a3d' },
  kamikaze: { name: 'Cuchilla Kamikaze', hp: 3, radius: 20, score: 200, drop: 0.12, collide: 2, color: '#ff3b5c' },
  miner: { name: 'Minador Sombrío', hp: 7, radius: 26, score: 220, drop: 0.25, collide: 1, color: '#59f0b0' },
  carrier: { name: 'Portanaves Hércules', hp: 30, radius: 56, score: 500, drop: 1.0, collide: 2, color: '#9be564' },
};

// ------------------------------------------------------------
//  Meteoritos (índice de tamaño: 0 = fragmento, 1 = mediano, 2 = grande)
// ------------------------------------------------------------
export const ASTEROIDS = {
  rock: {
    name: 'Roca Ferrosa', color: '#9a8fb5', maxSize: 2,
    radius: [15, 28, 45], hp: [1.5, 3, 6], score: [20, 35, 60], collide: [1, 1, 2], drop: 0.045,
  },
  magma: {
    name: 'Roca Ígnea', color: '#ff7a2f', maxSize: 0,
    radius: [40], hp: [8], score: [140], collide: [2], drop: 0.12,
  },
  cryo: {
    name: 'Cristal de Escarcha', color: '#7fe3ff', maxSize: 0,
    radius: [36], hp: [9], score: [150], collide: [1], drop: 0.12,
  },
  basalt: {
    name: 'Núcleo de Basalto', color: '#b07dff', maxSize: 0,
    radius: [60], hp: [26], score: [300], collide: [3], drop: 1.0,
  },
  comet: {
    name: 'Cometa Errante', color: '#aef4ff', maxSize: 0,
    radius: [22], hp: [3], score: [120], collide: [1], drop: 0.05,
  },
  gold: {
    name: 'Reliquia Dorada', color: '#ffd75e', maxSize: 0,
    radius: [28], hp: [5], score: [500], collide: [1], drop: 1.0,
  },
};

// ------------------------------------------------------------
//  Mejoras / recogibles
// ------------------------------------------------------------
export const PICKUPS = {
  shield: { name: 'Escudo', color: '#4fe9ff' },
  retro: { name: 'Retrodisparo', color: '#ff4d6d' },
  drone: { name: 'Dron Auxiliar', color: '#7dffb0' },
  emp: { name: 'Pulso EMP', color: '#c49bff' },
  overdrive: { name: 'Sobrecarga', color: '#ffb347' },
  timewarp: { name: 'Tiempo Balístico', color: '#7dffb0' },
  life: { name: 'Vida Extra', color: '#ff6b8b' },
};

export const BUFF_DURATION = { overdrive: 8, timewarp: 4.5 };

export const BOSSES = {
  hidra: { name: 'HIDRA-9', title: 'Acorazado de asalto', color: '#ff4f7e' },
  golem: { name: 'GÓLEM MAGMA', title: 'Núcleo viviente', color: '#ff8a3d' },
};

export const SECTOR_TAGS = [
  'Órbita exterior', 'Polvo estelar', 'Patrulla fronteriza', 'Cinturón de escombros',
  'Lluvia de meteoros', 'Zona de guerra', 'Tormenta de iones', 'Vacío profundo',
  'Nido de avispas', 'Fractura de hielo', 'Campo minado', 'Eco de la nebulosa',
];

export function sectorTag(wave) {
  return SECTOR_TAGS[(Math.max(1, wave) - 1) % SECTOR_TAGS.length];
}

// Escalado de dificultad
export function difficultyMul(wave, mode) {
  const per = mode === 'practice' ? 0.055 : 0.085;
  return 1 + (Math.max(1, wave) - 1) * per;
}

export function enemyHpScale(wave, mode) {
  const per = mode === 'practice' ? 0.05 : 0.075;
  return Math.min(2.7, 1 + (Math.max(1, wave) - 1) * per);
}

export function enemyBulletSpeed(wave, mode) {
  const per = mode === 'practice' ? 0.008 : 0.014;
  return Math.min(1.55, 1 + (Math.max(1, wave) - 1) * per);
}

// Colores de la interfaz (para canvas)
export const C = {
  cyan: '#3ee8ff',
  magenta: '#ff3fd8',
  violet: '#9b6bff',
  amber: '#ffb347',
  green: '#7dffb0',
  red: '#ff4d6d',
  white: '#e8f6ff',
  hud: '#9fd8ff',
  orange: '#ff8a3d',
  gold: '#ffd75e',
  ice: '#8fe6ff',
};
