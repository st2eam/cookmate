import Taro from '@tarojs/taro';

export interface Plan {
  id: string;
  title: string;
  activityId?: string;
  scheduledAt?: string;
  completedAt?: string;
  note?: string;
}

const storageKey = 'cookmate.together.plans.v1';

function storedPlans(): Plan[] {
  const value: unknown = Taro.getStorageSync(storageKey);
  if (Array.isArray(value)) return value;
  // Taro H5 also returns an empty value when accessing or parsing localStorage fails.
  if (process.env.TARO_ENV === 'h5' && window.localStorage.getItem(storageKey) !== null) {
    throw new Error('Unreadable plan storage');
  }
  return [];
}

export function readPlans(): Plan[] {
  try {
    return storedPlans();
  } catch {
    return [];
  }
}

function updatePlans(update: (plans: Plan[]) => Plan[]) {
  try {
    const plans = storedPlans();
    const next = update(plans);
    if (next !== plans) Taro.setStorageSync(storageKey, next);
    return next;
  } catch {
    void Taro.showToast({ title: '保存失败，请重试', icon: 'none' });
    return null;
  }
}

export function savePlan(plan: Plan) {
  return updatePlans((plans) => plans.some(({ id }) => id === plan.id)
    ? plans.map((item) => item.id === plan.id ? plan : item)
    : [...plans, plan]);
}

export function saveSuggestedPlan(title: string, activityId: string) {
  return updatePlans((plans) => plans.some((plan) => plan.activityId === activityId && !plan.completedAt)
    ? plans
    : [...plans, newPlan(title, activityId)]);
}

export function newPlan(title: string, activityId?: string): Plan {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, title, activityId };
}

export function localDate(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function formatDay(date: Date) {
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  return `${date.getMonth() + 1}月${date.getDate()}日 周${weekdays[date.getDay()]}`;
}

export function formatDateTime(value: string) {
  return `${formatDay(new Date(value))} · ${value.slice(11, 16)}`;
}

export function relativePlanDay(value: string, today: Date) {
  const day = value.slice(0, 10);
  if (day === localDate(today)) return '今天';
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 12);
  return day === localDate(tomorrow) ? '明天' : null;
}

export function isFuturePlanTime(value: string, now: number) {
  const scheduled = new Date(value);
  if (!(scheduled.getTime() > now)) return false;
  const clock = [scheduled.getHours(), scheduled.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':');
  return `${localDate(scheduled)}T${clock}` === value;
}
