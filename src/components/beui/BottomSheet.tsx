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

export default function BottomSheet({ title, open, onOpenChange, children }: BottomSheetProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    if (process.env.TARO_ENV !== 'h5' || !open) return;
    const panel = dialog.current;
    if (!panel) return;
    const previousFocus = document.activeElement;
    panel.showModal();
    const focusFrame = requestAnimationFrame(() => {
      if (!panel.contains(document.activeElement)) panel.querySelector('button')?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(focusFrame);
      panel.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open) return null;
  const header = (
    <View className="beui-sheet__header">
      <Text id={titleId} className="beui-sheet__title" ariaRole="heading">{title}</Text>
      <ButtonBase variant="ghost" onClick={() => onOpenChange(false)}>关闭</ButtonBase>
    </View>
  );

  if (process.env.TARO_ENV === 'h5') {
    return (
      <dialog
        className="beui-sheet beui-sheet--web"
        ref={dialog}
        aria-labelledby={titleId}
        aria-modal="true"
        onCancel={(event) => {
          event.preventDefault();
          onOpenChange(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) onOpenChange(false);
        }}
      >
        <View className="beui-sheet__panel">
          {header}
          <div className="beui-sheet__scroll">{children}</div>
        </View>
      </dialog>
    );
  }

  return (
    <View className="beui-sheet beui-sheet--mini">
      <View className="beui-sheet__shade" onClick={() => onOpenChange(false)} ariaHidden />
      <View className="beui-sheet__panel" ariaRole="dialog" ariaLabel={title}>
        {header}
        <ScrollView className="beui-sheet__scroll" scrollY>{children}</ScrollView>
      </View>
    </View>
  );
}
