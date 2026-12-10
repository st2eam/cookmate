// Adapted from beUI Tabs (https://beui.dev/r/tabs.json). See LICENSE.
import { ScrollView, Text, View } from '@tarojs/components';
import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import ButtonBase from './ButtonBase';
import { useReduceMotion } from './motion';

interface TabsProps {
  label: string;
  value: string;
  items: { id: string; name: string }[];
  onChange: (value: string) => void;
  orientation?: 'horizontal' | 'vertical';
}

// The beUI Tabs spring is overdamped. Sample its unit step at 60 Hz and
// stop once the remaining distance is below 1% of the requested move.
const tabSpring = { stiffness: 245, damping: 36, mass: 1.2 };
const tabSpringDuration = 520;
const tabSpringSamples = 32;

function tabSpringProgress(seconds: number) {
  const { stiffness, damping, mass } = tabSpring;
  const decay = damping / (2 * mass);
  const spread = Math.sqrt(decay ** 2 - stiffness / mass);
  const slow = -decay + spread;
  const fast = -decay - spread;
  return 1 - (fast * Math.exp(slow * seconds) - slow * Math.exp(fast * seconds)) / (fast - slow);
}

type IndicatorRect = { x: number; y: number; width: number; height: number };

function transformIndicator({ x, y, width, height }: IndicatorRect) {
  return `translate(${x}px, ${y}px) scale(${width}, ${height})`;
}

function interpolateIndicator(from: IndicatorRect, to: IndicatorRect, progress: number): IndicatorRect {
  const interpolate = (start: number, end: number) => start + (end - start) * progress;
  return {
    x: interpolate(from.x, to.x),
    y: interpolate(from.y, to.y),
    width: interpolate(from.width, to.width),
    height: interpolate(from.height, to.height),
  };
}

export default function Tabs({ label, value, items, onChange, orientation = 'horizontal' }: TabsProps) {
  const vertical = orientation === 'vertical';
  const web = process.env.TARO_ENV === 'h5';
  const list = useRef<HTMLElement | null>(null);
  const indicator = useRef<HTMLElement | null>(null);
  const animation = useRef<Animation>();
  const reduceMotion = useReduceMotion();

  useLayoutEffect(() => {
    if (process.env.TARO_ENV !== 'h5') return;
    const container = list.current;
    const line = indicator.current;
    const tab = container?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!container || !line || !tab) {
      container?.classList.remove('beui-tabs__list--moving');
      if (line) line.style.visibility = 'hidden';
      return;
    }

    function place(animate: boolean) {
      if (!container || !line || !tab) return;
      const frame = container.getBoundingClientRect();
      const target = tab.getBoundingClientRect();
      if (!frame.width || !target.height) return;
      const marker = getComputedStyle(tab, '::before');
      const pixels = (value: string, reference: number) => {
        const size = Number.parseFloat(value) || 0;
        return value.endsWith('%') ? size * reference / 100 : size;
      };
      const left = pixels(marker.left, target.width);
      const right = pixels(marker.right, target.width);
      const top = pixels(marker.top, target.height);
      const bottom = pixels(marker.bottom, target.height);
      const thickness = pixels(vertical ? marker.width : marker.height, 0);
      const to = vertical
        ? { x: target.left - frame.left + left, y: target.top - frame.top + top,
          width: thickness, height: target.height - top - bottom }
        : { x: target.left - frame.left + left, y: target.bottom - frame.top - bottom - thickness,
          width: target.width - left - right, height: thickness };
      if (to.width <= 0 || to.height <= 0) return;

      const previous = container.classList.contains('beui-tabs__list--moving');
      const position = line.getBoundingClientRect();
      const from = { x: position.left - frame.left, y: position.top - frame.top, width: position.width, height: position.height };
      const destination = transformIndicator(to);
      if (line.style.transform === destination && previous) return;
      animation.current?.cancel();
      line.style.transform = destination;
      line.style.visibility = 'visible';
      container.classList.add('beui-tabs__list--moving');
      if (previous && animate && !reduceMotion && typeof line.animate === 'function') {
        const frames = Array.from({ length: tabSpringSamples + 1 }, (_, index) => {
          const progress = index === tabSpringSamples
            ? 1
            : tabSpringProgress(index / tabSpringSamples * tabSpringDuration / 1000);
          return { transform: transformIndicator(interpolateIndicator(from, to, progress)) };
        });
        animation.current = line.animate(frames, tabSpringDuration);
      }
    }

    if (reduceMotion) animation.current?.cancel();
    place(true);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => place(false)) : undefined;
    observer?.observe(container);
    observer?.observe(tab);
    return () => observer?.disconnect();
  }, [items, value, vertical, reduceMotion]);

  useLayoutEffect(() => () => animation.current?.cancel(), []);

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

  const webProps = web ? { 'aria-orientation': orientation } : {};

  return (
    <ScrollView className={`beui-tabs${vertical ? ' beui-tabs--vertical' : ''}`}
      scrollX={!vertical} scrollY={vertical} enhanced showScrollbar={false} ariaLabel={label}>
      <View {...webProps} ref={web ? list : undefined} className="beui-tabs__list" ariaRole="tablist" ariaLabel={label}>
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
        {web ? <View ref={indicator} className="beui-tabs__indicator" ariaHidden /> : null}
      </View>
    </ScrollView>
  );
}
