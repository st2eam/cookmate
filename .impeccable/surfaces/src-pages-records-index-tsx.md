---
version: 1
slug: "src-pages-records-index-tsx"
primary_target: "src/pages/records/index.tsx"
related_targets: ["src/pages/records/index.css"]
---

# 记录页

模式：Operate。用户在手机上回看一起完成的小事、补写备注或再次加入计划。

## Direction contract

**THESIS** 最近的一句话像打开手记时放在最上面的一页，旧记录可以按完成月份查找。

**OWN-WORLD** 继承 Cookmate 的暖纸色和森林绿。最新记录用深绿底、放大的日号以及已有的活动配图。月组用细线、日号栏和完整行按钮。

**STORY** 有备注时先读备注，无备注时读活动名。点整条打开 beUI 底部弹层，查看全文、继续写或加入想做清单。

**FIRST VIEWPORT** 手机先见标题与最近一条，再见月组；宽屏把最近一条与归档并排。空态用已有拍立得配图承接明确的「去今天」入口。

**FORM** 现有视觉系统内的单页改版，采用手记与月索引的组合。沿用现有配图，采用代码实现。

**FINISH** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
