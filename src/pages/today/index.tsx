import { useReduceMotion } from '../../components/beui/motion';
import { Image, Input, PageMeta, Picker, Text, Textarea, View } from '@tarojs/components';
import Taro, { useDidShow, useRouter, useShareAppMessage } from '@tarojs/taro';
import { useEffect, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import Icon from '../../components/beui/Icon';
import { activities, dailyActivityIndex, findActivity, invitePath, todayRoute } from '../../features/together/activities';
import { householdEnabled, sharePlan, useHousehold, type TaskSetup } from '../../features/together/household';
import { profileRoute } from '../../features/together/sections';
import { readLocal } from '../../features/together/local';
import { openCatalog } from '../../features/recipes/navigation';
import { takeTaskDraft } from '../../features/together/taskDraft';
import { openRecipeEntry } from '../../features/recipes/routes';
import { activityScenes } from '../../features/together/activityScenes';
import { useStudioTheme } from '../../features/journal/model';
import {
  exportAppointment, formatDateTime, formatDay, isFuturePlanTime, localDate, newPlan, planGroups, planTime, readPlans, relativePlanDay, savePlan, undoCompletion,
  saveSuggestedPlan, type Plan,
} from '../../features/together/plans';
import SharedPlans from './SharedPlans';
import '../together.css';
import './index.css';

type Panel = 'ideas' | 'edit' | 'plan' | 'invite' | 'publish';
type ScheduleError = { field: 'date' | 'time'; message: string };
const isWeapp = process.env.TARO_ENV === 'weapp';

export default function TodayPage({ embedded = false, focusPlanId }: { embedded?: boolean; focusPlanId?: string } = {}) {
  const theme = useStudioTheme();
  const reduceMotion = useReduceMotion();
  const { params } = useRouter();
  const incomingActivity = findActivity(params.idea ?? '');
  const [recommendation, setRecommendation] = useState(() => ({
    day: localDate(),
    index: incomingActivity ? activities.indexOf(incomingActivity) : dailyActivityIndex(),
    incoming: Boolean(incomingActivity),
  }));
  const [plans, setPlans] = useState(readPlans);
  const [preference, setPreference] = useState(() => readLocal().preferences.homeFirst);
  const [completion, setCompletion] = useState<{ id: string; completedAt: string }>();
  const [place, setPlace] = useState('');
  const [panel, setPanel] = useState<Panel | null>(null);
  const [active, setActive] = useState<Plan | null>(null);
  const [title, setTitle] = useState('');
  const [hasSchedule, setHasSchedule] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [scheduleError, setScheduleError] = useState<ScheduleError | null>(null);
  const [invitation, setInvitation] = useState('');
  const [shareFeedback, setShareFeedback] = useState<{ kind: 'copied' } | { kind: 'manual'; text: string } | null>(null);

  const household = useHousehold();
  const [mode, setMode] = useState<'assigned' | 'together' | 'bounty'>('together');
  const [review, setReview] = useState(true);
  const [assignToMe, setAssignToMe] = useState(false);
  const [bounty, setBounty] = useState('');
  const [sharing, setSharing] = useState(false);
  const [planMessage, setPlanMessage] = useState('');

  const activity = activities[recommendation.index];
  const today = new Date();
  const groups = planGroups(plans, today.getTime());
  const openPlans = groups.flatMap((group) => group.plans);
  const next = groups[1].plans[0];
  const pendingPreview = [...groups[0].plans, ...groups[2].plans].slice(0, 2);
  const todayKey = localDate(today);
  const embeddedGroups = [
    { label: '今天', plans: groups[1].plans.filter(({ scheduledAt }) => scheduledAt?.startsWith(todayKey)) },
    { label: '近期', plans: groups[1].plans.filter(({ scheduledAt }) => !scheduledAt?.startsWith(todayKey)) },
    { label: '待改期', plans: groups[0].plans },
    { label: '无日期', plans: groups[2].plans },
  ];
  const suggestionSaved = openPlans.some((plan) => plan.activityId === activity.id);

  const onShow = () => {
    setPlans(readPlans());
    setPreference(readLocal().preferences.homeFirst);
    const draft = takeTaskDraft();
    if (draft) openEditor({ ...newPlan(draft.title), ...draft });
    const day = localDate();
    setRecommendation((current) => current.day === day ? current : { day, index: dailyActivityIndex(), incoming: false });
  };
  useDidShow(onShow);
  useEffect(() => { if (embedded) onShow(); }, [embedded]);

  useEffect(() => {
    if (process.env.TARO_ENV !== 'h5') return;
    function showIncomingActivity() {
      const [route, query] = window.location.hash.slice(1).split('?');
      if (route !== todayRoute) return;
      const invited = findActivity(new URLSearchParams(query).get('idea') ?? '');
      if (!invited) return;
      setRecommendation({ day: localDate(), index: activities.indexOf(invited), incoming: true });
      setPanel(null);
    }
    showIncomingActivity();
    window.addEventListener('hashchange', showIncomingActivity);
    return () => window.removeEventListener('hashchange', showIncomingActivity);
  }, []);

  useShareAppMessage((event) => ({
    title: event.from === 'button' && panel === 'invite' ? invitation.trim() || activity.invitation : 'Cookmate · 今天一起做点什么',
    path: event.from === 'button' && panel === 'invite' ? invitePath(activity.id) : todayRoute,
  }));

  function nextRecommendation() {
    setRecommendation((current) => ({ ...current, incoming: false, index: (current.index + 1) % activities.length }));
  }

  function openEditor(plan: Plan | null) {
    setActive(plan);
    setTitle(plan?.title ?? '');
    setPlace(plan?.place ?? '');
    setHasSchedule(Boolean(plan?.scheduledAt));
    setDate(plan?.scheduledAt?.slice(0, 10) ?? '');
    setTime(plan?.scheduledAt?.slice(11, 16) ?? '');
    setScheduleError(null);
    setPanel('edit');
  }

  function removeSchedule() {
    setHasSchedule(false);
    setDate('');
    setTime('');
    setScheduleError(null);
  }

  function updateDate(value: string) {
    setDate(value);
    setScheduleError(null);
  }

  function updateTime(value: string) {
    setTime(value);
    setScheduleError(null);
  }

  function openPublisher(plan: Plan) {
    setActive(plan);
    setMode('together');
    setReview(true);
    setAssignToMe(false);
    setBounty('');
    setPlanMessage('');
    setPanel('publish');
  }

  function saveEdit(toFamily = false) {
    const name = title.trim();
    if (!name) return;
    let scheduledAt: string | undefined;
    if (hasSchedule) {
      if (!date) {
        setScheduleError({ field: 'date', message: '请选择日期。' });
        return;
      }
      if (!time) {
        setScheduleError({ field: 'time', message: '请选择时间。' });
        return;
      }
      scheduledAt = `${date}T${time}`;
      if (scheduledAt !== active?.scheduledAt && !isFuturePlanTime(scheduledAt, Date.now())) {
        setScheduleError({ field: 'time', message: '请选择一个有效且还没到的时间。' });
        return;
      }
    }
    const scheduledInstant = scheduledAt && (scheduledAt === active?.scheduledAt
      ? active.scheduledInstant ?? new Date(scheduledAt).toISOString()
      : new Date(scheduledAt).toISOString());
    const plan = { ...(active ?? newPlan(name)), title: name, place: place.trim() || undefined, scheduledAt, scheduledInstant };
    const updated = savePlan(plan);
    if (!updated) return;
    setPlans(updated);
    if (toFamily) {
      openPublisher(plan);
      return;
    }
    setPanel(null);
    void Taro.showToast({ title: '计划已保存', icon: 'none' });
  }

  function saveSuggestion() {
    const updated = saveSuggestedPlan(activity.title, activity.id);
    if (updated) setPlans(updated);
  }

  async function shareOnWeb(copyOnly = false) {
    const url = new URL(window.location.href);
    url.hash = invitePath(activity.id);
    const text = invitation.trim() || activity.invitation;

    if (!copyOnly && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: activity.title, text, url: url.href });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }

    const inviteText = `${text}\n${url.href}`;
    try {
      await navigator.clipboard.writeText(inviteText);
      setShareFeedback({ kind: 'copied' });
    } catch {
      setShareFeedback({ kind: 'manual', text: inviteText });
    }
  }

  function openPlan(plan: Plan) {
    setPlanMessage('');
    setActive(plan);
    setPanel('plan');
  }

  function completePlan(plan: Plan) {
    const completedAt = new Date().toISOString();
    const updated = savePlan({ ...plan, completedAt });
    if (!updated) return;
    setPlans(updated);
    setPanel(null);
    setCompletion({ id: plan.id, completedAt });
  }

  const panelTitle = panel === 'ideas' ? '想一起做的事'
    : panel === 'edit' ? (active ? '编辑计划' : '加一件想做的事')
    : panel === 'plan' ? '查看待办'
    : panel === 'publish' ? '发布家庭待办'
    : '写邀请';

  const scheduledAt = next?.scheduledAt;
  const relativeDay = scheduledAt ? relativePlanDay(scheduledAt, today) : null;
  const appointmentDay = scheduledAt ? relativeDay ?? formatDay(new Date(scheduledAt)) : '';
  const appointmentTime = scheduledAt?.slice(11, 16);
  const nextPlan = next && scheduledAt ? (
    <View className="today-section" key="next-plan">
      <Text className="today-section-title" ariaRole="heading">最近约定</Text>
      <View className="today-plan">
        <ButtonBase variant="row" label={`查看计划：${appointmentDay} ${appointmentTime}，${next.title}`} onClick={() => openPlan(next)}>
          <View className="today-plan-date">
            <Text className="today-plan-day">{appointmentDay}</Text>
            <Text className="today-plan-time">{appointmentTime}</Text>
          </View>
          <Text className="today-plan-title">{next.title}</Text>
          <Icon name="chevron-right" size={16} />
        </ButtonBase>
      </View>
    </View>
  ) : null;

  const suggestion = (
    <View className="today-section" key="suggestion">
      <Text className="today-section-title" ariaRole="heading">
        {recommendation.incoming ? '发给你的邀请' : '今日推荐'}
      </Text>
      <View className="today-recommendation">
        <View className="today-recommendation-body">
          <View className="today-recommendation-copy" ariaRole="status">
            <Text className="today-recommendation-title">{activity.title}</Text>
            <Text className="together-muted">{activity.detail}</Text>
          </View>
          <Image className="today-recommendation-image" src={activityScenes[activity.id]} mode="aspectFill" ariaHidden />
        </View>
        <View className="today-recommendation-actions">
          {!recommendation.incoming ? (
            <ButtonBase variant="solid" onClick={() => {
              setInvitation(activity.invitation);
              setShareFeedback(null);
              setPanel('invite');
            }}>写邀请</ButtonBase>
          ) : null}
          <View className="today-save-suggestion" ariaRole="status">
            <ButtonBase variant={recommendation.incoming && !suggestionSaved ? 'solid' : 'outline'}
              disabled={suggestionSaved} onClick={saveSuggestion}>
              {suggestionSaved ? '已存' : recommendation.incoming ? '先存下来' : '存到清单'}
            </ButtonBase>
          </View>
          <ButtonBase variant="ghost" onClick={nextRecommendation}>
            {recommendation.incoming ? '看看其他推荐' : '换一个'}
          </ButtonBase>
        </View>
      </View>
    </View>
  );
  const planFirst = !recommendation.incoming &&
    (preference === 'schedule' || (preference === 'automatic' && Boolean(relativeDay)));
  const hasSharedPlans = Boolean(household.snapshot?.homeId);
  const hasUnreadNotice = household.snapshot?.items.some((item) => item.kind === 'notice' && !item.read);
  const priority = nextPlan || hasSharedPlans ? (
    <View className="today-priority" key="priority">
      <SharedPlans {...household} focusId={focusPlanId} />
      {embedded ? null : nextPlan}
    </View>
  ) : null;
  const scheduleEditor = panel === 'edit' && hasSchedule;

  return (
    <>
      {isWeapp ? <PageMeta pageStyle={panel ? 'overflow: hidden;' : ''} /> : null}
      <View className={`cookmate-surface${reduceMotion ? ' cookmate-reduce-motion' : ''} together-surface today-surface journal-theme--${theme}${embedded ? ' today-surface--embedded' : ''}${panel ? ` together-surface--${panel}` : ''}${scheduleEditor ? ' today-surface--schedule' : ''}`}>
        <View className="today-content" ariaHidden={isWeapp && Boolean(panel)}>
          <View className="today-header">
            <Text className="today-title" ariaRole="heading">{embedded ? '共同待办' : '今天'}</Text>
            <Text className="today-date">{formatDay(today)}</Text>
          </View>
          {embedded ? priority : <View className={`today-overview${priority ? ' today-overview--paired' : ''}`}>
            {planFirst || (hasUnreadNotice && !recommendation.incoming) ? [priority, suggestion] : [suggestion, priority]}
          </View>}
          {completion ? (
            <View className="together-actions">
              <Text className="together-muted" ariaRole="status">已存到记录</Text>
              <ButtonBase variant="link" onClick={() => {
                const updated = undoCompletion(completion.id, completion.completedAt);
                if (updated) { setPlans(updated); setCompletion(undefined); }
              }}>撤销</ButtonBase>
            </View>
          ) : null}
          <View className="today-list">
            <View className="today-list-header">
              <ButtonBase variant="row" onClick={() => setPanel('ideas')}>
                <Text className="today-list-title">{embedded ? '本机待办' : '想一起做的事'}</Text>
                <View className="today-list-meta">
                  {openPlans.length > 0 ? <Text className="together-muted">{openPlans.length} 件</Text> : null}
                  <Icon name="chevron-right" size={16} />
                </View>
              </ButtonBase>
              <ButtonBase variant="solid" onClick={() => openEditor(null)}>
                <Icon name="plus-inverse" size={16} />
                <Text>{embedded ? '新建待办' : '新建计划'}</Text>
              </ButtonBase>
            </View>
            {embedded ? embeddedGroups.filter((group) => group.plans.length).map((group) => (
              <View className="today-local-group" key={group.label}>
                <Text className="today-section-title" ariaRole="heading">{group.label}</Text>
                {group.plans.slice(0, 3).map((plan) => (
                  <View key={plan.id} className="today-list-preview">
                    <ButtonBase variant="row" onClick={() => openPlan(plan)}>
                      <Text className="today-list-preview-title">{plan.title}</Text>
                      {plan.scheduledAt ? <Text className="today-list-status">{formatDateTime(plan.scheduledAt)}</Text> : null}
                    </ButtonBase>
                  </View>
                ))}
                {group.plans.length > 3 ? <ButtonBase variant="link" onClick={() => setPanel('ideas')}>查看全部待办</ButtonBase> : null}
              </View>
            )) : pendingPreview.map((plan) => (
              <View className="today-list-preview" key={plan.id}>
                <ButtonBase variant="row" label={`查看计划：${plan.title}，${plan.scheduledAt ? '待改期' : '时间待定'}`} onClick={() => openPlan(plan)}>
                  <Text className="today-list-preview-title">{plan.title}</Text>
                  <Text className="today-list-status">{plan.scheduledAt ? '待改期' : '待定'}</Text>
                  <Icon name="chevron-right" size={16} />
                </ButtonBase>
              </View>
            ))}
            {embedded ? <ButtonBase variant="link" onClick={() => {
              void Taro.navigateTo({ url: '/pages/records/index' });
            }}>查看完成记录</ButtonBase> : null}
          </View>
        </View>

        <BottomSheet title={panelTitle} open={Boolean(panel)} onOpenChange={() => setPanel(null)}
          initialFocus={panel === 'edit' ? '.today-plan-name input' : undefined}
          footer={panel === 'edit' ? (
            <View className="today-editor-save">
              <View className="together-actions">
                {household.snapshot?.members?.length === 2 ? <ButtonBase disabled={!title.trim()} onClick={() => saveEdit(true)}>
                  发布给家人
                </ButtonBase> : null}
                <ButtonBase variant="solid" disabled={!title.trim()} onClick={() => saveEdit()}>
                  {embedded ? '保存待办' : '保存计划'}
                </ButtonBase>
              </View>
            </View>
          ) : null}>
          {panel === 'ideas' ? (
            <View className="together-sheet-body">
              {openPlans.length ? groups.filter((group) => group.plans.length).map((group) => (
                <View key={group.label}>
                  <Text className="together-muted" ariaRole="heading">{group.label}</Text>
                  {group.plans.map((plan) => (
                    <View key={plan.id} className="together-list-row plan-action-row">
                      <ButtonBase variant="row" onClick={() => openPlan(plan)}>
                        <View className="today-plan-copy">
                          <Text>{plan.title}</Text>
                          {plan.scheduledAt ? <Text className="together-muted">{formatDateTime(plan.scheduledAt)}</Text> : null}
                        </View>
                      </ButtonBase>
                      <ButtonBase variant="ghost" label={`记为做过：${plan.title}`} onClick={() => completePlan(plan)}>完成</ButtonBase>
                    </View>
                  ))}
                </View>
              )) : <Text className="together-muted">先记一件想一起做的事，哪天有空再约。</Text>}
              <View className="together-actions">
                <ButtonBase variant="solid" onClick={() => openEditor(null)}>加一件想做的事</ButtonBase>
              </View>
            </View>
          ) : null}

          {panel === 'edit' ? (
            <View className="together-sheet-body">
              <View className="today-editor-field">
                <Text className="today-editor-label">计划名称</Text>
                <Input className="together-field today-plan-name" ariaLabel="计划名称" maxlength={60} value={title}
                  focus={isWeapp} placeholder="想一起做什么？" onInput={(event) => setTitle(event.detail.value)}
                  nativeProps={process.env.TARO_ENV === 'h5' ? { 'aria-label': '计划名称' } : undefined} />
              </View>
              {hasSchedule ? (
                <View className="today-editor-schedule">
                  <View className="today-editor-fields">
                    <View className="today-editor-field">
                      {process.env.TARO_ENV === 'h5' ? (
                        <label className="today-editor-field">
                          <span className="today-editor-label">日期</span>
                          <input className="together-field" type="date" min={localDate(today)} value={date}
                            aria-invalid={scheduleError?.field === 'date' || undefined}
                            aria-describedby={scheduleError?.field === 'date' ? 'today-plan-date-error' : undefined}
                            onInput={(event) => updateDate(event.currentTarget.value)} />
                        </label>
                      ) : (
                        <>
                          <Text className="today-editor-label">日期</Text>
                          <Picker mode="date" ariaLabel={date ? `日期：${date}` : '选日期'} start={localDate(today)}
                            value={date || localDate(today)} onChange={(event) => updateDate(event.detail.value)}>
                            <View className="together-field">{date || '选日期'}</View>
                          </Picker>
                        </>
                      )}
                      <View id="today-plan-date-error" className="today-field-error" ariaRole="status">
                        {scheduleError?.field === 'date' ? <Text>{scheduleError.message}</Text> : null}
                      </View>
                    </View>
                    <View className="today-editor-field">
                      {process.env.TARO_ENV === 'h5' ? (
                        <label className="today-editor-field">
                          <span className="today-editor-label">时间</span>
                          <input className="together-field" type="time" value={time}
                            aria-invalid={scheduleError?.field === 'time' || undefined}
                            aria-describedby={scheduleError?.field === 'time' ? 'today-plan-time-error' : undefined}
                            onInput={(event) => updateTime(event.currentTarget.value)} />
                        </label>
                      ) : (
                        <>
                          <Text className="today-editor-label">时间</Text>
                          <Picker mode="time" ariaLabel={time ? `时间：${time}` : '选时间'} value={time || '19:00'}
                            onChange={(event) => updateTime(event.detail.value)}>
                            <View className="together-field">{time || '选时间'}</View>
                          </Picker>
                        </>
                      )}
                      <View id="today-plan-time-error" className="today-field-error" ariaRole="status">
                        {scheduleError?.field === 'time' ? <Text>{scheduleError.message}</Text> : null}
                      </View>
                    </View>
                  </View>
                  <View className="together-actions">
                    {[0, 1].map((offset) => {
                      const quickDate = localDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset));
                      return <ButtonBase key={offset} variant="outline" pressed={date === quickDate}
                        onClick={() => updateDate(quickDate)}>{offset ? '明天' : '今天'}</ButtonBase>;
                    })}
                    <ButtonBase variant="ghost" onClick={removeSchedule}>移除时间</ButtonBase>
                  </View>
                </View>
              ) : (
                <View className="today-editor-toggle">
                  <ButtonBase variant="outline" onClick={() => setHasSchedule(true)}>添加时间（选填）</ButtonBase>
                </View>
              )}
              <Input className="together-field" ariaLabel="地点（选填）" placeholder="地点（选填）" maxlength={100}
                value={place} onInput={(event) => setPlace(event.detail.value)} />
            </View>
          ) : null}

          {panel === 'plan' && active ? (
            <View className="together-sheet-body">
              <View className="today-plan-copy">
                <Text className="today-plan-title">{active.title}</Text>
                <Text className="together-muted">{active.scheduledAt ? formatDateTime(active.scheduledAt) : '时间待定'}</Text>
              </View>
              {active.place ? <Text className="together-muted">{active.place}</Text> : null}
              {active.recipeId ? <View className="together-actions">
                <ButtonBase onClick={() => { void openRecipeEntry(active.recipeId!); }}>打开菜谱</ButtonBase>
                <ButtonBase onClick={() => { setPanel(null); void openCatalog({ recipeId: active.recipeId }); }}>加入食材清单</ButtonBase>
              </View> : null}
              {active.scheduledAt && Number.isFinite(planTime(active)) ? <ButtonBase variant="link" onClick={() => {
                void exportAppointment(active).catch(() => Taro.showToast({ title: '未能导出，请重试', icon: 'none' }));
              }}>{isWeapp ? '复制约定时间和地点' : '导出到日历'}</ButtonBase> : null}
              <View className="together-actions">
                <ButtonBase onClick={() => openEditor(active)}>{active.scheduledAt ? '编辑或改期' : '定个时间'}</ButtonBase>
                <ButtonBase variant="solid" onClick={() => completePlan(active)}>记为做过</ButtonBase>
              </View>
              {household.snapshot?.members?.length === 2 ? <ButtonBase variant="link" disabled={sharing || household.state !== 'ready'}
                onClick={() => openPublisher(active)}>发布家庭待办</ButtonBase> : householdEnabled ? <ButtonBase variant="link" onClick={() => {
                setPanel(null); void Taro.switchTab({ url: profileRoute });
              }}>去「我的」设置家庭</ButtonBase> : null}
              {planMessage ? <Text className="today-field-error" ariaRole="status">{planMessage}</Text> : null}
            </View>
          ) : null}

          {panel === 'publish' && active ? (
            <View className="together-sheet-body">
              <Text className="today-plan-title">{active.title}</Text>
              <View className="together-actions">
                {(['together', 'assigned', 'bounty'] as const).map((option) => <ButtonBase key={option}
                  variant={mode === option ? 'solid' : 'outline'} pressed={mode === option} disabled={sharing}
                  onClick={() => { setMode(option); setPlanMessage(''); }}>
                  {{ together: '一起完成', assigned: '指定一人', bounty: '积分悬赏' }[option]}
                </ButtonBase>)}
              </View>
              {mode === 'together' ? <Text className="together-muted">两人分别标记做完后，各得 5 积分。</Text> : null}
              {mode === 'assigned' ? <>
                <View className="together-actions">
                  <ButtonBase pressed={!assignToMe} onClick={() => setAssignToMe(false)}>给对方</ButtonBase>
                  <ButtonBase pressed={assignToMe} onClick={() => setAssignToMe(true)}>我来做</ButtonBase>
                </View>
                <View className="together-actions">
                  <ButtonBase pressed={review} onClick={() => setReview(true)}>另一方确认 · 5 分</ButtonBase>
                  <ButtonBase pressed={!review} onClick={() => setReview(false)}>自行完成</ButtonBase>
                </View>
              </> : null}
              {mode === 'bounty' ? <>
                <Input className="together-field" type="number" value={bounty} maxlength={5} ariaLabel="悬赏积分"
                  placeholder="悬赏积分" onInput={(event) => setBounty(event.detail.value)} />
                <Text className="together-muted">发布时暂存积分。对方接下并做完后，由你确认，积分随即转给对方。</Text>
              </> : null}
              <View className="together-actions">
                <ButtonBase variant="solid" disabled={sharing || household.state !== 'ready'} onClick={() => {
                  const actor = household.snapshot?.actor;
                  const partner = household.snapshot?.members?.find((id) => id !== actor);
                  if (!actor || !partner) return;
                  const points = Number(bounty);
                  if (mode === 'bounty' && (!/^\d+$/.test(bounty) || points < 1 || points > 10000)) {
                    setPlanMessage('请输入 1 到 10000 的整数积分。');
                    return;
                  }
                  const task: TaskSetup = mode === 'assigned'
                    ? { mode, assignee: assignToMe ? actor : partner, confirmation: review ? 'review' : 'direct' }
                    : mode === 'bounty' ? { mode, points } : { mode };
                  setSharing(true);
                  setPlanMessage('');
                  void sharePlan(active, task).then(async (shared) => {
                    const updated = savePlan({ ...active, sharedPlanId: shared.id });
                    if (updated) { setPlans(updated); setPanel(null); }
                    else setPlanMessage('已共享，本机还没更新。可以安全重试。');
                    await household.refresh();
                  }).catch((error) => setPlanMessage(error.message)).finally(() => setSharing(false));
                }}>发布待办</ButtonBase>
                <ButtonBase variant="ghost" disabled={sharing} onClick={() => { setPlanMessage(''); setPanel('plan'); }}>返回</ButtonBase>
              </View>
              {planMessage ? <Text className="today-field-error" ariaRole="status">{planMessage}</Text> : null}
            </View>
          ) : null}

          {panel === 'invite' ? (
            <View className="together-sheet-body">
              <Textarea className="together-field together-note" ariaLabel="邀请文案" value={invitation}
                nativeProps={process.env.TARO_ENV === 'h5' ? { 'aria-label': '邀请文案', style: {
                  background: 'transparent', color: 'inherit', font: 'inherit', height: '100%', padding: 0, resize: 'none',
                } } : undefined}
                maxlength={120} onInput={(event) => {
                  setInvitation(event.detail.value);
                  setShareFeedback(null);
                }} />
              <View className="together-actions">
                {process.env.TARO_ENV === 'h5'
                  ? <ButtonBase onClick={() => { void shareOnWeb(true); }}>复制邀请</ButtonBase>
                  : null}
                <ButtonBase variant="solid" openType={isWeapp ? 'share' : undefined}
                  onClick={() => { if (!isWeapp) void shareOnWeb(); }}>分享邀请</ButtonBase>
              </View>
              {shareFeedback?.kind === 'copied'
                ? <Text className="together-muted" ariaRole="status">邀请已复制</Text>
                : null}
              {process.env.TARO_ENV === 'h5' && shareFeedback?.kind === 'manual' ? (
                <textarea className="together-field together-note" aria-label="手动复制邀请"
                  readOnly value={shareFeedback.text} onFocus={(event) => event.currentTarget.select()} />
              ) : null}
            </View>
          ) : null}
        </BottomSheet>
      </View>
    </>
  );
}
