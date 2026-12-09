import { Image, Input, Picker, Text, View } from '@tarojs/components';
import { useState } from 'react';
import ButtonBase from '../../components/beui/ButtonBase';
import { chooseRecordPhotos } from '../../features/together/portable';
import { localDate } from '../../features/together/plans';

export const weapp = process.env.TARO_ENV === 'weapp';
export const moods = ['开心', '平静', '想你', '疲惫', '低落'];
export const weather = ['晴', '多云', '雨', '雪', '阴'];

export function Field({ label, value, onChange, max = 100, managedKeyboard = false, onKeyboardHeightChange }: {
  label: string; value: string; onChange: (value: string) => void; max?: number;
  managedKeyboard?: boolean; onKeyboardHeightChange?: (height: number) => void;
}) {
  return <View className="journal-field">
    <Text>{label}</Text>
    <Input className="together-field" ariaLabel={label} nativeProps={weapp ? undefined : { 'aria-label': label }}
      value={value} maxlength={max} adjustPosition={!managedKeyboard} cursorSpacing={12}
      onKeyboardHeightChange={(event) => onKeyboardHeightChange?.(event.detail.height)}
      onInput={(event) => onChange(event.detail.value)} />
  </View>;
}

export function DateField({ label, value, onChange, type = 'date' }: {
  label: string; value: string; onChange: (value: string) => void; type?: 'date' | 'time';
}) {
  if (weapp) return <View className="journal-field">
    <Text>{label}</Text>
    <Picker mode={type} value={value || (type === 'date' ? localDate() : '00:00')}
      onChange={(event) => onChange(event.detail.value)}>
      <View className="together-field">{value || '请选择'}</View>
    </Picker>
  </View>;
  return <label className="journal-field">
    <span>{label}</span>
    <input type={type} className="together-field" value={value} onChange={(event) => onChange(event.currentTarget.value)} />
  </label>;
}

export function Choices({ values, value, onChange, quiet }: {
  values: string[]; value?: string; onChange: (value: string) => void; quiet?: boolean;
}) {
  return <View className="together-actions journal-choices">
    {values.map((name) => <ButtonBase key={name} variant={value === name ? 'solid' : quiet ? 'ghost' : 'outline'} pressed={value === name}
      onClick={() => onChange(name)}>{name}</ButtonBase>)}
  </View>;
}

export function Photos({ photos, getUrl, onChange, onProcessingChange, max = 9 }: {
  photos: string[]; getUrl: (id: string) => string | undefined; onChange: (ids: string[]) => void;
  onProcessingChange?: (processing: boolean) => void; max?: number;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  return <View className="journal-field">
    {photos.length ? <View className="journal-photo-grid">
      {photos.map((id, index) => <View key={`${id}:${index}`} className="journal-photo-editor">
        {getUrl(id) ? <Image className="journal-photo" src={getUrl(id) ?? ''} mode="aspectFill" ariaLabel={`第 ${index + 1} 张照片`} /> : null}
        <ButtonBase variant="link" label={`移除第 ${index + 1} 张照片`} disabled={loading}
          onClick={() => onChange(photos.filter((_, offset) => offset !== index))}>移除</ButtonBase>
      </View>)}
    </View> : null}
    {photos.length < max ? <ButtonBase disabled={loading} onClick={() => {
      setLoading(true);
      onProcessingChange?.(true);
      setError('');
      void chooseRecordPhotos(max - photos.length, (picked, failed) => {
        onChange([...photos, ...picked].slice(0, max));
        if (failed) setError(`${failed} 张照片未能读取，其他照片已保留。可以重选失败照片。`);
      }).catch((reason) => {
        if (!/cancel/i.test(String(reason?.errMsg ?? reason?.message))) setError('没有读取到照片，请换一张重试。');
      }).finally(() => {
        setLoading(false);
        onProcessingChange?.(false);
      });
    }}>{loading ? '正在处理照片…' : max === 1 ? '选择照片' : `添加照片（${photos.length}/${max}）`}</ButtonBase> : null}
    {error ? <Text className="journal-error" ariaRole="status">{error}</Text> : null}
  </View>;
}
