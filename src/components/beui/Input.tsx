// Adapted from beUI Input (https://beui.dev/r/input.json). See LICENSE.
import { Input as TaroInput, Text, View } from '@tarojs/components';
import { useRef, useState } from 'react';
import ButtonBase from './ButtonBase';
import Icon from './Icon';

interface InputProps {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onCommit?: (value: string) => void;
}

export default function Input({ value, placeholder, onChange, onCommit }: InputProps) {
  const [focused, setFocused] = useState(false);
  const [composition, setComposition] = useState<string>();
  const composing = useRef(false);
  const field = useRef<HTMLInputElement>(null);

  function clear() {
    composing.current = false;
    setComposition(undefined);
    onChange('');
    onCommit?.('');
    field.current?.focus();
  }

  return (
    <View className={`beui-field${focused ? ' beui-field--focused' : ''}${process.env.TARO_ENV === 'weapp' ? ' beui-field--touch' : ''}`}>
      <Icon name="search" size={16} />
      {process.env.TARO_ENV === 'h5' ? (
        <input ref={field} className="beui-field__input beui-field__native" type="text" role="searchbox"
          value={composition ?? value} placeholder={placeholder} aria-label={placeholder} autoComplete="off" enterKeyHint="search"
          onCompositionStart={(event) => { composing.current = true; setComposition(event.currentTarget.value); }}
          onCompositionEnd={(event) => {
            composing.current = false;
            setComposition(undefined);
            onChange(event.currentTarget.value);
          }}
          onChange={(event) => {
            if (composing.current) setComposition(event.currentTarget.value);
            else onChange(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && !composing.current) onCommit?.(event.currentTarget.value);
          }}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
      ) : (
        <TaroInput className="beui-field__input" value={value} placeholder={placeholder}
          placeholderClass="beui-field__placeholder" ariaLabel={placeholder} confirmType="search"
          onInput={(event) => onChange(event.detail.value)} onConfirm={(event) => onCommit?.(event.detail.value)}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
      )}
      {value ? <ButtonBase variant="ghost" label="清空搜索" onClick={clear}><Text>清除</Text></ButtonBase> : null}
    </View>
  );
}
