import { defineConfig } from '@tarojs/cli';

export default defineConfig({
  projectName: 'cookmate',
  designWidth: 750,
  deviceRatio: { 750: 1 },
  sourceRoot: 'src',
  outputRoot: `dist/${process.env.TARO_ENV}`,
  framework: 'react',
  compiler: 'webpack5',
  h5: {
    publicPath: './',
  },
});
