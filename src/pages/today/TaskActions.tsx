import { Image, Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useState } from 'react';
import ButtonBase from '../../components/beui/ButtonBase';
import { householdCall, type SharedPlan, type SharedTask } from '../../features/together/household';
import { usePhotoUrls, type JournalItem } from '../../features/journal/model';
import { chooseRecordPhoto } from '../../features/together/portable';

export function taskLabel(plan: SharedPlan) {
  if (plan.task?.mode === 'bounty') return `悬赏 ${plan.task.points} 分`;
  if (plan.task?.mode === 'together') return '一起完成';
  if (plan.taskSource === 'recipe') return '做饭';
  if (plan.taskSource === 'chore') return '家务';
  return '指定一人';
}

export default function TaskActions({ plan, task, actor, names, disabled, change }: {
  plan: SharedPlan; task: SharedTask; actor: string; names?: Record<string, string>; disabled: boolean;
  change: (action: string, details?: Record<string, unknown>) => Promise<void>;
}) {
  const [photo, setPhoto] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const author = plan.actor === actor;
  const participant = task.participants.includes(actor);
  const active = plan.status === 'accepted';
  const submitted = task.done.includes(actor);
  const canSubmit = active && participant && !submitted;
  const proofs = Object.entries(task.proof ?? {});
  const photoUrl = usePhotoUrls([{ scope: 'home:current', photos: proofs.map(([, id]) => id) } as JournalItem]);
  const name = (id: string) => id === actor ? '我' : names?.[id] ?? '对方';

  function confirmCancel() {
    if (task.mode === 'bounty' && active) {
      void change('cancel-request');
      return;
    }
    void Taro.showModal({ title: '取消这项待办？', content: task.mode === 'bounty' ? '暂存的积分会退回。' : '对方会收到取消通知。' })
      .then(({ confirm }) => { if (confirm) void change('cancel'); });
  }

  async function submit() {
    setUploading(true);
    setError('');
    try {
      const proof = photo ? (await householdCall<{ id: string }>({
        action: 'journal.photo.put', shared: true, data: photo,
      })).id : undefined;
      await change('complete', { proof });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '提交失败，请重试。');
    } finally {
      setUploading(false);
    }
  }

  return <View className="together-sheet-body">
    <Text className="today-section-title">{taskLabel(plan)}</Text>
    {task.mode === 'together' ? <Text className="together-muted">
      {task.participants.map((id) => `${name(id)}${task.done.includes(id) ? '已完成' : '待完成'}`).join(' · ')}。两人完成后各得 {task.points} 分。
    </Text> : <Text className="together-muted">
      {name(task.assignee)}负责 · {task.confirmation === 'review' ? '另一方确认完成' : '完成者自行确认'}
    </Text>}
    {plan.status === 'review' ? <Text className="together-muted">已提交完成，等另一方确认。</Text> : null}
    {proofs.map(([person, id]) => {
      const url = photoUrl(id);
      return url ? <ButtonBase key={person} variant="row" label={`查看${name(person)}的完成照片`}
        onClick={() => { void Taro.previewImage({ current: url, urls: [url] }); }}>
        <Image className="todo-proof" src={url} mode="aspectFill" />
      </ButtonBase> : null;
    })}
    {canSubmit && plan.taskSource === 'chore' ? <View className="together-actions">
      <ButtonBase disabled={disabled || uploading} onClick={() => {
        setError('');
        void chooseRecordPhoto().then((value) => { if (value) setPhoto(value); }, (reason) => {
          if (!/cancel/i.test(String(reason?.errMsg ?? reason?.message))) setError('没有读取到照片，请重试。');
        });
      }}>{photo ? '更换完成照片' : '附一张完成照片（选填）'}</ButtonBase>
      {photo ? <ButtonBase variant="link" onClick={() => setPhoto('')}>移除照片</ButtonBase> : null}
    </View> : null}
    {error ? <Text className="today-field-error" ariaRole="status">{error}</Text> : null}
    <View className="together-actions">
      {plan.status === 'pending' && !author ? <>
        <ButtonBase variant="solid" disabled={disabled} onClick={() => { void change('accept'); }}>
          {task.mode === 'bounty' ? '接下悬赏' : '接受待办'}
        </ButtonBase>
        <ButtonBase disabled={disabled} onClick={() => { void change('decline'); }}>拒绝</ButtonBase>
      </> : null}
      {canSubmit ? <ButtonBase variant="solid" disabled={disabled || uploading} onClick={() => { void submit(); }}>
        {task.confirmation === 'review' ? '提交完成' : task.mode === 'together' ? '我做完了' : '标为完成'}
      </ButtonBase> : null}
      {plan.status === 'review' && !participant ? <>
        <ButtonBase variant="solid" disabled={disabled} onClick={() => { void change('confirm'); }}>确认完成</ButtonBase>
        <ButtonBase disabled={disabled} onClick={() => { void change('return'); }}>退回待办</ButtonBase>
      </> : null}
      {author && (plan.status === 'pending' || (plan.status === 'accepted' && task.mode !== 'bounty')) ?
        <ButtonBase variant="link" disabled={disabled} onClick={confirmCancel}>取消待办</ButtonBase> : null}
      {task.mode === 'bounty' && (active || plan.status === 'review') ? author
        ? <ButtonBase variant="link" disabled={disabled || Boolean(task.cancelBy)}
          onClick={() => { void change('cancel-request'); }}>{task.cancelBy ? '已提出取消' : '提出取消'}</ButtonBase>
        : <ButtonBase variant="link" disabled={disabled} onClick={() => {
          void Taro.showModal({ title: task.cancelBy ? '同意取消悬赏？' : '放弃悬赏？', content: '悬赏积分会退回发布者。' })
            .then(({ confirm }) => { if (confirm) void change('abandon'); });
        }}>{task.cancelBy ? '同意取消并退还积分' : '放弃悬赏'}</ButtonBase> : null}
      {plan.status === 'completed' && !task.responses?.[actor] ? ['谢谢你', '抱抱'].map((reaction) =>
        <ButtonBase key={reaction} disabled={disabled} onClick={() => { void change('reaction', { reaction }); }}>{reaction}</ButtonBase>) : null}
    </View>
    {Object.entries(task.responses ?? {}).map(([id, response]) =>
      <Text key={id} className="together-muted">{name(id)}送出「{response}」</Text>)}
  </View>;
}
