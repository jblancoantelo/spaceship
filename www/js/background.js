// ============================================================
//  Fondo espacial: nebulosas, planetas y campo de estrellas
// ============================================================
import { W, H } from './config.js';
import { TAU, rand, pick } from './utils.js';
import { drawGlow } from './gfx.js';

export class Background {
  constructor() {
    this.t = 0;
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
    this.nebulas = [
      { x: W * 0.18, y: H * 0.28, r: 560, rgb: '86,38,214', a: 0.2, sx: 1.7, sy: 0.85, speed: 6 },
      { x: W * 0.62, y: H * 0.7, r: 620, rgb: '214,38,140', a: 0.12, sx: 1.5, sy: 0.9, speed: 9 },
      { x: W * 0.9, y: H * 0.22, r: 480, rgb: '24,130,190', a: 0.14, sx: 1.3, sy: 1.0, speed: 5 },
      { x: W * 0.42, y: H * 0.95, r: 520, rgb: '120,52,220', a: 0.12, sx: 1.8, sy: 0.7, speed: 4 },
    ];
    this.planets = [];
    this.planetTimer = 2;
    // Un planeta inicial para que el fondo luzca desde el menú
    this._spawnPlanet(W * 0.8, H * 0.34, 170, true);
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
  }

  draw(ctx) {
    // Fondo base
    const base = ctx.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, '#060417');
    base.addColorStop(0.5, '#0a0620');
    base.addColorStop(1, '#05030f');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    // Nebulosas
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const n of this.nebulas) {
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.scale(n.sx, n.sy);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, n.r);
      g.addColorStop(0, `rgba(${n.rgb},${n.a})`);
      g.addColorStop(0.45, `rgba(${n.rgb},${n.a * 0.45})`);
      g.addColorStop(1, `rgba(${n.rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, n.r, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Planetas
    for (const p of this.planets) this._drawPlanet(ctx, p);

    // Estrellas
    for (const s of this.stars) {
      const tw = 0.72 + 0.28 * Math.sin(this.t * s.twSpeed + s.tw);
      const a = s.alpha * tw;
      ctx.globalAlpha = a;
      ctx.fillStyle = s.color;
      if (s.streak && s.x < W - 40) {
        ctx.fillRect(s.x, s.y - s.size * 0.5, s.size + s.speed * 0.035, s.size);
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.75, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  _drawPlanet(ctx, p) {
    const { x, y, r } = p;
    const tilt = p.tilt;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.globalAlpha = p.alpha;

    // Halo atmosférico
    drawGlow(ctx, 0, 0, r * 1.55, p.c.mid, 0.35);

    const ringRx = r * 1.85;
    const ringRy = r * 0.46;
    if (p.hasRing) {
      // Parte trasera del anillo
      ctx.save();
      ctx.globalAlpha = p.alpha * 0.5;
      ctx.strokeStyle = p.c.rim;
      ctx.lineWidth = Math.max(4, r * 0.13);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx, ringRy, 0, Math.PI, TAU);
      ctx.stroke();
      ctx.globalAlpha = p.alpha * 0.32;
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

    // Bandas suaves
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.clip();
    ctx.globalAlpha = p.alpha * 0.2;
    ctx.fillStyle = p.c.rim;
    for (let i = 0; i < 4; i++) {
      const by = -r * 0.6 + i * r * 0.42 + Math.sin(i * 2.1) * r * 0.05;
      ctx.beginPath();
      ctx.ellipse(0, by, r * 1.1, r * (0.07 + i * 0.015), 0, 0, TAU);
      ctx.fill();
    }
    // Sombra nocturna
    const sh = ctx.createLinearGradient(-r, 0, r, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(0.55, 'rgba(4,2,18,0)');
    sh.addColorStop(1, 'rgba(4,2,18,0.85)');
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = sh;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    // Parte delantera del anillo
    if (p.hasRing) {
      ctx.save();
      ctx.globalAlpha = p.alpha * 0.72;
      ctx.strokeStyle = p.c.rim;
      ctx.lineWidth = Math.max(4, r * 0.13);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx, ringRy, 0, 0, Math.PI);
      ctx.stroke();
      ctx.globalAlpha = p.alpha * 0.45;
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx * 1.16, ringRy * 1.2, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}
