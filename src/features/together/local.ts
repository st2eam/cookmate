import Taro from '@tarojs/taro';
import type { Plan } from './plans';

export interface ChoreTemplate { id: string; title: string }
export interface ChoreLog { id: string; templateId: string; title: string; completedAt: string }
export interface StockBatch {
  id: string;
  title: string;
  purchasedOn: string;
  quantity: number;
  unit: string;
  expiresOn?: string;
}
export interface Preferences {
  homeFirst: 'schedule' | 'suggestion' | 'automatic';
  cookingContrast: boolean;
}
export interface LocalData {
  plans: Plan[];
  templates: ChoreTemplate[];
  chores: ChoreLog[];
  stock: StockBatch[];
  preferences: Preferences;
}

const key = 'cookmate.personal.v1';
const defaults: LocalData = {
  plans: [],
  templates: [
    { id: 'dishes', title: '洗碗' },
    { id: 'trash', title: '倒垃圾' },
    { id: 'stove', title: '擦灶台' },
  ],
  chores: [],
  stock: [],
  preferences: { homeFirst: 'automatic', cookingContrast: false },
};

function loadLocal(): LocalData {
  const saved: unknown = Taro.getStorageSync(key);
  if (saved && typeof saved === 'object' && 'plans' in saved && Array.isArray(saved.plans)) {
    return { ...defaults, ...saved } as LocalData;
  }
  if (process.env.TARO_ENV === 'h5' && window.localStorage.getItem(key) !== null) {
    throw new Error('Unreadable Cookmate data');
  }
  const old: unknown = Taro.getStorageSync('cookmate.together.plans.v1');
  if (!Array.isArray(old) && process.env.TARO_ENV === 'h5' &&
      window.localStorage.getItem('cookmate.together.plans.v1') !== null) {
    throw new Error('Unreadable plan storage');
  }
  return { ...defaults, plans: Array.isArray(old) ? old : [] };
}

export function readLocal() {
  try {
    return loadLocal();
  } catch {
    return defaults;
  }
}

export function updateLocal(update: (data: LocalData) => LocalData): LocalData | null {
  try {
    const data = loadLocal();
    const next = update(data);
    if (next !== data) Taro.setStorageSync(key, next);
    return next;
  } catch {
    void Taro.showToast({ title: '保存失败，请检查存储空间', icon: 'none' });
    return null;
  }
}

export function upsert<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some(({ id }) => id === item.id)
    ? items.map((current) => current.id === item.id ? item : current)
    : [...items, item];
}

export function newLocalId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function calendarDay(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
    ? date.getTime() / 86400000 : NaN;
}

export function expiryDays(batch: StockBatch, today: string) {
  return batch.expiresOn ? calendarDay(batch.expiresOn) - calendarDay(today) : Infinity;
}

export function subtractQuantity(quantity: number, used: number) {
  return Math.round((quantity - used) * 1000) / 1000;
}

export function stockQuantity(value: string) {
  const quantity = Number(value.trim());
  return /^(?:\d+|\d*\.\d{1,3})$/.test(value.trim()) && quantity > 0 && quantity <= 1e6 ? quantity : NaN;
}
