import Taro from '@tarojs/taro';
import type { JournalValue } from './model';

interface DiaryDraft { value: JournalValue; shared: boolean; version?: number }

export function readDiaryDraft(key: string): DiaryDraft | undefined {
  try {
    const stored: unknown = Taro.getStorageSync(key);
    if (stored && typeof stored === 'object' && 'value' in stored && 'shared' in stored
      && typeof stored.shared === 'boolean' && stored.value && typeof stored.value === 'object') {
      return stored as DiaryDraft;
    }
  } catch {
    // Open a fresh editor when device storage is unavailable.
  }
}

export function writeDiaryDraft(key: string, draft: DiaryDraft) {
  Taro.setStorageSync(key, draft);
}

export function clearDiaryDraft(key: string) {
  Taro.removeStorageSync(key);
}
