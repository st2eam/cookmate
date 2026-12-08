# CookLikeHOC 菜谱导入

本地上游检出在 `sources/CookLikeHOC/`。导入脚本读取该检出的 `HEAD`，每条记录保留原始文件路径和指向该提交的链接。

从项目根目录执行以下命令可重新生成数据。需要 Git 和 Node.js 20 或更新版本。

```sh
npm --prefix scripts/import-recipes ci --registry=https://registry.npmjs.org
npm --prefix scripts/import-recipes run import
```

| 文件 | 用途 |
| --- | --- |
| `data/recipes/catalog.json` | 首页分类、简介、上游封面引用、菜名、别名和配料检索词 |
| `data/recipes/shopping.json` | 按菜谱 ID 索引食材和明确关联的原文用量，保留计量基准及配料档案 ID |
| `data/recipes/recipes.json` | 按 ID 查询菜谱，包含配料、工艺、营养信息和来源 |
| `data/recipes/ingredients.json` | 按 ID 查询配料档案，包含公开成分和披露状态 |
| `scripts/import-recipes/import-report.json` | 记录缺少工艺说明的条目和需要人工检查的转换问题 |

`sections` 保留原始章节顺序、章节标题和内容块。列表项保留原文用量与单位，`links[].targetId` 可以跳转到对应的菜谱或配料。`hasMethod: false` 表示源文档没有工艺章节。图片原始路径在 `sourceMedia` 中记录，展示位置与说明记录在对应章节或列表项。原文未引用但文件名可确认对应菜品的照片，由导入脚本显式补到该菜品详情。视频来源继续记录在 `sourceMedia`。

数据 ID 根据源文件路径生成，同一文件在后续内容更新中使用相同 ID。上游改名或移动文件时，发布前应检查已分享的旧 ID 是否需要兼容。四个数据文件中的 `source.commit` 应一致。食材清单用量按明确的原文写法提取，并区分工艺份量、腌制比例、出品用量和每份成品。

H5 构建和微信云函数会从这四个文件生成各自的服务端发布产物。更新发布方式见 [项目说明](../../README.md)。

H5 发布时将固定上游提交的照片写入服务端静态目录 `recipe-data/v1/media/<commit>/`。构建优先从本地上游 Git 对象读取，缺少检出时从对应提交下载。前端按接口提供的地址加载图片。

每道菜谱使用 `data/recipes/illustrations/<菜谱 ID>.webp` 中的 Cookmate 写实配图作为封面。配图根据菜名、做法版本和主要食材生成。详情页在原封面位置展示生成图并标注「AI 生成示意图」，原文没有封面时将生成图放在详情开头。原始快照继续保留上游封面和出处，其余正文图片沿用上游原图。

新增菜谱时，按菜谱 ID 补充 512 × 512 WebP。两端打包时检查每道菜的封面文件。H5 继续使用 `recipe-data/v1/illustrations/` 发布生成图，供小程序和 H5 按需加载。

步骤图存放在 `data/recipes/step-images/`。`manifest.json` 记录菜谱 ID、依次对应的步骤原文和插画描述，文件命名为 `<菜谱 ID>-<步骤编号>.webp`。步骤顺序、数量和原文全部匹配时，详情才使用图文卡。上游修改步骤后会恢复普通详情，确认图文仍对应后再更新清单。两端共用 H5 发布的 `recipe-data/v1/step-images/` 图片。

步骤插画使用 4:3 横图，沿用清晰的日系动画线条、食材本身的颜色和柔和暖光。保留器具边缘和食物表面的自然受光，避免在画面里画出光束。每张图聚焦当前步骤的动作或状态，在手机上也应能辨清食材轮廓。

运行 `npm run check:recipe-steps` 查看覆盖率，追加 `-- --backlog` 导出待配图菜谱及其步骤，追加 `-- --complete` 验收全量覆盖。原文中单独的工序标题会随步骤显示，明确连续编号的子步骤各自使用一张卡。
