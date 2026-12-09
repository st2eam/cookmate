import { householdCall } from '../together/household';
import { readLocal, updateLocal } from '../together/local';
import { mergeBackup } from '../together/portable';
import { localJournal, writeLocalJournal, type JournalItem } from './model';

type Scope = 'personal' | 'family';
interface Entry {
  row: JournalItem & { archiveKind?: string; task?: { proof?: Record<string, string> } };
  signature: string;
  blob?: string;
}
interface Backup {
  version: 2;
  scope: Scope;
  createdAt: string;
  personal?: { local: ReturnType<typeof readLocal>; journal: JournalItem[] };
  entries: Entry[];
}
const volumeLimit = 3_400_000;
const localKinds = new Set(['profile', 'appearance', 'relationship', 'anniversary', 'mood', 'diary', 'footprint']);

function size(value: unknown) {
  const text = JSON.stringify(value);
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length;
  return text.length * 3;
}

function order(entry: Entry) {
  const { kind, amount } = entry.row;
  if (kind === 'photo') return 0;
  if (kind === 'ledger') return (amount ?? 0) > 0 ? 1 : 2;
  return 3;
}

async function entries(shared: boolean) {
  const all: Entry[] = [];
  let offset: number | null = 0;
  let homeOffset: number | null = shared ? 0 : null;
  do {
    const reply: { entries: Entry[]; next: number | null; nextHome: number | null } = await householdCall({
      action: 'journal.backup.export', shared, offset, homeOffset,
    });
    all.push(...reply.entries);
    offset = reply.next;
    homeOffset = reply.nextHome;
  } while (offset !== null || homeOffset !== null);
  return all;
}

export async function prepareVolumes(scope: Scope, authenticated: boolean, month: string) {
  const shared = scope === 'family';
  if (shared && !authenticated) throw new Error('请先登录家庭账号。');
  const createdAt = new Date().toISOString();
  const base: Backup = { version: 2, scope, createdAt, entries: [] };
  const volumes: Backup[] = [];
  let current: Backup = { ...base, entries: [] };
  let used = 300;
  const push = (value: Backup) => volumes.push(value);
  const local = shared ? undefined : readLocal();
  for (const field of ['plans', 'templates', 'chores', 'stock'] as const) {
    if (!local) break;
    const chunk = { ...local, plans: [], templates: [], chores: [], stock: [], [field]: local[field] };
    // A row can be large when it includes a record photo. Split without removing its attachment.
    let rows: (typeof local[typeof field])[number][] = [];
    let bytes = 1000;
    for (const row of local[field]) {
      const rowBytes = size(row);
      if (rows.length && bytes + rowBytes > volumeLimit) {
        push({ ...base, personal: { local: { ...chunk, [field]: rows }, journal: [] }, entries: [] });
        rows = []; bytes = 1000;
      }
      rows.push(row);
      bytes += rowBytes;
    }
    if (rows.length) push({ ...base, personal: { local: { ...chunk, [field]: rows }, journal: [] }, entries: [] });
  }
  if (local) {
    let batch: JournalItem[] = [];
    let bytes = 1000;
    const empty = { ...local, plans: [], templates: [], chores: [], stock: [] };
    for (const row of localJournal().filter((item) => !month || !item.on || item.on.startsWith(month))) {
      const rowBytes = size(row);
      if (batch.length && bytes + rowBytes > volumeLimit) {
        push({ ...base, personal: { local: empty, journal: batch }, entries: [] });
        batch = []; bytes = 1000;
      }
      batch.push(row);
      bytes += rowBytes;
    }
    if (batch.length || !volumes.length) push({ ...base, personal: { local: empty, journal: batch }, entries: [] });
  }

  if (authenticated) {
    const rows = (await entries(shared)).filter(({ row }) => !month || !row.on ||
      !['diary', 'footprint', 'mood'].includes(row.kind) || row.on.startsWith(month));
    const photos = new Map<string, Entry>();
    for (const entry of rows.sort((a, b) => order(a) - order(b) || (a.row.createdAt ?? '').localeCompare(b.row.createdAt ?? ''))) {
      const needed: Entry[] = [];
      for (const id of entry.row.removed ? [] : [...(entry.row.photos ?? []), ...(entry.row.photoId ? [entry.row.photoId] : []), ...Object.values(entry.row.task?.proof ?? {})]) {
        if (!photos.has(id)) photos.set(id, await householdCall<Entry>({ action: 'journal.backup.photo', id, shared }));
        needed.push(photos.get(id)!);
      }
      const group = [...needed, entry];
      const bytes = size(group);
      if (current.entries.length && used + bytes > volumeLimit) {
        push(current);
        current = { ...base, entries: [] };
        used = 300;
      }
      const existing = new Set(current.entries.map(({ row }) => row.id));
      current.entries.push(...group.filter(({ row }) => !existing.has(row.id)));
      used += bytes;
    }
    if (current.entries.length) push(current);
  }
  if (!volumes.length) push(base);
  return volumes.map((volume, index) => ({
    name: `Cookmate-${scope}-${index + 1}-of-${volumes.length}.json`, text: JSON.stringify(volume),
  }));
}

export function previewBackup(text: string, existing: Set<string>) {
  const raw = JSON.parse(text) as Backup;
  if (raw?.version !== 2) {
    const old = mergeBackup(text, readLocal());
    return { old, added: old.added, duplicate: old.duplicate, invalid: old.invalid };
  }
  if (!['personal', 'family'].includes(raw.scope) || !Array.isArray(raw.entries) || raw.entries.length > 2000 ||
      (raw.scope === 'family' && raw.personal)) throw new Error('这不是有效的 Cookmate 备份。');
  const old = raw.personal?.local ? mergeBackup(JSON.stringify({ version: 1, data: raw.personal.local }), readLocal()) : undefined;
  const local = raw.personal?.journal ?? [];
  if (!Array.isArray(local)) throw new Error('本机日记格式不正确。');
  const validLocal = local.filter((item) => item && typeof item.id === 'string' && /^[\w:-]{1,150}$/.test(item.id) &&
    localKinds.has(item.kind) && (!item.photos || (Array.isArray(item.photos) && item.photos.length <= 9 &&
      item.photos.every((photo) => typeof photo === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo)))));
  const validCloud = raw.entries.filter((entry) => entry?.row && typeof entry.row.id === 'string' &&
    /^[\w:-]{1,150}$/.test(entry.row.id) && /^[a-f0-9]{64}$/.test(entry.signature));
  const known = new Set([...existing, ...localJournal().map(({ id }) => id)]);
  let added = old?.added ?? 0;
  let duplicate = old?.duplicate ?? 0;
  for (const value of [...validLocal, ...validCloud.map(({ row }) => row)]) {
    if (known.has(value.id)) duplicate++; else { known.add(value.id); added++; }
  }
  return { backup: { ...raw, entries: validCloud }, local: validLocal, old, added, duplicate,
    invalid: (old?.invalid ?? 0) + local.length - validLocal.length + raw.entries.length - validCloud.length };
}

export async function restoreBackup(text: string, preview: ReturnType<typeof previewBackup>,
  onProgress?: (done: number, total: number) => void) {
  const result = { added: 0, duplicate: 0, invalid: preview.invalid - (preview.old?.invalid ?? 0) };
  const count = (added: boolean) => { if (added) result.added++; else result.duplicate++; };
  function restoreLocal(legacy: string) {
    const next = updateLocal((current) => {
      const merged = mergeBackup(legacy, current);
      result.added += merged.added;
      result.duplicate += merged.duplicate;
      result.invalid += merged.invalid;
      return merged.next;
    });
    if (!next) throw new Error('本机数据暂时没有恢复。');
  }
  if (preview.backup) {
    let done = 0;
    for (const entry of [...preview.backup.entries].sort((a, b) => order(a) - order(b))) {
      const reply = await householdCall<{ added: boolean }>({ action: 'journal.backup.import', shared: preview.backup.scope === 'family', ...entry });
      count(reply.added);
      onProgress?.(++done, preview.backup.entries.length);
    }
    const local = localJournal();
    const ids = new Set(local.map(({ id }) => id));
    if (preview.local?.length) {
      writeLocalJournal([...local, ...preview.local.flatMap((item) => {
        const added = !ids.has(item.id);
        count(added);
        if (!added) return [];
        ids.add(item.id);
        return [{ ...item, actor: 'local', scope: 'local' }];
      })]);
    }
    if (preview.backup.personal?.local) {
      restoreLocal(JSON.stringify({ version: 1, data: preview.backup.personal.local }));
    }
  } else {
    restoreLocal(text);
  }
  return result;
}
