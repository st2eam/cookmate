// Adapted from beUI Tabs (https://beui.dev/r/tabs.json). See LICENSE.
import { ScrollView, Text, View } from '@tarojs/components';
import type { KeyboardEvent } from 'react';
import ButtonBase from './ButtonBase';

interface TabsProps {
  label: string;
  value: string;
  items: { id: string; name: string }[];
  onChange: (value: string) => void;
  orientation?: 'horizontal' | 'vertical';
}

export default function Tabs({ label, value, items, onChange, orientation = 'horizontal' }: TabsProps) {
  const vertical = orientation === 'vertical';

  function onTabKey(event: KeyboardEvent<HTMLElement>, index: number) {
    const forward = vertical ? 'ArrowDown' : 'ArrowRight';
    const backward = vertical ? 'ArrowUp' : 'ArrowLeft';
    const direction = event.key === forward ? 1 : event.key === backward ? -1 : 0;
    if (!direction && event.key !== 'Home' && event.key !== 'End') return;

    event.preventDefault();
    let next = (index + direction + items.length) % items.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = items.length - 1;
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role=tab]');
    buttons?.[next]?.focus();
    onChange(items[next].id);
  }

  const webProps = process.env.TARO_ENV === 'h5' ? { 'aria-orientation': orientation } : {};

  return (
    <ScrollView className={`beui-tabs${vertical ? ' beui-tabs--vertical' : ''}`}
      scrollX={!vertical} scrollY={vertical} enhanced showScrollbar={false} ariaLabel={label}>
      <View {...webProps} className="beui-tabs__list" ariaRole="tablist" ariaLabel={label}>
        {items.map((item, index) => (
          <ButtonBase
            key={item.id}
            variant="tab"
            selected={item.id === value}
            onClick={() => onChange(item.id)}
            onKeyDown={process.env.TARO_ENV === 'h5' ? (event) => onTabKey(event, index) : undefined}
          >
            <Text>{item.name}</Text>
          </ButtonBase>
        ))}
      </View>
    </ScrollView>
  );
}
