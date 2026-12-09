import Taro from '@tarojs/taro';

const storageKey = 'cookmate.recipe-cache.v1';
const limit = 1_500_000;
interface CachedResource { key: string; value: unknown; revision?: string }

function stored(): CachedResource[] {
  try {
    const items: unknown = Taro.getStorageSync(storageKey);
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export function readRecipeCache(key: string) {
  return stored().find((entry) => entry.key === key)?.value;
}

export function writeRecipeCache(key: string, value: unknown, revision?: string) {
  try {
    // Keep the catalog, shopping and details from the same known snapshot.
    const items = [{ key, value, revision }, ...stored().filter((entry) =>
      entry.key !== key && (!revision || entry.revision === revision))];
    const bounded: CachedResource[] = [];
    let free = limit;
    for (const item of items) {
      const size = JSON.stringify(item).length * 2;
      if (size > free) continue;
      free -= size;
      bounded.push(item);
    }
    Taro.setStorageSync(storageKey, bounded);
  } catch {
    // Storage limits must not interrupt online recipe reading.
  }
}

export function removeRecipeCache(key: string) {
  try {
    Taro.setStorageSync(storageKey, stored().filter((entry) => entry.key !== key));
  } catch {
    // The server result is still authoritative for the current visit.
  }
}
