import './style.css';
import { init } from './core/index';
import { renderToCanvas, prefersReducedMotion } from './ui/render';
import { attachKeyboard, reroutePrompt } from './ui/input';
import type { StepInput } from './core/index';

const SEED = Number(new URLSearchParams(location.search).get('seed') ?? 1337);

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app missing');

app.innerHTML = `
  <main class="eq-shell">
    <header class="eq-header">
      <h1>EmberQuest</h1>
      <p class="eq-tagline">Every ember ignites and heats the map — reroute, gamble, survive.</p>
    </header>
    <div class="eq-stage">
      <canvas id="eq-canvas" width="640" height="480" aria-label="EmberQuest dungeon map"></canvas>
      <div class="eq-side">
        <div id="eq-prompt" class="eq-prompt" role="status" aria-live="polite"></div>
        <div id="eq-log" class="eq-log" aria-live="polite"></div>
        <div class="eq-controls">
          <h2>Controls</h2>
          <ul>
            <li><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move</li>
            <li><kbd>Space</kbd> / <kbd>Enter</kbd> wait a turn</li>
            <li><kbd>R</kbd> new run (re-seed)</li>
          </ul>
        </div>
      </div>
    </div>
  </main>
`;

const canvas = document.getElementById('eq-canvas') as HTMLCanvasElement;
const promptEl = document.getElementById('eq-prompt') as HTMLDivElement;
const logEl = document.getElementById('eq-log') as HTMLDivElement;

const reducedMotion = prefersReducedMotion();
let handle = init(SEED);
let lastDir: { dx: number; dy: number } | null = null;
let logLines: string[] = [];

function log(msg: string) {
  logLines = [msg, ...logLines].slice(0, 6);
  logEl.textContent = logLines.join('\n');
}

function draw(time = 0) {
  const state = handle.renderState();
  renderToCanvas(canvas, state, { reducedMotion, time });
  const prompt = reroutePrompt(state, lastDir);
  promptEl.textContent = prompt.show ? `⚠ ${prompt.reason}` : '';
  promptEl.classList.toggle('show', prompt.show);
}

function doStep(input: StepInput) {
  if (handle.renderState().status === 'won' || handle.renderState().status === 'lost') return;
  const result = handle.step(input);
  const dir = typeof input === 'string'
    ? { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0], wait: [0, 0] }[input]
    : [input.dx, input.dy];
  lastDir = dir ? { dx: dir[0], dy: dir[1] } : null;
  const parts: string[] = [];
  if (result.moved) parts.push('moved');
  if (result.damage > 0) parts.push(`took ${result.damage} dmg`);
  if (result.reason !== 'moved' && result.reason !== 'wait') parts.push(result.reason);
  log(parts.length ? `Turn ${result.turn}: ${parts.join(', ')}` : `Turn ${result.turn}`);
  draw(performance.now());
}

const detach = attachKeyboard(document, (input) => doStep(input));

document.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'r') {
    handle.dispose();
    const seed = Math.floor(Math.random() * 1e9);
    handle = init(seed);
    lastDir = null;
    logLines = [];
    log(`New run — seed ${seed}`);
    draw(performance.now());
  }
});

let raf = 0;
function loop(t: number) {
  if (!reducedMotion) draw(t);
  raf = requestAnimationFrame(loop);
}
draw(0);
if (!reducedMotion) raf = requestAnimationFrame(loop);

window.addEventListener('beforeunload', () => {
  cancelAnimationFrame(raf);
  detach();
  handle.dispose();
});
