// Adapted from beUI Button Base (https://beui.dev/r/button-base.json). See LICENSE.
import { Button, View } from '@tarojs/components';
import type { KeyboardEventHandler, PropsWithChildren } from 'react';
import './beui.css';

type ButtonBaseProps = PropsWithChildren<{
  variant?: 'outline' | 'ghost' | 'row' | 'link' | 'tab' | 'solid';
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
  selected?: boolean;
  pressed?: boolean;
  expanded?: boolean;
  label?: string;
  openType?: 'share';
  onKeyDown?: KeyboardEventHandler<HTMLElement>;
}>;

export default function ButtonBase({
  children, onClick, variant = 'outline', disabled: unavailable, busy, selected, pressed, expanded, label, openType, onKeyDown,
}: ButtonBaseProps) {
  const disabled = unavailable || busy;
  const scales = variant === 'solid' || variant === 'outline' || variant === 'ghost';
  const className = `beui-button beui-button--${variant}${scales ? ' beui-button--scale' : ''}${selected ? ' beui-button--selected' : ''}${pressed ? ' beui-button--checked' : ''}${busy ? ' beui-button--busy' : ''}`;
  const role = variant === 'tab' ? 'tab' : undefined;

  if (process.env.TARO_ENV === 'h5') {
    const webProps = {
      tabIndex: disabled || (role && !selected) ? -1 : 0,
      'aria-disabled': disabled || undefined,
      'aria-busy': busy || undefined,
      'aria-pressed': pressed,
      'aria-expanded': expanded,
      onKeyDown: ((event) => {
        if (disabled) return;
        onKeyDown?.(event);
        if (event.defaultPrevented || !['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
        if (event.key === 'Enter' && !event.repeat) onClick();
      }) as KeyboardEventHandler<HTMLElement>,
      onKeyUp: ((event) => {
        if (disabled || event.key !== ' ') return;
        event.preventDefault();
        onClick();
      }) as KeyboardEventHandler<HTMLElement>,
    };

    return (
      <View
        {...webProps}
        className={className}
        ariaRole={role ?? 'button'}
        ariaSelected={selected}
        ariaLabel={label}
        onClick={disabled ? undefined : onClick}
      >
        {children}
      </View>
    );
  }

  return (
    <Button
      className={`${className} beui-button--touch`}
      openType={openType}
      hoverClass="beui-button--pressed"
      hoverStartTime={0}
      hoverStayTime={100}
      ariaRole={role ?? 'button'}
      ariaSelected={selected}
      ariaLabel={label && expanded !== undefined ? `${label}，${expanded ? '已展开' : '已收起'}` : label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
