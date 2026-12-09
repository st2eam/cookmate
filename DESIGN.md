---
name: Cookmate
description: 暖纸、衬线标题与主题色组织的移动优先家用手账
colors:
  paper: "#f9f7f0"
  linen: "#efeade"
  foreground: "#252b24"
  muted: "#525a50"
  border: "#d9dcd1"
  ring: "#48664f"
  accent: "#33583a"
  accent-pressed: "#29492f"
  hover: "#e7eee5"
  light-surface: "#fffdf7"
  on-accent: "#fffefa"
  rose-accent: "#804556"
  ink-accent: "#385776"
  error: "#923823"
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
    fontSize: "32px"
rounded:
  flat: "0px"
  control: "10px"
  sheet-top: "16px"
spacing:
  button-inset: "28px"
  row-gap: "24px"
  field-gap: "20px"
components:
  button-solid:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.control}"
    padding: "0 28px"
  button-solid-pressed:
    backgroundColor: "{colors.accent-pressed}"
  button-outline:
    rounded: "{rounded.control}"
    padding: "0 28px"
  button-ghost:
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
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
    rounded: "{rounded.control}"
  catalog-card:
    backgroundColor: "{colors.light-surface}"
    rounded: "12PX"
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
- **家与我的** 「家」默认显示菜谱，待办、家务、库存、奖励与券包以分组列表和就地操作组织。「我的」先呈现头像、资料和积分，装扮、家庭授权与备份各有独立入口。主题、封面与首页模块顺序在装扮弹层调整。
- **菜谱目录与详情** 目录用连续图文条目承接分类、搜索和购物选择。详情用清晰的阅读层级组织配料和工序，图解模式在宽屏将图片与步骤并列，窄屏纵向阅读。
- **今天与记录** 「今天」集中显示推荐、近期计划和共享待回应事项，宽屏并列重点区域。记录以深底突出最近一条，并用按月分组的列表浏览往期，搜索支持活动、备注、地点与日期。

## Elevation & Depth

页面层次主要由底色和细线形成。底部弹层用半透明遮罩区分前后层。搜索框用主题焦点色加深描边，按钮用内侧焦点轮廓。控件状态过渡为 160ms，弹层从底部滑入的时长为 260ms。共享样式响应减少动态效果设置。

## Shapes

普通按钮和搜索框使用 10px 圆角，底部弹层只在上沿使用 16px 圆角。基础行按钮和标签用直角，页面卡片按内容设置圆角与图片裁切。

## Components

- **ButtonBase** 实底用于主要动作，描边和透明用于次要动作，行按钮覆盖整条入口，内联链接保留下划线。共享样式提供按压、焦点和禁用反馈。
- **搜索框与分类 Tabs** 搜索框用浅底、细线和放大镜，输入后出现清除按钮。选中标签用主题色文字与指示线，横向指示线在底部，纵向在左侧。H5 可用方向键切换标签。
- **底栏与 BottomSheet** 底栏固定为「首页」「家」「我的」，用图标和短标签呈现，当前入口着绿。底部弹层采用浅纸底与衬线标题，正文独立滚动，按需提供固定操作区。H5 支持 Escape 关闭并恢复进入前的焦点。

[共享 beUI 样式](src/components/beui/beui.css) · [弹层样式](src/components/beui/bottom-sheet.css) · [应用配置](src/app.config.ts) · [Taro 构建配置](config/index.ts)
