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

const FALLBACK_LETTERS = ['S','D','A','K','B','W','M','P','F','H','G','V','L','T','R','N','E','I','O','U','Z','J'];

// Pick 3 distractor letters that actually appear in the scrambled word, so wrong
// options can't be eliminated just by checking which letters aren't there.
export function pickDistractorsForItem(item) {
  const correct = item.first_letter;
  const seen = new Set([correct]);
  const out = [];
  const fromWord = shuffle([...new Set(item.scrambled)]);
  for (const ch of fromWord) {
    if (seen.has(ch)) continue;
    seen.add(ch); out.push(ch);
    if (out.length === 3) return shuffle(out);
  }
  for (const ch of FALLBACK_LETTERS) {
    if (seen.has(ch)) continue;
    seen.add(ch); out.push(ch);
    if (out.length === 3) break;
  }
  return shuffle(out);
}
