import { Image, Input, PageMeta, Picker, Text, Textarea, View } from '@tarojs/components';
import Taro, { useDidShow, useRouter, useShareAppMessage } from '@tarojs/taro';
import { useEffect, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import { activities, dailyActivityIndex, findActivity, invitePath, todayRoute } from '../../features/together/activities';
import {
  formatDateTime, formatDay, isFuturePlanTime, localDate, newPlan, readPlans, relativePlanDay, savePlan,
  saveSuggestedPlan, type Plan,
} from '../../features/together/plans';
import cookScene from '../../assets/today/cook.jpg';
import movieScene from '../../assets/today/movie.jpg';
import photoScene from '../../assets/today/photo.jpg';
import smallStoryScene from '../../assets/today/small-story.jpg';
import songScene from '../../assets/today/song.jpg';
import teaScene from '../../assets/today/tea.jpg';
import thankYouScene from '../../assets/today/thank-you.jpg';
import walkPhoto from '../../assets/walk.jpg';
import '../together.css';
import './index.css';

type Panel = 'ideas' | 'edit' | 'plan' | 'invite';
type ScheduleError = { field: 'date' | 'time'; message: string };
const isWeapp = process.env.TARO_ENV === 'weapp';
const activityScenes: Record<(typeof activities)[number]['id'], string> = {
  'small-story': smallStoryScene,
  song: songScene,
  walk: walkPhoto,
  movie: movieScene,
  cook: cookScene,
  photo: photoScene,
  tea: teaScene,
  'thank-you': thankYouScene,
};

export default function TodayPage() {
  const { params } = useRouter();
  const incomingActivity = findActivity(params.idea ?? '');
  const [recommendation, setRecommendation] = useState(() => ({
    day: localDate(),
    index: incomingActivity ? activities.indexOf(incomingActivity) : dailyActivityIndex(),
    incoming: Boolean(incomingActivity),
  }));
  const [plans, setPlans] = useState(readPlans);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [active, setActive] = useState<Plan | null>(null);
  const [title, setTitle] = useState('');
  const [hasSchedule, setHasSchedule] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [scheduleError, setScheduleError] = useState<ScheduleError | null>(null);
  const [invitation, setInvitation] = useState('');
  const [shareFeedback, setShareFeedback] = useState<{ kind: 'copied' } | { kind: 'manual'; text: string } | null>(null);

  const activity = activities[recommendation.index];
  const today = new Date();
  const openPlans = plans.filter((plan) => !plan.completedAt);
  const next = openPlans
    .filter((plan) => plan.scheduledAt && new Date(plan.scheduledAt).getTime() >= today.getTime())
    .sort((first, second) => first.scheduledAt!.localeCompare(second.scheduledAt!))[0];
  const pendingPreview = openPlans.filter((plan) => !plan.scheduledAt).slice(-2).reverse();
  const suggestionSaved = openPlans.some((plan) => plan.activityId === activity.id);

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

  function saveEdit() {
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
    const updated = savePlan({ ...(active ?? newPlan(name)), title: name, scheduledAt });
    if (!updated) return;
    setPlans(updated);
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
    : panel === 'plan' ? '查看计划'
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
          <View className="together-chevron" ariaHidden />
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
  const planFirst = relativeDay && !recommendation.incoming;
  const scheduleEditor = panel === 'edit' && hasSchedule;

  return (
    <>
      {isWeapp ? <PageMeta pageStyle={panel ? 'overflow: hidden;' : ''} /> : null}
      <View className={`cookmate-surface together-surface today-surface${panel ? ` together-surface--${panel}` : ''}${scheduleEditor ? ' today-surface--schedule' : ''}`}>
        <View className="today-content" ariaHidden={isWeapp && Boolean(panel)}>
          <View className="today-header">
            <Text className="today-title" ariaRole="heading">今天</Text>
            <Text className="today-date">{formatDay(today)}</Text>
          </View>
          {planFirst ? [nextPlan, suggestion] : [suggestion, nextPlan]}
          <View className="today-list">
            <View className="today-list-header">
              <ButtonBase variant="row" onClick={() => setPanel('ideas')}>
                <Text className="today-list-title">想一起做的事</Text>
                <View className="today-list-meta">
                  {openPlans.length > 0 ? <Text className="together-muted">{openPlans.length} 件</Text> : null}
                  <View className="together-chevron" ariaHidden />
                </View>
              </ButtonBase>
              <ButtonBase variant="outline" onClick={() => openEditor(null)}>
                <View className="today-create-icon" ariaHidden />
                <Text>新建计划</Text>
              </ButtonBase>
            </View>
            {pendingPreview.map((plan) => (
              <View className="today-list-preview" key={plan.id}>
                <ButtonBase variant="row" label={`查看计划：${plan.title}，时间待定`} onClick={() => openPlan(plan)}>
                  <Text className="today-list-preview-title">{plan.title}</Text>
                  <Text className="today-list-status">待定</Text>
                  <View className="together-chevron" ariaHidden />
                </ButtonBase>
              </View>
            ))}
          </View>
        </View>

        <BottomSheet title={panelTitle} open={Boolean(panel)} onOpenChange={() => setPanel(null)}
          initialFocus={panel === 'edit' ? '.today-plan-name input' : undefined}
          footer={panel === 'edit' ? (
            <View className="today-editor-save">
              <ButtonBase variant="solid" disabled={!title.trim()} onClick={saveEdit}>保存计划</ButtonBase>
            </View>
          ) : null}>
          {panel === 'ideas' ? (
            <View className="together-sheet-body">
              {openPlans.length ? openPlans.map((plan) => (
                <View key={plan.id} className="together-list-row">
                  <ButtonBase variant="row" onClick={() => openPlan(plan)}>
                    <View className="today-plan-copy">
                      <Text>{plan.title}</Text>
                      <Text className="together-muted">{plan.scheduledAt ? formatDateTime(plan.scheduledAt) : '时间待定'}</Text>
                    </View>
                    <View className="together-chevron" ariaHidden />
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
                  <View className="today-editor-toggle">
                    <ButtonBase variant="ghost" onClick={removeSchedule}>移除时间</ButtonBase>
                  </View>
                </View>
              ) : (
                <View className="today-editor-toggle">
                  <ButtonBase variant="outline" onClick={() => setHasSchedule(true)}>添加时间（选填）</ButtonBase>
                </View>
              )}
              <Text className="together-muted">计划只保存在当前设备。</Text>
            </View>
          ) : null}

          {panel === 'plan' && active ? (
            <View className="together-sheet-body">
              <View className="today-plan-copy">
                <Text className="today-plan-title">{active.title}</Text>
                <Text className="together-muted">{active.scheduledAt ? formatDateTime(active.scheduledAt) : '时间待定'}</Text>
              </View>
              <View className="together-actions">
                <ButtonBase onClick={() => openEditor(active)}>{active.scheduledAt ? '编辑或改期' : '定个时间'}</ButtonBase>
                <ButtonBase variant="solid" onClick={() => completePlan(active)}>记为做过</ButtonBase>
              </View>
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
