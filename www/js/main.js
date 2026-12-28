// ============================================================
//  VANGUARDIA NEBULAR · Arranque
// ============================================================
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { initUpdates } from './update.js';

const canvas = document.getElementById('game');
const audio = new AudioEngine();
const input = new Input(canvas);
const game = new Game(canvas, null, input, audio);
const ui = new UI(game);
game.ui = ui;

// Acceso para depuración y pruebas automatizadas
window.__VN__ = { game, ui, input, audio };

// Service worker y actualizaciones (web PWA) o comprobación de releases (APK)
initUpdates();
