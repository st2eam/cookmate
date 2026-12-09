import Taro from '@tarojs/taro';

export const journalRoute = '/pages/journal/index';
export const homeRoute = '/pages/home/index';
export const profileRoute = '/pages/profile/index';
export type HomeSection = 'catalog' | 'plans' | 'chores' | 'rewards' | 'coupons' | 'stock' | 'family';
type Listener = (section: HomeSection, target?: string) => void;

let intent: HomeSection | undefined;
let targetIntent: string | undefined;
const listeners = new Set<Listener>();

export function takeHomeSection() {
  const next = intent;
  intent = undefined;
  return next;
}

export function takeHomeTarget() {
  const next = targetIntent;
  targetIntent = undefined;
  return next;
}

export function observeHomeSection(listener: Listener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export async function openHomeSection(section: HomeSection, target?: string) {
  intent = section;
  targetIntent = target;
  for (const listener of listeners) listener(section, target);
  try {
    await Taro.switchTab({ url: homeRoute });
  } catch {
    intent = undefined;
    targetIntent = undefined;
    void Taro.showToast({ title: '页面打开失败，请重试', icon: 'none' });
  }
}
