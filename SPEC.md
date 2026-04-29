---
name: Wortflüssigkeit Drill PWA
description: Browser-based PWA for MedAT-style word-fluency practice with tutorial, drill, simulation, and per-item-type stats. Installable on iPhone and Mac via "Add to Home Screen".
type: design-spec
date: 2026-04-29
status: draft — awaiting user approval
---

# Wortflüssigkeit Drill PWA — Design Spec

## Goal

A single-page progressive web app that lets Felix practice MedAT Wortflüssigkeit (word fluency, "Buchstabensalat" → German noun) on iPhone and Mac. Tutorial teaches the science-based 5-phase algorithm from `medat/notizen/kff-wortfluessigkeit-algorithmus.md`. Drill mode is endless practice; Simulation mode reproduces real MedAT conditions (15 items / 20 min). Stats track which item types (suffix, cluster, double consonant, etc.) the user struggles with.

Hosted on GitHub Pages, served from this repo. Offline-capable. No backend, no login.

## Non-goals

- No Android, no Windows native app, no React Native.
- No account system, no cloud sync, no leaderboards.
- No content beyond Wortflüssigkeit (no Zahlenfolgen, no Figuren, etc.).
- No automatic word-list generation by the LLM. **The word list MUST come from an existing online source** (Anki decks, MedAT-prep materials, public German noun lists). A search agent finds and adapts the source.
- No ads, telemetry, or analytics.

## User flows

### First open
1. PWA splash → home screen with three buttons: **Tutorial · Drill · Simulation**.
2. On second open, home screen also shows last 7 days mini-stats (items done, accuracy, weakest tag).

### Tutorial flow
1. Phase-by-phase walkthrough of the 5-phase algorithm using the worked LEISTUNG example from `kff-wortfluessigkeit-algorithmus.md`.
2. Each phase: short text, visual of the cloud/inventory, optional "try it yourself" mini-interaction.
3. End: 3 practice items hand-picked to exercise affix-anchor, cluster-first, and pop-out paths.

### Drill flow
1. User picks length filter (6 / 7 / 8 / 9 / 10, or "any").
2. Stream of items. Per item:
   - Buchstabensalat shown as 6–10 letter tiles.
   - Empty solution slots underneath (one per letter).
   - Tap a tile → it animates into the next empty slot. Tap a placed letter → it returns home.
   - 4 answer buttons (A–D) with first-letter options + E ("Keine").
   - Submit checks against canonical solution + canonical first-letter.
   - Soft timer (default on, can be disabled): visual bar, yellow at 60s, red at 80s. Never hard-cuts in drill.
3. Feedback: green/red flash, correct word revealed if wrong, "next" advances.

### Simulation flow
1. 15 random items, 20-minute hard timer.
2. Skip allowed; user can return to skipped items only within the 20 minutes.
3. No feedback per item until the end.
4. End screen: score (X / 15), per-tag breakdown, time spent per item.

## Item rendering and interaction (PAWOO-style)

Inspired by PAWOO's letter-arrangement UX:

- Buchstabensalat row at top: each letter a tile, tap-to-select (mobile-first; drag also supported on desktop).
- Solution row below: empty slots, one per letter of the target word.
- Tile placement: tap tile → fills next empty slot from left; tap a placed tile → returns to its origin position in the salat row.
- Visual states: unplaced (light), placed (dark), being dragged (elevated shadow).
- Submit button is disabled until all slots are filled OR user picks an A–E answer button (the A–E path is the "I know the first letter, don't make me arrange" shortcut, preserving real MedAT mechanics).

## Modes details

### Tutorial
- Static content rendered from a Markdown source colocated in the app (`tutorial.md`, derived from `kff-wortfluessigkeit-algorithmus.md`).
- Interactive LEISTUNG walkthrough: user clicks through Phase 0 → 4, app animates the cloud construction.
- "Tipp"-cards extracted from the Anti-Trap-Cheatsheet and Werkzeuge sections.

### Drill
- Endless. Pulls items at random from `words.json` filtered by selected length.
- Difficulty tags shown after submit so the user learns to recognize them.
- "Skip" allowed without penalty.

### Simulation
- 15 items, 20:00 countdown, real MedAT density.
- No skip-back-after-60s rule (would require per-item timers; deferred to v1.1).
- End report: score, per-tag accuracy, items missed with their canonical solutions.

## Data model

### `words.json`
Array of items. Each item:

```json
{
  "id": "w0001",
  "answer": "LEISTUNG",
  "scrambled": "GULISTNE",
  "length": 8,
  "tags": ["suffix:UNG", "cluster:ST", "diphthong:EI"],
  "first_letter": "L",
  "distractors": ["S", "E", "G"]
}
```

- `answer`: canonical German Substantiv, Nominativ Singular, uppercase, no Ä/Ö/Ü/ß.
- `scrambled`: a deterministic shuffle (so the same item presents the same salat).
- `length`: number of letters.
- `tags`: machine-derived feature tags. Stats are computed against these.
- `first_letter`: first letter of `answer`. Used for A–E logic.
- `distractors`: 3 plausible-looking-but-wrong first letters for A–D answer set; the 4th option in the rendered UI is always the real `first_letter`. Position is randomized per render.

### Tag taxonomy
- `suffix:<X>` for `-UNG`, `-HEIT`, `-KEIT`, `-SCHAFT`, `-ION`, `-IE`, `-EI`, `-UR`, `-NIS`, `-ER`, `-LING`, `-TUM`, `-MENT`, `-AT`, `-ANT`, `-ENT`, `-OR`, `-ISMUS`.
- `prefix:<X>` for `BE-`, `GE-`, `VER-`, `VOR-`, `ENT-`, `ER-`, `ZER-`, `UN-`, `AB-`, `AN-`, `AUF-`, `AUS-`, `EIN-`, `MIT-`, `NACH-`, `ZU-`.
- `cluster:<X>` for `CH`, `CK`, `SCH`, `PF`, `PH`, `ST`, `SP`, `TZ`, `QU`.
- `diphthong:<X>` for `EI`, `IE`, `AU`, `EU`, `AI`.
- `double:<XX>` for `TT`, `SS`, `FF`, `LL`, `MM`, `NN`, `PP`, `RR`.
- `length:<n>` for fast filtering.

Tagging is computed once when `words.json` is built. Code in `tools/tag-words.js` (run as a build step, not at runtime).

### `localStorage` schema
Single key `wf-state`. JSON value:

```json
{
  "version": 1,
  "settings": { "soft_timer": true, "length_filter": "any" },
  "history": [
    { "id": "w0001", "mode": "drill", "ts": 1714400000, "correct": true, "ms": 24300, "answered_first_letter": "L" }
  ],
  "tutorial_completed": true
}
```

History capped at 5,000 entries (FIFO eviction). Stats dashboard reads from this.

## Architecture

```
medat/apps/wortfluessigkeit/
├── index.html           # shell, screen routing
├── app.js               # all logic (mode controller, drill engine, sim engine, stats)
├── tutorial.js          # tutorial module + LEISTUNG walkthrough
├── style.css            # all styles (tokens at top)
├── words.json           # data, generated by build step (NOT hand-edited)
├── manifest.json        # PWA manifest
├── service-worker.js    # offline cache (cache-first for assets, network-first for words.json on update)
├── icons/               # 192, 512, maskable
│   ├── icon-192.png
│   ├── icon-512.png
│   └── icon-maskable.png
├── tools/
│   ├── source-words.md  # docs which online source was used + license/attribution
│   ├── build-words.js   # consumes raw source → emits words.json with tags
│   └── raw/             # raw downloaded source files (committed for reproducibility)
├── tutorial.md          # source markdown for tutorial content
├── SPEC.md              # this file
└── README.md            # quickstart + Pages URL
```

### Module boundaries (within app.js)
Single file but with clear sections, each documented:

- **Router** — three screens (`home`, `drill`, `sim`, `tutorial`, `stats`). Hash-based routing.
- **Item engine** — picks next item, applies length filter, tracks history within a session.
- **Tile UI controller** — handles tap/drag, slot placement, visual state.
- **Timer** — soft timer (drill) and hard timer (sim). Pure: emits tick events.
- **Stats** — reads `localStorage`, computes per-tag accuracy, renders dashboard.
- **Persistence** — single `loadState()` / `saveState()` pair, debounced.

If `app.js` exceeds ~600 lines, split into separate ES modules. Initial estimate: ~400 lines.

## PWA specifics

- `manifest.json` — name, short name, theme color, icons (192/512 + maskable), start URL `./`, display `standalone`, scope `./`.
- `service-worker.js` — cache-first for app shell; on install, precache `index.html`, `app.js`, `tutorial.js`, `style.css`, `words.json`, icons. Update strategy: stale-while-revalidate; bump cache version on each release.
- iOS-specific: `<link rel="apple-touch-icon">` and `<meta name="apple-mobile-web-app-capable">`. Tested install flow on iOS Safari → Add to Home Screen.

## Hosting

**Locked decision: separate, dedicated GitHub repo for the app only.** The `life` repo (Life OS) must NEVER be pushed to GitHub.

Implementation:
- The `medat/apps/wortfluessigkeit/` directory becomes its own independent git repo (nested inside the `life` working tree on disk, but with its own `.git/`).
- The parent `life` repo's `.gitignore` adds `medat/apps/wortfluessigkeit/` so nothing of the app ever gets accidentally committed into Life OS.
- New public GitHub repo created via `gh repo create felixherzberger/wortfluessigkeit-trainer --public` (or similar name).
- Pages enabled on `main` branch, root directory.
- Final URL: `https://felixherzberger.github.io/wortfluessigkeit-trainer/`.

App uses **relative paths only** so the same build works locally (`file://`) and on Pages.

## Build agents (parallel)

Implementation is delegated to 4 parallel agents + 1 observer (per Felix's request).

| Agent | Tools | Deliverable |
|-------|-------|-------------|
| **A — Word Sourcer** (search-heavy) | WebSearch, WebFetch, Bash | Find an existing online MedAT-WF word list (Anki shared decks, MedAT prep blogs, GitHub repos, Wortschatz Leipzig). Download raw source(s) into `tools/raw/`. Document source + license in `tools/source-words.md`. Emit `words.json` via `tools/build-words.js`, applying the filter rules and tag taxonomy. **Must NOT generate words from its own knowledge** — only filter/transform existing sources. Target: ≥ 800 valid items. |
| **B — UI Builder** | Edit, Write, Read | `index.html`, `app.js`, `style.css` covering home + drill + simulation + tile UI + stats screen. Drill works against a stub `words.json`. Mobile-first. |
| **C — Tutorial Builder** | Edit, Write, Read | `tutorial.md` adapted from `medat/notizen/kff-wortfluessigkeit-algorithmus.md`, plus `tutorial.js` rendering the markdown + interactive LEISTUNG walkthrough. |
| **D — PWA Plumbing** | Edit, Write, Bash | `manifest.json`, `service-worker.js`, generated icons (PNG, three sizes), iOS meta tags wired into `index.html`. |

Agents run in parallel after a small bootstrap commit (this spec + empty file scaffolds + a minimal stub `words.json` so B can develop independently of A).

### Observer (sequential, after agents finish)

Dispatched as `superpowers:code-reviewer`. Boots the app via a local static server, navigates with Playwright MCP, and verifies:

1. **Wordlist compliance**: 100-item random sample → no Ä/Ö/Ü/ß, no diminutives, no obvious adjectives/verbs, all 6–10 letters.
2. **Algorithm fidelity**: tutorial covers all 5 phases, all 4 tools, both timers (60s yellow / 80s red).
3. **Drill mechanics**: tile tap places into next slot, tap-back returns, A–E buttons score correctly.
4. **Simulation mechanics**: 15 items presented, 20-min countdown, end-screen with per-tag stats.
5. **PWA**: manifest valid, service worker registers, app shell loads offline after first visit.
6. **localStorage**: history persists across reload, capped at 5000.

Observer outputs a fix list. Main thread applies fixes (no second observer pass unless major rework).

## Acceptance criteria

- [ ] Three modes load and complete a full session each.
- [ ] `words.json` has ≥ 800 items, sourced from a documented external source.
- [ ] Tutorial covers all 5 phases of the algorithm doc.
- [ ] Soft timer in drill (60s yellow / 80s red), hard timer in simulation (20:00 countdown, ends sim).
- [ ] Stats screen shows per-tag accuracy after at least 10 items completed.
- [ ] Installable on iPhone via Safari → Add to Home Screen, runs offline after first load.
- [ ] App shell uses only relative paths.
- [ ] Observer review report attached to repo as `OBSERVER-REPORT.md`, all critical findings addressed.
- [ ] App reachable at a working URL (Pages or other) — final step, gated on remote setup.

## Open issues / risks

1. **Word source priority** (locked): (1) existing curated MedAT-WF list (Anki deck, GitHub, MedAT-prep blog) ≥ 800 items — preferred. (2) Composite of multiple smaller curated lists merged + deduplicated. (3) Filtered Wortschatz Leipzig noun list as last resort, with explicit `FALLBACK` flag in `tools/source-words.md`. The agent must NOT invent words from its own knowledge.
2. **Anki deck licenses** — Anki shared decks are typically CC-BY-SA. License must be checked and recorded in `tools/source-words.md`. If only restrictive sources exist, link out and use the public-domain Wortschatz fallback instead of bundling.
3. **Distractor quality** — v1 uses frequency-weighted random first-letters (S/D/A/K/B/W heavy, C/Y rare per the algorithm doc). If practice shows accuracy too high, follow-up spec for hand-curated distractors.
4. **iOS PWA quirks** — Safari is spotty about service worker installs and "Add to Home Screen" prompts. Manual testing on Felix's actual iPhone is part of acceptance.

## Out of scope (explicit)

- Account system, cloud sync, multi-device sync.
- Other MedAT subtests.
- A backend.
- Push notifications.
- Auto-deployment via GitHub Actions (manual `git push` to Pages branch is fine v1).
