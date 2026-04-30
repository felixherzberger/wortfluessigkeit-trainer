# Word source attribution

`words.json` is built from two third-party data sources at build time. **Neither is committed to this repo** (see `.gitignore` — `tools/raw/` is excluded). Re-download them locally before running `npm run build:words`.

## 1. Frequency corpus (provides the word stream + frequency ranking)

- **Source:** Leipzig Corpora Collection — German news 2023, 100K-sentence sample (`deu_news_2023_100K`)
- **License:** Creative Commons Attribution 4.0 International (CC BY 4.0)
- **Download:** https://downloads.wortschatz-leipzig.de/corpora/deu_news_2023_100K.tar.gz
- **Citation:** D. Goldhahn, T. Eckart, U. Quasthoff. *Building Large Monolingual Dictionaries at the Leipzig Corpora Collection: From 100 to 200 Languages.* LREC'12 (2012).
- **Place at:** `tools/raw/deu_news_2023_100K-words.txt` (extracted from the .tar.gz, format: `<idx>\t<word>\t<freq>`)

## 2. Common-noun lemma allow-list (filters out proper names + plurals + inflections)

- **Source:** `gambolputty/german-nouns` (Wiktionary-derived)
- **License:** CC BY-SA 4.0 (used as a *filter* at build time only; no gambolputty data ships in this repo)
- **Download:** https://github.com/gambolputty/german-nouns → `german_nouns/nouns.csv`
- **Place at:** `tools/raw/de_noun_lemmas.txt`
- **Pre-processing:** extract column 1 (`lemma`) for rows where column 2 (`pos`) contains `Substantiv` and does *not* contain `Toponym`, `Nachname`, or `Vorname`. The build script in this repo does the lemma extraction; if you have the CSV, run:

  ```js
  // one-shot in node, see git history of build-words.js for full snippet
  // produces tools/raw/de_noun_lemmas.txt (~90k lemmas)
  ```

## Searched but not used

- **AnkiWeb shared decks** ("MedAT-Tanki", "MedAT 2022", "MedAT Basiskenntnissteil") — Wortflüssigkeit-specific word lists not publicly accessible without Anki account; per-deck license unclear; redistribution risk too high.
- **github.com/schoenenberg/medat-wortfluessigkeit** — `etc/words.csv` exists but **no LICENSE file**; redistribution risk; not used.
- **MedAT-prep blogs** (medgurus.de, medat-vorbereitung.at, mission-medat.de, study-med.at, velumed.at) — paywalled or "all rights reserved" PDFs.
- **Wiktionary direct dump** — superseded by gambolputty extract above (same upstream).

## Filtering rules (in `tools/build-words.js`)

1. Token must be capitalised in source (German common-noun heuristic).
2. Length 6–10 inclusive after uppercasing.
3. No Ä / Ö / Ü / ß.
4. No diminutive endings (-CHEN / -LEIN).
5. No adjective endings (-LICH / -IG / -ISCH / -BAR / -SAM / -HAFT).
6. **Token must appear in the common-noun-lemma allow-list** (excludes proper names, plurals, inflected forms).
7. Sorted by Leipzig frequency descending; first 2500 unique items kept.

## Pipeline

```
tools/raw/deu_news_2023_100K-words.txt   ┐
tools/raw/de_noun_lemmas.txt             ┴─→  tools/build-words.js  →  words.json
```

The output `words.json` is a strict subset of the Leipzig corpus, attributed under CC BY 4.0. The gambolputty list acts as an allow-list filter only — no gambolputty content appears in the output.
