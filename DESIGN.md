---
name: Cookmate
description: 暖纸、衬线标题与主题色组织的移动优先家用手账
colors:
  paper: "#f7f4ec"
  linen: "#efe9dc"
  foreground: "#20281f"
  muted: "#525d50"
  border: "#ded8ca"
  control-border: "#807d71"
  ring: "#42654a"
  accent: "#315740"
  accent-pressed: "#203f2d"
  hover: "#e8efe5"
  light-surface: "#fffcf6"
  on-accent: "#fffefa"
  rose-accent: "#804556"
  ink-accent: "#385776"
  error: "#922f28"
typography:
  page-title:
    fontFamily: '"Songti SC", "Noto Serif CJK SC", STSong, SimSun, Georgia, serif'
  sheet-title:
    fontFamily: '"Songti SC", "Noto Serif CJK SC", STSong, SimSun, Georgia, serif'
    fontSize: "23px"
    fontWeight: 600
    lineHeight: 1.25
  reading-body:
    fontSize: "max(16PX, 37px)"
    lineHeight: 1.7
  search-input:
    fontSize: "16PX"
rounded:
  flat: "0px"
  control: "12PX"
  pill: "9999PX"
  card: "16PX"
  sheet-top: "16PX"
spacing:
  button-inset: "16PX"
  row-gap: "12PX"
  field-gap: "8PX"
components:
  button-solid:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.pill}"
    padding: "0 16PX"
  button-solid-pressed:
    backgroundColor: "{colors.accent-pressed}"
  button-outline:
    rounded: "{rounded.pill}"
    padding: "0 16PX"
  button-ghost:
    textColor: "{colors.muted}"
    rounded: "{rounded.pill}"
    padding: "0 16PX"
  button-row:
    rounded: "{rounded.flat}"
    width: "100%"
    padding: "12PX 8PX"
  button-link:
    textColor: "{colors.accent}"
    rounded: "{rounded.flat}"
    padding: "0"
  tab-selected:
    textColor: "{colors.accent}"
    rounded: "{rounded.flat}"
    padding: "0 12PX"
  input-search:
    backgroundColor: "{colors.light-surface}"
    textColor: "{colors.foreground}"
    typography: "{typography.search-input}"
    rounded: "{rounded.pill}"
  catalog-card:
    backgroundColor: "{colors.light-surface}"
    rounded: "{rounded.card}"
  sheet:
    backgroundColor: "{colors.light-surface}"
    textColor: "{colors.accent}"
    typography: "{typography.sheet-title}"
    rounded: "{rounded.sheet-top}"
    width: "100%"
---

# Cookmate 设计系统

## Overview

微信小程序与 H5 共用 beUI 适配组件。暖纸底、衬线标题与细分隔线形成手账式层级。照片和重点版块用于聚焦当页内容，主要操作与选中状态使用当前主题色。

## Colors

- 松绿（`accent`）是默认主题。胭脂与墨蓝替换内容区的主色、按压色、焦点色、分隔线和浅色反馈，底栏沿用默认松绿。
- 暖纸色（`paper`）用于页面和底栏，亚麻色（`linen`）衬托重点内容。`light-surface` 用于输入框、目录卡片与底部弹层，`on-accent` 用于实底按钮文字。`foreground` 承载正文，`muted` 用于次要信息。
- 「今天」和「记录」的表单用 `error` 标示错误，并就地显示提示。

## Typography

页面与弹层使用宋体衬线字建立标题层级，正文与控件沿用平台字体。首页天数与记录日期可用 Georgia 突出，时间和计数采用等宽数字。菜谱详情正文行高为 1.7，便于连续阅读。

## Layout

手机以纵向阅读为主，宽屏按内容安排并列区域。列表用整行按钮和细分隔线组织条目，底栏和底部弹层为安全区留出空间。Taro 以 750 为设计宽度，源码中的 `PX` 表示固定 CSS 像素。

- **首页** 以「在一起的日子」开篇，照片封面在宽屏位于日期旁，在窄屏位于日期上方。默认宽屏将心情月历放在纪念日与最近动态旁，窄屏按模块顺序纵向排列。日记用同一条目呈现文字与照片，足迹以地图为主，城市筛选和足迹列表承接定位。
- **家与我的** 「家」入口以等尺寸图片卡片组织六项功能。窄屏双列，宽屏三列，每张卡片使用 4:3 的 AI 生活摄影与独立文本标签。打开功能后可从页眉返回入口。「我的」以纵向条目依次呈现资料与装扮、家庭、备份与设置，组内用细线分隔。主题、封面与首页模块顺序在装扮弹层调整。
- **菜谱目录与详情** 先呈现搜索、三道推荐和「全部菜谱」。小于 768 px 时，分类从单行入口展开。宽屏把分类与结果并列，打开清单后可继续操作目录。详情按菜名、配料、制作工序和来源组织，图解在操作区上方保留当前进度。
- **日记与设置** 手机的日记编辑器铺满可用区域，宽屏使用编辑面板。正文优先，可见范围在顶部，保存动作留在键盘上缘。日记按月归档，草稿按账号、家庭和条目保存在本机。装扮、家庭授权、备份与显示偏好从「我的」进入。
- **今天与记录** 「今天」集中显示推荐、近期计划和共享待回应事项，宽屏并列重点区域。记录以深底突出最近一条，并用按月分组的列表浏览往期，搜索支持活动、备注、地点与日期。

## Elevation & Depth

页面层次用底色与 1 px 分隔线组织。弹层遮罩使用 `rgb(32 40 31 / 0.36)`，面板阴影为 `0 8px 24px rgb(32 40 31 / 0.10)`。按压缩放至 0.97，过渡 120 ms，搜索焦点过渡 200 ms，换菜和换步分别用 140 ms 和 160 ms 的 EASE_OUT。弹层进出移动 100% 面板高，用 500 ms 的 EASE_DRAWER，减少动态效果时改为 180 ms 透明度过渡。H5 跟随系统，两端也支持本机偏好。

## Shapes

普通按钮和搜索框使用胶囊圆角，卡片和底部弹层上沿使用 16 px 圆角。基础行按钮和标签用 0 px 圆角，图片按内容裁切。共享控件在细指针环境以 44 px 为基准，在粗指针环境和小程序以 48 px 为基准。

## Components

- **ButtonBase** 实底用于主要动作，描边和透明用于次要动作，行按钮覆盖整条入口，内联链接保留下划线。共享样式提供按压、焦点和禁用反馈。
- **搜索框与分类 Tabs** 搜索框用浅底、1 px 边线与 16 px 放大镜，输入后出现清除按钮。指示线厚 2 px，横向位于底部，纵向位于左侧。H5 支持方向键切换，使用刚度 245、阻尼 36、质量 1.2 的弹簧响应移动指示线。
- **底栏与 BottomSheet** 底栏依次使用 Tabler 的手账（`notebook`）、房屋（`home-2`）和圆形头像（`user-circle`）。底部弹层采用浅纸底与衬线标题，正文独立滚动，按需提供固定操作区。H5 支持 Escape 关闭并恢复焦点。菜谱分类、食材清单和菜谱资料可以从把手下拉关闭。
- **图标** 项目图标采用 Tabler Icons 3.34.1 的 Outline 系列，保持原始 24 × 24 画布和 2 px 线宽。以透明 PNG 随包发布，普通图标用松绿，搜索用灰绿，深底上的图标用暖白。普通控件复用 `Icon`，底栏和地图复用同一目录的导出。
- **滑动操作与撤销** 本机日记和已选菜行支持左滑或「更多」。横移超过 10 px 后判定方向，露出 72 px，超出部分以 0.28 倍随手指移动，最多 96 px。显式移除后提供 6 秒撤销，也可在「最近移除」恢复。

[beUI 设计与动效规范](docs/beui-design-motion-spec.md) · [共享 beUI 样式](src/components/beui/beui.css) · [弹层样式](src/components/beui/bottom-sheet.css) · [应用配置](src/app.config.ts) · [Taro 构建配置](config/index.ts)
