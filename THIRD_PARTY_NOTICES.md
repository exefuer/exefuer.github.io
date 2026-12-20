# Third-party notices

本站页面代码中的第三方部分如下。项目名称、介绍、界面截图与 GitHub 头像来自 [exefuer](https://github.com/exefuer) 的公开仓库，不属于第三方开源代码。

## Day-night toggle button

- **作品**：白天黑夜切换按钮 4.0（Day-night-toggle-button）
- **来源**：<https://github.com/Xiumuzaidiao/Day-night-toggle-button>
- **作者**：Xiumuzaidiao
- **许可**：ISC License（原文见 [`assets/vendor/day-night-toggle/LICENSE.txt`](assets/vendor/day-night-toggle/LICENSE.txt)）
- **本项目中的位置**：
  - [`assets/css/day-night-toggle.css`](assets/css/day-night-toggle.css)
  - [`assets/js/day-night-toggle.js`](assets/js/day-night-toggle.js)
  - [`index.html`](index.html) 中 `#theme-toggle` 内的结构

**改动说明**：将原组件从独立演示页嵌入本站顶栏；为全部类名加上 `dn-` 前缀并限定作用域；用 CSS 变量缩放 180em × 70em 的画布以适配顶栏中约 97–112px 宽的按钮；用原生 `<button role="switch">` 替换原 `div` 作为交互宿主；移除组件内的系统主题监听，改由站点统一处理系统偏好与 `localStorage` 持久化；新增初始状态无过渡处理、悬停事件改绑固定宿主以避免滑块自身移动导致的事件抖动、`prefers-reduced-motion` 支持与 `setTheme()` 同步接口。太阳、云朵、星月、主按钮位移及鼠标跟随动画均来自原实现。

## Fonts

以下字体文件为 Google Fonts 提供的 Web 字体子集，遵循 [SIL Open Font License 1.1](https://openfontlicense.org/)：

| 字体 | 使用文件 | 版权声明 | 许可原文 |
| --- | --- | --- | --- |
| Roboto Flex | [`assets/fonts/roboto-flex-latin.woff2`](assets/fonts/roboto-flex-latin.woff2) | Copyright 2017 The Roboto Flex Project Authors | [`assets/fonts/OFL-RobotoFlex.txt`](assets/fonts/OFL-RobotoFlex.txt) |
| Noto Sans SC | [`assets/fonts/noto-sans-sc-subset.woff2`](assets/fonts/noto-sans-sc-subset.woff2) | Copyright 2014–2021 Adobe, with Reserved Font Name “Source” | [`assets/fonts/OFL-NotoSansSC.txt`](assets/fonts/OFL-NotoSansSC.txt) |

Noto Sans SC 文件由 Google Fonts 的 `text=` 接口按本站实际用到的字符生成单文件子集；Roboto Flex 为官方 CSS 的 `latin` 子集（100–1000 可变字重）。

## Miuix Console (Miuix components)

- **项目**：Miuix Console — 基于 Miuix 设计语言的纯 CSS + Vanilla JS Web 组件库
- **来源**：<https://github.com/bmbxwbh/miuix-console>
- **使用版本**：`e7b5807ae7d4e4045b3fd8ec31b0499459476822`
- **许可**：Apache License 2.0（Miuix Console README 的声明；许可原文取自上游 [compose-miuix-ui/miuix](https://github.com/compose-miuix-ui/miuix)，保存于 [`assets/vendor/miuix-console/LICENSE.txt`](assets/vendor/miuix-console/LICENSE.txt)）
- **按需引入的原始文件**：
  - `core/tokens.css`、`core/animations.css`
  - `components/button.css`、`components/card.css`、`components/tag.css`、`components/avatar.css`
  - `utils/ripple.js`
- **在页面中的使用**：Miuix 的 `--mx-*` 设计令牌作为底层配色/圆角/阴影/动效变量；项目卡片、快捷索引卡片使用 `mx-card`，主要操作与下载按钮使用 `mx-btn` + `mx-btn-primary` / `mx-btn-secondary` 与大小修饰类；标签使用 `mx-tag`；头像使用 `mx-avatar-img`；带 `data-ripple` 的按钮接入 Miuix 的涟漪点击反馈。
- **页面级适配**：引入的 Miuix 原始文件未修改。本站 `assets/css/tokens.css` 在原始文件之后加载，用站点字体映射 `--mx-font` / `--mx-mono`，并微调 HyperOS 蓝色主色以保证按钮与链接文字对比度达到 AA；`assets/css/main.css` 补充了页面布局、尺寸和几处组件扩展。细节见 [`assets/vendor/miuix-console/NOTICE.md`](assets/vendor/miuix-console/NOTICE.md)。
- **设计谱系**：Miuix Console 是社区对 [compose-miuix-ui/miuix](https://github.com/compose-miuix-ui/miuix)（Miuix / HyperOS 风格 Compose Multiplatform 组件库）的 Web 移植；本项目不是小米官方页面。
