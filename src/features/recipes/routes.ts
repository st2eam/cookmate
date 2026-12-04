import Taro from '@tarojs/taro';

export const catalogRoute = '/pages/catalog/index';
const detailRoute = '/package-recipe/pages/detail/index';

export async function openRecipeEntry(id: string) {
  const url = `${detailRoute}?id=${encodeURIComponent(id)}`;

  try {
    if (process.env.TARO_ENV === 'weapp' && Taro.getCurrentPages().length >= 10) {
      await Taro.redirectTo({ url });
    } else {
      await Taro.navigateTo({ url });
    }
    return true;
  } catch {
    void Taro.showToast({ title: '详情打开失败，请重试', icon: 'none' });
    return false;
  }
}
