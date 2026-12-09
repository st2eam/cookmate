import { Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useState } from 'react';
import ButtonBase from '../../components/beui/ButtonBase';
import { readReduceMotion, saveReduceMotion } from '../../components/beui/motion';
import { readLocal, updateLocal, type Preferences } from '../../features/together/local';
import Backup from '../profile/Backup';
import type { Journal } from '../../features/journal/model';
import { profileRoute } from '../../features/together/sections';
import { householdEnabled, webRoot } from '../../features/together/household';

const choices: { key: Preferences['homeFirst']; label: string }[] = [
  { key: 'automatic', label: '自动' }, { key: 'schedule', label: '约定优先' }, { key: 'suggestion', label: '推荐优先' },
];

export default function Settings({ journal }: { journal: Journal }) {
  const [preferences, setPreferences] = useState(() => readLocal().preferences);
  const [reduceMotion, setReduceMotion] = useState(readReduceMotion);
  const [settingsError, setSettingsError] = useState('');
  function change(patch: Partial<Preferences>) {
    const next = updateLocal((data) => ({ ...data, preferences: { ...data.preferences, ...patch } }));
    if (next) setPreferences(next.preferences);
  }

  return <View className="profile-items" ariaRole="list">
    <Backup journal={journal} onRestored={() => setPreferences(readLocal().preferences)} />
    <View className="home-section profile-item" ariaRole="listitem">
      <Text className="home-subtitle" ariaRole="heading">显示偏好</Text>
      <View ariaRole="list" ariaLabel="显示偏好">
        <View className="profile-preference" ariaRole="listitem">
          <Text className="together-muted">今天先显示</Text>
          <View className="together-actions">
            {choices.map(({ key, label }) => <ButtonBase key={key} pressed={preferences.homeFirst === key}
              variant={preferences.homeFirst === key ? 'solid' : 'outline'} onClick={() => change({ homeFirst: key })}>{label}</ButtonBase>)}
          </View>
        </View>
        <View className="profile-preference" ariaRole="listitem">
          <ButtonBase pressed={preferences.cookingContrast} variant="row"
            onClick={() => change({ cookingContrast: !preferences.cookingContrast })}>
            高对比阅读 · {preferences.cookingContrast ? '已开启' : '已关闭'}
          </ButtonBase>
        </View>
        <View className="profile-preference" ariaRole="listitem">
          <ButtonBase pressed={reduceMotion} variant="row" onClick={() => {
            try {
              saveReduceMotion(!reduceMotion);
              setReduceMotion(!reduceMotion);
              setSettingsError('');
            } catch {
              setSettingsError('保存偏好失败，请检查本机存储后重试。');
            }
          }}>
            <Text>减少动态效果</Text><Text>{reduceMotion ? '已开启' : '已关闭'}</Text>
          </ButtonBase>
          {settingsError ? <Text className="journal-error" ariaRole="status">{settingsError}</Text> : null}
        </View>
      </View>
    </View>
    <View className="home-section profile-item" ariaRole="listitem">
      <Text className="home-subtitle" ariaRole="heading">跨平台访问</Text>
      {process.env.TARO_ENV === 'weapp'
        ? <ButtonBase onClick={() => { void Taro.setClipboardData({ data: `${webRoot}#${profileRoute}` }); }}>复制网页版链接</ButtonBase>
        : <Text className="together-muted">在微信搜索「Cookmate」小程序。{householdEnabled ? '网页授权可在小程序的「我的 → 家庭」办理。' : ''}</Text>}
    </View>
  </View>;
}
