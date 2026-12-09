import Taro, { useDidHide, useDidShow } from '@tarojs/taro';
import { useCallback, useEffect, useRef, useState } from 'react';
import { householdCall, householdMutation, type Snapshot } from '../together/household';
import { newLocalId, upsert } from '../together/local';

export const themes = ['forest', 'rose', 'ink'] as const;
export const moduleOrder = ['anniversary', 'mood', 'feed', 'idea'] as const;
export type ModuleKey = typeof moduleOrder[number];
export type Kind = 'profile' | 'appearance' | 'relationship' | 'anniversary' | 'mood' | 'diary' | 'footprint'
  | 'comment' | 'reaction' | 'reward' | 'coupon' | 'wallet' | 'ledger' | 'photo';
export interface JournalValue {
  title?: string;
  body?: string;
  on?: string;
  time?: string;
  photos?: string[];
  mood?: string;
  weather?: string;
  placeId?: string;
  parentId?: string;
  calendar?: 'solar' | 'lunar';
  month?: number;
  day?: number;
  pinned?: boolean;
  leap?: boolean;
  theme?: typeof themes[number];
  cover?: 'linen' | 'forest' | 'photo';
  order?: ModuleKey[];
  hidden?: ModuleKey[];
  rating?: number;
  category?: 'food' | 'travel';
  lat?: number;
  lng?: number;
  poiId?: string;
  city?: string;
  cityCode?: string;
  address?: string;
  points?: number;
  fulfiller?: string;
  removed?: boolean;
  photoId?: string;
}
export interface JournalItem extends JournalValue {
  id: string;
  kind: Kind;
  actor: string;
  scope: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  status?: 'available' | 'requested' | 'fulfilled' | 'expired';
  amount?: number;
  reason?: string;
  expires?: number;
  balance?: number;
}
export interface Poi {
  poiId?: string; title: string; lat: number; lng: number; city: string; cityCode: string; address: string;
}

const key = 'cookmate.journal.v1';
const listeners = new Set<() => void>();

export function localJournal(): JournalItem[] {
  try {
    const stored: unknown = Taro.getStorageSync(key);
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function writeLocalJournal(items: JournalItem[]) {
  Taro.setStorageSync(key, items);
  for (const notify of listeners) notify();
}

export function isFamily(item: JournalItem) {
  return item.scope.startsWith('home:');
}

async function cloudList(shared: boolean) {
  const items: JournalItem[] = [];
  let offset: number | null = 0;
  while (offset !== null) {
    const response: { items: JournalItem[]; next: number | null } =
      await householdCall({ action: 'journal.read', shared, offset });
    items.push(...response.items);
    offset = response.next;
  }
  return items;
}

async function putPhotos(photos: string[], shared: boolean) {
  const ids: string[] = [];
  for (const photo of photos) {
    const id = photo.startsWith('data:') ?
      (await householdCall<{ id: string }>({ action: 'journal.photo.put', shared, data: photo })).id : photo;
    ids.push(id);
  }
  return ids;
}

export function useJournal(snapshot?: Snapshot) {
  const actor = snapshot?.actor;
  const homeId = snapshot?.homeId;
  const access = actor ? `${actor}:${homeId ?? ''}` : '';
  const [local, setLocal] = useState(localJournal);
  const [remote, setRemote] = useState<{ access: string; items: JournalItem[] }>();
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(true);
  const sequence = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++sequence.current;
    if (!access) return;
    try {
      const [personal, family] = await Promise.all([cloudList(false), homeId ? cloudList(true) : []]);
      if (current !== sequence.current) return;
      setRemote({ access, items: [...personal, ...family] });
      setError('');
    } catch {
      if (current === sequence.current) setError('云端内容暂时无法更新。');
    }
  }, [access, homeId]);

  useDidShow(() => { setLocal(localJournal()); setVisible(true); });
  useDidHide(() => setVisible(false));
  // Keep draft data responsive when another page writes to the same local store.
  useEffect(() => {
    const update = () => setLocal(localJournal());
    listeners.add(update);
    return () => { listeners.delete(update); };
  }, []);
  useEffect(() => {
    if (!visible) return;
    void refresh();
    const timer = setInterval(() => { void refresh(); }, 30_000);
    return () => { sequence.current++; clearInterval(timer); };
  }, [refresh, visible]);
  useEffect(() => {
    if (process.env.TARO_ENV !== 'h5') return;
    const visibility = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, []);

  async function save(kind: Kind, value: JournalValue, { shared = false, item, remove = false, op }: {
    shared?: boolean; item?: JournalItem; remove?: boolean; op?: string;
  } = {}) {
    if (shared && !homeId) throw new Error('请先在「我的」建立双人家庭。');
    if (item?.scope === 'local' || (!actor && !shared)) {
      const rows = localJournal();
      const stable = ['profile', 'appearance', 'relationship'].includes(kind)
        ? kind : kind === 'mood' ? `mood:${value.on}` : newLocalId();
      const id = item?.id ?? stable;
      const stored = rows.find((row) => row.id === id);
      const at = new Date().toISOString();
      const next: JournalItem = { ...value, id, kind, actor: 'local', scope: 'local', version: (stored?.version ?? 0) + 1,
        updatedAt: at, createdAt: stored?.createdAt ?? at, removed: remove };
      writeLocalJournal(upsert(rows, next));
      return next;
    }
    const data = value.photos ? { ...value, photos: await putPhotos(value.photos, shared) } : value;
    const next = await householdMutation<JournalItem>({
      action: 'journal.save', kind, value: data, shared, id: item?.id, version: item?.version, remove,
    }, op);
    setRemote((current) => ({ access, items: upsert(current?.access === access ? current.items : [], next) }));
    return next;
  }

  return {
    items: [...(remote?.access === access ? remote.items : []), ...local].filter(({ removed }) => !removed),
    refresh, save, error: access ? error : '', snapshot,
  };
}

export type Journal = ReturnType<typeof useJournal>;

export function usePhotoUrls(items: JournalItem[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const stamp = items.flatMap((item) => item.photos?.filter((id) => !id.startsWith('data:'))
    .map((id) => `${isFamily(item) ? 1 : 0}:${id}`) ?? []).sort().join('|');
  useEffect(() => {
    if (!stamp) { setUrls({}); return; }
    let active = true;
    const resolve = async () => {
      const next: Record<string, string> = {};
      for (const shared of [false, true]) {
        const start = shared ? '1:' : '0:';
        const ids = [...new Set(stamp.split('|').filter((key) => key.startsWith(start)).map((key) => key.slice(2)))];
        for (let index = 0; index < ids.length; index += 30) {
          Object.assign(next, await householdCall<Record<string, string>>({
            action: 'journal.photo.urls', shared, ids: ids.slice(index, index + 30),
          }));
        }
      }
      if (active) setUrls(next);
    };
    const run = () => { void resolve().catch(() => { if (active) setUrls({}); }); };
    setUrls({});
    run();
    const timer = setInterval(run, 8 * 60_000);
    return () => { active = false; clearInterval(timer); };
  }, [stamp]);
  const allowed = new Set(stamp.split('|').map((key) => key.slice(2)));
  return (id: string) => id.startsWith('data:') ? id : allowed.has(id) ? urls[id] : undefined;
}

const themeKey = 'cookmate.theme.v1';

export function useStudioTheme() {
  const read = () => {
    try {
      const value: unknown = Taro.getStorageSync(themeKey);
      return typeof value === 'string' && themes.some((theme) => theme === value) ? value : 'forest';
    } catch {
      return 'forest';
    }
  };
  const [theme, setTheme] = useState(read);
  useDidShow(() => setTheme(read()));
  useEffect(() => {
    const update = () => setTheme(read());
    listeners.add(update);
    return () => { listeners.delete(update); };
  }, []);
  return theme;
}

export function rememberTheme(theme: JournalValue['theme']) {
  if (!theme) return;
  try {
    if (Taro.getStorageSync(themeKey) === theme) return;
    Taro.setStorageSync(themeKey, theme);
    for (const notify of listeners) notify();
  } catch {
    // Appearance remains available in the current profile.
  }
}
