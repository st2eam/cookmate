import { useEffect, useState } from 'react';
import type { Entry } from '../../package-recipe/entries';
import type { CatalogData } from './catalog';
import { readRecipeCache, removeRecipeCache, writeRecipeCache } from './offline';
import type { ShoppingData } from './shopping';

interface Resources {
  catalog: CatalogData;
  shopping: ShoppingData;
  entry: Entry | null;
}

type Resource = keyof Resources;
type LoadResult<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T; offline?: boolean };

const requests = new Map<string, Promise<unknown>>();
const dataRoot = './recipe-data/v1';

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const pending = requests.get(key);
  if (pending) return pending as Promise<T>;

  const request = load().catch((error) => {
    requests.delete(key);
    throw error;
  });
  requests.set(key, request);
  return request;
}

async function fetchJson(path: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${dataRoot}/${path}`, {
      cache: path === 'current.json' ? 'no-cache' : 'default',
      signal: controller.signal,
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Recipe data request failed (${response.status})`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function loadRevision() {
  const manifest = await fetchJson('current.json');
  const revision = manifest && typeof manifest === 'object' && 'revision' in manifest ? manifest.revision : undefined;
  if (typeof revision !== 'string' || !/^[a-f0-9]{16}$/.test(revision)) {
    throw new Error('Invalid recipe snapshot revision');
  }
  return revision;
}

async function loadH5(resource: Resource, id: string) {
  const revision = await cached('revision', loadRevision);
  const path = resource === 'entry' ? `entry/${id}` : resource;
  const data = await fetchJson(`${revision}/${path}.json`);
  if (data !== null) return { data, revision };

  // GitHub Pages can retire an older snapshot while a tab is still open.
  requests.delete('revision');
  const current = await cached('revision', loadRevision);
  return { data: current === revision ? null : await fetchJson(`${current}/${path}.json`), revision: current };
}

async function load<K extends Resource>(resource: K, id: string): Promise<Resources[K]> {
  if (resource === 'entry' && !/^[a-z0-9-]+$/.test(id)) return null as Resources[K];

  let data: unknown;
  let revision: string | undefined;
  if (process.env.TARO_ENV === 'weapp') {
    const { result } = await wx.cloud.callFunction({ name: 'recipe-data', data: { resource, id } });
    revision = result && typeof result === 'object' && 'revision' in result && typeof result.revision === 'string'
      ? result.revision : undefined;
    data = result && typeof result === 'object' && 'data' in result ? result.data : undefined;
  } else {
    ({ data, revision } = await loadH5(resource, id));
  }

  if (resource === 'entry' && data === null) {
    removeRecipeCache(`${resource}:${id}`);
    return data as Resources[K];
  }
  if (!data || typeof data !== 'object') throw new Error('Invalid recipe data response');
  if (resource === 'entry' ? !('id' in data) || data.id !== id : !('schemaVersion' in data) || data.schemaVersion !== 1) {
    throw new Error('Unexpected recipe data response');
  }
  writeRecipeCache(`${resource}:${id}`, data, revision);
  return data as Resources[K];
}

export function useRecipeResource<K extends Resource>(resource: K, id = '', enabled = true) {
  const key = `${resource}:${id}`;
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{ key: string; attempt: number; result: LoadResult<Resources[K]> }>();

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    cached(key, () => load(resource, id)).then(
      (data) => { if (active) setResponse({ key, attempt, result: { status: 'ready', data } }); },
      () => {
        if (!active) return;
        const previous = readRecipeCache(key) as Resources[K] | undefined;
        setResponse({ key, attempt, result: previous === undefined
          ? { status: 'error' } : { status: 'ready', data: previous, offline: true } });
      },
    );
    return () => { active = false; };
  }, [resource, id, enabled, key, attempt]);

  const result: LoadResult<Resources[K]> = enabled && response?.key === key && response.attempt === attempt
    ? response.result
    : { status: 'loading' };
  return { result, retry: () => {
    requests.delete(key);
    if (process.env.TARO_ENV === 'h5') requests.delete('revision');
    setAttempt((previous) => previous + 1);
  } };
}
