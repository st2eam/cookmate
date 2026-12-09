import { Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import { householdMutation, type Snapshot } from '../../features/together/household';
import { useJournal, type JournalItem, type JournalValue } from '../../features/journal/model';
import { Choices, Field } from '../journal/Fields';

const labels = { available: '待使用', requested: '待兑现', fulfilled: '已兑现', expired: '已过期' };
export default function Rewards({ snapshot, view, focusId }: { snapshot?: Snapshot; view: 'rewards' | 'coupons'; focusId?: string }) {
  const journal = useJournal(snapshot);
  const [editor, setEditor] = useState<{ item?: JournalItem }>();
  const [draft, setDraft] = useState<JournalValue>({});
  const [ledger, setLedger] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const actor = snapshot?.actor;
  const wallet = journal.items.find((item) => item.kind === 'wallet' && item.actor === actor);
  const rewardList = journal.items.filter((item) => item.kind === 'reward');
  const coupons = journal.items.filter((item) => item.kind === 'coupon' && (item.actor === actor || item.fulfiller === actor))
    .sort((a, b) => Number(b.id === focusId) - Number(a.id === focusId));
  const entries = journal.items.filter((item) => item.kind === 'ledger' && item.actor === actor)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const members = snapshot?.members ?? [];
  const name = (id?: string) => id === actor ? '我' : snapshot?.names?.[id ?? ''] ? `对方 · ${snapshot.names[id!]}` : '家人';
  const patch = (value: JournalValue) => setDraft((current) => ({ ...current, ...value }));
  function start(item?: JournalItem) {
    setDraft(item ?? { points: 10, fulfiller: members.find((member) => member !== actor) });
    setEditor({ item }); setMessage('');
  }
  async function perform(fn: () => Promise<void>) {
    setBusy(true); setMessage('');
    try { await fn(); await journal.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : '这次操作没能完成。'); }
    finally { setBusy(false); }
  }
  if (!snapshot?.homeId) return <View className="journal-empty">
    <Text className="journal-heading">{view === 'rewards' ? '心愿商店' : '券包'}</Text>
    <Text className="journal-meta">配对后，对方确认的家务可以赚取积分。用积分兑换你们一起设置的小心愿。</Text>
    <ButtonBase variant="outline" onClick={() => { void Taro.switchTab({ url: '/pages/profile/index' }); }}>去「我的」设置家庭</ButtonBase>
  </View>;
  return <View className="journal-stack">
    <View className="journal-section-head">
      <View><Text className="journal-heading" ariaRole="heading">{view === 'rewards' ? '心愿商店' : '券包'}</Text>
        <ButtonBase variant="link" onClick={() => setLedger(true)}>{wallet?.balance ?? 0} 积分 · 查看账本</ButtonBase>
      </View>
      {view === 'rewards' ? <ButtonBase variant="solid" disabled={members.length < 2} onClick={() => start()}>添加心愿</ButtonBase> : null}
    </View>
    {view === 'rewards' ? rewardList.map((item) => <View key={item.id} className="journal-panel">
      <View className="journal-section-head"><Text className="journal-row-name">{item.title}</Text><Text className="journal-count">{item.points} 积分</Text></View>
      <Text className="journal-meta">履行人 · {name(item.fulfiller)}</Text>
      {item.body ? <Text className="journal-body">{item.body}</Text> : null}
      <View className="together-actions">
        <ButtonBase variant="solid" disabled={busy || (wallet?.balance ?? 0) < (item.points ?? Infinity)} onClick={() => {
          void Taro.showModal({ title: '兑换这个心愿？', content: `将扣除 ${item.points} 积分。` }).then(({ confirm }) => {
            if (confirm) void perform(async () => { await householdMutation({ action: 'journal.reward.redeem', id: item.id }); setMessage('已放入券包'); });
          });
        }}>兑换</ButtonBase>
        {item.actor === actor ? <ButtonBase variant="link" onClick={() => start(item)}>编辑心愿</ButtonBase> : null}
      </View>
    </View>) : coupons.map((item) => <View key={item.id} className={`journal-panel${focusId === item.id ? ' journal-highlight' : ''}`}>
      <View className="journal-section-head"><Text className="journal-row-name">{item.title}</Text>
        <Text className="journal-count">{item.status ? labels[item.status] : ''}</Text></View>
      <Text className="journal-meta">持有人 · {name(item.actor)}　履行人 · {name(item.fulfiller)}
        {item.expires ? `　${new Date(item.expires).toLocaleDateString('zh-CN')} 到期` : ''}</Text>
      <View className="together-actions">
        {item.status === 'available' && item.actor === actor ? <ButtonBase variant="solid" disabled={busy}
          onClick={() => { void perform(async () => { await householdMutation({ action: 'journal.coupon.change', id: item.id, version: item.version, change: 'request' }); }); }}>申请兑现</ButtonBase> : null}
        {item.status === 'requested' && item.fulfiller === actor ? <>
          <ButtonBase variant="solid" disabled={busy} onClick={() => { void perform(async () => {
            await householdMutation({ action: 'journal.coupon.change', id: item.id, version: item.version, change: 'fulfill' });
          }); }}>确认兑现</ButtonBase>
          <ButtonBase disabled={busy} onClick={() => { void perform(async () => {
            await householdMutation({ action: 'journal.coupon.change', id: item.id, version: item.version, change: 'defer' });
          }); }}>暂缓退回</ButtonBase>
        </> : null}
      </View>
    </View>)}
    {!(view === 'rewards' ? rewardList.length : coupons.length) ? <Text className="journal-meta">
      {view === 'rewards' ? '添加一个你们愿意替彼此实现的小心愿。' : '兑换的心愿券和待兑现的请求会出现在这里。'}
    </Text> : null}
    {message && !editor ? <Text className="journal-meta" ariaRole="status">{message}</Text> : null}
    <BottomSheet title={ledger ? '积分账本' : editor?.item ? '编辑心愿' : '添加心愿'} open={ledger || Boolean(editor)}
      onOpenChange={(open) => { if (!open && !busy) { setLedger(false); setEditor(undefined); } }}
      footer={editor ? <ButtonBase variant="solid" disabled={busy} onClick={() => { void perform(async () => {
        if (!draft.title?.trim() || !Number.isInteger(draft.points) || (draft.points ?? 0) < 1 || (draft.points ?? 0) > 10000 || !draft.fulfiller) {
          throw new Error('请填写心愿名称、积分和履行人。');
        }
        await journal.save('reward', draft, { item: editor.item, shared: true });
        setEditor(undefined);
      }); }}>保存心愿</ButtonBase> : null}>
      {ledger ? <View className="journal-stack">{entries.length ? entries.map((entry) => <View key={entry.id} className="home-row">
        <View><Text>{entry.reason}</Text><Text className="journal-meta">{entry.createdAt.slice(0, 10)}</Text></View>
        <Text className="journal-count">{(entry.amount ?? 0) > 0 ? '+' : ''}{entry.amount}</Text>
      </View>) : <Text className="journal-meta">已确认的家务积分和兑换收支会记在这里。</Text>}</View> : editor ?
        <View className="together-sheet-body">
          <Field label="心愿名称" value={draft.title ?? ''} onChange={(title) => patch({ title })} />
          <Field label="说明（选填）" value={draft.body ?? ''} onChange={(body) => patch({ body })} />
          <Field label="兑换积分" value={String(draft.points ?? '')} onChange={(points) => patch({ points: Number(points) || undefined })} />
          <Text>履行人</Text>
          <Choices values={members.map(name)} value={name(draft.fulfiller)} onChange={(label) =>
            patch({ fulfiller: members.find((member) => name(member) === label) })} />
          {message ? <Text className="journal-error" ariaRole="status">{message}</Text> : null}
        </View> : null}
    </BottomSheet>
  </View>;
}
