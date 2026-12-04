# CookLikeHOC 菜谱导入

本地上游检出在 `sources/CookLikeHOC/`。导入脚本读取该检出的 `HEAD`，每条记录保留原始文件路径和指向该提交的链接。

从项目根目录执行以下命令可重新生成数据。需要 Git 和 Node.js 20 或更新版本。

```sh
npm --prefix scripts/import-recipes ci --registry=https://registry.npmjs.org
npm --prefix scripts/import-recipes run import
```

| 文件 | 用途 |
| --- | --- |
| `data/recipes/catalog.json` | 首页分类、菜名、别名和配料检索词 |
| `data/recipes/shopping.json` | 按菜谱 ID 索引食材和明确关联的原文用量，保留计量基准及配料档案 ID |
| `data/recipes/recipes.json` | 按 ID 查询菜谱，包含配料、工艺、营养信息和来源 |
| `data/recipes/ingredients.json` | 按 ID 查询配料档案，包含公开成分和披露状态 |
| `scripts/import-recipes/import-report.json` | 记录缺少工艺说明的条目和需要人工检查的转换问题 |

`sections` 保留原始章节顺序、章节标题和内容块。列表项保留原文用量与单位，`links[].targetId` 可以跳转到对应的菜谱或配料。`hasMethod: false` 表示源文档没有工艺章节。图片和视频在 `sourceMedia` 中记录来源，客户端发布所用素材可根据授权另行选择。

数据 ID 根据源文件路径生成，同一文件在后续内容更新中使用相同 ID。上游改名或移动文件时，发布前应检查已分享的旧 ID 是否需要兼容。四个数据文件中的 `source.commit` 应一致。食材清单用量按明确的原文写法提取，并区分工艺份量、腌制比例、出品用量和每份成品。

H5 构建和微信云函数会从这四个文件生成各自的服务端发布产物。更新发布方式见 [项目说明](../../README.md)。
