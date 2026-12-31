// ============================================================
//  Utilidades de dibujo (brillos, glifos de armas, formas)
// ============================================================
import { TAU, withAlpha } from './utils.js';

const glowCache = new Map();

// Sprite de brillo radial pre-renderizado por color (mucho más rápido que crear gradientes cada frame)
export function glowSprite(color) {
  let c = glowCache.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, withAlpha(color, 0.95));
  grad.addColorStop(0.22, withAlpha(color, 0.6));
  grad.addColorStop(0.55, withAlpha(color, 0.18));
  grad.addColorStop(1, withAlpha(color, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
  glowCache.set(color, c);
  return c;
}

export function drawGlow(ctx, x, y, radius, color, alpha = 1) {
  const s = glowSprite(color);
  const prevA = ctx.globalAlpha;
  const prevOp = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = prevA * alpha;
  ctx.drawImage(s, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = prevA;
  ctx.globalCompositeOperation = prevOp;
}

// Igual que drawGlow pero sin guardar/restaurar (para bucles con composite ya configurado)
export function drawGlowRaw(ctx, x, y, radius, color, alpha = 1) {
  const s = glowSprite(color);
  const prevA = ctx.globalAlpha;
  ctx.globalAlpha = prevA * alpha;
  ctx.drawImage(s, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = prevA;
}

// Dibuja el glifo de un arma centrado en (0,0). El llamador ya ha hecho translate.
export function drawWeaponGlyph(ctx, id, s, color = '#ffffff') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (id) {
    case 'nova': {
      ctx.lineWidth = s * 0.2;
      for (const a of [-0.34, 0, 0.34]) {
        const cx = Math.cos(a);
        const sy = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(-s * 0.85 * cx, -s * 0.85 * sy);
        ctx.lineTo(s * 0.55 * cx, s * 0.55 * sy);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s * 0.82 * cx, s * 0.82 * sy, s * 0.16, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case 'prisma': {
      ctx.beginPath();
      ctx.moveTo(s * 1.0, 0);
      ctx.lineTo(s * 0.15, -s * 0.3);
      ctx.lineTo(-s * 0.9, -s * 0.13);
      ctx.lineTo(-s * 0.9, s * 0.13);
      ctx.lineTo(s * 0.15, s * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = s * 0.1;
      ctx.beginPath();
      ctx.moveTo(s * 0.55, -s * 0.6);
      ctx.lineTo(s * 0.8, -s * 0.6);
      ctx.moveTo(s * 0.7, s * 0.58);
      ctx.lineTo(s * 0.95, s * 0.58);
      ctx.stroke();
      break;
    }
    case 'enjambre': {
      const darts = [[-0.1, -0.62], [0.32, 0], [-0.1, 0.62]];
      for (const [dx, dy] of darts) {
        ctx.save();
        ctx.translate(dx * s, dy * s);
        ctx.beginPath();
        ctx.moveTo(s * 0.5, 0);
        ctx.lineTo(-s * 0.35, -s * 0.24);
        ctx.lineTo(-s * 0.15, 0);
        ctx.lineTo(-s * 0.35, s * 0.24);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'tesla': {
      ctx.lineWidth = s * 0.22;
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, -s * 0.7);
      ctx.lineTo(-s * 0.15, -s * 0.12);
      ctx.lineTo(-s * 0.55, s * 0.05);
      ctx.lineTo(s * 0.15, s * 0.3);
      ctx.lineTo(-s * 0.1, s * 0.82);
      ctx.lineTo(s * 0.85, s * 0.25);
      ctx.stroke();
      break;
    }
    case 'riel': {
      ctx.lineWidth = s * 0.17;
      for (const y of [-0.32, 0.32]) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.85, y * s);
        ctx.lineTo(s * 0.3, y * s);
        ctx.stroke();
      }
      ctx.lineWidth = s * 0.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.95, 0);
      ctx.lineTo(s * 0.6, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.35, -s * 0.42);
      ctx.lineTo(s * 0.95, 0);
      ctx.lineTo(s * 0.35, s * 0.42);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.6, 0, s * 0.16, 0, TAU);
      ctx.fill();
      break;
    }
    case 'metralla': {
      ctx.lineWidth = s * 0.16;
      for (const a of [-0.46, -0.16, 0.16, 0.46]) {
        const cx = Math.cos(a);
        const sy = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(s * 0.15 * cx, s * 0.15 * sy);
        ctx.lineTo(s * 0.95 * cx, s * 0.95 * sy);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s * 0.95 * cx, s * 0.95 * sy, s * 0.1, 0, TAU);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(-s * 0.3, 0, s * 0.3, 0, TAU);
      ctx.fill();
      break;
    }
    case 'retro': {
      ctx.lineWidth = s * 0.22;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.22, -s * 0.62);
        ctx.lineTo(dir * s * 0.72, 0);
        ctx.lineTo(dir * s * 0.22, s * 0.62);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.18, 0, TAU);
      ctx.fill();
      break;
    }
    case 'fusion':
    default: {
      ctx.lineWidth = s * 0.2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.6, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.22, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const a = -0.9 + i * 2.1;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * s * 0.86, Math.sin(a) * s * 0.86, s * 0.11, 0, TAU);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

// Silueta sencilla de nave (para iconos de vida, recogibles, etc.)
export function shipSilhouette(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(s * 0.25, -s * 0.22);
  ctx.lineTo(-s * 0.15, -s * 0.3);
  ctx.lineTo(-s * 0.65, -s * 0.52);
  ctx.lineTo(-s * 0.82, -s * 0.34);
  ctx.lineTo(-s * 0.62, 0);
  ctx.lineTo(-s * 0.82, s * 0.34);
  ctx.lineTo(-s * 0.65, s * 0.52);
  ctx.lineTo(-s * 0.15, s * 0.3);
  ctx.lineTo(s * 0.25, s * 0.22);
  ctx.closePath();
}

// Escudo: contorno con forma de escudo centrado en (0,0)
export function shieldPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.82, -s * 0.6);
  ctx.lineTo(s * 0.82, s * 0.12);
  ctx.quadraticCurveTo(s * 0.7, s * 0.72, 0, s);
  ctx.quadraticCurveTo(-s * 0.7, s * 0.72, -s * 0.82, s * 0.12);
  ctx.lineTo(-s * 0.82, -s * 0.6);
  ctx.closePath();
}

export function hexPath(ctx, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rot + (i / 6) * TAU;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// Rayo (para rayos Tesla y efectos)
export function boltPath(ctx, x1, y1, x2, y2, jag, rng = Math.random) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const segs = Math.max(3, Math.round(len / 34));
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (rng() - 0.5) * 2 * jag * (1 - Math.abs(t - 0.5) * 0.8);
    ctx.lineTo(x1 + dx * t + nx * off, y1 + dy * t + ny * off);
  }
  ctx.lineTo(x2, y2);
}

// Ajusta un número de 0..1 a color estilo neón (para textos canvas)
export function rgba(hex, a) {
  return withAlpha(hex, a);
}
