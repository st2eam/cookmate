import Taro from '@tarojs/taro';
import { useEffect, useState } from 'react';

const key = 'cookmate.accessibility.reduce-motion';
const listeners = new Set<(value: boolean) => void>();

export function readReduceMotion() {
  try { return Taro.getStorageSync(key) === true; } catch { return false; }
}

export function saveReduceMotion(value: boolean) {
  Taro.setStorageSync(key, value);
  listeners.forEach((listener) => listener(value));
}

export function useReduceMotion() {
  const [system, setSystem] = useState(false);
  const [preference, setPreference] = useState(readReduceMotion);

  useEffect(() => {
    listeners.add(setPreference);
    const media = process.env.TARO_ENV === 'h5' ? window.matchMedia('(prefers-reduced-motion: reduce)') : undefined;
    const update = () => setSystem(Boolean(media?.matches));
    update();
    media?.addEventListener('change', update);
    return () => {
      listeners.delete(setPreference);
      media?.removeEventListener('change', update);
    };
  }, []);

  return preference || system;
}
