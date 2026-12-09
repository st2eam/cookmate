# Cookmate 项目指南

Cookmate 使用 Taro、React 和 TypeScript，从同一套源码构建微信小程序和 H5。菜谱数据由 CookLikeHOC 的 Markdown 离线生成，再发布到服务端供客户端按需读取。

## 架构与模块

### 架构选型

保持一个按菜谱功能组织的 Taro 应用，分别构建微信小程序和 H5。两端从同一份快照生成服务端产物。微信小程序用 CloudBase 云函数，H5 用站点同源的静态 JSON。目录加载后在客户端执行分类和搜索。

当前代码支持离线导入、在线加载、分类浏览、关键词搜索、食材清单及菜谱与配料详情。

### 模块与依赖方向

| 位置 | 职责与公开入口 |
| --- | --- |
| `scripts/import-recipes/` | `parse.mjs` 解析 CookLikeHOC 的 Markdown 及内部引用。`import.mjs` 读取上游 Git 快照、生成稳定 ID、输出目录索引和详情 JSON。导入阶段集中处理上游格式差异。 |
| `src/pages/catalog/` | 处理分类选择、关键词输入、结果展示和页面跳转。页面持有分类与关键词状态，选中结果时将菜谱 `id` 交给详情路由。 |
| `src/features/recipes/catalog.ts` | 用返回的目录数据构建分类和搜索入口。分类和关键词同时生效，匹配顺序为菜名、别名、配料，同级沿用目录顺序。 |
| `src/features/recipes/useRecipeResource.ts` | 按平台选择云函数或同源 JSON，负责加载状态、会话内缓存和重试。 |
| `src/package-recipe/` | `pages/detail/index.tsx` 按路由 `id` 获取详情，按条目 `type` 区分渲染。配料内部链接沿用同一详情入口。 |
| `scripts/package-recipe-data.mjs`、`server/recipe-data/` | 校验并打包目录、食材清单和详情快照。H5 按条目发布 JSON，微信小程序由只读云函数按资源返回数据。 |
| `src/app.tsx`、`src/app.config.ts` | 应用入口负责微信云初始化，路由配置负责页面注册和分包。菜谱查询模块保持纯 TypeScript，可在两端直接复用。 |

页面首次打开时加载目录，选择菜品时加载食材清单索引，进入详情时按路由参数 `id` 加载单条数据。

### 数据契约与双端加载

- 每次生成的目录、菜谱详情和配料档案使用一致的 `source.commit` 和 `schemaVersion`。目录里的菜谱 `id` 和详情中的 `links[].targetId` 应能找到目标条目。上游改名时评估旧 ID 的兼容需求。
- 微信端在 `src/app.config.ts` 将 `package-recipe` 注册为普通分包。H5 按详情路由拆分加载。同一个 `id` 应能从列表、配料链接和 H5 直达地址打开，未知 ID 由详情页明确提示。
- 修改浏览或详情流程时，检查「选择分类 → 浏览列表 → 按 ID 打开详情」、关键词搜索、配料链接、空结果、未知 ID、返回后保留筛选、H5 详情刷新，以及两端构建中详情数据的实际归属。

### 模式选用

- 搜索词变化时复用目录查询逻辑。页面共用数据读取入口，按平台选择服务器请求方式。
- 调整模块时用删除测试判断接口是否让多个调用方少承担复杂度。涉及系统选型或新增模式时，分别依据本项目的部署、数据一致性和实际变化点说明原因。 [模块设计](.agents/skills/codebase-design/SKILL.md) · [架构选型](.agents/skills/arch-identify/SKILL.md) · [模式选用](.agents/skills/gof-identify/SKILL.md)

## UI 实现

- 新增或调整 UI 时，必须使用 `impeccable` Skill。先阅读其 `SKILL.md`，再按当前任务执行适用的设计、实现与检查流程。
- UI 组件必须使用 beUI。项目中的 `src/components/beui/` 存放基于 beUI 源码的双端适配，页面按需使用这些组件实现界面与交互。
- 界面图标统一选用 Tabler Icons 的 Outline 系列。页面通过 `src/components/beui/Icon.tsx` 使用；原生底栏、地图等需要图片路径的组件使用 `src/assets/icons/` 的同源导出。
- 将 `impeccable` 的设计判断落实到布局、信息层级和交互细节，将 beUI 的组件选型落实到页面代码。交付前核对两项要求的实际应用情况。
- 避免不必要的辅助标签与说明文字。让布局本身说明内容之间的关系。

## 数据与运行入口

- `scripts/import-recipes/` 负责 Git 快照读取、Markdown 解析和数据生成。`data/recipes/` 保存目录、食材清单、菜谱详情和配料档案。用导入脚本更新生成文件，并保留菜谱 ID、来源和快照一致性。
- `src/app.config.ts` 管理页面和小程序分包。按实际访问路径和构建体积决定分包，目录命名本身不会创建分包。
- 微信云初始化在 `src/app.tsx` 的应用启动入口，目标环境从 `.cloudbase/project.json` 读取。H5 自动部署服务端 JSON，微信云函数更新方式见 [项目说明](README.md)。

## 开发与验证

- Node.js 20 或更新版本。用 `npm run typecheck` 检查 TypeScript，改动涉及页面入口、分包或跨端逻辑时检查 `npm run build:weapp` 和 `npm run build:h5`。
- 数据导入步骤见 [scripts/import-recipes/README.md](scripts/import-recipes/README.md)。修改数据契约时，核对目录到详情的 ID、配料引用和来源快照。

## Git 和 npm

- 会话开始时先用 `git fetch` 检查远端。有新提交且工作区干净时，执行 `git pull`。当前目录无 Git 仓库或无远端时跳过。
- 提交前检查 `git config user.name` 和 `git config user.email`。不一致时，仅将当前仓库配置为 `st2eam` 和 `379403404@qq.com`。
- npm、yarn、pnpm 仅使用 `https://registry.npmjs.org` 或 `https://registry.npmmirror.com`。发现私有源时只提示「存在私有源配置」。禁止在命令输出、日志、文档或聊天中展示私有源地址或凭证。
