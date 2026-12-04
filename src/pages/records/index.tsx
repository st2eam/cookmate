import { PageMeta, Text, Textarea, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import { useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import { todayRoute } from '../../features/together/activities';
import { localDate, newPlan, readPlans, savePlan, type Plan } from '../../features/together/plans';
import '../together.css';

const isWeapp = process.env.TARO_ENV === 'weapp';

export default function RecordsPage() {
  const [plans, setPlans] = useState(readPlans);
  const [active, setActive] = useState<Plan | null>(null);
  const [note, setNote] = useState('');

  useDidShow(() => setPlans(readPlans()));

  const completed = plans
    .filter((plan) => plan.completedAt)
    .sort((first, second) => second.completedAt!.localeCompare(first.completedAt!));

  return (
    <>
      {isWeapp ? <PageMeta pageStyle={active ? 'overflow: hidden;' : ''} /> : null}
      <View className="cookmate-surface together-surface together-surface--edit">
        <View className="together-content" ariaHidden={isWeapp && Boolean(active)}>
          <Text className="together-brand">Cookmate</Text>
          <Text className="together-heading together-section" ariaRole="heading">我们的记录</Text>
          {completed.length ? completed.map((plan) => (
            <View key={plan.id} className="together-list-row">
              <ButtonBase variant="row" onClick={() => {
                setActive(plan);
                setNote(plan.note ?? '');
              }}>
                <Text>{plan.title}</Text>
                <Text className="together-muted">{localDate(new Date(plan.completedAt!))}</Text>
              </ButtonBase>
              {plan.note ? <Text className="together-record-note">{plan.note}</Text> : null}
            </View>
          )) : (
            <View className="together-empty">
              <Text className="together-item-title">第一件想留住的小事</Text>
              <Text className="together-muted">做过的事可以留一句话，下次想起来还能再约。</Text>
              <View className="together-actions">
                <ButtonBase onClick={() => { void Taro.switchTab({ url: todayRoute }); }}>看看今日推荐</ButtonBase>
              </View>
            </View>
          )}
        </View>
        <BottomSheet title={active?.title ?? '记录'} open={Boolean(active)} onOpenChange={() => setActive(null)}>
          {active ? (
            <View className="together-sheet-body">
              <Textarea className="together-field together-note" ariaLabel="共同记录" value={note}
                maxlength={200} placeholder="今天有什么想留住的？" onInput={(event) => setNote(event.detail.value)} />
              <View className="together-actions">
                <ButtonBase onClick={() => {
                  const updated = savePlan(newPlan(active.title, active.activityId));
                  if (!updated) return;
                  setPlans(updated);
                  setActive(null);
                  void Taro.showToast({ title: '已存入想做清单', icon: 'none' });
                }}>再做一次</ButtonBase>
                <ButtonBase variant="solid" onClick={() => {
                  const updated = savePlan({ ...active, note: note.trim() });
                  if (!updated) return;
                  setPlans(updated);
                  setActive(null);
                  void Taro.showToast({ title: '这一刻记下了', icon: 'none' });
                }}>保存记录</ButtonBase>
              </View>
            </View>
          ) : null}
        </BottomSheet>
      </View>
    </>
  );
}
