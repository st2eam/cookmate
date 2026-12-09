import { Image, Map as NativeMap, Text, Textarea, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, useRef, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import SearchInput from '../../components/beui/Input';
import markerIcon from '../../assets/icons/map-pin.png';
import { householdCall } from '../../features/together/household';
import { isFamily, usePhotoUrls, type Journal, type JournalItem, type JournalValue, type Poi } from '../../features/journal/model';
import { china, openMapLibrary, type Location, type MapApi, type MapInstance } from '../../features/journal/map';
import { localDate } from '../../features/together/plans';
import { Choices, DateField, Field, Photos, weapp } from './Fields';

type Pin = { id: string; title: string; lat: number; lng: number };
function MapCanvas({ pins, center, zoom, open, point }: {
  pins: Pin[]; center: Location; zoom: number; open: (id: string) => void; point: (location: Location) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ api: MapApi; instance: MapInstance }>();
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);
  const handlers = useRef({ open, point });
  handlers.current = { open, point };

  useEffect(() => {
    if (weapp) return;
    let active = true;
    let instance: MapInstance | undefined;
    setProblem('');
    void openMapLibrary().then((api) => {
      if (!active || !element.current) return;
      instance = new api.Map(element.current, {
        mapStyle: 'amap://styles/normal', viewMode: '2D', zoom: 4, center: [china.lng, china.lat],
      });
      instance.on('click', (event) => handlers.current.point({ lat: event.lnglat.getLat(), lng: event.lnglat.getLng() }));
      setMap({ api, instance });
    }).catch((error) => { if (active) setProblem(error.message); });
    return () => { active = false; instance?.destroy(); };
  }, [attempt]);

  useEffect(() => {
    if (!map) return;
    map.instance.setZoomAndCenter(zoom, [center.lng, center.lat]);
  }, [map, center.lng, center.lat, zoom]);
  const pinKey = pins.map((pin) => `${pin.id}:${pin.lng}:${pin.lat}:${pin.title}`).join('|');
  useEffect(() => {
    if (!map) return;
    const markers = pins.map((pin) => {
      const icon = document.createElement('img');
      icon.src = markerIcon;
      icon.width = 24;
      icon.height = 24;
      icon.alt = '';
      const marker = new map.api.Marker({ position: [pin.lng, pin.lat], title: pin.title, content: icon, anchor: 'bottom-center' });
      marker.on('click', () => handlers.current.open(pin.id));
      return marker;
    });
    map.instance.add(markers);
    return () => map.instance.remove(markers);
  }, [map, pinKey]);

  return weapp ? <NativeMap className="journal-map" longitude={center.lng} latitude={center.lat} scale={zoom} onError={() => setProblem('地图加载失败。')}
    markers={pins.map((pin, index) => ({ id: index + 1, longitude: pin.lng, latitude: pin.lat, title: pin.title,
      iconPath: markerIcon, width: 24, height: 24, anchor: { x: 0.5, y: 1 } }))}
    onMarkerTap={(event) => { const pin = pins[Number(event.detail.markerId) - 1]; if (pin) open(pin.id); }}
    onTap={(event) => {
      if (Number.isFinite(event.detail?.latitude) && Number.isFinite(event.detail?.longitude)) {
        point({ lat: event.detail.latitude, lng: event.detail.longitude });
      }
    }} /> : <div className="journal-map-shell">
    <div ref={element} className="journal-map" aria-label="足迹地图" />
    {problem ? <View className="journal-map-empty">
      <Text className="journal-heading">足迹地图</Text><Text className="journal-meta">{problem}</Text>
      <ButtonBase onClick={() => { setMap(undefined); setAttempt((value) => value + 1); }}>重试</ButtonBase>
    </View> : null}
  </div>;
}

export default function Footprints({ journal, externalId }: { journal: Journal; externalId: string }) {
  const [filter, setFilter] = useState('全部');
  const [city, setCity] = useState('');
  const [activeId, setActiveId] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<JournalValue>({});
  const [center, setCenter] = useState<Location>(china);
  const [zoom, setZoom] = useState(4);
  const [word, setWord] = useState('');
  const [region, setRegion] = useState('');
  const [matches, setMatches] = useState<Poi[]>([]);
  const [page, setPage] = useState(0);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);
  const list = journal.items.filter((item) => item.kind === 'footprint')
    .sort((a, b) => (b.on ?? '').localeCompare(a.on ?? ''));
  const cities = [...new Map(list.filter((item) => item.cityCode || item.city).map((item) =>
    [item.cityCode || item.city || '', item])).entries()];
  const visible = list.filter((item) => (!city || (item.cityCode || item.city) === city) &&
    (filter === '全部' || (filter === '旅行') === (item.category === 'travel')));
  const photo = usePhotoUrls(visible.slice(0, 30).concat(list.filter(({ id }) => id === activeId)));
  const active = list.find(({ id }) => id === activeId);
  const pins = visible.flatMap((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng)
    ? [{ id: item.id, lat: item.lat!, lng: item.lng!, title: item.title ?? '足迹' }] : []);
  const paired = Boolean(journal.snapshot?.homeId);
  function show(item: JournalItem) {
    setEditing(false); setActiveId(item.id); setError('');
    if (Number.isFinite(item.lat) && Number.isFinite(item.lng)) { setCenter({ lat: item.lat!, lng: item.lng! }); setZoom(13); }
  }
  useEffect(() => {
    const found = list.find(({ id }) => id === externalId);
    if (found) show(found);
  }, [externalId, list.some(({ id }) => id === externalId)]);

  function newPoint(point?: Location | Poi) {
    setActiveId('');
    setEditing(true);
    setPicking(false);
    setError('');
    setDraft({ on: localDate(), category: 'food', rating: 5, photos: [], ...point });
    if (point) { setCenter(point); setZoom(13); }
  }
  function patch(value: JournalValue) { setDraft((current) => ({ ...current, ...value })); }
  async function search(number: number) {
    if (word.trim().length < 2 || busy) return;
    setBusy(true); setError(''); setSearched(false);
    try {
      const results = await householdCall<Poi[]>({ action: 'journal.poi.search', query: word.trim(), city: region.trim(), page: number });
      setMatches((current) => number > 1 ? [...current, ...results] : results);
      setPage(results.length === 15 ? number : 0); setSearched(true);
    } catch (failure) {
      setMatches([]); setPage(0);
      setError(journal.snapshot ? (failure instanceof Error ? failure.message : '搜索失败。') : '高德搜索需要先在「我的 → 家庭」完成授权。');
    } finally { setBusy(false); }
  }
  async function save() {
    setError('');
    if (!draft.title?.trim() || !draft.on || !draft.rating || !Number.isFinite(draft.lat) || !Number.isFinite(draft.lng) ||
      Math.abs(draft.lat!) > 90 || Math.abs(draft.lng!) > 180) {
      setError('请选择地点，填写名称、日期与评分。');
      return;
    }
    setBusy(true);
    try {
      const next = await journal.save('footprint', draft, { item: active, shared: active ? isFamily(active) : paired });
      show(next);
    } catch (failure) { setError(failure instanceof Error ? failure.message : '没能保存足迹。'); }
    finally { setBusy(false); }
  }

  return <View className="journal-stack journal-editorial">
    <View className="journal-section-head">
      <View><Text className="journal-heading" ariaRole="heading">我们的足迹</Text><Text className="journal-meta">点亮 {cities.length} 座城市 · {list.length} 条足迹</Text></View>
      <ButtonBase variant="solid" onClick={() => newPoint()}>记录足迹</ButtonBase>
    </View>
    <MapCanvas pins={pins} center={center} zoom={zoom} open={(id) => {
      const target = list.find((item) => item.id === id);
      if (target) show(target);
    }} point={(location) => { if (picking) newPoint(location); }} />
    {picking ? <Text className="journal-meta" ariaRole="status">点击地图选择地点。</Text> : null}
    <View className="together-actions">
      <ButtonBase variant="link" onClick={() => { setCenter(china); setZoom(4); setCity(''); }}>全国</ButtonBase>
      {cities.map(([key, item]) => <ButtonBase key={key} variant={city === key ? 'solid' : 'outline'} onClick={() => {
        setCity(key); setCenter({ lat: item.lat!, lng: item.lng! }); setZoom(10);
      }}>{item.city || '已点亮城市'}</ButtonBase>)}
    </View>
    <Choices values={['全部', '美食', '旅行']} value={filter} onChange={setFilter} />
    {!visible.length ? <Text className="journal-meta">{list.length ? '这个筛选下没有足迹' : '还没有足迹'}</Text> : null}
    {visible.map((item) => <View key={item.id} className="journal-panel journal-place">
      <ButtonBase variant="row" onClick={() => show(item)}><View>
        <Text className="journal-row-name">{item.title}</Text>
        <Text className="journal-meta">{item.city} · {item.category === 'travel' ? '旅行' : '美食'} · {item.on}</Text>
      </View><Text className="journal-count">{item.rating} 星</Text></ButtonBase>
    </View>)}
    <BottomSheet title={editing ? '记录足迹' : active?.title ?? '足迹详情'} open={Boolean(editing || active)}
      onOpenChange={(open) => { if (!open && !busy) { setEditing(false); setActiveId(''); setError(''); } }}
      footer={editing ? <ButtonBase disabled={busy} variant="solid" onClick={() => { void save(); }}>保存足迹</ButtonBase> : null}>
      {editing ? <View className="together-sheet-body">
        <SearchInput value={word} placeholder="搜索高德地点" onChange={setWord} />
        <Field label="城市（选填）" value={region} max={40} onChange={setRegion} />
        <View className="together-actions">
          <ButtonBase disabled={busy || word.trim().length < 2} onClick={() => { void search(1); }}>搜索地点</ButtonBase>
          <ButtonBase variant="link" onClick={() => { setEditing(false); setActiveId(''); setPicking(true); }}>在地图上选点</ButtonBase>
        </View>
        {searched && !matches.length ? <Text className="journal-meta">没有找到地点，试试另一个名称。</Text> : null}
        {matches.map((item, index) => <ButtonBase key={item.poiId ?? index} variant="row"
          onClick={() => { patch(item); setMatches([]); setPage(0); setSearched(false); setError(''); }}>
          <View><Text>{item.title}</Text><Text className="journal-meta">{item.address}</Text></View>
        </ButtonBase>)}
        {page ? <ButtonBase variant="link" disabled={busy} onClick={() => { void search(page + 1); }}>加载更多地点</ButtonBase> : null}
        <Field label="地点名称" value={draft.title ?? ''} onChange={(title) => patch({ title })} />
        <Field label="城市" value={draft.city ?? ''} max={60} onChange={(cityName) => patch({ city: cityName })} />
        {!draft.poiId && <View className="journal-pair">
          <Field label="纬度" value={draft.lat?.toString() ?? ''} onChange={(lat) => patch({ lat: lat ? Number(lat) : undefined })} />
          <Field label="经度" value={draft.lng?.toString() ?? ''} onChange={(lng) => patch({ lng: lng ? Number(lng) : undefined })} />
        </View>}
        <DateField label="到访日期" value={draft.on ?? ''} onChange={(on) => patch({ on })} />
        <Choices values={['美食', '旅行']} value={draft.category === 'travel' ? '旅行' : '美食'}
          onChange={(value) => patch({ category: value === '旅行' ? 'travel' : 'food' })} />
        <Choices values={['1 星', '2 星', '3 星', '4 星', '5 星']} value={`${draft.rating ?? 5} 星`}
          onChange={(value) => patch({ rating: Number(value[0]) })} />
        <Textarea className="together-field journal-textarea" ariaLabel="写评价" placeholder="写点评价（选填）"
          value={draft.body ?? ''} maxlength={1000} onInput={(event) => patch({ body: event.detail.value })} />
        <Photos photos={draft.photos ?? []} getUrl={photo} onChange={(photos) => patch({ photos })} />
      </View> : active ? <View className="together-sheet-body">
        <Text className="journal-meta">{active.city} · {active.on} · {active.rating} 星</Text>
        {active.address ? <Text className="journal-meta">{active.address}</Text> : null}
        {active.body ? <Text className="journal-body">{active.body}</Text> : null}
        <View className="journal-gallery">{active.photos?.map((id) => photo(id) ? <ButtonBase key={id}
          variant="ghost" label="查看合照" onClick={() => {
            const urls = (active.photos ?? []).map(photo).filter((url): url is string => Boolean(url));
            void Taro.previewImage({ current: photo(id), urls });
          }}><Image className="journal-photo" mode="aspectFill" src={photo(id) ?? ''} /></ButtonBase> : null)}</View>
        {(active.actor === 'local' || active.actor === journal.snapshot?.actor) ? <ButtonBase onClick={() => {
          setDraft(active); setEditing(true);
        }}>编辑足迹</ButtonBase> : null}
      </View> : null}
      {error ? <Text className="journal-error" ariaRole="status">{error}</Text> : null}
    </BottomSheet>
  </View>;
}
