import { Text, View } from '@tarojs/components';
import { useEffect, useRef } from 'react';
import ButtonBase from './ButtonBase';
import './swipe-row.css';

export default function UndoNotice({ text, onUndo, onExpire }: {
  text: string; onUndo: () => void; onExpire: () => void;
}) {
  const node = useRef<HTMLElement | null>(null);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  useEffect(() => {
    const root = node.current;
    let remaining = 6000;
    let resumedAt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function resume() {
      if (!active || timer) return;
      resumedAt = Date.now();
      timer = setTimeout(() => expire.current(), remaining);
    }
    function pause() {
      if (!timer) return;
      clearTimeout(timer);
      timer = undefined;
      remaining = Math.max(0, remaining - (Date.now() - resumedAt));
    }
    function resumeOutside() {
      if (root && (root.matches(':hover') || root.contains(document.activeElement))) return;
      resume();
    }
    const afterFocus = () => queueMicrotask(resumeOutside);
    let active = true;
    root?.addEventListener('mouseenter', pause);
    root?.addEventListener('mouseleave', resumeOutside);
    root?.addEventListener('focusin', pause);
    root?.addEventListener('focusout', afterFocus);
    resume();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      root?.removeEventListener('mouseenter', pause);
      root?.removeEventListener('mouseleave', resumeOutside);
      root?.removeEventListener('focusin', pause);
      root?.removeEventListener('focusout', afterFocus);
    };
  }, []);

  return <View className="beui-undo" ref={process.env.TARO_ENV === 'h5' ? node : undefined}>
    <Text ariaRole="status">{text}</Text>
    <ButtonBase variant="ghost" onClick={onUndo}>撤销</ButtonBase>
  </View>;
}
