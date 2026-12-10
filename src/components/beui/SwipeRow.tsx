import { Text, View } from '@tarojs/components';
import type { ITouchEvent } from '@tarojs/components/types/common';
import { useEffect, useRef, useState, type PropsWithChildren } from 'react';
import ButtonBase from './ButtonBase';
import { resistedSwipe, shouldRevealSwipe, swipeDirection, swipeRevealWidth } from './swipe';
import './swipe-row.css';

type Gesture = {
  x: number;
  y: number;
  start: number;
  wasOpen: boolean;
  direction?: ReturnType<typeof swipeDirection>;
};

export default function SwipeRow({ children, open, onOpenChange, label, onRemove, disabled }: PropsWithChildren<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: string;
  onRemove: () => void;
  disabled?: boolean;
}>) {
  const gesture = useRef<Gesture>();
  const [drag, setDrag] = useState<number>();
  const [revealedByTouch, setRevealedByTouch] = useState(false);
  const more = useRef<HTMLElement | null>(null);
  const shown = open || drag !== undefined && drag > 0;

  useEffect(() => {
    if (!open) setRevealedByTouch(false);
  }, [open]);

  function cancel() {
    gesture.current = undefined;
    setDrag(undefined);
    onOpenChange(false);
  }

  return (
    <View className="beui-swipe"
      onTouchStart={(event) => {
        const touches = (event as ITouchEvent).touches ?? [];
        const touch = touches[0];
        if (disabled || !touch || touches.length !== 1 || touch.clientX < 24) return;
        gesture.current = { x: touch.clientX, y: touch.clientY, start: Date.now(), wasOpen: open };
      }}
      onTouchMove={(event) => {
        const touches = (event as ITouchEvent).touches ?? [];
        const touch = touches[0];
        const current = gesture.current;
        if (!current || !touch) return;
        if (touches.length !== 1) { cancel(); return; }
        const dx = current.x - touch.clientX;
        current.direction ??= swipeDirection(dx, touch.clientY - current.y);
        if (current.direction === 'vertical') {
          if (current.wasOpen) cancel();
          return;
        }
        if (current.direction === 'horizontal') setDrag(resistedSwipe((current.wasOpen ? swipeRevealWidth : 0) + dx));
      }}
      onTouchEnd={(event) => {
        const current = gesture.current;
        const touch = (event as ITouchEvent).changedTouches?.[0];
        gesture.current = undefined;
        setDrag(undefined);
        if (!touch || current?.direction !== 'horizontal') return;
        const dx = current.x - touch.clientX;
        const distance = (current.wasOpen ? swipeRevealWidth : 0) + dx;
        const next = shouldRevealSwipe(distance, dx / Math.max(1, Date.now() - current.start), current.wasOpen);
        setRevealedByTouch(next);
        onOpenChange(next);
      }}
      onTouchCancel={cancel}>
      {shown && revealedByTouch || drag !== undefined && drag > 0 ? (
        <View className="beui-swipe__back" ariaHidden={!open}>
          {open ? <ButtonBase variant="ghost" disabled={disabled} label={label} onClick={onRemove}>移除</ButtonBase> : <Text>移除</Text>}
        </View>
      ) : null}
      <View className={`beui-swipe__front${drag !== undefined ? ' beui-swipe__front--drag' : ''}`}
        style={{ transform: `translateX(-${drag ?? (open && revealedByTouch ? swipeRevealWidth : 0)}px)` }}>
        <View className="beui-swipe__content">{children}</View>
        <View ref={process.env.TARO_ENV === 'h5' ? more : undefined} className="beui-swipe__more">
          <ButtonBase variant="ghost" disabled={disabled} expanded={open && !revealedByTouch} label="更多操作" onClick={() => {
            setRevealedByTouch(false);
            onOpenChange(!open || revealedByTouch);
          }}>更多</ButtonBase>
        </View>
      </View>
      {open && !revealedByTouch && drag === undefined ? (
        <View className="beui-swipe__menu">
          <ButtonBase variant="ghost" disabled={disabled} label={label} onClick={onRemove}>移除</ButtonBase>
          <ButtonBase variant="ghost" onClick={() => {
            onOpenChange(false);
            more.current?.querySelector<HTMLElement>('[role="button"]')?.focus();
          }}>取消</ButtonBase>
        </View>
      ) : null}
    </View>
  );
}
