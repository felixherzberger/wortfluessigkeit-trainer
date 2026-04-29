# Word source attribution

## Selected source(s)
- Source: Leipzig Corpora Collection — German news corpus 2023, 100K-sentence sample (`deu_news_2023_100K`)
- URL: https://wortschatz.uni-leipzig.de/de/download/German
- Direct download: https://downloads.wortschatz-leipzig.de/corpora/deu_news_2023_100K.tar.gz
- License: Creative Commons Attribution 4.0 International (CC BY 4.0)
  - Citation: D. Goldhahn, T. Eckart, U. Quasthoff: *Building Large Monolingual Dictionaries at the Leipzig Corpora Collection: From 100 to 200 Languages.* In: Proceedings of the 8th International Language Resources and Evaluation (LREC'12), 2012.
  - Attribution required when redistributing derived data; satisfied by this file + README.
- Date: 2026-04-29
- Raw file(s):
  - `tools/raw/deu_news_2023_100K.tar.gz` (full archive, 23 MB)
  - `tools/raw/deu_news_2023_100K-words.txt` (extracted word-frequency list, 175 812 word types)
  - `tools/raw/deu_news_2023_100K-meta.txt` (corpus metadata: build date 2024-01-11, 100 000 sentences, 1 768 147 word tokens)
- File format (words.txt): `<index>\t<word>\t<frequency>` UTF-8, TSV.
- Items after filtering: see `words.json` (target ≥ 800).

## Searched but not used
- **AnkiWeb shared decks** ("MedAT-Tanki 2024", "MedAT 2022", "MedAT Basiskenntnissteil 2020") — Wortflüssigkeit-spezifische Wortlisten dort nicht öffentlich zugreifbar ohne Anki-Account-Login + .apkg-Download. Lizenzlage je Deck unklar; Redistribution-Risiko zu hoch.
- **github.com/schoenenberg/medat-wortfluessigkeit** — enthält `etc/words.csv` mit ~60 000 deutschen Worten (auch flektierte Adjektivformen wie "Aalglatte"). **Kein LICENSE-File**, gh-API meldet `license: null`. Daher nicht als Quelle übernommen, um Urheberrecht/Redistribution sauber zu halten. Repo dokumentiert hier zur Vollständigkeit der Recherche.
- **MedAT-prep blogs** (medgurus.de, medat-vorbereitung.at, mission-medat.de, study-med.at, velumed.at) — Wortlisten meist hinter Paywall oder als PDF mit "All rights reserved". Nicht für freie Redistribution geeignet.
- **Wiktionary substantive dump** — Datenmenge groß, aber Extraktion über Wiktextract komplex; Leipzig deckt Bedarf bereits.

## Filtering rules
1. Substantive only, Nominativ Singular (proxy: capitalized word, length-bounded, exclude adjective endings)
2. Length 6–10 (inclusive)
3. No Ä/Ö/Ü/ß
4. No diminutives (-chen / -lein)
5. No proper names (heuristic: filtered later via lowercase letter check + frequency threshold; some city names like AACHEN may slip through and are removed by manual review when noticed)
6. No adjective endings (-lich / -ig / -isch / -bar / -sam / -haft)

## Pipeline
`tools/raw/deu_news_2023_100K-words.txt` → `tools/build-words.js` → `words.json`

The build script reads a plain wordlist (one word per line, optionally TSV with `idx<TAB>word<TAB>freq`), uppercases, dedupes, applies the rules above, then emits scrambled+tagged items.
