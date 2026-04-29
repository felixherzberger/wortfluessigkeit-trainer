import { h, mount } from './dom.js';
import { renderTutorialInto } from './tutorial.js';

const STORE_KEY = 'wf-state';
const DEFAULT_STATE = { version: 1, settings: { soft_timer: true, length_filter: 'any' }, history: [], tutorial_completed: false };

export let state = loadState();
export let words = [];

export function loadState() {
  try { return Object.assign({}, DEFAULT_STATE, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); }
  catch { return { ...DEFAULT_STATE }; }
}
let saveTimer;
export function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => localStorage.setItem(STORE_KEY, JSON.stringify(state)), 200);
}

const SCREENS = ['home', 'tutorial', 'drill', 'sim', 'stats'];
function route() {
  const hash = (location.hash.slice(1) || 'home').toLowerCase();
  const target = SCREENS.includes(hash) ? hash : 'home';
  for (const s of SCREENS) document.getElementById(`screen-${s}`).classList.toggle('active', s === target);
  const root = document.getElementById(`screen-${target}`);
  if (target === 'home') renderHome(root);
  if (target === 'drill') renderDrill(root);
  if (target === 'sim') renderSim(root);
  if (target === 'stats') renderStats(root);
  if (target === 'tutorial') renderTutorial(root);
}

window.addEventListener('hashchange', route);

async function bootstrap() {
  const res = await fetch('./words.json');
  words = await res.json();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js').catch(err => console.warn('SW failed', err));
  }
  route();
}

function renderHome(root) {
  const last7 = state.history.filter(hist => Date.now() - hist.ts < 7 * 86400000);
  const correct = last7.filter(hist => hist.correct).length;
  mount(root,
    h('h1', null, 'Wortflüssigkeit'),
    h('nav', { class: 'home-nav' },
      h('a', { href: '#tutorial', class: 'btn-primary' }, 'Tutorial'),
      h('a', { href: '#drill', class: 'btn-primary' }, 'Drill'),
      h('a', { href: '#sim', class: 'btn-primary' }, 'Simulation'),
      h('a', { href: '#stats', class: 'btn-secondary' }, 'Statistik')
    ),
    last7.length ? h('section', { style: 'margin-top:2em' },
      h('div', { class: 'stat-row' }, h('span', null, 'Letzte 7 Tage'), h('span', null, `${correct}/${last7.length}`))
    ) : null
  );
}

function renderDrill(root) { mount(root, h('p', null, 'drill (stub)')); }
function renderSim(root) { mount(root, h('p', null, 'sim (stub)')); }
function renderStats(root) { mount(root, h('p', null, 'stats (stub)')); }
function renderTutorial(root) { renderTutorialInto(root, state, saveState); }

bootstrap();
