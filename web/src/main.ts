import './ui/styles.css';
import { GameEngine } from './engine/GameEngine';
import { HudController } from './ui/HudController';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLElement;

let hud: HudController | null = null;
const engine = new GameEngine(canvas, (snapshot) => {
  hud?.update(snapshot);
});
hud = new HudController(uiRoot, engine);

// Unlock Web Audio on first user touch/click anywhere
const unlockOnce = () => {
  engine.audio.unlock();
  window.removeEventListener('pointerdown', unlockOnce);
};
window.addEventListener('pointerdown', unlockOnce, { passive: true });
