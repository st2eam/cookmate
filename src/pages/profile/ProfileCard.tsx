import Taro from '@tarojs/taro';
import { Image, Text, View } from '@tarojs/components';
import { useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import { localJournal, writeLocalJournal, rememberTheme, usePhotoUrls, moduleOrder, type Journal, type JournalValue, type ModuleKey } from '../../features/journal/model';
import { DateField, Field, Photos, Choices } from '../journal/Fields';

const modules: Record<ModuleKey, string> = { anniversary: '纪念日', mood: '今日心情', feed: '最近动态', idea: '活动推荐' };
const palette = { 松绿: 'forest', 胭脂: 'rose', 墨蓝: 'ink' } as const;
const covers = { 相片: 'photo', 暖纸: 'linen', 深绿: 'forest' } as const;

export default function ProfileCard({ journal }: { journal: Journal }) {
  const { snapshot } = journal;
  const profile = journal.items.find((item) => item.kind === 'profile');
  const design = journal.items.find((item) => item.kind === 'appearance');
  const points = journal.items.find((item) => item.kind === 'wallet' && item.actor === snapshot?.actor)?.balance ?? 0;
  const url = usePhotoUrls([...(profile ? [profile] : []), ...(design ? [design] : [])]);
  const [editor, setEditor] = useState<'profile' | 'appearance'>();
  const [draft, setDraft] = useState<JournalValue>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [migration, setMigration] = useState('');
  const localEntries = journal.items.filter((row) => row.scope === 'local' && ['diary', 'footprint'].includes(row.kind));
  const order = [...new Set([...(draft.order ?? []), ...moduleOrder])];
  function start(value: 'profile' | 'appearance') {
    setError('');
    setEditor(value);
    setDraft(value === 'profile' ? profile ?? {} : design ?? { theme: 'forest', cover: 'photo', order: [...moduleOrder], hidden: [] });
  }
  function patch(value: JournalValue) { setDraft((current) => ({ ...current, ...value })); }
  function move(index: number, change: number) {
    const next = order.slice();
    const target = index + change;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    patch({ order: next });
  }
  async function save() {
    if (!editor) return;
    if (editor === 'profile' && !draft.title?.trim()) { setError('请输入昵称。'); return; }
    setSaving(true);
    try {
      const previous = editor === 'profile' ? profile : design;
      await journal.save(editor, draft, { item: snapshot?.actor && previous?.scope === 'local' ? undefined : previous });
      if (editor === 'appearance') rememberTheme(draft.theme);
      setEditor(undefined);
    } catch (failure) { setError(failure instanceof Error ? failure.message : '资料暂时未保存。'); }
    finally { setSaving(false); }
  }
  async function migrate() {
    const confirmed = await Taro.showModal({
      title: '同步本机日记和足迹？',
      content: '这些内容会放入个人空间，仅你本人可在两端查看。',
    });
    if (!confirmed.confirm) return;
    setSaving(true);
    try {
      const ids = new Map<string, string>();
      const ordered = localEntries.slice().sort((a, b) => Number(b.kind === 'footprint') - Number(a.kind === 'footprint'));
      for (const item of ordered) {
        const linked = item.placeId ? ids.get(item.placeId) ?? item.placeId : '';
        const synced = await journal.save(item.kind, { ...item, placeId: linked }, { op: `personal:${item.id}` });
        ids.set(item.id, synced.id);
      }
      const versions = new Map(ordered.map(({ id, version }) => [id, version]));
      writeLocalJournal(localJournal().filter((item) => versions.get(item.id) !== item.version));
      setMigration('已同步到私密空间。');
    } catch (reason) {
      setMigration(reason instanceof Error ? reason.message : '同步没有完成，可以重试。');
    } finally { setSaving(false); }
  }
  const avatar = profile?.photos?.[0] ? url(profile.photos[0]) : undefined;
  return <>
    <View className="profile-items" ariaRole="list">
      <View className="profile-item profile-lead" ariaRole="listitem">
        <View className="profile-identity">
          {avatar ? <Image className="profile-avatar" src={avatar} mode="aspectFill" ariaLabel="我的头像" /> :
            <View className="profile-avatar profile-initial" ariaHidden>{profile?.title?.slice(0, 1) ?? '我'}</View>}
          <View className="profile-identity__copy"><Text className="journal-heading" ariaRole="heading">{profile?.title ?? snapshot?.names?.[snapshot.actor] ?? '我的资料'}</Text>
            <Text className="journal-meta">{profile?.on ? `生日 ${profile.on} · ` : ''}{points} 积分</Text></View>
        </View>
        <ButtonBase variant="solid" onClick={() => start('profile')}>编辑资料</ButtonBase>
      </View>
      <View className="profile-item" ariaRole="listitem">
        <View className="journal-section-head"><View><Text className="journal-heading">装扮</Text>
          <Text className="journal-meta">主题色、纪念日封面和首页布局</Text></View>
          <ButtonBase variant="outline" onClick={() => start('appearance')}>调整</ButtonBase></View>
      </View>
      {snapshot?.actor && localEntries.length ? <View className="profile-item home-section" ariaRole="listitem">
        <Text className="journal-heading">本机日记与足迹</Text>
        <Text className="journal-meta">{localEntries.length} 条可同步到个人空间。</Text>
        <ButtonBase disabled={saving} onClick={() => { void migrate(); }}>同步为私密记录</ButtonBase>
      </View> : null}
    </View>
    {migration ? <Text className="journal-meta" ariaRole="status">{migration}</Text> : null}
    <BottomSheet title={editor === 'profile' ? '编辑资料' : '装扮'} open={Boolean(editor)}
      onOpenChange={(open) => { if (!open && !saving) setEditor(undefined); }}
      footer={editor ? <ButtonBase variant="solid" disabled={saving} onClick={() => { void save(); }}>保存</ButtonBase> : null}>
      {editor === 'profile' ? <View className="together-sheet-body">
        <Field label="昵称" value={draft.title ?? ''} max={24} onChange={(title) => patch({ title })} />
        <DateField label="生日（选填）" value={draft.on ?? ''} onChange={(on) => patch({ on })} />
        <Photos photos={draft.photos ?? []} max={1} getUrl={url} onChange={(photos) => patch({ photos })} />
      </View> : editor === 'appearance' ? <View className="together-sheet-body">
        <Text>主题色</Text>
        <Choices values={Object.keys(palette)} value={Object.keys(palette).find((name) => palette[name as keyof typeof palette] === draft.theme)}
          onChange={(name) => patch({ theme: palette[name as keyof typeof palette] })} />
        <Text>封面样式</Text>
        <Choices values={Object.keys(covers)} value={Object.keys(covers).find((name) => covers[name as keyof typeof covers] === draft.cover)}
          onChange={(name) => patch({ cover: covers[name as keyof typeof covers] })} />
        {draft.cover === 'photo' ? <Photos photos={draft.photos ?? []} max={1} getUrl={url} onChange={(photos) => patch({ photos })} /> : null}
        <Text>首页顺序</Text>
        {order.map((key, index) => <View key={key} className="profile-module">
          <Text>{modules[key]}</Text>
          <View className="together-actions">
            <ButtonBase variant="ghost" label={`将${modules[key]}上移`} disabled={index === 0} onClick={() => move(index, -1)}>上移</ButtonBase>
            <ButtonBase variant="ghost" label={`将${modules[key]}下移`} disabled={index === order.length - 1} onClick={() => move(index, 1)}>下移</ButtonBase>
            <ButtonBase pressed={!draft.hidden?.includes(key)} variant="link" onClick={() => {
              const hidden = draft.hidden ?? [];
              patch({ hidden: hidden.includes(key) ? hidden.filter((item) => item !== key) : [...hidden, key] });
            }}>{draft.hidden?.includes(key) ? '显示' : '隐藏'}</ButtonBase>
          </View>
        </View>)}
      </View> : null}
      {error ? <Text className="journal-error" ariaRole="status">{error}</Text> : null}
    </BottomSheet>
  </>;
}
