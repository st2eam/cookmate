function validate(condition, message) {
  if (!condition) throw Object.assign(new Error(message), { name: 'HouseholdError', code: 'INVALID' });
}

const modes = new Set(['assigned', 'together', 'bounty']);
const reactions = new Set(['谢谢你', '抱抱']);

function createTodo(input, actor, members) {
  validate(modes.has(input.mode), '请选择待办方式。');
  const partner = members.find((id) => id !== actor);
  const { mode } = input;
  const assignee = mode === 'together' ? '' : mode === 'bounty' ? partner : input.assignee;
  validate(mode === 'together' || members.includes(assignee), '请指定一位完成者。');
  validate(mode !== 'assigned' || ['direct', 'review'].includes(input.confirmation), '请选择完成规则。');
  if (mode === 'bounty') validate(Number.isSafeInteger(input.points) && input.points > 0 && input.points <= 10000,
    '请输入 1 到 10000 的整数积分。');
  return {
    mode, assignee, participants: mode === 'together' ? [actor, partner] : [assignee],
    confirmation: mode === 'together' ? 'both' : mode === 'bounty' ? 'review' : input.confirmation,
    points: mode === 'bounty' ? input.points : mode === 'together' || input.confirmation === 'review' ? 5 : 0,
    done: [],
  };
}

function transition(todo, input, actor, now) {
  const current = todo.task;
  const author = todo.actor === actor;
  const participant = current.participants.includes(actor);
  const bounty = current.mode === 'bounty';
  const cancel = () => ({ status: 'cancelled', task: { ...current, cancelBy: '' } });
  const complete = (task) => ({ status: 'completed', completedAt: new Date(now).toISOString(), task });
  switch (input.change) {
    case 'accept':
    case 'decline':
      validate(!author && todo.status === 'pending', '这个待办已经处理。');
      return { status: input.change === 'accept' ? 'accepted' : 'declined' };
    case 'complete': {
      validate(participant && todo.status === 'accepted' && !current.done.includes(actor), '只有待办的完成者可以提交。');
      const task = { ...current, done: [...current.done, actor], cancelBy: '' };
      if (current.confirmation === 'review') return { status: 'review', task };
      if (current.confirmation === 'both' && task.done.length < current.participants.length) return { task };
      return complete(task);
    }
    case 'confirm':
    case 'return': {
      validate(todo.status === 'review' && !participant && (!bounty || author), '请由另一方确认完成。');
      return input.change === 'confirm' ? complete(current) : { status: 'accepted', task: { ...current, done: [], proof: {} } };
    }
    case 'cancel':
      validate(author && (todo.status === 'pending' || (!bounty && todo.status === 'accepted')), '请与对方一起取消已接下的悬赏。');
      return cancel();
    case 'abandon':
      validate(bounty && participant && ['accepted', 'review'].includes(todo.status), '当前悬赏不能放弃。');
      return cancel();
    case 'cancel-request':
      validate(bounty && author && ['accepted', 'review'].includes(todo.status), '当前悬赏不能提出取消。');
      return { task: { ...current, cancelBy: actor } };
    case 'reaction': {
      validate(todo.status === 'completed' && reactions.has(input.reaction), '完成后可以发一个回应。');
      const responses = current.responses ?? {};
      validate(!responses[actor], '你已经回应过了。');
      return { task: { ...current, responses: { ...responses, [actor]: input.reaction } } };
    }
    default:
      return undefined;
  }
}

module.exports = { createTodo, transition };
