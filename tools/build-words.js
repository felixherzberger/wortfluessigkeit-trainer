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
  // Reject Ä/Ö/Ü/ß on the *original* input — ß becomes SS after toUpperCase() in V8.
  if (/[ÄÖÜäöüß]/.test(word)) return false;
  const w = word.toUpperCase();
  if (w.length < 6 || w.length > 10) return false;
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
  const rawPath = process.argv[2] || 'tools/raw/deu_news_2023_100K-words.txt';
  const lemmaPath = process.argv[3] || 'tools/raw/de_noun_lemmas.txt';
  const cap = Number(process.env.MAX_ITEMS || 2500);

  // Allow-list: singular-nominative common-noun lemmas, normalised to MedAT form
  // (uppercase, ß→SS, Ä/Ö/Ü→AE/OE/UE) so we can match the Leipzig token after the same normalisation.
  const lemmaRaw = fs.readFileSync(lemmaPath, 'utf8');
  const allow = new Set();
  for (const line of lemmaRaw.split(/\r?\n/)) {
    const w = line.trim();
    if (!w) continue;
    const norm = w
      .toUpperCase()
      .replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS');
    allow.add(norm);
  }

  const raw = fs.readFileSync(rawPath, 'utf8');
  // Wortschatz Leipzig TSV is "<idx>\t<word>\t<freq>"; also accept plain one-word-per-line.
  const rows = raw.split(/\r?\n/).map(line => {
    const parts = line.split('\t');
    const word = (parts.length >= 2 ? parts[1] : parts[0]).trim();
    const freq = parts.length >= 3 ? Number(parts[2]) : 0;
    return { word, freq };
  }).filter(r => r.word);
  rows.sort((a, b) => b.freq - a.freq);

  // German nouns are capitalised in source text; that's a necessary (not sufficient) prefilter.
  const capOnly = rows.filter(r => /^[A-ZÄÖÜ][a-zäöüß]+$/.test(r.word));
  const seen = new Set();
  const unique = [];
  for (const r of capOnly) {
    const upper = r.word.toUpperCase();
    if (seen.has(upper)) continue;
    if (!isValidMedAT(upper)) continue;
    if (!allow.has(upper)) continue;
    seen.add(upper);
    unique.push(upper);
    if (unique.length >= cap) break;
  }
  const items = unique.map(buildItem);
  fs.writeFileSync('words.json', JSON.stringify(items, null, 0) + '\n');
  console.log(`Wrote ${items.length} items to words.json (lemma allow-list: ${allow.size})`);
}
