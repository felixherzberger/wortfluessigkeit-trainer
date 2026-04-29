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
