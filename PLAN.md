# Wortflüssigkeit Drill PWA — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a fully working, GitHub-Pages-hosted PWA for MedAT Wortflüssigkeit practice with tutorial, drill, simulation, and per-tag stats — installable on iPhone and Mac.

**Architecture:** Vanilla HTML/CSS/JS single-page PWA. Mode router + tile UI controller + item engine + dual timers + localStorage stats. Word data shipped as static `words.json` derived at build time from an existing online source (no LLM-generated words). Hosted on GitHub Pages from a dedicated public repo (`wortfluessigkeit-trainer`); the parent Life-OS repo stays local.

**XSS hardening:** All dynamic UI built via a small `h(tag, attrs, ...children)` helper using `createElement` + `textContent`. No `innerHTML` anywhere. Even though all content is currently bundled (no user input, no remote data), this keeps the codebase safe-by-default.

**Tech Stack:** HTML5, CSS3 (no framework), vanilla ES2022 JS, PWA manifest + service worker, Node-based build script for `words.json`, Playwright (via MCP) for observer-driven verification, `gh` CLI for GitHub repo + Pages provisioning.

---

## File Structure

All paths relative to `medat/apps/wortfluessigkeit/`.

| Path | Responsibility |
|------|---------------|
| `index.html` | App shell, screen containers, mounts modules |
| `dom.js` | `h()` helper for safe element construction + `clear()`, `mount()` |
| `app.js` | Router, screen renderers, drill, simulation, stats orchestration |
| `app-engine.js` | Pure logic: `pickItem`, `scoreAnswer`, `computeStats`, `shuffle` |
| `tutorial.js` | Tutorial renderer (markdown → DOM nodes) + LEISTUNG walkthrough |
| `style.css` | Design tokens + layout |
| `words.json` | Item data |
| `manifest.json` | PWA manifest |
| `service-worker.js` | Offline cache |
| `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable.png` | PWA icons |
| `tutorial.md` | Source markdown for tutorial |
| `tools/build-words.js` | Node script: raw source → tagged `words.json` |
| `tools/source-words.md` | Source attribution + license |
| `tools/raw/` | Raw downloaded source files |
| `tests/test-engine.js` | Unit tests for engine |
| `tests/test-build-words.js` | Tests for tagging + filtering |
| `package.json` | Test runner + build script entry |
| `README.md` | Quickstart, dev setup, Pages URL |
| `LICENSE` | MIT |
| `.gitignore` | `node_modules`, `.DS_Store` |
| `OBSERVER-REPORT.md` | Filled in by observer at end |

---

## Execution Strategy

- **Phase 0** — Bootstrap (sequential, main thread).
- **Phase 1** — Word Sourcer (parallel agent A).
- **Phase 2** — UI + Logic Builder (parallel agent B).
- **Phase 3** — Tutorial Builder (parallel agent C).
- **Phase 4** — PWA Plumbing (parallel agent D).
- **Phase 5** — Integration (sequential).
- **Phase 6** — Observer review + fixes (sequential).
- **Phase 7** — Publish to GitHub Pages (sequential).

Bootstrap commits stub `words.json`, `dom.js` helper, base `app.js` skeleton so all four agents develop in parallel without conflicts.

---

## Phase 0 — Bootstrap (sequential)

### Task 0.1: Scaffolding files

**Files:** `.gitignore`, `LICENSE`, `package.json`, `README.md`

- [ ] **Step 1: `.gitignore`**

```
node_modules/
.DS_Store
*.log
.vscode/
```

- [ ] **Step 2: `LICENSE` (MIT)** — standard text, year 2026, holder "Felix Herzberger".

- [ ] **Step 3: `package.json`**

```json
{
  "name": "wortfluessigkeit-trainer",
  "version": "0.1.0",
  "description": "MedAT Wortflüssigkeit drill PWA",
  "type": "module",
  "scripts": {
    "build:words": "node tools/build-words.js",
    "test": "node --test tests/",
    "serve": "python3 -m http.server 8000"
  },
  "license": "MIT"
}
```

- [ ] **Step 4: `README.md`**

```markdown
# Wortflüssigkeit Trainer

PWA for MedAT Wortflüssigkeit practice. Tutorial · Drill · Simulation.

## Dev

    npm run serve       # http://localhost:8000
    npm run build:words # rebuild words.json from sources
    npm test            # run unit tests

## Source

Word list sourced from external curated material — see `tools/source-words.md` for attribution.
```

- [ ] **Step 5: Commit**

```bash
git add .gitignore LICENSE package.json README.md
git commit -m "chore: scaffold project files"
```

### Task 0.2: DOM helper

**Files:** `dom.js`

- [ ] **Step 1: Write `dom.js`**

```js
// dom.js — safe element construction, no innerHTML anywhere
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'disabled' || k === 'hidden' || k === 'checked') { if (v) el.setAttribute(k, ''); }
      else el.setAttribute(k, String(v));
    }
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function mount(parent, ...nodes) {
  clear(parent);
  for (const n of nodes) if (n) parent.append(n);
}
```

- [ ] **Step 2: Commit**

```bash
git add dom.js
git commit -m "feat(dom): safe element-construction helper"
```

### Task 0.3: Stub `words.json`

**Files:** `words.json`

- [ ] **Step 1: 12-item stub**

```json
[
{"id":"w0001","answer":"LEISTUNG","scrambled":"GULISTNE","length":8,"tags":["suffix:UNG","cluster:ST","diphthong:EI","length:8"],"first_letter":"L","distractors":["S","E","G"]},
{"id":"w0002","answer":"BEDEUTUNG","scrambled":"NUDETBEGU","length":9,"tags":["prefix:BE","suffix:UNG","diphthong:EU","length:9"],"first_letter":"B","distractors":["D","N","T"]},
{"id":"w0003","answer":"FREIHEIT","scrambled":"ITHFEREI","length":8,"tags":["suffix:HEIT","diphthong:EI","length:8"],"first_letter":"F","distractors":["H","T","R"]},
{"id":"w0004","answer":"GESCHICHTE","scrambled":"HEGCISCHTE","length":10,"tags":["prefix:GE","cluster:SCH","cluster:CH","length:10"],"first_letter":"G","distractors":["S","C","H"]},
{"id":"w0005","answer":"KAFFEE","scrambled":"FEEKAF","length":6,"tags":["double:FF","length:6"],"first_letter":"K","distractors":["F","A","E"]},
{"id":"w0006","answer":"MASCHINE","scrambled":"NICHESMA","length":8,"tags":["cluster:SCH","length:8"],"first_letter":"M","distractors":["S","C","N"]},
{"id":"w0007","answer":"PFLANZE","scrambled":"ZENPFLA","length":7,"tags":["cluster:PF","length:7"],"first_letter":"P","distractors":["L","Z","N"]},
{"id":"w0008","answer":"REGIERUNG","scrambled":"GREENRUGI","length":9,"tags":["suffix:UNG","length:9"],"first_letter":"R","distractors":["G","E","N"]},
{"id":"w0009","answer":"AUSGABE","scrambled":"BAGUSAE","length":7,"tags":["prefix:AUS","diphthong:AU","length:7"],"first_letter":"A","distractors":["G","B","S"]},
{"id":"w0010","answer":"FORSCHUNG","scrambled":"HCNGRUFOS","length":9,"tags":["suffix:UNG","cluster:SCH","length:9"],"first_letter":"F","distractors":["S","R","C"]},
{"id":"w0011","answer":"ANGEBOT","scrambled":"OBEGNAT","length":7,"tags":["prefix:AN","length:7"],"first_letter":"A","distractors":["G","B","T"]},
{"id":"w0012","answer":"VERTRAG","scrambled":"GRAVRTE","length":7,"tags":["prefix:VER","length:7"],"first_letter":"V","distractors":["T","R","G"]}
]
```

- [ ] **Step 2: Commit**

```bash
git add words.json
git commit -m "chore: stub words.json for parallel UI development"
```

### Task 0.4: App skeleton

**Files:** `index.html`, `style.css`, `app.js`

- [ ] **Step 1: `index.html`**

```html
<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1a1a1a">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="./manifest.json">
<link rel="apple-touch-icon" href="./icons/icon-192.png">
<link rel="stylesheet" href="./style.css">
<title>Wortflüssigkeit</title>
</head>
<body>
  <main id="screen-home" class="screen active"></main>
  <main id="screen-tutorial" class="screen"></main>
  <main id="screen-drill" class="screen"></main>
  <main id="screen-sim" class="screen"></main>
  <main id="screen-stats" class="screen"></main>
  <script type="module" src="./app.js"></script>
</body>
</html>
```

- [ ] **Step 2: `style.css`**

```css
:root {
  --bg: #1a1a1a; --fg: #f5f5f5; --muted: #999;
  --accent: #4a9eff; --good: #4ade80; --bad: #f87171; --warn: #fbbf24;
  --tile-bg: #2a2a2a; --tile-active: #3b3b3b;
  --radius: 12px; --gap: 12px; --space: 16px;
  --font: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--bg); color: var(--fg); font-family: var(--font); -webkit-tap-highlight-color: transparent; }
.screen { display: none; padding: var(--space); max-width: 600px; margin: 0 auto; min-height: 100vh; }
.screen.active { display: block; }
h1 { font-size: 2.4rem; margin: 1.2em 0; text-align: center; }
.home-nav { display: grid; gap: var(--gap); margin-top: 2em; }
a.btn-primary, a.btn-secondary { display: block; padding: 1.1em; border-radius: var(--radius); text-decoration: none; text-align: center; font-weight: 600; font-size: 1.1rem; color: white; }
.btn-primary { background: var(--accent); }
.btn-secondary { background: var(--tile-bg); color: var(--fg); }
button { font: inherit; border: 0; padding: 0.8em 1.2em; border-radius: var(--radius); background: var(--accent); color: white; cursor: pointer; }
button:disabled { opacity: 0.4; cursor: not-allowed; }
.tiles, .slots { display: flex; flex-wrap: wrap; gap: var(--gap); justify-content: center; margin: var(--space) 0; }
.tile, .slot { width: 48px; height: 56px; border-radius: var(--radius); display: flex; align-items: center; justify-content: center; font-size: 1.6rem; font-weight: 700; user-select: none; }
.tile { background: var(--tile-bg); cursor: pointer; transition: transform 0.1s, opacity 0.1s; }
.tile:active { transform: scale(0.92); }
.tile.placed { opacity: 0.25; pointer-events: none; }
.slot { border: 2px dashed var(--muted); cursor: pointer; }
.slot.filled { border-style: solid; background: var(--tile-active); }
.answer-buttons { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: var(--space); }
.answer-buttons button { padding: 0.8em 0; font-weight: 700; }
.timer-bar { height: 4px; width: 100%; background: var(--tile-bg); border-radius: 2px; overflow: hidden; }
.timer-bar > div { height: 100%; background: var(--accent); transition: width 0.5s linear, background-color 0.3s; }
.timer-bar.warn > div { background: var(--warn); }
.timer-bar.danger > div { background: var(--bad); }
.feedback { margin-top: var(--space); padding: var(--space); border-radius: var(--radius); }
.feedback.good { background: rgba(74,222,128,.15); }
.feedback.bad { background: rgba(248,113,113,.15); }
.tag-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.tag { background: var(--tile-bg); padding: 2px 10px; border-radius: 999px; font-size: 0.8rem; color: var(--muted); }
.stat-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--tile-bg); }
.sim-time { text-align: center; font-size: 1.4rem; margin: 8px 0; }
.sim-meta { text-align: center; color: var(--muted); }
.tutorial-content h1, .tutorial-content h2, .tutorial-content h3 { margin-top: 1.2em; }
.tutorial-content p { line-height: 1.5; }
.tutorial-content code { background: var(--tile-bg); padding: 2px 6px; border-radius: 4px; }
.tutorial-content pre { background: var(--tile-bg); padding: var(--space); border-radius: var(--radius); overflow-x: auto; font-size: 0.85rem; }
.row { display: flex; gap: 8px; }
.row > * { flex: 1; }
@media (prefers-color-scheme: light) {
  :root { --bg: #fafafa; --fg: #111; --tile-bg: #e5e5e5; --tile-active: #d4d4d4; --muted: #666; }
}
```

- [ ] **Step 3: `app.js` skeleton**

```js
import { h, mount } from './dom.js';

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
function renderTutorial(root) { mount(root, h('p', null, 'tutorial (stub)')); }

bootstrap();
```

- [ ] **Step 4: Smoke test**

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. Home renders 4 buttons. Hash routing toggles screens. No console errors.

- [ ] **Step 5: Commit**

```bash
git add index.html style.css app.js
git commit -m "feat: app shell, router, home screen, persistence"
```

### Task 0.5: Branch out

- [ ] **Step 1: Create agent branches**

```bash
git branch agent/words
git branch agent/ui
git branch agent/tutorial
git branch agent/pwa
```

---

## Phase 1 — Word Sourcer (parallel agent A)

**Branch:** `agent/words`. **Agent type:** general-purpose.

### Task 1.1: Search and document sources

**Files:** `tools/source-words.md`, `tools/raw/<...>`

- [ ] **Step 1: Search systematically**

For each family below, log hit/miss + URL + license in `tools/source-words.md`:

1. **AnkiWeb shared decks** (`https://ankiweb.net/shared/decks`): "MedAT Wortflüssigkeit", "MedAT KFF", "MedAT Tanki". Download `.apkg` if license permits. Extract notes via `unzip` + parsing `collection.anki2` (SQLite).
2. **GitHub**: search `medat wortfl`, `medat anagramm`, `wortfluessigkeit deutsch`, `german noun list 6 10`.
3. **MedAT-prep blogs**: medgurus.de, medat-vorbereitung.at, mission-medat.de, study-med.at, velumed.at.
4. **Public German noun lists (FALLBACK)**: Wortschatz Leipzig (`https://wortschatz.uni-leipzig.de/de/download/German` → `deu_news_2023_*-words.txt`), Wiktionary substantive dump.

- [ ] **Step 2: Download into `tools/raw/`**

- [ ] **Step 3: Write `tools/source-words.md`**

```markdown
# Word source attribution

## Selected source(s)
- Source: <name>
- URL: <url>
- License: <license>
- Date: 2026-04-29
- Raw file(s): tools/raw/<filename>
- Items after filtering: <n>

## Searched but not used
- <name> — reason

## Filtering rules
1. Substantive only, Nominativ Singular
2. Length 6–10
3. No Ä/Ö/Ü/ß
4. No diminutives (-chen / -lein)
5. No proper names
6. No adjective endings (-lich / -ig / -isch / -bar / -sam / -haft)
```

- [ ] **Step 4: Commit**

```bash
git add tools/source-words.md tools/raw/
git commit -m "feat(words): source raw word data"
```

### Task 1.2: Build script with TDD

**Files:** `tests/test-build-words.js`, `tools/build-words.js`

- [ ] **Step 1: Write failing tests**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tagWord, scrambleDeterministic, isValidMedAT, pickDistractors, buildItem } from '../tools/build-words.js';

test('tagWord identifies -UNG suffix', () => {
  assert.ok(tagWord('LEISTUNG').includes('suffix:UNG'));
});
test('tagWord identifies SCH cluster', () => {
  assert.ok(tagWord('MASCHINE').includes('cluster:SCH'));
});
test('tagWord identifies double consonants', () => {
  assert.ok(tagWord('KAFFEE').includes('double:FF'));
});
test('tagWord identifies BE prefix', () => {
  assert.ok(tagWord('BEDEUTUNG').includes('prefix:BE'));
});
test('tagWord includes length tag', () => {
  assert.ok(tagWord('LEISTUNG').includes('length:8'));
});
test('isValidMedAT rejects umlauts', () => {
  assert.equal(isValidMedAT('GRÖSSE'), false);
});
test('isValidMedAT rejects sharp s', () => {
  assert.equal(isValidMedAT('STRAßE'), false);
});
test('isValidMedAT rejects diminutives', () => {
  assert.equal(isValidMedAT('MAEDCHEN'), false);
});
test('isValidMedAT length 6-10', () => {
  assert.equal(isValidMedAT('HAUS'), false);
  assert.equal(isValidMedAT('LEISTUNG'), true);
  assert.equal(isValidMedAT('UNGLAUBLICHKEIT'), false);
});
test('isValidMedAT rejects adjective endings', () => {
  assert.equal(isValidMedAT('FROEHLICH'), false);
});
test('scrambleDeterministic stable', () => {
  assert.equal(scrambleDeterministic('LEISTUNG'), scrambleDeterministic('LEISTUNG'));
});
test('scrambleDeterministic preserves letters', () => {
  const s = scrambleDeterministic('LEISTUNG');
  assert.equal(s.length, 8);
  assert.deepEqual([...s].sort(), [...'LEISTUNG'].sort());
});
test('scrambleDeterministic differs from input', () => {
  assert.notEqual(scrambleDeterministic('LEISTUNG'), 'LEISTUNG');
});
test('pickDistractors returns 3 unique non-correct', () => {
  const d = pickDistractors('LEISTUNG');
  assert.equal(d.length, 3);
  assert.equal(new Set(d).size, 3);
  assert.ok(!d.includes('L'));
});
test('buildItem produces full schema', () => {
  const item = buildItem('LEISTUNG', 0);
  assert.equal(item.id, 'w0001');
  assert.equal(item.answer, 'LEISTUNG');
  assert.equal(item.length, 8);
  assert.equal(item.first_letter, 'L');
  assert.ok(Array.isArray(item.tags));
  assert.equal(item.distractors.length, 3);
});
```

- [ ] **Step 2: Verify failure**

```bash
npm test
```

Expected: FAIL — `Cannot find module '../tools/build-words.js'`.

- [ ] **Step 3: Implement `tools/build-words.js`**

```js
import fs from 'node:fs';
import crypto from 'node:crypto';

const SUFFIXES = ['SCHAFT','HEIT','KEIT','UNG','ION','ISMUS','LING','MENT','NIS','TUM','ANT','ENT','EI','ER','IE','OR','UR','AT'];
const PREFIXES = ['NACH','UEBER','UNTER','AUF','AUS','EIN','ENT','MIT','VER','VOR','ZER','AB','AN','BE','ER','GE','UN','ZU'];
const CLUSTERS = ['SCH','PF','PH','CH','CK','ST','SP','TZ','QU'];
const DIPHTHONGS = ['EI','IE','AU','EU','AI'];
const DOUBLES = ['TT','SS','FF','LL','MM','NN','PP','RR'];
const ADJ_ENDINGS = ['LICH','ISCH','BAR','SAM','HAFT','IG'];

export function tagWord(word) {
  const w = word.toUpperCase();
  const tags = [`length:${w.length}`];
  for (const s of SUFFIXES) if (w.endsWith(s) && w.length > s.length) { tags.push(`suffix:${s}`); break; }
  for (const p of PREFIXES) if (w.startsWith(p) && w.length > p.length + 2) { tags.push(`prefix:${p}`); break; }
  for (const c of CLUSTERS) if (w.includes(c)) tags.push(`cluster:${c}`);
  for (const d of DIPHTHONGS) if (w.includes(d)) tags.push(`diphthong:${d}`);
  for (const dd of DOUBLES) if (w.includes(dd)) tags.push(`double:${dd}`);
  return tags;
}

export function isValidMedAT(word) {
  if (typeof word !== 'string') return false;
  const w = word.toUpperCase();
  if (w.length < 6 || w.length > 10) return false;
  if (/[ÄÖÜß]/.test(w)) return false;
  if (!/^[A-Z]+$/.test(w)) return false;
  if (w.endsWith('CHEN') || w.endsWith('LEIN')) return false;
  for (const e of ADJ_ENDINGS) if (w.endsWith(e)) return false;
  return true;
}

export function scrambleDeterministic(word) {
  const seed = crypto.createHash('md5').update(word).digest();
  const arr = [...word];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = seed[i % seed.length] % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const out = arr.join('');
  if (out === word && word.length >= 2) return word[1] + word[0] + word.slice(2);
  return out;
}

const COMMON_FIRST_LETTERS = ['S','D','A','K','B','W','M','P','F','H','G','V','L','T','R','N','E','I','O','U','Z','J'];

export function pickDistractors(answer) {
  const correct = answer[0];
  const pool = COMMON_FIRST_LETTERS.filter(l => l !== correct).slice(0, 8);
  const out = [];
  while (out.length < 3 && pool.length) {
    out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return out;
}

export function buildItem(answer, idx) {
  const id = `w${String(idx + 1).padStart(4, '0')}`;
  const upper = answer.toUpperCase();
  return {
    id,
    answer: upper,
    scrambled: scrambleDeterministic(upper),
    length: upper.length,
    tags: tagWord(upper),
    first_letter: upper[0],
    distractors: pickDistractors(upper)
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rawPath = process.argv[2] || 'tools/raw/words.txt';
  const raw = fs.readFileSync(rawPath, 'utf8');
  const candidates = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const filtered = candidates.filter(isValidMedAT);
  const unique = [...new Set(filtered.map(w => w.toUpperCase()))];
  const items = unique.map(buildItem);
  fs.writeFileSync('words.json', JSON.stringify(items, null, 0) + '\n');
  console.log(`Wrote ${items.length} items to words.json`);
}
```

- [ ] **Step 4: Verify pass**

```bash
npm test
```

- [ ] **Step 5: Commit**

```bash
git add tests/test-build-words.js tools/build-words.js
git commit -m "feat(words): build script with TDD"
```

### Task 1.3: Build production `words.json`

- [ ] **Step 1: Run build**

```bash
node tools/build-words.js tools/raw/<chosen-source>.txt
```

Expected: ≥ 800 items. If under 800, merge sources or use Wortschatz Leipzig fallback.

- [ ] **Step 2: Spot-check 30 items**

```bash
node --input-type=module -e "import w from './words.json' with {type:'json'}; for(let i=0;i<30;i++) console.log(w[Math.floor(Math.random()*w.length)]);"
```

- [ ] **Step 3: Commit**

```bash
git add words.json tools/source-words.md
git commit -m "feat(words): production words.json"
```

---

## Phase 2 — UI + Logic Builder (parallel agent B)

**Branch:** `agent/ui`. Develops against stub `words.json`.

### Task 2.1: Engine with TDD

**Files:** `app-engine.js`, `tests/test-engine.js`

- [ ] **Step 1: Failing tests**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickItem, scoreAnswer, computeStats } from '../app-engine.js';

const SAMPLE = [
  { id:'a', answer:'LEISTUNG', length:8, tags:['suffix:UNG','length:8'], first_letter:'L', distractors:['S','E','G'], scrambled:'GULISTNE' },
  { id:'b', answer:'PFLANZE',  length:7, tags:['cluster:PF','length:7'], first_letter:'P', distractors:['L','Z','N'], scrambled:'ZENPFLA' },
];

test('pickItem matches length filter', () => {
  const item = pickItem(SAMPLE, { length_filter: 8 });
  assert.equal(item.length, 8);
});
test('pickItem with any returns any', () => {
  const item = pickItem(SAMPLE, { length_filter: 'any' });
  assert.ok(SAMPLE.includes(item));
});
test('pickItem falls back if filter empties pool', () => {
  const item = pickItem(SAMPLE, { length_filter: 99 });
  assert.ok(SAMPLE.includes(item));
});
test('scoreAnswer rewards correct first letter', () => {
  const r = scoreAnswer(SAMPLE[0], 'L', 5000);
  assert.equal(r.correct, true);
  assert.equal(r.points, 15);
});
test('scoreAnswer no fast bonus after 30s', () => {
  const r = scoreAnswer(SAMPLE[0], 'L', 31000);
  assert.equal(r.correct, true);
  assert.equal(r.points, 10);
});
test('scoreAnswer marks wrong', () => {
  const r = scoreAnswer(SAMPLE[0], 'S', 5000);
  assert.equal(r.correct, false);
  assert.equal(r.points, 0);
});
test('computeStats aggregates per-tag', () => {
  const history = [
    { id:'a', correct:true, ms:5000 },
    { id:'a', correct:false, ms:8000 },
    { id:'b', correct:true, ms:4000 },
  ];
  const stats = computeStats(history, SAMPLE);
  assert.equal(stats.byTag['suffix:UNG'].total, 2);
  assert.equal(stats.byTag['suffix:UNG'].correct, 1);
  assert.equal(stats.byTag['cluster:PF'].correct, 1);
});
```

- [ ] **Step 2: Verify failure**

```bash
npm test
```

- [ ] **Step 3: Implement `app-engine.js`**

```js
export function pickItem(words, settings) {
  let pool = words;
  if (settings.length_filter !== 'any') {
    const target = Number(settings.length_filter);
    const filtered = words.filter(w => w.length === target);
    if (filtered.length) pool = filtered;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export function scoreAnswer(item, picked, elapsedMs) {
  const correct = picked === item.first_letter;
  let points = 0;
  if (correct) {
    points = 10;
    if (elapsedMs < 30000) points += 5;
  }
  return { correct, points };
}

export function computeStats(history, words) {
  const byId = Object.fromEntries(words.map(w => [w.id, w]));
  const byTag = {};
  let totalCorrect = 0;
  for (const hist of history) {
    const w = byId[hist.id]; if (!w) continue;
    if (hist.correct) totalCorrect++;
    for (const t of w.tags) {
      byTag[t] ??= { total: 0, correct: 0, ms: 0 };
      byTag[t].total++;
      if (hist.correct) byTag[t].correct++;
      byTag[t].ms += hist.ms || 0;
    }
  }
  return { total: history.length, totalCorrect, byTag };
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
```

- [ ] **Step 4: Verify pass + commit**

```bash
npm test
git add app-engine.js tests/test-engine.js
git commit -m "feat(engine): pickItem, scoreAnswer, computeStats with TDD"
```

### Task 2.2: Drill mode + tile UI

**Files:** modify `app.js`

- [ ] **Step 1: Add imports**

At top of `app.js`:

```js
import { pickItem, scoreAnswer, computeStats, shuffle } from './app-engine.js';
```

- [ ] **Step 2: Replace `renderDrill` with full implementation**

```js
let drillState = null;
let softTimerHandle = null;

function renderDrill(root) {
  if (!words.length) { mount(root, h('p', null, 'Lade Wörter…')); return; }
  startDrillItem(root);
}

function startDrillItem(root) {
  const item = pickItem(words, state.settings);
  const tiles = [...item.scrambled].map((ch, i) => ({ ch, i, placed: false }));
  const slots = Array(item.length).fill(null);
  const choices = [...shuffle([item.first_letter, ...item.distractors]), '__NONE__'];
  drillState = { item, tiles, slots, startTs: performance.now(), choices, finished: false, root };
  drawDrill();
  startSoftTimer();
}

function drawDrill() {
  const ds = drillState;
  const tilesEl = h('div', { class: 'tiles' },
    ds.tiles.map(t => h('div', {
      class: 'tile' + (t.placed ? ' placed' : ''),
      onclick: () => onTileClick(t.i)
    }, t.ch))
  );
  const slotsEl = h('div', { class: 'slots' },
    ds.slots.map((s, i) => h('div', {
      class: 'slot' + (s !== null ? ' filled' : ''),
      onclick: () => onSlotClick(i)
    }, s !== null ? ds.tiles[s].ch : ''))
  );
  const buttons = h('div', { class: 'answer-buttons' },
    ds.choices.map((c, i) => h('button', {
      onclick: () => onAnswerClick(c)
    }, c === '__NONE__' ? 'E (Keine)' : `${String.fromCharCode(65 + i)} ${c}`))
  );
  const timer = h('div', { class: 'timer-bar' }, h('div'));
  mount(ds.root,
    h('a', { href: '#home', class: 'btn-secondary', style: 'display:inline-block;padding:.4em .8em;font-size:.9rem' }, '← Home'),
    timer, tilesEl, slotsEl, buttons,
    h('div', { class: 'feedback', hidden: true })
  );
}

function onTileClick(i) {
  const ds = drillState; if (ds.finished) return;
  if (ds.tiles[i].placed) return;
  const slotIdx = ds.slots.indexOf(null);
  if (slotIdx === -1) return;
  ds.tiles[i].placed = true;
  ds.slots[slotIdx] = i;
  drawDrill();
  startSoftTimer();
}

function onSlotClick(slotIdx) {
  const ds = drillState; if (ds.finished) return;
  const tileIdx = ds.slots[slotIdx]; if (tileIdx === null) return;
  ds.tiles[tileIdx].placed = false;
  ds.slots[slotIdx] = null;
  drawDrill();
  startSoftTimer();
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
```

- [ ] **Step 3: Smoke test**

Open `#drill`. Verify all interactions.

- [ ] **Step 4: Commit**

```bash
git add app.js
git commit -m "feat(drill): tile UI, scoring, soft timer"
```

### Task 2.3: Simulation mode

**Files:** modify `app.js`

- [ ] **Step 1: Replace `renderSim`**

```js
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
    intervalHandle: setInterval(simTick, 250)
  };
}

function simTick() {
  if (!simState || simState.finished) return;
  const elapsed = performance.now() - simState.startTs;
  if (elapsed >= simState.durationMs) finishSim();
  else drawSim();
}

function drawSim() {
  if (simState.finished) return drawSimReport();
  const elapsed = performance.now() - simState.startTs;
  const remaining = Math.max(0, simState.durationMs - elapsed);
  const m = Math.floor(remaining / 60000), s = Math.floor((remaining % 60000) / 1000);
  const item = simState.items[simState.cursor];
  const choices = [...shuffle([item.first_letter, ...item.distractors]), '__NONE__'];
  mount(simState.root,
    h('a', { href: '#home', class: 'btn-secondary', style: 'display:inline-block;padding:.4em .8em', onclick: e => { if (!confirm('Simulation abbrechen?')) e.preventDefault(); else cleanupSim(); } }, '← Abbrechen'),
    h('div', { class: 'sim-time' }, `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`),
    h('div', { class: 'sim-meta' }, `Aufgabe ${simState.cursor + 1} / ${simState.items.length}`),
    h('div', { class: 'tiles' }, [...item.scrambled].map(ch => h('div', { class: 'tile' }, ch))),
    h('div', { class: 'answer-buttons' },
      choices.map((c, i) => h('button', { onclick: () => answerSim(c) },
        c === '__NONE__' ? 'E (Keine)' : `${String.fromCharCode(65 + i)} ${c}`))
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
```

- [ ] **Step 2: Smoke test + commit**

```bash
git add app.js
git commit -m "feat(sim): 15-item simulation with countdown and per-tag report"
```

### Task 2.4: Stats screen

**Files:** modify `app.js`

- [ ] **Step 1: Replace `renderStats`**

```js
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
```

- [ ] **Step 2: Smoke test + commit**

```bash
git add app.js
git commit -m "feat(stats): per-tag accuracy dashboard"
```

---

## Phase 3 — Tutorial Builder (parallel agent C)

**Branch:** `agent/tutorial`.

### Task 3.1: Tutorial markdown

**Files:** `tutorial.md`

- [ ] **Step 1: Adapt** `medat/notizen/kff-wortfluessigkeit-algorithmus.md`

Structure: Intro → 4 Werkzeuge → 5 Phasen → Anti-Trap-Cheatsheet. ~250 lines. Reuse exact wording where possible.

- [ ] **Step 2: Commit**

```bash
git add tutorial.md
git commit -m "feat(tutorial): condensed markdown adapted from algorithm doc"
```

### Task 3.2: Renderer + walkthrough

**Files:** `tutorial.js`, modify `app.js`

- [ ] **Step 1: Implement `tutorial.js`**

```js
import { h, mount } from './dom.js';

export function md2nodes(src) {
  const lines = src.split(/\r?\n/);
  const nodes = [];
  let listItems = null, codeLines = null;
  function flushList() { if (listItems) { nodes.push(h('ul', null, listItems)); listItems = null; } }
  function flushCode() { if (codeLines) { nodes.push(h('pre', null, codeLines.join('\n'))); codeLines = null; } }
  for (const line of lines) {
    if (line.startsWith('```')) {
      if (codeLines) flushCode(); else { flushList(); codeLines = []; }
      continue;
    }
    if (codeLines) { codeLines.push(line); continue; }
    if (/^#{1,3} /.test(line)) {
      flushList();
      const lvl = line.match(/^#+/)[0].length;
      nodes.push(h(`h${lvl}`, null, ...inlineParse(line.replace(/^#+ /, ''))));
    } else if (/^[-*] /.test(line)) {
      listItems ??= [];
      listItems.push(h('li', null, ...inlineParse(line.replace(/^[-*] /, ''))));
    } else if (line.trim() === '') {
      flushList();
    } else {
      flushList();
      nodes.push(h('p', null, ...inlineParse(line)));
    }
  }
  flushList(); flushCode();
  return nodes;
}

function inlineParse(text) {
  const out = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] != null) out.push(h('strong', null, m[1]));
    else if (m[2] != null) out.push(h('em', null, m[2]));
    else if (m[3] != null) out.push(h('code', null, m[3]));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export async function renderTutorialInto(root, state, saveState) {
  const md = await fetch('./tutorial.md').then(r => r.text());
  const article = h('article', { class: 'tutorial-content' }, ...md2nodes(md));
  const walkRoot = h('div');
  mount(root,
    h('a', { href: '#home', class: 'btn-secondary', style: 'display:inline-block;padding:.4em .8em' }, '← Home'),
    article,
    h('h3', null, 'Interaktiv: LEISTUNG durchspielen'),
    walkRoot,
    h('button', { style: 'margin-top:var(--space)', onclick: () => { state.tutorial_completed = true; saveState(); location.hash = '#home'; } }, 'Tutorial abgeschlossen')
  );
  startWalk(walkRoot);
}

const PHASES = [
  { title: 'Phase 0 · Scan', body: () => [
    'Buchstaben: ', h('strong', null, 'G U L I S T N E'), '. A–D Antworten: S, L, E, G. Länge 8 → mittel. 2–3 Sekunden nur schauen — Pop-out abwarten.'
  ] },
  { title: 'Phase 1 · Inventory', body: () => [
    'Vokale: U I E (3). Konsonanten: G L S T N (5). Verhältnis 1.67 → kein Doppelkonsonant erzwungen. Suffix ', h('strong', null, '-UNG'), ' möglich (U+N+G da). Cluster ', h('strong', null, 'ST'), ' möglich. Diphthong ', h('strong', null, 'EI'), ' möglich.'
  ] },
  { title: 'Phase 2 · Cloud', body: () => [
    'Suffix ', h('strong', null, '-UNG'), ' rechts unten. Cluster ', h('strong', null, 'ST'), ' mitte. Diphthong ', h('strong', null, 'EI'), ' mitte. Übrig: ', h('strong', null, 'L'), '.'
  ] },
  { title: 'Phase 3 · Suche', body: () => [
    'Affix-Anker: -UNG verbraucht 3 Buchstaben. Stamm aus ', h('strong', null, 'L · EI · ST'), ' = ', h('strong', null, 'LEIST'), '. Plus -UNG → ', h('strong', null, 'LEISTUNG'), '.'
  ] },
  { title: 'Phase 4 · Verifikation', body: () => [
    'Alle 8 Buchstaben? ✓ Substantiv? ✓ Singular? ✓ Kein Diminutiv? ✓ Kein Umlaut? ✓ Erster Buchstabe L → Antwort ', h('strong', null, 'B'), '.'
  ] },
];

function startWalk(root) {
  let i = 0;
  function step() {
    const p = PHASES[i];
    mount(root,
      h('div', { class: 'feedback good' },
        h('div', null, h('strong', null, p.title)),
        h('div', { style: 'margin-top:8px' }, ...p.body())
      ),
      h('div', { class: 'row', style: 'margin-top:8px' },
        h('button', { disabled: i === 0, onclick: () => { if (i > 0) { i--; step(); } } }, '← zurück'),
        h('button', { onclick: () => { if (i < PHASES.length - 1) { i++; step(); } } }, i === PHASES.length - 1 ? 'Fertig' : 'weiter →'),
        h('span', { style: 'align-self:center;color:var(--muted);text-align:center' }, `${i + 1} / ${PHASES.length}`)
      )
    );
  }
  step();
}
```

- [ ] **Step 2: Wire into `app.js`**

Add import at top:

```js
import { renderTutorialInto } from './tutorial.js';
```

Replace tutorial stub:

```js
function renderTutorial(root) { renderTutorialInto(root, state, saveState); }
```

- [ ] **Step 3: Smoke test + commit**

```bash
git add tutorial.js app.js
git commit -m "feat(tutorial): markdown renderer + interactive walkthrough"
```

---

## Phase 4 — PWA Plumbing (parallel agent D)

**Branch:** `agent/pwa`.

### Task 4.1: Manifest

**Files:** `manifest.json`

- [ ] **Step 1: Write**

```json
{
  "name": "Wortflüssigkeit Trainer",
  "short_name": "Wortflüss.",
  "description": "MedAT Wortflüssigkeit drill",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#1a1a1a",
  "theme_color": "#1a1a1a",
  "icons": [
    { "src": "./icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "./icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "./icons/icon-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

### Task 4.2: Icons

**Files:** `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable.png`

- [ ] **Step 1: Generate from SVG**

```bash
mkdir -p icons
cat > /tmp/icon.svg <<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#1a1a1a" rx="80"/>
  <text x="256" y="328" text-anchor="middle" font-family="-apple-system,sans-serif" font-size="240" font-weight="800" fill="#4a9eff">Wf</text>
</svg>
SVG
if command -v rsvg-convert >/dev/null; then
  rsvg-convert -w 192 -h 192 /tmp/icon.svg -o icons/icon-192.png
  rsvg-convert -w 512 -h 512 /tmp/icon.svg -o icons/icon-512.png
elif command -v magick >/dev/null; then
  magick -background none /tmp/icon.svg -resize 192x192 icons/icon-192.png
  magick -background none /tmp/icon.svg -resize 512x512 icons/icon-512.png
else
  npx --yes svgexport /tmp/icon.svg icons/icon-192.png 192:192
  npx --yes svgexport /tmp/icon.svg icons/icon-512.png 512:512
fi
cp icons/icon-512.png icons/icon-maskable.png
```

### Task 4.3: Service worker

**Files:** `service-worker.js`

- [ ] **Step 1: Write**

```js
const CACHE = 'wf-v1';
const SHELL = [
  './', './index.html', './app.js', './app-engine.js', './tutorial.js', './dom.js',
  './style.css', './manifest.json', './tutorial.md',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.pathname.endsWith('words.json')) {
    e.respondWith(caches.open(CACHE).then(async cache => {
      const cached = await cache.match(e.request);
      const network = fetch(e.request).then(r => { cache.put(e.request, r.clone()); return r; }).catch(() => cached);
      return cached || network;
    }));
  } else {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  }
});
```

- [ ] **Step 2: Smoke test offline + commit**

```bash
git add manifest.json service-worker.js icons/
git commit -m "feat(pwa): manifest, icons, service worker"
```

---

## Phase 5 — Integration (sequential)

### Task 5.1: Merge agent branches

- [ ] **Step 1: Merge in order**

```bash
git checkout main
git merge --no-ff agent/words -m "merge: word sourcing"
git merge --no-ff agent/ui -m "merge: UI + logic"
git merge --no-ff agent/tutorial -m "merge: tutorial"
git merge --no-ff agent/pwa -m "merge: pwa plumbing"
```

Resolve conflicts manually (most likely in `app.js`).

- [ ] **Step 2: Run tests**

```bash
npm test
```

- [ ] **Step 3: Manual end-to-end smoke**

Tutorial → drill (3 items) → simulation (3 items, end early) → stats. No console errors.

- [ ] **Step 4: Commit fixes**

```bash
git add -A
git commit -m "chore: post-merge integration fixes"
```

---

## Phase 6 — Observer review

### Task 6.1: code-reviewer + Playwright

- [ ] **Step 1: Dispatch superpowers:code-reviewer**

Brief with:
- `SPEC.md` acceptance criteria
- Start `python3 -m http.server 8000` background
- Use Playwright MCP to verify:
  1. Home renders 4 buttons
  2. Tutorial: markdown loads, walkthrough advances 5 phases
  3. Drill: tile placement, A–E scoring, timer turns yellow at 60s and red at 80s
  4. Sim: 15 items, 20:00 countdown, end report
  5. Stats: dashboard after 10 drill items
  6. Service worker registered
  7. Offline reload still loads home
- Sample 100 random `words.json` entries: no Ä/Ö/Ü/ß, length 6-10, no -lich/-ig/-isch/-bar/-sam/-haft/-chen/-lein
- Compare `tutorial.md` vs `medat/notizen/kff-wortfluessigkeit-algorithmus.md`: 5 phases, 4 Werkzeuge, 80s cap mentioned

Output → `OBSERVER-REPORT.md`.

- [ ] **Step 2: Apply fixes + commit**

```bash
git add -A
git commit -m "fix: address observer findings"
```

---

## Phase 7 — Publish to GitHub Pages

### Task 7.1: Create remote + push

- [ ] **Step 1: Create repo**

```bash
gh repo create wortfluessigkeit-trainer --public --source=. --description="MedAT Wortflüssigkeit drill PWA" --remote=origin --push
```

- [ ] **Step 2: Enable Pages**

```bash
gh api -X POST repos/felixherzberger/wortfluessigkeit-trainer/pages \
  -F source.branch=main -F source.path=/
```

Wait ~60s, then:

```bash
gh api repos/felixherzberger/wortfluessigkeit-trainer/pages
```

Expected: `"status": "built"`, URL `https://felixherzberger.github.io/wortfluessigkeit-trainer/`.

- [ ] **Step 3: Manual verify on iPhone**

Open URL on iPhone Safari → Share → Add to Home Screen. Open installed app, verify all flows. Toggle Airplane Mode — app must still load.

- [ ] **Step 4: Update README + push**

Add `**Live:** https://felixherzberger.github.io/wortfluessigkeit-trainer/` to README.

```bash
git add README.md
git commit -m "docs: live URL"
git push
```

---

## Acceptance criteria recap

- [ ] Three modes load and complete a full session each.
- [ ] `words.json` has ≥ 800 items from a documented external source.
- [ ] Tutorial covers all 5 phases of the algorithm doc.
- [ ] Soft timer in drill (60s yellow / 80s red), hard timer in simulation (20:00).
- [ ] Stats screen shows per-tag accuracy after at least 10 items.
- [ ] Installable on iPhone via Safari → Add to Home Screen, runs offline.
- [ ] App shell uses only relative paths.
- [ ] Observer report attached, all critical findings addressed.
- [ ] App reachable at the Pages URL.

---

## Self-review

1. **Spec coverage:** modes, item rendering, data model, tag taxonomy, localStorage schema, architecture, PWA specifics, hosting, observer all map to phases.
2. **Placeholder scan:** no TBDs in code blocks. Word-source choice in 1.1 is intentionally deferred.
3. **Type consistency:** `pickItem`, `scoreAnswer`, `computeStats`, `shuffle` signatures consistent across `app-engine.js`, tests, consumers. Item shape matches `words.json` schema, build script output, drill/sim/stats consumers. State shape consistent.
4. **No `innerHTML`:** all dynamic UI built via `h()` and `mount()`. Tutorial markdown rendered to DOM nodes via `md2nodes()`.
