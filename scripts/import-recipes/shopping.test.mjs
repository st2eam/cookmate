import assert from 'node:assert/strict';
import test from 'node:test';
import { buildShoppingIndex } from './shopping.mjs';

function uses(ingredients, method) {
  const id = 'test-recipe';
  return buildShoppingIndex({ [id]: { id, name: '测试菜', sections: [
    { kind: 'ingredients', headings: ['配料'], blocks: [{
      type: 'list', items: ingredients.map((entry) => typeof entry === 'string' ? { text: entry } : entry),
    }] },
    { kind: 'method', headings: ['步骤'], blocks: method.map((text) => ({ type: 'text', text })) },
    { kind: 'nutrition', headings: ['营养成分'], blocks: [{ type: 'text', text: '每份成品：40g香葱' }] },
  ] } })[id];
}

test('keeps preparation, ratio, and assembly quantities distinct', () => {
  const rows = uses(['鸡', '盐', '酱油', '香葱'], [
    '鸡肉调料配制（1 份）：40g酱油。',
    '每 500g 鸡用 5g 盐、3g 酱油腌制 20 分钟。',
    '出品时淋上 75g 鸡肉调料。',
  ]);
  assert.deepEqual(rows.find(({ name }) => name === '盐'), {
    name: '盐', amount: '5 g', quantity: 5, unit: 'g', basis: '每 500 g 鸡',
  });
  assert.deepEqual(rows.filter(({ name }) => name === '酱油').map(({ amount, basis }) => [amount, basis]), [
    ['40 g', '每份调料'], ['3 g', '每 500 g 鸡'],
  ]);
  assert.equal(rows.find(({ name }) => name === '鸡肉调料').basis, '出品用量');
  assert.deepEqual(rows.find(({ name }) => name === '香葱'), { name: '香葱' });
  assert.deepEqual(rows.find(({ name }) => name === '鸡'), { name: '鸡' });
});

test('normalizes compatible units and carries through a verified archive reference', () => {
  const rows = uses([
    { text: '剁椒酱（老乡鸡中央厨房）', links: [{ label: '剁椒酱', targetId: 'ingredients-archive' }] },
    '豆油', '盐',
  ], ['装配（单份出品）：加入0.05kg剁椒酱、豆油15毫升，再加盐1勺。']);
  assert.deepEqual(rows[0], {
    name: '剁椒酱', archiveId: 'ingredients-archive', amount: '0.05 kg', quantity: 50, unit: 'g',
    basis: '每份成品', perServing: true,
  });
  assert.equal(rows[1].unit, 'mL');
  assert.equal(rows[1].quantity, 15);
  assert.deepEqual(rows[2], { name: '盐', uncertain: true });
});
