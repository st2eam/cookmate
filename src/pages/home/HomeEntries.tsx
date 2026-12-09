import { Image, Text, View } from '@tarojs/components';
import { useState } from 'react';
import catalogPhoto from '../../assets/home/catalog.webp';
import plansPhoto from '../../assets/home/plans.webp';
import choresPhoto from '../../assets/home/chores.webp';
import rewardsPhoto from '../../assets/home/rewards.webp';
import couponsPhoto from '../../assets/home/coupons.webp';
import stockPhoto from '../../assets/home/stock.webp';
import ButtonBase from '../../components/beui/ButtonBase';
import Icon, { type IconName } from '../../components/beui/Icon';
import type { HomeSection } from '../../features/together/sections';

type EntrySection = Exclude<HomeSection, 'family'>;

const entries = [
  { id: 'catalog', label: '今天吃什么', photo: catalogPhoto, icon: 'tools-kitchen-2' },
  { id: 'plans', label: '待办', photo: plansPhoto, icon: 'checklist' },
  { id: 'chores', label: '家务', photo: choresPhoto, icon: 'spray' },
  { id: 'rewards', label: '心愿商店', photo: rewardsPhoto, icon: 'gift' },
  { id: 'coupons', label: '券包', photo: couponsPhoto, icon: 'ticket' },
  { id: 'stock', label: '库存', photo: stockPhoto, icon: 'archive' },
] as const satisfies readonly { id: EntrySection; label: string; photo: string; icon: IconName }[];

export default function HomeEntries({ onOpen }: { onOpen: (section: EntrySection) => void }) {
  const [failed, setFailed] = useState<Partial<Record<EntrySection, true>>>({});
  return (
    <View className="studio-body home-entries" ariaRole="list" ariaLabel="家里的功能">
      {entries.map(({ id, label, photo, icon }) => (
        <View className="home-entry" id={`home-entry-${id}`} key={id} ariaRole="listitem">
          <ButtonBase variant="row" label={label} onClick={() => onOpen(id)}>
            <View className="home-entry__picture" ariaHidden>
              {failed[id] ? null : (
                <Image className="home-entry__photo" src={photo} mode="aspectFill" webp
                  onError={() => setFailed((current) => ({ ...current, [id]: true }))} ariaHidden />
              )}
            </View>
            <View className="home-entry__caption">
              <Icon className="home-entry__icon" name={icon} />
              <Text className="home-entry__label">{label}</Text>
              <Icon className="home-entry__chevron" name="chevron-right" size={14} />
            </View>
          </ButtonBase>
        </View>
      ))}
    </View>
  );
}
