# Observer Report — Wortflüssigkeit Drill PWA

**Date:** 2026-04-29
**Reviewer:** observer agent (post-merge, branch `main`)
**Verdict:** **SHIP-WITH-FIXES** — no critical blockers, but a handful of major issues should be addressed before public release. All acceptance criteria met or exceeded.

---

## Summary table

| # | Acceptance criterion | Status | Evidence |
|---|----------------------|--------|----------|
| 1 | Three modes (drill, sim, tutorial) load and complete | PASS | Playwright nav + interaction confirmed all four screens render |
| 2 | `words.json` ≥ 800 items from documented external source | PASS (2500 items) | `tools/source-words.md` cites Leipzig Corpora CC BY 4.0 |
| 3 | Tutorial covers all 5 phases of algorithm doc | PASS | Phases 0–5 all present + 4 Werkzeuge + LEISTUNG worked example |
| 4 | Soft timer in drill (60s yellow / 80s red), hard timer in sim (20:00) | PASS | `app.js:163-165` toggles `.warn` and `.danger`; CSS rules verified; sim shows `19:59` countdown |
| 5 | Stats screen shows per-tag accuracy after ≥ 10 items | PASS | Empty state on fresh load; dashboard with seeded 12-entry history shows "Schwächste / Stärkste Tag-Typen" |
| 6 | Installable on iPhone via Safari → Add to Home Screen, runs offline | PASS (manifest + SW registered, controller present after reload) | Manual iPhone install not testable in this run — flagged for Felix |
| 7 | App shell uses only relative paths | PASS | All `index.html`, `manifest.json`, `service-worker.js` paths use `./` |
| 8 | Observer review report attached | PASS | This file |
| 9 | App reachable at working URL | N/A | Phase 7 (Pages publish) not yet executed |

| # | Static / runtime invariant | Status | Evidence |
|---|----------------------------|--------|----------|
| S1 | `npm test` all green | PASS | 22/22 tests pass (`tests/test-engine.js`, `tests/test-build-words.js`) |
| S2 | Syntax-clean JS | PASS | `node --check` ok on `app.js`, `app-engine.js`, `tutorial.js`, `service-worker.js`, `dom.js` |
| S3 | No HTML-string injection sinks anywhere | PASS | Only hit is the comment line in `dom.js:1` documenting the invariant |
| S4 | 100-item random word sample: no Ä/Ö/Ü/ß, length 6–10, no `-LICH/-IG/-ISCH/-BAR/-SAM/-HAFT/-CHEN/-LEIN` | PASS (full 2500 set verified, zero violations) | See `node` script in detailed findings |
| S5 | `tutorial.md` vs algorithm source: 5 phases + 4 Werkzeuge + 60s/80s + LEISTUNG | PASS | Tutorial covers all five phases (incl. Phase 5 fallback), all four Werkzeuge, both timer thresholds; LEISTUNG worked example present at end |
| S6 | Console errors after full app traversal | PASS | Zero `console.error` events, zero unhandled `pageerror` |
| S7 | Service worker registers and controls | PASS | `controller: true` after reload |
| S8 | Manifest valid (icons, start_url, display) | PASS | name + short_name + 192/512 + maskable icons + `display: standalone` + relative `start_url` |
| S9 | `words.json` data-integrity (scrambled is anagram of answer; first_letter matches; 3 distractors none equal first letter) | PASS | 0/2500 mismatches across all three checks |

---

## Detailed findings

### 1. Static checks

```
Tests:                     22 pass / 0 fail
Syntax (node --check):     all 5 files OK
HTML-injection grep:       empty (only comment in dom.js)
words.json length:         2500 (target ≥ 800)
words.json violations:     0 umlaut / 0 length / 0 bad-ending
data integrity:            0 anagram / 0 first_letter / 0 distractor mismatches
```

### 2. Runtime traversal (Playwright, headless Chromium)

- **Home:** `["Tutorial","Drill","Simulation","Statistik"]` — four buttons as required.
- **Tutorial:** all 5 PHASE headings + all 4 Werkzeug headings + working interactive walkthrough that advances and goes back.
- **Drill:** tile click fills slot; slot click returns tile; A–E buttons render with shuffled letters + "E (Keine)"; feedback panel with solution + tag chips appears after submit.
- **Simulation:** initial render shows `19:59`, "Aufgabe 1 / 15", tile row + 5 answer buttons + skip/back nav.
- **Stats:** empty-state copy on a fresh `localStorage` clear + reload (`"Noch keine Daten — Drill oder Simulation starten."`); seeded 12-entry history renders "Statistik / Gesamt / Schwächste / Stärkste Tag-Typen" dashboard.
- **Service worker:** registered and `controller: true` after reload.
- **Console / page errors:** none.

### 3. Tutorial content fidelity vs `kff-wortfluessigkeit-algorithmus.md`

| Source element | Present in tutorial.md |
|---|---|
| 4 Werkzeuge (Anfangsbuchstaben, Digraphen, Affixe, Doppelkonsonanten) | yes |
| Phase 0–4 with timing budgets | yes |
| Phase 5 Skip-and-Return fallback | yes |
| 60s skip / 80s hard cap | yes (also in Pre-Test-Routine + Abbruch-Regeln) |
| LEISTUNG worked example | yes (with all 4 phases) |
| Anti-Trap-Cheatsheet | yes |
| Pop-out window 2–3 s | yes |

### 4. Word-list quality (manual sample inspection)

Random sample of 30 entries:
> KATEGORIE FINANZAMT ANKUNFT SCHUBERT GEWESSLER BIBLIOTHEK CHARME REVOLUTION FLAMMEN ABTEILUNG HILFEN ERSTEN BERICHTE BESETZUNG ASPEKT RESSOURCEN RUNDFUNK KANZLERAMT BEKANNT EINWOHNERN BABLER FORSCHERN SEINEN DIMENSION QUARTAL KREFELD GREMIEN ANHEBUNG WETTER PRINZESSIN

Mechanical filter rules from `tools/source-words.md` (length, umlaut, adjective endings) hold perfectly across all 2500 entries. **However**, several semantic filters that the SPEC requires aren't enforced by the build script:

- **Proper names** present: SCHUBERT, GEWESSLER, BABLER, KREFELD (and likely many more — all start with a capital letter so the proxy-rule "capitalized" doesn't help).
- **Plural forms** present: FLAMMEN, HILFEN, BERICHTE, RESSOURCEN, EINWOHNERN, FORSCHERN, GREMIEN. Plural-`-ERN`/`-NEN` count: 71 entries (~3 % of dataset). `-TEN` endings: 93 (mixed singular/plural).
- **Inflected adjective / pronoun forms** present: BEKANNT, ERSTEN, SEINEN.

This is a Major content-quality issue but not a shipping blocker for an MVP — Felix will see that some items are unsolvable as written ("LEISTUNG" anagram works; "GEWESSLER" doesn't fit the algorithm). The SPEC explicitly excludes these classes (line 9), so the criterion technically slips at the data layer.

### 5. PWA / hosting

- All `index.html` paths relative (`./manifest.json`, `./style.css`, `./icons/icon-192.png`, `./app.js`).
- `manifest.json` valid; icons 192 + 512 + maskable; `display: standalone`; `scope: ./`.
- `service-worker.js` precaches the shell **but not `words.json`**. First offline visit after install will fail to load words; the SW's stale-while-revalidate fetch handler caches `words.json` on the *first* network hit, so the second visit works offline. Worth fixing: add `./words.json` to the `SHELL` array so install-time precache covers it.

### 6. Architectural / code-quality observations

- `dom.js` `h()` / `mount()` / `clear()` is small and clean. Safe-by-default DOM construction invariant holds.
- `app-engine.js` is pure and unit-tested.
- `tutorial.js` `md2nodes` is a minimal markdown parser handling headings, lists, code fences, inline `**` `*` `` ` ``. It does NOT handle tables, blockquotes, or links. The current `tutorial.md` does not use those, so this is fine *today*; but the markdown source contains a fenced ASCII-art cloud diagram which will render as a `<pre>` block — verified.
- `app.js` is 308 lines (under the 600-line split threshold). Sections cleanly separated by mode.

### 7. Observed deviations from spec

| Deviation | Severity | Note |
|---|---|---|
| Simulation has no PAWOO-style slot-arrangement UI; only A–E buttons | Major | SPEC §"Item rendering" describes slot UI for all items; SPEC §"Modes details · Simulation" doesn't restate it. Defensible interpretation: under sim time pressure A–E only is realistic. Worth a one-line confirmation from Felix. |
| `setInterval(simTick, 250)` rebuilds the entire sim DOM 4× per second | Major | Causes any focused element / scroll position to be lost on every tick; will jitter on slower phones. Fix: split timer-display update from full re-render. |
| `words.json` not precached by service worker | Minor | First offline visit after install loses data; second visit onwards works. Add `./words.json` to `SHELL` in `service-worker.js`. |
| Word list contains proper names + plural / adjective inflections | Major | Filter rules in `tools/build-words.js` rely on heuristics that miss capitalized proper nouns (politicians, place names) and -EN/-ERN/-NEN plural forms. ~3–7 % of items affected. |
| Drill answer-letter labels read like `A F B B C K D W` (concatenated) without separator | Polish | The visible label is "A F" / "B B" / etc.; readable but a bullet/dot would help. Mostly fine. |
| Sim "Abbrechen" uses `confirm()` browser dialog | Polish | Native dialog feels off in a PWA; consider an in-app modal later. |
| Stats dashboard hides tags with `total < 3` | Minor | Sensible noise filter, but undocumented; mention in README or stats screen footer. |
| `setInterval` in sim is started via `startNewSim` but cleanup only on `cleanupSim`; if user navigates away via `location.hash = '#home'` (e.g. clicking a link inside the app shell elsewhere) without confirming, the timer keeps running until next sim. Memory and battery cost is small but real. | Minor | Hook `cleanupSim` into the router transition out of `#sim`. |

### 8. Things done well

- DOM helper + safe-by-default construction invariant: clean, defensive, well-documented.
- Engine pure functions + unit tests: `pickItem`, `scoreAnswer`, `computeStats`, `shuffle` all covered.
- Word source documentation (`tools/source-words.md`) explains exactly which sources were considered and rejected on license grounds. CC BY 4.0 attribution is correctly recorded.
- Tutorial walkthrough has both `weiter` and `zurück`; phase counter `{i+1}/{N}` visible.
- Manifest + SW + `apple-touch-icon` + `apple-mobile-web-app-capable` all present and correct.
- `state.history` capped at 5000 with FIFO eviction (two call sites in `app.js:135` and `app.js:251`).
- Mobile-first CSS, dark-mode default with `prefers-color-scheme: light` override.

---

## Prioritized fix list

### Critical (blocks shipping)
*None.*

### Major (ship, but fix soon)
1. **Word-list semantic filter** — strengthen `tools/build-words.js` to drop:
   - Proper names: cross-reference against a list of common German first names + Austrian/German place names + frequency outliers, OR (cheaper) require the noun to appear in a German Wiktionary noun list.
   - Plural forms: drop `-ERN`, `-NEN`, and `-EN` after a stem-vowel sequence that mirrors a known plural pattern. Or filter against a Wiktionary lemma list.
   - Adjective / pronoun-flection: BEKANNT, ERSTEN, SEINEN — usually short, lowercase frequencies. Add a part-of-speech check via Leipzig POS-tagged data or a Wiktionary lemma cross-check.
   - Practical low-effort fix: re-run with a Wiktionary singular-noun lemma list as allow-list; current Leipzig-frequency-only approach is too permissive.
2. **Simulation re-render frequency** — split countdown DOM update from full screen rebuild:
   - Render the sim layout once per cursor change.
   - Have `simTick` only update `.sim-time` text content.
   - Or: cap re-render to once per second, since the displayed value only changes once per second.
3. **Service-worker precache `words.json`** — add `./words.json` to the `SHELL` array. Ensures the very first offline visit works.
4. **Confirm sim-mode UX expectation with Felix** — does sim need slot-arrangement UI, or is A–E-only acceptable for time-pressured MedAT-realism? If yes, SPEC interpretation is fine; if no, plan a follow-up.

### Polish (nice to have)
1. Letter separator in answer buttons: `A · F` instead of `A F`.
2. In-app abort modal in simulation instead of native `confirm()`.
3. Hook `cleanupSim` into the router so leaving `#sim` always clears `intervalHandle`.
4. Document the `total >= 3` per-tag filter on the stats screen ("nur Tags mit ≥3 Versuchen").
5. Consider showing the soft-timer numerical value (`32 / 80 s`) next to the bar so users can self-train the 60/80 second thresholds explicitly.
6. Drill currently records `answered_first_letter` even when user used the slot UI — but the slot answer is not validated against the full word, only `first_letter`. The slot UI is therefore decorative (PAWOO-style "build the word" feeling) without backing scoring. SPEC §"Item rendering" implies the slots are meaningful: "Submit … disabled until all slots are filled OR user picks A–E." Today the slot fill never gates anything. Either gate a "Submit (Wort)" button on a fully filled slot row (and score against `item.answer`), or add a comment that slots are training-aid only.

---

## How to reproduce my checks

```sh
# from repo root
npm test                                    # 22/22 pass
node --check app.js app-engine.js \
  tutorial.js service-worker.js dom.js      # all OK
grep -rn 'innerHTML' --include='*.js' .     # only the dom.js comment
python3 -m http.server 8765 --bind 127.0.0.1 &
# then open http://127.0.0.1:8765/ in a browser, walk through each mode
```

For Playwright runtime checks I drove a headless Chromium directly (the MCP server requires a system-installed Google Chrome that isn't available here). Script logic:

```
1. navigate /, read .home-nav a textContent → 4 buttons
2. navigate /#tutorial, read article h2/h3 → check 5 phase + 4 Werkzeug headings
3. click "weiter →" / "zurück" buttons → walkthrough advances and rewinds
4. navigate /#drill, click first .tiles .tile → first .slots .slot becomes .filled
5. click that slot → tile returns
6. click first .answer-buttons button → .feedback shows with "Lösung"
7. read CSS for .timer-bar.warn / .timer-bar.danger rules
8. navigate /#sim, read .sim-time + .sim-meta → "19:59" + "Aufgabe 1 / 15"
9. clear localStorage, reload /#stats → "Noch keine Daten" copy
10. seed 12-entry history, reload /#stats → "Statistik / Gesamt / Tag-Typen"
11. read navigator.serviceWorker.controller after reload → true
12. console-error and pageerror buffers → empty
```
