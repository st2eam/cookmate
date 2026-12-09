import { Image, Text, View } from '@tarojs/components';
import { useState } from 'react';
import catalogPhoto from '../../assets/home/catalog.webp';
import plansPhoto from '../../assets/home/plans.webp';
import choresPhoto from '../../assets/home/chores.webp';
import rewardsPhoto from '../../assets/home/rewards.webp';
import couponsPhoto from '../../assets/home/coupons.webp';
import stockPhoto from '../../assets/home/stock.webp';
import catalogIcon from '../../assets/home/cutlery.png';
import plansIcon from '../../assets/home/checklist.png';
import choresIcon from '../../assets/home/broom.png';
import rewardsIcon from '../../assets/home/gift.png';
import couponsIcon from '../../assets/home/ticket.png';
import stockIcon from '../../assets/home/archive.png';
import ButtonBase from '../../components/beui/ButtonBase';
import type { HomeSection } from '../../features/together/sections';

type EntrySection = Exclude<HomeSection, 'family'>;

const entries = [
  { id: 'catalog', label: '今天吃什么', photo: catalogPhoto, icon: catalogIcon },
  { id: 'plans', label: '待办', photo: plansPhoto, icon: plansIcon },
  { id: 'chores', label: '家务', photo: choresPhoto, icon: choresIcon },
  { id: 'rewards', label: '心愿商店', photo: rewardsPhoto, icon: rewardsIcon },
  { id: 'coupons', label: '券包', photo: couponsPhoto, icon: couponsIcon },
  { id: 'stock', label: '库存', photo: stockPhoto, icon: stockIcon },
] as const satisfies readonly { id: EntrySection; label: string; photo: string; icon: string }[];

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
              <Image className="home-entry__icon" src={icon} mode="aspectFit" ariaHidden />
              <Text className="home-entry__label">{label}</Text>
              <View className="home-entry__chevron" ariaHidden />
            </View>
          </ButtonBase>
        </View>
      ))}
    </View>
  );
}
