import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickItem, scoreAnswer, computeStats, pickDistractorsForItem } from '../app-engine.js';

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
test('pickDistractorsForItem returns 3 unique non-correct letters from word', () => {
  const item = SAMPLE[0]; // LEISTUNG, scrambled GULISTNE, first L
  const d = pickDistractorsForItem(item);
  assert.equal(d.length, 3);
  assert.equal(new Set(d).size, 3);
  assert.ok(!d.includes('L'));
  for (const ch of d) assert.ok(item.scrambled.includes(ch), `${ch} should appear in ${item.scrambled}`);
});

test('pickDistractorsForItem falls back when word has too few unique letters', () => {
  const item = { first_letter: 'A', scrambled: 'AAAB' };
  const d = pickDistractorsForItem(item);
  assert.equal(d.length, 3);
  assert.equal(new Set(d).size, 3);
  assert.ok(!d.includes('A'));
  assert.ok(d.includes('B'));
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
