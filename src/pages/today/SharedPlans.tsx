import { Input, Picker, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, useRef, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import { openCatalog } from '../../features/recipes/navigation';
import { openRecipeEntry } from '../../features/recipes/routes';
import { useHouseholdMutation, type Notice, type SharedPlan, type useHousehold } from '../../features/together/household';
import { isFuturePlanTime, localDate, exportAppointment, type Plan } from '../../features/together/plans';

import TaskActions, { taskLabel } from './TaskActions';

const statuses = { pending: '等回应', accepted: '已接受', review: '待确认', declined: '已拒绝', cancelled: '已取消', completed: '已完成' };
const tasks = [{ id: 'shop', label: '买菜' }, { id: 'prep', label: '备菜' }] as const;
const weapp = process.env.TARO_ENV === 'weapp';

export default function SharedPlans({ snapshot, state, refresh, focusId }: ReturnType<typeof useHousehold> & { focusId?: string }) {
  const [activeId, setActiveId] = useState('');
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [place, setPlace] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const mutate = useHouseholdMutation(snapshot);
  const [showNotices, setShowNotices] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  useEffect(() => { if (focusId) setActiveId(focusId); }, [focusId]);
  if (!snapshot?.homeId) return null;

  const plans = snapshot.items.filter((item): item is SharedPlan => item.kind === 'plan');
  const notices = snapshot.items.filter((item): item is Notice => item.kind === 'notice' && !item.read)
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  const open = plans.filter((item) => item.status !== 'completed' && item.status !== 'cancelled' && !(item.task && item.status === 'declined'))
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  const completed = plans.filter((item) => item.task && item.status === 'completed').sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  const active = plans.find((plan) => plan.id === activeId);
  const own = active?.actor === snapshot.actor;
  const disabled = busy || state !== 'ready';

  function select(id: string) {
    setEditing(false);
    setError('');
    setActiveId(id);
  }

  async function change(change: string, input: Record<string, unknown> = {}) {
    if (!active || disabled || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      await mutate({ action: 'plan.change', change, id: active.id, version: active.version, ...input });
      await refresh();
      setEditing(false);
      if (change === 'cancel' || change === 'abandon') setActiveId('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '更新失败，请重试。');
      await refresh();
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function selectNotice(notice: Notice) {
    select(notice.planId);
    if (!disabled) void mutate({ action: 'notice.read', id: notice.id, version: notice.version })
      .then(refresh, () => { void refresh(); });
  }

  function reschedule() {
    if (!active) return;
    const scheduledAt = date && time ? `${date}T${time}` : '';
    if (Boolean(date) !== Boolean(time) || (scheduledAt && !isFuturePlanTime(scheduledAt, Date.now()))) {
      setError('请选择未来的日期和时间，或同时清空日期和时间。');
      return;
    }
    void change('reschedule', {
      item: { scheduledAt, scheduledInstant: scheduledAt ? new Date(scheduledAt).toISOString() : '', place },
    });
  }

  return <View className="today-section">
    {state === 'offline' ? <Text className="together-muted">家庭暂时离线，正在显示上一次读取的内容。</Text> : null}
    {notices.length ? <View className="today-shared-notices">
      <ButtonBase variant="row" expanded={showNotices} onClick={() => setShowNotices((value) => !value)}>
        <Text className="today-section-title">待回应</Text><Text className="together-muted">{notices.length} 条</Text>
      </ButtonBase>
      {(showNotices ? notices : notices.slice(0, 1)).map((notice) => (
        <ButtonBase key={notice.id} variant="row" onClick={() => selectNotice(notice)}>
          <Text>{snapshot.names?.[notice.actor] ?? '家人'}{notice.title}</Text>
        </ButtonBase>
      ))}
    </View> : null}
    <Text className="today-section-title" ariaRole="heading">家庭待办</Text>
    {open.length ? open.map((plan) => <View className="together-list-row" key={plan.id}>
      <ButtonBase variant="row" onClick={() => select(plan.id)}>
        <View><Text>{plan.title}</Text>{plan.task ? <Text className="together-muted">{taskLabel(plan)}</Text> : plan.assignee ? <Text className="together-muted">负责 · {snapshot.names?.[plan.assignee] ?? '家人'}</Text> : null}</View>
        <Text className="together-muted">{statuses[plan.status]}</Text>
      </ButtonBase>
    </View>) : <Text className="together-muted">可以从个人计划里选择一项发给家人。</Text>}
    {completed.length ? <ButtonBase variant="link" expanded={showCompleted} onClick={() => setShowCompleted(!showCompleted)}>
      {showCompleted ? '收起已完成' : `已完成 ${completed.length} 项`}
    </ButtonBase> : null}
    {showCompleted ? completed.map((plan) => <View className="together-list-row" key={plan.id}>
      <ButtonBase variant="row" onClick={() => select(plan.id)}>
        <Text>{plan.title}</Text><Text className="together-muted">{taskLabel(plan)}</Text>
      </ButtonBase>
    </View>) : null}
    <BottomSheet open={Boolean(active)} title={active?.title ?? '共享约定'} onOpenChange={(openSheet) => {
      if (!openSheet && !busy) setActiveId('');
    }}>
      {active ? <View className="together-sheet-body">
        <Text className="together-muted">{statuses[active.status]} · {active.scheduledAt?.replace('T', ' ') || '时间待定'}</Text>
        {active.place ? <Text className="together-muted">{active.place}</Text> : null}
        {editing ? <>
          {weapp ? <View className="together-actions">
            <Picker mode="date" value={date || localDate()} start={localDate()} onChange={(event) => setDate(event.detail.value)}>
              <View className="together-field">{date || '选择日期'}</View>
            </Picker>
            <Picker mode="time" value={time || '19:00'} onChange={(event) => setTime(event.detail.value)}>
              <View className="together-field">{time || '选择时间'}</View>
            </Picker>
          </View> : <View className="together-actions">
            <input className="together-field" aria-label="日期" type="date" value={date} min={localDate()}
              onChange={(event) => setDate(event.currentTarget.value)} />
            <input className="together-field" aria-label="时间" type="time" value={time}
              onChange={(event) => setTime(event.currentTarget.value)} />
          </View>}
          <Input className="together-field" ariaLabel="地点选填" placeholder="地点（选填）" maxlength={100} value={place}
            onInput={(event) => setPlace(event.detail.value)} />
          <View className="together-actions">
            <ButtonBase variant="solid" disabled={disabled} onClick={reschedule}>发送改期</ButtonBase>
            <ButtonBase variant="ghost" onClick={() => { setDate(''); setTime(''); }}>时间待定</ButtonBase>
            <ButtonBase variant="ghost" onClick={() => { setEditing(false); setError(''); }}>返回</ButtonBase>
          </View>
        </> : <>
          {active.recipeId ? <View className="together-actions">
            <ButtonBase onClick={() => { void openRecipeEntry(active.recipeId!); }}>打开菜谱</ButtonBase>
            <ButtonBase onClick={() => { setActiveId(''); void openCatalog({ recipeId: active.recipeId }); }}>加入食材清单</ButtonBase>
          </View> : null}
          {active.scheduledAt && active.status === 'accepted' ? <ButtonBase variant="link" onClick={() => {
            void exportAppointment(active as Plan).catch(() => setError('未能导出，请重试。'));
          }}>{weapp ? '复制约定时间和地点' : '导出到日历'}</ButtonBase> : null}
          {!active.task && active.status === 'pending' && !own ? <View className="together-actions">
            <ButtonBase variant="solid" disabled={disabled} onClick={() => { void change('accept'); }}>接受约定</ButtonBase>
            <ButtonBase disabled={disabled} onClick={() => { void change('decline'); }}>拒绝</ButtonBase>
          </View> : null}
          {!active.task && (active.status === 'accepted' || (own && active.status === 'pending')) ? <View className="together-sheet-body">
            <Text className="today-section-title">负责人</Text>
            <View className="together-actions">
              <ButtonBase variant={!active.assignee ? 'solid' : 'outline'} disabled={disabled}
                pressed={!active.assignee} onClick={() => { void change('assign-plan', { assignee: '' }); }}>都可以</ButtonBase>
              {snapshot.members?.map((member) => <ButtonBase key={member} disabled={disabled}
                variant={active.assignee === member ? 'solid' : 'outline'} pressed={active.assignee === member}
                onClick={() => { void change('assign-plan', { assignee: member }); }}>
                {member === snapshot.actor ? '我' : snapshot.names?.[member] ?? '对方'}
              </ButtonBase>)}
            </View>
          </View> : null}
          {active.status === 'accepted' && (!active.task || active.recipeId) ? tasks.map(({ id, label }) => {
            const assignee = active.assignments[id];
            const done = Boolean(active.steps[id]);
            return <View key={id} className="together-sheet-body">
              <Text className="today-section-title">{label} · {done ? '已完成' : '待完成'}</Text>
              <View className="together-actions">
                <ButtonBase variant={!assignee ? 'solid' : 'outline'} pressed={!assignee} disabled={disabled}
                  onClick={() => { void change('assign', { task: id, assignee: '' }); }}>都可以</ButtonBase>
                {snapshot.members?.map((member) => <ButtonBase key={member}
                  variant={assignee === member ? 'solid' : 'outline'} pressed={assignee === member} disabled={disabled}
                  onClick={() => { void change('assign', { task: id, assignee: member }); }}>
                  {member === snapshot.actor ? '我' : snapshot.names?.[member] ?? '对方'}
                </ButtonBase>)}
                <ButtonBase variant="link" disabled={disabled || Boolean(assignee && assignee !== snapshot.actor)}
                  onClick={() => { void change('step', { task: id, done: !done }); }}>{done ? '取消完成' : '标为完成'}</ButtonBase>
              </View>
            </View>;
          }) : null}
          <View className="together-actions">
            {own && ['pending', 'accepted', 'declined'].includes(active.status) && (!active.task || active.status !== 'declined') ? <>
              <ButtonBase disabled={disabled} onClick={() => {
                setDate(active.scheduledAt?.slice(0, 10) ?? ''); setTime(active.scheduledAt?.slice(11, 16) ?? '');
                setPlace(active.place ?? ''); setEditing(true);
              }}>改期</ButtonBase>
              {!active.task ? <ButtonBase variant="ghost" disabled={disabled} onClick={() => {
                void Taro.showModal({ title: '取消约定？', content: '对方会看到取消通知。' }).then(({ confirm }) => {
                  if (confirm) void change('cancel');
                });
              }}>取消约定</ButtonBase> : null}
            </> : null}
            {!active.task && active.status === 'accepted' ? <ButtonBase variant="solid" disabled={disabled || Boolean(active.assignee && active.assignee !== snapshot.actor && !own)}
              onClick={() => { void change('complete'); }}>完成约定</ButtonBase> : null}
          </View>
          {active.task ? <TaskActions key={active.id} plan={active} task={active.task} actor={snapshot.actor}
            names={snapshot.names} disabled={disabled} change={change} /> : null}
        </>}
        {error ? <Text className="today-field-error" ariaRole="status">{error}</Text> : null}
      </View> : null}
    </BottomSheet>
  </View>;
}
