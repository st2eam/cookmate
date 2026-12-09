import { Image, Text, Textarea, View } from '@tarojs/components';
import Taro, { useDidHide, useDidShow } from '@tarojs/taro';
import { useEffect, useMemo, useRef, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import SearchInput from '../../components/beui/Input';
import SwipeRow from '../../components/beui/SwipeRow';
import UndoNotice from '../../components/beui/UndoNotice';
import { clearDiaryDraft, readDiaryDraft, writeDiaryDraft } from '../../features/journal/diaryDraft';
import { diaryDraftKey } from '../../features/journal/draftKey';
import { isFamily, localJournal, usePhotoUrls, type Journal, type JournalItem, type JournalValue } from '../../features/journal/model';
import { newLocalId } from '../../features/together/local';
import { localDate } from '../../features/together/plans';
import { Choices, DateField, Field, moods, Photos, weather } from './Fields';

const reactions = ['喜欢', '抱抱', '好吃'];
const initial = () => ({ on: localDate(), title: '', body: '', photos: [] });
type Edit = { previous?: JournalItem; shared: boolean; session: number; key: string; version?: number };

function itemDraft(item: JournalItem): JournalValue {
  const { on, title, body, photos, mood, weather, placeId } = item;
  return { on, title, body, photos, mood, weather, placeId };
}
export default function Diary({ journal, externalId, openPlace }: { journal: Journal; externalId: string; openPlace: (id: string) => void }) {
  const [filter, setFilter] = useState('全部');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(20);
  const [album, setAlbum] = useState(false);
  const [albumFilter, setAlbumFilter] = useState('全部');
  const [detail, setDetail] = useState('');
  const [edit, setEdit] = useState<Edit>();
  const [draft, setDraft] = useState<JournalValue>(initial);
  const [dirty, setDirty] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [fieldError, setFieldError] = useState<'diary-date' | 'diary-body'>();
  const [note, setNote] = useState('');
  const [savedId, setSavedId] = useState('');
  const [swipe, setSwipe] = useState('');
  const [removed, setRemoved] = useState<JournalItem>();
  const [showRemoved, setShowRemoved] = useState(false);
  const [focus, setFocus] = useState<string>();
  const [keyboardFocus, setKeyboardFocus] = useState<string>();
  const [conflict, setConflict] = useState(false);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const closePrompt = useRef(false);
  const latest = useRef<{ key: string; value: JournalValue; shared: boolean; version?: number }>();
  const pendingWrite = useRef<{ signature: string; op: string }>();
  const nextSession = useRef(0);
  const photoSession = useRef<{ id: number; pending: boolean } | undefined>(undefined);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (externalId) { setAlbum(false); setDetail(externalId); } }, [externalId]);
  const scopeKey = (item?: JournalItem) => diaryDraftKey(journal.snapshot?.actor, journal.snapshot?.homeId, item);
  const activeKey = scopeKey(edit?.previous);
  const deleted = useMemo(() => localJournal().filter((item) => item.kind === 'diary' && item.scope === 'local' && item.removed),
    [journal.items]);
  const [canRestore, setCanRestore] = useState(() => Boolean(readDiaryDraft(scopeKey())));

  useEffect(() => {
    if (!edit) setCanRestore(Boolean(readDiaryDraft(activeKey)));
  }, [edit, activeKey]);

  useEffect(() => {
    if (!savedId) return;
    const selector = `#diary-entry-${savedId}`;
    Taro.nextTick(() => {
      if (process.env.TARO_ENV === 'h5') {
        const card = document.getElementById(`diary-entry-${savedId}`);
        card?.scrollIntoView({ block: 'nearest' });
        card?.querySelector<HTMLElement>('[role="button"]')?.focus({ preventScroll: true });
      } else {
        void Taro.pageScrollTo({ selector, duration: 0 }).catch(() => undefined);
      }
    });
  }, [savedId]);

  useEffect(() => {
    if (edit && edit.key !== activeKey) {
      photoSession.current = undefined;
      latest.current = undefined;
      setEdit(undefined);
      setDetail('');
      setProcessingPhotos(false);
    }
  }, [edit, activeKey]);

  function persistDraft(report = true) {
    const current = latest.current;
    if (!current) return true;
    try {
      writeDiaryDraft(current.key, { value: current.value, shared: current.shared, version: current.version });
      if (report) setDraftStatus('草稿已存于本机');
      return true;
    } catch {
      if (report) setDraftStatus('本机空间不足，草稿和新照片暂未保存。请留在此页重试或先保存日记。');
      return false;
    }
  }

  useDidHide(() => { persistDraft(false); setSwipe(''); });
  useDidShow(() => setSwipe(''));
  useEffect(() => {
    function saveBeforeLeaving() { persistDraft(false); }
    if (process.env.TARO_ENV === 'h5') window.addEventListener('pagehide', saveBeforeLeaving);
    return () => {
      if (process.env.TARO_ENV === 'h5') window.removeEventListener('pagehide', saveBeforeLeaving);
      saveBeforeLeaving();
    };
  }, []);
  useEffect(() => {
    if (!edit || !dirty || !latest.current) return;
    const timer = setTimeout(() => persistDraft(), 500);
    return () => clearTimeout(timer);
  }, [edit, draft, dirty]);

  const diary = journal.items.filter(({ kind }) => kind === 'diary').sort((a, b) =>
    (b.on ?? '').localeCompare(a.on ?? '') || b.createdAt.localeCompare(a.createdAt));
  const footprints = journal.items.filter(({ kind }) => kind === 'footprint');
  const visible = diary.filter((item) => (filter === '全部' || (filter === '共享') === isFamily(item)) &&
    (!query.trim() || [item.title, item.body, item.mood, item.weather, item.on,
      footprints.find(({ id }) => id === item.placeId)?.title].some((field) =>
      field?.toLowerCase().includes(query.trim().toLowerCase())))).slice(0, limit);
  const diaryMonths = [...new Set(visible.map(({ on }) => on?.slice(0, 7) ?? ''))];
  const active = diary.find(({ id }) => id === detail);
  const activePlace = active?.placeId ? footprints.find(({ id }) => id === active.placeId) : undefined;
  const activity = journal.items.filter((item) => item.parentId && item.parentId === detail);
  const albumItems = [...(albumFilter !== '足迹' ? diary : []), ...(albumFilter !== '日记' ? footprints : [])]
    .filter((item) => isFamily(item) && item.photos?.length)
    .sort((a, b) => (b.on ?? '').localeCompare(a.on ?? '')).slice(0, limit);
  const months = [...new Set(albumItems.map((item) => item.on?.slice(0, 7)))];
  const photo = usePhotoUrls(album ? albumItems : [...visible, ...(active ? [active] : []), ...(edit?.previous ? [edit.previous] : [])]);

  function start(previous?: JournalItem) {
    setError('');
    setFieldError(undefined);
    setFocus(undefined);
    setConflict(false);
    setSwipe('');
    setNote('');
    const session = ++nextSession.current;
    const key = scopeKey(previous);
    const stored = readDiaryDraft(key);
    const shared = previous ? isFamily(previous) : Boolean(stored?.shared && journal.snapshot?.homeId);
    const value = stored?.value ?? (previous ? itemDraft(previous) : initial());
    const version = stored ? stored.version : previous?.version;
    photoSession.current = { id: session, pending: false };
    pendingWrite.current = undefined;
    latest.current = stored ? { key, shared, value, version } : undefined;
    setProcessingPhotos(false);
    setEdit({ previous, shared, session, key, version });
    setDraft(value);
    setDirty(Boolean(stored));
    setDraftStatus(stored ? '已恢复本机草稿' : '');
    setConflict(Boolean(stored && previous && version !== previous.version));
  }

  function patch(change: JournalValue, shared = edit?.shared) {
    if (!edit || edit.key !== activeKey) return;
    const value = { ...(latest.current?.value ?? draft), ...change };
    latest.current = { key: edit.key, value, shared: Boolean(shared), version: edit.version };
    setDraft(value);
    setDirty(true);
    setDraftStatus('');
    if (fieldError === 'diary-date' && value.on || fieldError === 'diary-body' && (value.title?.trim() || value.body?.trim() || value.photos?.length)) {
      setFieldError(undefined);
      setFocus(undefined);
      setError('');
    }
  }

  function closeEditor() {
    photoSession.current = undefined;
    latest.current = undefined;
    setProcessingPhotos(false);
    setEdit(undefined);
    setDirty(false);
    setFocus(undefined);
    setKeyboardFocus(undefined);
  }

  async function requestClose() {
    if (busyRef.current || closePrompt.current) return;
    if (!edit || !dirty) {
      closeEditor();
      setDetail('');
      setError('');
      return;
    }
    closePrompt.current = true;
    try {
      const { tapIndex } = await Taro.showActionSheet({ itemList: ['保留草稿', '继续编辑', '放弃修改'] });
      if (tapIndex === 1) return;
      if (tapIndex === 0 && !persistDraft()) return;
      if (tapIndex === 2) clearDiaryDraft(edit.key);
      closeEditor();
      setError('');
    } catch {
      // A dismissed action sheet keeps the editor open.
    } finally {
      closePrompt.current = false;
    }
  }
  function setPhotoProcessing(session: number, pending: boolean) {
    const current = photoSession.current;
    if (current?.id !== session) return;
    current.pending = pending;
    setProcessingPhotos(pending);
  }
  function updatePhotos(session: number, photos: string[]) {
    if (photoSession.current?.id === session) patch({ photos });
  }
  async function task(work: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try { await work(); } catch (failure) {
      setError(failure instanceof Error ? failure.message : '这次没有保存，请重试。');
    } finally { busyRef.current = false; setBusy(false); }
  }
  function save() {
    if (!edit || edit.key !== activeKey || busyRef.current || conflict || photoSession.current?.id !== edit.session || photoSession.current.pending) return;
    if (!draft.on || !(draft.title?.trim() || draft.body?.trim() || draft.photos?.length)) {
      const target = draft.on ? 'diary-body' : 'diary-date';
      setFieldError(target);
      setFocus(target);
      setError(draft.on ? '写一点内容、添加标题或照片。' : '请选择日记日期。');
      return;
    }
    void task(async () => {
      const signature = JSON.stringify([edit.previous?.id, edit.version, edit.shared, draft]);
      if (pendingWrite.current?.signature !== signature) pendingWrite.current = { signature, op: newLocalId() };
      try {
        const saved = await journal.save('diary', draft, { item: edit.previous, shared: edit.shared, op: pendingWrite.current.op });
        setLimit((current) => Math.max(current, diary.length + 1));
        setSavedId(saved.id);
      } catch (failure) {
        if (failure && typeof failure === 'object' && 'code' in failure && failure.code === 'CONFLICT') {
          setConflict(true);
          await journal.refresh();
        }
        throw failure;
      }
      latest.current = undefined;
      try { clearDiaryDraft(edit.key); } catch { setNote('日记已保存，本机草稿暂时无法清除。'); }
      closeEditor();
      setDetail('');
      setFilter('全部');
      setQuery('');
      setNote((current) => current || '日记已保存');
    });
  }

  function removeDiary(item: JournalItem) {
    if (item.actor !== 'local' && item.actor !== journal.snapshot?.actor) return;
    void task(async () => {
      if (item.scope !== 'local') {
        const { confirm } = await Taro.showModal({ title: '移除这篇日记？', content: '日记会从列表和相册移除。' });
        if (!confirm) return;
      }
      const row = await journal.save('diary', item, { item, shared: isFamily(item), remove: true });
      if (row.scope === 'local') setRemoved(row);
      setSwipe('');
      setDetail('');
    });
  }

  function restoreDiary(item: JournalItem) {
    const current = localJournal().find(({ id }) => id === item.id);
    if (!current?.removed || current.version !== item.version) return;
    void task(async () => {
      await journal.save('diary', current, { item: current });
      setRemoved(undefined);
      setNote('已恢复日记');
    });
  }
  function open(id: string) { setDetail(id); setError(''); setComment(''); }
  function preview(ids: string[], selected: string) {
    const urls = ids.map(photo).filter((url): url is string => Boolean(url));
    const current = photo(selected);
    if (current && urls.length) void Taro.previewImage({ current, urls });
  }
  function albumGrid(items: JournalItem[]) {
    return <View className="journal-gallery">
      {items.flatMap((item) => (item.photos ?? []).map((id, index, ids) => {
        const url = photo(id);
        return url ? <ButtonBase key={`${item.id}:${id}:${index}`} variant="ghost" label={`查看${item.title ?? '日记'}的第 ${index + 1} 张照片`}
          onClick={() => preview(ids, id)}><Image className="journal-photo" src={url} mode="aspectFill" /></ButtonBase> : null;
      }))}
    </View>;
  }
  function renderEntry(item: JournalItem) {
    const entry = <>
      <ButtonBase variant="row" onClick={() => { setSwipe(''); open(item.id); }}>
        <View className="journal-diary-copy">
          <Text className="journal-meta">{item.on} · {isFamily(item) ? (journal.snapshot?.names?.[item.actor] ?? '共享') : '仅自己'}
            {item.mood ? ` · ${item.mood}` : ''}{item.weather ? ` · ${item.weather}` : ''}</Text>
          <Text className="journal-row-name">{item.title || item.body || '照片日记'}</Text>
          {item.title && item.body ? <Text className="journal-meta journal-preview-text">{item.body}</Text> : null}
        </View>
      </ButtonBase>
    </>;
    return <View key={item.id} id={`diary-entry-${item.id}`} className="journal-diary-card">
      {item.scope === 'local' && item.actor === 'local' ? (
        <SwipeRow open={swipe === item.id} onOpenChange={(open) => setSwipe(open ? item.id : '')}
          label={`移除日记 ${item.title || item.on || ''}`} onRemove={() => removeDiary(item)} disabled={busy}>
          {entry}
        </SwipeRow>
      ) : entry}
      {item.photos?.length ? albumGrid([{ ...item, photos: item.photos.slice(0, 3) }]) : null}
    </View>;
  }

  const latestVersion = conflict && edit?.previous ? diary.find(({ id }) => id === edit.previous?.id) : undefined;
  const bodyClass = `together-field journal-textarea${fieldError === 'diary-body' ? ' journal-field--error' : ''}`;

  return <View className="journal-stack journal-editorial">
    <View className="journal-section-head">
      <Text className="journal-heading" ariaRole="heading">{album ? '双人时光' : '日记'}</Text>
      {album ? <ButtonBase onClick={() => { setAlbum(false); setLimit(20); }}>回到日记</ButtonBase> :
        <View className="together-actions">
          <ButtonBase variant="ghost" onClick={() => { setAlbum(true); setLimit(20); }}>相册</ButtonBase>
          <ButtonBase variant="solid" onClick={() => start()}>{canRestore ? '继续写日记' : '写日记'}</ButtonBase>
        </View>}
    </View>
    {note ? <Text className="journal-meta" ariaRole="status">{note}</Text> : null}
    {removed ? <UndoNotice key={removed.id} text="已移除日记" onUndo={() => restoreDiary(removed)} onExpire={() => setRemoved(undefined)} /> : null}
    {error && !edit && !active ? <Text className="journal-error" ariaRole="status">{error}</Text> : null}
    {album ? <>
      <Choices values={['全部', '日记', '足迹']} value={albumFilter} onChange={setAlbumFilter} />
      {months.length ? months.map((month) => <View key={month} className="journal-panel">
        <Text className="journal-heading" ariaRole="heading">{month?.replace('-', '年')}月</Text>
        {albumGrid(albumItems.filter((item) => item.on?.startsWith(month ?? '')))}
      </View>) : <Text className="journal-meta">发表一篇带照片的共享日记，或记录带合照的足迹，相册就会收录。</Text>}
    </> : <>
      <View className="journal-diary-filters">
        <SearchInput value={query} onChange={(value) => { setSwipe(''); setQuery(value); }} placeholder="搜索日记" />
        <Choices values={['全部', '共享', '私密']} value={filter} onChange={(value) => { setSwipe(''); setFilter(value); }} />
        <ButtonBase variant="link" onClick={() => { void Taro.navigateTo({ url: '/pages/records/index' }); }}>查看完成记录</ButtonBase>
      </View>
      {visible.length ? diaryMonths.map((month) => (
        <View key={month} className="journal-diary-month">
          <Text className="journal-heading" ariaRole="heading">{month ? `${month.replace('-', '年')}月` : '日期未记录'}</Text>
          {visible.filter(({ on }) => (on?.slice(0, 7) ?? '') === month).map(renderEntry)}
        </View>
      )) : <View className="journal-empty">
        <Text className="journal-heading">{query ? '没有找到日记' : '还没有这一类日记'}</Text>
        <Text className="journal-meta">{query ? '试试换一个词，或切回全部。' : '写两句，或者放一张今天的照片。'}</Text>
      </View>}
      {deleted.length ? <View className="journal-removed">
        <ButtonBase variant="link" expanded={showRemoved} onClick={() => setShowRemoved((shown) => !shown)}>最近移除 · {deleted.length} 篇</ButtonBase>
        {showRemoved ? deleted.map((item) => (
          <View className="journal-removed__row" key={item.id}>
            <Text>{item.title || item.on || '日记'}</Text>
            <ButtonBase variant="ghost" disabled={busy} onClick={() => restoreDiary(item)}>恢复</ButtonBase>
          </View>
        )) : null}
      </View> : null}
    </>}
    {(album ? albumItems.length : visible.length) === limit ? <ButtonBase variant="link" onClick={() => setLimit(limit + 20)}>查看更多</ButtonBase> : null}

    <BottomSheet title={edit ? edit.previous ? '编辑日记' : '写日记' : active?.title || '日记详情'}
      open={Boolean(edit && edit.key === activeKey || active)} editor={Boolean(edit)} scrollTo={focus ?? keyboardFocus}
      onOpenChange={(open) => { if (!open) void requestClose(); }}
      footer={edit ? <View className="diary-editor-footer">
        {draftStatus ? <Text className="journal-meta" ariaRole="status">{draftStatus}</Text> : null}
        <ButtonBase variant="solid" busy={busy || processingPhotos} disabled={conflict} onClick={save}>
          {processingPhotos ? '照片处理中…' : busy ? '正在保存…' : '保存日记'}
        </ButtonBase>
      </View> : null}>
      {edit && edit.key === activeKey ? <View className="together-sheet-body diary-editor">
        {!edit.previous && journal.snapshot?.homeId ? (
          <Choices values={['私密', '共享']} value={edit.shared ? '共享' : '私密'} onChange={(value) => {
            const shared = value === '共享';
            const place = footprints.find(({ id }) => id === draft.placeId);
            patch(shared && place && !isFamily(place) ? { placeId: '' } : {}, shared);
            setEdit({ ...edit, shared });
            setError('');
          }} />
        ) : <Text className="journal-meta">{edit.shared ? '家庭成员可见' : '仅自己可见'}</Text>}
        {conflict ? <View className="diary-conflict">
          <Text ariaRole="status">这篇日记已有更新，你的编辑仍在草稿中。</Text>
          {latestVersion ? <>
            <Text className="journal-meta">最新内容 · {latestVersion.on} · {latestVersion.title || latestVersion.body || '照片日记'}</Text>
            <ButtonBase onClick={() => {
              setEdit({ ...edit, previous: latestVersion, version: latestVersion.version });
              latest.current = { key: edit.key, value: draft, shared: edit.shared, version: latestVersion.version };
              pendingWrite.current = undefined;
              setConflict(false);
              setError('');
            }}>以当前草稿继续</ButtonBase>
          </> : <ButtonBase onClick={() => { void journal.refresh(); }}>刷新日记</ButtonBase>}
        </View> : null}
        <View id="diary-body" className="journal-field">
          {process.env.TARO_ENV === 'h5' ? (
            <textarea className={bodyClass} aria-label="日记正文" aria-invalid={fieldError === 'diary-body' || undefined}
              aria-describedby={fieldError === 'diary-body' ? 'diary-body-error' : undefined}
              placeholder="今天想记下什么？" value={draft.body ?? ''} maxLength={3000}
              onChange={(event) => patch({ body: event.currentTarget.value })} />
          ) : (
            <Textarea className={bodyClass} ariaLabel="日记正文" placeholder="今天想记下什么？"
              adjustPosition={false} cursorSpacing={12} value={draft.body ?? ''} maxlength={3000}
              onKeyboardHeightChange={({ detail }) => setKeyboardFocus(detail.height ? 'diary-body' : undefined)}
              onInput={(event) => patch({ body: event.detail.value })} />
          )}
          {fieldError === 'diary-body' ? <Text id="diary-body-error" className="journal-error" ariaRole="status">{error}</Text> : null}
          {(draft.body?.length ?? 0) >= 2400 ? <Text className="journal-meta">{draft.body?.length} / 3000</Text> : null}
        </View>
        <View id="diary-date">
          <DateField label="日期" value={draft.on ?? ''} onChange={(on) => patch({ on })} />
          {fieldError === 'diary-date' ? <Text className="journal-error" ariaRole="status">{error}</Text> : null}
        </View>
        <View id="diary-title">
          <Field label="标题（选填）" value={draft.title ?? ''} onChange={(title) => patch({ title })} managedKeyboard
            onKeyboardHeightChange={(height) => setKeyboardFocus(height ? 'diary-title' : undefined)} />
        </View>
        <View className="diary-editor__options">
          <Text>心情</Text><Choices values={moods} value={draft.mood} quiet onChange={(mood) => patch({ mood: draft.mood === mood ? '' : mood })} />
          <Text>天气</Text><Choices values={weather} value={draft.weather} quiet onChange={(value) => patch({ weather: draft.weather === value ? '' : value })} />
        </View>
        <Photos key={edit.session} photos={draft.photos ?? []} getUrl={photo}
          onProcessingChange={(pending) => setPhotoProcessing(edit.session, pending)}
          onChange={(photos) => updatePhotos(edit.session, photos)} />
        {footprints.filter((place) => !edit.shared || isFamily(place)).length ? <View className="journal-field">
          <Text>关联足迹</Text>
          <Choices values={footprints.filter((place) => !edit.shared || isFamily(place)).map((place) =>
            `${place.title} · ${place.on}`)} value={(() => {
              const place = footprints.find(({ id }) => id === draft.placeId);
              return place ? `${place.title} · ${place.on}` : '';
            })()} onChange={(label) => {
              const selected = footprints.find((place) => `${place.title} · ${place.on}` === label);
              patch({ placeId: draft.placeId === selected?.id ? '' : selected?.id });
            }} />
        </View> : null}
      </View> : active ? <View className="together-sheet-body">
        <Text className="journal-meta">{active.on} · {isFamily(active) ? '共享' : '私密'}{active.mood ? ` · ${active.mood}` : ''}
          {active.weather ? ` · ${active.weather}` : ''}</Text>
        {active.body ? <Text className="journal-body">{active.body}</Text> : null}
        {albumGrid([active])}
        {activePlace ? <ButtonBase variant="link" onClick={() => { setDetail(''); openPlace(activePlace.id); }}>
          查看足迹 · {activePlace.title}</ButtonBase> : null}
        {(active.actor === 'local' || active.actor === journal.snapshot?.actor) ? <View className="together-actions">
          <ButtonBase onClick={() => start(active)}>编辑</ButtonBase>
          <ButtonBase variant="link" disabled={busy} onClick={() => removeDiary(active)}>移除</ButtonBase>
        </View> : null}
        {isFamily(active) ? <>
          <View className="together-actions">{reactions.map((title) => {
            const entries = activity.filter((item) => item.kind === 'reaction' && item.title === title);
            const previous = entries.find(({ actor }) => actor === journal.snapshot?.actor);
            return <ButtonBase key={title} variant={previous ? 'solid' : 'outline'} pressed={Boolean(previous)} disabled={busy}
              onClick={() => { void task(async () => {
                await journal.save('reaction', { title, parentId: active.id, removed: Boolean(previous) }, { shared: true, item: previous });
              }); }}>{title}{entries.length ? ` ${entries.length}` : ''}</ButtonBase>;
          })}</View>
          {activity.filter(({ kind }) => kind === 'comment').map((item) => <View key={item.id} className="journal-comment">
            <Text className="journal-meta">{journal.snapshot?.names?.[item.actor] ?? '家人'}</Text>
            <Text className="journal-body">{item.body}</Text>
          </View>)}
          <Field label="写评论" value={comment} onChange={setComment} max={300} />
          <ButtonBase disabled={busy || !comment.trim()} onClick={() => { void task(async () => {
            await journal.save('comment', { parentId: active.id, body: comment }, { shared: true });
            setComment('');
          }); }}>发送评论</ButtonBase>
        </> : null}
      </View> : null}
      {error && !fieldError ? <Text className="journal-error" ariaRole="status">{error}</Text> : null}
    </BottomSheet>
  </View>;
}
