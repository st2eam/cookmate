// Adapted from beUI Bottom Sheet (https://beui.dev/r/bottom-sheet.json). See LICENSE.
import { ScrollView, Text, View } from '@tarojs/components';
import { useId, useLayoutEffect, useRef, type PropsWithChildren, type ReactNode } from 'react';
import ButtonBase from './ButtonBase';
import './bottom-sheet.css';

type BottomSheetProps = PropsWithChildren<{
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialFocus?: string;
  footer?: ReactNode;
}>;

const focusable = '[tabindex], button, input, textarea, select, a[href]';

function getControls(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>(focusable)]
    .filter((control) => control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length);
}

export default function BottomSheet({ title, open, onOpenChange, initialFocus, footer, children }: BottomSheetProps) {
  const titleId = useId();
  const rootRef = useRef<HTMLElement | null>(null);
  const changeOpen = useRef(onOpenChange);
  const hasFooter = Boolean(footer);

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

    function handleKeys(event: KeyboardEvent) {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        changeOpen.current(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = getControls(root);
      const first = controls[0];
      const last = controls[controls.length - 1];

      if (!root.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus({ preventScroll: true });
      }
    }

    // Taro's H5 inputs stop keydown bubbling, so handle the dialog shortcuts in capture.
    document.addEventListener('keydown', handleKeys, true);
    return () => {
      document.removeEventListener('keydown', handleKeys, true);
      background.forEach((element) => { element.inert = false; });
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  useLayoutEffect(() => {
    if (process.env.TARO_ENV !== 'h5' || !open || !rootRef.current) return;
    const root = rootRef.current;
    const frame = requestAnimationFrame(() => {
      const target = initialFocus ? root.querySelector<HTMLElement>(initialFocus) : null;
      (target ?? getControls(root)[0])?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, initialFocus]);

  useLayoutEffect(() => {
    if (process.env.TARO_ENV !== 'h5' || !open || !hasFooter || !rootRef.current || !window.visualViewport) return;
    const root = rootRef.current;
    const viewport = window.visualViewport;
    function fitViewport() {
      // Keep the action above the soft keyboard without moving the sheet on pinch-zoom.
      const bottom = viewport.scale === 1 ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
      root.style.setProperty('--beui-sheet-bottom', `${bottom}px`);
      root.style.setProperty('--beui-sheet-available', viewport.scale === 1 ? `${viewport.height}px` : '100vh');
    }
    fitViewport();
    viewport.addEventListener('resize', fitViewport);
    viewport.addEventListener('scroll', fitViewport);
    return () => {
      viewport.removeEventListener('resize', fitViewport);
      viewport.removeEventListener('scroll', fitViewport);
      root.style.removeProperty('--beui-sheet-bottom');
      root.style.removeProperty('--beui-sheet-available');
    };
  }, [open, hasFooter]);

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
        {footer ? <View className="beui-sheet__footer">{footer}</View> : null}
      </View>
    </View>
  );
}
