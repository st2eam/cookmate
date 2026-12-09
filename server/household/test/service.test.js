const { createHash } = require('node:crypto');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHouseholdService } = require('../service');

function setup() {
  let db = new Map();
  let clock = Date.parse('2026-12-09T08:00:00Z');
  let sequence = 0;
  const photos = new Map();
  const adapter = (data) => ({
    get: async (kind, id) => structuredClone(data.get(`${kind}:${id}`)),
    set: async (kind, id, value) => { data.set(`${kind}:${id}`, structuredClone(value)); },
    list: async (homeId, offset) => [...data.entries()].filter(([key, item]) =>
      key.startsWith('item:') && item.homeId === homeId).map(([, item]) => structuredClone(item)).slice(offset, offset + 100),
    listJournal: async (scope, offset, size) => [...data.entries()].filter(([key, item]) =>
      key.startsWith('journal:') && item.scope === scope).map(([, item]) => structuredClone(item)).slice(offset, offset + size),
  });
  const store = Object.fromEntries(['get', 'set', 'list', 'listJournal'].map((key) => [key, (...args) => adapter(db)[key](...args)]));
  const service = createHouseholdService({
    store,
    async transaction(run) {
      const staged = structuredClone(db);
      const result = await run(adapter(staged));
      db = staged;
      return result;
    },
    now: () => clock,
    loginCode: () => String(12345678 + sequence++),
    hash: (input) => createHash('sha256').update(input).digest('hex'),
    random: () => String(++sequence).padStart(48, '0'),
    backupSecret: 'fixture-not-a-production-key',
    media: {
      upload: async (path, bytes) => { const id = `test://${path}`; photos.set(id, bytes); return id; },
      urls: async (files) => Object.fromEntries(files.filter((id) => photos.has(id)).map((id) => [id, `${id}?signed`])),
      read: async (id) => photos.get(id),
    },
  });
  const as = (weapp) => (action, extra) => service({ action, op: `operation-${sequence++}`, ...extra }, { weapp });
  const browser = (webUid) => (action, extra) => service({ action, op: `operation-${sequence++}`, ...extra }, { webUid });
  return { as, browser, advance: (ms) => { clock += ms; } };
}

test('browser authorization binds only one browser, expires, and can be revoked', async () => {
  const { as, browser, advance } = setup();
  const alice = as('alice');
  const h5 = browser('browser');
  const other = browser('other-browser');
  const first = await h5('login.start');
  await assert.rejects(h5('home.snapshot'), { code: 'UNAUTHORIZED' });
  await assert.rejects(other('login.approve', first), { code: 'INVALID' });
  advance(6 * 60 * 1000);
  assert.equal((await alice('login.approve', first)).approved, false);
  const fresh = await h5('login.start');
  assert.equal((await alice('login.approve', fresh)).approved, true);
  assert.equal((await alice('login.approve', fresh)).approved, false);
  await alice('home.create', { name: 'Alice' });
  assert.deepEqual(await h5('home.snapshot'), await alice('home.snapshot'));
  await assert.rejects(other('home.snapshot'), { code: 'UNAUTHORIZED' });
  await alice('login.revoke');
  await assert.rejects(h5('home.snapshot'), { code: 'UNAUTHORIZED' });
  assert.notEqual((await h5('login.start')).code, fresh.code);
});

test('invite, plan changes and tasks stay within the household', async () => {
  const { as } = setup();
  const alice = as('alice');
  const bob = as('bob');
  const third = as('third');
  const { homeId } = await alice('home.create', { name: 'Alice' });
  const { code } = await alice('home.invite');
  assert.deepEqual(await bob('home.join', { code, name: 'Bob', op: 'join-once' }), { homeId });
  assert.deepEqual(await bob('home.join', { code, name: 'Bob', op: 'join-once' }), { homeId });
  await assert.rejects(third('home.join', { code }), { code: 'INVALID' });
  const plan = await alice('item.add', { kind: 'plan', item: { id: 'soup', title: '做汤', note: '私人备注', photo: 'secret' } });
  assert.equal(plan.status, 'pending');
  assert.equal(plan.note, undefined);
  assert.equal(plan.photo, undefined);
  await assert.rejects(alice('plan.change', { id: plan.id, version: plan.version, change: 'accept' }), { code: 'INVALID' });
  const accepted = await bob('plan.change', { id: plan.id, version: plan.version, change: 'accept' });
  const { actor } = await bob('home.snapshot');
  const assigned = await alice('plan.change', { id: plan.id, version: accepted.version, change: 'assign', task: 'shop', assignee: actor });
  await assert.rejects(alice('plan.change', { id: plan.id, version: assigned.version, change: 'step', task: 'shop', done: true }), { code: 'INVALID' });
  const shopped = await bob('plan.change', { id: plan.id, version: assigned.version, change: 'step', task: 'shop', done: true });
  const updated = await alice('plan.change', {
    id: plan.id, version: shopped.version, change: 'reschedule',
    item: { scheduledAt: '2026-12-10T18:30', scheduledInstant: '2026-12-10T10:30:00.000Z' },
  });
  assert.equal(updated.status, 'pending');
  assert.ok((await bob('home.snapshot')).items.some((item) => item.kind === 'notice' && item.title === '调整了约定时间'));
  await third('home.create');
  await assert.rejects(third('plan.change', { id: plan.id, version: updated.version, change: 'accept' }), { code: 'NOT_FOUND' });
  await bob('home.leave');
  assert.equal((await bob('home.snapshot')).homeId, undefined);
  await assert.rejects(bob('plan.change', { id: plan.id, version: updated.version, change: 'accept' }), { code: 'NO_HOME' });
});

test('migrations and stock updates are idempotent and reject stale edits', async () => {
  const { as } = setup();
  const alice = as('alice');
  await alice('home.create');
  const item = { id: 'milk-batch', title: '牛奶', unit: '盒', quantity: 2, purchasedOn: '2026-12-09', expiresOn: '2026-12-12' };
  const incoming = { kind: 'stock', item, op: 'transfer-milk' };
  const first = await alice('item.add', incoming);
  assert.deepEqual(await alice('item.add', incoming), first);
  assert.equal((await alice('item.add', { ...incoming, op: 'another-attempt' })).id, first.id);
  const order = { id: first.id, item: { quantity: 0 }, version: first.version, op: 'use-up' };
  const finished = await alice('stock.change', order);
  assert.equal(finished.quantity, 0);
  assert.deepEqual(await alice('stock.change', order), finished);
  await assert.rejects(alice('stock.change', { ...order, op: 'stale' }), { code: 'CONFLICT' });
  assert.equal((await alice('home.snapshot')).items.filter(({ kind }) => kind === 'stock').length, 1);
});

test('private diary photos never enter the family channel or another account', async () => {
  const { as } = setup();
  const alice = as('alice');
  const bob = as('bob');
  await alice('home.create');
  const { code } = await alice('home.invite');
  await bob('home.join', { code });
  const photo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmAAAAAASUVORK5CYII=';
  const secret = await alice('journal.photo.put', { data: photo });
  const diary = await alice('journal.save', { kind: 'diary', value: { title: '私人日记', on: '2026-12-09', photos: [secret.id] } });
  assert.equal((await alice('journal.read')).items[0].id, diary.id);
  assert.deepEqual((await bob('journal.read')).items, []);
  assert.deepEqual((await bob('journal.read', { shared: true })).items, []);
  assert.deepEqual(await bob('journal.photo.urls', { ids: [secret.id] }), {});
  assert.deepEqual(await bob('journal.photo.urls', { shared: true, ids: [secret.id] }), {});
  assert.ok((await alice('journal.photo.urls', { ids: [secret.id] }))[secret.id]?.endsWith('?signed'));
  await assert.rejects(alice('journal.save', { kind: 'diary', shared: true, value: { title: '错配附件', on: '2026-12-09', photos: [secret.id] } }), { code: 'FORBIDDEN' });

  const published = await alice('journal.save', { kind: 'diary', shared: true, value: { title: '共享日记', on: '2026-12-09' } });
  await bob('journal.save', { kind: 'comment', shared: true, value: { parentId: published.id, body: '收到' } });
  const reaction = await bob('journal.save', { kind: 'reaction', shared: true, value: { parentId: published.id, title: '喜欢' } });
  await bob('journal.save', { kind: 'reaction', shared: true, id: reaction.id, version: reaction.version,
    value: { parentId: published.id, title: '喜欢', removed: true } });
  assert.equal((await alice('journal.read', { shared: true })).items.length, 2);
  const backup = await alice('journal.backup.export');
  const exported = backup.entries.find(({ row }) => row.id === diary.id);
  assert.deepEqual(await alice('journal.backup.import', exported), { added: false });
  await assert.rejects(bob('journal.backup.import', exported), { code: 'INVALID' });
  await assert.rejects(alice('journal.backup.import', { ...exported, row: { ...exported.row, title: '篡改' } }), { code: 'INVALID' });
});

test('points require partner review and vouchers settle only once', async () => {
  const { as, advance } = setup();
  const alice = as('alice');
  const bob = as('bob');
  await alice('home.create');
  const { code } = await alice('home.invite');
  await bob('home.join', { code });
  const actor = (await alice('home.snapshot')).actor;
  const other = (await bob('home.snapshot')).actor;
  const template = await alice('item.add', { kind: 'template', item: { id: 'dishes', title: '洗碗', points: 8 } });
  const log = await alice('item.add', { kind: 'chore', item: { id: 'dishes-done', title: '洗碗', templateId: template.id } });
  await assert.rejects(alice('journal.chore.review', { id: log.id, version: log.version }), { code: 'FORBIDDEN' });
  assert.deepEqual(await bob('journal.chore.review', { id: log.id, version: log.version, bonus: 2 }), { awarded: 10 });
  assert.deepEqual(await bob('journal.chore.review', { id: log.id, version: log.version, bonus: 2 }), { awarded: 10 });
  const reward = await bob('journal.save', { kind: 'reward', shared: true, value: { title: '做杯咖啡', points: 5, fulfiller: other } });
  const coupon = await alice('journal.reward.redeem', { id: reward.id, op: 'my-coffee' });
  assert.equal((await alice('journal.reward.redeem', { id: reward.id, op: 'my-coffee' })).id, coupon.id);
  const request = await alice('journal.coupon.change', { id: coupon.id, version: coupon.version, change: 'request' });
  await assert.rejects(alice('journal.coupon.change', { id: request.id, version: request.version, change: 'fulfill' }), { code: 'FORBIDDEN' });
  assert.equal((await bob('journal.coupon.change', { id: request.id, version: request.version, change: 'fulfill' })).status, 'fulfilled');

  const second = await alice('journal.reward.redeem', { id: reward.id });
  await assert.rejects(alice('journal.reward.redeem', { id: reward.id }), { code: 'INSUFFICIENT' });
  advance(31 * 86400000);
  await alice('journal.read', { shared: true });
  const items = (await alice('journal.read', { shared: true })).items;
  assert.equal(items.find(({ id }) => id === second.id).status, 'expired');
  assert.equal(items.find((item) => item.kind === 'wallet' && item.actor === actor).balance, 5);
});

test('joint to-dos credit both participants only after both finish', async () => {
  const { as } = setup();
  const alice = as('alice');
  const bob = as('bob');
  await alice('home.create');
  await bob('home.join', { code: (await alice('home.invite')).code });
  const change = (who, row, action, details) => who('plan.change', { id: row.id, version: row.version, change: action, ...details });
  const first = await alice('item.add', { kind: 'plan', item: { id: 'dinner', title: '做晚饭',
    recipeId: 'dinner-recipe', task: { mode: 'together' } } });
  assert.equal(first.taskSource, 'recipe');
  const accepted = await change(bob, first, 'accept');
  const half = await change(alice, accepted, 'complete');
  assert.equal(half.status, 'accepted');
  assert.equal((await alice('journal.read', { shared: true })).items.some((row) => row.kind === 'wallet'), false);
  await assert.rejects(change(alice, half, 'complete'), { code: 'INVALID' });
  const done = await change(bob, half, 'complete', { op: 'both-done' });
  assert.equal(done.status, 'completed');
  assert.deepEqual(await change(bob, half, 'complete', { op: 'both-done' }), done);
  assert.deepEqual((await alice('journal.read', { shared: true })).items
    .filter((row) => row.kind === 'wallet').map((row) => row.balance), [5, 5]);
  const thanked = await change(alice, done, 'reaction', { reaction: '抱抱' });
  assert.deepEqual(Object.values(thanked.task.responses), ['抱抱']);
});

test('bounties hold points, pay after confirmation and refund unfinished tasks', async () => {
  const { as } = setup();
  const alice = as('alice');
  const bob = as('bob');
  await alice('home.create');
  await bob('home.join', { code: (await alice('home.invite')).code });
  const actor = (await alice('home.snapshot')).actor;
  async function balance(who) {
    return (await alice('journal.read', { shared: true })).items.find((row) => row.kind === 'wallet' && row.actor === who)?.balance ?? 0;
  }
  const change = (who, row, action, details) => who('plan.change', { id: row.id, version: row.version, change: action, ...details });
  const assigned = await alice('item.add', { kind: 'plan', item: { id: 'earn', title: '擦灶台', taskSource: 'chore',
    task: { mode: 'assigned', assignee: actor, confirmation: 'review' } } });
  const submitted = await change(alice, await change(bob, assigned, 'accept'), 'complete');
  await assert.rejects(change(alice, submitted, 'confirm'), { code: 'INVALID' });
  assert.equal(await balance(actor), 0);
  await change(bob, submitted, 'confirm');
  assert.equal(await balance(actor), 5);
  const publish = (id, points) => alice('item.add', { kind: 'plan', item: { id, title: '浇花', task: { mode: 'bounty', points } } });
  await assert.rejects(publish('unaffordable', 6), { code: 'INSUFFICIENT' });
  const returned = await publish('return', 2);
  assert.equal(await balance(actor), 3);
  await change(bob, returned, 'decline');
  assert.equal(await balance(actor), 5);
  const active = await change(bob, await publish('earned', 3), 'accept');
  await assert.rejects(change(alice, active, 'cancel'), { code: 'INVALID' });
  const review = await change(bob, active, 'complete');
  const counterparty = (await bob('home.snapshot')).actor;
  assert.equal(await balance(counterparty), 0);
  await change(alice, review, 'confirm');
  assert.equal(await balance(actor), 2);
  assert.equal(await balance(counterparty), 3);
  await change(bob, await publish('leave', 2), 'accept');
  assert.equal(await balance(actor), 0);
  await bob('home.leave');
  assert.equal(await balance(actor), 2);
});
