// Adapted from beUI Button Base (https://beui.dev/r/button-base.json). See LICENSE.
import { Button } from '@tarojs/components';
import type { KeyboardEventHandler, PropsWithChildren } from 'react';
import './beui.css';

type ButtonBaseProps = PropsWithChildren<{
  variant?: 'outline' | 'ghost' | 'row' | 'link' | 'tab' | 'solid';
  onClick: () => void;
  disabled?: boolean;
  selected?: boolean;
  pressed?: boolean;
  label?: string;
  onKeyDown?: KeyboardEventHandler<HTMLButtonElement>;
}>;

export default function ButtonBase({
  children, onClick, variant = 'outline', disabled, selected, pressed, label, onKeyDown,
}: ButtonBaseProps) {
  const className = `beui-button beui-button--${variant}${selected ? ' beui-button--selected' : ''}${pressed ? ' beui-button--checked' : ''}`;
  const role = variant === 'tab' ? 'tab' : undefined;

  if (process.env.TARO_ENV === 'h5') {
    return (
      <button
        type="button"
        className={className}
        role={role}
        aria-selected={selected}
        aria-pressed={pressed}
        tabIndex={role ? (selected ? 0 : -1) : undefined}
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        {children}
      </button>
    );
  }

  return (
    <Button
      className={className}
      hoverClass="beui-button--pressed"
      hoverStartTime={0}
      hoverStayTime={100}
      ariaRole={role ?? 'button'}
      ariaSelected={selected}
      ariaLabel={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
