import Taro from '@tarojs/taro';
import { calendarDay, readLocal, stockQuantity, updateLocal, type LocalData } from './local';

const groups = ['plans', 'templates', 'chores', 'stock'] as const;
const maxBackupBytes = 8 * 1024 * 1024;
const maxPhotoBytes = 300_000;
const photoPattern = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function shortText(value: unknown, max: number) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}

function optional(value: unknown, valid: (value: unknown) => boolean) {
  return value === undefined || valid(value);
}

function validInstant(value: unknown) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function validDay(value: unknown) {
  return typeof value === 'string' && Number.isFinite(calendarDay(value));
}

function validItem(group: typeof groups[number], value: unknown): value is { id: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'string' || !/^[a-zA-Z0-9][\w:-]{0,149}$/.test(item.id) || !shortText(item.title, 100)) return false;
  switch (group) {
    case 'plans':
      return optional(item.activityId, (x) => shortText(x, 80)) &&
        optional(item.recipeId, (x) => typeof x === 'string' && /^[a-z0-9-]{1,100}$/.test(x)) &&
        optional(item.scheduledAt, (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(x) && validInstant(x)) &&
        optional(item.scheduledInstant, validInstant) && optional(item.completedAt, validInstant) &&
        optional(item.sharedPlanId, (x) => shortText(x, 150)) &&
        optional(item.note, (x) => typeof x === 'string' && x.length <= 200) &&
        optional(item.place, (x) => typeof x === 'string' && x.length <= 100) &&
        optional(item.recordPlace, (x) => typeof x === 'string' && x.length <= 100) &&
        optional(item.recordOnly, (x) => typeof x === 'boolean') &&
        optional(item.photo, (x) => typeof x === 'string' && x.length <= maxPhotoBytes && photoPattern.test(x));
    case 'templates':
      return true;
    case 'chores':
      return shortText(item.templateId, 150) && validInstant(item.completedAt);
    case 'stock':
      return typeof item.quantity === 'number' && (item.quantity === 0 || Number.isFinite(stockQuantity(String(item.quantity)))) &&
        shortText(item.unit, 16) && validDay(item.purchasedOn) && optional(item.expiresOn, (x) =>
          validDay(x) && String(x) >= String(item.purchasedOn));
  }
}

function parseBackup(text: string) {
  if (text.length > maxBackupBytes) throw new Error('备份文件超过 8 MB');
  const backup: unknown = JSON.parse(text);
  if (!backup || typeof backup !== 'object' || !('version' in backup) || backup.version !== 1 ||
      !('data' in backup) || !backup.data || typeof backup.data !== 'object') {
    throw new Error('无法识别这份 Cookmate 备份');
  }
  return backup.data as Partial<LocalData>;
}

export function mergeBackup(text: string, current: LocalData) {
  const data = parseBackup(text);
  const next = { ...current };
  const count = { added: 0, duplicate: 0, invalid: 0 };
  for (const group of groups) {
    const values = data[group];
    if (!Array.isArray(values)) continue;
    const ids = new Set(current[group].map(({ id }) => id));
    const merged: { id: string }[] = [...current[group]];
    for (const value of values) {
      if (!validItem(group, value)) {
        count.invalid++;
      } else if (ids.has(value.id)) {
        count.duplicate++;
      } else {
        ids.add(value.id);
        merged.push(value);
        count.added++;
      }
    }
    Object.assign(next, { [group]: merged });
  }
  const prefs = data.preferences;
  if (prefs && ['automatic', 'schedule', 'suggestion'].includes(prefs.homeFirst) && typeof prefs.cookingContrast === 'boolean') {
    next.preferences = { homeFirst: prefs.homeFirst, cookingContrast: prefs.cookingContrast };
  }
  return { next, ...count };
}

export function importBackup(text: string) {
  return updateLocal((data) => mergeBackup(text, data).next);
}

export async function exportBackup() {
  return downloadBackup(JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data: readLocal() }), 'Cookmate-backup.json');
}

export async function downloadBackup(text: string, filename: string) {
  if (process.env.TARO_ENV === 'h5') {
    const file = new Blob([text], { type: 'application/json' });
    if (file.size > maxBackupBytes) throw new Error('备份文件超过 8 MB');
    const url = URL.createObjectURL(file);
    const download = document.createElement('a');
    download.href = url;
    download.download = filename;
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const fs = wx.getFileSystemManager();
  const path = `${wx.env.USER_DATA_PATH}/${filename}`;
  fs.writeFileSync(path, text, 'utf8');
  const bytes = fs.statSync(path);
  if (!Array.isArray(bytes) && bytes.size > maxBackupBytes) throw new Error('备份文件超过 8 MB');
  await Taro.shareFileMessage({ filePath: path, fileName: filename });
}

export async function readBackupFile() {
  if (process.env.TARO_ENV === 'h5') {
    return new Promise<string | undefined>((resolve, reject) => {
      const control = document.createElement('input');
      control.type = 'file';
      control.accept = 'application/json,.json';
      control.addEventListener('cancel', () => resolve(undefined), { once: true });
      control.addEventListener('change', () => {
        const file = control.files?.[0];
        if (!file) resolve(undefined);
        else if (file.size > maxBackupBytes) reject(new Error('备份文件超过 8 MB'));
        else file.text().then(resolve, reject);
      }, { once: true });
      control.click();
    });
  }
  const { tempFiles } = await Taro.chooseMessageFile({ count: 1, type: 'file', extension: ['json'] });
  const file = tempFiles[0];
  if (!file) return;
  if (file.size > maxBackupBytes) throw new Error('备份文件超过 8 MB');
  return wx.getFileSystemManager().readFileSync(file.path, 'utf8') as string;
}

export async function chooseRecordPhoto() {
  const photos = await chooseRecordPhotos(1);
  return photos[0];
}

export async function chooseRecordPhotos(count: number, report?: (photos: string[], failed: number) => void) {
  const { tempFilePaths } = await Taro.chooseImage({ count, sizeType: ['compressed'], sourceType: ['album', 'camera'] });
  const photos: string[] = [];
  let failed = 0;
  for (const path of tempFilePaths.slice(0, count)) {
    try {
      photos.push(await encodePhoto(path));
    } catch (error) {
      if (!report) throw error;
      failed++;
    }
    report?.([...photos], failed);
  }
  return photos;
}

async function encodePhoto(path: string) {
  let photo: string;
  if (process.env.TARO_ENV === 'h5') {
    const image = new window.Image();
    image.src = path;
    await image.decode();
    const scale = Math.min(1, 850 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('这张照片无法读取');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    photo = canvas.toDataURL('image/jpeg', 0.64);
  } else {
    const { tempFilePath } = await Taro.compressImage({ src: path, quality: 65, compressedWidth: 850 });
    const encoded = wx.getFileSystemManager().readFileSync(tempFilePath, 'base64') as string;
    const kind = encoded.startsWith('iVBOR') ? 'png' : encoded.startsWith('UklGR') ? 'webp' : 'jpeg';
    photo = `data:image/${kind};base64,${encoded}`;
  }
  if (photo.length > maxPhotoBytes || !photoPattern.test(photo)) throw new Error('这张照片太大，请换一张');
  return photo;
}
