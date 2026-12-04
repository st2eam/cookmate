import { Image, Input, PageMeta, Picker, Text, Textarea, View } from '@tarojs/components';
import Taro, { useDidShow, useRouter, useShareAppMessage } from '@tarojs/taro';
import { useEffect, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import Tabs from '../../components/beui/Tabs';
import { activities, dailyActivityIndex, findActivity, invitePath, recommendationFilters, recommendationMatches, todayRoute } from '../../features/together/activities';
import { formatDateTime, localDate, newPlan, readPlans, savePlan, type Plan } from '../../features/together/plans';
import walkPhoto from '../../assets/walk.jpg';
import '../together.css';

type Panel = 'ideas' | 'edit' | 'plan' | 'invite';
const isWeapp = process.env.TARO_ENV === 'weapp';

export default function TodayPage() {
  const { params } = useRouter();
  const incomingActivity = findActivity(params.idea ?? '');
  const [recommendation, setRecommendation] = useState(() => ({
    day: localDate(),
    index: incomingActivity ? activities.indexOf(incomingActivity) : dailyActivityIndex(),
    incoming: Boolean(incomingActivity),
  }));
  const [filter, setFilter] = useState('all');
  const [plans, setPlans] = useState(readPlans);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [active, setActive] = useState<Plan | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('19:00');
  const [invitation, setInvitation] = useState('');
  const [shareFeedback, setShareFeedback] = useState<{ kind: 'copied' } | { kind: 'manual'; text: string } | null>(null);

  const eligible = activities.filter((item) => recommendationMatches(item, filter));
  const currentActivity = activities[recommendation.index];
  const activity = recommendation.incoming || recommendationMatches(currentActivity, filter)
    ? currentActivity
    : eligible[recommendation.index % eligible.length];
  const now = Date.now();
  const pastTime = Boolean(date && time && new Date(`${date}T${time}`).getTime() <= now);
  const next = plans
    .filter((plan) => !plan.completedAt && plan.scheduledAt && new Date(plan.scheduledAt).getTime() >= now)
    .sort((first, second) => first.scheduledAt!.localeCompare(second.scheduledAt!))[0];
  const openPlans = plans.filter((plan) => !plan.completedAt);

  useDidShow(() => {
    setPlans(readPlans());
    const day = localDate();
    setRecommendation((current) => current.day === day ? current : { day, index: dailyActivityIndex(), incoming: false });
  });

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
    window.addEventListener('hashchange', showIncomingActivity);
    return () => window.removeEventListener('hashchange', showIncomingActivity);
  }, []);

  useShareAppMessage((event) => ({
    title: event.from === 'button' && panel === 'invite' ? invitation.trim() || activity.invitation : 'Cookmate · 今天一起做点什么',
    path: event.from === 'button' && panel === 'invite' ? invitePath(activity.id) : todayRoute,
  }));

  function nextRecommendation() {
    const next = eligible[(eligible.indexOf(activity) + 1) % eligible.length];
    setRecommendation((current) => ({ ...current, incoming: false, index: activities.indexOf(next) }));
  }

  function openEditor(plan: Plan | null) {
    setActive(plan);
    setTitle(plan?.title ?? '');
    setDate(plan?.scheduledAt?.slice(0, 10) ?? '');
    setTime(plan?.scheduledAt?.slice(11, 16) ?? '19:00');
    setPanel('edit');
  }

  function saveEdit(scheduled: boolean) {
    const name = title.trim();
    if (!name) return;
    const scheduledAt = scheduled ? `${date}T${time}` : undefined;
    if (scheduledAt && !(new Date(scheduledAt).getTime() > Date.now())) {
      void Taro.showToast({ title: '请选择还没到的时间', icon: 'none' });
      return;
    }
    const updated = savePlan({ ...(active ?? newPlan(name)), title: name, scheduledAt });
    if (!updated) return;
    setPlans(updated);
    setPanel(null);
    void Taro.showToast({ title: scheduled ? '已记下约定' : '已存入想做清单', icon: 'none' });
  }

  function saveSuggestion() {
    if (openPlans.some(({ activityId }) => activityId === activity.id)) {
      setPanel('ideas');
      return;
    }
    const updated = savePlan(newPlan(activity.title, activity.id));
    if (!updated) return;
    setPlans(updated);
    setPanel('ideas');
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
    setActive(plan);
    setPanel('plan');
  }

  function completePlan(plan: Plan) {
    const updated = savePlan({ ...plan, completedAt: new Date().toISOString() });
    if (!updated) return;
    setPlans(updated);
    setPanel(null);
    void Taro.showToast({ title: '已存到记录', icon: 'none' });
  }

  const panelTitle = panel === 'ideas' ? '想一起做的事'
    : panel === 'edit' ? (active ? '编辑计划' : '加一件想做的事')
    : panel === 'plan' ? active?.title ?? '查看计划'
    : '发给对方';

  return (
    <>
      {isWeapp ? <PageMeta pageStyle={panel ? 'overflow: hidden;' : ''} /> : null}
      <View className={`cookmate-surface together-surface${panel ? ` together-surface--${panel}` : ''}`}>
        <View className="together-content" ariaHidden={isWeapp && Boolean(panel)}>
          <Text className="together-brand">Cookmate</Text>
          {next ? (
            <View className="together-section">
              <Text className="together-heading" ariaRole="heading">我们约好的</Text>
              <View className="together-plan-card">
                <View className="together-plan-copy">
                  <Text className="together-plan-title">{next.title}</Text>
                  <Text className="together-muted">{formatDateTime(next.scheduledAt!)}</Text>
                  <ButtonBase onClick={() => openPlan(next)}>查看计划</ButtonBase>
                </View>
                {next.activityId === 'walk' || /散步/.test(next.title)
                  ? <Image className="together-plan-photo" src={walkPhoto} mode="aspectFill" ariaHidden />
                  : null}
              </View>
            </View>
          ) : null}

          <View className="together-section">
            <View className="together-section-header">
              <Text className={next ? 'together-subheading' : 'together-heading'} ariaRole="heading">
                {recommendation.incoming ? '发给你的邀请' : '今日推荐'}
              </Text>
              <ButtonBase variant="ghost" onClick={nextRecommendation}>
                {recommendation.incoming ? '看看其他推荐' : '换一个'}
              </ButtonBase>
            </View>
            {!recommendation.incoming ? (
              <View className="together-filters">
                <Tabs label="推荐场景" value={filter} items={recommendationFilters} onChange={setFilter} />
              </View>
            ) : null}
            <View className="together-idea">
              <View className="together-idea-copy" ariaRole="status">
                <Text className="together-item-title">{activity.title}</Text>
                <Text className="together-muted">{activity.detail}</Text>
              </View>
              {recommendation.incoming
                ? <ButtonBase variant="solid" onClick={saveSuggestion}>先存下来</ButtonBase>
                : <ButtonBase variant="solid" onClick={() => {
                  setInvitation(activity.invitation);
                  setShareFeedback(null);
                  setPanel('invite');
                }}>发给对方</ButtonBase>}
            </View>
            <View className="together-list-row">
              <ButtonBase variant="row" onClick={() => setPanel('ideas')}>
                <Text>想一起做的事</Text>
                <View className="together-chevron" ariaHidden />
              </ButtonBase>
            </View>
          </View>
        </View>

        <BottomSheet title={panelTitle} open={Boolean(panel)} onOpenChange={() => setPanel(null)}>
          {panel === 'ideas' ? (
            <View className="together-sheet-body">
              {openPlans.length ? openPlans.map((plan) => (
                <View key={plan.id} className="together-list-row">
                  <ButtonBase variant="row" onClick={() => openPlan(plan)}>
                    <Text>{plan.title}</Text>
                    <Text className="together-muted">{plan.scheduledAt ? formatDateTime(plan.scheduledAt) : '时间待定'}</Text>
                  </ButtonBase>
                </View>
              )) : <Text className="together-muted">先记一件想一起做的事，哪天有空再约。</Text>}
              <View className="together-actions">
                <ButtonBase variant="solid" onClick={() => openEditor(null)}>加一件想做的事</ButtonBase>
              </View>
            </View>
          ) : null}

          {panel === 'edit' ? (
            <View className="together-sheet-body">
              <Input className="together-field" ariaLabel="计划名称" maxlength={60} value={title}
                placeholder="想一起做什么？" onInput={(event) => setTitle(event.detail.value)} />
              <View className="together-pickers">
                {process.env.TARO_ENV === 'h5' ? (
                  <>
                    <label className="together-picker-label">
                      日期
                      <input className="together-field" type="date" min={localDate()} value={date}
                        onInput={(event) => setDate(event.currentTarget.value)} />
                    </label>
                    <label className="together-picker-label">
                      时间
                      <input className="together-field" type="time" value={time}
                        onInput={(event) => setTime(event.currentTarget.value)} />
                    </label>
                  </>
                ) : (
                  <>
                    <Picker mode="date" start={localDate()} value={date || localDate()} onChange={(event) => setDate(event.detail.value)}>
                      <View className="together-field">{date || '选日期'}</View>
                    </Picker>
                    <Picker mode="time" value={time} onChange={(event) => setTime(event.detail.value)}>
                      <View className="together-field">{time}</View>
                    </Picker>
                  </>
                )}
              </View>
              <Text className="together-muted" ariaRole="status">
                {pastTime ? '这个时间已经过去了，换一个时间吧。' : '和对方聊定时间后，记在这里。计划保存在当前设备。'}
              </Text>
              <View className="together-actions">
                <ButtonBase disabled={!title.trim()} onClick={() => saveEdit(false)}>保存为待定</ButtonBase>
                <ButtonBase variant="solid" disabled={!title.trim() || !date || !time || pastTime} onClick={() => saveEdit(true)}>我们已约好</ButtonBase>
              </View>
            </View>
          ) : null}

          {panel === 'plan' && active ? (
            <View className="together-sheet-body">
              <Text className="together-muted">{active.scheduledAt ? formatDateTime(active.scheduledAt) : '时间待定'}</Text>
              <View className="together-actions">
                <ButtonBase onClick={() => openEditor(active)}>{active.scheduledAt ? '编辑或改期' : '定个时间'}</ButtonBase>
                <ButtonBase variant="solid" onClick={() => completePlan(active)}>记为做过</ButtonBase>
              </View>
            </View>
          ) : null}

          {panel === 'invite' ? (
            <View className="together-sheet-body">
              <Textarea className="together-field together-note" ariaLabel="邀请文案" value={invitation}
                maxlength={120} onInput={(event) => {
                  setInvitation(event.detail.value);
                  setShareFeedback(null);
                }} />
              <View className="together-actions">
                <ButtonBase onClick={saveSuggestion}>先存下来</ButtonBase>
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
