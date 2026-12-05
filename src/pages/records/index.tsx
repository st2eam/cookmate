import { Image, PageMeta, Text, Textarea, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import { findActivity, todayRoute } from '../../features/together/activities';
import { activityScenes } from '../../features/together/activityScenes';
import { newPlan, readPlans, savePlan, type Plan } from '../../features/together/plans';
import '../together.css';
import './index.css';

const isWeapp = process.env.TARO_ENV === 'weapp';
const isH5 = process.env.TARO_ENV === 'h5';

type CompletedPlan = Plan & { completedAt: string };
type Panel = { id: string; mode: 'view' | 'edit' };

function recordMonth(date: Date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

function groupRecords(plans: CompletedPlan[]) {
  const months = new Map<string, CompletedPlan[]>();
  for (const plan of plans) {
    const month = recordMonth(new Date(plan.completedAt));
    const entries = months.get(month);
    if (entries) entries.push(plan);
    else months.set(month, [plan]);
  }
  return [...months];
}

function recordLabel(plan: CompletedPlan, date: Date) {
  return [`${recordMonth(date)}${date.getDate()}日`, plan.title, plan.note].filter(Boolean).join('，');
}

function RecordHeading({ level, className, children }: { level: 1 | 2 | 3; className: string; children: string }) {
  if (process.env.TARO_ENV === 'h5') {
    const Heading = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3';
    return <Heading className={className}>{children}</Heading>;
  }
  return <Text className={className} ariaRole="heading">{children}</Text>;
}

function FeaturedRecord({ plan, onOpen }: { plan: CompletedPlan; onOpen: () => void }) {
  const date = new Date(plan.completedAt);
  const activity = findActivity(plan.activityId ?? '');

  return (
    <View className="records-featured">
      <RecordHeading level={2} className="records-section-title">最近一条</RecordHeading>
      <ButtonBase variant="row" label={recordLabel(plan, date)} onClick={onOpen}>
        <View className="records-featured-top">
          <View className="records-featured-date">
            <Text className="records-featured-day">{date.getDate()}<Text className="records-day-unit">日</Text></Text>
            <Text className="records-featured-month">{recordMonth(date)}</Text>
          </View>
          {activity ? <Image className="records-featured-art" src={activityScenes[activity.id]} mode="aspectFill" ariaHidden /> : null}
        </View>
        <View className="records-featured-bottom">
          <View className="records-entry-copy">
            <Text className="records-entry-preview">{plan.note || plan.title}</Text>
            {plan.note ? <Text className="records-meta">{plan.title}</Text> : null}
          </View>
          <View className="records-featured-arrow" ariaHidden><View className="together-chevron" /></View>
        </View>
      </ButtonBase>
    </View>
  );
}

export default function RecordsPage() {
  const [plans, setPlans] = useState(readPlans);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  useDidShow(() => setPlans(readPlans()));

  const completed = plans
    .filter((plan): plan is CompletedPlan => Boolean(plan.completedAt))
    .sort((first, second) => second.completedAt.localeCompare(first.completedAt));
  const [latest, ...earlier] = completed;
  const months = groupRecords(earlier);
  const active = completed.find((plan) => plan.id === panel?.id);
  const activeDate = active ? new Date(active.completedAt) : null;
  const editing = panel?.mode === 'edit';
  const savedNote = active?.note ?? '';
  const note = active ? drafts[active.id] ?? savedNote : '';

  function closePanel() {
    setError('');
    setPanel(null);
  }

  function saveNote() {
    if (!active) return;
    const updated = savePlan({ ...active, note: note.trim() });
    if (!updated) {
      setError('这次没能保存，文字还在。请再试一次。');
      return;
    }
    setDrafts((previous) => {
      const next = { ...previous };
      delete next[active.id];
      return next;
    });
    setPlans(updated);
    closePanel();
    void Taro.showToast({ title: '这一刻记下了', icon: 'none' });
  }

  function planAgain() {
    if (!active) return;
    const updated = savePlan(newPlan(active.title, active.activityId));
    if (!updated) {
      setError('没能加入想做清单，请再试一次。');
      return;
    }
    setPlans(updated);
    closePanel();
    void Taro.showToast({ title: '已加入想做清单', icon: 'none' });
  }

  const actionError = (
    <View id="records-action-error" className="records-error" ariaRole="status">
      {error ? <Text>{error}</Text> : null}
    </View>
  );

  return (
    <>
      {isWeapp ? <PageMeta pageStyle={active ? 'overflow: hidden;' : ''} /> : null}
      <View className={`cookmate-surface together-surface records-surface${editing ? ' records-surface--editing' : ''}`}>
        <View className="together-content records-content" ariaHidden={isWeapp && Boolean(active)}>
          <RecordHeading level={1} className="together-heading records-heading">我们的记录</RecordHeading>
          {latest ? (
            <View className={`records-layout${months.length ? ' records-layout--with-history' : ''}`}>
              <FeaturedRecord plan={latest} onOpen={() => setPanel({ id: latest.id, mode: 'view' })} />
              {months.length ? (
                <View className="records-history">
                  <RecordHeading level={2} className="records-section-title">往期记录</RecordHeading>
                  {months.map(([month, entries]) => (
                    <View key={month} className="records-month">
                      <RecordHeading level={3} className="records-month-title">{month}</RecordHeading>
                      {entries.map((plan) => {
                        const date = new Date(plan.completedAt);
                        return (
                          <View key={plan.id} className="records-entry">
                            <ButtonBase variant="row" label={recordLabel(plan, date)} onClick={() => setPanel({ id: plan.id, mode: 'view' })}>
                              <View className="records-entry-date">
                                <Text className="records-entry-day">{date.getDate()}</Text><Text>日</Text>
                              </View>
                              <View className="records-entry-copy">
                                <Text className="records-entry-preview">{plan.note || plan.title}</Text>
                                {plan.note ? <Text className="records-meta">{plan.title}</Text> : null}
                              </View>
                              <View className="together-chevron" ariaHidden />
                            </ButtonBase>
                          </View>
                        );
                      })}
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : (
            <View className="records-empty">
              <View className="records-empty-copy">
                <RecordHeading level={2} className="records-empty-title">第一件想留住的小事</RecordHeading>
                <Text className="records-meta">在「今天」把一件事标记为做过，它就会出现在这里。</Text>
                <View className="records-empty-action">
                  <ButtonBase variant="solid" onClick={() => { void Taro.switchTab({ url: todayRoute }); }}>去今天</ButtonBase>
                </View>
              </View>
              <Image className="records-empty-art" src={activityScenes.photo} mode="aspectFill" ariaHidden />
            </View>
          )}
        </View>
        <BottomSheet
          title={active?.title ?? '记录'}
          open={Boolean(active)}
          onOpenChange={closePanel}
          initialFocus={editing ? '.records-note textarea' : undefined}
          footer={editing ? (
            <View className="records-save">
              {actionError}
              <ButtonBase variant="solid" disabled={note.trim() === savedNote} onClick={saveNote}>保存记录</ButtonBase>
            </View>
          ) : null}
        >
          {active && activeDate ? (
            <View className="records-sheet-content">
              <Text className="records-sheet-date">{recordMonth(activeDate)}{activeDate.getDate()}日</Text>
              {editing ? (
                <View className="records-editor">
                  <Text id="records-note-label" className="records-editor-label">一句记录</Text>
                  <Textarea className="together-field records-note" ariaLabel="一句记录" value={note}
                    focus={isWeapp} maxlength={200} placeholder="今天有什么想留住的？"
                    nativeProps={isH5 ? {
                      'aria-labelledby': 'records-note-label',
                      'aria-describedby': error ? 'records-action-error' : undefined,
                    } : undefined}
                    onInput={(event) => {
                      const value = event.detail.value;
                      setDrafts((previous) => ({ ...previous, [active.id]: value }));
                      setError('');
                    }} />
                </View>
              ) : (
                <>
                  {savedNote ? <Text className="records-full-note">{savedNote}</Text> : null}
                  <View className="together-actions records-sheet-actions">
                    <ButtonBase variant="solid" onClick={() => {
                      setError('');
                      setPanel({ id: active.id, mode: 'edit' });
                    }}>{note !== savedNote ? '继续写' : savedNote ? '编辑记录' : '写一句'}</ButtonBase>
                    <ButtonBase onClick={planAgain}>加入想做清单</ButtonBase>
                  </View>
                  {actionError}
                </>
              )}
            </View>
          ) : null}
        </BottomSheet>
      </View>
    </>
  );
}
