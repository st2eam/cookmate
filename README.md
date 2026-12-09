# Cookmate

## 本地构建

使用 Node.js 20 或更新版本，在项目根目录执行：

```sh
npm ci --registry=https://registry.npmjs.org
npm run typecheck
npm run build:weapp
npm run build:h5
```

小程序产物位于 `dist/weapp/`，用微信开发者工具导入项目根目录。H5 产物位于 `dist/h5/`，可通过静态 HTTP 服务预览。两端首次打开菜谱时联网加载目录，打开详情时按 ID 获取对应条目，首次选择菜品时加载食材索引。已选菜品保存在当前设备。

## H5 自动部署

推送到 `main` 后，H5 源码、构建配置或菜谱数据的变更会触发部署。GitHub Actions 在缓存未命中时安装依赖、检查 TypeScript 并构建 H5。仅更新菜谱数据时，流程优先复用已验证的前端产物，并重新打包当前提交的菜谱快照。可在仓库的 [Actions](https://github.com/st2eam/cookmate/actions/workflows/deploy-h5.yml) 手动运行或查看发布结果，也可直接打开 [H5 站点](https://st2eam.github.io/cookmate/)。

如果在其他仓库复用此流程，先在仓库的 **Settings → Pages → Build and deployment** 中将 **Source** 设为 **GitHub Actions**。

## 微信云开发

小程序在应用启动时调用 `wx.cloud.init`，环境 ID 来自 `.cloudbase/project.json`。该环境在 CloudBase 控制台显示为 `cookmate`。Cookmate 的 AppID 在 `project.config.json` 中配置。真机云调用要求该 AppID 已开通云开发且关联到此环境。

小程序通过 CloudBase 的 `recipe-data` 云函数读取快照。上游照片和 Cookmate 生成的写实配图均由 H5 发布到静态服务端，小程序使用云函数返回的 HTTPS 图片地址。发布新快照时，先发布 H5 图片，再更新云函数。自托管时可在打包云函数前设置 `COOKMATE_RECIPE_MEDIA_BASE_URL` 为站点的 HTTPS 根地址。

重新生成菜谱后，用已登录 CloudBase 的 CLI 构建并更新函数：

```sh
npm run build:recipe-function
tcb fn deploy recipe-data --dir dist/cloudbase/recipe-data --runtime Nodejs20.19 --install-dependency false --force -e "$(node -p "require('./.cloudbase/project.json').envId")"
```

菜谱数据的更新步骤见 [导入说明](scripts/import-recipes/README.md)。

## 家庭日常与双人协作

「今天」可改期、撤销完成、导出日历或复制时间地点。「家」里的家务和库存可在本机使用。「家 → 设置」提供个人数据 JSON 备份和合并恢复。H5 下载备份文件，小程序通过微信转发文件并从聊天选择文件恢复。共享家庭数据由云端保管，个人照片及备注记在设备的备份里。

共享功能由独立的 `cookmate-household` 云函数提供，沿用项目配置的 CloudBase 环境。部署前在文档数据库创建 `cookmate_profiles`、`cookmate_homes`、`cookmate_invites`、`cookmate_browser_codes`、`cookmate_browser_sessions`、`cookmate_home_items` 和 `cookmate_operations` 七个集合，客户端读写规则设为禁止。为 `cookmate_home_items` 配置 `homeId`、`_id` 的组合索引以支持家庭分页读取。启用浏览器匿名登录，并添加实际 H5 来源到 Web 安全域名。部署 `server/household` 为 Node.js 普通云函数，由平台安装依赖，并配置服务端环境变量 `COOKMATE_WEAPP_APP_ID` 为当前小程序 AppID。浏览器匿名会话在小程序确认一次性码后才可访问家庭，授权三十天有效，可从小程序撤销。

预览版本在 `.cloudbase/project.json` 将 `householdEnabled` 设为 `true`。发布前用两个微信账号和一个 H5 浏览器验证授权、家庭邀请、接受约定、库存并发更新及退出后的访问。完成验收后再开启发布版本的开关。可先在本地运行 `node --test server/household/test/service.test.js` 验证权限、操作回放和冲突处理。H5 支持首次在线访问后重新打开已查阅过的菜谱，使用离线步骤文字时可手动重试连接。

## 首页、家与我的

H5 和小程序共用三个底栏入口。「首页」包含纪念日、日记、地图。「家」先打开「今天吃什么」，待办、家务、心愿商店、券包和库存都在同一入口。「我的」管理资料、装扮、家庭与备份。已有菜谱直达路径、活动邀请和本机完成记录继续可打开。

双端联调需要在原 CloudBase 环境新建 `cookmate_journal` 文档集合，为 `scope`、`_id` 建组合索引，将客户端权限设为禁止。云函数通过既有微信或浏览器授权检查每条记录所属的本人或家庭。云存储使用私有访问，验证从客户端凭文件 ID 无法直接读取。配置服务端 `COOKMATE_BACKUP_SECRET` 用于备份签名，使用独立随机密钥并妥善保管。若轮换签名密钥，需要保留验证旧备份的方式。

高德 POI 搜索由云函数调用，服务端配置 `AMAP_WEB_SERVICE_KEY`。H5 地图使用 `.cloudbase/project.json` 的 `amapWebKey` 和 `amapServiceHost`，后者填写以 `/_AMapService` 结尾的 HTTPS 代理地址。可部署 `server/map-proxy` 并在代理运行环境配置 `AMAP_JS_SECURITY_CODE`、`COOKMATE_MAP_ORIGINS`。在高德控制台限定 Web Key 的访问域名。地图配置和微信体验版需在同一轮联合验收中验证。

预览构建打开 `householdEnabled`，用两位家庭成员及一个无关账号验证私密日记、照片权限、共享评论、足迹选点、打卡确认、兑换与兑现。备份先试个人和家庭各自的导出与重复导入，再验证不属于当前账号或家庭的备份会被拒绝。当前工作区默认保留本机预览模式。
