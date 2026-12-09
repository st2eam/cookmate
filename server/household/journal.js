const { createHmac, timingSafeEqual } = require('node:crypto');
const day = 86_400_000;
const kinds = new Set(['profile', 'appearance', 'relationship', 'anniversary', 'mood', 'diary', 'footprint', 'comment', 'reaction', 'reward']);
const privateKinds = new Set(['profile', 'appearance', 'relationship', 'anniversary', 'mood', 'diary', 'footprint']);
const sharedKinds = new Set(['relationship', 'anniversary', 'mood', 'diary', 'footprint', 'comment', 'reaction', 'reward']);
const mediaLimit = 510_000;
const MARKS = new Set(['喜欢', '抱抱', '好吃']);
const imagePattern = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
const ID = /^[\w:-]{1,150}$/;

function failure(code, message) {
  return Object.assign(new Error(message), { name: 'HouseholdError', code });
}
function ask(valid, message = '请检查填写的内容。', code = 'INVALID') {
  if (!valid) throw failure(code, message);
}
function text(input, max) {
  return typeof input === 'string' ? input.trim().slice(0, max) : '';
}
function date(input) {
  return typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input) &&
    Number.isFinite(Date.parse(input)) && new Date(input).toISOString().slice(0, 10) === input;
}
function number(input, min, max) {
  return Number.isSafeInteger(input) && input >= min && input <= max;
}
function coords(value) {
  return value && Number.isFinite(value.lat) && Number.isFinite(value.lng) &&
    Math.abs(value.lat) <= 90 && Math.abs(value.lng) <= 180;
}
function plain(row) {
  const { _id, ...result } = row;
  return result;
}

function sanitize(kind, value, home) {
  const title = text(value.title, 100);
  const body = text(value.body, 3000);
  const on = value.on;
  const photos = Array.isArray(value.photos) ? [...new Set(value.photos)] : [];
  ask(photos.length <= 9 && photos.every((id) => typeof id === 'string' && ID.test(id)), '最多添加九张照片。');
  switch (kind) {
    case 'profile':
      ask(title && (!on || date(on)), '请填写姓名并检查生日。');
      return { title, on: on || '', photos: photos.slice(0, 1) };
    case 'appearance':
      ask(['forest', 'rose', 'ink'].includes(value.theme));
      return {
        theme: value.theme, cover: ['linen', 'forest', 'photo'].includes(value.cover) ? value.cover : 'linen',
        order: Array.isArray(value.order) ? [...new Set(value.order.filter((key) => ['anniversary', 'mood', 'feed', 'idea'].includes(key)))] : [],
        hidden: Array.isArray(value.hidden) ? [...new Set(value.hidden.filter((key) => ['anniversary', 'mood', 'feed', 'idea'].includes(key)))] : [],
        photos: photos.slice(0, 1),
      };
    case 'relationship':
      ask(date(on) && (!value.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(value.time)));
      return { on, time: value.time || '00:00' };
    case 'anniversary':
      ask(title);
      if (value.calendar === 'lunar') {
        ask(number(value.month, 1, 12) && number(value.day, 1, 30), '请选择有效的农历日期。');
        return { title, calendar: 'lunar', month: value.month, day: value.day, leap: value.leap === true, pinned: value.pinned === true };
      }
      ask(date(on));
      return { title, calendar: 'solar', on, pinned: value.pinned === true };
    case 'mood':
      ask(date(on) && title);
      return { on, title, body: text(body, 140) };
    case 'diary':
      ask(date(on) && (title || body || photos.length), '请写下内容或添加照片。');
      return { title, body, on, photos, mood: text(value.mood, 24), weather: text(value.weather, 24), placeId: text(value.placeId, 150) };
    case 'footprint':
      ask(date(on) && title && number(value.rating, 1, 5) && coords(value), '请选地图上的地点并填写评分。');
      return {
        title, body, on, photos, rating: value.rating, category: value.category === 'travel' ? 'travel' : 'food',
        lat: value.lat, lng: value.lng, city: text(value.city, 60), cityCode: text(value.cityCode, 18),
        address: text(value.address, 180), poiId: text(value.poiId, 64),
      };
    case 'comment':
      ask(body && ID.test(value.parentId));
      return { body: text(body, 300), parentId: value.parentId };
    case 'reaction':
      ask(MARKS.has(title) && ID.test(value.parentId));
      return { title, parentId: value.parentId, removed: value.removed === true };
    case 'reward':
      ask(title && number(value.points, 1, 10000) && home?.members.includes(value.fulfiller), '请填写品名、积分和履行人。');
      return { title, body, points: value.points, fulfiller: value.fulfiller, removed: value.removed === true };
    default:
      throw failure('INVALID', '未知的内容类型。');
  }
}

function createCredit({ hash, now }) {
  const idOf = (scope, kind, key) => hash(`journal:${scope}:${kind}:${key}`);
  const stamp = () => new Date(now()).toISOString();
  return async function credit(tx, scope, actor, amount, reason, source) {
    const id = idOf(scope, 'ledger', source);
    if (await tx.get('journal', id)) return;
    const walletId = idOf(scope, 'wallet', actor);
    const wallet = await tx.get('journal', walletId);
    const balance = (wallet?.balance ?? 0) + amount;
    ask(balance >= 0, '积分余额不足。', 'INSUFFICIENT');
    await tx.set('journal', walletId, { id: walletId, kind: 'wallet', scope, actor, balance, updatedAt: stamp() });
    await tx.set('journal', id, { id, kind: 'ledger', scope, actor, amount, reason, source, createdAt: stamp() });
  };
}

function createJournal({ store, transaction, hash, now, identity, membership, media, lookup, backupSecret }) {
  const credit = createCredit({ hash, now });
  const person = (actor) => `person:${actor}`;
  const family = (homeId) => `home:${homeId}`;
  const stamp = () => new Date(now()).toISOString();
  const homeScope = async (db, actor) => {
    const { home, homeId } = await membership(db, actor);
    return { home, homeId, scope: family(homeId) };
  };
  const scopeOf = async (db, actor, shared) => shared ? homeScope(db, actor) : { scope: person(actor) };
  const idOf = (scope, kind, key) => hash(`journal:${scope}:${kind}:${key}`);

  async function find(db, id, scope, kind) {
    const record = typeof id === 'string' && ID.test(id) && await db.get('journal', id);
    ask(record?.scope === scope && (!kind || record.kind === kind) && !record.removed, '这条内容已无法访问。', 'NOT_FOUND');
    return record;
  }

  async function save(event, actor) {
    const { kind, shared } = event;
    ask(kinds.has(kind) && (shared ? sharedKinds : privateKinds).has(kind));
    const value = event.value && typeof event.value === 'object' ? event.value : {};
    return transaction(async (tx) => {
      const { scope, home } = await scopeOf(tx, actor, shared);
      const fields = sanitize(kind, value, home);
      const stable = ['profile', 'appearance', 'relationship'].includes(kind) ? kind :
        kind === 'mood' ? `${actor}:${fields.on}` :
        kind === 'reaction' ? `${actor}:${fields.parentId}:${fields.title}` : `${actor}:${event.op}`;
      ask(typeof event.op === 'string' && ID.test(event.op));
      const id = event.id || idOf(scope, kind, stable);
      const previous = await tx.get('journal', id);
      if (previous) {
        ask(previous.scope === scope && previous.kind === kind &&
          (previous.actor === actor || kind === 'relationship' || (shared && kind === 'anniversary')), '只有作者可以编辑。', 'FORBIDDEN');
        if (previous.lastOp === event.op) return plain(previous);
        ask(!event.id || event.version === previous.version, '这条内容已更新，请刷新。', 'CONFLICT');
        ask(!previous.removed || kind === 'reaction', '这条内容已删除。', 'NOT_FOUND');
      } else {
        ask(!event.id, '这条内容已不存在。', 'NOT_FOUND');
      }
      if (fields.parentId) await find(tx, fields.parentId, scope, 'diary');
      if (fields.placeId) {
        const place = await tx.get('journal', fields.placeId);
        ask(place?.kind === 'footprint' && !place.removed &&
          (place.scope === scope || (!shared && (await tx.get('profile', actor))?.homeId &&
            place.scope === family((await tx.get('profile', actor)).homeId))), '这个足迹无法关联。');
      }
      for (const asset of fields.photos ?? []) {
        const photo = await tx.get('journal', asset);
        ask(photo?.kind === 'photo' && photo.scope === scope && photo.actor === actor, '照片不属于当前空间。', 'FORBIDDEN');
        if (!photo.attached) await tx.set('journal', asset, { ...plain(photo), attached: true });
      }
      const row = {
        id, scope, kind, actor: previous?.actor ?? actor, ...fields,
        lastOp: event.op, version: (previous?.version ?? 0) + 1, updatedAt: stamp(), createdAt: previous?.createdAt ?? stamp(),
      };
      if (event.remove) row.removed = true;
      await tx.set('journal', id, row);
      return row;
    });
  }

  async function putPhoto(event, actor) {
    ask(media, '照片存储尚未配置。', 'UNAVAILABLE');
    const { scope } = await scopeOf(store, actor, event.shared);
    const match = typeof event.data === 'string' && event.data.length <= mediaLimit && imagePattern.exec(event.data);
    ask(match, '照片格式不支持或文件过大。');
    const img = Buffer.from(match[2], 'base64');
    const signature = img.subarray(0, 12);
    ask((match[1] === 'jpeg' && signature[0] === 0xff && signature[1] === 0xd8) ||
      (match[1] === 'png' && signature.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a','hex'))) ||
      (match[1] === 'webp' && signature.toString('ascii', 0, 4) === 'RIFF' && signature.toString('ascii', 8, 12) === 'WEBP'), '无效的照片。');
    const id = idOf(scope, 'photo', `${actor}:${hash(match[2])}`);
    const previous = await store.get('journal', id);
    if (previous) return { id };
    const file = await media.upload(`cookmate-journal/${id}.${match[1]}`, img);
    await store.set('journal', id, { id, scope, kind: 'photo', file, actor, mime: match[1], createdAt: stamp() });
    return { id };
  }

  async function getPhoto(event, actor) {
    ask(media, '照片存储尚未配置。', 'UNAVAILABLE');
    const { scope } = await scopeOf(store, actor, event.shared);
    const ids = Array.isArray(event.ids) ? [...new Set(event.ids)].slice(0, 30) : [];
    const rows = await Promise.all(ids.map((id) => typeof id === 'string' && ID.test(id) ? store.get('journal', id) : null));
    const allowed = rows.filter((row) => row?.kind === 'photo' && row.scope === scope && (row.attached || row.actor === actor));
    const urls = await media.urls(allowed.map(({ file }) => file));
    return Object.fromEntries(allowed.flatMap((row) => urls[row.file] ? [[row.id, urls[row.file]]] : []));
  }

  async function review(event, actor) {
    return transaction(async (tx) => {
      const { scope, homeId } = await homeScope(tx, actor);
      const log = typeof event.id === 'string' && ID.test(event.id) && await tx.get('item', event.id);
      ask(log?.homeId === homeId && log.kind === 'chore' && !log.removed && log.actor !== actor,
        '请由另一位成员确认家务。', 'FORBIDDEN');
      if (log.review === 'confirmed') return { awarded: log.awarded };
      ask(event.version === log.version && number(event.bonus ?? 0, 0, 100), '打卡已更新或奖励分无效。', 'CONFLICT');
      const awarded = (number(log.points, 0, 100) ? log.points : 5) + (event.bonus ?? 0);
      await credit(tx, scope, log.actor, awarded, log.title, `chore:${event.id}`);
      await tx.set('item', event.id, { ...plain(log), review: 'confirmed', awarded, reviewer: actor, version: log.version + 1, changedAt: stamp() });
      return { awarded };
    });
  }

  async function redeem(event, actor) {
    ask(typeof event.op === 'string' && ID.test(event.op));
    return transaction(async (tx) => {
      const { scope, home } = await homeScope(tx, actor);
      const reward = await find(tx, event.id, scope, 'reward');
      ask(home.members.includes(reward.fulfiller), '请先更新履行人。');
      const id = idOf(scope, 'coupon', `${actor}:${event.op}`);
      const previous = await tx.get('journal', id);
      if (previous) return plain(previous);
      const coupon = {
        id, scope, kind: 'coupon', actor, title: reward.title, points: reward.points, fulfiller: reward.fulfiller,
        status: 'available', version: 1, createdAt: stamp(), updatedAt: stamp(), expires: now() + 30 * day,
      };
      await credit(tx, scope, actor, -reward.points, `兑换 ${reward.title}`, `redeem:${id}`);
      await tx.set('journal', id, coupon);
      return coupon;
    });
  }

  async function changeCoupon(event, actor) {
    return transaction(async (tx) => {
      const { scope } = await homeScope(tx, actor);
      const row = await find(tx, event.id, scope, 'coupon');
      if (row.status === 'available' && row.expires <= now()) {
        await credit(tx, scope, row.actor, row.points, `到期返还 ${row.title}`, `expire:${row.id}`);
        const next = { ...plain(row), version: row.version + 1, status: 'expired', updatedAt: stamp() };
        await tx.set('journal', row.id, next);
        return next;
      }
      if (event.change === 'expire') return row;
      ask(row.version === event.version, '券状态已更新。', 'CONFLICT');
      const status = event.change === 'request' && row.status === 'available' && row.actor === actor ? 'requested'
        : event.change === 'fulfill' && row.status === 'requested' && row.fulfiller === actor ? 'fulfilled'
        : event.change === 'defer' && row.status === 'requested' && row.fulfiller === actor ? 'available' : '';
      ask(status, '此券无法执行该操作。', 'FORBIDDEN');
      const next = { ...plain(row), status, version: row.version + 1, updatedAt: stamp() };
      await tx.set('journal', row.id, next);
      return next;
    });
  }

  async function all(scope, offset, size) {
    return (await store.listJournal(scope, offset, size)).map(plain);
  }

  function token(row) {
    ask(backupSecret, '云端备份尚未配置。', 'UNAVAILABLE');
    return createHmac('sha256', backupSecret).update(JSON.stringify(row)).digest('hex');
  }

  async function accessInventory(event, actor) {
    const { scope, home } = await scopeOf(store, actor, event.shared);
    if (event.shared) ask(home?.owner === actor, '家庭备份由家庭管理员管理。', 'FORBIDDEN');
    return scope;
  }

  async function exportPage(event, actor) {
    const scope = await accessInventory(event, actor);
    const offset = number(event.offset, 0, 100000) ? event.offset : 0;
    const rows = event.offset === null ? [] : await all(scope, offset, 30);
    const { homeId } = event.shared ? await membership(store, actor) : {};
    const homeOffset = typeof event.homeOffset === 'number' ? event.homeOffset : -1;
    const homeRows = homeId && homeOffset >= 0 && homeOffset <= 100000 ? (await store.list(homeId, homeOffset)).map((raw) =>
      ({ id: raw._id ?? raw.id, scope, archiveKind: 'household-item', ...plain(raw) })) : [];
    const entries = [...rows.filter((item) => item.kind !== 'photo' && item.kind !== 'wallet'), ...homeRows]
      .map((row) => ({ row, signature: token(row) }));
    return {
      entries,
      next: rows.length === 30 ? offset + 30 : null,
      nextHome: homeRows.length === 100 ? homeOffset + 100 : null,
    };
  }

  async function exportPhoto(event, actor) {
    const scope = await accessInventory(event, actor);
    const asset = await find(store, event.id, scope, 'photo');
    const bytes = await media.read(asset.file);
    const blob = Buffer.from(bytes).toString('base64');
    const { file, ...metadata } = plain(asset);
    const row = { ...metadata, digest: hash(blob) };
    return { row, signature: token(row), blob };
  }

  async function importEntry(event, actor) {
    const scope = await accessInventory(event, actor);
    const row = event.row;
    ask(row?.scope === scope && typeof row.id === 'string' && ID.test(row.id) &&
      typeof event.signature === 'string' && /^[a-f0-9]{64}$/.test(event.signature) &&
      timingSafeEqual(Buffer.from(token(row)), Buffer.from(event.signature)), '备份签名无效或不属于此空间。');
    let restoredFile;
    if (row.kind === 'photo' && !await store.get('journal', row.id)) {
      ask(media && ['jpeg', 'png', 'webp'].includes(row.mime) && typeof event.blob === 'string' &&
        event.blob.length <= mediaLimit && hash(event.blob) === row.digest, '照片备份已损坏。');
      restoredFile = await media.upload(`cookmate-journal/${row.id}.${row.mime}`, Buffer.from(event.blob, 'base64'));
    }
    return transaction(async (tx) => {
      if (event.shared) {
        const { scope: actual, home } = await homeScope(tx, actor);
        ask(actual === scope && home.owner === actor, '家庭成员已变更。', 'FORBIDDEN');
      }
      const collection = row.archiveKind === 'household-item' ? 'item' : 'journal';
      if (await tx.get(collection, row.id)) return { added: false };
      const { archiveKind, ...stored } = row;
      if (collection === 'item') delete stored.scope;
      if (row.kind === 'photo') {
        ask(restoredFile, '照片备份已损坏。');
        stored.file = restoredFile;
      }
      for (const id of stored.removed ? [] : [
        ...(stored.photos ?? []), ...(stored.photoId ? [stored.photoId] : []), ...Object.values(stored.task?.proof ?? {}),
      ]) {
        const asset = await tx.get('journal', id);
        ask(asset?.scope === scope && asset.kind === 'photo', '请先恢复随备份保存的照片。');
      }
      if (collection === 'item' && row.task?.mode === 'bounty' && ['pending', 'accepted', 'review'].includes(row.status)) {
        const paid = await tx.get('journal', idOf(scope, 'ledger', `todo-pay:${row.id}`));
        const refunded = await tx.get('journal', idOf(scope, 'ledger', `todo-refund:${row.id}`));
        if (paid || refunded) {
          stored.status = paid ? 'completed' : 'cancelled';
          if (paid) stored.completedAt = paid.createdAt;
        } else {
          const hold = await tx.get('journal', idOf(scope, 'ledger', `todo-hold:${row.id}`));
          ask(hold?.actor === row.actor && hold.amount === -row.task.points, '请先恢复这项悬赏的积分账本。');
          const { home, homeId } = await membership(tx, actor);
          if (!home.members.includes(row.actor) || !home.members.includes(row.task.assignee)) {
            await credit(tx, scope, row.actor, row.task.points, `退还悬赏 · ${row.title}`, `todo-refund:${row.id}`);
            stored.status = 'cancelled';
          } else {
            await tx.set('home', homeId, { ...plain(home), bounties: [...new Set([...(home.bounties ?? []), row.id])] });
          }
        }
      }
      if (row.kind === 'ledger') await credit(tx, scope, row.actor, row.amount, row.reason, row.source);
      else await tx.set(collection, row.id, stored);
      return { added: true };
    });
  }

  return async (event, origin) => {
    const actor = await identity(origin);
    switch (event.action) {
      case 'journal.save': return save(event, actor);
      case 'journal.read': {
        const { scope } = await scopeOf(store, actor, event.shared);
        const offset = number(event.offset, 0, 100000) ? event.offset : 0;
        const page = await all(scope, offset, 80);
        for (const row of page) {
          if (row.kind === 'coupon' && row.status === 'available' && row.expires <= now()) {
            Object.assign(row, await changeCoupon({ id: row.id, change: 'expire' }, actor));
          }
        }
        await scopeOf(store, actor, event.shared);
        return { items: page.filter(({ removed, kind }) => !removed && kind !== 'photo'), next: page.length === 80 ? offset + 80 : null };
      }
      case 'journal.photo.put': return putPhoto(event, actor);
      case 'journal.photo.urls': return getPhoto(event, actor);
      case 'journal.chore.review': return review(event, actor);
      case 'journal.reward.redeem': return redeem(event, actor);
      case 'journal.coupon.change': return changeCoupon(event, actor);
      case 'journal.poi.search': {
        const query = text(event.query, 60);
        ask(query.length >= 2 && lookup, '请输入至少两个字，或稍后再试。');
        return lookup(query, text(event.city, 40), number(event.page, 1, 25) ? event.page : 1);
      }
      case 'journal.backup.export': return exportPage(event, actor);
      case 'journal.backup.photo': return exportPhoto(event, actor);
      case 'journal.backup.import': return importEntry(event, actor);
      default: throw failure('INVALID', '未知的操作。');
    }
  };
}

module.exports = { createJournal, createCredit };
