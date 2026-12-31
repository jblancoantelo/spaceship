// ============================================================
//  Entrada: teclado + joystick táctil (mitad izquierda) + botones
// ============================================================
import { W, H, WEAPON_ORDER } from './config.js';

const KEYMAP = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  fire: ['Space', 'KeyJ'],
  dash: ['ShiftLeft', 'ShiftRight', 'KeyK'],
  special: ['KeyE', 'KeyL'],
  rocket: ['KeyQ', 'KeyU'],
  drone: ['KeyR'],
};

const CAPTURE_KEYS = ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.just = new Set();
    this.enabled = false; // solo se captura el joystick mientras se juega
    this.touch = { active: false, id: null, bx: 0, by: 0, cx: 0, cy: 0 };
    this.buttons = { fire: false, dash: false, special: false, rocket: false, drone: false };
    this.maxR = 72;
    this.usingTouch = false;
    this._bind();
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (this.enabled && CAPTURE_KEYS.includes(code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(code);
      if (!this.enabled) return;
      if (KEYMAP.dash.includes(code)) this.just.add('dash');
      if (KEYMAP.special.includes(code)) this.just.add('special');
      if (KEYMAP.rocket.includes(code)) this.just.add('rocket');
      if (KEYMAP.drone.includes(code)) this.just.add('drone');
      for (let i = 0; i < WEAPON_ORDER.length; i++) {
        if (code === 'Digit' + (i + 1) || code === 'Numpad' + (i + 1)) this.just.add('weapon' + i);
      }
      // Cualquier tecla de juego indica que no estamos usando táctil
      if (KEYMAP.fire.includes(code) || KEYMAP.left.includes(code) || KEYMAP.right.includes(code)) {
        this.usingTouch = false;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => this.resetState());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.resetState();
    });

    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => this._down(e));
    c.addEventListener('pointermove', (e) => this._move(e));
    const up = (e) => this._up(e);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('lostpointercapture', up);
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _logical(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * W,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * H,
    };
  }

  _down(e) {
    if (!this.enabled) return;
    if (e.pointerType === 'mouse') return; // el ratón no controla el joystick
    if (this.touch.active) return;
    const p = this._logical(e);
    this.usingTouch = true;
    this.touch = { active: true, id: e.pointerId, bx: p.x, by: p.y, cx: p.x, cy: p.y };
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* sin captura */
    }
    e.preventDefault();
  }

  _move(e) {
    if (!this.touch.active || e.pointerId !== this.touch.id) return;
    const p = this._logical(e);
    this.touch.cx = p.x;
    this.touch.cy = p.y;
    e.preventDefault();
  }

  _up(e) {
    if (!this.touch.active || e.pointerId !== this.touch.id) return;
    this.touch.active = false;
    this.touch.id = null;
  }

  // Botones en pantalla (llamados desde ui.js)
  pressButton(name) {
    if (!this.enabled) return;
    this.usingTouch = true;
    this.buttons[name] = true;
    if (name === 'dash' || name === 'special' || name === 'rocket' || name === 'drone') this.just.add(name);
  }

  releaseButton(name) {
    this.buttons[name] = false;
  }

  releaseAllButtons() {
    this.buttons.fire = false;
    this.buttons.dash = false;
    this.buttons.special = false;
    this.buttons.rocket = false;
    this.buttons.drone = false;
  }

  resetState() {
    this.keys.clear();
    this.touch.active = false;
    this.touch.id = null;
    this.releaseAllButtons();
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (!on) this.resetState();
  }

  // Vector de movimiento normalizado (-1..1). El joystick táctil tiene prioridad.
  axis() {
    let x = 0;
    let y = 0;
    if (KEYMAP.left.some((k) => this.keys.has(k))) x -= 1;
    if (KEYMAP.right.some((k) => this.keys.has(k))) x += 1;
    if (KEYMAP.up.some((k) => this.keys.has(k))) y -= 1;
    if (KEYMAP.down.some((k) => this.keys.has(k))) y += 1;

    if (this.touch.active) {
      const dx = this.touch.cx - this.touch.bx;
      const dy = this.touch.cy - this.touch.by;
      const m = Math.hypot(dx, dy);
      if (m > 9) {
        const k = Math.min(1, m / this.maxR);
        x = (dx / m) * k;
        y = (dy / m) * k;
      } else {
        x = 0;
        y = 0;
      }
    }
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    return { x, y };
  }

  fireHeld() {
    if (this.buttons.fire) return true;
    return KEYMAP.fire.some((k) => this.keys.has(k));
  }

  consumeJust(action) {
    if (this.just.has(action)) {
      this.just.delete(action);
      return true;
    }
    return false;
  }

  endFrame() {
    this.just.clear();
  }

  // Datos para dibujar el joystick en el canvas
  joyVisual() {
    if (!this.touch.active) return null;
    const dx = this.touch.cx - this.touch.bx;
    const dy = this.touch.cy - this.touch.by;
    const m = Math.hypot(dx, dy);
    const k = m > this.maxR ? this.maxR / m : 1;
    return { bx: this.touch.bx, by: this.touch.by, kx: this.touch.bx + dx * k, ky: this.touch.by + dy * k, mag: Math.min(1, m / this.maxR) };
  }
}
