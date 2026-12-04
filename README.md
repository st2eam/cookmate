# Cookmate

## 本地构建

使用 Node.js 20 或更新版本，在项目根目录执行：

```sh
npm ci --registry=https://registry.npmjs.org
npm run typecheck
npm run build:weapp
npm run build:h5
```

小程序产物位于 `dist/weapp/`，用微信开发者工具导入项目根目录。H5 产物位于 `dist/h5/`，可通过静态 HTTP 服务预览。两端共用本地菜谱索引，可按分类或关键词找菜。点击菜名可加入食材清单，点击「详情」可查看工艺原文。从底部展开清单可查看食材用量和对应菜品，已选菜品保存在当前设备。

## 微信云开发

小程序在应用启动时调用 `wx.cloud.init`，环境 ID 来自 `.cloudbase/project.json`。该环境在 CloudBase 控制台显示为 `cookmate`。Cookmate 的 AppID 在 `project.config.json` 中配置。真机云调用要求该 AppID 已开通云开发且关联到此环境。

新增云函数时，在函数模块入口调用 `wx-server-sdk` 的 `cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })`。菜谱数据的更新步骤见 [导入说明](scripts/import-recipes/README.md)。
