import assert from 'node:assert/strict';
import test from 'node:test';
import { buildShoppingIndex } from './shopping.mjs';

function uses(ingredients, method, id = 'test-recipe') {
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

test('reconciles both names in the reviewed stir-fry and retains every use of oil', () => {
  const rows = uses(['五花肉片（供应商）', '瘦肉片', '螺丝椒块（供应商）', '大豆油', '盐'], [
    '将200g肥肉片用60g大豆油煸炒至油脂渗出；',
    '下入800g瘦肉片炒至肉片变色；',
    '将60g大豆油烧热，加入940g螺丝椒和6g盐。',
  ], 'stir-fried-f727bf7f772f852b');
  assert.deepEqual(rows.map(({ name, amount }) => [name, amount]), [
    ['五花肉片（供应商）', '200 g'], ['瘦肉片', '800 g'], ['螺丝椒块（供应商）', '940 g'],
    ['大豆油', '60 g'], ['大豆油', '60 g'], ['盐', '6 g'],
  ]);
  assert.ok(rows.every(({ perServing }) => !perServing));
  assert.equal(uses(['五花肉片'], ['取200g肥肉片过油。'])[0].amount, undefined);
});

test('retains the soaked weight separately from the ingredient name', () => {
  const rows = uses(['干海带丝', '盐'], ['加入1400g泡发后的海带丝、10g盐'], 'stir-fried-cc23a14ceaaa89c2');
  assert.deepEqual(rows[0], {
    name: '干海带丝', sourceName: '泡发后的海带丝', amount: '1400 g', quantity: 1400, unit: 'g', basis: '工艺用量',
  });
});

test('does not attach a shared weight to one of two ingredients or use a step number as weight', () => {
  const rows = uses(['菜籽油', '小母鸡', '鸡边腿'], ['①200g菜籽油烧热；将1700g鸡块倒入锅中。']);
  assert.deepEqual(rows.map(({ name, amount }) => [name, amount]), [
    ['菜籽油', '200 g'], ['小母鸡', undefined], ['鸡边腿', undefined],
  ]);
});
