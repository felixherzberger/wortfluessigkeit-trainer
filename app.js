import { h, mount } from './dom.js';
import { pickItem, scoreAnswer, computeStats, shuffle, pickDistractorsForItem } from './app-engine.js';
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

let drillState = null;
let softTimerHandle = null;

function renderDrill(root) {
  if (!words.length) { mount(root, h('p', null, 'Lade Wörter…')); return; }
  startDrillItem(root);
}

function startDrillItem(root) {
  const item = pickItem(words, state.settings);
  const tiles = [...item.scrambled].map((ch, i) => ({ ch, i, x: 0, y: 0, positioned: false }));
  const choices = [...shuffle([item.first_letter, ...pickDistractorsForItem(item)]), '__NONE__'];
  drillState = { item, tiles, startTs: performance.now(), choices, finished: false, root };
  drawDrill();
  startSoftTimer();
}

// Free-form word cloud: each tile has absolute x/y inside its container.
// Drag updates the tile's coords directly — no slots, no drop targets.
// setPointerCapture keeps move events flowing even when the finger leaves
// the tile; touch-action:none on the cloud disables browser scroll-hijacking.
const TILE_W = 56, TILE_H = 64;

function makeCloudDraggable(el, tile, cloud) {
  let pid = -1, startPx, startPy, startTx, startTy, dragging = false;

  el.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (drillState && drillState.finished) return;
    e.preventDefault();
    pid = e.pointerId;
    startPx = e.clientX; startPy = e.clientY;
    startTx = tile.x; startTy = tile.y;
    dragging = false;
    el.setPointerCapture(pid);
    el.style.zIndex = '10';
  });

  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const dx = e.clientX - startPx, dy = e.clientY - startPy;
    if (!dragging) {
      if (Math.hypot(dx, dy) < 4) return;
      dragging = true;
      el.classList.add('dragging');
    }
    const rect = cloud.getBoundingClientRect();
    tile.x = clamp(startTx + dx, 0, rect.width - TILE_W);
    tile.y = clamp(startTy + dy, 0, rect.height - TILE_H);
    el.style.left = tile.x + 'px';
    el.style.top = tile.y + 'px';
  });

  function end(e) {
    if (e.pointerId !== pid) return;
    pid = -1;
    el.classList.remove('dragging');
    el.style.zIndex = '';
    dragging = false;
  }
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function layoutCloud(cloud, tiles) {
  const rect = cloud.getBoundingClientRect();
  const w = rect.width || 360;
  const h = rect.height || 240;
  const n = tiles.length;
  // Spread across two slightly offset rows so letters don't sit in a perfect line.
  const cols = n;
  const per = Math.max(TILE_W + 4, (w - 8) / cols);
  const totalW = per * cols;
  const startX = Math.max(4, (w - totalW) / 2);
  const baseY = Math.max(12, h * 0.18);
  for (let i = 0; i < n; i++) {
    if (tiles[i].positioned) continue;
    tiles[i].x = Math.round(startX + i * per + (per - TILE_W) / 2);
    tiles[i].y = Math.round(baseY + (i % 2 === 0 ? 0 : 18));
    tiles[i].positioned = true;
  }
}

function drawDrill() {
  const ds = drillState;
  const cloud = h('div', { class: 'word-cloud' });
  const buttons = h('div', { class: 'answer-buttons' },
    ds.choices.map(c => h('button', {
      onclick: () => onAnswerClick(c)
    }, c === '__NONE__' ? 'Keine' : c))
  );
  const timer = h('div', { class: 'timer-bar' }, h('div'));
  mount(ds.root,
    h('a', { href: '#home', class: 'btn-secondary', style: 'display:inline-block;padding:.4em .8em;font-size:.9rem' }, '← Home'),
    timer, cloud, buttons,
    h('div', { class: 'feedback', hidden: true })
  );
  // Layout requires the cloud to be in the DOM so we can measure its width.
  layoutCloud(cloud, ds.tiles);
  for (const t of ds.tiles) {
    const el = h('div', {
      class: 'tile cloud-tile',
      style: `left:${t.x}px;top:${t.y}px;width:${TILE_W}px;height:${TILE_H}px`
    }, t.ch);
    makeCloudDraggable(el, t, cloud);
    cloud.appendChild(el);
  }
}

function onAnswerClick(choice) {
  const ds = drillState; if (ds.finished) return;
  ds.finished = true;
  stopSoftTimer();
  const elapsed = performance.now() - ds.startTs;
  const picked = choice === '__NONE__' ? '__NONE__' : choice;
  const result = scoreAnswer(ds.item, picked, elapsed);
  state.history.push({ id: ds.item.id, mode: 'drill', ts: Date.now(), correct: result.correct, ms: Math.round(elapsed), answered_first_letter: picked });
  if (state.history.length > 5000) state.history = state.history.slice(-5000);
  saveState();
  showFeedback(result, ds.item, elapsed);
}

function showFeedback(result, item, elapsed) {
  const fb = drillState.root.querySelector('.feedback');
  fb.hidden = false;
  fb.className = `feedback ${result.correct ? 'good' : 'bad'}`;
  mount(fb,
    h('div', null,
      h('strong', null, result.correct ? 'Richtig' : 'Falsch'),
      ` — Lösung: `, h('strong', null, item.answer), ` (${(elapsed/1000).toFixed(1)}s, +${result.points})`
    ),
    h('div', { class: 'tag-row' }, item.tags.map(t => h('span', { class: 'tag' }, t))),
    h('button', { style: 'margin-top:12px', onclick: () => startDrillItem(drillState.root) }, 'Nächstes Wort')
  );
}

function startSoftTimer() {
  if (softTimerHandle) cancelAnimationFrame(softTimerHandle);
  if (!drillState || drillState.finished) return;
  const start = drillState.startTs;
  const barEl = drillState.root.querySelector('.timer-bar');
  function tick() {
    if (!drillState || drillState.finished) return;
    const elapsed = (performance.now() - start) / 1000;
    const inner = barEl.querySelector('div');
    inner.style.width = Math.min(100, (elapsed / 80) * 100) + '%';
    barEl.classList.toggle('warn', elapsed >= 60 && elapsed < 80);
    barEl.classList.toggle('danger', elapsed >= 80);
    softTimerHandle = requestAnimationFrame(tick);
  }
  softTimerHandle = requestAnimationFrame(tick);
}
function stopSoftTimer() { if (softTimerHandle) cancelAnimationFrame(softTimerHandle); softTimerHandle = null; }

let simState = null;

function renderSim(root) {
  if (!simState || simState.finished) startNewSim(root);
  drawSim();
}

function startNewSim(root) {
  const pool = [...words];
  const items = [];
  while (items.length < 15 && pool.length) {
    items.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  simState = {
    items, root,
    answers: Array(items.length).fill(null),
    cursor: 0,
    startTs: performance.now(),
    durationMs: 20 * 60 * 1000,
    finished: false,
    timeEl: null,
    intervalHandle: setInterval(simTick, 1000)
  };
}

function simTick() {
  if (!simState || simState.finished) return;
  const elapsed = performance.now() - simState.startTs;
  if (elapsed >= simState.durationMs) { finishSim(); return; }
  if (simState.timeEl) simState.timeEl.textContent = formatSimTime(elapsed);
}

function formatSimTime(elapsed) {
  const remaining = Math.max(0, simState.durationMs - elapsed);
  const m = Math.floor(remaining / 60000), s = Math.floor((remaining % 60000) / 1000);
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function drawSim() {
  if (simState.finished) return drawSimReport();
  const elapsed = performance.now() - simState.startTs;
  const item = simState.items[simState.cursor];
  if (!simState.choicesByCursor) simState.choicesByCursor = {};
  if (!simState.choicesByCursor[simState.cursor]) {
    simState.choicesByCursor[simState.cursor] = [...shuffle([item.first_letter, ...pickDistractorsForItem(item)]), '__NONE__'];
  }
  const choices = simState.choicesByCursor[simState.cursor];
  const timeEl = h('div', { class: 'sim-time' }, formatSimTime(elapsed));
  simState.timeEl = timeEl;
  mount(simState.root,
    h('a', { href: '#home', class: 'btn-secondary', style: 'display:inline-block;padding:.4em .8em', onclick: e => { if (!confirm('Simulation abbrechen?')) e.preventDefault(); else cleanupSim(); } }, '← Abbrechen'),
    timeEl,
    h('div', { class: 'sim-meta' }, `Aufgabe ${simState.cursor + 1} / ${simState.items.length}`),
    h('div', { class: 'tiles' }, [...item.scrambled].map(ch => h('div', { class: 'tile' }, ch))),
    h('div', { class: 'answer-buttons' },
      choices.map(c => h('button', { onclick: () => answerSim(c) },
        c === '__NONE__' ? 'Keine' : c))
    ),
    h('div', { class: 'row', style: 'margin-top:var(--space)' },
      h('button', { disabled: simState.cursor === 0, onclick: () => { simState.cursor--; drawSim(); } }, '← Zurück'),
      h('button', { onclick: advanceSim }, 'Skip →')
    )
  );
}

function answerSim(choice) {
  simState.answers[simState.cursor] = choice;
  advanceSim();
}

function advanceSim() {
  if (simState.cursor < simState.items.length - 1) { simState.cursor++; drawSim(); }
  else finishSim();
}

function cleanupSim() {
  if (simState && simState.intervalHandle) clearInterval(simState.intervalHandle);
  simState = null;
}

function finishSim() {
  if (!simState || simState.finished) return;
  simState.finished = true;
  if (simState.intervalHandle) clearInterval(simState.intervalHandle);
  const ts = Date.now();
  simState.items.forEach((item, i) => {
    const picked = simState.answers[i];
    const correct = picked === item.first_letter;
    state.history.push({ id: item.id, mode: 'sim', ts, correct, ms: 0, answered_first_letter: picked || null });
  });
  if (state.history.length > 5000) state.history = state.history.slice(-5000);
  saveState();
  drawSimReport();
}

function drawSimReport() {
  const correct = simState.items.filter((it, i) => simState.answers[i] === it.first_letter).length;
  const tagAcc = {};
  simState.items.forEach((it, i) => {
    const ok = simState.answers[i] === it.first_letter;
    for (const t of it.tags) {
      tagAcc[t] ??= { total: 0, correct: 0 };
      tagAcc[t].total++; if (ok) tagAcc[t].correct++;
    }
  });
  const sorted = Object.entries(tagAcc).sort((a, b) => a[1].correct/a[1].total - b[1].correct/b[1].total);
  const missed = simState.items.filter((it, i) => simState.answers[i] !== it.first_letter);
  mount(simState.root,
    h('h2', null, 'Ergebnis'),
    h('div', { style: 'font-size:2rem;text-align:center;margin:1em 0' }, `${correct} / ${simState.items.length}`),
    h('h3', null, 'Pro Tag-Typ'),
    ...sorted.map(([t, s]) => h('div', { class: 'stat-row' }, h('span', null, t), h('span', null, `${s.correct}/${s.total}`))),
    h('h3', null, 'Verfehlt'),
    ...missed.map(it => h('div', { class: 'stat-row' }, h('span', null, it.scrambled), h('span', null, `→ ${it.answer}`))),
    h('div', { class: 'row', style: 'margin-top:var(--space)' },
      h('a', { href: '#home', class: 'btn-secondary' }, 'Home'),
      h('button', { onclick: () => { cleanupSim(); renderSim(document.getElementById('screen-sim')); } }, 'Neue Simulation')
    )
  );
}

function renderStats(root) {
  if (!state.history.length) {
    mount(root,
      h('a', { href: '#home', class: 'btn-secondary' }, '← Home'),
      h('p', null, 'Noch keine Daten — Drill oder Simulation starten.')
    );
    return;
  }
  const stats = computeStats(state.history, words);
  const tagsSorted = Object.entries(stats.byTag)
    .filter(([, s]) => s.total >= 3)
    .sort((a, b) => a[1].correct/a[1].total - b[1].correct/b[1].total);
  const overall = ((stats.totalCorrect / stats.total) * 100).toFixed(0);
  mount(root,
    h('a', { href: '#home', class: 'btn-secondary' }, '← Home'),
    h('h2', null, 'Statistik'),
    h('div', { class: 'stat-row' }, h('span', null, 'Gesamt'), h('span', null, `${stats.totalCorrect}/${stats.total} (${overall}%)`)),
    h('h3', null, 'Schwächste Tag-Typen'),
    ...tagsSorted.slice(0, 8).map(([t, s]) => h('div', { class: 'stat-row' }, h('span', null, t), h('span', null, `${s.correct}/${s.total}`))),
    h('h3', null, 'Stärkste Tag-Typen'),
    ...tagsSorted.slice(-5).reverse().map(([t, s]) => h('div', { class: 'stat-row' }, h('span', null, t), h('span', null, `${s.correct}/${s.total}`)))
  );
}
function renderTutorial(root) { renderTutorialInto(root, state, saveState); }

bootstrap();
