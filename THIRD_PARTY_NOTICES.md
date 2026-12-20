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

## Design reference

页面以 [Material Design 3](https://m3.material.io/) 的公开设计指引为参考，包括 color roles、tonal elevation、shape scale、typography 与 motion。页面未复制 Google 的官方组件库源码。
