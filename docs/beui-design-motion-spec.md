# beUI 设计与动效规范

取样于 **2026-12-10**。基线为 beUI 公开 Web 注册表，共 **243 个组件、区块和音效条目**，另有 **1 个主题**。以注册表可安装名称为主键，同一演示页的可独立安装变体分别列出。目录计数和演示页对应关系来自官方注册表和文档索引。 [注册表](https://beui.dev/r/registry.json) · [官方文档索引](https://beui.dev/llms.txt)

**来源标记**　[D] 官方文档或演示说明 · [C] 注册表源码 · [M] Chrome 演示实测 · [K] Cookmate 实现。各表的来源列适用于同一行的全部数值，单元格内另有标记时以该标记为准。CSS 尺寸用逻辑像素，时间统一用毫秒。比例、透明度、缩放和贝塞尔控制点均为无量纲数值。

[视觉语言](#1-视觉语言) · [组件核心交互](#2-组件核心交互) · [动画参数](#3-动画参数) · [布局规则](#4-布局规则) · [迁移应用方案](#迁移应用方案)

注册表快照 SHA-256 为 `00f8eac5261fe47e836f5211ba23fec181a0146e356555c7f2b964d3c003367b`。 [注册表](https://beui.dev/r/registry.json)

## 1. 视觉语言

### 颜色

基准为 Graphite on Neutral。OKLCH 与 RGB 参数使用上游原值，保留透明度与色域信息。深色列注明「同浅色」的值继承浅色声明。 [D · 主题演示](https://beui.dev/themes) · [C · 主题 CSS](https://beui.dev/theme.css)

| 角色 | 浅色 | 深色 | 来源 |
| --- | --- | --- | --- |
| 页面底色 | `oklch(99% 0 0)` | `#151515` | [C · 主题](https://beui.dev/theme.css) |
| 表面、卡片、浮层底色 | `oklch(97% 0 0)` | `#1c1c1c` | [C · 主题](https://beui.dev/theme.css) |
| 正文 | `oklch(15% 0 0)` | `oklch(96% 0 0)` | [C · 主题](https://beui.dev/theme.css) |
| 次要文字 | `oklch(50% 0 0)` | `oklch(62% 0 0)` | [C · 主题](https://beui.dev/theme.css) |
| 主操作底 / 字 | `#171717` / `#fafafa` | `#f5f5f5` / `#151515` | [C · 主题](https://beui.dev/theme.css) |
| 强调底 / 字 | `oklch(72% 0.18 195)` / `oklch(15% 0 0)` | `oklch(80% 0.18 195)` / `#151515` | [C · 主题](https://beui.dev/theme.css) |
| 常规描边 / 强描边 | `oklch(15% 0 0 / 0.06)` / `oklch(15% 0 0 / 0.12)` | `rgb(255 255 255 / 0.05)` / `rgb(255 255 255 / 0.10)` | [C · 主题](https://beui.dev/theme.css) |
| 失效或危险 / 成功 / 警告 | `oklch(62% 0.22 25)` / `oklch(70% 0.18 155)` / `oklch(78% 0.18 75)` | 同浅色 | [C · 主题](https://beui.dev/theme.css) |
| 霓虹强调 | `oklch(80% 0.22 145)` | 同浅色 | [C · 主题](https://beui.dev/theme.css) |

### 材质、圆角与阴影

| 表面 | 可复现定义 | 来源 |
| --- | --- | --- |
| 标准玻璃 | 底色浅 `oklch(99% 0 0 / 0.55)`、深 `rgb(28 28 28 / 0.55)`。背景模糊 **20 px**，饱和度 **160%**。描边 **1 px**，浅 `oklch(15% 0 0 / 0.08)`、深 `rgb(255 255 255 / 0.08)`。阴影 `0 1px 0 0 rgb(255 255 255 / 0.06) inset, 0 24px 60px -24px rgb(0 0 0 / 0.45)`。 | [C · glass](https://beui.dev/theme.css) |
| 强玻璃 | 底色浅 `rgb(255 255 255 / 0.70)`、深 `rgb(28 28 28 / 0.60)`。背景模糊 **16 px**。单独应用时额外描边和阴影为 **0 px**。 | [C · glass-strong](https://beui.dev/theme.css) |
| 薄玻璃 | 底色浅 `rgb(255 255 255 / 0.45)`、深 `rgb(21 21 21 / 0.45)`。背景模糊 **12 px**，沿用标准玻璃的 **1 px** 描边，单独应用时额外阴影为 **0 px**。 | [C · glass-thin](https://beui.dev/theme.css) |
| 卡片 | 圆角 **16 px**、边线 **1 px**。选中时加 `0 0 0 1px var(--primary)`。深色演示的选中环为 `#f5f5f5`。 | [C · 卡片](https://beui.dev/r/card.json) · [M · 卡片](https://beui.dev/components/motion/card) |
| 底部弹层 | 上角 **16 px**、下角 **0 px**。遮罩取页面底色的 **40%**，模糊 **8 px**。弹层两重阴影 `0 20px 25px -5px rgb(0 0 0 / 0.10), 0 8px 10px -6px rgb(0 0 0 / 0.10)`。 | [C · 弹层](https://beui.dev/r/bottom-sheet.json) · [M · Quick actions](https://beui.dev/components/motion/bottom-sheet) |
| 胶囊按钮、搜索框 | `rounded-full` 在演示的计算样式约为 **33,554,400 px**。CSS 将绘制半径约束为较短边的一半。**40 px** 高按钮的可见端部半径为 **20 px**，**44 px** 高输入框为 **22 px**。 | [C · 按钮](https://beui.dev/r/button-base.json) · [C · 输入框](https://beui.dev/r/input.json) · [M · 按钮](https://beui.dev/components/motion/button/base) · [M · 输入框](https://beui.dev/components/motion/input) |
| 滑动列表前景 | 圆角 **16 px**。两重阴影 `0 1px 3px 0 rgb(0 0 0 / 0.10), 0 1px 2px -1px rgb(0 0 0 / 0.10)`。 | [C · Swipeable List](https://beui.dev/r/swipeable-list.json) · [M · Swipeable List](https://beui.dev/components/blocks/swipeable-list) |
| 通知容器 | 共享通知外壳圆角 **20 px**，折叠圆块 **40 × 40 px**。 | [C · Animated Toast Stack](https://beui.dev/r/animated-toast-stack.json) |

## 2. 组件核心交互

下表以可安装条目为行。事件顺序、状态与键盘键属于交互契约，动作阈值和数值集中在第 3 节。同一行的 [D] 打开官方演示与用法，[C] 打开包含依赖和实现文件的注册表条目。

#### 通用组件

| 条目 | 核心动作与状态 | 来源 |
| --- | --- | --- |
| Bookshelf `bookshelf` | 点书脊抽出并转到封面，方向键换书，Escape 收回。 | [D](https://beui.dev/components/motion/bookshelf) · [C](https://beui.dev/r/bookshelf.json) |
| Dropdown Menu `dropdown-menu` | 展开触发器并移动高亮，进入子菜单，勾选或单选，Escape 关闭。 | [D](https://beui.dev/components/motion/dropdown-menu) · [C](https://beui.dev/r/dropdown-menu.json) |
| Before After Slider `before-after-slider` | 点按或拖动分割线比较前后图，方向键调整分割位置。 | [D](https://beui.dev/components/motion/before-after-slider) · [C](https://beui.dev/r/before-after-slider.json) |
| Timeline `timeline` | 拖动事件时间轴，切换中心卡片。 | [D](https://beui.dev/components/motion/timeline) · [C](https://beui.dev/r/timeline.json) |
| Animated Alert `alert` | 通过状态展示反馈，配置关闭动作后可收起。 | [D](https://beui.dev/components/motion/alert) · [C](https://beui.dev/r/alert.json) |
| Animated Collapsible `collapsible` | 点标题展开或收起正文。 | [D](https://beui.dev/components/motion/collapsible) · [C](https://beui.dev/r/collapsible.json) |
| Aspect Ratio `aspect-ratio` | 媒体容器跟随比例变化重新构图。 | [D](https://beui.dev/components/motion/aspect-ratio) · [C](https://beui.dev/r/aspect-ratio.json) |
| Arc Picker `arc-picker` | 滚轮、拖动或方向键沿弧线更新选项，选框跟随当前值。 | [D](https://beui.dev/components/motion/arc-picker) · [C](https://beui.dev/r/arc-picker.json) |
| Sortable List `sortable-stack` | 抓住把手拖动，或用键盘调整位置，支持撤销和位置播报。 | [D](https://beui.dev/components/motion/sortable-stack) · [C](https://beui.dev/r/sortable-stack.json) |
| Image Viewer Morphing `morphing-lightbox` | 点缩略图打开大图，滑动或键盘翻页，缩放、平移后退回缩略图。 | [D](https://beui.dev/components/motion/image-viewer) · [C](https://beui.dev/r/morphing-lightbox.json) |
| Date Range Picker `date-range-picker` | 在月历选择范围起止日或单日，支持月份、年份、预设和清空。 | [D](https://beui.dev/components/motion/date-range-picker) · [C](https://beui.dev/r/date-range-picker.json) |
| Card `card` | 查看内容及页脚操作，启用可选态时按压整卡切换选中。 | [D](https://beui.dev/components/motion/card) · [C](https://beui.dev/r/card.json) |
| Color Picker `color-picker` | 打开色块，拖动色域、色相与透明度滑块，也可输入色值或选预设。 | [D](https://beui.dev/components/motion/color-picker) · [C](https://beui.dev/r/color-picker.json) |
| Animated Color Selector `color-selector` | 点色块或用单选组方向键选择，选中环移到目标。 | [D](https://beui.dev/components/motion/color-selector) · [C](https://beui.dev/r/color-selector.json) |
| Animated Pagination `pagination` | 点页码、前后页或省略号跳页，当前页标记跟随。 | [D](https://beui.dev/components/motion/pagination) · [C](https://beui.dev/r/pagination.json) |
| Animated Avatar Group `avatar-group` | 悬停展开头像和姓名，点余量入口查看完整成员。 | [D](https://beui.dev/components/motion/avatar-group) · [C](https://beui.dev/r/avatar-group.json) |
| Animated Breadcrumb `breadcrumb` | 进入上级路径，长路径从省略入口展开。 | [D](https://beui.dev/components/motion/breadcrumb) · [C](https://beui.dev/r/breadcrumb.json) |
| Tilt Card `tilt-card` | 移入和移动指针改变透视角与反光，移出回到正面。 | [D](https://beui.dev/components/motion/tilt-card) · [C](https://beui.dev/r/tilt-card.json) |
| Button Metallic Button `button-metallic` | 点按触发动作，按钮边沿显示移动反光。 | [D](https://beui.dev/components/motion/button/metallic) · [C](https://beui.dev/r/button-metallic.json) |
| Button `button-base` | 按下反馈缩放，释放触发动作，可选波纹、变体和大小。 | [D](https://beui.dev/components/motion/button/base) · [C](https://beui.dev/r/button-base.json) |
| Button Stateful Button `button-stateful` | 点击提交，按异步结果在等待、成功与失败状态间切换。 | [D](https://beui.dev/components/motion/button/stateful) · [C](https://beui.dev/r/button-stateful.json) |
| Button Magnetic Button `button-magnetic` | 指针靠近时平移，离开回位，点击触发动作。 | [D](https://beui.dev/components/motion/button/magnetic) · [C](https://beui.dev/r/button-magnetic.json) |
| Animated CTA Buttons Expanding Arrow Button `expanding-arrow-button` | 悬停或聚焦展开箭头，离开时收起。 | [D](https://beui.dev/components/motion/expanding-arrow-button/expanding-arrow) · [C](https://beui.dev/r/expanding-arrow-button.json) |
| Animated CTA Buttons Hold Action Button `hold-action-button` | 持续按压填满后确认，提前松手取消。 | [D](https://beui.dev/components/motion/expanding-arrow-button/hold-action) · [C](https://beui.dev/r/hold-action-button.json) |
| Animated CTA Buttons Slide Action Button `slide-action-button` | 把手拖到终点确认，提前松开回弹。 | [D](https://beui.dev/components/motion/expanding-arrow-button/slide-action) · [C](https://beui.dev/r/slide-action-button.json) |
| Expandable Control `expandable-control` | 点按钮或标签展开文字或尾部操作，再次收起。 | [D](https://beui.dev/components/motion/expandable-control) · [C](https://beui.dev/r/expandable-control.json) |
| Adaptive Stepper `adaptive-stepper` | 加减更新数值，抵达上下限时收拢对应操作。 | [D](https://beui.dev/components/motion/adaptive-stepper) · [C](https://beui.dev/r/adaptive-stepper.json) |
| Marquee `marquee` | 内容滚动循环，悬停时暂停。 | [D](https://beui.dev/components/motion/marquee) · [C](https://beui.dev/r/marquee.json) |
| Tabs `tabs` | 点标签或用方向键切换，当前指示器移到新标签，联动内容面板。 | [D](https://beui.dev/components/motion/tabs) · [C](https://beui.dev/r/tabs.json) |
| Switch `switch` | 点开关或按 Space 切换，滑块移动并显示开关状态。 | [D](https://beui.dev/components/motion/switch) · [C](https://beui.dev/r/switch.json) |
| Input `input` | 聚焦、输入、失焦，按传入校验状态展示错误或成功。 | [D](https://beui.dev/components/motion/input) · [C](https://beui.dev/r/input.json) |
| Select `select` | 展开选项，键盘或点选一项后收起，面板根据空间调整方向。 | [D](https://beui.dev/components/motion/select/default) · [C](https://beui.dev/r/select.json) |
| Select Morph Select `select-morph` | 触发器展开为选项面板，选择或关闭后缩回。 | [D](https://beui.dev/components/motion/select/morph) · [C](https://beui.dev/r/select-morph.json) |
| Combobox `combobox` | 输入过滤分组选项，用键盘或点选提交。 | [D](https://beui.dev/components/motion/combobox) · [C](https://beui.dev/r/combobox.json) |
| Multi Select `multi-select` | 过滤并选择多项，可删除已选标签。 | [D](https://beui.dev/components/motion/multi-select) · [C](https://beui.dev/r/multi-select.json) |
| Checkbox `checkbox` | 点按勾选，支持未选、选中及混合态。 | [D](https://beui.dev/components/motion/checkbox) · [C](https://beui.dev/r/checkbox.json) |
| Radio Group `radio` | 在一组中点选或按方向键切换，指示点跟随。 | [D](https://beui.dev/components/motion/radio) · [C](https://beui.dev/r/radio.json) |
| Bottom Sheet `bottom-sheet` | 打开后用于滚动阅读，拖动把手切换高度或关闭，也可点遮罩或按 Escape。 | [D](https://beui.dev/components/motion/bottom-sheet) · [C](https://beui.dev/r/bottom-sheet.json) |
| Pull to Refresh `pull-to-refresh` | 从滚动顶部下拉，到阈值后松手开始异步刷新。 | [D](https://beui.dev/components/motion/pull-to-refresh) · [C](https://beui.dev/r/pull-to-refresh.json) |
| Shared Layout Background `shared-layout-bg` | 悬停项之间移动共享背景，移出后消退。 | [D](https://beui.dev/components/motion/shared-layout-bg) · [C](https://beui.dev/r/shared-layout-bg.json) |
| Bounce Sidebar `bounce-sidebar` | 选目标时激活点沿弧线从旧项跳到新项。 | [D](https://beui.dev/components/motion/bounce-sidebar) · [C](https://beui.dev/r/bounce-sidebar.json) |
| Animated Sidebar `animated-sidebar` | 桌面折叠到图标栏，移动端打开面板，支持嵌套导航。 | [D](https://beui.dev/components/motion/animated-sidebar) · [C](https://beui.dev/r/animated-sidebar.json) |
| File Tree `file-tree` | 展开文件夹、选择文件，用键盘在树节点间移动。 | [D](https://beui.dev/components/motion/file-tree) · [C](https://beui.dev/r/file-tree.json) |
| Preview Rail `preview-rail` | 悬停或聚焦刻度以预览目的地，激活后跳转。 | [D](https://beui.dev/components/motion/preview-rail) · [C](https://beui.dev/r/preview-rail.json) |
| Dock `dock` | 在分组动作之间选择，当前背景移到目标。 | [D](https://beui.dev/components/motion/dock) · [C](https://beui.dev/r/dock.json) |
| Tooltip `tooltip` | 悬停、键盘聚焦或点按显示提示，可移动进入可交互提示内容。 | [D](https://beui.dev/components/motion/tooltip) · [C](https://beui.dev/r/tooltip.json) |
| Animated Context Menu `context-menu` | 右击或长按打开菜单，支持键盘、输入定位及勾选项。 | [D](https://beui.dev/components/motion/context-menu) · [C](https://beui.dev/r/context-menu.json) |
| Popover Gooey Popover `popover` | 点击或悬停后展开浮层，触发器和浮层以液态轮廓相连。 | [D](https://beui.dev/components/motion/popover/gooey) · [C](https://beui.dev/r/popover.json) |
| Popover Morph Popover `popover-morph` | 从靠近触发器的角展开裁切区域，关闭时逆向收起。 | [D](https://beui.dev/components/motion/popover/morph) · [C](https://beui.dev/r/popover-morph.json) |
| Morphing Modal `morphing-modal` | 在弹窗内切换子视图，面板高度随内容改变。 | [D](https://beui.dev/components/motion/morphing-modal) · [C](https://beui.dev/r/morphing-modal.json) |
| Center Morph Modal `center-morph-modal` | 打开时从中心展开，点关闭后向中心收回。 | [D](https://beui.dev/components/motion/center-morph-modal) · [C](https://beui.dev/r/center-morph-modal.json) |
| Text Animation Text Scramble `text-scramble` | 文本更新时逐步解析随机字符并显示新值。 | [D](https://beui.dev/components/motion/text-animation/text-scramble) · [C](https://beui.dev/r/text-scramble.json) |
| Text Animation Dia Text Animation `chromatic-text-reveal` | 句首保持可读，尾部词语循环切换并扫色。 | [D](https://beui.dev/components/motion/text-animation/chromatic-reveal) · [C](https://beui.dev/r/chromatic-text-reveal.json) |
| Text Animation Text Reveal `text-reveal` | 内容挂载或进入视口时逐词或逐字揭示。 | [D](https://beui.dev/components/motion/text-animation/reveal) · [C](https://beui.dev/r/text-reveal.json) |
| Text Animation Text Shimmer `text-shimmer` | 加载或强调时渐变扫过文字。 | [D](https://beui.dev/components/motion/text-animation/shimmer) · [C](https://beui.dev/r/text-shimmer.json) |
| Text Animation Text Cascade `text-cascade` | 替换文字时旧字落出，新字依次进入各自槽位。 | [D](https://beui.dev/components/motion/text-animation/cascade) · [C](https://beui.dev/r/text-cascade.json) |
| Number Animation Digit Swap `digit-swap` | 数字或掩码变化时，在固定槽位向指定方向滚动。 | [D](https://beui.dev/components/motion/number/digit-swap) · [C](https://beui.dev/r/digit-swap.json) |
| Number Animation Number Ticker `number-ticker` | 数字更新后按位错开滚动。 | [D](https://beui.dev/components/motion/number/ticker) · [C](https://beui.dev/r/number-ticker.json) |
| Number Animation Animated Number `animated-number` | 进入视口后从起点计数到目标。 | [D](https://beui.dev/components/motion/number/animated) · [C](https://beui.dev/r/animated-number.json) |
| Animated Badge `animated-badge` | 状态变更时替换标签与图标，可触发脉冲。 | [D](https://beui.dev/components/motion/animated-badge) · [C](https://beui.dev/r/animated-badge.json) |
| Action Swap Cascade `action-swap-cascade` | 动作状态变化时逐字滚换标签。 | [D](https://beui.dev/components/motion/action-swap/cascade) · [C](https://beui.dev/r/action-swap-cascade.json) |
| Action Swap Blur `action-swap-blur` | 动作状态变化时通过透明度、模糊和缩放交换内容。 | [D](https://beui.dev/components/motion/action-swap/blur) · [C](https://beui.dev/r/action-swap-blur.json) |
| Action Swap Roll `action-swap-roll` | 下一状态的文案或图标从下方进入。 | [D](https://beui.dev/components/motion/action-swap/roll) · [C](https://beui.dev/r/action-swap-roll.json) |
| Animated Toast Stack `animated-toast-stack` | 收到消息时展开成通知，悬停读列表，可操作或滑走。 | [D](https://beui.dev/components/motion/animated-toast-stack) · [C](https://beui.dev/r/animated-toast-stack.json) |
| Theme Toggle `theme-toggle` | 切换明暗主题，通过矩形、圆形或百叶裁切显示结果。 | [D](https://beui.dev/components/motion/theme-toggle) · [C](https://beui.dev/r/theme-toggle.json) |
| Wave Reveal `wave-reveal` | 按按钮切换屏幕，波纹从触发位置传播。 | [D](https://beui.dev/components/motion/wave-reveal) · [C](https://beui.dev/r/wave-reveal.json) |
| QR Code `qr-code` | 切换显示或隐藏，用点阵重建二维码，途中反向切换可回退。 | [D](https://beui.dev/components/motion/qr-code) · [C](https://beui.dev/r/qr-code.json) |
| Bouncy Accordion `bouncy-accordion` | 展开目标项并收起上一项，联动正文高度变化。 | [D](https://beui.dev/components/motion/bouncy-accordion) · [C](https://beui.dev/r/bouncy-accordion.json) |
| Drawer `drawer` | 从侧边打开，锁定底页滚动，Escape、遮罩或关闭入口退出。 | [D](https://beui.dev/components/motion/drawer) · [C](https://beui.dev/r/drawer.json) |
| Scroll Animation Smooth Scroll `smooth-scroll` | 滚动时更新位移、进度与速度，供子组件订阅。 | [D](https://beui.dev/components/motion/scroll-animation/smooth-scroll) · [C](https://beui.dev/r/smooth-scroll.json) |
| Scroll Animation Scroll Progress `scroll-progress` | 以条或环显示当前阅读位置。 | [D](https://beui.dev/components/motion/scroll-animation/scroll-progress) · [C](https://beui.dev/r/scroll-progress.json) |
| Scroll Animation Parallax `parallax` | 滚动经过视口时沿指定轴偏移内容。 | [D](https://beui.dev/components/motion/scroll-animation/parallax) · [C](https://beui.dev/r/parallax.json) |
| Scroll Animation Scroll To `scroll-to` | 点按钮滚到目标位置，减少动态效果时即时跳转。 | [D](https://beui.dev/components/motion/scroll-animation/scroll-to) · [C](https://beui.dev/r/scroll-to.json) |
| Scroll Animation Scroll Reveal `scroll-reveal` | 进入视口触发内容揭示，可配置重复触发。 | [D](https://beui.dev/components/motion/scroll-animation/scroll-reveal) · [C](https://beui.dev/r/scroll-reveal.json) |
| Range Slider Inline Slider `range-slider-inline` | 拖动或键盘沿等距档位设置值，数字与标签保留位置。 | [D](https://beui.dev/components/motion/range-slider/inline) · [C](https://beui.dev/r/range-slider-inline.json) |
| Range Slider Range Slider `range-slider` | 拖动或方向键选择刻度，竖条把手落在目标点。 | [D](https://beui.dev/components/motion/range-slider/stepped) · [C](https://beui.dev/r/range-slider.json) |
| Range Slider Fluid Slider `range-slider-fluid` | 调值后填充线移动，被覆盖文字切换字色。 | [D](https://beui.dev/components/motion/range-slider/fluid) · [C](https://beui.dev/r/range-slider-fluid.json) |
| Range Slider Wave Slider `range-slider-wave` | 移动把手时相邻刻度条随位置起伏。 | [D](https://beui.dev/components/motion/range-slider/wave) · [C](https://beui.dev/r/range-slider-wave.json) |
| Range Slider Bubble Slider `range-slider-bubble` | 抓住把手弹出数值，气泡随拖动速度倾斜，松手复位。 | [D](https://beui.dev/components/motion/range-slider/bubble) · [C](https://beui.dev/r/range-slider-bubble.json) |
| Range Slider Ruler Slider `range-slider-ruler` | 拨动标尺，松手继续滑行并吸附，针保持居中。 | [D](https://beui.dev/components/motion/range-slider/ruler) · [C](https://beui.dev/r/range-slider-ruler.json) |
| Wheel Picker `wheel-picker` | 滑动、滚轮或方向键拨动转轮，落到最近选项。 | [D](https://beui.dev/components/motion/wheel-picker) · [C](https://beui.dev/r/wheel-picker.json) |
| Table Data Table `table` | 滚动浏览虚拟行，可排序、勾选、拖动列宽或重排列。 | [D](https://beui.dev/components/motion/table) · [C](https://beui.dev/r/table.json) |
| Table Editable Table `table-editable` | 就地编辑单元格，可用边沿操作插入或删除行列。 | [D](https://beui.dev/components/motion/table) · [C](https://beui.dev/r/table-editable.json) |
| Table Async Table `table-async` | 首载显示占位行，滚到底部增量加载记录。 | [D](https://beui.dev/components/motion/table) · [C](https://beui.dev/r/table-async.json) |
| Shader Background `shader-background` | 按配置切换着色器背景，减少动态效果时冻结画面。 | [D](https://beui.dev/components/motion/shader-background) · [C](https://beui.dev/r/shader-background.json) |
| Cylinder Carousel `cylinder-carousel` | 拖动、滚轮或方向键旋转立体列表，松手吸附。 | [D](https://beui.dev/components/motion/cylinder-carousel) · [C](https://beui.dev/r/cylinder-carousel.json) |
| Loader `loader` | 异步工作开始后播放加载指示，减少动态效果时保留透明度提示。 | [D](https://beui.dev/components/motion/loader) · [C](https://beui.dev/r/loader.json) |

#### 图表

| 条目 | 核心动作与状态 | 来源 |
| --- | --- | --- |
| Line Chart `line-chart` | 移动指针选择采样点，联动准线、数据值和提示。 | [D](https://beui.dev/charts/line-chart) · [C](https://beui.dev/r/line-chart.json) |
| Bar Chart `bar-chart` | 数据变化时调整分组、堆叠或横向柱的位置和高度。 | [D](https://beui.dev/charts/bar-chart) · [C](https://beui.dev/r/bar-chart.json) |
| Sparkline `sparkline` | 显示行内趋势线，可配合涨跌标记和数值。 | [D](https://beui.dev/charts/sparkline) · [C](https://beui.dev/r/sparkline.json) |
| Sankey Chart `sankey-chart` | 输入权重变化时重新画出阶段节点和流向。 | [D](https://beui.dev/charts/sankey-chart) · [C](https://beui.dev/r/sankey-chart.json) |
| Treemap `treemap` | 按比例分配色块，指向色块查看值和占比。 | [D](https://beui.dev/charts/treemap) · [C](https://beui.dev/r/treemap.json) |
| Candlestick Chart `candlestick-chart` | 浏览 OHLC、成交量与最后成交价，指向查看相应时点。 | [D](https://beui.dev/charts/candlestick-chart) · [C](https://beui.dev/r/candlestick-chart.json) |
| Donut Chart `donut-chart` | 扇区与图例联动，在中心显示所选份额。 | [D](https://beui.dev/charts/donut-chart) · [C](https://beui.dev/r/donut-chart.json) |
| Volume Profile `volume-profile` | 成交数据更新时联动成交量柱、控制点与价值区。 | [D](https://beui.dev/charts/volume-profile) · [C](https://beui.dev/r/volume-profile.json) |
| Status Bar `status-bar` | 指向历史分段，查看对应时段的状态。 | [D](https://beui.dev/charts/status-bar) · [C](https://beui.dev/r/status-bar.json) |
| Composition Chart `composition-chart` | 指向时段或操作图例，查看堆叠组成比例。 | [D](https://beui.dev/charts/composition-chart) · [C](https://beui.dev/r/composition-chart.json) |
| Funnel Chart `funnel-chart` | 指向纵向或横向阶段，读取数量和变化。 | [D](https://beui.dev/charts/funnel-chart) · [C](https://beui.dev/r/funnel-chart.json) |
| Liquidity Heatmap `liquidity-heatmap` | 沿价格与时间探查热度、深度与价格线。 | [D](https://beui.dev/charts/liquidity-heatmap) · [C](https://beui.dev/r/liquidity-heatmap.json) |
| Bump Chart `bump-chart` | 指向名次点查看排名，数据更新后调整排名路径。 | [D](https://beui.dev/charts/bump-chart) · [C](https://beui.dev/r/bump-chart.json) |
| Order Book `order-book` | 随数据更新买卖深度、价差与两侧量差。 | [D](https://beui.dev/charts/order-book) · [C](https://beui.dev/r/order-book.json) |
| Heat Calendar `heat-calendar` | 点选日期范围查看活动量合计。 | [D](https://beui.dev/charts/heat-calendar) · [C](https://beui.dev/r/heat-calendar.json) |
| Returns Calendar `returns-calendar` | 选月份或年份查看累计收益。 | [D](https://beui.dev/charts/returns-calendar) · [C](https://beui.dev/r/returns-calendar.json) |
| Price Target Fan `price-target-fan` | 指针或键盘沿日期轴移动，查看历史值及目标。 | [D](https://beui.dev/charts/price-target-fan) · [C](https://beui.dev/r/price-target-fan.json) |

#### 游戏演示

| 条目 | 核心动作与状态 | 来源 |
| --- | --- | --- |
| Crash Plane `crash` | 启动回合后可以兑现，展示纸飞机及回合结束结果。 | [D](https://beui.dev/casino/crash/plane) · [C](https://beui.dev/r/crash.json) |
| Crash Balloon `crash-balloon` | 启动回合并选择兑现，热气球与高度计映射回合状态。 | [D](https://beui.dev/casino/crash/balloon) · [C](https://beui.dev/r/crash-balloon.json) |
| Crash Tower `crash-tower` | 启动后可兑现，塔高和倒塌对应回合状态。 | [D](https://beui.dev/casino/crash/tower) · [C](https://beui.dev/r/crash-tower.json) |
| Mines `mines` | 揭开格子并在回合中兑现，结束后查看整局结果。 | [D](https://beui.dev/casino/mines) · [C](https://beui.dev/r/mines.json) |
| Plinko `plinko` | 触发落球，显示撞击位置与最后落槽。 | [D](https://beui.dev/casino/plinko) · [C](https://beui.dev/r/plinko.json) |
| Slide `slide-game` | 提交目标后播放倍率卷轴并展示后端给定的回合结果。 | [D](https://beui.dev/casino/slide-game) · [C](https://beui.dev/r/slide-game.json) |

#### 微交互

| 条目 | 核心动作与状态 | 来源 |
| --- | --- | --- |
| Like Button `like-button` | 点心形切换喜欢，计数加减并反馈。 | [D](https://beui.dev/micro-interactions/like-button) · [C](https://beui.dev/r/like-button.json) |
| Bookmark Button `bookmark-button` | 点书签保存或取消，图标与文案随状态切换。 | [D](https://beui.dev/micro-interactions/bookmark-button) · [C](https://beui.dev/r/bookmark-button.json) |
| Upvote Button `upvote-button` | 点投票箭头切换状态，联动票数和颜色。 | [D](https://beui.dev/micro-interactions/upvote-button) · [C](https://beui.dev/r/upvote-button.json) |
| Copy Button `copy-button` | 点按复制文本，成功后通过图标和文案确认。 | [D](https://beui.dev/micro-interactions/copy-button) · [C](https://beui.dev/r/copy-button.json) |
| Text Morph `text-morph` | 新文案进入时，共有字母换位，其余字母进出。 | [D](https://beui.dev/micro-interactions/text-morph) · [C](https://beui.dev/r/text-morph.json) |
| Follow Button `follow-button` | 发起关注后展示请求进度，成功后改为已关注。 | [D](https://beui.dev/micro-interactions/follow-button) · [C](https://beui.dev/r/follow-button.json) |
| Star Rating `star-rating` | 点星或键盘设置评分，填充沿星序更新。 | [D](https://beui.dev/micro-interactions/star-rating) · [C](https://beui.dev/r/star-rating.json) |
| Add to Cart `add-to-cart` | 加入后按钮展开成数量计数器，加减改变购物数量。 | [D](https://beui.dev/micro-interactions/add-to-cart) · [C](https://beui.dev/r/add-to-cart.json) |
| Delete Button `delete-button` | 点删除先进入确认，可取消，执行中显示等待，完成后确认。 | [D](https://beui.dev/micro-interactions/delete-button) · [C](https://beui.dev/r/delete-button.json) |
| Download Button `download-button` | 点开始下载，填充表示进度，结束后变为完成标记。 | [D](https://beui.dev/micro-interactions/download-button) · [C](https://beui.dev/r/download-button.json) |
| Send Button `send-button` | 点发送后展示飞行与等待，根据结果显示完成。 | [D](https://beui.dev/micro-interactions/send-button) · [C](https://beui.dev/r/send-button.json) |
| Refresh Button `refresh-button` | 点刷新后转入忙态，完成时显示更新反馈。 | [D](https://beui.dev/micro-interactions/refresh-button) · [C](https://beui.dev/r/refresh-button.json) |
| Message Status `message-status` | 消息由发送中变成送达、已读，逐级增加标记。 | [D](https://beui.dev/micro-interactions/message-status) · [C](https://beui.dev/r/message-status.json) |
| Notification Bell `notification-bell` | 通知数增加时更新铃铛和计数，阅读后收起。 | [D](https://beui.dev/micro-interactions/notification-bell) · [C](https://beui.dev/r/notification-bell.json) |
| Reaction Picker `reaction-picker` | 展开表情盘，挑选表情后飞回触发器并更新计数。 | [D](https://beui.dev/micro-interactions/reaction-picker) · [C](https://beui.dev/r/reaction-picker.json) |
| Share Button `share-button` | 展开分享入口弧，选中由应用处理并反馈。 | [D](https://beui.dev/micro-interactions/share-button) · [C](https://beui.dev/r/share-button.json) |
| Mute Toggle `mute-toggle` | 点扬声器切换静音，声波和斜杠交替。 | [D](https://beui.dev/micro-interactions/mute-toggle) · [C](https://beui.dev/r/mute-toggle.json) |
| Lock Toggle `lock-toggle` | 点挂锁切换开关，锁梁和钥匙随状态运动。 | [D](https://beui.dev/micro-interactions/lock-toggle) · [C](https://beui.dev/r/lock-toggle.json) |
| Poll Vote `poll-vote` | 选一项提交，确认后显示当前比例和总票数。 | [D](https://beui.dev/micro-interactions/poll-vote) · [C](https://beui.dev/r/poll-vote.json) |
| Status Icon `status-icon` | 按同步、成功、警告或失败状态变换图标。 | [D](https://beui.dev/micro-interactions/status-icon) · [C](https://beui.dev/r/status-icon.json) |
| Confetti `confetti` | 由应用动作触发粒子，颗粒落完后释放绘制层。 | [D](https://beui.dev/micro-interactions/confetti) · [C](https://beui.dev/r/confetti.json) |
| Click Burst `click-burst` | 点击目标后从指针位置放射粒子。 | [D](https://beui.dev/micro-interactions/click-burst) · [C](https://beui.dev/r/click-burst.json) |
| Clap Button `clap-button` | 点按或持续按压计数，达到上限时反馈。 | [D](https://beui.dev/micro-interactions/clap-button) · [C](https://beui.dev/r/clap-button.json) |
| Password Reveal `password-reveal` | 切换密码可见性，字符与掩码按位交替。 | [D](https://beui.dev/micro-interactions/password-reveal) · [C](https://beui.dev/r/password-reveal.json) |
| Task Check `task-check` | 切换待办完成态，勾选和删除线同步，也可撤销。 | [D](https://beui.dev/micro-interactions/task-check) · [C](https://beui.dev/r/task-check.json) |
| Resend Button `resend-button` | 等倒计时完成后重发验证码，提交后显示结果。 | [D](https://beui.dev/micro-interactions/resend-button) · [C](https://beui.dev/r/resend-button.json) |
| Pin Button `pin-button` | 点按置顶或取消，图钉位置和填充随状态切换。 | [D](https://beui.dev/micro-interactions/pin-button) · [C](https://beui.dev/r/pin-button.json) |
| Back To Top `back-to-top` | 滚到阈值后显示入口，点按返回顶部。 | [D](https://beui.dev/micro-interactions/back-to-top) · [C](https://beui.dev/r/back-to-top.json) |

#### 音效

| 条目 | 核心动作与状态 | 来源 |
| --- | --- | --- |
| Sound Kit `sound-kit` | 由宿主为动作选取音色，通过共享播放入口控制音量与静音。 | [D](https://beui.dev/sounds/sound-kit) · [C](https://beui.dev/r/sound-kit.json) |
| Tap Sound `tap-sound` | 宿主在点按时触发合成音。 | [D](https://beui.dev/sounds/tap-sound) · [C](https://beui.dev/r/tap-sound.json) |
| Press Sound `press-sound` | 宿主在下压或确认按键时触发合成音。 | [D](https://beui.dev/sounds/press-sound) · [C](https://beui.dev/r/press-sound.json) |
| Type Sound `type-sound` | 宿主在录入字符时触发合成音。 | [D](https://beui.dev/sounds/type-sound) · [C](https://beui.dev/r/type-sound.json) |
| Select Sound `select-sound` | 宿主在选定一项时触发合成音。 | [D](https://beui.dev/sounds/select-sound) · [C](https://beui.dev/r/select-sound.json) |
| Toggle Sound `toggle-sound` | 宿主在切换开关时触发合成音。 | [D](https://beui.dev/sounds/toggle-sound) · [C](https://beui.dev/r/toggle-sound.json) |
| Open Sound `open-sound` | 宿主在展开时触发合成音。 | [D](https://beui.dev/sounds/open-sound) · [C](https://beui.dev/r/open-sound.json) |
| Close Sound `close-sound` | 宿主在收起时触发合成音。 | [D](https://beui.dev/sounds/close-sound) · [C](https://beui.dev/r/close-sound.json) |
| Navigate Sound `navigate-sound` | 宿主在跳转时触发合成音。 | [D](https://beui.dev/sounds/navigate-sound) · [C](https://beui.dev/r/navigate-sound.json) |
| Success Sound `success-sound` | 宿主在成功完成时触发合成音。 | [D](https://beui.dev/sounds/success-sound) · [C](https://beui.dev/r/success-sound.json) |
| Error Sound `error-sound` | 宿主在失败时触发合成音。 | [D](https://beui.dev/sounds/error-sound) · [C](https://beui.dev/r/error-sound.json) |
| Warning Sound `warning-sound` | 宿主在出现警告时触发合成音。 | [D](https://beui.dev/sounds/warning-sound) · [C](https://beui.dev/r/warning-sound.json) |
| Notify Sound `notify-sound` | 宿主在收到通知时触发合成音。 | [D](https://beui.dev/sounds/notify-sound) · [C](https://beui.dev/r/notify-sound.json) |
| Copy Sound `copy-sound` | 宿主在复制时触发合成音。 | [D](https://beui.dev/sounds/copy-sound) · [C](https://beui.dev/r/copy-sound.json) |
| Delete Sound `delete-sound` | 宿主在删除时触发合成音。 | [D](https://beui.dev/sounds/delete-sound) · [C](https://beui.dev/r/delete-sound.json) |
| Drop Sound `drop-sound` | 宿主在释放拖动物时触发合成音。 | [D](https://beui.dev/sounds/drop-sound) · [C](https://beui.dev/r/drop-sound.json) |
| Tick Sound `tick-sound` | 宿主在经过刻度时触发合成音。 | [D](https://beui.dev/sounds/tick-sound) · [C](https://beui.dev/r/tick-sound.json) |
| Bell Sound `bell-sound` | 宿主在铃提示时触发合成音。 | [D](https://beui.dev/sounds/bell-sound) · [C](https://beui.dev/r/bell-sound.json) |
| Bubble Sound `bubble-sound` | 宿主在冒泡提示时触发合成音。 | [D](https://beui.dev/sounds/bubble-sound) · [C](https://beui.dev/r/bubble-sound.json) |
| Burst Sound `burst-sound` | 宿主在爆发展开时触发合成音。 | [D](https://beui.dev/sounds/burst-sound) · [C](https://beui.dev/r/burst-sound.json) |
| Buzz Sound `buzz-sound` | 宿主在短促振鸣提示时触发合成音。 | [D](https://beui.dev/sounds/buzz-sound) · [C](https://beui.dev/r/buzz-sound.json) |
| Camera Sound `camera-sound` | 宿主在启动相机动作时触发合成音。 | [D](https://beui.dev/sounds/camera-sound) · [C](https://beui.dev/r/camera-sound.json) |
| Check Sound `check-sound` | 宿主在勾选时触发合成音。 | [D](https://beui.dev/sounds/check-sound) · [C](https://beui.dev/r/check-sound.json) |
| Chime Sound `chime-sound` | 宿主在提示完成时触发合成音。 | [D](https://beui.dev/sounds/chime-sound) · [C](https://beui.dev/r/chime-sound.json) |
| Coin Sound `coin-sound` | 宿主在接收代币或积分时触发合成音。 | [D](https://beui.dev/sounds/coin-sound) · [C](https://beui.dev/r/coin-sound.json) |
| Collapse Sound `collapse-sound` | 宿主在折叠内容时触发合成音。 | [D](https://beui.dev/sounds/collapse-sound) · [C](https://beui.dev/r/collapse-sound.json) |
| Connect Sound `connect-sound` | 宿主在建立连接时触发合成音。 | [D](https://beui.dev/sounds/connect-sound) · [C](https://beui.dev/r/connect-sound.json) |
| Disconnect Sound `disconnect-sound` | 宿主在断开连接时触发合成音。 | [D](https://beui.dev/sounds/disconnect-sound) · [C](https://beui.dev/r/disconnect-sound.json) |
| Dismiss Sound `dismiss-sound` | 宿主在忽略消息时触发合成音。 | [D](https://beui.dev/sounds/dismiss-sound) · [C](https://beui.dev/r/dismiss-sound.json) |
| Dock Sound `dock-sound` | 宿主在归入停靠区时触发合成音。 | [D](https://beui.dev/sounds/dock-sound) · [C](https://beui.dev/r/dock-sound.json) |
| Expand Sound `expand-sound` | 宿主在扩展内容时触发合成音。 | [D](https://beui.dev/sounds/expand-sound) · [C](https://beui.dev/r/expand-sound.json) |
| Heart Sound `heart-sound` | 宿主在点赞时触发合成音。 | [D](https://beui.dev/sounds/heart-sound) · [C](https://beui.dev/r/heart-sound.json) |
| Lift Sound `lift-sound` | 宿主在提起拖动物时触发合成音。 | [D](https://beui.dev/sounds/lift-sound) · [C](https://beui.dev/r/lift-sound.json) |
| Lock Sound `lock-sound` | 宿主在上锁时触发合成音。 | [D](https://beui.dev/sounds/lock-sound) · [C](https://beui.dev/r/lock-sound.json) |
| Ping Sound `ping-sound` | 宿主在短提示时触发合成音。 | [D](https://beui.dev/sounds/ping-sound) · [C](https://beui.dev/r/ping-sound.json) |
| Pop Sound `pop-sound` | 宿主在弹出时触发合成音。 | [D](https://beui.dev/sounds/pop-sound) · [C](https://beui.dev/r/pop-sound.json) |
| Receive Sound `receive-sound` | 宿主在接收消息时触发合成音。 | [D](https://beui.dev/sounds/receive-sound) · [C](https://beui.dev/r/receive-sound.json) |
| Refresh Sound `refresh-sound` | 宿主在刷新时触发合成音。 | [D](https://beui.dev/sounds/refresh-sound) · [C](https://beui.dev/r/refresh-sound.json) |
| Reveal Sound `reveal-sound` | 宿主在显露时触发合成音。 | [D](https://beui.dev/sounds/reveal-sound) · [C](https://beui.dev/r/reveal-sound.json) |
| Send Sound `send-sound` | 宿主在发送时触发合成音。 | [D](https://beui.dev/sounds/send-sound) · [C](https://beui.dev/r/send-sound.json) |
| Shutter Sound `shutter-sound` | 宿主在触发快门时触发合成音。 | [D](https://beui.dev/sounds/shutter-sound) · [C](https://beui.dev/r/shutter-sound.json) |
| Snap Sound `snap-sound` | 宿主在吸附到位时触发合成音。 | [D](https://beui.dev/sounds/snap-sound) · [C](https://beui.dev/r/snap-sound.json) |
| Star Sound `star-sound` | 宿主在标记星标时触发合成音。 | [D](https://beui.dev/sounds/star-sound) · [C](https://beui.dev/r/star-sound.json) |
| Swipe Sound `swipe-sound` | 宿主在执行滑动时触发合成音。 | [D](https://beui.dev/sounds/swipe-sound) · [C](https://beui.dev/r/swipe-sound.json) |
| Switch Sound `switch-sound` | 宿主在切换选项时触发合成音。 | [D](https://beui.dev/sounds/switch-sound) · [C](https://beui.dev/r/switch-sound.json) |
| Timer Sound `timer-sound` | 宿主在计时完成时触发合成音。 | [D](https://beui.dev/sounds/timer-sound) · [C](https://beui.dev/r/timer-sound.json) |
| Trash Sound `trash-sound` | 宿主在移入回收区时触发合成音。 | [D](https://beui.dev/sounds/trash-sound) · [C](https://beui.dev/r/trash-sound.json) |
| Unlock Sound `unlock-sound` | 宿主在解锁时触发合成音。 | [D](https://beui.dev/sounds/unlock-sound) · [C](https://beui.dev/r/unlock-sound.json) |
| Whisper Sound `whisper-sound` | 宿主在低音量提示时触发合成音。 | [D](https://beui.dev/sounds/whisper-sound) · [C](https://beui.dev/r/whisper-sound.json) |

#### AI 工作区

| 条目 | 核心动作与状态 | 来源 |
| --- | --- | --- |
| Voice Orb `voice-orb` | 使用音量输入驱动变形，离开视口暂停。 | [D](https://beui.dev/components/agents/voice-orb) · [C](https://beui.dev/r/voice-orb.json) |
| Voice Note `voice-note` | 启动录音后展现计时、波形、丢弃和发送。 | [D](https://beui.dev/components/agents/voice-note) · [C](https://beui.dev/r/voice-note.json) |
| Context Meter `context-meter` | 展开模型上下文用量分段，可发起压缩操作。 | [D](https://beui.dev/components/agents/context-meter) · [C](https://beui.dev/r/context-meter.json) |
| Message Bubble `message-bubble` | 按需展开长消息，支持内置链接和按钮。 | [D](https://beui.dev/components/agents/message-bubble) · [C](https://beui.dev/r/message-bubble.json) |
| Message `message` | 组织气泡、头像及元数据，新发送消息进入行尾。 | [D](https://beui.dev/components/agents/message) · [C](https://beui.dev/r/message.json) |
| Message Scroller `message-scroller` | 跟随流式输出；用户向上滚动后脱离，支持回到最新。 | [D](https://beui.dev/components/agents/message-scroller) · [C](https://beui.dev/r/message-scroller.json) |
| Prompt Input `prompt-input` | 输入框随内容增高，选择模型或快捷操作，可发送和停止。 | [D](https://beui.dev/components/agents/prompt-input) · [C](https://beui.dev/r/prompt-input.json) |
| Todo List `todo-list` | 展开任务计划，步骤更新时同步刷新完成数。 | [D](https://beui.dev/components/agents/todo-list) · [C](https://beui.dev/r/todo-list.json) |
| Code Block `code-block` | 查看、复制及跟随流式代码，重点行可被标记。 | [D](https://beui.dev/components/agents/code-block) · [C](https://beui.dev/r/code-block.json) |
| Approval Card `approval-card` | 按步骤审阅，支持单选、多选和自定义响应。 | [D](https://beui.dev/components/agents/approval-card) · [C](https://beui.dev/r/approval-card.json) |
| File Diff `file-diff` | 展开差异、阅读新增删除行及变化数，完成后可收拢。 | [D](https://beui.dev/components/agents/file-diff) · [C](https://beui.dev/r/file-diff.json) |
| Tool Result `tool-result` | 展开工具输出，结束后收拢到状态摘要。 | [D](https://beui.dev/components/agents/tool-result) · [C](https://beui.dev/r/tool-result.json) |
| Streaming Response `streaming-response` | 跟随生成文本，完成后可执行操作或展开来源。 | [D](https://beui.dev/components/agents/streaming-response) · [C](https://beui.dev/r/streaming-response.json) |
| Image Generation `image-generation` | 查看排队、逐步成像和完成结果。 | [D](https://beui.dev/components/agents/image-generation) · [C](https://beui.dev/r/image-generation.json) |
| Tool Approval `tool-approval` | 展开工具详情，允许一次、持续允许或拒绝。 | [D](https://beui.dev/components/agents/tool-approval) · [C](https://beui.dev/r/tool-approval.json) |
| Citations `citations` | 由引用标记跳到来源，并可展开、收起来源组。 | [D](https://beui.dev/components/agents/citations) · [C](https://beui.dev/r/citations.json) |
| Agent Activity `agent-activity` | 查看按时间或任务排列的搜索、推理及工具执行。 | [D](https://beui.dev/components/agents/agent-activity) · [C](https://beui.dev/r/agent-activity.json) |
| Agent Loading States Reasoning Text `reasoning-text` | 状态切换时更新推理文本，可用逐字或短语切换。 | [D](https://beui.dev/components/agents/loading-states/reasoning-text) · [C](https://beui.dev/r/reasoning-text.json) |
| Agent Loading States Thinking Shimmer `thinking-shimmer` | 后台生成期间显示可读状态并扫光。 | [D](https://beui.dev/components/agents/loading-states/thinking-shimmer) · [C](https://beui.dev/r/thinking-shimmer.json) |
| Agent Loading States Agent Progress `agent-progress` | 长任务中显示动作文字和计时。 | [D](https://beui.dev/components/agents/loading-states/agent-progress) · [C](https://beui.dev/r/agent-progress.json) |
| AI Sidebar `ai-sidebar` | 折叠侧栏，以键盘浏览目录，可移动项目和行内重命名。 | [D](https://beui.dev/components/agents/ai-sidebar) · [C](https://beui.dev/r/ai-sidebar.json) |
| Chat App `chat-app` | 输入提示并处理流式消息，联动工具、结果和审批。 | [D](https://beui.dev/components/agents/chat-app) · [C](https://beui.dev/r/chat-app.json) |

#### 组合区块

| 条目 | 核心动作与状态 | 来源 |
| --- | --- | --- |
| Infinite Masonry `infinite-masonry` | 滚动经过不同高度的卡片，接近底部继续分页。 | [D](https://beui.dev/components/blocks/infinite-masonry) · [C](https://beui.dev/r/infinite-masonry.json) |
| Notification Stack `notification-stack` | 悬停、聚焦或点按展开堆叠通知。 | [D](https://beui.dev/components/blocks/notification-stack) · [C](https://beui.dev/r/notification-stack.json) |
| Project Folder `project-folder` | 悬停预览文件扇面，点击展开浮层，关闭时复位。 | [D](https://beui.dev/components/blocks/project-folder) · [C](https://beui.dev/r/project-folder.json) |
| Card Folder `card-folder` | 开启皮夹展示卡片，可查看详情或展开更多操作。 | [D](https://beui.dev/components/blocks/card-folder) · [C](https://beui.dev/r/card-folder.json) |
| Fixtures Knockout Wheel `knockout-wheel` | 指向队伍隔离对应的比赛路径，按轮展开节点。 | [D](https://beui.dev/components/blocks/knockout-bracket/knockout-wheel) · [C](https://beui.dev/r/knockout-wheel.json) |
| Fixtures Knockout Bracket `knockout-bracket` | 逐轮切换对阵，后续场次与其来源比赛连线。 | [D](https://beui.dev/components/blocks/knockout-bracket/knockout-bracket) · [C](https://beui.dev/r/knockout-bracket.json) |
| Availability Scheduler `availability-scheduler` | 开关某天，增删时间段，并复制设置至其它日期。 | [D](https://beui.dev/components/blocks/availability-scheduler) · [C](https://beui.dev/r/availability-scheduler.json) |
| Flight Seat Map `flight-seat-map` | 点选或用方向键浏览座位，选择后更新明细和总额。 | [D](https://beui.dev/components/blocks/flight-seat-map) · [C](https://beui.dev/r/flight-seat-map.json) |
| Multi-chain Swap `swap` | 选择链与币种、对调方向并查看报价。 | [D](https://beui.dev/components/blocks/swap) · [C](https://beui.dev/r/swap.json) |
| Dynamic Island `dynamic-island` | 切换活动视图时更新胶囊容器尺寸与内容。 | [D](https://beui.dev/components/blocks/dynamic-island) · [C](https://beui.dev/r/dynamic-island.json) |
| Command Palette `command-palette` | 快捷键呼出，输入筛选，方向键选择并回车执行。 | [D](https://beui.dev/components/blocks/command-palette) · [C](https://beui.dev/r/command-palette.json) |
| Morphing Search Chip Search `morphing-search-chips` | 聚焦展开历史，输入过滤，将词条加入或从标签中移除。 | [D](https://beui.dev/components/blocks/morphing-search/chips) · [C](https://beui.dev/r/morphing-search-chips.json) |
| Morphing Search Morphing Search `morphing-search` | 由点击或快捷键打开搜索，字段扩展为结果区。 | [D](https://beui.dev/components/blocks/morphing-search/overlay) · [C](https://beui.dev/r/morphing-search.json) |
| Expandable Action Bar `expandable-action-bar` | 鼠标悬停或键盘聚焦时展现动作标签。 | [D](https://beui.dev/components/blocks/expandable-action-bar) · [C](https://beui.dev/r/expandable-action-bar.json) |
| Overflow Actions `overflow-actions` | 展开相连的操作栏，选择额外动作或收起。 | [D](https://beui.dev/components/blocks/overflow-actions) · [C](https://beui.dev/r/overflow-actions.json) |
| Expandable Tabs `expandable-tabs` | 选中图标后展开标签，上方内容随方向切换。 | [D](https://beui.dev/components/blocks/expandable-tabs) · [C](https://beui.dev/r/expandable-tabs.json) |
| Morphing Tabs `morphing-tabs` | 拖动重排标签，选项展开成内容区域。 | [D](https://beui.dev/components/blocks/morphing-tabs) · [C](https://beui.dev/r/morphing-tabs.json) |
| Swipe Deck `swipe-deck` | 拖动、快速甩动或按按钮作出选择，可撤销上一次。 | [D](https://beui.dev/components/blocks/swipe-deck) · [C](https://beui.dev/r/swipe-deck.json) |
| Swipeable List `swipeable-list` | 横滑后露出操作，键盘可从更多入口操作。 | [D](https://beui.dev/components/blocks/swipeable-list) · [C](https://beui.dev/r/swipeable-list.json) |
| File Upload Attachment Upload `attachment-upload` | 拖入混合附件，可预览、删除或重试，查看进度和结果。 | [D](https://beui.dev/components/blocks/file-upload/attachment-upload) · [C](https://beui.dev/r/attachment-upload.json) |
| File Upload Upload Queue `file-upload` | 拖入或选择文件，管理上传队列、重试和移除。 | [D](https://beui.dev/components/blocks/file-upload/upload-queue) · [C](https://beui.dev/r/file-upload.json) |
| Prediction Market Market Cards `prediction-market-card` | 浏览结果及赔率，悬停或聚焦显示选项，可收藏。 | [D](https://beui.dev/components/blocks/prediction-market/market-cards) · [C](https://beui.dev/r/prediction-market-card.json) |
| Prediction Market Trade Ticket `prediction-market` | 选择结果及买卖方向，输入金额并更新状态。 | [D](https://beui.dev/components/blocks/prediction-market/trade-ticket) · [C](https://beui.dev/r/prediction-market.json) |
| Wallet Card `wallet-card` | 切换账户、搜索、隐藏余额或拷贝地址，可进入资金操作。 | [D](https://beui.dev/components/blocks/wallet-card) · [C](https://beui.dev/r/wallet-card.json) |
| OTP Input `otp-input` | 键盘输入或粘贴验证码，槽位标记焦点，校验结果反馈。 | [D](https://beui.dev/components/blocks/otp-input) · [C](https://beui.dev/r/otp-input.json) |
| Sign Up Form `signup-form` | 离开字段后才展示错误，修正后清除，可查看密码及提交状态。 | [D](https://beui.dev/components/blocks/signup-form) · [C](https://beui.dev/r/signup-form.json) |
| Card Dealer `card-dealer` | 发牌、翻牌、重排和弃牌，手牌支持键盘操作。 | [D](https://beui.dev/components/blocks/card-dealer) · [C](https://beui.dev/r/card-dealer.json) |
| Bloom Menu `bloom-menu` | 点触发器向四周展开操作网格，选择后收起。 | [D](https://beui.dev/components/blocks/bloom-menu) · [C](https://beui.dev/r/bloom-menu.json) |
| Feedback Widget `feedback-widget` | 角落入口展开反馈面板，可发送、看结果或重试。 | [D](https://beui.dev/components/blocks/feedback-widget) · [C](https://beui.dev/r/feedback-widget.json) |
| 404 / Not Found Glitch `not-found-glitch` | 打开页面时故障字符恢复为状态码，悬停触发色边。 | [D](https://beui.dev/components/blocks/not-found/glitch) · [C](https://beui.dev/r/not-found-glitch.json) |
| 404 / Not Found Magnetic `not-found-magnetic` | 指针靠近时吸引数字，移出后各自回位。 | [D](https://beui.dev/components/blocks/not-found/magnetic) · [C](https://beui.dev/r/not-found-magnetic.json) |
| 404 / Not Found Spotlight `not-found-spotlight` | 随指针移动亮区，照亮底层状态码。 | [D](https://beui.dev/components/blocks/not-found/spotlight) · [C](https://beui.dev/r/not-found-spotlight.json) |
| 404 / Not Found Stacked `not-found-stacked` | 悬停展开状态卡背后的堆叠。 | [D](https://beui.dev/components/blocks/not-found/stacked) · [C](https://beui.dev/r/not-found-stacked.json) |
| 404 / Not Found Terminal `not-found-terminal` | 进入后逐字呈现命令失败信息及终端光标。 | [D](https://beui.dev/components/blocks/not-found/terminal) · [C](https://beui.dev/r/not-found-terminal.json) |

## 3. 动画参数

### 共享曲线和弹簧

| 名称 | 参数 | 来源 |
| --- | --- | --- |
| EASE_OUT | `cubic-bezier(0.16, 1, 0.3, 1)` | [C · ease.ts](https://github.com/starc007/ui-components/blob/main/lib/ease.ts) |
| EASE_IN | `cubic-bezier(0.55, 0, 1, 0.45)` | [C · ease.ts](https://github.com/starc007/ui-components/blob/main/lib/ease.ts) |
| EASE_IN_OUT | `cubic-bezier(0.77, 0, 0.175, 1)` | [C · ease.ts](https://github.com/starc007/ui-components/blob/main/lib/ease.ts) |
| EASE_DRAWER | `cubic-bezier(0.32, 0.72, 0, 1)` | [C · ease.ts](https://github.com/starc007/ui-components/blob/main/lib/ease.ts) |
| SPRING_PRESS / SWAP / PANEL | 刚度、阻尼、质量依次为 `500 / 30 / 0.6`、`460 / 30 / 0.55`、`420 / 40 / 0.5` | [C · ease.ts](https://github.com/starc007/ui-components/blob/main/lib/ease.ts) |
| SPRING_LAYOUT / MOUSE / GLIDE | 刚度、阻尼、质量依次为 `360 / 32 / 0.6`、`200 / 15 / 0.3`、`700 / 50 / 0.5` | [C · ease.ts](https://github.com/starc007/ui-components/blob/main/lib/ease.ts) |
| SPRING_MORPH | **500 ms**，bounce **0.22** | [C · ease.ts](https://github.com/starc007/ui-components/blob/main/lib/ease.ts) |
| CSS press / marquee / shimmer | 按压缩放至 **0.97**，**120 ms EASE_OUT**。横纵滚动 **30,000 ms linear** 循环，扫光 **2,500 ms linear** 循环。 | [C · 主题 CSS](https://beui.dev/theme.css) |
| 指南建议耗时 | 按压 **100–160 ms**，Tooltip / Popover **125–200 ms**，Dropdown / Select **150–250 ms**，Modal / Drawer **200–500 ms**。 | [D · Motion Guide](https://beui.dev/docs/motion-patterns) |

有时长和 bounce 的配置按这两个参数记录。基于刚度、阻尼和质量的弹簧根据起始速度、位移与停止条件结算，参见 U1。 [D · Motion transition](https://motion.dev/docs/react-transitions)

### 迁移相关组件的阶段与参数

| 组件 | 阶段与参数 | 来源 |
| --- | --- | --- |
| Button Base | 指针按下缩放至 **0.97**，释放复位，均使用 SPRING_PRESS。选配波纹 **800 ms EASE_OUT**。演示按钮颜色过渡 **150 ms**。 | [C · Button Base](https://beui.dev/r/button-base.json) · [M · Button Base](https://beui.dev/components/motion/button/base) |
| Input | 容器颜色 **200 ms**。错误抖动 **450 ms**，错误文案从 **−4 px**、模糊 **4 px** 进入，过渡 **200 ms**。成功勾线 **350 ms EASE_OUT**。 | [C · Input](https://beui.dev/r/input.json) · [M · Input](https://beui.dev/components/motion/input) |
| Tabs | 主指示器刚度 **245**、阻尼 **36**、质量 **1.2**。按选中状态换图标使用 SPRING_SWAP。内容进入 **180 ms EASE_OUT**。减少动态效果时空间切换为 **0 ms**。 | [C · Tabs](https://beui.dev/r/tabs.json) |
| Card | 可选卡片按下缩放至 **0.985**，松手回到 **1**，使用 SPRING_PRESS。演示色彩过渡 **200 ms**。 | [C · Card](https://beui.dev/r/card.json) · [M · Card](https://beui.dev/components/motion/card) |
| Bottom Sheet | 常规进出沿纵轴移动 **100% 面板高**，**500 ms EASE_DRAWER**。减少动态效果用 **180 ms EASE_DRAWER** 透明度过渡。下拉关闭默认距离 **120 px** 或速度 **600 px/s**，近邻吸附切换也受 **80 px** 位移和 **500 / 800 px/s** 分支影响。 | [C · Bottom Sheet](https://beui.dev/r/bottom-sheet.json) |
| Swipeable List | 拖动弹性 **0.04**，释放弹簧刚度 **560**、阻尼 **48**、质量 **0.82**。默认露出阈值 **34 px**，叠加动作区宽度比例 **0.46**。开合速度阈值分别 **720 / 320 px/s**，快速滑动距离门槛 **14 px**，释放速度上限 **1,500 px/s**。 | [C · Swipeable List](https://beui.dev/r/swipeable-list.json) |
| Animated Toast Stack | 外壳变形 **450 ms**、bounce **0.08**。折叠 **250 ms**，淡出 **120 ms**，均 EASE_OUT。内容进场透明度 **180 ms**、模糊 **220 ms**，均延迟 **50 ms**。滑走距离 **72 px**，速度阈值 **520 px/s**。 | [C · Animated Toast Stack](https://beui.dev/r/animated-toast-stack.json) |

### 全目录动效索引

索引从每个注册表条目的组件源及同目录分片提取直接声明，列出主要字面时序、弹簧、默认值、手势阈值与已引用的共享曲线。CSS `duration-*`、`delay-*` 为毫秒。Motion 对象的 `duration`、`delay`、`stagger` 等秒值换算为毫秒。标有音效的行给出合成时长与频率，供识别音效条目。相同参数的多个取值来自不同阶段或变体，复现某一阶段时从源链接定位声明。无直接声明的项查阅 U1–U4。

#### 通用组件

| 条目 | 声明的时序和物理量 | 来源 |
| --- | --- | --- |
| `bookshelf` | `duration` 420 ms / 500 ms / 0 ms / 200 ms；`EASE_OUT`、`SPRING_MOUSE` | [C](https://beui.dev/r/bookshelf.json) |
| `dropdown-menu` | `opacity` 0 / 1；`scale` 0.6 / 1 / 0.97；`duration` 100 ms / 120 ms / 200 ms / 0 ms / 150 ms；`OPEN_SCALE` 0.94；`SPRING_PANEL`、`EASE_OUT` | [C](https://beui.dev/r/dropdown-menu.json) |
| `before-after-slider` | `HINT_DURATION` 1600 ms；`delay` 250 ms；`EASE_IN_OUT`、`SPRING_GLIDE`、`SPRING_MOUSE`、`SPRING_PRESS` | [C](https://beui.dev/r/before-after-slider.json) |
| `timeline` | `stiffness` 120；`damping` 24；`mass` 1；`DRAG_THRESHOLD` 4 px；`SIDE_SCALE` 0.72；`restDelta` 0.001；`setTimeout` 140 ms | [C](https://beui.dev/r/timeline.json) |
| `alert` | `opacity` 0 / 1；`duration` 120 ms / 180 ms / 200 ms / 100 ms；`scale` 0.94；`CSS duration` 200 ms；`EASE_OUT`、`EASE_OUT_CSS`、`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/alert.json) |
| `collapsible` | `duration` 0 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/collapsible.json) |
| `aspect-ratio` | `SPRING_LAYOUT` | [C](https://beui.dev/r/aspect-ratio.json) |
| `arc-picker` | `WHEEL_SETTLE_MS` 120 ms；`velocity` 0 px/s；`SPRING_GLIDE`、`SPRING_LAYOUT` | [C](https://beui.dev/r/arc-picker.json) |
| `sortable-stack` | `duration` 0 ms；`scale` 1.025；`SPRING_LAYOUT` | [C](https://beui.dev/r/sortable-stack.json) |
| `morphing-lightbox` | `duration` 280 ms / 100 ms / 0 ms；`opacity` 1 / 0；`scale` 0.98；`EASE_DRAWER`、`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/morphing-lightbox.json) |
| `date-range-picker` | `opacity` 0 / 1；`duration` 120 ms；`scale` 0.9 / 0.96；`EASE_OUT`、`SPRING_PRESS`、`SPRING_LAYOUT` | [C](https://beui.dev/r/date-range-picker.json) |
| `card` | `CSS duration` 200 ms；`SPRING_PRESS` | [C](https://beui.dev/r/card.json) |
| `color-picker` | `stiffness` 520；`damping` 24；`mass` 0.6；`duration` 120 ms / 500 ms / 400 ms / 200 ms / 300 ms / 0 ms / 100 ms / 160 ms；`opacity` 0 / 1；`scale` 0.3 / 1 / 0.92 / 0.88；`bounce` 0.2；`delay` 60 ms / 220 ms；`PANEL_DELAY` 100 ms；`PANEL_STAGGER` 35 ms；`CSS duration` 150 ms；`blur` 0 px / 3 px / 4 px；`EASE_OUT`、`SPRING_GLIDE`、`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/color-picker.json) |
| `color-selector` | `scale` 0.94；`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/color-selector.json) |
| `pagination` | `opacity` 0 / 1；`scale` 1；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_LAYOUT`、`ease-out` | [C](https://beui.dev/r/pagination.json) |
| `avatar-group` | `opacity` 0 / 1；`scale` 1 / 0.92；`duration` 140 ms / 180 ms / 160 ms；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/avatar-group.json) |
| `breadcrumb` | `opacity` 0 / 1；`duration` 200 ms；`setTimeout` 160 ms；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/breadcrumb.json) |
| `tilt-card` | `SPRING_MOUSE` | [C](https://beui.dev/r/tilt-card.json) |
| `button-metallic` | `duration` 8000 ms / 900 ms / 0 ms；`EASE_IN_OUT`、`EASE_OUT` | [C](https://beui.dev/r/button-metallic.json) |
| `button-base` | `pressScale` 0.97；`scale` 0.05 / 1；`opacity` 0.3 / 0；`duration` 800 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/button-base.json) |
| `button-stateful` | `CASCADE_STAGGER` 25 ms；`opacity` 0 / 1；`delay` 0 ms；`duration` 160 ms / 150 ms / 0 ms；`scale` 0.7 / 1；`blur` 6 px / 0 px；`EASE_OUT`、`SPRING_SWAP`、`animate-spin` | [C](https://beui.dev/r/button-stateful.json) |
| `button-magnetic` | 指针偏移乘 0.25，SPRING_MOUSE 回位。内嵌 Button Base 按压缩放至 0.97，SPRING_PRESS。 | [C](https://beui.dev/r/button-magnetic.json) |
| `expanding-arrow-button` | `duration` 0 ms；`scale` 0.97；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/expanding-arrow-button.json) |
| `hold-action-button` | `scale` 0.98；`opacity` 1；`duration` 1100 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/hold-action-button.json) |
| `slide-action-button` | `scale` 0.94；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/slide-action-button.json) |
| `expandable-control` | `stiffness` 220；`damping` 17；`mass` 0.85；`opacity` 0 / 1；`duration` 0 ms；`scale` 0.97；`blur` 4 px / 0 px | [C](https://beui.dev/r/expandable-control.json) |
| `adaptive-stepper` | `ease` cubic-bezier(0.22, 1.3, 0.71, 1)；`scale` 0.94；`duration` 0 ms；`opacity` 1；`blur` 2 px / 0 px；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/adaptive-stepper.json) |
| `marquee` | `animate-marquee-vertical`、`animate-marquee` | [C](https://beui.dev/r/marquee.json) |
| `tabs` | `stiffness` 245；`damping` 36；`mass` 1.2；`duration` 0 ms / 180 ms；`opacity` 0 / 1；`EASE_OUT`、`SPRING_SWAP` | [C](https://beui.dev/r/tabs.json) |
| `switch` | `stiffness` 800；`damping` 80；`mass` 4；`delay` 200 ms；`duration` 600 ms / 0 ms；`CSS duration` 200 ms | [C](https://beui.dev/r/switch.json) |
| `input` | `duration` 450 ms / 350 ms / 200 ms；`opacity` 0 / 1；`CSS duration` 200 ms；`blur` 4 px / 0 px；`EASE_OUT` | [C](https://beui.dev/r/input.json) |
| `select` | `visualDuration` 200 ms；`bounce` 0.12；`duration` 150 ms / 0 ms / 180 ms / 120 ms / 80 ms；`opacity` 0 / 1；`blur` 2 px / 0 px；`EASE_OUT` | [C](https://beui.dev/r/select.json) |
| `select-morph` | `duration` 350 ms / 0 ms；`bounce` 0；`staggerChildren` 35 ms；`delayChildren` 80 ms；`opacity` 0 / 1；`rotate` 180°；`blur` 3 px / 0 px；`SPRING_MORPH` | [C](https://beui.dev/r/select-morph.json) |
| `combobox` | `duration` 0 ms / 140 ms；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_MORPH` | [C](https://beui.dev/r/combobox.json) |
| `multi-select` | `opacity` 0 / 1；`duration` 0 ms / 160 ms / 150 ms / 180 ms / 140 ms；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/multi-select.json) |
| `checkbox` | `scale` 0.92 / 0.5 / 1；`opacity` 1 / 0；`duration` 0 ms / 160 ms；`delay` 40 ms；`CSS duration` 200 ms；`blur` 4 px；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/checkbox.json) |
| `radio` | `duration` 0 ms；`scale` 0.92；`CSS duration` 200 ms；`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/radio.json) |
| `bottom-sheet` | `duration` 500 ms / 180 ms；`dismissThreshold` 120 px；`opacity` 0 / 1；`EASE_DRAWER` | [C](https://beui.dev/r/bottom-sheet.json) |
| `pull-to-refresh` | `duration` 900 ms / 1200 ms / 160 ms；`opacity` 1 / 0；`rotate` 0°；`CSS duration` 150 ms；`EASE_IN_OUT`、`EASE_OUT`、`SPRING_PANEL`、`SPRING_SWAP` | [C](https://beui.dev/r/pull-to-refresh.json) |
| `shared-layout-bg` | `opacity` 0 / 1；`duration` 0 ms；`blur` 6 px / 0 px；`SPRING_LAYOUT` | [C](https://beui.dev/r/shared-layout-bg.json) |
| `bounce-sidebar` | `stiffness` 280；`damping` 18；`mass` 0.3；`duration` 0 ms | [C](https://beui.dev/r/bounce-sidebar.json) |
| `animated-sidebar` | `duration` 0 ms / 120 ms / 360 ms / 200 ms / 180 ms / 140 ms / 160 ms；`opacity` 1 / 0；`scale` 0.98；`stiffness` 380；`damping` 35；`mass` 0.75；`delay` 80 ms；`staggerChildren` 25 ms / 45 ms；`delayChildren` 35 ms；`blur` 3 px / 0 px；`SPRING_LAYOUT`、`SPRING_PRESS`、`EASE_DRAWER`、`EASE_OUT` | [C](https://beui.dev/r/animated-sidebar.json) |
| `file-tree` | `duration` 220 ms / 300 ms / 0 ms；`opacity` 0 / 1；`scale` 0.75 / 1；`rotate` 0°；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/file-tree.json) |
| `preview-rail` | `duration` 0 ms / 120 ms；`opacity` 0 / 1；`blur` 6 px / 0 px / 4 px；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/preview-rail.json) |
| `dock` | `duration` 0 ms；`SPRING_LAYOUT` | [C](https://beui.dev/r/dock.json) |
| `tooltip` | `closeDelay` 0 ms；`setTimeout` 100 ms | [C](https://beui.dev/r/tooltip.json) |
| `context-menu` | `MORPH_DURATION` 300 ms；`EXIT_DURATION` 200 ms；`duration` 0 ms / 100 ms / 80 ms；`opacity` 0 / 1；`scale` 0.75 / 1；`EASE_OUT`、`SPRING_PANEL` | [C](https://beui.dev/r/context-menu.json) |
| `popover` | `visualDuration` 300 ms / 210 ms；`bounce` 0.15；`duration` 150 ms / 120 ms / 0 ms | [C](https://beui.dev/r/popover.json) |
| `popover-morph` | `duration` 260 ms / 200 ms / 120 ms；`bounce` 0；`EASE_OUT`、`SPRING_PANEL` | [C](https://beui.dev/r/popover-morph.json) |
| `morphing-modal` | `opacity` 0 / 1；`duration` 150 ms / 200 ms / 180 ms / 240 ms / 140 ms / 160 ms；`scale` 1；`blur` 10 px / 4 px / 0 px；`EASE_OUT`、`SPRING_PANEL` | [C](https://beui.dev/r/morphing-modal.json) |
| `center-morph-modal` | `duration` 430 ms / 300 ms / 140 ms / 100 ms；`opacity` 0 / 1；`scale` 0.8 / 1 / 0.95；`EASE_OUT` | [C](https://beui.dev/r/center-morph-modal.json) |
| `text-scramble` | 时长 clamp(420 ms, 字符数 × 32 ms, 760 ms)，字符刷新间隔 40 ms，减少动态效果时 0 ms。 | [C](https://beui.dev/r/text-scramble.json) |
| `chromatic-text-reveal` | `duration` 1200 ms / 0 ms / 280 ms / 360 ms；`delay` 0 ms；`pauseDuration` 800 ms；`opacity` 0.56 / 1；`blur` 6 px / 0 px；`EASE_IN_OUT`、`EASE_OUT` | [C](https://beui.dev/r/chromatic-text-reveal.json) |
| `text-reveal` | `stiffness` 140；`damping` 26；`mass` 1.2；`stagger` 90 ms；`delay` 0 ms；`opacity` 0 / 1；`duration` 250 ms / 700 ms / 900 ms；`blur` 0 px；`EASE_OUT` | [C](https://beui.dev/r/text-reveal.json) |
| `text-shimmer` | `duration` 2500 ms | [C](https://beui.dev/r/text-shimmer.json) |
| `text-cascade` | 逐字入场间隔 25 ms，退场间隔乘 0.5。退场 160 ms EASE_OUT，入场用 SPRING_SWAP，共享布局用 SPRING_LAYOUT。 | [C](https://beui.dev/r/text-cascade.json) |
| `digit-swap` | `opacity` 0 / 1；`duration` 180 ms；`stagger` 6 ms；`EASE_OUT` | [C](https://beui.dev/r/digit-swap.json) |
| `number-ticker` | `duration` 900 ms / 0 ms；`stagger` 40 ms；`blur` 10 px / 0 px；`EASE_OUT` | [C](https://beui.dev/r/number-ticker.json) |
| `animated-number` | `duration` 1200 ms；`EASE_OUT` | [C](https://beui.dev/r/animated-number.json) |
| `animated-badge` | `duration` 140 ms / 0 ms / 1600 ms / 1000 ms；`opacity` 0 / 1 / 0.06；`rotate` 360°；`blur` 3 px / 0 px；`CSS duration` 300 ms；`EASE_IN_OUT`、`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/animated-badge.json) |
| `action-swap-cascade` | 逐字入场间隔 25 ms，退场间隔乘 0.5。退场 160 ms EASE_OUT，入场用 SPRING_SWAP。 | [C](https://beui.dev/r/action-swap-cascade.json) |
| `action-swap-blur` | 进场使用 SPRING_SWAP，退场 160 ms EASE_OUT，模糊从 2 px 过渡到 0 px。 | [C](https://beui.dev/r/action-swap-blur.json) |
| `action-swap-roll` | 进场使用 SPRING_SWAP，退场 140 ms EASE_OUT，模糊从 3 px 过渡到 0 px。 | [C](https://beui.dev/r/action-swap-roll.json) |
| `animated-toast-stack` | `duration` 450 ms / 250 ms / 120 ms / 180 ms / 220 ms / 100 ms / 0 ms / 150 ms / 240 ms；`bounce` 0.08；`delay` 50 ms；`SWIPE_DISTANCE` 72 px；`SWIPE_SPEED` 520 px/s；`opacity` 0 / 1；`scale` 0.97 / 1；`blur` 6 px / 0 px / 4 px；`EASE_OUT`、`SPRING_MORPH`、`animate-spin` | [C](https://beui.dev/r/animated-toast-stack.json) |
| `theme-toggle` | `blur` 8 px / 0 px；`EASE_OUT_CSS` | [C](https://beui.dev/r/theme-toggle.json) |
| `wave-reveal` | `duration` 1600 ms；`opacity` 1；`EASE_OUT`、`SPRING_PRESS`、`EASE_IN_OUT` | [C](https://beui.dev/r/wave-reveal.json) |
| `qr-code` | 入场错峰范围 600 ms，单块入场 500 ms，总构建 1,100 ms；反向速度 1.6 倍。转向 90 ms，减少动态效果 200 ms，烟雾粒子寿命 560 ms。 | [C](https://beui.dev/r/qr-code.json) |
| `bouncy-accordion` | `duration` 550 ms / 580 ms / 180 ms / 420 ms / 0 ms；`bounce` 0.38 / 0.32 / 0.28；`EASE_OUT` | [C](https://beui.dev/r/bouncy-accordion.json) |
| `drawer` | `duration` 450 ms / 300 ms / 200 ms / 250 ms / 150 ms；`opacity` 0 / 1；`EASE_DRAWER`、`EASE_OUT` | [C](https://beui.dev/r/drawer.json) |
| `smooth-scroll` | `duration` 1200 ms | [C](https://beui.dev/r/smooth-scroll.json) |
| `scroll-progress` | `stiffness` 120；`damping` 30；`mass` 0.6 | [C](https://beui.dev/r/scroll-progress.json) |
| `parallax` | `stiffness` 120；`damping` 30；`mass` 0.6 | [C](https://beui.dev/r/parallax.json) |
| `scroll-to` | 默认经 SmoothScroll 以 1,200 ms 滚动到目标；减少动态效果时直接跳转。 | [C](https://beui.dev/r/scroll-to.json) |
| `scroll-reveal` | `duration` 600 ms；`delay` 0 ms；`opacity` 0 / 1；`blur` 0 px；`EASE_OUT` | [C](https://beui.dev/r/scroll-reveal.json) |
| `range-slider-inline` | `stiffness` 500；`damping` 14；`mass` 0.7；`SPRING_GLIDE` | [C](https://beui.dev/r/range-slider-inline.json) |
| `range-slider` | `stiffness` 500；`damping` 14；`mass` 0.7；`SPRING_GLIDE` | [C](https://beui.dev/r/range-slider.json) |
| `range-slider-fluid` | `SPRING_GLIDE`、`SPRING_PRESS` | [C](https://beui.dev/r/range-slider-fluid.json) |
| `range-slider-wave` | `stiffness` 420；`damping` 20；`mass` 0.5；`duration` 0 ms | [C](https://beui.dev/r/range-slider-wave.json) |
| `range-slider-bubble` | `stiffness` 260；`damping` 22；`mass` 0.4；`opacity` 0 / 1；`scale` 0.4 / 1 / 0.5；`duration` 120 ms；`SPRING_GLIDE`、`SPRING_PANEL`、`SPRING_PRESS` | [C](https://beui.dev/r/range-slider-bubble.json) |
| `range-slider-ruler` | `stiffness` 500；`damping` 40；`mass` 0.6 | [C](https://beui.dev/r/range-slider-ruler.json) |
| `wheel-picker` | `MAX_VELOCITY` 0.18 px/s；`VELOCITY_WINDOW` 90 px/s | [C](https://beui.dev/r/wheel-picker.json) |
| `table` | `setTimeout` 100 ms；`duration` 0 ms / 180 ms；`opacity` 0 / 1；`scale` 0.96 / 1；`EASE_OUT`、`SPRING_PRESS`、`SPRING_PANEL`、`animate-pulse` | [C](https://beui.dev/r/table.json) |
| `table-editable` | `setTimeout` 100 ms；`duration` 0 ms / 180 ms；`opacity` 0 / 1；`scale` 0.96 / 1；`EASE_OUT`、`SPRING_PRESS`、`SPRING_PANEL`、`animate-pulse` | [C](https://beui.dev/r/table-editable.json) |
| `table-async` | `setTimeout` 100 ms；`duration` 0 ms / 180 ms；`opacity` 0 / 1；`scale` 0.96 / 1；`EASE_OUT`、`SPRING_PRESS`、`SPRING_PANEL`、`animate-pulse` | [C](https://beui.dev/r/table-async.json) |
| `shader-background` | 全帧由着色器速度与宿主参数驱动（U1）。减少动态效果时，动态变体的 speed 为 0。 | [C](https://beui.dev/r/shader-background.json) |
| `cylinder-carousel` | `stiffness` 40；`damping` 20；`mass` 3；`restDelta` 0.001；`restSpeed` 0.005；`setTimeout` 140 ms | [C](https://beui.dev/r/cylinder-carousel.json) |
| `loader` | `duration` 1400 ms；`rotate` 360°；`EASE_IN_OUT` | [C](https://beui.dev/r/loader.json) |

#### 图表

| 条目 | 声明的时序和物理量 | 来源 |
| --- | --- | --- |
| `line-chart` | `duration` 0 ms / 700 ms / 180 ms / 150 ms / 120 ms / 200 ms / 100 ms / 1600 ms / 1800 ms；`delay` 120 ms / 160 ms；`opacity` 0 / 1；`scale` 0.5 / 1；`repeatDelay` 350 ms；`stiffness` 260；`damping` 28；`mass` 0.7；`CSS duration` 150 ms；`EASE_IN_OUT`、`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/line-chart.json) |
| `bar-chart` | `setTimeout` 900 ms；`duration` 0 ms / 100 ms / 150 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/bar-chart.json) |
| `sparkline` | `duration` 0 ms / 120 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/sparkline.json) |
| `sankey-chart` | `COLUMN_DELAY` 120 ms；`DRAW_DURATION` 700 ms；`duration` 0 ms / 160 ms / 200 ms；`opacity` 0.32 / 0；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/sankey-chart.json) |
| `treemap` | `opacity` 0 / 1；`duration` 0 ms / 100 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/treemap.json) |
| `candlestick-chart` | `duration` 0 ms / 300 ms；`opacity` 0；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/candlestick-chart.json) |
| `donut-chart` | `opacity` 0 / 1；`duration` 0 ms / 900 ms / 400 ms；`rotate` -90° / 0°；`scale` 0.88 / 1；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/donut-chart.json) |
| `volume-profile` | `opacity` 0；`duration` 0 ms / 180 ms / 100 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/volume-profile.json) |
| `status-bar` | `opacity` 0 / 1；`duration` 120 ms / 160 ms / 100 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/status-bar.json) |
| `composition-chart` | `opacity` 0；`duration` 180 ms / 0 ms；`CSS duration` 150 ms；`SPRING_LAYOUT` | [C](https://beui.dev/r/composition-chart.json) |
| `funnel-chart` | `EASE_OUT` | [C](https://beui.dev/r/funnel-chart.json) |
| `liquidity-heatmap` | `duration` 280 ms；`EASE_OUT` | [C](https://beui.dev/r/liquidity-heatmap.json) |
| `bump-chart` | `opacity` 0；`duration` 180 ms / 150 ms / 280 ms；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_PRESS`、`SPRING_LAYOUT` | [C](https://beui.dev/r/bump-chart.json) |
| `order-book` | `duration` 0 ms / 80 ms / 200 ms / 180 ms；`opacity` 0 / 1；`CSS duration` 150 ms；`SPRING_PANEL`、`EASE_OUT` | [C](https://beui.dev/r/order-book.json) |
| `heat-calendar` | `scale` 0.9 / 0.4 / 1；`opacity` 0 / 1；`duration` 0 ms / 120 ms；`CSS duration` 200 ms / 150 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/heat-calendar.json) |
| `returns-calendar` | `scale` 0.92 / 0.6 / 1 / 0.96；`opacity` 0 / 1；`duration` 360 ms / 0 ms / 120 ms / 400 ms；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/returns-calendar.json) |
| `price-target-fan` | `duration` 0 ms / 800 ms / 900 ms / 250 ms / 350 ms / 2200 ms；`delay` 850 ms / 1600 ms；`opacity` 1 / 0；`scale` 1；`repeatDelay` 1600 ms；`EASE_OUT`、`SPRING_GLIDE`、`SPRING_PANEL` | [C](https://beui.dev/r/price-target-fan.json) |

#### 游戏演示

| 条目 | 声明的时序和物理量 | 来源 |
| --- | --- | --- |
| `crash` | `opacity` 0 / 1 / 0.7；`duration` 150 ms / 200 ms / 600 ms / 250 ms / 400 ms / 2200 ms / 450 ms；`rotate` -12° / 0° / 150°；`scale` 0.6 / 1 / 0.25 / 0.75 / 0.96 / 0.98 / 1.08；`TICKET_DELAY` 700 ms；`bounce` 0.15；`delay` 300 ms；`CSS duration` 200 ms / 150 ms；`blur` 4 px / 0 px；`EASE_IN`、`EASE_OUT`、`EASE_IN_OUT` | [C](https://beui.dev/r/crash.json) |
| `crash-balloon` | `opacity` 0 / 1 / 0.7 / 0.04 / 0.07；`scale` 0.25 / 1 / 1.5 / 0.5 / 1.15；`rotate` -10° / 0° / 14°；`duration` 200 ms / 0 ms / 600 ms / 250 ms；`CSS duration` 200 ms / 150 ms；`EASE_IN`、`EASE_IN_OUT`、`EASE_OUT` | [C](https://beui.dev/r/crash-balloon.json) |
| `crash-tower` | `duration` 350 ms / 600 ms / 150 ms / 300 ms；`bounce` 0.25 / 0.3；`opacity` 0 / 1；`rotate` 0°；`scale` 0.25 / 1；`CSS duration` 150 ms；`EASE_IN`、`EASE_OUT` | [C](https://beui.dev/r/crash-tower.json) |
| `mines` | `duration` 300 ms / 350 ms / 120 ms / 200 ms / 450 ms / 150 ms / 400 ms / 250 ms / 0 ms；`bounce` 0 / 0.4 / 0.15 / 0.3；`scale` 1 / 1.7 / 0.25 / 0.9 / 0.96 / 0.98 / 0.4；`opacity` 0.7 / 0 / 1；`delay` 100 ms；`CSS duration` 150 ms；`blur` 4 px / 0 px；`EASE_OUT`、`ease-out` | [C](https://beui.dev/r/mines.json) |
| `plinko` | `duration` 300 ms / 120 ms / 150 ms；`opacity` 0 / 1；`scale` 0.9 / 1；`EASE_IN`、`EASE_OUT` | [C](https://beui.dev/r/plinko.json) |
| `slide-game` | `duration` 4000 ms / 350 ms / 400 ms；`CENTER_SCALE` 1.12；`MIN_SCALE` 0.8；`bounce` 0.2；`scale` 1；`CSS duration` 200 ms / 150 ms；`EASE_OUT`、`ease-out` | [C](https://beui.dev/r/slide-game.json) |

#### 微交互

| 条目 | 声明的时序和物理量 | 来源 |
| --- | --- | --- |
| `like-button` | `duration` 320 ms / 180 ms / 420 ms / 400 ms / 0 ms；`opacity` 1 / 0；`scale` 0.3 / 1.9；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/like-button.json) |
| `bookmark-button` | `stiffness` 520；`damping` 26；`mass` 0.7；`duration` 200 ms / 220 ms / 100 ms / 0 ms / 150 ms；`delay` 160 ms；`scale` 0.94；`CSS duration` 200 ms；`EASE_IN`、`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/bookmark-button.json) |
| `upvote-button` | `duration` 160 ms / 340 ms / 240 ms / 600 ms / 0 ms；`opacity` 1 / 0；`scale` 0.94；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/upvote-button.json) |
| `copy-button` | `duration` 120 ms / 280 ms / 0 ms；`delay` 60 ms；`opacity` 0 / 1；`scale` 1 / 0.95；`blur` 0 px / 4 px；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/copy-button.json) |
| `text-morph` | `stiffness` 520；`damping` 22；`mass` 0.6；`duration` 160 ms / 120 ms / 0 ms；`opacity` 0 / 1；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/text-morph.json) |
| `follow-button` | `duration` 120 ms / 260 ms / 800 ms / 0 ms；`delay` 40 ms；`opacity` 0 / 1；`scale` 0.6 / 1 / 0.95；`rotate` 360°；`blur` 3 px / 0 px；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/follow-button.json) |
| `star-rating` | `STAGGER` 60 ms；`duration` 280 ms / 180 ms / 120 ms / 420 ms / 450 ms / 0 ms；`opacity` 0；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/star-rating.json) |
| `add-to-cart` | `duration` 140 ms / 120 ms / 0 ms；`opacity` 0 / 1；`scale` 1；`blur` 0 px / 3 px；`EASE_OUT`、`SPRING_SWAP` | [C](https://beui.dev/r/add-to-cart.json) |
| `delete-button` | `duration` 120 ms / 300 ms / 800 ms / 0 ms；`delay` 80 ms；`opacity` 0 / 1；`scale` 1 / 0.9；`rotate` 360°；`blur` 0 px / 3 px；`EASE_OUT`、`SPRING_SWAP` | [C](https://beui.dev/r/delete-button.json) |
| `download-button` | `duration` 140 ms / 160 ms / 320 ms / 900 ms / 700 ms / 300 ms / 0 ms；`delay` 220 ms / 180 ms / 120 ms；`opacity` 1 / 0；`scale` 0.96 / 1；`CSS duration` 200 ms；`EASE_IN`、`EASE_IN_OUT`、`EASE_OUT`、`SPRING_GLIDE`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/download-button.json) |
| `send-button` | `duration` 140 ms / 160 ms / 280 ms / 550 ms / 800 ms / 600 ms / 0 ms；`delay` 80 ms / 140 ms；`repeatDelay` 100 ms；`opacity` 0 / 1 / 0.5；`scale` 0.95 / 0.5 / 1 / 0.6；`rotate` 0°；`CSS duration` 200 ms；`EASE_IN`、`EASE_IN_OUT`、`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/send-button.json) |
| `refresh-button` | `duration` 140 ms / 160 ms / 280 ms / 180 ms / 500 ms / 650 ms / 1100 ms / 0 ms / 300 ms；`delay` 60 ms / 300 ms；`scale` 0.95 / 0.5 / 1 / 0.6 / 0.4；`opacity` 0 / 1；`CSS duration` 200 ms；`EASE_IN`、`EASE_IN_OUT`、`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/refresh-button.json) |
| `message-status` | `duration` 160 ms / 120 ms / 2400 ms / 180 ms / 240 ms / 340 ms / 0 ms；`delay` 140 ms / 240 ms；`READ_STAGGER` 100 ms；`scale` 1；`opacity` 1 / 0；`CSS duration` 300 ms；`EASE_IN`、`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/message-status.json) |
| `notification-bell` | `duration` 800 ms / 400 ms / 320 ms / 600 ms / 180 ms / 300 ms / 120 ms；`scale` 0.92 / 0 / 1；`opacity` 0 / 1；`EASE_IN`、`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/notification-bell.json) |
| `reaction-picker` | `STAGGER` 35 ms；`stiffness` 520 / 600 / 340 / 620；`damping` 22 / 26 / 32 / 34 / 14；`mass` 0.6 / 0.5 / 0.8；`duration` 140 ms / 500 ms / 120 ms；`LIFT_SCALE` 1.25；`LAND_SCALE` 1.15；`scale` 0.94 / 0.85 / 1；`opacity` 0 / 1；`CSS duration` 200 ms；`EASE_IN`、`EASE_IN_OUT`、`EASE_OUT`、`SPRING_PANEL`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/reaction-picker.json) |
| `share-button` | `stiffness` 480 / 600；`damping` 24 / 26；`mass` 0.6 / 0.5；`duration` 180 ms / 120 ms；`opacity` 0 / 1；`scale` 1 / 0.92；`rotate` 0°；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/share-button.json) |
| `mute-toggle` | `duration` 160 ms / 220 ms / 600 ms / 0 ms / 300 ms / 340 ms；`STAGGER` 70 ms；`CUT_DELAY` 120 ms；`delay` 200 ms；`scale` 0.92 / 1 / 1.18；`opacity` 0；`CSS duration` 200 ms；`EASE_IN`、`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/mute-toggle.json) |
| `lock-toggle` | `duration` 500 ms / 460 ms / 340 ms / 200 ms / 0 ms；`FILL_DELAY` 300 ms；`TWIST_DELAY` 340 ms；`rotate` 0°；`scale` 0.95；`CSS duration` 200 ms；`EASE_IN_OUT`、`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/lock-toggle.json) |
| `poll-vote` | `STAGGER` 60 ms；`duration` 700 ms / 260 ms / 200 ms / 220 ms / 0 ms / 140 ms / 100 ms；`delay` 80 ms；`scale` 0.98；`CSS duration` 200 ms；`EASE_IN`、`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/poll-vote.json) |
| `status-icon` | `duration` 400 ms / 1400 ms / 500 ms / 240 ms / 300 ms / 140 ms / 120 ms / 150 ms；`bounce` 0；`delay` 100 ms / 180 ms；`CSS duration` 200 ms；`EASE_IN_OUT`、`EASE_OUT`、`SPRING_SWAP` | [C](https://beui.dev/r/status-icon.json) |
| `confetti` | `STAGGER_MS` 70 ms；`FADE_MS` 600 ms | [C](https://beui.dev/r/confetti.json) |
| `click-burst` | `duration` 600 ms；`LIFETIME_MS` 760 ms；`scale` 0.4；`opacity` 0；`rotate` 0°；`EASE_OUT` | [C](https://beui.dev/r/click-burst.json) |
| `clap-button` | `duration` 260 ms / 240 ms / 220 ms / 320 ms / 360 ms / 160 ms；`stiffness` 520；`damping` 15；`mass` 0.6；`scale` 1 / 0.95 / 0.6；`rotate` 0°；`opacity` 0 / 1；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/clap-button.json) |
| `password-reveal` | `stiffness` 520 / 640 / 480 / 600；`damping` 13 / 15 / 17 / 14；`mass` 0.6 / 0.5；`duration` 200 ms / 120 ms / 150 ms / 0 ms；`scale` 0.88 / 1 / 0 / 0.4 / 2.2；`opacity` 1 / 0；`delay` 80 ms；`CSS duration` 200 ms；`blur` 3 px / 0 px / 2 px；`EASE_OUT`、`SPRING_MOUSE`、`SPRING_PRESS` | [C](https://beui.dev/r/password-reveal.json) |
| `task-check` | `duration` 0 ms / 140 ms / 220 ms / 120 ms / 450 ms / 300 ms / 160 ms / 360 ms / 200 ms / 80 ms / 50 ms / 40 ms；`stiffness` 520 / 600 / 260；`damping` 14 / 13 / 11；`mass` 0.6 / 0.5；`delay` 60 ms / 80 ms / 40 ms / 160 ms / 420 ms / 200 ms / 120 ms；`DIM_DELAY_MS` 160 ms；`scale` 1 / 0.9 / 2；`opacity` 0.5 / 0；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/task-check.json) |
| `resend-button` | `duration` 120 ms / 160 ms / 240 ms / 800 ms / 0 ms；`stiffness` 300 / 520；`damping` 12 / 14；`mass` 0.8 / 0.6；`opacity` 0 / 1；`scale` 1 / 0.95 / 0.3；`rotate` 0° / 360° / -45°；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/resend-button.json) |
| `pin-button` | `duration` 120 ms / 140 ms / 300 ms / 240 ms / 400 ms / 200 ms / 0 ms；`stiffness` 640；`damping` 12；`mass` 0.6；`delay` 120 ms / 60 ms；`scale` 0.5 / 1 / 0.95；`opacity` 0.25 / 0.6 / 0；`rotate` 0°；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/pin-button.json) |
| `back-to-top` | `stiffness` 420 / 520；`damping` 15 / 14；`mass` 0.7 / 0.6；`duration` 180 ms / 150 ms / 160 ms / 360 ms / 0 ms；`opacity` 0 / 1；`scale` 0.92；`CSS duration` 200 ms；`EASE_IN`、`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/back-to-top.json) |

#### 音效

| 条目 | 声明的时序和物理量 | 来源 |
| --- | --- | --- |
| `sound-kit` | 播放参数由音效模块或宿主提供（U3、U4） | [C](https://beui.dev/r/sound-kit.json) |
| `tap-sound` | `duration` 80 ms；`freq` 3600 Hz / 2150 Hz / 210 Hz；`decay` 4 ms / 40 ms / 30 ms | [C](https://beui.dev/r/tap-sound.json) |
| `press-sound` | `duration` 100 ms；`freq` 2800 Hz / 4200 Hz / 150 Hz / 1250 Hz；`decay` 5 ms / 3 ms / 70 ms / 22 ms；`at` 11 ms | [C](https://beui.dev/r/press-sound.json) |
| `type-sound` | `duration` 50 ms；`freq` 3200 Hz / 6200 Hz / 330 Hz；`decay` 7 ms / 2 ms / 25 ms；`at` 5 ms / 4 ms | [C](https://beui.dev/r/type-sound.json) |
| `select-sound` | `duration` 50 ms；`freq` 4500 Hz / 1700 Hz / 520 Hz；`decay` 3 ms / 28 ms / 12 ms | [C](https://beui.dev/r/select-sound.json) |
| `toggle-sound` | `duration` 100 ms；`freq` 2000 Hz / 3800 Hz / 980 Hz / 190 Hz / 640 Hz / 160 Hz；`decay` 4 ms / 5 ms / 45 ms / 30 ms；`at` 24 ms | [C](https://beui.dev/r/toggle-sound.json) |
| `open-sound` | `duration` 200 ms；`freq` 600 Hz / 4500 Hz / 1320 Hz；`attack` 35 ms / 30 ms；`decay` 110 ms / 70 ms；`at` 50 ms | [C](https://beui.dev/r/open-sound.json) |
| `close-sound` | `duration` 160 ms；`freq` 2600 Hz / 1400 Hz / 260 Hz；`attack` 12 ms；`decay` 90 ms / 6 ms / 45 ms；`at` 50 ms | [C](https://beui.dev/r/close-sound.json) |
| `navigate-sound` | `duration` 100 ms；`freq` 1000 Hz / 5500 Hz / 2400 Hz；`attack` 25 ms / 20 ms；`decay` 60 ms / 40 ms / 4 ms；`at` 55 ms | [C](https://beui.dev/r/navigate-sound.json) |
| `success-sound` | `duration` 500 ms；`freq` 2500 Hz / 1047 Hz / 1568 Hz；`decay` 4 ms / 280 ms / 380 ms；`at` 85 ms | [C](https://beui.dev/r/success-sound.json) |
| `error-sound` | `duration` 350 ms；`freq` 1200 Hz；`decay` 6 ms | [C](https://beui.dev/r/error-sound.json) |
| `warning-sound` | `duration` 300 ms；`freq` 2200 Hz / 740 Hz；`decay` 4 ms / 100 ms | [C](https://beui.dev/r/warning-sound.json) |
| `notify-sound` | `duration` 550 ms；`freq` 5000 Hz / 1568 Hz / 1573 Hz；`decay` 3 ms / 480 ms / 450 ms | [C](https://beui.dev/r/notify-sound.json) |
| `copy-sound` | `duration` 100 ms；`freq` 4200 Hz / 1900 Hz / 5000 Hz / 2500 Hz；`decay` 3 ms / 30 ms / 35 ms；`at` 55 ms | [C](https://beui.dev/r/copy-sound.json) |
| `delete-sound` | `duration` 200 ms；`freq` 2200 Hz / 240 Hz；`attack` 5 ms / 4 ms；`decay` 140 ms / 120 ms | [C](https://beui.dev/r/delete-sound.json) |
| `drop-sound` | `duration` 140 ms；`freq` 1500 Hz / 700 Hz / 140 Hz / 150 Hz；`decay` 5 ms / 30 ms / 90 ms / 4 ms / 50 ms；`attack` 1 ms；`at` 75 ms | [C](https://beui.dev/r/drop-sound.json) |
| `tick-sound` | `duration` 20 ms；`freq` 5000 Hz / 3400 Hz；`decay` 2.5 ms / 10 ms | [C](https://beui.dev/r/tick-sound.json) |
| `bell-sound` | `duration` 500 ms；`freq` 3800 Hz / 659.25 Hz / 1318.5 Hz / 1977.75 Hz；`decay` 3 ms / 450 ms / 300 ms / 180 ms | [C](https://beui.dev/r/bell-sound.json) |
| `bubble-sound` | `duration` 70 ms；`freq` 1600 Hz / 420 Hz；`decay` 3 ms / 55 ms | [C](https://beui.dev/r/bubble-sound.json) |
| `burst-sound` | `duration` 280 ms；`freq` 3500 Hz；`decay` 3 ms / 140 ms | [C](https://beui.dev/r/burst-sound.json) |
| `buzz-sound` | `duration` 90 ms；`freq` 125 Hz / 95 Hz；`attack` 4 ms；`decay` 75 ms / 70 ms | [C](https://beui.dev/r/buzz-sound.json) |
| `camera-sound` | `duration` 120 ms；`freq` 2800 Hz / 320 Hz / 1600 Hz / 850 Hz；`decay` 5 ms / 20 ms / 8 ms / 45 ms；`at` 38 ms | [C](https://beui.dev/r/camera-sound.json) |
| `check-sound` | `duration` 120 ms；`freq` 3200 Hz / 520 Hz / 4800 Hz / 980 Hz；`decay` 4 ms / 40 ms / 3 ms / 60 ms；`at` 40 ms | [C](https://beui.dev/r/check-sound.json) |
| `chime-sound` | `duration` 400 ms；`freq` 4500 Hz；`decay` 3 ms / 320 ms | [C](https://beui.dev/r/chime-sound.json) |
| `coin-sound` | `duration` 450 ms；`freq` 4800 Hz / 2800 Hz / 3400 Hz；`decay` 3 ms / 380 ms / 280 ms | [C](https://beui.dev/r/coin-sound.json) |
| `collapse-sound` | `duration` 130 ms；`freq` 1200 Hz / 520 Hz / 1400 Hz / 220 Hz；`attack` 8 ms；`decay` 90 ms / 80 ms / 5 ms / 40 ms；`at` 65 ms | [C](https://beui.dev/r/collapse-sound.json) |
| `connect-sound` | `duration` 250 ms；`freq` 2200 Hz / 440 Hz / 3600 Hz / 880 Hz；`decay` 4 ms / 80 ms / 3 ms / 160 ms；`attack` 5 ms；`at` 60 ms | [C](https://beui.dev/r/connect-sound.json) |
| `disconnect-sound` | `duration` 180 ms；`freq` 3200 Hz / 660 Hz / 1800 Hz / 330 Hz；`decay` 4 ms / 50 ms / 5 ms / 80 ms；`at` 50 ms | [C](https://beui.dev/r/disconnect-sound.json) |
| `dismiss-sound` | `duration` 140 ms；`freq` 2200 Hz / 620 Hz；`decay` 90 ms / 80 ms | [C](https://beui.dev/r/dismiss-sound.json) |
| `dock-sound` | `duration` 110 ms；`freq` 2200 Hz / 210 Hz / 950 Hz；`decay` 4 ms / 50 ms / 30 ms | [C](https://beui.dev/r/dock-sound.json) |
| `expand-sound` | `duration` 150 ms；`freq` 400 Hz / 220 Hz；`attack` 20 ms / 15 ms；`decay` 110 ms / 120 ms | [C](https://beui.dev/r/expand-sound.json) |
| `heart-sound` | `duration` 300 ms；`freq` 600 Hz / 72 Hz / 700 Hz / 88 Hz；`decay` 8 ms / 80 ms / 100 ms；`at` 80 ms | [C](https://beui.dev/r/heart-sound.json) |
| `lift-sound` | `duration` 100 ms；`freq` 2400 Hz / 160 Hz / 180 Hz；`decay` 4 ms / 50 ms / 60 ms；`attack` 5 ms | [C](https://beui.dev/r/lift-sound.json) |
| `lock-sound` | `duration` 120 ms；`freq` 3400 Hz / 1950 Hz / 160 Hz；`decay` 4 ms / 30 ms / 60 ms | [C](https://beui.dev/r/lock-sound.json) |
| `ping-sound` | `duration` 350 ms；`freq` 6000 Hz / 2349 Hz / 4698 Hz；`decay` 2 ms / 300 ms / 150 ms | [C](https://beui.dev/r/ping-sound.json) |
| `pop-sound` | `duration` 60 ms；`freq` 1800 Hz / 220 Hz；`decay` 3 ms / 40 ms | [C](https://beui.dev/r/pop-sound.json) |
| `receive-sound` | `duration` 320 ms；`freq` 4000 Hz / 1318.5 Hz / 3500 Hz / 880 Hz；`decay` 3 ms / 180 ms / 240 ms；`at` 65 ms | [C](https://beui.dev/r/receive-sound.json) |
| `refresh-sound` | `duration` 280 ms；`freq` 440 Hz / 3600 Hz / 1318.5 Hz；`attack` 5 ms；`decay` 80 ms / 3 ms / 180 ms；`at` 90 ms | [C](https://beui.dev/r/refresh-sound.json) |
| `reveal-sound` | `duration` 220 ms；`freq` 4200 Hz / 587.3 Hz / 1760 Hz；`decay` 3 ms / 140 ms；`attack` 10 ms；`at` 60 ms | [C](https://beui.dev/r/reveal-sound.json) |
| `send-sound` | `duration` 180 ms；`freq` 800 Hz / 440 Hz / 3800 Hz；`decay` 120 ms / 100 ms / 4 ms；`attack` 10 ms；`at` 90 ms | [C](https://beui.dev/r/send-sound.json) |
| `shutter-sound` | `duration` 90 ms；`freq` 4400 Hz / 1850 Hz / 2800 Hz / 950 Hz；`decay` 3 ms / 25 ms / 4 ms / 40 ms；`at` 28 ms | [C](https://beui.dev/r/shutter-sound.json) |
| `snap-sound` | `duration` 50 ms；`freq` 4200 Hz / 1200 Hz / 320 Hz；`decay` 3 ms / 25 ms / 30 ms | [C](https://beui.dev/r/snap-sound.json) |
| `star-sound` | `duration` 400 ms；`freq` 5200 Hz / 1760 Hz / 2637 Hz / 3520 Hz；`decay` 3 ms / 350 ms / 320 ms / 200 ms；`at` 30 ms | [C](https://beui.dev/r/star-sound.json) |
| `swipe-sound` | `duration` 120 ms；`freq` 1600 Hz / 380 Hz；`decay` 100 ms / 80 ms；`attack` 5 ms | [C](https://beui.dev/r/swipe-sound.json) |
| `switch-sound` | `duration` 70 ms；`freq` 2600 Hz / 720 Hz / 3800 Hz / 1400 Hz；`decay` 4 ms / 20 ms / 30 ms；`at` 22 ms | [C](https://beui.dev/r/switch-sound.json) |
| `timer-sound` | `duration` 60 ms；`freq` 3600 Hz / 780 Hz；`decay` 3 ms / 30 ms | [C](https://beui.dev/r/timer-sound.json) |
| `trash-sound` | `duration` 180 ms；`freq` 1800 Hz / 1200 Hz / 320 Hz / 140 Hz；`decay` 6 ms / 80 ms / 90 ms / 60 ms；`at` 30 ms | [C](https://beui.dev/r/trash-sound.json) |
| `unlock-sound` | `duration` 140 ms；`freq` 2200 Hz / 1800 Hz / 3600 Hz / 2400 Hz；`at` 10 ms / 32 ms；`decay` 4 ms / 25 ms / 35 ms | [C](https://beui.dev/r/unlock-sound.json) |
| `whisper-sound` | `duration` 80 ms；`freq` 1100 Hz / 480 Hz；`attack` 8 ms；`decay` 50 ms / 25 ms | [C](https://beui.dev/r/whisper-sound.json) |

#### AI 工作区

| 条目 | 声明的时序和物理量 | 来源 |
| --- | --- | --- |
| `voice-orb` | `SPRING_GLIDE` | [C](https://beui.dev/r/voice-orb.json) |
| `voice-note` | `duration` 140 ms / 200 ms / 100 ms / 160 ms / 550 ms / 500 ms / 0 ms / 1200 ms；`delay` 80 ms / 60 ms；`bounce` 0.34 / 0.25；`scale` 0.95；`opacity` 0；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/voice-note.json) |
| `context-meter` | `duration` 500 ms / 400 ms / 0 ms / 550 ms / 120 ms / 220 ms；`bounce` 0.2 / 0.12 / 0.18；`BAR_DELAY` 120 ms；`BAR_STAGGER` 50 ms；`staggerChildren` 30 ms；`delayChildren` 60 ms；`opacity` 0 / 1；`blur` 2 px / 0 px；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_MORPH`、`animate-spin` | [C](https://beui.dev/r/context-meter.json) |
| `message-bubble` | `duration` 120 ms / 320 ms / 0 ms；`delay` 40 ms；`stiffness` 520；`damping` 27；`mass` 0.52；`opacity` 0 / 1；`scale` 0.99 / 0.92 / 1；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/message-bubble.json) |
| `message` | `stiffness` 480；`damping` 32；`mass` 0.62；`opacity` 0 / 1 / 0.45；`duration` 120 ms / 1050 ms；`EASE_OUT` | [C](https://beui.dev/r/message.json) |
| `message-scroller` | `duration` 200 ms / 140 ms；`setTimeout` 0 ms；`opacity` 0 / 1；`scale` 0.95 / 1；`EASE_OUT` | [C](https://beui.dev/r/message-scroller.json) |
| `prompt-input` | `duration` 180 ms / 120 ms / 100 ms / 160 ms / 0 ms / 150 ms / 200 ms / 1000 ms；`opacity` 0 / 1；`scale` 0.98 / 1 / 0.8；`blur` 2 px / 0 px；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/prompt-input.json) |
| `todo-list` | `opacity` 1 / 0；`scale` 0.72 / 1 / 0.8；`duration` 0 ms / 240 ms / 180 ms / 1100 ms / 200 ms / 140 ms / 280 ms；`delay` 60 ms；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/todo-list.json) |
| `code-block` | `scale` 0.95；`SPRING_PRESS`、`animate-spin` | [C](https://beui.dev/r/code-block.json) |
| `approval-card` | `opacity` 0 / 1；`duration` 200 ms / 120 ms / 140 ms / 0 ms；`setTimeout` 240 ms；`delay` 60 ms；`EASE_OUT`、`SPRING_SWAP`、`animate-spin` | [C](https://beui.dev/r/approval-card.json) |
| `file-diff` | `duration` 180 ms / 0 ms；`opacity` 0；`scale` 0.95；`CSS duration` 200 ms / 150 ms；`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP`、`animate-spin` | [C](https://beui.dev/r/file-diff.json) |
| `tool-result` | `scale` 0.95；`duration` 0 ms；`SPRING_PRESS`、`SPRING_SWAP`、`animate-spin` | [C](https://beui.dev/r/tool-result.json) |
| `streaming-response` | `scale` 0.95；`opacity` 0 / 1；`duration` 0 ms；`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP` | [C](https://beui.dev/r/streaming-response.json) |
| `image-generation` | `opacity` 0 / 0.62 / 1 / 0.28；`scale` 1.02 / 1.015 / 1.005 / 1 / 0.96；`rotate` 360°；`duration` 2400 ms / 0 ms / 400 ms；`blur` 4 px / 3 px / 1.5 px / 0 px / 2 px；`EASE_IN_OUT`、`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/image-generation.json) |
| `tool-approval` | `opacity` 0 / 1；`duration` 0 ms；`scale` 0.97；`EASE_OUT`、`SPRING_PRESS`、`SPRING_SWAP`、`animate-spin` | [C](https://beui.dev/r/tool-approval.json) |
| `citations` | `opacity` 1 / 0；`duration` 0 ms / 180 ms；`setTimeout` 0 ms；`CSS duration` 200 ms；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/citations.json) |
| `agent-activity` | `duration` 0 ms / 180 ms / 1500 ms；`opacity` 1 / 0；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP` | [C](https://beui.dev/r/agent-activity.json) |
| `reasoning-text` | `CASCADE_STAGGER` 25 ms；`opacity` 0 / 1；`duration` 140 ms / 300 ms / 100 ms；`shimmerDuration` 2200 ms；`EASE_OUT`、`SPRING_SWAP` | [C](https://beui.dev/r/reasoning-text.json) |
| `thinking-shimmer` | `duration` 1800 ms | [C](https://beui.dev/r/thinking-shimmer.json) |
| `agent-progress` | `delay` 0 ms / 140 ms / 280 ms / 420 ms / 560 ms / 700 ms / 840 ms / 980 ms / 1120 ms；`setInterval` 100 ms；`duration` 1550 ms；`EASE_IN_OUT` | [C](https://beui.dev/r/agent-progress.json) |
| `ai-sidebar` | `duration` 0 ms / 160 ms；`repeatDelay` 2000 ms；`SPRING_LAYOUT`、`EASE_OUT` | [C](https://beui.dev/r/ai-sidebar.json) |
| `chat-app` | 宿主组合各子控件的事件及动效（U4），参照同节 message、prompt-input、streaming-response 与 approval-card。 | [C](https://beui.dev/r/chat-app.json) |

#### 组合区块

| 条目 | 声明的时序和物理量 | 来源 |
| --- | --- | --- |
| `infinite-masonry` | `opacity` 0 / 1；`duration` 200 ms；`EASE_OUT`、`SPRING_PANEL`、`animate-pulse` | [C](https://beui.dev/r/infinite-masonry.json) |
| `notification-stack` | `duration` 0 ms / 320 ms / 260 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/notification-stack.json) |
| `project-folder` | `duration` 0 ms / 180 ms；`opacity` 0 / 1；`scale` 0.98；`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/project-folder.json) |
| `card-folder` | `duration` 280 ms / 160 ms / 0 ms / 120 ms / 300 ms；`scale` 0.96 / 0.25 / 1；`opacity` 0 / 1；`bounce` 0；`blur` 4 px / 0 px；`EASE_IN_OUT`、`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/card-folder.json) |
| `knockout-wheel` | `duration` 180 ms / 0 ms / 240 ms / 300 ms；`opacity` 0 / 1；`scale` 0.6 / 1 / 0.94；`SPRING_PANEL` | [C](https://beui.dev/r/knockout-wheel.json) |
| `knockout-bracket` | `stiffness` 260；`damping` 32；`mass` 0.9；`duration` 280 ms / 0 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/knockout-bracket.json) |
| `availability-scheduler` | `opacity` 0 / 1；`setTimeout` 1200 ms；`scale` 0.5 / 1 / 0.86；`blur` 4 px / 0 px；`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/availability-scheduler.json) |
| `flight-seat-map` | `stiffness` 90；`damping` 19；`mass` 1；`duration` 0 ms / 700 ms / 160 ms / 150 ms / 120 ms / 200 ms；`opacity` 0.9 / 0 / 1；`scale` 0.7 / 1.9；`CSS duration` 200 ms；`blur` 4 px / 0 px；`EASE_OUT`、`SPRING_PANEL`、`SPRING_SWAP` | [C](https://beui.dev/r/flight-seat-map.json) |
| `swap` | `setTimeout` 450 ms；`scale` 0.9 / 0.97 / 0.7 / 1；`opacity` 0 / 1；`duration` 140 ms / 200 ms / 220 ms / 180 ms；`blur` 2 px / 0 px；`EASE_OUT`、`EASE_DRAWER`、`SPRING_LAYOUT`、`SPRING_PRESS`、`SPRING_PANEL`、`animate-spin` | [C](https://beui.dev/r/swap.json) |
| `dynamic-island` | `duration` 800 ms / 100 ms / 80 ms / 150 ms / 0 ms；`bounce` 0.2 / 0.35；`opacity` 0 / 1；`scale` 0.9 / 1；`blur` 0 px / 5 px；`EASE_OUT` | [C](https://beui.dev/r/dynamic-island.json) |
| `command-palette` | `duration` 180 ms / 140 ms / 150 ms / 0 ms；`opacity` 0 / 1；`CSS duration` 150 ms；`EASE_OUT` | [C](https://beui.dev/r/command-palette.json) |
| `morphing-search-chips` | `stiffness` 380 / 520；`damping` 28 / 40；`mass` 0.8 / 0.6；`duration` 100 ms / 120 ms / 180 ms / 80 ms / 160 ms / 200 ms / 0 ms / 150 ms；`delay` 100 ms / 120 ms；`opacity` 0 / 1；`scale` 0.6 / 1；`blur` 4 px / 0 px；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_SWAP`、`SPRING_MORPH`、`animate-spin` | [C](https://beui.dev/r/morphing-search-chips.json) |
| `morphing-search` | `duration` 580 ms / 320 ms / 0 ms / 160 ms / 100 ms；`bounce` 0.22；`opacity` 0 / 1；`delay` 180 ms；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/morphing-search.json) |
| `expandable-action-bar` | `scale` 0.96；`duration` 0 ms；`CSS duration` 150 ms；`blur` 0 px / 3 px；`SPRING_LAYOUT`、`SPRING_SWAP`、`ease-out` | [C](https://beui.dev/r/expandable-action-bar.json) |
| `overflow-actions` | `stiffness` 220；`damping` 17；`mass` 0.85；`opacity` 0 / 1；`duration` 180 ms / 0 ms；`scale` 0.96 / 1.03 / 0.97 / 1.008；`blur` 3 px / 0 px / 4 px；`EASE_OUT` | [C](https://beui.dev/r/overflow-actions.json) |
| `expandable-tabs` | `duration` 580 ms / 460 ms / 380 ms / 160 ms / 80 ms / 0 ms / 150 ms；`bounce` 0.06 / 0.04 / 0.03 / 0.08；`scale` 0.98 / 1；`opacity` 0 / 1；`blur` 4 px / 0 px / 3 px；`EASE_OUT` | [C](https://beui.dev/r/expandable-tabs.json) |
| `morphing-tabs` | `DRAG_THRESHOLD` 5 px；`duration` 0 ms / 80 ms / 120 ms；`opacity` 0 / 1；`CSS duration` 200 ms；`blur` 6 px / 0 px / 5 px；`EASE_OUT`、`SPRING_GLIDE`、`SPRING_PRESS` | [C](https://beui.dev/r/morphing-tabs.json) |
| `swipe-deck` | `DEPTH_SCALE` 0.05；`FLICK_VELOCITY` 600 px/s；`stiffness` 180 / 260 / 320；`damping` 30 / 12 / 16；`mass` 0.6 / 0.8；`EXIT_DURATION` 300 ms；`scale` 0.92；`duration` 200 ms / 150 ms；`CSS duration` 150 ms；`EASE_OUT`、`SPRING_LAYOUT`、`SPRING_PRESS` | [C](https://beui.dev/r/swipe-deck.json) |
| `swipeable-list` | `stiffness` 560；`damping` 48；`mass` 0.82；`restDelta` 0.5；`restSpeed` 8；`OPEN_DISTANCE_RATIO` 0.46；`CLOSE_DISTANCE_RATIO` 0.72；`OPEN_VELOCITY` 720 px/s；`CLOSE_VELOCITY` 320 px/s；`FLING_DISTANCE` 14 px；`RELEASE_VELOCITY_LIMIT` 1500 px/s；`velocity` 0 px/s；`revealThreshold` 34 px；`CSS duration` 150 ms | [C](https://beui.dev/r/swipeable-list.json) |
| `attachment-upload` | `scale` 0.995 / 0.985 / 1 / 0.94 / 0.8 / 0.92 / 0.75；`duration` 160 ms / 550 ms / 200 ms / 700 ms；`opacity` 1 / 0；`UPLOAD_COMPLETE_HOLD_MS` 1000 ms；`rotate` 360°；`CSS duration` 200 ms；`SPRING_PRESS`、`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/attachment-upload.json) |
| `file-upload` | `duration` 220 ms / 160 ms / 280 ms；`opacity` 0 / 1；`CSS duration` 150 ms / 200 ms；`EASE_OUT`、`animate-spin` | [C](https://beui.dev/r/file-upload.json) |
| `prediction-market-card` | `duration` 0 ms / 250 ms / 220 ms；`scale` 0.85 / 0.96；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/prediction-market-card.json) |
| `prediction-market` | `duration` 180 ms / 380 ms；`opacity` 0 / 1；`setTimeout` 650 ms；`CSS duration` 200 ms / 150 ms；`blur` 10 px / 0 px；`EASE_OUT` | [C](https://beui.dev/r/prediction-market.json) |
| `wallet-card` | `duration` 0 ms / 200 ms / 500 ms / 150 ms；`rotate` 180°；`scale` 0.94 / 1；`opacity` 0 / 1；`bounce` 0；`delay` 120 ms；`staggerChildren` 35 ms；`delayChildren` 120 ms；`setTimeout` 1400 ms；`blur` 3 px / 0 px；`SPRING_PRESS`、`EASE_OUT`、`SPRING_MORPH`、`animate-ping` | [C](https://beui.dev/r/wallet-card.json) |
| `otp-input` | `duration` 450 ms / 1000 ms / 0 ms / 220 ms / 350 ms；`opacity` 0 / 1；`scale` 0.6 / 1；`delay` 100 ms；`CSS duration` 200 ms；`blur` 4 px / 0 px；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/otp-input.json) |
| `signup-form` | `opacity` 0 / 1；`duration` 180 ms / 0 ms / 200 ms；`blur` 4 px / 0 px；`EASE_OUT`、`SPRING_LAYOUT` | [C](https://beui.dev/r/signup-form.json) |
| `card-dealer` | `visualDuration` 550 ms / 400 ms；`bounce` 0.18 / 0.2；`STAGGER` 45 ms；`rotate` 0°；`duration` 0 ms | [C](https://beui.dev/r/card-dealer.json) |
| `bloom-menu` | `stiffness` 300；`damping` 32；`mass` 0.9；`duration` 150 ms / 200 ms / 450 ms；`opacity` 0 / 1；`scale` 0.85 / 1 / 0.97；`blur` 6 px / 0 px；`EASE_OUT`、`SPRING_SWAP` | [C](https://beui.dev/r/bloom-menu.json) |
| `feedback-widget` | `SUCCESS_DURATION_MS` 1600 ms；`MORPH_OPEN_DURATION` 400 ms；`MORPH_CLOSE_DURATION` 280 ms；`MORPH_FADE_DURATION` 220 ms；`MORPH_SCALE` 0.97；`duration` 0 ms / 180 ms / 240 ms / 140 ms / 160 ms / 600 ms / 350 ms；`opacity` 0 / 1；`scale` 1 / 0.4 / 0 / 0.92；`delay` 40 ms / 150 ms；`rotate` 45° / 0°；`blur` 2 px / 4 px / 0 px；`EASE_OUT`、`SPRING_PRESS` | [C](https://beui.dev/r/feedback-widget.json) |
| `not-found-glitch` | `CSS duration` 150 ms；`ease-out` | [C](https://beui.dev/r/not-found-glitch.json) |
| `not-found-magnetic` | 指针偏移乘 0.6，SPRING_MOUSE 回位。 | [C](https://beui.dev/r/not-found-magnetic.json) |
| `not-found-spotlight` | 光圈半径 220 px，渐变从 25% 透明至 72%，位置随指针更新（U1）。 | [C](https://beui.dev/r/not-found-spotlight.json) |
| `not-found-stacked` | `rotate` 0° / -9° / 9°；`SPRING_PANEL` | [C](https://beui.dev/r/not-found-stacked.json) |
| `not-found-terminal` | `stiffness` 320；`damping` 30；`mass` 0.6；`animate-pulse` | [C](https://beui.dev/r/not-found-terminal.json) |

## 4. 布局规则

### 档位和实测

实测为 Chromium，设备像素比 **1**、根字号 **16 px**、官网默认深色演示。视口分别为 **1280 × 900 px** 与 **390 × 844 px**。交互组件通过实际打开入口后读取元素边界和计算样式，表中记录对应演示实例。未显示固定宽高的字段按容器、文案和内容计算，示例宽度仅用于复测。

| 组件 | 尺寸、间距、约束 | 来源 |
| --- | --- | --- |
| Button Base | Small **32 px** 高，水平内距 **12 px**，间隔 **6 px**。Medium **40 px** 高，水平内距 **20 px**，间隔 **8 px**。Large **48 px** 高，水平内距 **24 px**，间隔 **8 px**。Icon **32 × 32 px**。两种视口一致。 | [C · Button](https://beui.dev/r/button-base.json) · [M · Button](https://beui.dev/components/motion/button/base) |
| Input | 外壳 **44 px** 高，两种视口的示例宽 **320 / 295 px**。左图标 **16 × 16 px**、左偏 **12 px**。预留错误行 **16 px**。 | [C · Input](https://beui.dev/r/input.json) · [M · Input](https://beui.dev/components/motion/input) |
| Tabs | Pill 容器间距和内距各 **4 px**，示例总高 **40 px**，子标签高 **32 px**，内距纵 **6 px**、横 **14 px**。Segment 容器内距 **2 px**、间距 **0 px**。Underline 可点击行最小 **44 px**。 | [C · Tabs](https://beui.dev/r/tabs.json) · [M · Tabs](https://beui.dev/components/motion/tabs) |
| Card | 默认内距和堆叠间距各 **24 px**，紧凑档各 **16 px**，标题与说明间距 **6 px**。紧凑演示宽 **288.5 / 295 px**，高 **107.5 px**。 | [C · Card](https://beui.dev/r/card.json) · [M · Card](https://beui.dev/components/motion/card) |
| Bottom Sheet | 最大宽 **672 px**，把手 **40 × 6 px**，内边距横 **16 px**、正文底 **24 px**。组件默认吸附点 **50% / 92%** 视口高。Quick actions 演示使用 **40%**，实测为 **672 × 360 px** / **390 × 337.6 px**。 | [C · Bottom Sheet](https://beui.dev/r/bottom-sheet.json) · [M · Bottom Sheet](https://beui.dev/components/motion/bottom-sheet) |
| Swipeable List | 行最小高 **72 px**，内距纵 **12 px**、横 **16 px**。演示行宽 **366 / 277 px**，实际高均为 **72 px**。默认每个滑动动作占 **56 px**。 | [C · Swipeable List](https://beui.dev/r/swipeable-list.json) · [M · Swipeable List](https://beui.dev/components/blocks/swipeable-list) |
| Animated Toast Stack | 展开名义宽 **352 px**，上限为视口宽减 **32 px**。定位边距 **16 px**。 | [C · Animated Toast Stack](https://beui.dev/r/animated-toast-stack.json) |

公共尺寸换算采用 Tailwind 默认 `--spacing: 0.25rem`，因此常见步进为 **4 / 8 / 12 / 16 / 24 / 32 px**。默认断点 `sm / md / lg / xl / 2xl` 为 **640 / 768 / 1024 / 1280 / 1536 px**。这是框架默认，组件本身的任意值和自定义容器约束优先。 [D · 尺寸](https://tailwindcss.com/docs/height) · [D · 断点](https://tailwindcss.com/docs/responsive-design) · [M · beUI Tabs](https://beui.dev/components/motion/tabs)

### 全目录布局索引

以下按源码列出本地声明的尺寸档位。记法 `h` 高、`w` 宽、`size` 宽高、`p` 内距、`m` 外距、`x/y` 横纵轴，`min/max` 为上下界；带 `sm/md/lg` 的值只在相应断点启用。 `vw/vh`、百分比和 `clamp/min/max` 保留随视口计算的关系。无法给出唯一像素值的项见 U2 或 U4。

#### 通用组件

| 条目 | 声明的尺寸档位 | 来源 |
| --- | --- | --- |
| `bookshelf` | `w` 100% / 0 px；`top` 0 px / 8 px；`left` 0 px；`m` 0 px；`p` 0 px / 20 px；`inset` 0 px；`rounded` 2 px；`py` 12 px；`inset-x` 0 px；`bottom` 8 px；`max-h` 30%；`min-h` 0 px；`mt` 12 px；`rounded-r` 3 px；`rounded-l` 2 px；`h` 100%；`height` 300 px / 28 px；`gap` 3 px；`width` 0 px | [C](https://beui.dev/r/bookshelf.json) |
| `dropdown-menu` | `size` 16 px / 14 px；`px` 12 px；`py` 6 px；`pl` 36 px / 16 px；`mx` -8 px；`my` 4 px；`gap` 8 px；`min-w` 192 px；`rounded` 16 px；`p` 8 px | [C](https://beui.dev/r/dropdown-menu.json) |
| `before-after-slider` | `top` 12 px；`rounded` 完整圆角 / 16 px；`px` 10 px；`py` 4 px；`w` 100%；`inset` 0 px；`left` 12 px / 0 px；`right` 12 px；`h` 100%；`size` 40 px / 14 px；`mr` -4 px；`ml` -4 px | [C](https://beui.dev/r/before-after-slider.json) |
| `timeline` | `rounded` 24 px / 16 px / 完整圆角；`px` 14 px / 8 px；`pt` 12 px；`pb` 8 px；`gap` 6 px；`py` 10 px；`h` 8 px；`inset` 0 px；`w` 100%；`inset-y` 0 px；`itemWidth` 340 px；`height` 600 px | [C](https://beui.dev/r/timeline.json) |
| `alert` | `w` 100%；`rounded` 16 px / 完整圆角；`p` 16 px；`min-w` 0 px；`gap` 12 px / 8 px；`mt` 2 px；`size` 16 px / 32 px；`space-y` 4 px；`pt` 8 px；`m` -6 px | [C](https://beui.dev/r/alert.json) |
| `collapsible` | `w` 100%；`min-w` 0 px；`min-h` 40 px；`gap` 12 px；`rounded` 16 px；`px` 12 px；`py` 8 px；`size` 16 px | [C](https://beui.dev/r/collapsible.json) |
| `aspect-ratio` | `w` 100%；`min-w` 0 px；`inset` 0 px；`grid-cols` 1 列 | [C](https://beui.dev/r/aspect-ratio.json) |
| `arc-picker` | `rounded` 完整圆角；`px` 12 px；`py` 4 px；`h` 0 px；`w` 0 px / 100%；`right` 0 px；`left` 0 px；`min-w` 0 px；`inset` 0 px；`itemHeight` 48 px；`width` 0 px；`labelWidth` 0 px | [C](https://beui.dev/r/arc-picker.json) |
| `sortable-stack` | `w` 100%；`max-w` 448 px；`space-y` 8 px；`gap` 12 px / 6 px；`rounded` 16 px / 完整圆角；`p` 12 px；`size` 36 px；`min-w` 0 px；`mt` 16 px；`px` 8 px；`py` 4 px | [C](https://beui.dev/r/sortable-stack.json) |
| `morphing-lightbox` | `size` 40 px；`rounded` 完整圆角 / 16 px；`w` 100%；`grid-cols` 2 列；`gap` 12 px；`sm:grid-cols` 3 列；`min-w` 0 px；`inset` 0 px / 12 px；`h` 100%；`sm:inset` 24 px；`pb` 12 px；`pt` 12 px；`min-h` 0 px；`max-h` 100%；`max-w` 100%；`p` 16 px；`bottom` 12 px；`right` 12 px | [C](https://beui.dev/r/morphing-lightbox.json) |
| `date-range-picker` | `w` 320 px / 100% / fit-content；`max-w` 100% / calc(100vw-24 px) / 32 px；`rounded` 16 px / 完整圆角 / 0 px；`p` 14 px / 0 px；`px` 10 px / 12 px / 14 px / 16 px；`py` 4 px / 6 px / 8 px；`mt` 10 px；`pt` 10 px / 4 px；`gap` 8 px / 4 px / 2 px / 6 px；`h` 24 px / 32 px / 40 px / 52 px / 36 px；`pb` 6 px；`rounded-l` 完整圆角；`rounded-r` 完整圆角；`inset-y` 0 px；`bottom` 4 px；`size` 3 px / 32 px；`mb` 8 px / 10 px / 4 px；`min-w` 0 px / 56 px；`min-h` 244 px；`grid-cols` 3 列；`borderRadius` 9999 px | [C](https://beui.dev/r/date-range-picker.json) |
| `card` | `gap` 24 px / 16 px / 6 px / 8 px；`py` 24 px / 16 px；`px` 24 px / 16 px；`inset` 0 px；`rounded` 16 px | [C](https://beui.dev/r/card.json) |
| `color-picker` | `w` 100% / fit-content / 288 px；`min-w` 0 px；`max-w` 288 px；`gap` 12 px / 4 px / 6 px / 8 px / 10 px；`p` 0 px / 12 px；`inset` 0 px / 3 px；`left` 0 px / 9 px / 12 px；`size` 18 px / 40 px / 36 px / 16 px / 24 px；`rounded` 完整圆角 / 16 px；`top` 0 px；`bottom` calc(100%+12px)；`ml` -20 px；`h` 160 px / 14 px / 36 px / 40 px；`inset-y` 0 px；`right` 9 px / 0 px；`pr` 12 px / 16 px；`pl` 24 px / 8 px；`px` 4 px；`mt` 8 px | [C](https://beui.dev/r/color-picker.json) |
| `color-selector` | `min-w` 0 px；`p` 0 px / 4 px；`mb` 12 px；`gap` 12 px；`rounded` 完整圆角；`size` 44 px / 20 px；`inset` -4 px | [C](https://beui.dev/r/color-selector.json) |
| `pagination` | `h` 32 px；`min-w` 32 px；`rounded` 完整圆角；`px` 8 px；`sm:h` 36 px；`sm:min-w` 36 px；`gap` 2 px；`sm:gap` 4 px；`size` 16 px；`inset` 0 px | [C](https://beui.dev/r/pagination.json) |
| `avatar-group` | `size` 28 px / 36 px / 44 px；`rounded` 完整圆角 | [C](https://beui.dev/r/avatar-group.json) |
| `breadcrumb` | `min-w` 0 px；`gap-x` 4 px；`gap-y` 4 px；`max-w` 100%；`gap` 4 px / 6 px / 2 px；`min-h` 32 px；`rounded` 完整圆角；`px` 12 px；`size` 32 px / 16 px；`p` 8 px；`max-h` 256 px；`width` 224 px | [C](https://beui.dev/r/breadcrumb.json) |
| `tilt-card` | `rounded` 16 px；`inset` 0 px | [C](https://beui.dev/r/tilt-card.json) |
| `button-metallic` | `rounded` 完整圆角；`inset-y` 0 px；`left` -18% / -58%；`w` 136% / 52%；`inset` 2 px；`gap` 8 px | [C](https://beui.dev/r/button-metallic.json) |
| `button-base` | `h` 32 px / 40 px / 48 px；`px` 12 px / 20 px / 24 px；`gap` 6 px / 8 px；`rounded` 完整圆角；`w` 32 px；`inset` 0 px | [C](https://beui.dev/r/button-base.json) |
| `button-stateful` | `left` 0 px；`top` 0 px；`h` 16 px；`w` 16 px；`width` 0 px | [C](https://beui.dev/r/button-stateful.json) |
| `button-magnetic` | `h` 32 px / 40 px / 48 px；`px` 12 px / 20 px / 24 px；`gap` 6 px / 8 px；`rounded` 完整圆角；`w` 32 px；`inset` 0 px | [C](https://beui.dev/r/button-magnetic.json) |
| `expanding-arrow-button` | `h` 64 px / 28 px；`min-w` 288 px；`rounded` 完整圆角；`p` 6 px；`inset-y` 6 px；`left` 6 px；`inset` 0 px；`w` 20 px；`px` 12 px；`ml` 76 px；`mr` 20 px；`borderRadius` 26 px | [C](https://beui.dev/r/expanding-arrow-button.json) |
| `hold-action-button` | `h` 64 px / 200% / 24 px；`min-w` 288 px；`px` 32 px；`inset` 0 px；`right` -20 px；`top` 0 px / -20 px；`w` 24 px / 200%；`left` 0 px | [C](https://beui.dev/r/hold-action-button.json) |
| `slide-action-button` | `h` 64 px；`w` 288 px；`rounded` 22 px / 18 px；`p` 4 px；`inset` 0 px；`pl` 40 px；`size` 56 px / 20 px | [C](https://beui.dev/r/slide-action-button.json) |
| `expandable-control` | `h` 44 px / 40 px / 100%；`min-w` 44 px；`rounded` 完整圆角；`p` 4 px；`pr` 4 px / 12 px；`size` 36 px；`w` max-content / 32 px / 0 px；`py` 0 px；`pl` 12 px；`borderRadius` 9999 px | [C](https://beui.dev/r/expandable-control.json) |
| `adaptive-stepper` | `m` 0 px；`h` 48 px；`w` 216 px；`p` 0 px；`rounded` 完整圆角；`size` 20 px；`min-w` 0 px；`px` 16 px；`width` 216 px / 152 px / 88 px | [C](https://beui.dev/r/adaptive-stepper.json) |
| `marquee` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/marquee.json) |
| `tabs` | `gap` 4 px / 0 px；`rounded` 完整圆角 / 8 px / 6 px；`p` 4 px / 2 px；`inset-y` 0 px；`w` 36 px / 100% / max-content / 40 px；`max-w` 100%；`min-w` 0 px；`left` 0 px；`rounded-l` 完整圆角；`right` 0 px；`rounded-r` 完整圆角；`mr` 6 px；`px` 12 px / 14 px；`pb` 10 px；`pt` 4 px；`min-h` 44 px；`bottom` 0 px；`top` 0 px；`inset` 0 px；`py` 6 px；`mt` 16 px；`borderRadius` 9999 px | [C](https://beui.dev/r/tabs.json) |
| `switch` | `gap` 12 px；`h` 28 px / 20 px；`w` 48 px / 20 px；`px` 4 px；`rounded` 完整圆角；`size` 20 px；`ml` 4 px；`mr` 4 px | [C](https://beui.dev/r/switch.json) |
| `input` | `gap` 6 px；`px` 4 px；`h` 44 px / 100% / 20 px；`rounded` 完整圆角；`left` 12 px；`w` 100% / 20 px；`pl` 40 px / 14 px；`pr` 40 px / 14 px；`right` 14 px / 0 px；`top` 0 px；`min-h` 16 px | [C](https://beui.dev/r/input.json) |
| `select` | `h` 40 px / 16 px / 14 px；`w` 100% / 16 px / 14 px；`gap` 8 px；`px` 16 px；`min-w` 0 px；`left` 0 px；`right` 0 px；`p` 8 px | [C](https://beui.dev/r/select.json) |
| `select-morph` | `h` 40 px / 16 px / 14 px；`w` 100% / 16 px / 14 px；`gap` 8 px；`px` 16 px；`rounded` 完整圆角；`inset-x` 0 px；`top` 0 px；`min-w` 0 px；`p` 8 px | [C](https://beui.dev/r/select-morph.json) |
| `combobox` | `w` 100%；`max-h` 256 px；`p` 8 px / 0 px；`m` 0 px；`min-w` 0 px / 208 px；`py` 2 px / 6 px / 32 px；`px` 12 px / 16 px；`gap` 8 px / 12 px；`rounded` 8 px / 完整圆角 / 16 px；`inset` 0 px；`size` 20 px / 16 px；`mx` -4 px；`my` 4 px；`h` 40 px | [C](https://beui.dev/r/combobox.json) |
| `multi-select` | `w` 100%；`min-h` 44 px；`min-w` 208 px / 0 px / 80 px / 48 px；`gap` 8 px / 6 px / 4 px；`rounded` 22 px / 完整圆角 / 8 px；`px` 10 px / 12 px；`py` 6 px / 2 px / 32 px；`size` 16 px / 20 px / 12 px / 14 px；`h` 28 px；`max-w` 100%；`mr` -4 px；`max-h` 256 px；`p` 8 px / 0 px；`m` 0 px；`inset` 0 px；`mx` -4 px；`my` 4 px | [C](https://beui.dev/r/multi-select.json) |
| `checkbox` | `gap` 12 px / 2 px；`h` 20 px；`w` 20 px；`rounded` 6 px；`min-w` 0 px | [C](https://beui.dev/r/checkbox.json) |
| `radio` | `gap` 12 px / 2 px；`h` 20 px；`w` 20 px；`rounded` 完整圆角；`inset` 4 px；`min-w` 0 px | [C](https://beui.dev/r/radio.json) |
| `bottom-sheet` | `inset` 0 px；`bottom` 0 px；`left` 0 px；`right` 0 px；`max-w` 672 px；`rounded-t` 16 px；`px` 16 px；`pb` 8 px / 24 px；`pt` 12 px；`py` 4 px；`h` 6 px；`w` 40 px / 100%；`rounded` 完整圆角；`mt` 8 px / 2 px | [C](https://beui.dev/r/bottom-sheet.json) |
| `pull-to-refresh` | `h` 36 px / 100% / 68 px / 16 px；`w` 36 px / 100%；`inset-x` 0 px；`top` 0 px；`gap` 2 px；`min-w` 96 px；`min-h` 100% | [C](https://beui.dev/r/pull-to-refresh.json) |
| `shared-layout-bg` | `inset-y` 0 px；`h` 100%；`w` 100%；`rounded` 16 px | [C](https://beui.dev/r/shared-layout-bg.json) |
| `bounce-sidebar` | `gap` 6 px / 8 px；`pl` 24 px；`inset` 0 px；`top` 0 px；`left` 12 px；`h` 6 px；`w` 6 px / 100%；`rounded` 完整圆角 / 8 px；`min-h` 36 px；`px` 8 px | [C](https://beui.dev/r/bounce-sidebar.json) |
| `animated-sidebar` | `min-h` 100svh / 0 px / 36 px / 32 px；`w` 100% / 16 px；`min-w` 0 px；`top` 0 px；`h` 100svh / 28 px / 36 px / 100dvh；`m` 8 px；`rounded` 16 px / 完整圆角；`size` 40 px / 20 px / 16 px / 14 px / 4 px / 0 px；`inset-y` 0 px；`gap` 8 px / 2 px / 10 px；`p` 12 px；`px` 8 px / 4 px / 12 px；`py` 8 px / 6 px；`mb` 4 px；`mt` 4 px；`ml` 20 px；`pl` 12 px；`inset` 0 px；`left` 0 px；`max-w` 88vw；`right` 0 px | [C](https://beui.dev/r/animated-sidebar.json) |
| `file-tree` | `size` 16 px / 14 px；`inset` 0 px；`rounded` 完整圆角；`top` 0 px；`h` 36 px；`min-w` 0 px；`w` 100%；`gap` 8 px；`pr` 12 px；`bottom` 0 px | [C](https://beui.dev/r/file-tree.json) |
| `preview-rail` | `rounded` 16 px；`p` 16 px；`mt` 4 px；`w` 100% / fit-content / 48 px / 2 px / 24 px / 288 px；`min-h` 256 px / 320 px / 0 px；`h` 48 px / 2 px / 24 px / 20 px；`max-w` 100% / 384 px；`inset-y` 0 px；`right` 64 px / 16 px；`left` 16 px / 64 px；`bottom` 48 px；`min-w` 0 px | [C](https://beui.dev/r/preview-rail.json) |
| `dock` | `gap` 6 px；`rounded` 完整圆角；`px` 8 px；`py` 4 px；`inset` 2 px；`p` 0 px；`mx` 4 px；`h` 24 px | [C](https://beui.dev/r/dock.json) |
| `tooltip` | `left` 0 px；`top` 0 px；`w` max-content；`width` 0 px；`height` 0 px；`padding` 8 px / 10 px | [C](https://beui.dev/r/tooltip.json) |
| `context-menu` | `min-w` 224 px；`rounded` 16 px；`p` 8 px；`gap` 10 px；`pl` 36 px / 16 px；`h` 16 px / 14 px；`w` 16 px / 14 px；`px` 12 px；`pb` 4 px；`pt` 6 px；`mx` -8 px；`my` 4 px；`width` 0 px；`height` 0 px | [C](https://beui.dev/r/context-menu.json) |
| `popover` | `left` 0 px；`top` 0 px；`size` 0 px；`inset` 0 px；`w` max-content；`p` 16 px | [C](https://beui.dev/r/popover.json) |
| `popover-morph` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/popover-morph.json) |
| `morphing-modal` | `inset` 0 px / 16 px；`pb` 16 px；`w` 100%；`max-w` 384 px；`rounded` 16 px；`p` 20 px | [C](https://beui.dev/r/morphing-modal.json) |
| `center-morph-modal` | `inset` 0 px / 16 px；`h` 100% / 32 px / 16 px；`w` 100% / 32 px / 16 px；`py` 32 px；`max-w` 416 px；`rounded` 16 px / 完整圆角；`right` 16 px；`top` 16 px | [C](https://beui.dev/r/center-morph-modal.json) |
| `text-scramble` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/text-scramble.json) |
| `chromatic-text-reveal` | `top` 0 px | [C](https://beui.dev/r/chromatic-text-reveal.json) |
| `text-reveal` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/text-reveal.json) |
| `text-shimmer` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/text-shimmer.json) |
| `text-cascade` | `h` 32 px / 40 px / 48 px / 16 px；`gap` 6 px / 8 px / 10 px；`rounded` 完整圆角；`px` 12 px / 16 px / 20 px；`w` 40 px / 16 px；`max-w` 100%；`left` 0 px；`min-w` 0 px；`borderRadius` 9999 px | [C](https://beui.dev/r/text-cascade.json) |
| `digit-swap` | `inset` 0 px | [C](https://beui.dev/r/digit-swap.json) |
| `number-ticker` | `inset-x` 0 px；`top` 0 px | [C](https://beui.dev/r/number-ticker.json) |
| `animated-number` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/animated-number.json) |
| `animated-badge` | `h` 24 px / 32 px / 12 px / 14 px；`gap` 6 px / 8 px；`px` 8 px / 12 px；`w` 12 px / 14 px；`rounded` 完整圆角；`inset` 0 px | [C](https://beui.dev/r/animated-badge.json) |
| `action-swap-cascade` | `h` 32 px / 40 px / 48 px / 16 px；`gap` 6 px / 8 px / 10 px；`rounded` 完整圆角；`px` 12 px / 16 px / 20 px；`w` 40 px / 16 px；`max-w` 100%；`left` 0 px；`min-w` 0 px；`borderRadius` 9999 px | [C](https://beui.dev/r/action-swap-cascade.json) |
| `action-swap-blur` | `h` 32 px / 40 px / 48 px / 16 px；`gap` 6 px / 8 px / 10 px；`rounded` 完整圆角；`px` 12 px / 16 px / 20 px；`w` 40 px / 16 px；`max-w` 100%；`left` 0 px；`min-w` 0 px；`borderRadius` 9999 px | [C](https://beui.dev/r/action-swap-blur.json) |
| `action-swap-roll` | `h` 32 px / 40 px / 48 px / 16 px；`gap` 6 px / 8 px / 10 px；`rounded` 完整圆角；`px` 12 px / 16 px / 20 px；`w` 40 px / 16 px；`max-w` 100%；`left` 0 px；`min-w` 0 px；`borderRadius` 9999 px | [C](https://beui.dev/r/action-swap-roll.json) |
| `animated-toast-stack` | `w` 352 px / max-content / 14 px / 28 px；`max-w` calc(100vw-32 px) / 240 px；`left` 16 px；`top` 16 px；`right` 16 px；`bottom` 24 px；`min-w` 0 px；`h` 14 px / 28 px / 20 px；`rounded` 完整圆角；`mt` 2 px / 8 px；`px` 6 px / 12 px；`min-h` 40 px；`gap` 8 px / 12 px / 6 px；`py` 6 px；`pr` 12 px；`pl` 6 px；`p` 12 px | [C](https://beui.dev/r/animated-toast-stack.json) |
| `theme-toggle` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/theme-toggle.json) |
| `wave-reveal` | `inset` 0 px；`p` 1.5 px；`size` 112 px / 0 px；`rounded` 完整圆角 | [C](https://beui.dev/r/wave-reveal.json) |
| `qr-code` | `max-w` 100%；`rounded` 16 px | [C](https://beui.dev/r/qr-code.json) |
| `bouncy-accordion` | `min-h` 54 px；`w` 100% / 28 px / 24 px / 16 px；`gap` 16 px；`px` 20 px；`rounded` 14 px；`h` 28 px / 24 px / 16 px；`min-w` 0 px；`pb` 20 px | [C](https://beui.dev/r/bouncy-accordion.json) |
| `drawer` | `inset` 0 px；`h` 100%；`w` 100% / 320 px；`inset-y` 0 px；`max-w` 85vw；`right` 0 px；`rounded-l` 16 px；`left` 0 px；`rounded-r` 16 px | [C](https://beui.dev/r/drawer.json) |
| `smooth-scroll` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/smooth-scroll.json) |
| `scroll-progress` | `left` 0 px；`right` 0 px；`top` 0 px；`bottom` 0 px；`height` 2 px | [C](https://beui.dev/r/scroll-progress.json) |
| `parallax` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/parallax.json) |
| `scroll-to` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/scroll-to.json) |
| `scroll-reveal` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/scroll-reveal.json) |
| `range-slider-inline` | `h` 40 px / 24 px；`w` 100% / 4 px；`rounded` 8 px / 完整圆角；`inset-x` 2 px；`inset-y` 0 px；`inset` 0 px；`left` 20 px / 0 px；`max-w` 40%；`right` 20 px；`size` 4 px；`top` 8 px / 0 px；`bottom` 0 px；`width` 292 px；`labelWidth` 22 px | [C](https://beui.dev/r/range-slider-inline.json) |
| `range-slider` | `h` 40 px / 24 px；`w` 100% / 4 px；`rounded` 8 px / 完整圆角；`inset-x` 2 px / 10 px；`inset-y` 0 px；`inset` 0 px；`size` 4 px；`left` 0 px | [C](https://beui.dev/r/range-slider.json) |
| `range-slider-fluid` | `h` 48 px；`w` 100%；`rounded` 完整圆角；`inset` 0 px；`px` 20 px | [C](https://beui.dev/r/range-slider-fluid.json) |
| `range-slider-wave` | `h` 80 px / 56 px；`w` 100%；`gap` 4 px；`rounded` 完整圆角 / 16 px；`inset` 0 px | [C](https://beui.dev/r/range-slider-wave.json) |
| `range-slider-bubble` | `h` 80 px / 8 px；`w` 100%；`px` 20 px / 12 px；`pb` 20 px；`rounded` 完整圆角 / 3 px；`inset-y` 0 px / -20 px；`left` 0 px；`size` 20 px / 10 px；`bottom` 24 px / -4 px；`py` 4 px；`inset-x` 0 px | [C](https://beui.dev/r/range-slider-bubble.json) |
| `range-slider-ruler` | `w` 100% / 3 px；`rounded` 16 px / 完整圆角；`gap` 4 px；`pt` 4 px；`pb` 12 px / 18 px；`h` 48 px / 28 px / 14 px / 36 px；`inset-y` 0 px；`bottom` 0 px / 20 px；`gap` 14 px | [C](https://beui.dev/r/range-slider-ruler.json) |
| `wheel-picker` | `rounded` 16 px / 6 px；`inset-x` 0 px；`h` 100% / 0 px；`w` 100%；`m` 0 px；`p` 0 px；`itemHeight` 36 px | [C](https://beui.dev/r/wheel-picker.json) |
| `table` | `w` 100% / max-content / 8 px / 12 px / 40 px / 24 px / 14 px / 6 px；`p` 40 px / 0 px / 8 px；`px` 16 px / 8 px / 12 px；`mx` -8 px；`min-w` 0 px；`rounded` 6 px / 完整圆角 / 16 px；`py` 4 px / 6 px；`h` 24 px / 12 px / 8 px / 100% / 14 px；`top` 0 px；`size` 24 px；`gap` 4 px / 10 px；`right` 0 px；`rowHeight` 48 px；`height` 440 px | [C](https://beui.dev/r/table.json) |
| `table-editable` | `w` 100% / max-content / 8 px / 12 px / 40 px / 24 px / 14 px / 6 px；`p` 40 px / 0 px / 8 px；`px` 16 px / 8 px / 12 px；`mx` -8 px；`min-w` 0 px；`rounded` 6 px / 完整圆角 / 16 px；`py` 4 px / 6 px；`h` 24 px / 12 px / 8 px / 100% / 14 px；`top` 0 px；`size` 24 px；`gap` 4 px / 10 px；`right` 0 px；`rowHeight` 48 px；`height` 440 px | [C](https://beui.dev/r/table-editable.json) |
| `table-async` | `w` 100% / max-content / 8 px / 12 px / 40 px / 24 px / 14 px / 6 px；`p` 40 px / 0 px / 8 px；`px` 16 px / 8 px / 12 px；`mx` -8 px；`min-w` 0 px；`rounded` 6 px / 完整圆角 / 16 px；`py` 4 px / 6 px；`h` 24 px / 12 px / 8 px / 100% / 14 px；`top` 0 px；`size` 24 px；`gap` 4 px / 10 px；`right` 0 px；`rowHeight` 48 px；`height` 440 px | [C](https://beui.dev/r/table-async.json) |
| `shader-background` | `h` 100%；`w` 100% | [C](https://beui.dev/r/shader-background.json) |
| `cylinder-carousel` | `w` 100% | [C](https://beui.dev/r/cylinder-carousel.json) |
| `loader` | `rounded` 完整圆角；`inset` 0 px；`w` 100%；`h` 100% | [C](https://beui.dev/r/loader.json) |

#### 图表

| 条目 | 声明的尺寸档位 | 来源 |
| --- | --- | --- |
| `line-chart` | `w` 100% / max-content；`min-w` 0 px；`space-y` 12 px；`h` 100% / 20 px；`inset` 0 px；`rounded` 4 px / 完整圆角；`mt` 8 px；`top` 2 px / 0 px；`left` 0 px；`px` 8 px；`py` 2 px / 8 px；`width` 0 px / 224 px；`height` 0 px / 288 px / 96 px | [C](https://beui.dev/r/line-chart.json) |
| `bar-chart` | `w` 100%；`min-w` 0 px；`space-y` 12 px；`h` 100% / 16 px；`inset` 0 px；`top` 0 px；`left` 0 px；`pr` 12 px；`rounded` 4 px；`mt` 8 px；`px` 2 px；`max-w` 256 px；`labelWidth` 96 px | [C](https://beui.dev/r/bar-chart.json) |
| `sparkline` | `w` 100%；`min-w` 0 px；`gap` 8 px；`inset` 0 px；`rounded` 4 px / 完整圆角；`px` 8 px；`py` 2 px；`height` 32 px | [C](https://beui.dev/r/sparkline.json) |
| `sankey-chart` | `w` 100%；`min-w` 0 px / 512 px；`m` -8 px；`p` 8 px；`h` 320 px / 100%；`inset` 0 px；`rounded` 4 px / 完整圆角；`max-w` 256 px；`gap` 6 px / 8 px / 2 px / 12 px；`size` 8 px；`width` 640 px；`height` 320 px | [C](https://beui.dev/r/sankey-chart.json) |
| `treemap` | `min-w` 0 px；`w` 100%；`space-y` 16 px；`gap-x` 20 px；`gap-y` 8 px；`gap` 6 px / 8 px；`size` 6 px；`rounded` 完整圆角 / 8 px；`h` 320 px / 100%；`max-w` 256 px；`inset-x` 8 px；`top` 8 px；`sm:inset-x` 12 px；`sm:top` 12 px；`mt` 4 px；`inset` 0 px；`width` 1000 px；`height` 625 px；`borderRadius` 8 px | [C](https://beui.dev/r/treemap.json) |
| `candlestick-chart` | `w` 100%；`gap` 12 px / 4 px；`gap-x` 12 px；`gap-y` 4 px；`rounded` 12 px / 完整圆角 / 6 px；`inset` 0 px；`right` 0 px；`pr` 4 px；`top` 0 px；`px` 8 px / 6 px；`py` 2 px；`height` 320 px | [C](https://beui.dev/r/candlestick-chart.json) |
| `donut-chart` | `w` 100%；`gap` 24 px / 6 px / 12 px；`max-w` 56% / 256 px；`mt` 4 px / 2 px / 8 px；`h` 16 px / 4 px / 100%；`size` 8 px / 10 px；`rounded` 完整圆角 / 12 px；`space-y` 4 px；`px` 12 px；`py` 8 px；`min-w` 0 px；`ml` 8 px / 22 px；`pl` 22 px；`inset` 0 px；`gap` 3 px | [C](https://beui.dev/r/donut-chart.json) |
| `volume-profile` | `min-w` 0 px；`w` 100%；`space-y` 20 px / 6 px；`py` 48 px；`pb` 24 px；`h` 320 px / 100%；`gap` 12 px / 6 px / 4 px；`right` 0 px；`rounded` 4 px / 完整圆角；`inset` 0 px；`inset-y` 0 px；`inset-x` 0 px；`rounded-r` 4 px；`px` 6 px；`m` 0 px；`mt` 8 px；`grid-cols` 2 列；`gap-x` 16 px；`gap-y` 16 px；`pt` 16 px；`sm:grid-cols` 3 列；`size` 6 px；`max-w` 256 px | [C](https://beui.dev/r/volume-profile.json) |
| `status-bar` | `min-w` 0 px；`w` 100% / 6 px；`space-y` 12 px / 6 px；`gap-x` 16 px；`gap-y` 8 px；`gap` 6 px / 2 px / 16 px / 4 px / 8 px；`h` 12 px / 44 px / 100% / 32 px；`rounded` 完整圆角 / 6 px；`py` 16 px；`sm:gap` 4 px；`inset` 0 px / -2 px；`m` 0 px；`max-w` 256 px；`size` 6 px | [C](https://beui.dev/r/status-bar.json) |
| `composition-chart` | `w` 100% / 4 px / 288 px / 48 px；`space-y` 16 px / 12 px；`gap` 16 px / 10 px / 2 px / 8 px；`min-w` 0 px；`grid-cols` 2 列；`gap-x` 16 px；`gap-y` 4 px；`min-h` 48 px / 256 px；`rounded` 6 px / 完整圆角；`px` 8 px；`py` 6 px；`h` 24 px / 256 px / 100%；`sm:h` 320 px；`inset` 0 px；`max-w` calc(100vw-16 px) / 100% / 112 px；`mb` 8 px；`size` 6 px | [C](https://beui.dev/r/composition-chart.json) |
| `funnel-chart` | `w` 100%；`space-y` 24 px / 20 px；`py` 64 px / 4 px；`inset` 0 px；`h` 100%；`min-h` 0 px；`min-w` 0 px；`gap` 6 px / 8 px / 12 px；`rounded` 完整圆角；`px` 8 px；`gap-x` 24 px；`gap-y` 12 px；`size` 8 px；`pt` 16 px | [C](https://beui.dev/r/funnel-chart.json) |
| `liquidity-heatmap` | `w` 100% / 64 px / 20 px；`space-y` 16 px；`py` 64 px；`p` 0 px；`h` 24 px / 100% / 8 px；`rounded` 2 px / 1 px；`inset` 0 px；`right` 72 px；`top` 0 px；`bottom` 0 px；`mt` 12 px；`gap` 4 px / 12 px / 8 px / 2 px | [C](https://beui.dev/r/liquidity-heatmap.json) |
| `bump-chart` | `w` 100%；`space-y` 20 px；`grid-cols` 2 列；`gap-x` 20 px；`gap-y` 4 px；`sm:grid-cols` 3 列；`min-w` 0 px / 20 px / 156 px；`gap` 8 px / 16 px；`rounded` 完整圆角 / 8 px；`px` 12 px；`py` 10 px / 64 px；`size` 8 px / 28 px / 20 px；`inset` 0 px；`mt` 8 px / 4 px；`width` 560 px；`rowHeight` 44 px | [C](https://beui.dev/r/bump-chart.json) |
| `order-book` | `w` 100%；`max-w` 560 px；`rounded` 16 px / 完整圆角 / 4 px；`grid-cols` 3 列；`py` 12 px / 24 px / 8 px / 0 px；`px` 16 px；`my` 4 px；`gap-x` 16 px；`gap-y` 4 px；`space-y` 8 px；`pb` 12 px；`pt` 12 px；`h` 4 px / 32 px；`inset` 0 px；`min-h` 40 px；`left` 4 px | [C](https://beui.dev/r/order-book.json) |
| `heat-calendar` | `w` fit-content / 100%；`max-w` 100%；`inset` -2 px / 2 px / 0 px；`rounded` 5 px / 4 px / 3 px；`mt` 12 px；`gap` 12 px / 4 px / 6 px；`mr` 2 px；`size` 12 px；`ml` 2 px | [C](https://beui.dev/r/heat-calendar.json) |
| `returns-calendar` | `w` 480 px / 100%；`max-w` 100%；`gap` 4 px / 6 px；`pb` 4 px；`pr` 6 px；`inset` -2 px / 2 px / 0 px；`rounded` 5 px / 4 px | [C](https://beui.dev/r/returns-calendar.json) |
| `price-target-fan` | `w` 520 px / 100% / 148 px；`max-w` 100%；`mb` 4 px；`px` 4 px；`gap` 8 px / 4 px / 12 px；`mt` 6 px；`pt` 6 px | [C](https://beui.dev/r/price-target-fan.json) |

#### 游戏演示

| 条目 | 声明的尺寸档位 | 来源 |
| --- | --- | --- |
| `crash` | `w` 100% / 128 px；`max-w` 448 px / 272 px；`gap` 12 px / 8 px / 4 px / 16 px / 6 px；`rounded` 24 px / 12 px / 16 px / 完整圆角；`p` 12 px / 16 px；`h` 32 px / 40 px / 3 px / 24 px；`pl` 4 px / 8 px；`size` 14 px；`min-w` 0 px；`top` 16 px；`left` 16 px；`mt` 4 px / 8 px；`inset` 0 px；`rounded-t` 16 px；`px` 20 px；`mx` 16 px；`pt` 16 px；`pb` 20 px；`inset-x` 0 px；`bottom` 0 px；`pr` 10 px；`width` 88 px；`height` 48 px | [C](https://beui.dev/r/crash.json) |
| `crash-balloon` | `w` 100% | [C](https://beui.dev/r/crash-balloon.json) |
| `crash-tower` | `inset` 0 px；`inset-x` 0 px；`bottom` 0 px / 2 px；`top` 8 px / 0 px；`left` 72% / 0 px；`h` 8 px / 10 px；`w` 112 px / 14 px；`rounded` 3 px / 4 px；`ml` 24 px / 8 px / 2 px；`right` 12 px / 0 px | [C](https://beui.dev/r/crash-tower.json) |
| `mines` | `w` 100% / 40 px；`max-w` 448 px / 272 px；`gap` 16 px / 12 px / 6 px / 8 px / 4 px；`size` 16 px / 45% / 14 px；`rounded` 24 px / 12 px / 2 px / 16 px；`p` 12 px / 0 px / 16 px；`m` 0 px；`min-w` 0 px / 20 px；`inset` 0 px；`top` 6 px；`left` 8 px；`min-h` 20 px；`px` 0 px / 20 px；`rounded-t` 16 px；`mx` 16 px；`pt` 16 px；`pb` 20 px | [C](https://beui.dev/r/mines.json) |
| `plinko` | `w` 100% / 40 px；`gap` 16 px / 8 px；`px` 0 px；`size` 16 px | [C](https://beui.dev/r/plinko.json) |
| `slide-game` | `w` 100% / 20 px / 36 px；`max-w` 768 px；`gap` 12 px / 6 px / 2 px / 8 px；`rounded` 24 px / 完整圆角 / 12 px；`p` 12 px；`grid-cols` 2 列；`min-w` 0 px；`h` 40 px / 32 px / 48 px / 4 px；`pr` 4 px / 2 px；`pl` 12 px / 4 px；`px` 10 px / 12 px；`py` 10 px；`size` 14 px；`inset` 0 px；`inset-y` 0 px；`ml` 2 px；`bottom` 10 px / 0 px；`top` 0 px | [C](https://beui.dev/r/slide-game.json) |

#### 微交互

| 条目 | 声明的尺寸档位 | 来源 |
| --- | --- | --- |
| `like-button` | `size` 4 px / 3 px / 16 px；`h` 32 px；`gap` 6 px；`rounded` 完整圆角；`px` 10 px；`inset` 0 px | [C](https://beui.dev/r/like-button.json) |
| `bookmark-button` | `h` 32 px；`rounded` 完整圆角；`px` 8 px / 6 px；`size` 16 px | [C](https://beui.dev/r/bookmark-button.json) |
| `upvote-button` | `top` -4 px；`min-w` 48 px；`gap` 2 px / 6 px；`rounded` 16 px / 完整圆角；`px` 10 px；`py` 8 px；`h` 36 px；`pr` 14 px；`pl` 10 px；`inset` 0 px；`size` 18 px | [C](https://beui.dev/r/upvote-button.json) |
| `copy-button` | `h` 32 px；`rounded` 完整圆角；`px` 8 px / 6 px；`size` 16 px；`inset` 0 px | [C](https://beui.dev/r/copy-button.json) |
| `text-morph` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/text-morph.json) |
| `follow-button` | `h` 32 px；`rounded` 完整圆角；`px` 8 px；`size` 16 px；`inset` 0 px | [C](https://beui.dev/r/follow-button.json) |
| `star-rating` | `rounded` 完整圆角；`p` 2 px；`inset` 0 px；`size` 4 px / 3 px | [C](https://beui.dev/r/star-rating.json) |
| `add-to-cart` | `size` 32 px / 16 px；`rounded` 完整圆角；`h` 40 px；`gap` 4 px / 8 px；`px` 4 px / 20 px；`inset` 0 px；`min-w` 32 px | [C](https://beui.dev/r/add-to-cart.json) |
| `delete-button` | `size` 28 px / 36 px / 16 px；`rounded` 完整圆角；`h` 36 px；`gap` 4 px / 6 px；`px` 4 px；`pr` 14 px；`pl` 12 px | [C](https://beui.dev/r/delete-button.json) |
| `download-button` | `gap` 8 px / 4 px；`size` 16 px / 20 px；`h` 40 px；`rounded` 完整圆角；`inset` 0 px；`inset-y` 0 px；`left` -16 px；`right` -16 px / 0 px；`w` 40 px | [C](https://beui.dev/r/download-button.json) |
| `send-button` | `h` 36 px；`rounded` 完整圆角；`pr` 10 px；`pl` 12 px；`size` 16 px / 40 px / 3 px；`inset` 0 px；`gap` 2 px；`px` 6 px | [C](https://beui.dev/r/send-button.json) |
| `refresh-button` | `h` 36 px；`rounded` 完整圆角；`pr` 10 px；`pl` 12 px；`size` 16 px；`inset` 0 px；`px` 6 px | [C](https://beui.dev/r/refresh-button.json) |
| `message-status` | `size` 20 px；`h` 20 px；`top` 0 px；`left` 0 px；`gap` 6 px | [C](https://beui.dev/r/message-status.json) |
| `notification-bell` | `size` 40 px / 20 px；`rounded` 完整圆角；`top` -2 px；`right` -2 px；`h` 18 px；`min-w` 18 px；`px` 4 px | [C](https://beui.dev/r/notification-bell.json) |
| `reaction-picker` | `size` 20 px / 4 px / 3 px / 36 px；`h` 36 px；`gap` 6 px / 2 px；`rounded` 完整圆角；`pr` 14 px；`pl` 10 px；`inset` 0 px；`left` 0 px / 4 px；`mb` 8 px / 10 px；`p` 4 px；`top` 4 px / 0 px；`px` 8 px；`py` 2 px | [C](https://beui.dev/r/reaction-picker.json) |
| `share-button` | `mr` 8 px；`ml` 8 px / -20 px；`mb` 8 px；`size` 16 px / 40 px；`mt` -20 px；`rounded` 完整圆角；`px` 8 px；`py` 2 px | [C](https://beui.dev/r/share-button.json) |
| `mute-toggle` | `size` 40 px / 20 px；`rounded` 完整圆角 | [C](https://beui.dev/r/mute-toggle.json) |
| `lock-toggle` | `h` 36 px；`rounded` 完整圆角；`pr` 8 px；`pl` 10 px；`w` 36 px；`size` 16 px；`px` 6 px | [C](https://beui.dev/r/lock-toggle.json) |
| `poll-vote` | `size` 16 px / 10 px；`rounded` 完整圆角；`w` 100%；`max-w` 320 px；`min-w` 0 px；`gap` 8 px / 12 px / 10 px；`h` 40 px；`px` 12 px / 4 px；`inset` 0 px | [C](https://beui.dev/r/poll-vote.json) |
| `status-icon` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/status-icon.json) |
| `confetti` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/confetti.json) |
| `click-burst` | `inset` 0 px；`rounded` 完整圆角 | [C](https://beui.dev/r/click-burst.json) |
| `clap-button` | `size` 14 px / 16 px / 0 px / 8 px；`h` 36 px / 5 px / 28 px；`gap` 6 px；`rounded` 完整圆角 / 2 px；`pr` 14 px；`pl` 12 px；`inset` 0 px；`top` 0 px / 2 px；`left` 0 px / -4 px；`w` 1.5 px；`right` -4 px；`mb` 8 px；`px` 10 px；`bottom` 3 px | [C](https://beui.dev/r/clap-button.json) |
| `password-reveal` | `w` 100%；`h` 36 px；`rounded` 完整圆角；`pr` 40 px；`pl` 14 px；`inset-y` 0 px；`right` 4 px；`size` 28 px / 18 px；`inset` 0 px | [C](https://beui.dev/r/password-reveal.json) |
| `task-check` | `max-w` 100%；`min-w` 0 px；`gap` 12 px；`size` 20 px / 14 px；`rounded` 完整圆角；`inset` -2 px；`inset-x` 0 px；`h` 6 px；`w` 100% | [C](https://beui.dev/r/task-check.json) |
| `resend-button` | `h` 40 px；`gap` 8 px；`rounded` 完整圆角；`px` 16 px；`size` 16 px；`inset` 0 px；`width` 0 px | [C](https://beui.dev/r/resend-button.json) |
| `pin-button` | `h` 32 px / 4 px；`rounded` 完整圆角；`pr` 8 px；`pl` 10 px；`w` 32 px / 10 px；`size` 16 px / 6 px；`top` 94% / 92%；`inset` 0 px；`px` 6 px | [C](https://beui.dev/r/pin-button.json) |
| `back-to-top` | `size` 40 px / 16 px；`rounded` 完整圆角；`inset` 0 px / 3 px | [C](https://beui.dev/r/back-to-top.json) |

#### 音效

| 条目 | 声明的尺寸档位 | 来源 |
| --- | --- | --- |
| `sound-kit` | 音效，无可视布局（U3） | [C](https://beui.dev/r/sound-kit.json) |
| `tap-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/tap-sound.json) |
| `press-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/press-sound.json) |
| `type-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/type-sound.json) |
| `select-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/select-sound.json) |
| `toggle-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/toggle-sound.json) |
| `open-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/open-sound.json) |
| `close-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/close-sound.json) |
| `navigate-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/navigate-sound.json) |
| `success-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/success-sound.json) |
| `error-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/error-sound.json) |
| `warning-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/warning-sound.json) |
| `notify-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/notify-sound.json) |
| `copy-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/copy-sound.json) |
| `delete-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/delete-sound.json) |
| `drop-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/drop-sound.json) |
| `tick-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/tick-sound.json) |
| `bell-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/bell-sound.json) |
| `bubble-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/bubble-sound.json) |
| `burst-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/burst-sound.json) |
| `buzz-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/buzz-sound.json) |
| `camera-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/camera-sound.json) |
| `check-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/check-sound.json) |
| `chime-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/chime-sound.json) |
| `coin-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/coin-sound.json) |
| `collapse-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/collapse-sound.json) |
| `connect-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/connect-sound.json) |
| `disconnect-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/disconnect-sound.json) |
| `dismiss-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/dismiss-sound.json) |
| `dock-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/dock-sound.json) |
| `expand-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/expand-sound.json) |
| `heart-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/heart-sound.json) |
| `lift-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/lift-sound.json) |
| `lock-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/lock-sound.json) |
| `ping-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/ping-sound.json) |
| `pop-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/pop-sound.json) |
| `receive-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/receive-sound.json) |
| `refresh-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/refresh-sound.json) |
| `reveal-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/reveal-sound.json) |
| `send-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/send-sound.json) |
| `shutter-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/shutter-sound.json) |
| `snap-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/snap-sound.json) |
| `star-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/star-sound.json) |
| `swipe-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/swipe-sound.json) |
| `switch-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/switch-sound.json) |
| `timer-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/timer-sound.json) |
| `trash-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/trash-sound.json) |
| `unlock-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/unlock-sound.json) |
| `whisper-sound` | 音效，无可视布局（U3） | [C](https://beui.dev/r/whisper-sound.json) |

#### AI 工作区

| 条目 | 声明的尺寸档位 | 来源 |
| --- | --- | --- |
| `voice-orb` | `w` 256 px；`rounded` 完整圆角；`p` 32 px | [C](https://beui.dev/r/voice-orb.json) |
| `voice-note` | `h` 40 px / 24 px / 100%；`w` 100% / 3 px；`size` 40 px / 16 px / 32 px / 6 px；`rounded` 完整圆角；`inset-y` 0 px；`inset-x` -16 px；`inset` 0 px；`gap` 8 px / 6 px / 2 px；`px` 19 px；`min-w` 0 px | [C](https://beui.dev/r/voice-note.json) |
| `context-meter` | `h` 32 px / 8 px；`gap` 6 px / 8 px；`pr` 12 px；`pl` 8 px；`rounded` 完整圆角；`inset` 0 px；`inset-y` 0 px；`w` 2 px / 288 px / 100%；`bottom` 0 px；`top` 0 px；`left` 0 px；`right` 0 px；`size` 16 px / 28 px / 8 px / 14 px；`max-w` calc(100vw-32 px)；`px` 12 px；`pt` 4 px；`pb` 12 px；`min-w` 0 px；`mt` 8 px / 12 px；`space-y` 6 px | [C](https://beui.dev/r/context-meter.json) |
| `message-bubble` | `w` 100%；`min-w` 36 px；`max-w` 82%；`rounded` 16 px / 0 px / 完整圆角；`px` 14 px / 0 px / 8 px；`py` 10 px / 0 px；`rounded-ee` 6 px；`rounded-es` 6 px；`inset` 0 px；`gap` 6 px / 12 px / 4 px；`mt` 8 px；`h` 28 px；`size` 14 px | [C](https://beui.dev/r/message-bubble.json) |
| `message` | `w` 100% / fit-content；`gap` 8 px / 6 px / 16 px / 4 px；`size` 28 px / 4 px；`rounded` 完整圆角 / 12 px；`min-w` 0 px；`min-h` 20 px；`max-w` 88%；`px` 10 px；`py` 4 px；`h` 20 px | [C](https://beui.dev/r/message.json) |
| `message-scroller` | `h` 100%；`pr` 40 px；`min-h` 0 px；`right` 32 px / 4 px；`left` 12 px；`mr` 4 px；`w` 256 px / 28 px；`max-w` 100%；`inset-y` 12 px；`py` 4 px；`inset-x` 0 px；`bottom` 12 px；`size` 32 px / 16 px；`rounded` 完整圆角 | [C](https://beui.dev/r/message-scroller.json) |
| `prompt-input` | `w` 100% / 288 px / 224 px；`rounded` 24 px / 完整圆角；`p` 8 px；`inset-x` 8 px / 0 px；`top` 0 px；`px` 8 px / 12 px；`mb` 8 px；`max-h` 240 px；`gap` 10 px / 4 px / 6 px；`min-w` 0 px；`pt` 6 px；`mt` 4 px / 2 px；`min-h` 32 px；`h` 32 px；`max-w` 208 px；`size` 16 px / 14 px / 32 px / 12 px / 40 px；`inset` -4 px | [C](https://beui.dev/r/prompt-input.json) |
| `todo-list` | `size` 24 px / 22 px / 16 px / 20 px / 14 px；`mx` 2 px；`w` 100%；`h` 44 px；`gap` 10 px；`rounded` 16 px / 12 px；`px` 14 px / 8 px / 6 px；`min-w` 0 px；`pb` 8 px；`space-y` 0 px；`min-h` 36 px；`py` 4 px / 8 px；`max-w` 100%；`inset-x` 0 px；`maxHeight` 248 px | [C](https://beui.dev/r/todo-list.json) |
| `code-block` | `w` 100%；`rounded` 16 px / 完整圆角；`h` 40 px；`gap` 10 px / 4 px；`px` 12 px；`size` 14 px / 12 px / 28 px；`min-w` 0 px / max-content；`py` 8 px；`m` 0 px；`min-h` 20 px；`grid-cols` 1 列；`pr` 12 px / 16 px；`pl` 4 px / 16 px；`maxHeight` 280 px | [C](https://beui.dev/r/code-block.json) |
| `approval-card` | `mt` 12 px / 6 px / 4 px / 16 px；`gap` 2 px / 6 px / 12 px / 8 px；`min-h` 36 px；`rounded` 8 px / 完整圆角；`px` 6 px / 16 px / 8 px；`py` 4 px / 2 px；`p` 2 px / 16 px；`h` 40 px；`size` 6 px / 20 px / 16 px / 14 px；`w` 100%；`min-w` 0 px | [C](https://beui.dev/r/approval-card.json) |
| `file-diff` | `gap` 2 px / 8 px；`size` 6 px / 16 px / 14 px / 28 px；`rounded` 2 px / 完整圆角 / 12 px；`w` 100%；`min-h` 36 px；`py` 4 px；`min-w` 0 px；`pl` 24 px；`pt` 6 px；`pr` 8 px；`px` 6 px；`top` 6 px；`right` 6 px；`maxHeight` 220 px | [C](https://beui.dev/r/file-diff.json) |
| `tool-result` | `size` 16 px / 12 px / 28 px / 14 px；`rounded` 完整圆角 / 12 px；`w` 100%；`min-h` 36 px；`gap` 8 px / 4 px / 2 px；`py` 4 px；`min-w` 0 px；`pl` 24 px；`pt` 6 px；`p` 12 px；`px` 8 px；`pb` 6 px；`maxHeight` 220 px | [C](https://beui.dev/r/tool-result.json) |
| `streaming-response` | `size` 28 px / 14 px / 12 px；`rounded` 完整圆角 / 16 px；`w` 100%；`mt` 12 px / 8 px；`gap` 2 px / 8 px；`ml` 4 px；`min-h` 28 px；`px` 6 px；`p` 8 px | [C](https://beui.dev/r/streaming-response.json) |
| `image-generation` | `size` 14 px / 4 px / 16 px；`grid-cols` 2 列；`gap` 2 px / 8 px；`rounded` 1 px / 16 px / 完整圆角；`inset` 0 px；`w` 100%；`max-w` 208 px；`top` 8 px；`right` 8 px；`px` 8 px / 12 px；`py` 2 px；`mt` 12 px / 2 px；`min-h` 20 px / 40 px；`width` 0 px；`height` 0 px | [C](https://beui.dev/r/image-generation.json) |
| `tool-approval` | `rounded` 8 px / 16 px / 完整圆角 / 12 px；`px` 10 px / 8 px / 16 px / 12 px；`py` 8 px / 2 px / 12 px / 6 px；`w` 100%；`gap` 12 px / 4 px / 8 px；`p` 16 px / 12 px；`mt` 2 px / 8 px；`size` 32 px / 16 px / 14 px；`min-w` 0 px；`mx` 16 px；`mb` 16 px | [C](https://beui.dev/r/tool-approval.json) |
| `citations` | `mx` 2 px；`min-w` 16 px / 0 px；`rounded` 完整圆角 / 4 px / 8 px；`px` 4 px / 6 px；`py` 2 px / 4 px；`size` 20 px / 16 px / 14 px / 24 px；`space-x` -6 px；`gap-x` 8 px；`gap-y` 2 px；`gap` 6 px / 8 px / 2 px；`w` 100%；`ml` -4 px；`min-h` 32 px；`mt` 4 px | [C](https://beui.dev/r/citations.json) |
| `agent-activity` | `w` 100%；`h` 28 px；`min-w` 0 px；`gap` 6 px / 10 px / 8 px；`rounded` 完整圆角 / 6 px；`size` 14 px / 16 px / 12 px / 6 px / 20 px；`pr` 4 px；`space-y` 2 px；`py` 8 px / 4 px / 2 px；`min-h` 28 px / 32 px；`px` 6 px / 10 px；`mt` 2 px；`inset` 0 px；`pl` 16 px / 32 px；`maxHeight` 208 px | [C](https://beui.dev/r/agent-activity.json) |
| `reasoning-text` | `inset` 0 px；`gap` 8 px；`size` 12 px | [C](https://beui.dev/r/reasoning-text.json) |
| `thinking-shimmer` | 尺寸跟随容器、内容或所用子组件（U2、U4） | [C](https://beui.dev/r/thinking-shimmer.json) |
| `agent-progress` | `gap` 12 px / 2 px；`size` 20 px；`grid-cols` 3 列；`rounded` 1 px | [C](https://beui.dev/r/agent-progress.json) |
| `ai-sidebar` | `min-w` 0 px；`gap` 2 px / 10 px / 24 px / 8 px；`pb` 36 px；`inset-x` 4 px；`bottom` 0 px；`h` 32 px / 28 px；`rounded` 8 px / 12 px / 完整圆角；`size` 16 px / 20 px / 28 px / 14 px；`my` 4 px；`min-h` 36 px；`pr` 12 px；`mx` 4 px；`px` 12 px；`w` 160 px / max-content / 100%；`p` 8 px | [C](https://beui.dev/r/ai-sidebar.json) |
| `chat-app` | `min-h` 0 px；`w` 100%；`rounded` 16 px | [C](https://beui.dev/r/chat-app.json) |

#### 组合区块

| 条目 | 声明的尺寸档位 | 来源 |
| --- | --- | --- |
| `infinite-masonry` | `rounded` 16 px / 完整圆角 / 24 px；`p` 12 px / 16 px；`h` 12 px / 8 px / 100%；`mt` 12 px / 8 px / 4 px；`w` 100%；`min-h` 256 px / 144 px / 40 px；`px` 24 px / 16 px；`size` 32 px / 16 px；`max-w` 320 px；`left` 0 px；`top` 0 px；`gap` 8 px；`py` 16 px；`width` 0 px；`gap` 12 px | [C](https://beui.dev/r/infinite-masonry.json) |
| `notification-stack` | `min-w` 0 px；`gap` 6 px / 12 px / 8 px / 4 px；`py` 16 px / 32 px；`w` 100% / 16 px；`max-w` 352 px；`rounded` 24 px / 16 px / 完整圆角；`px` 20 px / 16 px / 4 px；`h` 16 px / 36 px；`p` 12 px；`mt` 8 px；`inset-x` 0 px；`bottom` 0 px；`inset` 0 px；`pb` 8 px；`min-h` 36 px；`size` 28 px / 16 px | [C](https://beui.dev/r/notification-stack.json) |
| `project-folder` | `inset` 0 px；`inset-x` 24 px / 0 px；`inset-y` 32 px；`w` 100% / 288 px / 0 px / 96 px；`max-w` 976 px / 160 px；`mb` 24 px；`gap` 16 px / 12 px；`mt` 4 px；`size` 40 px / 16 px；`rounded` 完整圆角 / 12 px / 16 px / 8 px；`grid-cols` 2 列；`sm:grid-cols` 3 列；`lg:grid-cols` 5 列；`h` 224 px / 0 px / 160 px / 64 px / 48 px；`top` 0 px；`left` 0 px；`ml` -48 px；`bottom` 0 px；`px` 16 px | [C](https://beui.dev/r/project-folder.json) |
| `card-folder` | `w` 384 px；`max-w` 100%；`inset` 0 px；`rounded` 16 px / 12 px / 完整圆角；`inset-x` 0 px / 5%；`bottom` 0 px；`top` 10% / 0 px；`left` 4.7%；`right` 4.7% / 2.6%；`inset-y` 0 px；`min-w` 0 px；`py` 12 px；`pr` 8 px；`size` 36 px / 16 px / 40 px；`gap` 14 px / 2 px / 16 px；`pt` 4 px | [C](https://beui.dev/r/card-folder.json) |
| `knockout-wheel` | `h` 100%；`w` 100% / max-content；`rounded` 完整圆角 / 16 px；`max-w` 320 px / 100% / 544 px；`min-w` 512 px；`px` 12 px；`py` 4 px | [C](https://beui.dev/r/knockout-wheel.json) |
| `knockout-bracket` | `left` 0 px；`top` 0 px；`rounded-r` 12 px；`h` 20 px / 8 px / 100%；`w` 28 px / 20 px / 6 px / 100%；`rounded` 4 px / 完整圆角 / 16 px；`size` 20 px / 44 px / 36 px；`gap` 12 px / 8 px；`min-w` 0 px；`p` 16 px / 0 px；`mb` 12 px / 8 px；`px` 10 px；`space-y` 10 px；`max-w` 100%；`inset` 0 px；`m` 0 px；`mt` 32 px；`pt` 24 px | [C](https://beui.dev/r/knockout-bracket.json) |
| `availability-scheduler` | `w` 100% / 16 px / 208 px / 32 px；`max-w` 576 px；`h` 16 px / 32 px；`gap` 12 px / 10 px / 4 px / 8 px；`py` 16 px / 4 px / 6 px；`sm:gap` 16 px；`sm:w` 144 px；`sm:pt` 4 px；`min-w` 0 px；`sm:max-w` 132 px；`sm:py` 8 px；`pt` 2 px / 8 px；`p` 8 px；`px` 8 px / 12 px / 4 px；`rounded` 完整圆角；`mt` 4 px；`max-h` 224 px | [C](https://beui.dev/r/availability-scheduler.json) |
| `flight-seat-map` | `w` 6 px / 100%；`rounded` 完整圆角 / 12 px / 10 px / 4 px / 16 px；`top` 0 px / 44% / 6 px / 3 px / 38% / 2 px；`left` 0 px；`size` 7 px / 12 px / 28 px / 14 px；`right` 0 px；`inset-x` 3 px / 2 px / 5 px / 4 px / 0 px / 1 px / 24 px；`inset-y` 0 px / 96 px；`px` 12 px；`py` 8 px / 10 px；`bottom` 3 px / 2 px / 1 px / 0 px / 16 px；`inset` 0 px；`h` 9 px / 56 px；`ml` 12.5 px；`rounded-t` 14 px；`rounded-b` 4 px；`grid-cols` 1 列；`gap` 16 px / 12 px / 4 px / 2 px / 6 px / 10 px；`min-w` 0 px；`pb` 4 px；`gap-x` 12 px；`gap-y` 6 px；`pr` 8 px / 4 px；`pl` 12 px | [C](https://beui.dev/r/flight-seat-map.json) |
| `swap` | `w` 100% / 32 px / 16 px / 36 px / 14 px / 12 px / 28 px；`max-w` 420 px；`rounded` 24 px / 完整圆角 / 16 px；`h` 48 px / 32 px / 16 px / 36 px / 14 px / 40 px / 12 px / 4 px / 28 px；`px` 12 px / 8 px / 14 px / 16 px / 4 px；`gap` 6 px / 8 px / 12 px / 4 px / 2 px / 10 px；`p` 16 px / 14 px；`my` -16 px；`mt` 12 px / 4 px / 8 px；`py` 10 px / 8 px / 2 px / 20 px / 4 px / 32 px；`pb` 12 px / 4 px / 16 px / 8 px / 6 px；`pt` 10 px / 12 px；`min-w` 0 px；`mb` 8 px；`pl` 4 px；`pr` 10 px / 12 px；`grid-cols` 2 列；`gap-x` 16 px；`gap-y` 6 px；`inset` 0 px；`inset-x` 0 px；`bottom` 0 px / -2 px；`max-h` 92%；`rounded-t` 16 px；`right` -2 px；`height` 0 px | [C](https://beui.dev/r/swap.json) |
| `dynamic-island` | `w` max-content；`min-h` 37 px；`min-w` 126 px；`gap` 8 px；`px` 16 px / 24 px；`py` 6 px / 16 px | [C](https://beui.dev/r/dynamic-island.json) |
| `command-palette` | `h` 20 px / 48 px / 100% / 40 px；`min-w` 20 px；`rounded` 6 px / 16 px / 完整圆角 / 8 px；`px` 4 px / 16 px / 8 px / 12 px；`inset` 0 px；`inset-x` 16 px；`bottom` 16 px；`top` 18vh / 0 px；`w` 100%；`max-w` 576 px；`gap` 12 px / 16 px / 6 px；`size` 16 px / 40 px；`left` 0 px；`pb` 4 px；`mx` -8 px；`py` 4 px；`width` 0 px | [C](https://beui.dev/r/command-palette.json) |
| `morphing-search-chips` | `h` 36 px / 40 px / 56 px；`px` 12 px / 8 px；`rounded` 完整圆角；`py` 2 px；`gap` 12 px / 8 px / 6 px / 4 px；`inset` 0 px；`size` 16 px / 28 px / 14 px / 20 px；`min-w` 0 px / 96 px；`pb` 8 px；`pt` 4 px；`w` 100% / fit-content；`max-w` 576 px / 100% / 160 px；`inset-x` 0 px；`mt` 8 px；`mb` 8 px；`top` 0 px；`bottom` 0 px；`p` 8 px；`ps` 16 px / 12 px；`pe` 8 px / 16 px / 4 px；`mx` -6 px；`width` 112 px / 0 px；`height` 40 px / 0 px | [C](https://beui.dev/r/morphing-search-chips.json) |
| `morphing-search` | `left` 0 px；`top` 0 px；`size` 0 px / 16 px / 48 px；`inset` 0 px；`rounded` 16 px / 6 px / 完整圆角；`h` 48 px / 40 px / 28 px；`gap` 10 px；`px` 16 px / 14 px / 8 px / 12 px；`min-w` 0 px / 28 px；`p` 8 px；`w` 100% / 288 px；`py` 10 px / 32 px；`max-w` 100%；`width` 288 px | [C](https://beui.dev/r/morphing-search.json) |
| `expandable-action-bar` | `min-h` 36 px / 44 px；`gap` 4 px / 6 px；`p` 4 px / 6 px；`h` 28 px / 32 px / 14 px / 16 px；`min-w` 28 px / 32 px / 16 px；`px` 6 px / 8 px / 4 px；`w` 14 px / 16 px；`max-w` 100%；`rounded` 完整圆角；`inset` 0 px；`ml` 2 px；`right` 2 px；`top` 2 px | [C](https://beui.dev/r/expandable-action-bar.json) |
| `overflow-actions` | `gap` 4 px / 6 px / 8 px；`p` 4 px / 6 px；`h` 32 px / 36 px / 14 px / 16 px；`min-w` 32 px / 36 px；`px` 12 px / 14 px；`w` 32 px / 36 px / 14 px / 16 px / max-content；`rounded` 完整圆角 | [C](https://beui.dev/r/overflow-actions.json) |
| `expandable-tabs` | `rounded` 26 px / 18 px；`left` 0 px；`top` 0 px；`w` max-content / 100%；`px` 8 px；`pt` 8 px；`right` 0 px；`bottom` 0 px；`gap` 4 px；`p` 8 px；`h` 36 px；`min-w` 32 px / 0 px；`pl` 10 px；`pr` 16 px；`inset` 0 px | [C](https://beui.dev/r/expandable-tabs.json) |
| `morphing-tabs` | `inset-x` 0 px / 4 px；`top` 0 px / 4 px；`h` 108 px / 80 px / 100%；`w` 100%；`min-w` 0 px；`rounded` 32 px / 20 px / 16 px / 完整圆角 / 28 px；`gap` 12 px / 8 px；`md:gap` 16 px；`left` 0 px；`bottom` 8 px / 0 px；`rounded-t` 24 px / 20 px；`px` 12 px；`pb` 8 px；`size` 32 px / 24 px / 14 px；`right` 8 px；`mx` 16 px；`min-h` 256 px | [C](https://beui.dev/r/morphing-tabs.json) |
| `swipe-deck` | `w` 100%；`max-w` 240 px；`inset` 0 px；`rounded` 16 px / 完整圆角；`p` 24 px；`mt` 20 px；`gap` 12 px；`size` 48 px / 20 px / 36 px / 16 px；`top` 16 px；`left` 16 px；`px` 10 px；`py` 2 px；`right` 16 px | [C](https://beui.dev/r/swipe-deck.json) |
| `swipeable-list` | `h` 100% / 36 px / 32 px / 16 px；`w` 36 px / 32 px / 16 px / 100%；`rounded` 完整圆角 / 16 px；`min-w` 0 px；`gap` 12 px / 8 px；`mt` 2 px；`inset` 0 px；`rounded-l` 16 px；`rounded-r` 16 px；`min-h` 72 px；`px` 16 px；`py` 12 px；`right` 12 px；`actionWidth` 56 px | [C](https://beui.dev/r/swipeable-list.json) |
| `attachment-upload` | `w` 100% / 36 px / 3 px / 128 px；`min-h` 208 px / 56 px；`rounded` 24 px / 16 px / 完整圆角 / 12 px / 8 px / 10 px；`p` 8 px / 4 px；`inset` 8 px / 0 px / 16 px；`mb` 12 px；`size` 44 px / 18 px / 16 px / 28 px / 36 px / 32 px / 0 px；`mt` 4 px / 32 px / 12 px；`space-y` 8 px；`gap` 4 px / 12 px / 3 px；`min-w` 0 px；`px` 8 px / 4 px；`py` 4 px；`h` 44 px / 80 px；`left` 0 px；`top` 0 px / -12 px；`sm:inset` 32 px；`max-h` 90vh；`max-w` 90vw；`right` -12 px；`pb` 2 px；`pt` 4 px | [C](https://beui.dev/r/attachment-upload.json) |
| `file-upload` | `h` 16 px / 24 px / 44 px / 20 px / 28 px / 14 px / 6 px / 100% / 64 px / 56 px；`w` 16 px / 24 px / 44 px / 20 px / 28 px / 14 px / 100% / 64 px / 56 px；`rounded` 16 px / 完整圆角；`p` 12 px / 28 px / 20 px；`gap` 12 px / 4 px / 16 px；`min-w` 0 px；`mt` 2 px / 12 px / 4 px；`space-y` 12 px / 8 px；`min-h` 224 px；`max-w` 320 px；`px` 16 px / 14 px；`py` 8 px | [C](https://beui.dev/r/file-upload.json) |
| `prediction-market-card` | `h` 100% / 2 px / 20 px；`w` 100% / 176 px / 96 px / 48 px；`min-w` 0 px / 64 px；`rounded` 24 px / 完整圆角 / 16 px；`gap` 12 px / 6 px / 8 px；`px` 16 px / 8 px / 12 px；`py` 12 px / 8 px；`size` 48 px / 6 px / 32 px / 36 px / 16 px；`mt` 4 px / 8 px；`mx` 8 px / -8 px；`mb` 8 px；`space-y` 4 px；`min-h` 40 px | [C](https://beui.dev/r/prediction-market-card.json) |
| `prediction-market` | `min-w` 0 px；`max-w` 260 px / 400 px；`inset` 0 px；`w` 100% / 20 px；`rounded` 24 px / 完整圆角 / 16 px；`px` 16 px / 0 px / 14 px；`pt` 16 px / 0 px；`gap` 16 px / 20 px / 8 px / 12 px；`p` 0 px / 12 px / 6 px / 16 px；`pb` 12 px / 20 px；`h` 2 px / 20 px / 56 px / 36 px / 48 px；`mb` 12 px / 16 px；`space-y` 16 px；`grid-cols` 2 列；`py` 0 px / 16 px；`min-h` 96 px；`mr` 24 px；`mt` 32 px | [C](https://beui.dev/r/prediction-market.json) |
| `wallet-card` | `w` 100% / 16 px / 8 px / 14 px / 48 px / 20 px / 32 px / 28 px；`max-w` 320 px / 100%；`rounded` 32 px / 完整圆角；`p` 24 px / 8 px；`gap` 8 px / 4 px / 6 px / 10 px；`h` 16 px / 8 px / 100% / 14 px / 28 px / 48 px / 20 px / 32 px / 40 px；`top` 6 px / 0 px；`right` 6 px / -8 px；`mt` 32 px / 8 px；`min-w` 0 px；`left` -8 px；`max-h` 256 px / 224 px；`pr` 8 px；`px` 8 px / 10 px / 16 px；`py` 8 px / 4 px / 32 px / 6 px；`borderRadius` 20 px / 24 px / 16 px | [C](https://beui.dev/r/wallet-card.json) |
| `otp-input` | `gap` 8 px；`m` 0 px；`w` max-content / 100% / 48 px；`p` 0 px；`inset` 0 px；`h` 100% / 56 px / 24 px；`rounded` 完整圆角；`right` 12 px / -28 px | [C](https://beui.dev/r/otp-input.json) |
| `signup-form` | `w` 100%；`max-w` 384 px；`gap` 20 px / 4 px / 8 px / 6 px；`rounded` 24 px / 完整圆角 / 16 px；`p` 24 px；`px` 4 px / 12 px；`h` 4 px / 100%；`py` 8 px | [C](https://beui.dev/r/signup-form.json) |
| `card-dealer` | `inset` 0 px；`rounded` 12 px；`h` 320 px；`w` 100%；`top` 0 px；`left` 0 px；`cardWidth` 84 px；`cardHeight` 120 px | [C](https://beui.dev/r/card-dealer.json) |
| `bloom-menu` | `h` 44 px / 300 px / 16 px / 20 px；`w` 144 px / 16 px / 20 px；`px` 16 px / 12 px；`py` 12 px / 24 px；`rounded` 完整圆角；`grid-cols` 3 列；`gap` 8 px；`borderRadius` 24 px / 22 px | [C](https://beui.dev/r/bloom-menu.json) |
| `feedback-widget` | `bottom` 16 px / 0 px；`left` 16 px / 0 px；`right` 16 px / 0 px；`p` 8 px / 0 px；`h` 48 px / 6 px / 20 px / 12 px；`w` 48 px / 6 px / 20 px / 12 px / 100%；`gap` 6 px / 12 px / 8 px；`rounded` 20 px / 完整圆角；`px` 16 px / 4 px；`py` 24 px / 20 px / 14 px；`mb` 4 px；`mt` 12 px / 4 px / 16 px / 8 px；`min-h` 150 px；`pt` 8 px；`pb` 4 px | [C](https://beui.dev/r/feedback-widget.json) |
| `not-found-glitch` | `inset` 0 px；`gap` 8 px；`max-w` 384 px | [C](https://beui.dev/r/not-found-glitch.json) |
| `not-found-magnetic` | `ml` -8 px；`px` 4 px / 24 px / 16 px；`gap` 8 px / 12 px / 32 px；`max-w` 384 px；`h` 44 px；`rounded` 完整圆角；`min-h` 420 px；`w` 100% | [C](https://beui.dev/r/not-found-magnetic.json) |
| `not-found-spotlight` | `w` 100%；`max-w` 576 px / 384 px；`rounded` 24 px / 完整圆角；`gap` 8 px / 12 px / 32 px；`h` 44 px；`px` 24 px / 16 px；`min-h` 420 px | [C](https://beui.dev/r/not-found-spotlight.json) |
| `not-found-stacked` | `inset` 0 px；`rounded` 24 px；`h` 176 px；`w` 256 px；`gap` 4 px / 8 px；`max-w` 384 px | [C](https://beui.dev/r/not-found-stacked.json) |
| `not-found-terminal` | `w` 100% / 12 px；`max-w` 448 px / 384 px；`rounded` 12 px / 完整圆角；`gap` 6 px / 8 px；`px` 16 px；`py` 12 px；`h` 12 px；`ml` 8 px / 4 px；`space-y` 6 px；`p` 16 px | [C](https://beui.dev/r/not-found-terminal.json) |

## 无法用单一数值表达的项目

| 标记 | 原因与复现方式 |
| --- | --- |
| U1 | 物理弹簧、拖动、滚动、视口入场和数据驱动过程有运行时初值。记录源码给出的物理量、阈值、时序或公式；同一组件在不同位移与速度下可得到不同结算时间。 |
| U2 | 自适应布局依赖文字长度、字体、数据、父容器或画布比例。固定值用 CSS 像素表示，其余保留公式或在两个视口实测。 |
| U3 | 音效由 Web Audio 合成，无可视像素布局。运行时扬声器音量、房间响应与随机变化会改变听感，源码中的频率与标称时长可复查。 |
| U4 | 条目由宿主提供动作、布局、主题或动画，或者实现委托给依赖。源码索引保留可定位的声明；缺少固定输入和渲染场景的值无法用一个参数覆盖。 |
| U5 | 材质的背景混色取决于背景图和采样位置。用第 1 节的颜色、透明度、模糊、饱和度与阴影重建。 |

## 迁移应用方案

| 优先级 | Cookmate 模块 | 采用条目与落地值 |
| --- | --- | --- |
| P0 | 共享颜色、按钮与搜索 | 使用 Button Base 和 Input 的胶囊轮廓。保留暖纸 `#f7f4ec`、浅纸 `#fffcf6`、亚麻 `#efe9dc`、松绿 `#315740`、胭脂 `#804556`、墨蓝 `#385776`。按钮用 CSS press **120 ms EASE_OUT**、缩放 **0.97**；搜索焦点过渡 **200 ms**。共享控件目标桌面 **44 × 44 px**，触屏和小程序 **48 × 48 px**。 [K · 共享样式](../src/components/beui/beui.css) |
| P0 | 首页标签、菜谱分类 | 应用 Tabs。H5 用刚度、阻尼、质量 **245 / 36 / 1.2**，按 **520 ms** 的归一化阶跃响应采样，以 **1%** 位移误差为收尾依据。小程序用 **120 ms** 色彩反馈。标签指示线 **2 px**，目录继续以 **768 px** 切换窄屏分类与宽屏侧栏。 [K · Tabs](../src/components/beui/Tabs.tsx) · [K · 目录](../src/pages/catalog/CatalogView.tsx) |
| P0 | 分类、食材清单、配料及资料弹层，日记与设置编辑器 | 应用 Bottom Sheet。一般表面宽至 **672 px**、上角 **16 px**，常规全幅位移 **500 ms**，减少动态效果用 **180 ms** 淡入淡出。可浏览弹层的把手视觉 **40 × 6 px**、触控区 **48 × 48 px**；下拉位移超过 **120 px**，或超过 **10 px** 锁定后平均速度超过 **600 px/s**，触发关闭。遮罩保留暖墨 `rgb(32 40 31 / 0.36)`，阴影 `0 8px 24px rgb(32 40 31 / 0.10)`。 [K · BottomSheet](../src/components/beui/BottomSheet.tsx) · [K · 弹层样式](../src/components/beui/bottom-sheet.css) |
| P1 | 首页、家、我的、菜谱目录和详情、今天、记录 | 以共享 **4 / 8 / 12 / 16 / 24 px** 间距组织控件和模块。标准卡片 **16 px** 圆角，布局内距采用 **16 / 24 px**。菜谱换菜 **140 ms**，图解换步 **160 ms**，均使用 EASE_OUT。保留现有字号层级、食品和家庭照片、Tabler 图标及页面路由。 [K · 共享样式](../src/components/beui/beui.css) · [K · 菜谱目录](../src/pages/catalog/index.css) · [K · 菜谱详情](../src/package-recipe/pages/detail/index.css) |
| P1 | 日记与购物清单 | 应用 Swipeable List 的露出操作及 Toast 的就地动作反馈。露出区 **72 px**，超出位移乘 **0.28**，上限 **96 px**，收尾 **180 ms EASE_OUT**。保留显式「移除」和「撤销」，撤销有效期 **6,000 ms**。 [K · 左滑参数](../src/components/beui/swipe.ts) · [K · 左滑及撤销样式](../src/components/beui/swipe-row.css) · [K · 撤销计时](../src/components/beui/UndoNotice.tsx) |

验收覆盖真实页面入口和微信双端构建。重点检查输入法提交、筛选状态和滚动锚点、详情直达、触屏拖动与垂直滚动、弹层焦点和软键盘避让、撤销及系统或应用内减少动态效果。部署沿用项目既有构建流程。
