// Adapted from beUI Bottom Sheet (https://beui.dev/r/bottom-sheet.json). See LICENSE.
import { ScrollView, Text, View } from '@tarojs/components';
import { useId, useLayoutEffect, useRef, type PropsWithChildren } from 'react';
import ButtonBase from './ButtonBase';
import './bottom-sheet.css';

type BottomSheetProps = PropsWithChildren<{
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>;

const focusable = '[tabindex], button, input, textarea, select, a[href]';

export default function BottomSheet({ title, open, onOpenChange, children }: BottomSheetProps) {
  const titleId = useId();
  const rootRef = useRef<HTMLElement | null>(null);
  const changeOpen = useRef(onOpenChange);

  useLayoutEffect(() => {
    changeOpen.current = onOpenChange;
  }, [onOpenChange]);

  useLayoutEffect(() => {
    if (process.env.TARO_ENV !== 'h5' || !open) return;
    const mountedRoot = rootRef.current;
    if (!mountedRoot) return;
    const root: HTMLElement = mountedRoot;
    const previousFocus = document.activeElement;
    const background: HTMLElement[] = [];

    // Make the rest of the active page and tab bar inert while this sheet owns focus.
    for (let node: HTMLElement | null = root; node && node !== document.body; node = node.parentElement) {
      for (const sibling of Array.from(node.parentElement?.children ?? [])) {
        if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.inert = true;
          background.push(sibling);
        }
      }
    }

    function getControls() {
      return [...root.querySelectorAll<HTMLElement>(focusable)]
        .filter((control) => control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length);
    }

    const focusFrame = requestAnimationFrame(() => getControls()[0]?.focus({ preventScroll: true }));

    function handleKeys(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        changeOpen.current(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = getControls();
      const first = controls[0];
      const last = controls[controls.length - 1];

      if (!root.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus({ preventScroll: true });
      }
    }

    document.addEventListener('keydown', handleKeys);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleKeys);
      background.forEach((element) => { element.inert = false; });
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;
  const web = process.env.TARO_ENV === 'h5';
  const webProps = web ? { 'aria-labelledby': titleId, 'aria-modal': true } : {};

  return (
    <View className="beui-sheet" ref={web ? rootRef : undefined}>
      <View className="beui-sheet__shade" onClick={() => onOpenChange(false)} ariaHidden />
      <View {...webProps} className="beui-sheet__panel" ariaRole="dialog" ariaLabel={web ? undefined : title}>
        <View className="beui-sheet__header">
          <Text id={titleId} className="beui-sheet__title" ariaRole="heading">{title}</Text>
          <ButtonBase variant="ghost" onClick={() => onOpenChange(false)}>关闭</ButtonBase>
        </View>
        {web ? (
          <div className="beui-sheet__scroll beui-scrollbar">{children}</div>
        ) : (
          <ScrollView className="beui-sheet__scroll beui-scrollbar" scrollY>{children}</ScrollView>
        )}
      </View>
    </View>
  );
}
