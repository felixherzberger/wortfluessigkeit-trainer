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
