import { Text, View } from '@tarojs/components';
import { useState } from 'react';
import ButtonBase from '../../components/beui/ButtonBase';
import { prepareVolumes, previewBackup, restoreBackup } from '../../features/journal/backup';
import { useJournal } from '../../features/journal/model';
import type { Snapshot } from '../../features/together/household';
import { downloadBackup, readBackupFile } from '../../features/together/portable';
import { Choices, Field } from '../journal/Fields';

export default function Backup({ snapshot, onRestored }: { snapshot?: Snapshot; onRestored: () => void }) {
  const journal = useJournal(snapshot);
  const [scope, setScope] = useState<'personal' | 'family'>('personal');
  const [month, setMonth] = useState('');
  const [volumes, setVolumes] = useState<{ name: string; text: string }[]>([]);
  const [file, setFile] = useState<{ text: string; summary: ReturnType<typeof previewBackup> }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function run(action: () => Promise<void>) {
    setBusy(true); setMessage('');
    try { await action(); }
    catch (error) {
      const reason = error instanceof Error ? error.message : '';
      if (!/cancel/i.test(reason)) setMessage(reason || '备份操作暂时失败，请重试。');
    } finally { setBusy(false); }
  }
  return <View className="home-section profile-backup">
    <Text className="home-subtitle" ariaRole="heading">备份与迁移</Text>
    <Choices values={['个人备份', '家庭备份']} value={scope === 'family' ? '家庭备份' : '个人备份'}
      onChange={(mode) => { setScope(mode === '家庭备份' ? 'family' : 'personal'); setVolumes([]); }} />
    <Text className="journal-meta">{scope === 'family'
      ? '包含家庭共同内容、积分账本和券包，由原家庭管理员恢复。'
      : '包含本机记录和本人的私密内容。登录后也会导出已同步的日记与照片。'}</Text>
    <Field label="按月备份日记、心情和足迹（可选，例如 2026-12）" value={month} max={7}
      onChange={(value) => { setMonth(value); setVolumes([]); }} />
    <View className="together-actions">
      <ButtonBase variant="solid" disabled={busy} onClick={() => { void run(async () => {
        if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('请输入 YYYY-MM 格式的月份。');
        setVolumes(await prepareVolumes(scope, Boolean(scope === 'family' ? snapshot?.homeId : snapshot?.actor), month));
      }); }}>{busy ? '处理中…' : '生成备份'}</ButtonBase>
      <ButtonBase disabled={busy} onClick={() => { void run(async () => {
        setFile(undefined);
        const text = await readBackupFile();
        if (text) setFile({ text, summary: previewBackup(text, new Set([
          ...journal.items.map(({ id }) => id), ...(snapshot?.items ?? []).map(({ id }) => id),
        ])) });
      }); }}>选择备份</ButtonBase>
    </View>
    {volumes.length ? <View className="home-section">
      <Text className="journal-meta">已生成 {volumes.length} 卷 JSON，请按卷号依次保存和恢复。</Text>
      {volumes.map(({ name, text }, index) => <ButtonBase key={name} variant="link" disabled={busy} onClick={() => {
        void run(async () => { await downloadBackup(text, name); });
      }}>保存第 {index + 1} 卷</ButtonBase>)}
    </View> : null}
    {file ? <View className="home-section">
      <Text className="journal-meta">预计新增 {file.summary.added} 条 · 重复 {file.summary.duplicate} 条 · 无效 {file.summary.invalid} 条</Text>
      <View className="together-actions">
        <ButtonBase variant="solid" disabled={busy} onClick={() => { void run(async () => {
          await restoreBackup(file.text, file.summary);
          setFile(undefined); await journal.refresh(); onRestored(); setMessage('备份已导入。');
        }); }}>确认导入</ButtonBase>
        <ButtonBase variant="ghost" disabled={busy} onClick={() => setFile(undefined)}>取消</ButtonBase>
      </View>
    </View> : null}
    {message ? <Text className="journal-meta" ariaRole="status">{message}</Text> : null}
  </View>;
}
