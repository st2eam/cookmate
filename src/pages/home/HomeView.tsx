import { useReduceMotion } from '../../components/beui/motion';
import { Input, Picker, Text, View } from '@tarojs/components';
import Taro, { useDidShow, useRouter, useShareAppMessage } from '@tarojs/taro';
import { useCallback, useEffect, useRef, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import Icon from '../../components/beui/Icon';
import { openTaskDraft } from '../../features/together/taskDraft';
import { openCatalog } from '../../features/recipes/navigation';
import {
  homeRoute, householdCall, householdEnabled, startBrowserAuthorization, takeStockIntent, useHousehold, useHouseholdMutation, webRoot,
} from '../../features/together/household';
import { expiryDays, newLocalId, readLocal, stockQuantity, subtractQuantity, updateLocal, upsert,
  type ChoreLog, type ChoreTemplate, type StockBatch } from '../../features/together/local';
import { localDate } from '../../features/together/plans';
import CatalogView from '../catalog/CatalogView';
import TodayView from '../today/TodayView';
import ProfileList from '../profile/ProfileList';
import Rewards from './Rewards';
import { Field } from '../journal/Fields';
import { usePhotoUrls, useStudioTheme, type JournalItem } from '../../features/journal/model';
import { observeHomeSection, takeHomeSection, takeHomeTarget, profileRoute, type HomeSection } from '../../features/together/sections';
import HomeEntries from './HomeEntries';
import '../together.css';
import './index.css';

const weapp = process.env.TARO_ENV === 'weapp';
type Editor = { kind: 'template'; id: string } | { kind: 'review'; item: { id: string; title: string; version: number } } | { kind: 'stock'; id: string; existing: boolean; version?: number } | { kind: 'consume'; batch: StockBatch; version?: number };
type Transfer = { kind: 'template'; item: ChoreTemplate } | { kind: 'chore'; item: ChoreLog } | { kind: 'stock'; item: StockBatch };

function DateField({ label, value, onChange, optional = false }: {
  label: string; value: string; onChange: (value: string) => void; optional?: boolean;
}) {
  return weapp ? <View className="home-field">
    <Text>{label}</Text>
    <Picker mode="date" value={value || localDate()} onChange={(event) => onChange(event.detail.value)}>
      <View className="together-field">{value || '选择日期'}</View>
    </Picker>
    {optional && value ? <ButtonBase variant="link" onClick={() => onChange('')}>清除日期</ButtonBase> : null}
  </View> : <label className="home-field">
    <span>{label}</span>
    <input className="together-field" type="date" value={value} onChange={(event) => onChange(event.currentTarget.value)} />
  </label>;
}

export default function HomeView({ surface = 'home' } = {}) {
  const { params } = useRouter();
  const profile = surface === 'profile';
  const theme = useStudioTheme();
  const reduceMotion = useReduceMotion();
  const [tab, setTab] = useState(() => profile ? 'overview' : params.invite ? 'family' : takeHomeSection() ?? 'overview');
  const navigationFocus = useRef<string>();
  const overview = !profile && tab === 'overview';
  const [focus, setFocus] = useState(() => profile ? undefined : takeHomeTarget());
  const [data, setData] = useState(readLocal);
  const [personal, setPersonal] = useState(false);
  const [editor, setEditor] = useState<Editor>();
  const [title, setTitle] = useState('');
  const [points, setPoints] = useState('5');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [purchasedOn, setPurchasedOn] = useState(localDate);
  const [expiresOn, setExpiresOn] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const [stockConflict, setStockConflict] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [showOlderChores, setShowOlderChores] = useState(false);
  const [authCode, setAuthCode] = useState('');
  const [approvalCode, setApprovalCode] = useState('');
  const [invite, setInvite] = useState(params.invite ?? '');
  const [inviteVisit, setInviteVisit] = useState(0);
  const lastInvite = useRef<string>();
  const [myName, setMyName] = useState('');
  const [shareCode, setShareCode] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const { snapshot, state, refresh } = useHousehold();
  const householdMutation = useHouseholdMutation(snapshot);

  const hasFamily = Boolean(snapshot?.homeId);
  const shared = hasFamily && !personal;
  const sharedItems = snapshot?.items ?? [];
  const templates = shared ? sharedItems.filter((item) => item.kind === 'template') : data.templates;
  const chores: (ChoreLog & { actor?: string; thanked?: boolean; version?: number; awarded?: number; review?: string; photoId?: string })[] = (shared ? sharedItems.filter((item) => item.kind === 'chore') : data.chores)
    .slice().sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  const chorePhoto = usePhotoUrls(chores.filter((item) => item.photoId).map((item) => ({
    scope: 'home:current', photos: [item.photoId!],
  } as JournalItem)));
  const stock: (StockBatch & { version?: number })[] = shared ? sharedItems.filter((item) => item.kind === 'stock') : data.stock;
  const today = localDate();
  const ordered = stock.filter(({ quantity: remaining }) => showArchive || remaining > 0)
    .slice().sort((a, b) => Number(a.quantity === 0) - Number(b.quantity === 0) ||
      (a.expiresOn ?? '9999').localeCompare(b.expiresOn ?? '9999') || a.title.localeCompare(b.title));
  const stockGroups = [
    { name: '快到期', items: ordered.filter((batch) => batch.quantity > 0 && expiryDays(batch, today) >= 0 && expiryDays(batch, today) <= 3) },
    { name: '可用', items: ordered.filter((batch) => batch.quantity > 0 && expiryDays(batch, today) > 3) },
    { name: '已过期', items: ordered.filter((batch) => batch.quantity > 0 && expiryDays(batch, today) < 0) },
    { name: '已用完', items: ordered.filter((batch) => batch.quantity === 0) },
  ];
  const stockId = editor?.kind === 'stock' ? editor.id : editor?.kind === 'consume' ? editor.batch.id : undefined;
  const latestStock = stockConflict ? stock.find(({ id }) => stockId === id) : undefined;
  const transfers: Transfer[] = [
    ...data.templates.map((item): Transfer => ({ kind: 'template', item })),
    ...data.chores.map((item): Transfer => ({ kind: 'chore', item })),
    ...data.stock.map((item): Transfer => ({ kind: 'stock', item })),
  ];

  useEffect(() => {
    if (weapp || !navigationFocus.current) return;
    const id = navigationFocus.current;
    navigationFocus.current = undefined;
    const frame = requestAnimationFrame(() => {
      const group = document.getElementById(id) ?? document.getElementById('home-entry-catalog');
      const control = group?.querySelector<HTMLElement>('[role="button"]');
      control?.focus({ preventScroll: true });
      control?.scrollIntoView({ block: 'nearest' });
    });
    return () => cancelAnimationFrame(frame);
  }, [tab]);

  function showHomeView(view: HomeSection | 'overview') {
    // A same-tab switch can leave an already delivered navigation intent queued for the next page-show.
    takeHomeSection();
    takeHomeTarget();
    takeStockIntent();
    navigationFocus.current = view === 'overview' ? `home-entry-${tab}` : 'home-overview-back';
    setFocus(undefined);
    setEditor(undefined);
    setMessage('');
    setTab(view);
    if (view !== 'overview') {
      Taro.nextTick(() => {
        void Taro.pageScrollTo({ scrollTop: 0, duration: 0 }).catch(() => undefined);
      });
    }
  }

  useEffect(() => {
    if (profile) return;
    return observeHomeSection((section, target) => {
      setTab(section);
      setFocus(target);
      if (section === 'chores' && target) setShowOlderChores(true);
      if (section === 'stock') {
        const name = takeStockIntent();
        if (name) openStock(undefined, name);
      }
    });
  }, [profile]);
  useDidShow(() => {
    setData(readLocal());
    if (profile) return;
    const section = takeHomeSection();
    if (section) setTab(section);
    const target = takeHomeTarget();
    if (target) {
      setFocus(target);
      if (section === 'chores') setShowOlderChores(true);
    }
    const incoming = takeStockIntent();
    if (incoming) {
      setTab('stock');
      openStock(undefined, incoming);
    }
  });
  const receiveInvite = useCallback((incoming: string) => {
    if (!incoming || lastInvite.current === incoming) return;
    lastInvite.current = incoming;
    setInvite(incoming);
    if (profile) setInviteVisit((visit) => visit + 1);
    else setTab('family');
  }, [profile]);
  const readBrowserInvite = useCallback(() => {
    const [path, query] = window.location.hash.slice(1).split('?');
    if (path !== (profile ? profileRoute : homeRoute)) {
      lastInvite.current = undefined;
      return '';
    }
    const incoming = new URLSearchParams(query).get('invite') ?? '';
    if (incoming) receiveInvite(incoming);
    else if (lastInvite.current) {
      lastInvite.current = undefined;
      if (profile) {
        Taro.nextTick(() => { void Taro.pageScrollTo({ scrollTop: 0, duration: 0 }).catch(() => undefined); });
      }
    }
    return incoming;
  }, [profile, receiveInvite]);
  useEffect(() => {
    if ((weapp || !profile) && typeof params.invite === 'string') receiveInvite(params.invite);
  }, [params.invite, profile, receiveInvite]);
  useEffect(() => {
    if (weapp || !profile) return;
    readBrowserInvite();
    window.addEventListener('hashchange', readBrowserInvite);
    return () => window.removeEventListener('hashchange', readBrowserInvite);
  }, [profile, readBrowserInvite]);
  useDidShow(() => {
    const linked = weapp ? params.invite : readBrowserInvite();
    if (profile && !linked) {
      Taro.nextTick(() => { void Taro.pageScrollTo({ scrollTop: 0, duration: 0 }).catch(() => undefined); });
    }
  });
  useShareAppMessage(() => ({
    title: '一起用 Cookmate',
    path: shareCode ? `${profileRoute}?invite=${shareCode}` : homeRoute,
  }));

  function save(change: Parameters<typeof updateLocal>[0]) {
    const next = updateLocal(change);
    if (next) setData(next);
    return Boolean(next);
  }

  async function run(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '操作没完成，请重试。');
      if (stockId && error && typeof error === 'object' && 'code' in error && error.code === 'CONFLICT') setStockConflict(true);
      await refresh();
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function openStock(batch?: StockBatch & { version?: number }, name = '') {
    setMessage('');
    setStockConflict(false);
    setTitle(batch?.title ?? name);
    setQuantity(batch ? String(batch.quantity) : '1');
    setUnit(batch?.unit ?? '');
    setPurchasedOn(batch?.purchasedOn ?? localDate());
    setExpiresOn(batch?.expiresOn ?? '');
    setEditor({ kind: 'stock', id: batch?.id ?? newLocalId(), existing: Boolean(batch), version: batch?.version });
  }

  function createChoreTask(template: ChoreTemplate) {
    void openTaskDraft({ title: template.title, taskSource: 'chore' });
  }

  async function saveEditor() {
    if (!editor) return;
    let result = true;
    if (editor.kind === 'review') {
      const bonus = Number(points || '0');
      if (!Number.isSafeInteger(bonus) || bonus < 0 || bonus > 100) throw new Error('追加奖励分应在 0 到 100 之间。');
      await householdMutation({ action: 'journal.chore.review', id: editor.item.id, version: editor.item.version, bonus });
    } else if (editor.kind === 'template') {
      if (!title.trim()) throw new Error('请输入家务名称。');
      const score = Number(points);
      if (!Number.isSafeInteger(score) || score < 0 || score > 100) throw new Error('基础积分应在 0 到 100 之间。');
      const item = { id: editor.id, title: title.trim(), points: score };
      if (shared) await householdMutation({ action: 'item.add', kind: 'template', item }, item.id);
      else result = save((current) => ({ ...current, templates: upsert(current.templates, item) }));
    } else {
      const value = stockQuantity(quantity);
      if (!Number.isFinite(value)) throw new Error('请输入大于零的数量，最多保留三位小数。');
      if (editor.kind === 'consume') {
        if (value > editor.batch.quantity) throw new Error('使用数量不能超过剩余数量。');
        const remaining = subtractQuantity(editor.batch.quantity, value);
        if (shared) await householdMutation({ action: 'stock.change', id: editor.batch.id, version: editor.version, item: { quantity: remaining } });
        else result = save((current) => {
          const latest = current.stock.find(({ id }) => id === editor.batch.id);
          if (!latest || value > latest.quantity) throw new Error('剩余数量有变化，请重新选择。');
          return { ...current, stock: upsert(current.stock, { ...latest, quantity: subtractQuantity(latest.quantity, value) }) };
        });
      } else {
        if (!title.trim() || !unit.trim() || !purchasedOn) throw new Error('请填写名称、单位和购买日期。');
        if (purchasedOn > localDate() || (expiresOn && expiresOn < purchasedOn)) throw new Error('请检查购买日期和到期日。');
        const item: StockBatch = { id: editor.id, title: title.trim(), quantity: value, unit: unit.trim(),
          purchasedOn, expiresOn: expiresOn || undefined };
        if (shared) {
          await householdMutation(editor.existing
            ? { action: 'stock.change', id: editor.id, version: editor.version, item: { ...item, expiresOn } }
            : { action: 'item.add', kind: 'stock', item }, editor.existing ? undefined : item.id);
        } else result = save((current) => ({ ...current, stock: upsert(current.stock, item) }));
      }
    }
    if (!result) return;
    setEditor(undefined);
    if (shared) await refresh();
    setMessage('已保存');
  }

  async function transfer() {
    for (const { kind, item } of transfers.filter((row) => selected.includes(`${row.kind}:${row.item.id}`))) {
      const key = `${kind}:${item.id}`;
      const moved = await householdMutation<{ id: string }>({ action: 'item.add', kind, item }, `move-${kind}-${item.id}`);
      const field = { template: 'templates', chore: 'chores', stock: 'stock' }[kind] as 'templates' | 'chores' | 'stock';
      if (!save((current) => ({
        ...current,
        [field]: current[field].filter(({ id }) => id !== item.id),
        plans: kind === 'chore' ? current.plans.map((plan) => plan.id === `chore:${item.id}`
          ? { ...plan, id: `chore:${moved.id}` } : plan) : current.plans,
      }))) {
        throw new Error('已共享，但本机未能更新。可以安全重试。');
      }
      setSelected((current) => current.filter((id) => id !== key));
    }
    await refresh();
    setMessage('已移入家庭');
  }

  const familyItemClass = profile ? 'home-section profile-item' : 'home-section';
  const familyItemRole = profile ? 'listitem' : undefined;
  const familyContent = (profile || tab === 'family') ? <View className={profile ? 'profile-items' : householdEnabled ? 'home-stack home-family' : undefined}
    ariaRole={profile ? 'list' : undefined}>
    {profile && state === 'offline' ? <View className="profile-item together-actions" ariaRole="listitem">
      <Text className="together-muted" ariaRole="status">目前无法同步家庭。</Text>
      <ButtonBase variant="link" onClick={() => { void refresh(); }}>重试同步</ButtonBase>
    </View> : null}
    {!householdEnabled ? <View className={familyItemClass} ariaRole={familyItemRole}>
        <Text className="home-subtitle" ariaRole="heading">家庭共享待启用</Text>
        <Text className="together-muted">可以先在这台设备上使用家务和库存。</Text>
      </View> : null}
      {householdEnabled ? <>
        <View className={familyItemClass} ariaRole={familyItemRole}>
          <Text className="home-subtitle" ariaRole="heading">网页授权</Text>
          {weapp ? <>
            <Input className="together-field" ariaLabel="八位授权码" type="number" maxlength={8} placeholder="输入网页上的八位授权码"
              value={approvalCode} onInput={(event) => setApprovalCode(event.detail.value)} />
            <View className="together-actions">
              <ButtonBase disabled={busy || !/^\d{8}$/.test(approvalCode)} onClick={() => { void run(async () => {
                const confirm = await Taro.showModal({ title: '授权这个浏览器？', content: '浏览器可访问并修改你们的共享家庭数据。' });
                if (!confirm.confirm) return;
                const reply = await householdCall<{ approved: boolean; limited?: boolean }>({ action: 'login.approve', code: approvalCode });
                if (!reply.approved) throw new Error(reply.limited ? '尝试过多，请稍后重试。' : '授权码已失效，请在网页重新生成。');
                setApprovalCode(''); setMessage('网页已授权');
              }); }}>确认授权</ButtonBase>
              <ButtonBase variant="ghost" disabled={busy} onClick={() => { void run(async () => {
                await householdCall({ action: 'login.revoke' });
                setMessage('网页授权已撤销');
              }); }}>撤销网页授权</ButtonBase>
            </View>
          </> : snapshot ? <View className="together-actions">
            <Text className="together-muted">此网页已授权</Text>
            <ButtonBase variant="link" disabled={busy} onClick={() => { void run(async () => {
              await householdCall({ action: 'login.revoke' }); await refresh();
            }); }}>退出网页</ButtonBase>
          </View> : <>
            {authCode ? <><Text className="home-code">{authCode}</Text>
              <Text className="together-muted">在小程序进入「我的 → 家庭」，输入上方数字。授权码五分钟内有效。</Text></> :
              <Text className="together-muted">用 Cookmate 小程序授权后，就能在网页访问同一份家庭数据。</Text>}
            <View className="together-actions">
              <ButtonBase disabled={busy} onClick={() => { void run(async () => {
                const result = await startBrowserAuthorization();
                setAuthCode(result.code ?? '');
                await refresh();
              }); }}>{authCode ? '重新检查授权码' : '生成授权码'}</ButtonBase>
              {authCode ? <ButtonBase variant="link" onClick={() => { void refresh(); }}>我已授权</ButtonBase> : null}
            </View>
          </>}
        </View>
        {snapshot ? <View className={familyItemClass} ariaRole={familyItemRole}>
          <Text className="home-subtitle" ariaRole="heading">家庭成员</Text>
          {hasFamily ? <>
            <Text className="together-muted">{Object.values(snapshot.names ?? {}).join(' · ')}</Text>
            {snapshot.members?.length === 1 ? <View className="together-actions">
              <ButtonBase disabled={busy || state !== 'ready'} onClick={() => { void run(async () => {
                const result = await householdMutation<{ code: string }>({ action: 'home.invite' });
                setShareCode(result.code);
              }); }}>生成家庭邀请</ButtonBase>
              {shareCode ? <>
                {weapp ? <ButtonBase openType="share" onClick={() => {}}>发微信邀请</ButtonBase> : null}
                <ButtonBase onClick={() => { void Taro.setClipboardData({ data: `${webRoot}#${profileRoute}?invite=${shareCode}` }); }}>复制邀请链接</ButtonBase>
                <ButtonBase variant="link" onClick={() => { void Taro.setClipboardData({ data: shareCode }); }}>复制邀请码</ButtonBase>
              </> : null}
            </View> : null}
            <ButtonBase variant="link" disabled={busy || state !== 'ready'} onClick={() => { void run(async () => {
              const result = await Taro.showModal({ title: '退出家庭？', content: '退出后将失去对当前共享数据的访问。' });
              if (!result.confirm) return;
              await householdMutation({ action: 'home.leave' });
              setShareCode(''); await refresh();
            }); }}>退出家庭</ButtonBase>
          </> : <>
            <Input className="together-field" ariaLabel="家里怎么称呼你" maxlength={24} placeholder="家里怎么称呼你"
              value={myName} onInput={(event) => setMyName(event.detail.value)} />
            <Input className="together-field" ariaLabel="家庭邀请码" maxlength={48} placeholder="有邀请？粘贴邀请码"
              value={invite} onInput={(event) => setInvite(event.detail.value)} />
            <View className="together-actions">
              <ButtonBase variant="solid" disabled={busy || state !== 'ready'} onClick={() => { void run(async () => {
                await householdMutation(invite.trim() ? { action: 'home.join', code: invite.trim(), name: myName }
                  : { action: 'home.create', name: myName });
                setInvite(''); await refresh();
              }); }}>{invite.trim() ? '接受邀请' : '建立家庭'}</ButtonBase>
            </View>
          </>}
        </View> : null}
        {hasFamily && transfers.length ? <View className={familyItemClass} ariaRole={familyItemRole}>
          <Text className="home-subtitle" ariaRole="heading">从本机移入家庭</Text>
          {transfers.map(({ kind, item }) => {
            const key = `${kind}:${item.id}`;
            const chosen = selected.includes(key);
            return <ButtonBase key={key} variant="row" pressed={chosen} disabled={busy} onClick={() => setSelected((current) =>
              chosen ? current.filter((id) => id !== key) : [...current, key])}>
              <Text>{item.title}</Text><Text className="together-muted">{chosen ? '已选' : { template: '家务模板', chore: '打卡', stock: '库存' }[kind]}</Text>
            </ButtonBase>;
          })}
          <ButtonBase variant="solid" disabled={busy || !selected.length || state !== 'ready'} onClick={() => { void run(transfer); }}>移入选中条目</ButtonBase>
        </View> : null}
      </> : null}
    {profile && message ? <View className="profile-item" ariaRole="listitem">
      <Text className="together-muted" ariaRole="status">{message}</Text>
    </View> : null}
  </View> : null;

  const shellClass = `cookmate-surface${reduceMotion ? ' cookmate-reduce-motion' : ''} together-surface studio-shell journal-theme--${theme}`;
  if (profile) return <View className={`${shellClass} studio-shell--profile`}>
    <View className="studio-frame">
      <View className="studio-header"><Text className="studio-title" ariaRole="heading">我的</Text></View>
    </View>
    <ProfileList snapshot={snapshot} inviteVisit={inviteVisit}>{familyContent}</ProfileList>
  </View>;

  return <View className={`${shellClass} studio-shell--home${tab === 'catalog' ? ' studio-shell--catalog' : ''}`}>
    <View className={`studio-frame${overview ? '' : ' home-section-frame'}`}>
      {overview ? (
        <View className="studio-header">
          <Text className="studio-title" ariaRole="heading">家</Text>
        </View>
      ) : (
        <View className="home-section-nav">
          <View id="home-overview-back">
            <ButtonBase variant="ghost" onClick={() => showHomeView('overview')}>
              <Icon name="chevron-left" size={16} />
              <Text>返回家</Text>
            </ButtonBase>
          </View>
          {tab === 'catalog' ? <Text ariaRole="heading" className="home-section-nav__title">今天吃什么</Text> : null}
        </View>
      )}
    </View>
    {overview ? <HomeEntries onOpen={showHomeView} /> : null}
    {tab === 'catalog' ? <View className="studio-catalog"><CatalogView embedded /></View> : null}
    {tab === 'plans' ? <TodayView embedded focusPlanId={focus} /> : null}
    {!overview && tab !== 'catalog' && tab !== 'plans' ? <View className="studio-body home-content">
      {(tab === 'rewards' || tab === 'coupons') ? <Rewards view={tab} snapshot={snapshot} focusId={focus} /> : null}
      {hasFamily && ['chores', 'stock'].includes(tab) ? <View className="together-actions">
        <ButtonBase variant={!personal ? 'solid' : 'outline'} pressed={!personal} onClick={() => setPersonal(false)}>家庭</ButtonBase>
        <ButtonBase variant={personal ? 'solid' : 'outline'} pressed={personal} onClick={() => setPersonal(true)}>本机</ButtonBase>
      </View> : null}
      {state === 'offline' && (shared || tab === 'family')
        ? <View className="together-actions">
          <Text className="together-muted" ariaRole="status">目前无法同步家庭。</Text>
          <ButtonBase variant="link" onClick={() => { void refresh(); }}>重试同步</ButtonBase>
        </View> : null}
      {tab === 'chores' ? <View className="home-stack">
        <View className="home-section">
        <View className="home-toolbar">
          <Text className="home-subtitle" ariaRole="heading">从家务建待办</Text>
          <ButtonBase variant="solid" onClick={() => { setTitle(''); setMessage(''); setPoints('5'); setEditor({ kind: 'template', id: newLocalId() }); }} disabled={busy || (shared && state !== 'ready')}>添加家务</ButtonBase>
        </View>
        {templates.length ? <View className="home-tiles">{templates.map((template) => <ButtonBase key={template.id}
          disabled={busy || (shared && state !== 'ready')} label={`创建待办：${template.title}`} onClick={() => createChoreTask(template)}>
          {template.title}
        </ButtonBase>)}</View> : <Text className="together-muted">添加常做的家务，之后可直接建待办。</Text>}
        </View>
        <View className="home-section">
        <Text className="home-subtitle" ariaRole="heading">{showOlderChores ? '最近打卡' : '今天的打卡'}</Text>
        {chores.filter((log) => showOlderChores || localDate(new Date(log.completedAt)) === today).map((log) => (
          <View className={`home-row${focus === log.id ? ' journal-highlight' : ''}`} key={log.id}>
            <View><Text>{log.title}</Text><Text className="together-muted">{localDate(new Date(log.completedAt))}
              {log.actor ? ` · ${snapshot?.names?.[log.actor] ?? '家人'}` : ''}
              {log.review === 'confirmed' ? ` · 已确认 +${log.awarded ?? 0} 分` : log.actor ? ' · 待确认' : ''}
              {log.thanked ? ' · 收到感谢' : ''}</Text>
              {log.photoId && chorePhoto(log.photoId) ? <ButtonBase variant="link" onClick={() => {
                const photo = chorePhoto(log.photoId!);
                if (photo) void Taro.previewImage({ current: photo, urls: [photo] });
              }}>查看打卡照</ButtonBase> : null}
            </View>
            {log.actor && log.actor !== snapshot?.actor && log.review !== 'confirmed' && log.version !== undefined ?
              <ButtonBase variant="solid" disabled={busy || state !== 'ready'} onClick={() => {
                setPoints('0'); setMessage(''); setEditor({ kind: 'review', item: { id: log.id, title: log.title, version: log.version! } });
              }}>确认打卡</ButtonBase> : log.actor && log.actor !== snapshot?.actor ? (
              <ButtonBase variant="link" disabled={busy || state !== 'ready' || log.thanked} onClick={() => {
                void run(async () => { await householdMutation({ action: 'chore.thanks', id: log.id, version: log.version }); await refresh(); });
              }}>谢谢你</ButtonBase>
            ) : log.review === 'confirmed' ? null : <ButtonBase variant="link" disabled={busy || (log.version !== undefined && state !== 'ready')} onClick={() => {
              if (log.version !== undefined) {
                void run(async () => { await householdMutation({ action: 'chore.undo', id: log.id, version: log.version }); await refresh(); });
              } else save((current) => ({ ...current, chores: current.chores.filter(({ id }) => id !== log.id) }));
            }}>撤销</ButtonBase>}
          </View>
        ))}
        {chores.some((log) => localDate(new Date(log.completedAt)) !== today) ? (
          <ButtonBase variant="link" onClick={() => setShowOlderChores((value) => !value)}>{showOlderChores ? '只看今天' : '看往期打卡'}</ButtonBase>
        ) : null}
        </View>
      </View> : null}
      {tab === 'stock' ? <View className="home-stack">
        <View className="home-toolbar">
          <Text className="home-subtitle" ariaRole="heading">家里有什么</Text>
          <ButtonBase variant="solid" disabled={busy || (shared && state !== 'ready')} onClick={() => openStock()}>记入库</ButtonBase>
        </View>
        {!ordered.length ? <Text className="together-muted">买回家的食材和用品，都可以从这里记一笔。</Text> : null}
        {stockGroups.filter(({ items }) => items.length).map(({ name, items }) => <View className="home-section" key={name}>
          <Text className="home-subtitle" ariaRole="heading">{name}</Text>
          {items.map((batch) => {
          const remaining = expiryDays(batch, today);
          const status = batch.quantity === 0 ? '已用完' : remaining < 0 ? '已过期' : remaining === 0 ? '今天到期' :
            remaining <= 3 ? `${remaining} 天内到期` : '';
          return <View className="home-batch" key={batch.id}>
            <View className="home-row">
              <View><Text className="home-item-title">{batch.title}</Text>
                <Text className="together-muted">{batch.purchasedOn} 购入 · 剩 {batch.quantity} {batch.unit}
                  {batch.expiresOn ? ` · ${batch.expiresOn} 到期` : ''}</Text></View>
              {status ? <Text className={batch.quantity > 0 ? 'home-expiry' : 'together-muted'}>{status}</Text> : null}
            </View>
            {batch.quantity > 0 ? <View className="together-actions">
              <ButtonBase variant="link" disabled={busy || (shared && state !== 'ready')} onClick={() => {
                setQuantity('1'); setMessage(''); setStockConflict(false); setEditor({ kind: 'consume', batch, version: batch.version });
              }}>用掉一些</ButtonBase>
              <ButtonBase variant="link" disabled={busy || (shared && state !== 'ready')} onClick={() => openStock(batch)}>编辑</ButtonBase>
              {remaining >= 0 && remaining <= 3 ? <ButtonBase variant="link" onClick={() => {
                void openCatalog({ keyword: batch.title });
              }}>找菜谱</ButtonBase> : null}
            </View> : null}
          </View>;
          })}
        </View>)}
        {stock.some((batch) => batch.quantity === 0) ? <ButtonBase variant="link" onClick={() => setShowArchive((value) => !value)}>
          {showArchive ? '隐藏用完的批次' : '查看用完的批次'}
        </ButtonBase> : null}
      </View> : null}
      {tab === 'family' ? familyContent : null}
      {message && !editor ? <Text className="together-muted" ariaRole="status">{message}</Text> : null}
    </View> : null}
    <BottomSheet open={Boolean(editor)} title={editor?.kind === 'consume' ? '使用库存' : editor?.kind === 'template' ? '添加家务' : editor?.kind === 'review' ? '确认打卡' : '记录库存'}
      onOpenChange={(open) => { if (!open && !busy) { setEditor(undefined); setMessage(''); } }}
      footer={editor ? <ButtonBase variant="solid" disabled={busy || (Boolean(stockId) && stockConflict) || (shared && state !== 'ready')}
        onClick={() => { void run(saveEditor); }}>{busy ? '正在保存…' : '保存'}</ButtonBase> : null}>
      {editor ? <View className="together-sheet-body">
        {editor.kind === 'review' ? <>
          <Text>{editor.item.title}</Text>
          <Field label="追加奖励分（选填）" value={points} onChange={setPoints} max={3} />
        </> : editor.kind === 'consume' ? <Text className="together-muted">{editor.batch.title} · 剩 {editor.batch.quantity} {editor.batch.unit}</Text> :
          <Input className="together-field" ariaLabel="名称" nativeProps={weapp ? undefined : { 'aria-label': '名称' }}
            maxlength={100} placeholder="名称" value={title}
            onInput={(event) => setTitle(event.detail.value)} />}
        {editor.kind === 'template' && shared ? <Field label="基础积分" value={points} onChange={setPoints} max={3} /> : null}
        {editor.kind === 'stock' || editor.kind === 'consume' ? <Input className="together-field" ariaLabel="数量"
          nativeProps={weapp ? undefined : { 'aria-label': '数量' }} type="digit" placeholder="数量" value={quantity}
          onInput={(event) => setQuantity(event.detail.value)} /> : null}
        {editor.kind === 'stock' ? <>
          <Input className="together-field" ariaLabel="单位" nativeProps={weapp ? undefined : { 'aria-label': '单位' }}
            placeholder="单位，如盒、瓶、克" maxlength={16} value={unit}
            onInput={(event) => setUnit(event.detail.value)} />
          <DateField label="购买日期" value={purchasedOn} onChange={setPurchasedOn} />
          <DateField label="到期日（选填）" value={expiresOn} onChange={setExpiresOn} optional />
        </> : null}
        {message ? <Text className="home-expiry" ariaRole="status">{message}</Text> : null}
        {stockConflict && stockId && editor ? (
          <View className="home-section">
            {latestStock ? <>
              <Text className="together-muted">最新库存 · {latestStock.title} · {latestStock.quantity} {latestStock.unit}</Text>
              <ButtonBase onClick={() => {
                if (editor.kind === 'stock') setEditor({ ...editor, version: latestStock.version });
                else if (editor.kind === 'consume') setEditor({ ...editor, batch: latestStock, version: latestStock.version });
                setStockConflict(false);
                setMessage('');
              }}>保留输入并使用最新版本</ButtonBase>
            </> : <ButtonBase onClick={() => { void refresh(); }}>刷新库存</ButtonBase>}
          </View>
        ) : null}
      </View> : null}
    </BottomSheet>
  </View>;
}
