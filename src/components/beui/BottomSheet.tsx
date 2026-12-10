// Adapted from beUI Bottom Sheet (https://beui.dev/r/bottom-sheet.json). See LICENSE.
import { ScrollView, Text, View } from '@tarojs/components';
import type { ITouchEvent } from '@tarojs/components/types/common';
import Taro from '@tarojs/taro';
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type PropsWithChildren, type ReactNode } from 'react';
import ButtonBase from './ButtonBase';
import { useReduceMotion } from './motion';
import './bottom-sheet.css';

type BottomSheetProps = PropsWithChildren<{
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialFocus?: string;
  footer?: ReactNode;
  editor?: boolean;
  scrollTo?: string;
  dragToDismiss?: boolean;
}>;

const sheetDuration = 500;
const reducedSheetDuration = 180;
const dragLock = 10;
const dismissDistance = 120;
const dismissSpeed = 600;
const focusable = '[tabindex], button, input, textarea, select, a[href]';

function getControls(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>(focusable)]
    .filter((control) => control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length);
}

export default function BottomSheet({ title, open, onOpenChange, initialFocus, footer, editor, scrollTo, dragToDismiss, children }: BottomSheetProps) {
  const titleId = useId();
  const rootRef = useRef<HTMLElement | null>(null);
  const changeOpen = useRef(onOpenChange);
  const hasFooter = Boolean(footer);
  const reduceMotion = useReduceMotion();
  const [keyboard, setKeyboard] = useState(0);
  const [present, setPresent] = useState(open);
  const [drag, setDrag] = useState<{ offset: number; active: boolean }>();
  const gesture = useRef<{ x: number; y: number; started: number; locked: boolean }>();
  const canDrag = Boolean(dragToDismiss && !editor);
  const lastContent = useRef({ title, footer, children, editor, canDrag });
  const duration = reduceMotion ? reducedSheetDuration : sheetDuration;

  useLayoutEffect(() => {
    changeOpen.current = onOpenChange;
  }, [onOpenChange]);

  useLayoutEffect(() => {
    if (open) {
      lastContent.current = { title, footer, children, editor, canDrag };
      setPresent(true);
    }
  }, [open, title, footer, children, editor, canDrag]);

  useLayoutEffect(() => {
    gesture.current = undefined;
    if (open) setDrag(undefined);
    if (rootRef.current) rootRef.current.inert = !open;
  }, [open]);

  useLayoutEffect(() => {
    if (open || !present) return;
    const timer = setTimeout(() => setPresent(false), duration);
    return () => clearTimeout(timer);
  }, [open, present, duration]);

  function startDrag(event: ITouchEvent) {
    const touch = event.touches?.[0];
    if (!open || !touch || event.touches.length !== 1) return;
    gesture.current = { x: touch.clientX, y: touch.clientY, started: Date.now(), locked: false };
  }

  function cancelDrag() {
    gesture.current = undefined;
    setDrag((current) => current && { offset: 0, active: false });
  }

  function moveDrag(event: ITouchEvent) {
    const current = gesture.current;
    const touch = event.touches?.[0];
    if (!current || !touch) return;
    if (event.touches.length !== 1) { cancelDrag(); return; }
    const offset = touch.clientY - current.y;
    if (!current.locked) {
      const horizontal = Math.abs(touch.clientX - current.x);
      if (horizontal > dragLock && horizontal > Math.abs(offset)) { cancelDrag(); return; }
      if (offset <= dragLock) return;
      current.locked = true;
    }
    if (!reduceMotion) setDrag({ offset: Math.max(0, offset), active: true });
  }

  function endDrag(event: ITouchEvent) {
    const current = gesture.current;
    const touch = event.changedTouches?.[0];
    if (!current?.locked || !touch) { cancelDrag(); return; }
    gesture.current = undefined;
    const offset = touch.clientY - current.y;
    const speed = offset * 1000 / Math.max(1, Date.now() - current.started);
    if (offset > dismissDistance || (offset > dragLock && speed > dismissSpeed)) {
      if (!reduceMotion) setDrag({ offset, active: false });
      onOpenChange(false);
    } else {
      cancelDrag();
    }
  }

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
        if (root.classList.contains('beui-sheet--keyboard') &&
            (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement)) {
          document.activeElement.blur();
          return;
        }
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
      if (previousFocus instanceof HTMLElement && previousFocus !== document.body) {
        // Wait until React has applied the closing DOM and the background can receive focus again.
        requestAnimationFrame(() => {
          const focused = document.activeElement;
          if (previousFocus.isConnected && !previousFocus.closest('[inert]') &&
              (focused === document.body || root.contains(focused))) {
            previousFocus.focus({ preventScroll: true });
          }
        });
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
      root.classList.toggle('beui-sheet--keyboard', bottom > 0);
      const focused = document.activeElement;
      const scroll = root.querySelector<HTMLElement>('.beui-sheet__scroll');
      if (scroll && focused instanceof HTMLElement && scroll.contains(focused)) {
        const field = focused.getBoundingClientRect();
        const bounds = scroll.getBoundingClientRect();
        if (field.bottom > bounds.bottom - 12) scroll.scrollTop += field.bottom - bounds.bottom + 12;
        else if (field.top < bounds.top + 12) scroll.scrollTop -= bounds.top - field.top + 12;
      }
    }
    fitViewport();
    viewport.addEventListener('resize', fitViewport);
    viewport.addEventListener('scroll', fitViewport);
    return () => {
      viewport.removeEventListener('resize', fitViewport);
      viewport.removeEventListener('scroll', fitViewport);
      root.style.removeProperty('--beui-sheet-bottom');
      root.style.removeProperty('--beui-sheet-available');
      root.classList.remove('beui-sheet--keyboard');
    };
  }, [open, hasFooter]);

  useLayoutEffect(() => {
    if (process.env.TARO_ENV !== 'weapp' || !open || !editor) return;
    const resize = ({ height }: { height: number }) => setKeyboard(height);
    Taro.onKeyboardHeightChange(resize);
    return () => {
      Taro.offKeyboardHeightChange(resize);
      setKeyboard(0);
    };
  }, [open, editor]);

  useLayoutEffect(() => {
    if (process.env.TARO_ENV !== 'h5' || !open || !scrollTo) return;
    const root = rootRef.current;
    const field = root?.querySelector<HTMLElement>(`#${scrollTo}`);
    if (!field) return;
    const control = field.querySelector<HTMLElement>('input, textarea, button, [role="button"]');
    control?.focus({ preventScroll: true });
    field.scrollIntoView({ block: 'nearest' });
  }, [open, scrollTo]);

  if (!open && !present) return null;
  const web = process.env.TARO_ENV === 'h5';
  const webProps = web ? { 'aria-labelledby': titleId, 'aria-modal': open } : {};
  const content = open ? { title, footer, children, editor, canDrag } : lastContent.current;
  const style = {
    '--beui-sheet-duration': `${duration}ms`,
    '--beui-sheet-drag': `${drag?.offset ?? 0}px`,
    ...(keyboard ? { '--beui-sheet-bottom': `${keyboard}px` } : {}),
  } as CSSProperties;

  return (
    <View className={`beui-sheet${content.editor ? ' beui-sheet--editor' : ''}${keyboard ? ' beui-sheet--keyboard' : ''}${reduceMotion ? ' beui-sheet--reduce-motion' : ''}${drag ? ' beui-sheet--drag-used' : ''}${drag?.active ? ' beui-sheet--dragging' : ''}${open ? '' : ' beui-sheet--closing'}`}
      ariaHidden={!open || undefined} style={style}
      ref={web ? rootRef : undefined}>
      <View className="beui-sheet__shade" onClick={() => onOpenChange(false)} ariaHidden />
      <View {...webProps} className="beui-sheet__panel" ariaRole="dialog" ariaLabel={web ? undefined : content.title}>
        <View className={`beui-sheet__header${content.canDrag ? ' beui-sheet__header--draggable' : ''}`}>
          {content.canDrag ? <View className="beui-sheet__handle" ariaHidden
            onTouchStart={(event) => startDrag(event as ITouchEvent)}
            onTouchMove={(event) => moveDrag(event as ITouchEvent)}
            onTouchEnd={(event) => endDrag(event as ITouchEvent)}
            onTouchCancel={cancelDrag}><View className="beui-sheet__grip" /></View> : null}
          <Text id={titleId} className="beui-sheet__title" ariaRole="heading">{content.title}</Text>
          <ButtonBase variant="ghost" onClick={() => onOpenChange(false)}>关闭</ButtonBase>
        </View>
        {web ? (
          <div className="beui-sheet__scroll beui-scrollbar">{content.children}</div>
        ) : (
          <ScrollView className="beui-sheet__scroll beui-scrollbar" scrollY scrollIntoView={scrollTo}>{content.children}</ScrollView>
        )}
        {content.footer ? <View className="beui-sheet__footer">{content.footer}</View> : null}
      </View>
    </View>
  );
}
