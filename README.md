# Wortflüssigkeit Trainer

PWA for MedAT Wortflüssigkeit practice. Tutorial · Drill · Simulation.

**Live:** https://felixherzberger.github.io/wortfluessigkeit-trainer/

Installable on iPhone / Mac via Safari → Share → *Add to Home Screen*. Works offline after first load.

## Dev

    npm run serve       # http://localhost:8000
    npm run build:words # rebuild words.json from sources (see tools/raw/)
    npm test            # run unit tests

## Source

Word list is built locally from two third-party sources at build time —
neither is committed to this repo. See `tools/source-words.md` for download
instructions and license attribution (Leipzig Corpora CC BY 4.0,
gambolputty/german-nouns CC BY-SA 4.0).
