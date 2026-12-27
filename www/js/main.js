// ============================================================
//  VANGUARDIA NEBULAR · Arranque
// ============================================================
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { Game } from './game.js';
import { UI } from './ui.js';

const canvas = document.getElementById('game');
const audio = new AudioEngine();
const input = new Input(canvas);
const game = new Game(canvas, null, input, audio);
const ui = new UI(game);
game.ui = ui;

// Acceso para depuración y pruebas automatizadas
window.__VN__ = { game, ui, input, audio };

// Service worker solo en la web (en la app nativa de Capacitor no aplica)
const isNative = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !isNative) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
