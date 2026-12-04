# Cookmate 项目指南

Cookmate 使用 Taro、React 和 TypeScript，从同一套源码构建微信小程序和 H5。菜谱数据由 CookLikeHOC 的 Markdown 离线生成，目录、搜索和详情可以使用本地数据。

## 架构与模块

### 架构选型

保持一个按菜谱功能组织的 Taro 应用，分别构建微信小程序和 H5。菜谱数据按快照随各端产物发布，分类、搜索和详情在客户端读取本地数据。CloudBase 暂承担微信端的云能力初始化，后续在有明确的在线数据需求时再决定云端职责。

当前代码已具备离线导入、分类浏览、关键词搜索、菜谱与配料详情，以及微信云初始化。 [Archify 架构图](.archify/architecture-cookmate-20261204-132530/cookmate.html)

### 模块与依赖方向

| 位置 | 职责与公开入口 |
| --- | --- |
| `scripts/import-recipes/` | `parse.mjs` 解析 CookLikeHOC 的 Markdown 及内部引用。`import.mjs` 读取上游 Git 快照、生成稳定 ID、输出目录索引和详情 JSON。导入阶段集中处理上游格式差异。 |
| `src/pages/catalog/` | 处理分类选择、关键词输入、结果展示和页面跳转。页面持有分类与关键词状态，选中结果时将菜谱 `id` 交给详情路由。 |
| `src/features/recipes/catalog.ts` | 目录与搜索的共享查询模块。提供 `listCategories()` 和 `searchRecipes({ categoryId, keyword })`，只读取 `src/data/generated/catalog.json`。分类和关键词同时生效，匹配顺序为菜名、别名、配料，同级沿用目录顺序。 |
| `src/package-recipe/` | `pages/detail/index.tsx` 按路由 `id` 展示详情。`entries.ts` 提供 `getEntry(id)`，只在包内读取菜谱和配料 JSON。用条目的 `type` 区分展示内容，配料内部链接沿用同一详情入口。 |
| `src/app.tsx`、`src/app.config.ts` | 应用入口负责微信云初始化，路由配置负责页面注册和分包。菜谱查询模块保持纯 TypeScript，可在两端直接复用。 |

页面依赖对应的查询入口，查询入口依赖本地 JSON。离线导入器只通过生成文件向运行时提供数据。目录到详情的边界是路由参数 `id`，主入口只加载目录索引，详情数据由详情入口加载。

### 数据契约与双端加载

- 每次生成的目录、菜谱详情和配料档案使用一致的 `source.commit` 和 `schemaVersion`。目录里的菜谱 `id` 和详情中的 `links[].targetId` 应能找到目标条目。上游改名时评估旧 ID 的兼容需求。
- 微信端在 `src/app.config.ts` 将 `package-recipe` 注册为普通分包。H5 按详情路由拆分加载。同一个 `id` 应能从列表、配料链接和 H5 直达地址打开，未知 ID 由详情页明确提示。
- 修改浏览或详情流程时，检查「选择分类 → 浏览列表 → 按 ID 打开详情」、关键词搜索、配料链接、空结果、未知 ID、返回后保留筛选、H5 详情刷新，以及两端构建中详情数据的实际归属。

### 模式选用

- 本阶段用函数表达目录查询和详情读取。搜索词变化时复用查询逻辑。有两种需要切换的实际算法时，再评估 Strategy。有本地和云端等多个实际读取来源时，再评估共享的数据读取接口。
- 调整模块时用删除测试判断接口是否让多个调用方少承担复杂度。涉及系统选型或新增模式时，分别依据本项目的部署、数据一致性和实际变化点说明原因。 [模块设计](.agents/skills/codebase-design/SKILL.md) · [架构选型](.agents/skills/arch-identify/SKILL.md) · [模式选用](.agents/skills/gof-identify/SKILL.md)

## UI 实现

- 新增或调整 UI 时，必须使用 `impeccable` Skill。先阅读其 `SKILL.md`，再按当前任务执行适用的设计、实现与检查流程。
- UI 组件必须使用 beUI。项目中的 `src/components/beui/` 存放基于 beUI 源码的双端适配，页面按需使用这些组件实现界面与交互。
- 将 `impeccable` 的设计判断落实到布局、信息层级和交互细节，将 beUI 的组件选型落实到页面代码。交付前核对两项要求的实际应用情况。
- 避免不必要的辅助标签与说明文字。让布局本身说明内容之间的关系。

## 数据与运行入口

- `scripts/import-recipes/` 负责 Git 快照读取、Markdown 解析和数据生成。`src/data/generated/` 保存目录索引，`src/package-recipe/data/` 保存详情和配料档案。用导入脚本更新生成文件，并保留菜谱 ID、来源和快照一致性。
- `src/app.config.ts` 管理页面和小程序分包。按实际访问路径和构建体积决定分包，目录命名本身不会创建分包。
- 微信云初始化在 `src/app.tsx` 的应用启动入口，目标环境从 `.cloudbase/project.json` 读取。云调用与菜谱本地查询分别保持各自的依赖边界。

## 开发与验证

- Node.js 20 或更新版本。用 `npm run typecheck` 检查 TypeScript，改动涉及页面入口、分包或跨端逻辑时检查 `npm run build:weapp` 和 `npm run build:h5`。
- 数据导入步骤见 [scripts/import-recipes/README.md](scripts/import-recipes/README.md)。修改数据契约时，核对目录到详情的 ID、配料引用和来源快照。

## Git 和 npm

- 会话开始时先用 `git fetch` 检查远端。有新提交且工作区干净时，执行 `git pull`。当前目录无 Git 仓库或无远端时跳过。
- 提交前检查 `git config user.name` 和 `git config user.email`。不一致时，仅将当前仓库配置为 `st2eam` 和 `379403404@qq.com`。
- npm、yarn、pnpm 仅使用 `https://registry.npmjs.org` 或 `https://registry.npmmirror.com`。发现私有源时只提示「存在私有源配置」。禁止在命令输出、日志、文档或聊天中展示私有源地址或凭证。
