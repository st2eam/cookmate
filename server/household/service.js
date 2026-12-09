const { createJournal, createCredit } = require('./journal');
const { createTodo, transition } = require('./todo');
const minute = 60_000;
const day = 24 * 60 * minute;
const entityKinds = new Set(['plan', 'template', 'chore', 'stock']);
const validId = (id) => typeof id === 'string' && /^[\w-]{1,150}$/.test(id);

class HouseholdError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'HouseholdError';
    this.code = code;
  }
}

function requireCondition(condition, code, message) {
  if (!condition) throw new HouseholdError(code, message);
}

function text(value, max) {
  return typeof value === 'string' && value.trim().length <= max ? value.trim() : '';
}

function dated(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function quantity(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1e6 &&
    Number(value.toFixed(3)) === value;
}

function fields(kind, item, now) {
  const title = text(item.title, 100);
  requireCondition(title, 'INVALID', '请填写名称。');
  if (kind === 'plan') {
    const scheduledAt = item.scheduledAt || '';
    const instant = item.scheduledInstant || '';
    requireCondition(!scheduledAt || (
      typeof scheduledAt === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(scheduledAt) &&
      typeof instant === 'string' && Number.isFinite(Date.parse(instant)) && new Date(instant).toISOString() === instant
    ), 'INVALID', '请选择有效的约定时间。');
    const recipeId = typeof item.recipeId === 'string' && /^[a-z0-9-]{1,100}$/.test(item.recipeId) ? item.recipeId : '';
    return { title, scheduledAt, scheduledInstant: scheduledAt ? instant : '', place: text(item.place, 100), recipeId };
  }
  if (kind === 'template') return { title, points: Number.isSafeInteger(item.points) && item.points >= 0 && item.points <= 100 ? item.points : 5 };
  if (kind === 'chore') return {
    title, templateId: validId(item.templateId) ? item.templateId : '',
    completedAt: typeof item.completedAt === 'string' && Number.isFinite(Date.parse(item.completedAt)) &&
      Date.parse(item.completedAt) <= now ? new Date(item.completedAt).toISOString() : new Date(now).toISOString(),
  };
  const unit = text(item.unit, 16);
  const expiresOn = item.expiresOn || '';
  requireCondition(unit && quantity(item.quantity) && dated(item.purchasedOn) &&
    (!expiresOn || (dated(expiresOn) && expiresOn >= item.purchasedOn)), 'INVALID', '请检查数量和日期。');
  return { title, unit, quantity: item.quantity, purchasedOn: item.purchasedOn, expiresOn };
}

function changedPlan(current, input, actor, home, now) {
  const author = current.actor === actor;
  const task = input.task;
  const assigned = current.assignments?.[task];
  const active = current.status === 'accepted';
  switch (input.change) {
    case 'accept':
    case 'decline':
      requireCondition(!author && current.status === 'pending', 'INVALID', '这项邀请已经处理。');
      return { status: input.change === 'accept' ? 'accepted' : 'declined' };
    case 'reschedule': {
      requireCondition(author && ['pending', 'accepted', 'declined'].includes(current.status), 'INVALID', '当前约定不能改期。');
      const edited = fields('plan', { ...current, ...input.item }, now);
      requireCondition(!edited.scheduledInstant || Date.parse(edited.scheduledInstant) > now, 'INVALID', '请选择未来的时间。');
      return { ...edited, status: 'pending' };
    }
    case 'cancel':
      requireCondition(author && ['pending', 'accepted', 'declined'].includes(current.status), 'INVALID', '当前约定不能取消。');
      return { status: 'cancelled' };
    case 'assign-plan':
      requireCondition((active || (author && current.status === 'pending')) &&
        (!input.assignee || home.members.includes(input.assignee)), 'INVALID', '当前约定无法指派。');
      return { assignee: input.assignee || '' };
    case 'assign':
      requireCondition(active && ['shop', 'prep'].includes(task) &&
        (!input.assignee || home.members.includes(input.assignee)), 'INVALID', '请先接受约定，再分工。');
      return { assignments: { ...current.assignments, [task]: input.assignee || '' }, steps: { ...current.steps, [task]: false } };
    case 'step':
      requireCondition(active && ['shop', 'prep'].includes(task) && (!assigned || assigned === actor),
        'INVALID', '请由这项任务的负责人更新进度。');
      return { steps: { ...current.steps, [task]: input.done === true } };
    case 'complete':
      requireCondition(active && (!current.assignee || current.assignee === actor || author),
        'INVALID', '请由负责人或创建者完成。');
      return { status: 'completed', completedAt: new Date(now).toISOString() };
    default:
      throw new HouseholdError('INVALID', '未知的计划操作。');
  }
}

function publicItem(raw) {
  const { _id, homeId, ...data } = raw;
  return { id: _id ?? raw.id, ...data };
}

function createHouseholdService({ store, transaction, now, hash, random, loginCode, media, lookup, backupSecret }) {
  const credit = createCredit({ hash, now });

  async function identity(origin) {
    if (origin.weapp) return hash(`wechat:${origin.weapp}`);
    requireCondition(origin.webUid, 'UNAUTHORIZED', '请先用微信小程序授权。');
    const session = await store.get('session', hash(origin.webUid));
    const profile = session?.actor && await store.get('profile', session.actor);
    requireCondition(session?.actor && session.expires > now() && session.epoch === (profile?.sessionEpoch ?? 0),
      'UNAUTHORIZED', '请先用微信小程序授权。');
    return session.actor;
  }

  async function membership(tx, actor) {
    const profile = await tx.get('profile', actor);
    const home = profile?.homeId && await tx.get('home', profile.homeId);
    requireCondition(home?.members?.includes(actor), 'NO_HOME', '请先建立家庭或接受邀请。');
    return { home, homeId: profile.homeId };
  }

  async function login(event, origin) {
    switch (event.action) {
      case 'login.start': {
        requireCondition(origin.webUid && !origin.weapp, 'UNAUTHORIZED', '请从网页发起授权。');
        const browser = hash(origin.webUid);
        return transaction(async (tx) => {
          const previous = await tx.get('session', browser);
          const profile = previous?.actor && await tx.get('profile', previous.actor);
          if (previous?.actor && previous.expires > now() && previous.epoch === (profile?.sessionEpoch ?? 0)) {
            return { authorized: true };
          }
          if (previous?.pendingUntil > now()) return { code: previous.code };
          const code = loginCode();
          const codeKey = hash(code);
          const other = await tx.get('login', codeKey);
          requireCondition(!other || other.expires <= now(), 'RETRY', '请重新生成授权码。');
          const expires = now() + 5 * minute;
          await tx.set('login', codeKey, { browser, expires });
          await tx.set('session', browser, { code, pendingUntil: expires });
          return { code };
        });
      }
      case 'login.approve': {
        requireCondition(origin.weapp && /^\d{8}$/.test(event.code), 'INVALID', '请输入网页上的八位授权码。');
        const actor = await identity(origin);
        return transaction(async (tx) => {
          const limit = await tx.get('operation', hash(`approvals:${actor}:${Math.floor(now() / (5 * minute))}`));
          if ((limit?.count ?? 0) >= 10) return { approved: false, limited: true };
          await tx.set('operation', hash(`approvals:${actor}:${Math.floor(now() / (5 * minute))}`), {
            count: (limit?.count ?? 0) + 1, expires: now() + 5 * minute,
          });
          const codeKey = hash(event.code);
          const challenge = await tx.get('login', codeKey);
          const pending = challenge && await tx.get('session', challenge.browser);
          if (!challenge || challenge.expires <= now() || pending?.code !== event.code) return { approved: false };
          await tx.set('login', codeKey, { expires: 0 });
          const profile = await tx.get('profile', actor);
          await tx.set('session', challenge.browser, { actor, expires: now() + 30 * day, epoch: profile?.sessionEpoch ?? 0 });
          return { approved: true };
        });
      }
      case 'login.revoke': {
        const actor = await identity(origin);
        if (origin.weapp) {
          const profile = await store.get('profile', actor);
          const revision = Number(profile?.sessionEpoch ?? 0) + 1;
          await transaction(async (tx) => {
            const current = await tx.get('profile', actor);
            await tx.set('profile', actor, { ...pickProfile(current), sessionEpoch: Math.max(revision, Number(current?.sessionEpoch ?? 0) + 1) });
          });
        } else {
          await store.set('session', hash(origin.webUid), { expires: 0 });
        }
        return {};
      }
    }
  }

  function pickProfile(profile) {
    return { homeId: profile?.homeId ?? '', sessionEpoch: profile?.sessionEpoch ?? 0 };
  }

  async function mutate(event, actor) {
    requireCondition(validId(event.op), 'INVALID', '操作标识无效。');
    const operation = hash(`operation:${actor}:${event.op}`);
    return transaction(async (tx) => {
      if (event.action === 'home.create' || event.action === 'home.join') {
        const profile = await tx.get('profile', actor);
        if (profile?.homeId) {
          const previous = await tx.get('operation', operation);
          if (event.action === 'home.create' || previous?.homeId === profile.homeId) return { homeId: profile.homeId };
          throw new HouseholdError('ALREADY_JOINED', '你已加入一个家庭。');
        }
        const name = text(event.name, 24);
        const inviteId = typeof event.code === 'string' && /^[a-f0-9]{48}$/.test(event.code) ? hash(event.code) : '';
        const invitation = event.action === 'home.join' && inviteId ? await tx.get('invite', inviteId) : null;
        const homeId = event.action === 'home.create' ? hash(`home:${actor}:${event.op}`) : invitation?.homeId;
        requireCondition(homeId && (event.action === 'home.create' || invitation.expires > now()),
          'INVALID', '邀请已失效，请对方重新发送。');
        if (invitation) {
          const home = await tx.get('home', homeId);
          requireCondition(home?.members.length === 1 && home.members[0] !== actor, 'INVALID', '这个家庭暂时无法加入。');
          await tx.set('home', homeId, { owner: home.owner, members: [...home.members, actor], names: { ...home.names, [actor]: name || '家人' } });
          await tx.set('invite', inviteId, { expires: 0 });
        } else {
          await tx.set('home', homeId, { owner: actor, members: [actor], names: { [actor]: name || '我' } });
        }
        await tx.set('profile', actor, { ...pickProfile(profile), homeId });
        await tx.set('operation', operation, { homeId, result: { homeId }, expires: now() + day });
        return { homeId };
      }

      const { home, homeId } = await membership(tx, actor);
      const previous = await tx.get('operation', operation);
      if (previous?.homeId === homeId && previous.expires > now()) return previous.result;

      if (event.action === 'home.invite') {
        requireCondition(home.members.length === 1, 'INVALID', '家庭已有两位成员。');
        const code = random();
        await tx.set('invite', hash(code), { homeId, expires: now() + day });
        const result = { code };
        await tx.set('operation', operation, { homeId, result, expires: now() + day });
        return result;
      }
      if (event.action === 'home.leave') {
        for (const id of home.bounties ?? []) {
          const bounty = await tx.get('item', id);
          if (!bounty?.task || ['completed', 'declined', 'cancelled'].includes(bounty.status)) continue;
          await credit(tx, `home:${homeId}`, bounty.actor, bounty.task.points, `退还悬赏 · ${bounty.title}`, `todo-refund:${id}`);
          const { _id, ...data } = bounty;
          await tx.set('item', id, { ...data, status: 'cancelled', version: bounty.version + 1, changedAt: new Date(now()).toISOString() });
        }
        const members = home.members.filter((id) => id !== actor);
        const names = { ...home.names };
        delete names[actor];
        await tx.set('home', homeId, { owner: members[0] ?? '', members, names });
        const profile = await tx.get('profile', actor);
        await tx.set('profile', actor, { ...pickProfile(profile), homeId: '' });
        return {};
      }

      const incoming = event.item && typeof event.item === 'object' ? event.item : {};
      let result;
      let notice;
      if (event.action === 'item.add') {
        const kind = event.kind;
        requireCondition(entityKinds.has(kind) && validId(incoming.id), 'INVALID', '这项内容无法共享。');
        if (kind === 'plan') requireCondition(home.members.length === 2, 'INVALID', '请先邀请另一位成员。');
        const id = hash(`item:${homeId}:${actor}:${kind}:${incoming.id}`);
        const existing = await tx.get('item', id);
        if (existing) return publicItem(existing);
        const input = fields(kind, incoming, now());
        if (kind === 'chore') {
          const template = input.templateId ? await tx.get('item', input.templateId) : undefined;
          input.points = template?.homeId === homeId && template.kind === 'template' ? template.points ?? 5 : 5;
          input.review = 'pending';
          if (incoming.photoId) {
            const asset = validId(incoming.photoId) && await tx.get('journal', incoming.photoId);
            requireCondition(asset?.kind === 'photo' && asset.scope === `home:${homeId}` && asset.actor === actor,
              'INVALID', '照片不属于当前家庭。');
            const { _id, ...details } = asset;
            await tx.set('journal', incoming.photoId, { ...details, attached: true });
            input.photoId = incoming.photoId;
          }
        }
        if (kind === 'plan') {
          requireCondition(!input.scheduledInstant || Date.parse(input.scheduledInstant) > now(),
            'INVALID', '请先把约定改到未来时间。');
          Object.assign(input, { status: 'pending', assignments: {}, steps: {} });
          if (incoming.task) {
            input.task = createTodo(incoming.task, actor, home.members);
            input.taskSource = incoming.taskSource === 'chore' ? 'chore' : input.recipeId ? 'recipe' : 'general';
            if (input.task.mode === 'bounty') {
              const bounties = home.bounties ?? [];
              requireCondition(bounties.length < 20, 'INVALID', '请先处理已有悬赏。');
              await credit(tx, `home:${homeId}`, actor, -input.task.points, `暂存悬赏 · ${input.title}`, `todo-hold:${id}`);
              await tx.set('home', homeId, { owner: home.owner, members: home.members, names: home.names, bounties: [...bounties, id] });
            }
          }
          notice = '发来一项新约定';
        }
        result = { id, homeId, kind, actor, ...input, version: 1, changedAt: new Date(now()).toISOString() };
      } else {
        requireCondition(validId(event.id), 'INVALID', '操作对象无效。');
        const current = await tx.get('item', event.id);
        requireCondition(current?.homeId === homeId, 'NOT_FOUND', '此条目已无法访问。');
        requireCondition(current.version === event.version, 'CONFLICT', '对方已更新，请查看最新内容后重试。');
        let patch;
        if (event.action === 'plan.change' && current.kind === 'plan') {
          if (current.task) {
            requireCondition(current.task.participants.every((id) => home.members.includes(id)) && home.members.includes(current.actor),
              'INVALID', '原来的家庭成员已退出。');
            patch = transition(current, event, actor, now());
            if (patch?.task && event.change === 'complete' && event.proof) {
              const photo = validId(event.proof) && await tx.get('journal', event.proof);
              requireCondition(photo?.kind === 'photo' && photo.scope === `home:${homeId}` && photo.actor === actor,
                'INVALID', '完成照片不属于当前家庭。');
              const { _id, ...details } = photo;
              await tx.set('journal', event.proof, { ...details, attached: true });
              patch.task.proof = { ...current.task.proof, [actor]: event.proof };
            }
            if (!patch && ['reschedule', 'assign', 'step'].includes(event.change)) {
              requireCondition(['pending', 'accepted'].includes(current.status), '请先处理当前的完成确认。');
              patch = changedPlan(current, event, actor, home, now());
              if (event.change === 'reschedule') patch.status = current.status;
            }
            if (current.task.mode === 'bounty' && ['completed', 'declined', 'cancelled'].includes(patch?.status)) {
              if (patch.status === 'completed') {
                await credit(tx, `home:${homeId}`, current.task.assignee, current.task.points,
                  `完成悬赏 · ${current.title}`, `todo-pay:${current.id}`);
              } else {
                await credit(tx, `home:${homeId}`, current.actor, current.task.points,
                  `退还悬赏 · ${current.title}`, `todo-refund:${current.id}`);
              }
              await tx.set('home', homeId, { owner: home.owner, members: home.members, names: home.names,
                bounties: (home.bounties ?? []).filter((id) => id !== current.id) });
            }
            if (current.task.mode !== 'bounty' && patch?.status === 'completed' && current.task.points) {
              for (const id of current.task.participants) {
                await credit(tx, `home:${homeId}`, id, current.task.points, `完成待办 · ${current.title}`, `todo-award:${current.id}:${id}`);
              }
            }
            notice = event.change === 'reaction' ? event.reaction : ({
              accept: '接下了待办', decline: '拒绝了待办', reschedule: '调整了待办时间',
              complete: patch?.status === 'completed' ? '完成了待办' : '提交了完成',
              confirm: '确认了完成', return: '请你再看一下待办', cancel: '取消了待办',
              abandon: '放弃了悬赏', 'cancel-request': '提出取消悬赏',
            })[event.change];
          } else {
            patch = changedPlan(current, event, actor, home, now());
            notice = { accept: '接受了约定', decline: '拒绝了约定', reschedule: '调整了约定时间',
              cancel: '取消了约定', 'assign-plan': '更新了负责人', assign: '更新了分工', step: '更新了准备进度', complete: '完成了约定' }[event.change];
          }
        } else if (event.action === 'stock.change' && current.kind === 'stock') {
          patch = fields('stock', { ...current, ...incoming }, now());
        } else if (event.action === 'chore.undo' && current.kind === 'chore' && current.actor === actor && !current.removed && current.review !== 'confirmed') {
          patch = { removed: true };
        } else if (event.action === 'chore.thanks' && current.kind === 'chore' && current.actor !== actor && !current.removed) {
          patch = { thanked: true };
        } else if (event.action === 'notice.read' && current.kind === 'notice' && current.recipient === actor) {
          patch = { read: true };
        }
        requireCondition(patch, 'INVALID', '当前条目无法执行这项操作。');
        const { _id, ...data } = current;
        result = { ...data, ...patch, id: event.id, version: current.version + 1, changedAt: new Date(now()).toISOString() };
      }

      await tx.set('item', result.id, result);
      const recipient = home.members.find((id) => id !== actor);
      if (notice && recipient) {
        const id = hash(`notice:${operation}`);
        await tx.set('item', id, { id, homeId, kind: 'notice', actor, recipient, planId: result.id, title: notice,
          version: 1, changedAt: result.changedAt, read: false });
      }
      const publicResult = publicItem(result);
      await tx.set('operation', operation, { homeId, result: publicResult, expires: now() + 7 * day });
      return publicResult;
    });
  }

  const journal = createJournal({ store, transaction, hash, now, identity, membership, media, lookup, backupSecret });

  return async (event = {}, origin = {}) => {
    if (typeof event.action !== 'string') throw new HouseholdError('INVALID', '请求无效。');
    if (event.action.startsWith('journal.')) return journal(event, origin);
    if (['login.start', 'login.approve', 'login.revoke'].includes(event.action)) return login(event, origin);
    const actor = await identity(origin);
    if (event.action === 'home.snapshot') {
      const profile = await store.get('profile', actor);
      if (!profile?.homeId) return { actor, items: [] };
      const { homeId } = await membership(store, actor);
      const items = [];
      let part;
      let offset = 0;
      do {
        part = await store.list(homeId, offset);
        items.push(...part.filter((item) => !item.removed && (item.kind !== 'notice' || item.recipient === actor)).map(publicItem));
        offset += part.length;
      } while (part.length === 100);
      const latest = await membership(store, actor);
      requireCondition(latest.homeId === homeId, 'NO_HOME', '家庭成员已变更。');
      return { actor, homeId, members: latest.home.members, names: latest.home.names, items };
    }
    return mutate(event, actor);
  };
}

module.exports = { createHouseholdService };
