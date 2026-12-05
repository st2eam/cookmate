import { useLaunch } from '@tarojs/taro';
import type { PropsWithChildren } from 'react';
import cloudbase from '../.cloudbase/project.json';

if (process.env.TARO_ENV === 'h5') {
  require('./h5.css');
}

export default function App({ children }: PropsWithChildren) {
  useLaunch(() => {
    if (process.env.TARO_ENV !== 'weapp') return;

    if (typeof wx === 'undefined' || typeof wx.cloud?.init !== 'function') {
      console.warn('当前微信运行环境不支持云开发。');
      return;
    }

    const env = cloudbase.envId.trim();
    if (!env) {
      console.error('请在 .cloudbase/project.json 中配置云环境 ID。');
      return;
    }

    try {
      wx.cloud.init({ env, traceUser: false });
    } catch (error) {
      console.error('微信云开发初始化失败', error);
    }
  });

  return children;
}
