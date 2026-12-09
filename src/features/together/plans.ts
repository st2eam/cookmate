import Taro from '@tarojs/taro';
import { newLocalId, readLocal, updateLocal, upsert } from './local';

export interface Plan {
  id: string;
  title: string;
  activityId?: string;
  scheduledAt?: string;
  completedAt?: string;
  note?: string;
  place?: string;
  photo?: string;
  recordPlace?: string;
  recordOnly?: boolean;
  recipeId?: string;
  scheduledInstant?: string;
  sharedPlanId?: string;
  taskSource?: 'recipe' | 'chore';
}

export function readPlans() {
  return readLocal().plans;
}

function updatePlans(update: (plans: Plan[]) => Plan[]) {
  return updateLocal((data) => {
    const plans = update(data.plans);
    return plans === data.plans ? data : { ...data, plans };
  })?.plans ?? null;
}

export function savePlan(plan: Plan) {
  return updatePlans((plans) => upsert(plans, plan));
}

export function undoCompletion(id: string, completedAt: string) {
  return updatePlans((plans) => plans.map((plan) =>
    plan.id === id && plan.completedAt === completedAt ? { ...plan, completedAt: undefined } : plan));
}

export function saveSuggestedPlan(title: string, activityId: string) {
  return updatePlans((plans) => plans.some((plan) => plan.activityId === activityId && !plan.completedAt)
    ? plans
    : [...plans, newPlan(title, activityId)]);
}

export function newPlan(title: string, activityId?: string): Plan {
  return { id: newLocalId(), title, activityId };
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

export function planTime(plan: Pick<Plan, 'scheduledAt' | 'scheduledInstant'>) {
  return new Date(plan.scheduledInstant ?? plan.scheduledAt ?? '').getTime();
}

export function planGroups(plans: Plan[], now: number) {
  const open = plans.filter(({ completedAt, sharedPlanId, recordOnly }) => !completedAt && !sharedPlanId && !recordOnly);
  const timed = open.filter(({ scheduledAt }) => scheduledAt).sort((a, b) => planTime(a) - planTime(b));
  return [
    { label: '待改期', plans: timed.filter((plan) => planTime(plan) < now) },
    { label: '已排期', plans: timed.filter((plan) => planTime(plan) >= now) },
    { label: '时间待定', plans: open.filter(({ scheduledAt }) => !scheduledAt).reverse() },
  ];
}

export async function exportAppointment(plan: Plan) {
  if (!plan.scheduledAt) return;
  if (process.env.TARO_ENV === 'weapp') {
    await Taro.setClipboardData({ data: [plan.title, formatDateTime(plan.scheduledAt), plan.place].filter(Boolean).join('\n') });
    return;
  }
  const escape = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const instant = (value: number) => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const start = planTime(plan);
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cookmate//Plans//ZH', 'BEGIN:VEVENT',
    `UID:${escape(plan.id)}@cookmate`, `DTSTAMP:${instant(Date.now())}`,
    `DTSTART:${instant(start)}`, `DTEND:${instant(start + 3600000)}`, `SUMMARY:${escape(plan.title)}`,
    ...(plan.place ? [`LOCATION:${escape(plan.place)}`] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT30M', `DESCRIPTION:${escape(plan.title)}`,
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ];
  const encoder = new TextEncoder();
  const folded = lines.map((line) => {
    let output = '';
    let bytes = 0;
    for (const character of line) {
      const size = encoder.encode(character).length;
      if (bytes + size > 75) {
        output += '\r\n ';
        bytes = 1;
      }
      output += character;
      bytes += size;
    }
    return output;
  });
  const file = new Blob([folded.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'Cookmate.ics';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
