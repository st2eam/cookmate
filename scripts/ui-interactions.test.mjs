import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

async function load(relativePath) {
  const url = new URL(relativePath, import.meta.url);
  const source = await readFile(url, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));
}

const [swipe, drafts, virtual, mutations] = await Promise.all([
  load('../src/components/beui/swipe.ts'),
  load('../src/features/journal/draftKey.ts'),
  load('../src/pages/catalog/virtualRows.ts'),
  load('../src/features/together/mutationAttempts.ts'),
]);

test('locks horizontal swipes after the threshold and resists overshoot', () => {
  assert.equal(swipe.swipeDirection(10, 0), undefined);
  assert.equal(swipe.swipeDirection(17, 15), undefined);
  assert.equal(swipe.swipeDirection(18, 12), 'horizontal');
  assert.equal(swipe.swipeDirection(6, 12), 'vertical');
  assert.equal(swipe.resistedSwipe(72), 72);
  assert.ok(Math.abs(swipe.resistedSwipe(82) - 74.8) < .001);
  assert.equal(swipe.resistedSwipe(230), 96);
});

test('opens on distance or fast flick, and closes after 24px of backtracking', () => {
  assert.equal(swipe.shouldRevealSwipe(35, .4, false), false);
  assert.equal(swipe.shouldRevealSwipe(36, .1, false), true);
  assert.equal(swipe.shouldRevealSwipe(19, .6, false), false);
  assert.equal(swipe.shouldRevealSwipe(20, .45, false), true);
  assert.equal(swipe.shouldRevealSwipe(48, 0, true), false);
  assert.equal(swipe.shouldRevealSwipe(49, 0, true), true);
});

test('restores a recipe by stable ID after a measurement or column change', () => {
  const rows = new virtual.VirtualRows(2, 100);
  rows.measure(0, 73);
  const items = [{ id: 'rice' }, { id: 'eggs' }, { id: 'soup' }];
  assert.equal(virtual.recipeScrollTop(rows, 2, items, { id: 'soup', inset: 21 }), 94);
  assert.equal(virtual.recipeScrollTop(rows, 2, items, { id: 'rice', inset: 90 }), 72);
  assert.equal(virtual.recipeScrollTop(rows, 2, items, { id: 'fish', inset: 0 }), undefined);
});

test('isolates new and existing drafts by owner and household', () => {
  const key = drafts.diaryDraftKey;
  const keys = [key(undefined, undefined), key('a', undefined), key('a', 'home'), key('b', 'home'),
    key('a', 'home', { id: 'entry' }), key('a:home', undefined)];
  assert.equal(new Set(keys).size, keys.length);
});

test('reuses an operation only until a confirmed outcome', () => {
  let count = 0;
  const attempts = mutations.createMutationAttempts(() => String(++count));
  assert.equal(attempts.get('account-a:redeem'), attempts.get('account-a:redeem'));
  assert.notEqual(attempts.get('account-a:redeem'), attempts.get('account-b:redeem'));
  const previous = attempts.get('account-a:redeem');
  attempts.clear('account-a:redeem');
  assert.notEqual(previous, attempts.get('account-a:redeem'));
});
