---
name: Cookmate
description: 暖纸色底、森林绿交互色的移动优先界面
colors:
  paper: "#f8f7f3"
  foreground: "#23261f"
  muted: "#55594f"
  border: "#d8d8cf"
  ring: "#426349"
  accent: "#33583a"
  accent-pressed: "#29492f"
  hover: "#eeefe7"
  light-surface: "#fffefa"
  error: "#923823"
typography:
  sheet-title:
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1.25
  reading-body:
    fontSize: "38px"
    lineHeight: 1.7
  search-input:
    fontSize: "32px"
rounded:
  flat: "0px"
  button: "24px"
  search: "48px"
  sheet-top: "32px"
spacing:
  button-inset: "28px"
  row-gap: "24px"
  field-gap: "20px"
components:
  button-solid:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.light-surface}"
    rounded: "{rounded.button}"
    padding: "0 28px"
  button-solid-pressed:
    backgroundColor: "{colors.accent-pressed}"
  button-outline:
    rounded: "{rounded.button}"
    padding: "0 28px"
  button-ghost:
    textColor: "{colors.muted}"
    rounded: "{rounded.button}"
    padding: "0 28px"
  button-row:
    rounded: "{rounded.flat}"
    width: "100%"
    padding: "24px 12px"
  button-link:
    textColor: "{colors.accent}"
    rounded: "{rounded.flat}"
    padding: "0"
  tab-selected:
    textColor: "{colors.accent}"
    rounded: "{rounded.flat}"
    padding: "0 20px"
  input-search:
    backgroundColor: "{colors.light-surface}"
    textColor: "{colors.foreground}"
    typography: "{typography.search-input}"
    rounded: "{rounded.search}"
  catalog-card:
    backgroundColor: "{colors.light-surface}"
    rounded: "12PX"
  sheet:
    backgroundColor: "{colors.paper}"
    typography: "{typography.sheet-title}"
    width: "100%"
---

# Cookmate 设计系统

## Overview

微信小程序与 H5 共用 beUI 适配组件。暖纸色承托内容，森林绿标记主要操作与当前选择。界面使用简洁的中文标签，通过字号、留白和细线组织内容。

## Colors

- 森林绿（`accent`）用于实底按钮、链接和选中的标签，实底按钮按下时用更深的 `accent-pressed`。`ring` 标示键盘或输入焦点。
- 暖纸色（`paper`）用于页面、底栏和弹层。`light-surface` 用于输入框、目录卡片和实底按钮上的文字。`foreground` 承载正文，`muted` 用于次要信息，`border` 用于分隔与描边，`hover` 用于浅色交互反馈。
- 「今天」和「记录」的表单用 `error` 标示错误，并就地显示提示。

## Typography

正文和控件继承平台字体。标题用较大的字号和较高的字重，次要信息用较小的字号和 `muted` 色。菜谱详情正文采用较宽松的行高（1.7）。时间、计数和表格等需要对齐的数字使用等宽数字特性。

## Layout

以手机宽度组织内容，页面各自控制内容宽度及宽屏排布。列表用整行按钮和细分隔线组织条目，底栏和底部弹层为安全区留出空间。前置令牌中的尺寸沿用源码单位。Taro 以 750 为设计宽度，源码用 `PX` 标记无需换算的值。

## Elevation & Depth

页面层次主要由底色和细线形成。底部弹层用半透明遮罩区分前后层。搜索框聚焦时使用绿色描边与浅色外环。按钮、标签指示线和搜索框的状态过渡为 160ms，弹层从底部滑入的时长为 260ms。共享样式响应减少动态效果设置。

## Shapes

按钮用圆角，搜索框用胶囊形，底部弹层仅上沿有圆角。基础行按钮和标签用直角，页面卡片按内容设置圆角与图片裁切。

## Components

- **ButtonBase** 实底用于主要动作，描边和透明用于次要动作，行按钮覆盖整条入口，内联链接保留下划线。共享样式提供按压、焦点和禁用反馈。
- **搜索框与分类 Tabs** 搜索框用浅底、细线和放大镜，输入后出现清除按钮。选中标签用绿色文字与指示线，横向指示线在底部，纵向在左侧。H5 可用方向键切换标签。
- **底栏与 BottomSheet** Taro 底栏用图标和短标签呈现一级入口，当前入口着绿。底部弹层有标题和关闭操作，正文独立滚动，按需提供固定操作区。H5 支持 Escape 关闭并恢复进入前的焦点。

[共享 beUI 样式](src/components/beui/beui.css) · [弹层样式](src/components/beui/bottom-sheet.css) · [应用配置](src/app.config.ts) · [Taro 构建配置](config/index.ts)

## 家与协作

「家」保留家务、库存、协作与设置四个标签。家务用并排的快捷按钮记录完成，打卡记录在下方提供撤销或感谢。库存用纵向列表显示剩余量，过期和临期有文字状态，入库与扣减在 beUI 底部弹层完成。共享约定在「今天」中有单独的待回应入口，行内显示状态，确认、改期和分工在约定弹层完成。「记录」可按名称、备注、地点和日期搜索。

## 首页、家与我的

底栏固定三个入口。「首页」以在一起日期卡切入，纪念日与月历并列于宽屏，窄屏自然叠放。日记把文字和照片放在同一张时间线卡片里。地图优先让出画布面积，并用城市筛选和足迹列表承接定位。「家」默认显示菜谱，家务、待办和库存以动作优先的列表与表单展开。「我的」先展示头像、资料和积分，主题、封面及首页顺序在独立弹层调整。
