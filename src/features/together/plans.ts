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

export function readPlans(): Plan[] {
  try {
    const value: unknown = Taro.getStorageSync(storageKey);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function savePlan(plan: Plan) {
  const plans = readPlans();
  const next = plans.some(({ id }) => id === plan.id)
    ? plans.map((item) => item.id === plan.id ? plan : item)
    : [...plans, plan];

  try {
    Taro.setStorageSync(storageKey, next);
    return next;
  } catch {
    void Taro.showToast({ title: '保存失败，请重试', icon: 'none' });
    return null;
  }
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
