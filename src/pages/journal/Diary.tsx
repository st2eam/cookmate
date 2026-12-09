import { Image, Text, Textarea, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, useRef, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import SearchInput from '../../components/beui/Input';
import { isFamily, usePhotoUrls, type Journal, type JournalItem, type JournalValue } from '../../features/journal/model';
import { localDate } from '../../features/together/plans';
import { Choices, DateField, Field, moods, Photos, weather } from './Fields';

const reactions = ['喜欢', '抱抱', '好吃'];
const initial = () => ({ on: localDate(), title: '', body: '', photos: [] });
export default function Diary({ journal, externalId, openPlace }: { journal: Journal; externalId: string; openPlace: (id: string) => void }) {
  const [filter, setFilter] = useState('全部');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(20);
  const [album, setAlbum] = useState(false);
  const [albumFilter, setAlbumFilter] = useState('全部');
  const [detail, setDetail] = useState('');
  const [edit, setEdit] = useState<{ previous?: JournalItem; shared: boolean; session: number }>();
  const [draft, setDraft] = useState<JournalValue>(initial);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const nextSession = useRef(0);
  const photoSession = useRef<{ id: number; pending: boolean } | undefined>(undefined);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (externalId) { setAlbum(false); setDetail(externalId); } }, [externalId]);

  const diary = journal.items.filter(({ kind }) => kind === 'diary').sort((a, b) =>
    (b.on ?? '').localeCompare(a.on ?? '') || b.createdAt.localeCompare(a.createdAt));
  const footprints = journal.items.filter(({ kind }) => kind === 'footprint');
  const visible = diary.filter((item) => (filter === '全部' || (filter === '共享') === isFamily(item)) &&
    (!query.trim() || [item.title, item.body, item.mood, item.weather, item.on,
      footprints.find(({ id }) => id === item.placeId)?.title].some((field) =>
      field?.toLowerCase().includes(query.trim().toLowerCase())))).slice(0, limit);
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
    const session = ++nextSession.current;
    photoSession.current = { id: session, pending: false };
    setProcessingPhotos(false);
    setEdit({ previous, shared: previous ? isFamily(previous) : false, session });
    setDraft(previous ?? initial());
  }
  function patch(change: JournalValue) { setDraft((current) => ({ ...current, ...change })); }
  function closeEditor() {
    photoSession.current = undefined;
    setProcessingPhotos(false);
    setEdit(undefined);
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
    setBusy(true);
    setError('');
    try { await work(); } catch (failure) {
      setError(failure instanceof Error ? failure.message : '这次没有保存，请重试。');
    } finally { setBusy(false); }
  }
  function save() {
    if (!edit || busy || photoSession.current?.id !== edit.session || photoSession.current.pending) return;
    if (!draft.on || !(draft.title?.trim() || draft.body?.trim() || draft.photos?.length)) {
      setError('请选择日期，并写点内容或添加照片。');
      return;
    }
    void task(async () => {
      const saved = await journal.save('diary', draft, { item: edit.previous, shared: edit.shared });
      closeEditor();
      setDetail(saved.id);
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
  return <View className="journal-stack">
    <View className="journal-section-head">
      <View><Text className="journal-heading" ariaRole="heading">{album ? '双人时光' : '日记'}</Text>
        <Text className="journal-meta">{album ? '按月份保留一起拍过的照片。' : '给自己留一句，也可以写给对方。'}</Text></View>
      {album ? <ButtonBase onClick={() => { setAlbum(false); setLimit(20); }}>回到日记</ButtonBase> :
        <View className="together-actions">
          <ButtonBase variant="ghost" onClick={() => { setAlbum(true); setLimit(20); }}>相册</ButtonBase>
          <ButtonBase variant="solid" onClick={() => start()}>写日记</ButtonBase>
        </View>}
    </View>
    {album ? <>
      <Choices values={['全部', '日记', '足迹']} value={albumFilter} onChange={setAlbumFilter} />
      {months.length ? months.map((month) => <View key={month} className="journal-panel">
        <Text className="journal-heading" ariaRole="heading">{month?.replace('-', '年')}月</Text>
        {albumGrid(albumItems.filter((item) => item.on?.startsWith(month ?? '')))}
      </View>) : <Text className="journal-meta">发表一篇带照片的共享日记，或记录带合照的足迹，相册就会收录。</Text>}
    </> : <>
      <SearchInput value={query} onChange={setQuery} placeholder="搜索日记" />
      <Choices values={['全部', '共享', '私密']} value={filter} onChange={setFilter} />
      {visible.length ? visible.map((item) => <View key={item.id} className="journal-diary-card">
        <ButtonBase variant="row" onClick={() => open(item.id)}>
          <View className="journal-diary-copy">
            <Text className="journal-meta">{item.on} · {isFamily(item) ? (journal.snapshot?.names?.[item.actor] ?? '共享') : '仅自己'}
              {item.mood ? ` · ${item.mood}` : ''}{item.weather ? ` · ${item.weather}` : ''}</Text>
            <Text className="journal-row-name">{item.title || item.body || '照片日记'}</Text>
            {item.title && item.body ? <Text className="journal-meta journal-preview-text">{item.body}</Text> : null}
          </View>
        </ButtonBase>
        {item.photos?.length ? albumGrid([{ ...item, photos: item.photos.slice(0, 3) }]) : null}
      </View>) : <View className="journal-empty">
        <Text className="journal-heading">{query ? '没有找到日记' : '还没有这一类日记'}</Text>
        <Text className="journal-meta">{query ? '试试换一个词，或切回全部。' : '写两句，或者放一张今天的照片。'}</Text>
      </View>}
    </>}
    {(album ? albumItems.length : visible.length) === limit ? <ButtonBase variant="link" onClick={() => setLimit(limit + 20)}>查看更多</ButtonBase> : null}

    <BottomSheet title={edit ? edit.previous ? '编辑日记' : '写日记' : active?.title || '日记详情'} open={Boolean(edit || active)}
      onOpenChange={(open) => { if (!open && !busy) { closeEditor(); setDetail(''); setError(''); } }}
      footer={edit ? <ButtonBase variant="solid" disabled={busy || processingPhotos} onClick={save}>{processingPhotos ? '照片处理中…' : '保存日记'}</ButtonBase> : null}>
      {edit ? <View className="together-sheet-body">
        {!edit.previous ? <Choices values={['私密', '共享']} value={edit.shared ? '共享' : '私密'} onChange={(value) => {
          if (value === '共享' && !journal.snapshot?.homeId) { setError('请先在「我的 → 家庭」完成配对。'); return; }
          setEdit({ ...edit, shared: value === '共享' }); setError('');
        }} /> : <Text className="journal-meta">{edit.shared ? '共享日记' : '私密日记'}</Text>}
        <DateField label="日期" value={draft.on ?? ''} onChange={(on) => patch({ on })} />
        <Field label="标题（选填）" value={draft.title ?? ''} onChange={(title) => patch({ title })} />
        <Textarea className="together-field journal-textarea" ariaLabel="日记正文" nativeProps={process.env.TARO_ENV === 'h5' ? { 'aria-label': '日记正文' } : undefined} placeholder="今天想记下什么？"
          value={draft.body ?? ''} maxlength={3000} onInput={(event) => patch({ body: event.detail.value })} />
        <Text>心情</Text><Choices values={moods} value={draft.mood} onChange={(mood) => patch({ mood: draft.mood === mood ? '' : mood })} />
        <Text>天气</Text><Choices values={weather} value={draft.weather} onChange={(value) => patch({ weather: draft.weather === value ? '' : value })} />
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
          <ButtonBase variant="link" disabled={busy} onClick={() => {
            void Taro.showModal({ title: '移除这篇日记？', content: '日记会从列表和相册移除。' }).then(({ confirm }) => {
              if (confirm) void task(async () => {
                await journal.save('diary', active, { item: active, shared: isFamily(active), remove: true });
                setDetail('');
              });
            });
          }}>移除</ButtonBase>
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
      {error ? <Text className="journal-error" ariaRole="status">{error}</Text> : null}
    </BottomSheet>
  </View>;
}
