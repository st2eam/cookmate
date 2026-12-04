// Adapted from beUI Input (https://beui.dev/r/input.json). See LICENSE.
import { Input as TaroInput, Text, View } from '@tarojs/components';
import { useState } from 'react';
import ButtonBase from './ButtonBase';

interface InputProps {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

export default function Input({ value, placeholder, onChange }: InputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View className={`beui-field${focused ? ' beui-field--focused' : ''}`}>
      <View className="beui-field__icon" ariaHidden />
      {process.env.TARO_ENV === 'h5' ? (
        <input
          type="search"
          className="beui-field__input"
          value={value}
          placeholder={placeholder}
          aria-label={placeholder}
          onChange={(event) => onChange(event.currentTarget.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      ) : (
        <TaroInput
          className="beui-field__input"
          value={value}
          placeholder={placeholder}
          placeholderClass="beui-field__placeholder"
          ariaLabel={placeholder}
          confirmType="search"
          onInput={(event) => onChange(event.detail.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      )}
      {value ? (
        <ButtonBase variant="ghost" label="清空搜索" onClick={() => onChange('')}>
          <Text>清除</Text>
        </ButtonBase>
      ) : null}
    </View>
  );
}
