import { Image, Text, View } from '@tarojs/components';
import { useEffect, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import defaultCover from '../../assets/journal-cover.jpg';
import { daysTo, monthDays, nextAnniversary, togetherText } from '../../features/journal/calendar';
import { isFamily, moduleOrder, usePhotoUrls, type Journal, type JournalItem, type JournalValue } from '../../features/journal/model';
import { localDate } from '../../features/together/plans';
import { Choices, DateField, Field, moods } from './Fields';

type Target = 'relationship' | 'anniversary' | 'mood';
type FeedEntry = { id: string; title: string; at: string; detail: string; open: () => void };
const modes = ['总天数', '年月日', '实时计时'];

export default function Anniversaries({ journal, feed, idea }: { journal: Journal; feed: FeedEntry[]; idea: () => void }) {
  const [now, setNow] = useState(() => new Date());
  const [mode, setMode] = useState('总天数');
  const [visibleMonth, setVisibleMonth] = useState(() => new Date());
  const [moodDate, setMoodDate] = useState(localDate);
  const [editor, setEditor] = useState<{ target: Target; item?: JournalItem }>();
  const [values, setValues] = useState<JournalValue>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), mode === '实时计时' ? 1000 : 60_000);
    return () => clearInterval(timer);
  }, [mode]);

  const paired = Boolean(journal.snapshot?.homeId);
  const relationship = journal.items.find((item) => item.kind === 'relationship' && (paired ? isFamily(item) : !isFamily(item)))
    ?? journal.items.find((item) => item.kind === 'relationship');
  const appearance = journal.items.find((item) => item.kind === 'appearance');
  const url = usePhotoUrls(appearance ? [appearance] : []);
  const storedCover = appearance?.photos?.[0];
  const cover = (storedCover && url(storedCover)) || defaultCover;
  const anniversaries = journal.items.filter(({ kind }) => kind === 'anniversary')
    .flatMap((item) => {
      const next = nextAnniversary(item, now);
      return next ? [{ item, next, days: daysTo(next, now) }] : [];
    }).sort((a, b) => Number(Boolean(b.item.pinned)) - Number(Boolean(a.item.pinned)) || a.days - b.days);
  const moodsFor = (on: string) => journal.items.filter((item) => item.kind === 'mood' && item.on === on);
  const todayMood = moodsFor(localDate(now)).find(({ actor }) => actor === journal.snapshot?.actor || actor === 'local');
  const nextAnniversaryEntry = anniversaries.reduce<(typeof anniversaries)[number] | undefined>(
    (next, entry) => !next || entry.days < next.days ? entry : next, undefined);
  const selectedMood = moodsFor(moodDate).find(({ actor }) => actor === journal.snapshot?.actor || actor === 'local');
  const dateLabel = `${now.getMonth() + 1}月${now.getDate()}日`;
  const ordered = [...new Set([...(appearance?.order ?? []), ...moduleOrder])].filter((key) => !appearance?.hidden?.includes(key));
  const standardLayout = moduleOrder.every((key, index) => key === ordered[index]);
  const coverStyle = appearance?.cover ?? 'photo';
  const showCover = coverStyle === 'photo';

  function edit(target: Target, item?: JournalItem) {
    setError('');
    setEditor({ target, item });
    setValues(item ?? { on: target === 'mood' ? moodDate : localDate(now), time: '00:00', calendar: 'solar' });
  }
  function patch(value: JournalValue) { setValues((current) => ({ ...current, ...value })); }

  async function save(remove = false) {
    if (!editor) return;
    const { target, item } = editor;
    setError('');
    if (!remove && ((target === 'anniversary' && !values.title?.trim()) ||
      (target === 'mood' && !values.title) ||
      (target === 'relationship' && (!values.on || values.on > localDate(now))) ||
      (target === 'anniversary' && (values.calendar === 'lunar'
        ? !values.month || values.month < 1 || values.month > 12 || !values.day || values.day < 1 || values.day > 30 : !values.on)))) {
      setError('请检查名称和日期。');
      return;
    }
    setBusy(true);
    try {
      await journal.save(target, values, { shared: item ? isFamily(item) : paired, item, remove });
      setEditor(undefined);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '未能保存。');
    } finally { setBusy(false); }
  }

  const modules = {
    anniversary: <View className="journal-panel journal-milestones" key="anniversary">
      <View className="journal-section-head"><Text className="journal-heading" ariaRole="heading">纪念日</Text>
        <ButtonBase variant="link" onClick={() => edit('anniversary')}>添加</ButtonBase></View>
      {anniversaries.length ? [nextAnniversaryEntry!, ...anniversaries.filter((entry) => entry !== nextAnniversaryEntry)].map(({ item, next, days }, index) => (
        <View className={`journal-countdown${index === 0 ? ' journal-countdown--next' : ''}`} key={item.id}>
          <ButtonBase variant="row" onClick={() => edit('anniversary', item)}>
            <View><Text className="journal-row-name">{item.title}</Text>
              <Text className="journal-meta">{item.calendar === 'lunar' ? `农历${item.leap ? '闰' : ''}${item.month}月${item.day}日` : next}{item.pinned ? ' · 已置顶' : ''}</Text></View>
            <Text className="journal-count">{days ? `${days} 天` : '今天'}</Text>
          </ButtonBase>
        </View>
      )) : <Text className="journal-meta">还没有纪念日</Text>}
    </View>,
    mood: <View className="journal-panel journal-mood" key="mood">
      <View className="journal-section-head"><View><Text className="journal-heading" ariaRole="heading">今日心情</Text>
        <Text className="journal-meta">{todayMood?.title ?? dateLabel}</Text></View>
        <ButtonBase variant="outline" onClick={() => edit('mood', selectedMood)}>{selectedMood ? '改心情' : '记心情'}</ButtonBase></View>
      <View className="journal-month-controls">
        <ButtonBase label="上个月" variant="ghost" onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}>上月</ButtonBase>
        <Text className="journal-month">{visibleMonth.getFullYear()} 年 {visibleMonth.getMonth() + 1} 月</Text>
        <ButtonBase label="下个月" variant="ghost" onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}>下月</ButtonBase>
      </View>
      <View className="journal-calendar">
        {['一', '二', '三', '四', '五', '六', '日'].map((name) => <Text key={name} className="journal-meta">{name}</Text>)}
        {monthDays(visibleMonth.getFullYear(), visibleMonth.getMonth()).map((on, index) => {
          const entries = on ? moodsFor(on) : [];
          return on ? <ButtonBase key={on} variant={on === moodDate ? 'solid' : 'ghost'}
            label={`${on}${entries.length ? `，${entries.map(({ title }) => title).join('、')}` : ''}`}
            pressed={on === moodDate} onClick={() => setMoodDate(on)}>
            <Text>{Number(on.slice(-2))}{entries.length ? '·' : ''}</Text>
          </ButtonBase> : <View key={`empty-${index}`} />;
        })}
      </View>
      {moodsFor(moodDate).map((item) => <Text className="journal-meta" key={item.id}>
        {journal.snapshot?.names?.[item.actor] ?? (item.actor === 'local' || item.actor === journal.snapshot?.actor ? '我' : '家人')} · {item.title}{item.body ? ` · ${item.body}` : ''}
      </Text>)}
    </View>,
    feed: <View className="journal-panel journal-feed" key="feed">
      <View className="journal-section-head"><Text className="journal-heading" ariaRole="heading">最近动态</Text></View>
      {feed.length ? feed.slice(0, 8).map((event) => <ButtonBase key={event.id} variant="row" onClick={event.open}>
        <View><Text className="journal-row-name">{event.title}</Text><Text className="journal-meta">{event.detail}</Text></View>
        <Text className="journal-meta">{event.at.slice(5, 10)}</Text>
      </ButtonBase>) : <Text className="journal-meta">共享日记、家务和足迹会在这里更新。</Text>}
    </View>,
    idea: <View className="journal-panel journal-idea" key="idea">
      <View className="journal-section-head"><Text className="journal-heading" ariaRole="heading">一起做点什么</Text>
        <ButtonBase variant="link" onClick={idea}>看看今天的推荐</ButtonBase></View>
    </View>,
  };
  return <>
    <View className={`journal-relation journal-relation--${coverStyle}${showCover ? ' journal-relation--with-photo' : ''}`}>
      <View className="journal-relation-copy">
        <Text className="journal-relation-title" ariaRole="heading">在一起的日子</Text>
        {relationship?.on ? <Text className="journal-relation-time">
          {togetherText(relationship.on, relationship.time ?? '', now, mode === '年月日' ? 'calendar' : mode === '实时计时' ? 'live' : 'day')}
        </Text> : null}
        <ButtonBase variant={relationship?.on ? 'link' : 'solid'}
          onClick={() => edit('relationship', paired && relationship && !isFamily(relationship) ? undefined : relationship)}>
          {relationship?.on ? `始于 ${relationship.on}` : '设置开始日期'}
        </ButtonBase>
      </View>
      {showCover ? <View className="journal-relation-art">
        <Image className="journal-relation-photo" src={cover} mode="aspectFill" ariaHidden />
      </View> : null}
    </View>
    {relationship?.on ? <View className="journal-relation-modes">
      <Choices values={modes} value={mode} onChange={setMode} />
    </View> : null}
    <View className={`journal-modules${standardLayout ? ' journal-modules--standard' : ''}`}>
      {ordered.map((module) => modules[module])}
    </View>
    <BottomSheet title={editor?.target === 'relationship' ? '在一起的日子' : editor?.target === 'mood' ? '今日心情' : '纪念日'}
      open={Boolean(editor)} onOpenChange={(open) => { if (!open && !busy) setEditor(undefined); }}
      footer={editor ? <ButtonBase variant="solid" disabled={busy} onClick={() => { void save(); }}>保存</ButtonBase> : null}>
      {editor && <View className="together-sheet-body">
        {editor.target === 'relationship' ? <>
          <DateField label="开始日期" value={values.on ?? ''} onChange={(on) => patch({ on })} />
          <DateField label="时间" type="time" value={values.time ?? ''} onChange={(time) => patch({ time })} />
        </> : editor.target === 'mood' ? <>
          <Choices values={moods} value={values.title} onChange={(title) => patch({ title })} />
          <Field label="一句备注（选填）" value={values.body ?? ''} max={140} onChange={(body) => patch({ body })} />
          <Text className="journal-meta">{paired ? '家庭成员可以查看这条心情。' : '保存在个人记录。'}</Text>
        </> : <>
          <Field label="纪念什么" value={values.title ?? ''} onChange={(title) => patch({ title })} />
          <Choices values={['公历', '农历']} value={values.calendar === 'lunar' ? '农历' : '公历'}
            onChange={(value) => patch({ calendar: value === '农历' ? 'lunar' : 'solar' })} />
          {values.calendar === 'lunar' ? <View className="journal-pair">
            <Field label="农历月（1–12）" value={String(values.month ?? '')} max={2} onChange={(value) => patch({ month: Number(value) || undefined })} />
            <Field label="农历日（1–30）" value={String(values.day ?? '')} max={2} onChange={(value) => patch({ day: Number(value) || undefined })} />
            <ButtonBase pressed={Boolean(values.leap)} onClick={() => patch({ leap: !values.leap })}>{values.leap ? '闰月' : '常规月份'}</ButtonBase>
          </View> : <DateField label="纪念日期" value={values.on ?? ''} onChange={(on) => patch({ on })} />}
          <View className="together-actions"><ButtonBase pressed={Boolean(values.pinned)} onClick={() => patch({ pinned: !values.pinned })}>
            {values.pinned ? '取消置顶' : '置顶'}
          </ButtonBase>
            {editor.item ? <ButtonBase variant="link" onClick={() => { void save(true); }}>移除纪念日</ButtonBase> : null}
          </View>
        </>}
        {error ? <Text className="journal-error" ariaRole="status">{error}</Text> : null}
      </View>}
    </BottomSheet>
  </>;
}
