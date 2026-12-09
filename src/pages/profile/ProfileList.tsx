import { Text, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useEffect, type PropsWithChildren } from 'react';
import { useJournal } from '../../features/journal/model';
import type { Snapshot } from '../../features/together/household';
import Settings from '../home/Settings';
import ProfileCard from './ProfileCard';

export default function ProfileList({ snapshot, inviteVisit, children }: PropsWithChildren<{
  snapshot?: Snapshot;
  inviteVisit: number;
}>) {
  const journal = useJournal(snapshot);

  useEffect(() => {
    if (!inviteVisit) return;
    if (process.env.TARO_ENV === 'weapp') {
      Taro.nextTick(() => {
        void Taro.pageScrollTo({ selector: '#profile-family', duration: 0 }).catch(() => undefined);
      });
      return;
    }
    const frame = requestAnimationFrame(() => {
      const heading = document.getElementById('profile-family-heading');
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [inviteVisit]);

  return <View className="studio-body home-content profile-list">
    <View className="profile-group" ariaRole="region" ariaLabel="资料与装扮">
      <Text className="profile-group__title" ariaRole="heading">资料与装扮</Text>
      <ProfileCard journal={journal} />
    </View>
    <View id="profile-family" className="profile-group" ariaRole="region" ariaLabel="家庭">
      <Text id="profile-family-heading" className="profile-group__title" ariaRole="heading">家庭</Text>
      {children}
    </View>
    <View className="profile-group" ariaRole="region" ariaLabel="备份与设置">
      <Text className="profile-group__title" ariaRole="heading">备份与设置</Text>
      <Settings journal={journal} />
    </View>
  </View>;
}
