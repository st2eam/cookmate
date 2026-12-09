import { Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, useState } from 'react';
import Tabs from '../../components/beui/Tabs';
import { isFamily, rememberTheme, useJournal, useStudioTheme } from '../../features/journal/model';
import { useHousehold } from '../../features/together/household';
import { todayRoute } from '../../features/together/activities';
import { openHomeSection } from '../../features/together/sections';
import Anniversaries from './Anniversaries';
import Diary from './Diary';
import Footprints from './Footprints';
import ButtonBase from '../../components/beui/ButtonBase';
import '../together.css';

const tabs = [{ id: 'anniversary', name: '纪念日' }, { id: 'diary', name: '日记' }, { id: 'map', name: '地图' }];

export default function JournalPage() {
  const [tab, setTab] = useState('anniversary');
  const [diaryId, setDiaryId] = useState('');
  const [placeId, setPlaceId] = useState('');
  const { snapshot } = useHousehold();
  const journal = useJournal(snapshot);
  const appearance = journal.items.find((item) => item.kind === 'appearance');
  const theme = useStudioTheme();
  useEffect(() => rememberTheme(appearance?.theme), [appearance?.theme]);

  function showPlace(id: string) { setPlaceId(id); setTab('map'); }
  const journalFeed = journal.items.filter((item) => isFamily(item) &&
    ['diary', 'comment', 'footprint', 'coupon'].includes(item.kind) &&
    (item.kind !== 'comment' || journal.items.some(({ id }) => id === item.parentId))).map((item) => ({
    id: item.id, at: item.updatedAt || item.createdAt, detail: item.title || item.body || '',
    title: `${snapshot?.names?.[item.actor] ?? '家人'}${({ diary: '写了日记', comment: '写了评论', footprint: '记录了足迹', coupon: '更新了心愿券' })[item.kind as 'diary' | 'comment' | 'footprint' | 'coupon']}`,
    open: item.kind === 'footprint' ? () => showPlace(item.id) : item.kind === 'coupon'
      ? () => { void openHomeSection('coupons', item.id); } : () => { setDiaryId(item.parentId ?? item.id); setTab('diary'); },
  }));
  const houseFeed = (snapshot?.items ?? []).flatMap((item) => {
    if (item.kind !== 'plan' && item.kind !== 'chore') return [];
    return [{ id: item.id, at: item.changedAt, detail: item.title,
      title: `${snapshot?.names?.[item.actor] ?? '家人'}${item.kind === 'plan' ? '更新了约定' : '打卡了家务'}`,
      open: () => { void openHomeSection(item.kind === 'plan' ? 'plans' : 'chores', item.id); } }];
  });
  const feed = [...journalFeed, ...houseFeed].sort((a, b) => b.at.localeCompare(a.at));

  return <View className={`cookmate-surface studio-shell journal-app journal-theme--${appearance?.theme ?? theme}`}>
    <View className="studio-frame">
      <View className="studio-header"><Text className="studio-title" ariaRole="heading">Cookmate</Text></View>
      <Tabs label="首页视图" items={tabs} value={tab} onChange={(value) => {
        setDiaryId(''); setPlaceId(''); setTab(value);
      }} />
    </View>
    <View className="studio-body">
      {journal.error ? <Text className="journal-meta" ariaRole="status">{journal.error}</Text> : null}
      {tab === 'anniversary' ? <Anniversaries journal={journal} feed={feed} idea={() => { void Taro.navigateTo({ url: todayRoute }); }} /> : null}
      {tab === 'diary' ? <>
        <Diary journal={journal} openPlace={showPlace} externalId={diaryId} />
        <View className="journal-records-link"><ButtonBase variant="link" onClick={() => {
          void Taro.navigateTo({ url: '/pages/records/index' });
        }}>查看完成记录</ButtonBase></View>
      </> : null}
      {tab === 'map' ? <Footprints journal={journal} externalId={placeId} /> : null}
    </View>
  </View>;
}
