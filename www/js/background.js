// ============================================================
//  Fondo espacial: nebulosas, planetas, estrellas y estrellas fugaces
// ============================================================
import { W, H } from './config.js';
import { TAU, rand, pick } from './utils.js';
import { drawGlow } from './gfx.js';

// Las nebulosas se pintan con gradiente radial, no con sprites: medido en
// Chromium, un drawImage grande en modo aditivo sale 2-3x más caro que el
// gradiente, aunque el sprite se pre-renderice. El coste real es el área rellenada.
// Medidas del sprite de estela de las estrellas fugaces.
const TRAIL_W = 128;
const TRAIL_H = 16;

export class Background {
  constructor() {
    this.t = 0;
    this._baseCtx = null;
    this._baseGrad = null;

    // Estrellas: se agrupan por color para reducir los cambios de fillStyle
    this.stars = [];
    const layers = [
      { n: 74, speed: 16, size: [0.7, 1.4], alpha: [0.3, 0.6], streak: 0 },
      { n: 46, speed: 42, size: [1.1, 2.0], alpha: [0.45, 0.8], streak: 0 },
      { n: 22, speed: 105, size: [1.5, 2.5], alpha: [0.7, 1], streak: 1 },
    ];
    const palette = ['#ffffff', '#bfe9ff', '#ffd9f4', '#fff1b8', '#c9d4ff'];
    for (const L of layers) {
      for (let i = 0; i < L.n; i++) {
        this.stars.push({
          x: rand(0, W), y: rand(0, H), speed: L.speed * rand(0.85, 1.15),
          size: rand(L.size[0], L.size[1]), alpha: rand(L.alpha[0], L.alpha[1]),
          color: pick(palette), tw: rand(0, TAU), twSpeed: rand(1.2, 3.2), streak: L.streak,
        });
      }
    }
    this.stars.sort((a, b) => (a.color < b.color ? -1 : a.color > b.color ? 1 : 0));

    // Nebulosas: cada una guarda su gradiente radial para no recrearlo cada frame
    this.nebulas = [
      { x: W * 0.18, y: H * 0.28, r: 560, rgb: '86,38,214', a: 0.2, sx: 1.7, sy: 0.85, speed: 6, grad: null, gradCtx: null },
      { x: W * 0.62, y: H * 0.7, r: 620, rgb: '214,38,140', a: 0.12, sx: 1.5, sy: 0.9, speed: 9, grad: null, gradCtx: null },
      { x: W * 0.9, y: H * 0.22, r: 480, rgb: '24,130,190', a: 0.14, sx: 1.3, sy: 1.0, speed: 5, grad: null, gradCtx: null },
      { x: W * 0.42, y: H * 0.95, r: 520, rgb: '120,52,220', a: 0.12, sx: 1.8, sy: 0.7, speed: 4, grad: null, gradCtx: null },
    ];

    this.planets = [];
    this.planetTimer = 2;

    // Estrellas fugaces
    this._buildTrailSprite();
    this.shooting = [];
    this.shootTimer = rand(1.2, 3.2);
    this.shootDelay = 0;

    // Un planeta inicial para que el fondo luzca desde el menú
    this._spawnPlanet(W * 0.8, H * 0.34, 170, true);
  }

  _buildTrailSprite() {
    const sprite = document.createElement('canvas');
    sprite.width = TRAIL_W;
    sprite.height = TRAIL_H;
    const g = sprite.getContext('2d');
    // Degradado horizontal: cola transparente a la izquierda y cabeza brillante a la derecha
    const grad = g.createLinearGradient(0, 0, TRAIL_W, 0);
    grad.addColorStop(0, 'rgba(190,230,255,0)');
    grad.addColorStop(0.55, 'rgba(200,235,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = grad;
    g.fillRect(0, 0, TRAIL_W, TRAIL_H);
    // Borde vertical suave para que la estela no parezca un rectángulo duro
    const vgrad = g.createLinearGradient(0, 0, 0, TRAIL_H);
    vgrad.addColorStop(0, 'rgba(255,255,255,0)');
    vgrad.addColorStop(0.5, 'rgba(255,255,255,1)');
    vgrad.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = vgrad;
    g.fillRect(0, 0, TRAIL_W, TRAIL_H);
    this._trailSprite = sprite;
  }

  _spawnShootingStar() {
    const fromTop = Math.random() < 0.7;
    const x = fromTop ? rand(W * 0.45, W * 1.05) : W + rand(30, 140);
    const y = fromTop ? -rand(20, 90) : rand(0, H * 0.45);
    const ang = rand(0.32, 0.82); // inclinación hacia abajo-izquierda, como el scroll
    const sp = rand(640, 980);
    this.shooting.push({
      x, y, vx: -Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      len: rand(90, 190), w: rand(2.4, 4.2), glow: rand(11, 17),
      life: 0, maxLife: rand(0.85, 1.4),
    });
  }

  _spawnPlanet(x, y, r, ring) {
    const palettes = [
      ['#7c5cff', '#3b1f9e', '#120833', '#c9b6ff'],
      ['#ff7a8a', '#8f2a4f', '#2a0a1c', '#ffd0c9'],
      ['#4fd6ff', '#1a5c96', '#071a33', '#c8f2ff'],
      ['#ffb347', '#a2502a', '#33110a', '#ffe2b0'],
    ];
    const p = pick(palettes);
    this.planets.push({
      x, y, r, vx: ring ? -14 : -rand(18, 34), tilt: rand(-0.45, 0.45),
      c: { light: p[0], mid: p[1], dark: p[2], rim: p[3] }, hasRing: ring, alpha: 0.88,
    });
  }

  update(dt, speed = 1) {
    this.t += dt;
    for (const s of this.stars) {
      s.x -= s.speed * speed * dt;
      if (s.x < -14) {
        s.x = W + rand(0, 30);
        s.y = rand(0, H);
      }
    }
    for (const n of this.nebulas) {
      n.x -= n.speed * speed * dt;
      if (n.x < -n.r * n.sx) {
        n.x = W + n.r * n.sx;
        n.y = rand(0, H);
      }
    }
    this.planetTimer -= dt;
    if (this.planetTimer <= 0) {
      this.planetTimer = rand(17, 27);
      const r = rand(80, 190);
      const y = rand(110, H - 110);
      this._spawnPlanet(W + r * 2.2, y, r, r > 110 && Math.random() < 0.7);
    }
    for (const p of this.planets) p.x += p.vx * speed * dt;
    this.planets = this.planets.filter((p) => p.x + p.r * 2.3 > -50);

    // Estrellas fugaces: una cada pocos segundos, a veces en pareja
    this.shootTimer -= dt;
    if (this.shootTimer <= 0) {
      this.shootTimer = rand(2.8, 7.5);
      this._spawnShootingStar();
      if (Math.random() < 0.25) this.shootDelay = rand(0.2, 0.45);
    }
    if (this.shootDelay > 0) {
      this.shootDelay -= dt;
      if (this.shootDelay <= 0) {
        this.shootDelay = 0;
        this._spawnShootingStar();
      }
    }
    const sp = 0.55 + 0.45 * speed;
    for (const m of this.shooting) {
      m.life += dt;
      m.x += m.vx * sp * dt;
      m.y += m.vy * sp * dt;
    }
    this.shooting = this.shooting.filter(
      (m) => m.life < m.maxLife && m.x > -m.len - 40 && m.y < H + 60
    );
  }

  draw(ctx) {
    // Fondo base (gradiente cacheado: no se recrea cada frame)
    if (this._baseCtx !== ctx) {
      this._baseCtx = ctx;
      const base = ctx.createLinearGradient(0, 0, W, H);
      base.addColorStop(0, '#060417');
      base.addColorStop(0.5, '#0a0620');
      base.addColorStop(1, '#05030f');
      this._baseGrad = base;
    }
    ctx.fillStyle = this._baseGrad;
    ctx.fillRect(0, 0, W, H);

    // Nebulosas: gradiente radial cacheado por contexto y pintado en modo aditivo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const n of this.nebulas) {
      if (n.gradCtx !== ctx) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, n.r);
        g.addColorStop(0, `rgba(${n.rgb},${n.a})`);
        g.addColorStop(0.45, `rgba(${n.rgb},${n.a * 0.45})`);
        g.addColorStop(1, `rgba(${n.rgb},0)`);
        n.grad = g;
        n.gradCtx = ctx;
      }
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.scale(n.sx, n.sy);
      ctx.fillStyle = n.grad;
      ctx.beginPath();
      ctx.arc(0, 0, n.r, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Planetas: dibujarlos al vuelo sale más barato que un sprite con su caja
    // completa de anillos y transparencias (medido: 3-4x menos tiempo de fill).
    for (const p of this.planets) {
      drawGlow(ctx, p.x, p.y, p.r * 1.55, p.c.mid, 0.35 * p.alpha);
      ctx.save();
      ctx.translate(p.x, p.y);
      this._paintPlanet(ctx, p);
      ctx.restore();
    }

    // Estrellas (puntos de 1-3 px agrupados por color)
    let color = '';
    for (const s of this.stars) {
      if (s.color !== color) {
        ctx.fillStyle = s.color;
        color = s.color;
      }
      const tw = 0.72 + 0.28 * Math.sin(this.t * s.twSpeed + s.tw);
      ctx.globalAlpha = s.alpha * tw;
      if (s.streak && s.x < W - 40) {
        ctx.fillRect(s.x, s.y - s.size * 0.5, s.size + s.speed * 0.035, s.size);
      } else {
        const size = s.size * 1.5;
        ctx.fillRect(s.x - size * 0.5, s.y - size * 0.5, size, size);
      }
    }
    ctx.globalAlpha = 1;

    this._drawShootingStars(ctx);
  }

  _drawShootingStars(ctx) {
    if (!this.shooting.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.shooting) {
      const k = m.life / m.maxLife;
      const a = Math.min(1, k * 8) * (1 - k * k);
      if (a <= 0.01) continue;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(Math.atan2(m.vy, m.vx));
      ctx.globalAlpha = a;
      ctx.drawImage(this._trailSprite, -m.len, -m.w * 0.5, m.len, m.w);
      ctx.restore();
      ctx.globalAlpha = 1;
      drawGlow(ctx, m.x, m.y, m.glow, '#dff4ff', a * 0.9);
    }
    ctx.restore();
  }

  _paintPlanet(ctx, p) {
    const { r, tilt, alpha } = p;
    ctx.save();
    ctx.rotate(tilt);
    ctx.globalAlpha = alpha;

    const ringRx = r * 1.85;
    const ringRy = r * 0.46;
    if (p.hasRing) {
      // Parte trasera del anillo
      ctx.save();
      ctx.globalAlpha = alpha * 0.5;
      ctx.strokeStyle = p.c.rim;
      ctx.lineWidth = Math.max(4, r * 0.13);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx, ringRy, 0, Math.PI, TAU);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.32;
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx * 1.16, ringRy * 1.2, 0, Math.PI, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Cuerpo del planeta
    const g = ctx.createRadialGradient(-r * 0.38, -r * 0.38, r * 0.08, 0, 0, r);
    g.addColorStop(0, p.c.light);
    g.addColorStop(0.45, p.c.mid);
    g.addColorStop(1, p.c.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();

    // Bandas suaves y sombra nocturna
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.clip();
    ctx.globalAlpha = alpha * 0.2;
    ctx.fillStyle = p.c.rim;
    for (let i = 0; i < 4; i++) {
      const by = -r * 0.6 + i * r * 0.42 + Math.sin(i * 2.1) * r * 0.05;
      ctx.beginPath();
      ctx.ellipse(0, by, r * 1.1, r * (0.07 + i * 0.015), 0, 0, TAU);
      ctx.fill();
    }
    const sh = ctx.createLinearGradient(-r, 0, r, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(0.55, 'rgba(4,2,18,0)');
    sh.addColorStop(1, 'rgba(4,2,18,0.85)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = sh;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    // Parte delantera del anillo
    if (p.hasRing) {
      ctx.save();
      ctx.globalAlpha = alpha * 0.72;
      ctx.strokeStyle = p.c.rim;
      ctx.lineWidth = Math.max(4, r * 0.13);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx, ringRy, 0, 0, Math.PI);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.45;
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx * 1.16, ringRy * 1.2, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}
