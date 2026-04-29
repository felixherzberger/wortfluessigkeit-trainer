import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tagWord, scrambleDeterministic, isValidMedAT, pickDistractors, buildItem } from '../tools/build-words.js';

test('tagWord identifies -UNG suffix', () => {
  assert.ok(tagWord('LEISTUNG').includes('suffix:UNG'));
});
test('tagWord identifies SCH cluster', () => {
  assert.ok(tagWord('MASCHINE').includes('cluster:SCH'));
});
test('tagWord identifies double consonants', () => {
  assert.ok(tagWord('KAFFEE').includes('double:FF'));
});
test('tagWord identifies BE prefix', () => {
  assert.ok(tagWord('BEDEUTUNG').includes('prefix:BE'));
});
test('tagWord includes length tag', () => {
  assert.ok(tagWord('LEISTUNG').includes('length:8'));
});
test('isValidMedAT rejects umlauts', () => {
  assert.equal(isValidMedAT('GRÖSSE'), false);
});
test('isValidMedAT rejects sharp s', () => {
  assert.equal(isValidMedAT('STRAßE'), false);
});
test('isValidMedAT rejects diminutives', () => {
  assert.equal(isValidMedAT('MAEDCHEN'), false);
});
test('isValidMedAT length 6-10', () => {
  assert.equal(isValidMedAT('HAUS'), false);
  assert.equal(isValidMedAT('LEISTUNG'), true);
  assert.equal(isValidMedAT('UNGLAUBLICHKEIT'), false);
});
test('isValidMedAT rejects adjective endings', () => {
  assert.equal(isValidMedAT('FROEHLICH'), false);
});
test('scrambleDeterministic stable', () => {
  assert.equal(scrambleDeterministic('LEISTUNG'), scrambleDeterministic('LEISTUNG'));
});
test('scrambleDeterministic preserves letters', () => {
  const s = scrambleDeterministic('LEISTUNG');
  assert.equal(s.length, 8);
  assert.deepEqual([...s].sort(), [...'LEISTUNG'].sort());
});
test('scrambleDeterministic differs from input', () => {
  assert.notEqual(scrambleDeterministic('LEISTUNG'), 'LEISTUNG');
});
test('pickDistractors returns 3 unique non-correct', () => {
  const d = pickDistractors('LEISTUNG');
  assert.equal(d.length, 3);
  assert.equal(new Set(d).size, 3);
  assert.ok(!d.includes('L'));
});
test('buildItem produces full schema', () => {
  const item = buildItem('LEISTUNG', 0);
  assert.equal(item.id, 'w0001');
  assert.equal(item.answer, 'LEISTUNG');
  assert.equal(item.length, 8);
  assert.equal(item.first_letter, 'L');
  assert.ok(Array.isArray(item.tags));
  assert.equal(item.distractors.length, 3);
});
