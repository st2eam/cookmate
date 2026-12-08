import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchesStepManifest, recipeSteps } from './recipe-steps.mjs';

const list = (...texts) => ({ type: 'list', items: texts.map((text) => ({ text })) });
const recipe = (...blocks) => ({ sections: [{ kind: 'method', blocks }] });

test('separates numbered actions and attaches their original heading and links', () => {
  const link = { label: '牛腩', targetId: 'beef' };
  const source = list('牛腩烧制：\n①下入姜片；\n②加入牛腩。', '面条煮熟。');
  source.items[0].links = [link];
  assert.deepEqual(recipeSteps(recipe(source)), [
    { stage: '牛腩烧制：', text: '①下入姜片；', links: [] },
    { stage: '牛腩烧制：', text: '②加入牛腩。', links: [link] },
    { text: '面条煮熟。', links: undefined },
  ]);
});

test('applies a standalone heading to the following list only', () => {
  const steps = recipeSteps(recipe(list('烧制半成品：'), list('', '①加入蛋皮。', '②加入腐竹。'), list('盛入砂锅。')));
  assert.deepEqual(steps.map(({ stage }) => stage), ['烧制半成品：', '烧制半成品：', undefined]);
  assert.equal(matchesStepManifest(steps, steps.map(({ text }) => ({ text }))), false);
});

test('preserves recipe quantities and distinguishes inline step numbers', () => {
  const source = '炒肉（10份）：(1) 放入肉丝；(2) 加入料汁。';
  const stages = recipeSteps(recipe(list(source)));
  assert.deepEqual(stages.map(({ text }) => text), ['(1) 放入肉丝；', '(2) 加入料汁。']);
  assert.ok(stages.every(({ stage }) => stage === '炒肉（10份）：'));
});

test('keeps source version labels across multiple method sections', () => {
  const source = { sections: [
    { kind: 'method', headings: ['现磨版', '步骤'], blocks: [list('磨豆。')] },
    { kind: 'method', headings: ['冲调版', '步骤'], blocks: [list('冲入热水。')] },
  ] };
  assert.deepEqual(recipeSteps(source).map(({ stage }) => stage), ['现磨版', '冲调版']);
});
