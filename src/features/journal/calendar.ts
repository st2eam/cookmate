import { Lunar, LunarYear, Solar } from 'lunar-typescript';
import { calendarDay } from '../together/local';
import { localDate } from '../together/plans';

const dayMs = 86_400_000;

export interface AnniversaryRule {
  on?: string;
  calendar?: 'solar' | 'lunar';
  month?: number;
  day?: number;
  leap?: boolean;
}

export function nextAnniversary(rule: AnniversaryRule, today: Date) {
  const current = localDate(today);
  if (rule.calendar === 'lunar') {
    if (!rule.month || !rule.day) return '';
    const year = Solar.fromDate(today).getLunar().getYear();
    const lunarMonth = rule.leap ? -rule.month : rule.month;
    for (let candidate = year; candidate <= year + 40; candidate++) {
      const month = LunarYear.fromYear(candidate).getMonth(lunarMonth);
      if (!month) continue;
      const result = Lunar.fromYmd(candidate, lunarMonth, Math.min(rule.day, month.getDayCount())).getSolar().toYmd();
      if (result >= current) return result;
    }
    return '';
  }
  if (!rule.on || !Number.isFinite(calendarDay(rule.on))) return '';
  const [startYear, month, day] = rule.on.split('-').map(Number);
  const year = Math.max(today.getFullYear(), startYear);
  const date = (candidate: number) => {
    const count = new Date(candidate, month, 0).getDate();
    return localDate(new Date(candidate, month - 1, Math.min(day, count), 12));
  };
  const result = date(year);
  return result >= current ? result : date(year + 1);
}

export function daysTo(on: string, today: Date) {
  return calendarDay(on) - calendarDay(localDate(today));
}

export function togetherText(start: string, time: string, today: Date, mode: 'day' | 'calendar' | 'live') {
  if (mode === 'day') return `第 ${Math.max(1, 1 - daysTo(start, today))} 天`;
  const from = new Date(`${start}T${time || '00:00'}`);
  const elapsed = Math.max(0, today.getTime() - from.getTime());
  if (mode === 'live') {
    const two = (value: number) => String(value).padStart(2, '0');
    return `${Math.floor(elapsed / dayMs)} 天 ${two(Math.floor(elapsed / 3600000) % 24)}:${two(Math.floor(elapsed / 60000) % 60)}:${two(Math.floor(elapsed / 1000) % 60)}`;
  }
  let months = Math.max(0, (today.getFullYear() - from.getFullYear()) * 12 + today.getMonth() - from.getMonth());
  const anchor = (count: number) => {
    const limit = new Date(from.getFullYear(), from.getMonth() + count + 1, 0).getDate();
    return new Date(from.getFullYear(), from.getMonth() + count, Math.min(from.getDate(), limit), 12);
  };
  if (months && localDate(anchor(months)) > localDate(today)) months--;
  return `${Math.floor(months / 12)} 年 ${months % 12} 月 ${Math.max(0, -daysTo(localDate(anchor(months)), today))} 天`;
}

export function monthDays(year: number, month: number) {
  const start = new Date(year, month, 1, 12);
  return [
    ...Array.from({ length: (start.getDay() + 6) % 7 }, () => ''),
    ...Array.from({ length: new Date(year, month + 1, 0).getDate() },
      (_, index) => localDate(new Date(year, month, index + 1, 12))),
  ];
}
