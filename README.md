# exefuer.github.io

**把想法，装进小屏幕。**

[![exefuer 小屏工坊首页预览](assets/images/og-cover.png)](https://exefuer.github.io/)

[在线访问](https://exefuer.github.io/) · [GitHub 主页](https://github.com/exefuer)

这是 exefuer 的项目入口页。页面基于 [Miuix Console](https://github.com/bmbxwbh/miuix-console) 的 HyperOS 风格组件与设计令牌，结合本站自己的布局与项目展示，把四件围绕 Wear OS 与 Web 的作品集中在一个地方，并为每件作品提供清晰的直达入口。

## 从这里出发

| 作品 | 一句话 | 直达 |
| --- | --- | --- |
| **Lunch 表盘工坊** | 在浏览器里拖拽设计 Lunch 表盘，并导出 PNG 或 Android 工程。 | [在线体验](https://exefuer.github.io/Lunch-WatchFace-Maker/) · [GitHub](https://github.com/exefuer/Lunch-WatchFace-Maker) |
| **腕启 WristLauncher** | 面向小米手表 5 等 Wear OS 设备的启动器，包含表盘、应用列表、控制中心与第三方小组件。 | [GitHub](https://github.com/exefuer/WristLauncher) · [下载 v2.0](https://github.com/exefuer/WristLauncher/releases/tag/2.0) |
| **腕上小纸条 CE** | 支持 TXT 与 EPUB 的 Wear OS 本地电子书阅读器。 | [GitHub](https://github.com/exefuer/WristBookReader-CE) · [下载 APK](https://github.com/exefuer/WristBookReader-CE/releases/tag/KitKat) |
| **TENG 计算器** | 把科学计算、函数绘图、方程求解与化学工具装进 Wear OS 圆屏。原作者：[lliiaannggyu](https://github.com/lliiaannggyu)。 | [GitHub](https://github.com/exefuer/TENG-Calculator) |

## 页面特性

- **Miuix 组件与设计令牌**：按需引入 Miuix Console 的 `tokens`、`button`、`card`、`tag`、`avatar` 组件样式和 `ripple` 点击反馈（位于 `assets/vendor/miuix-console/`）。明暗主题沿用 HyperOS 蓝、灰阶 surface、柔和圆角和克制阴影；本站 `assets/css/tokens.css` 只做 Miuix token 桥接、字体与对比度适配。
- **指定的昼夜切换按钮**：以 [Xiumuzaidiao/Day-night-toggle-button](https://github.com/Xiumuzaidiao/Day-night-toggle-button) 的 4.0 版本为蓝本，保留太阳、云朵、星月、悬停跟随与切换动画，并增加原生 `button` + `role="switch"` 语义、键盘操作、初始无闪烁处理与外部同步接口。
- **完整的主题体验**：首次访问跟随系统偏好；手动切换后写入 `localStorage`（`exefuer.theme`）；支持跨标签页同步；在支持的浏览器中使用从开关位置扩散的 View Transition 圆形揭示，其他浏览器直接降级为即时切换。
- **真实预览与大字排版**：Lunch 表盘工坊与腕启 WristLauncher 使用对应仓库中的真实界面截图；腕上小纸条 CE 与 TENG 计算器改用与阶段配色呼应的大字号排版主视觉，突出项目名、核心短句与格式 / 算式标签，并以 `role="img"` 与 `aria-label` 描述。
- **动态腕表**：首屏腕表的时、分、秒、日期与圆环进度会按访问者本地时间实时更新。
- **响应式布局**：在 320–1920px 的视口中检查过布局；包含 4 列→2 列→1 列项目网格、两栏→单栏首屏、移动端精简顶栏和横向快速索引。
- **可访问性**：语义化地标与标题层级、跳过导航链接、可见焦点样式、44px 主要控件点击区、装饰图形隐藏、减少动态效果 (`prefers-reduced-motion`) 支持。主要文字角色经过 WCAG 对比度核验，axe 自动化审计为零违规。
- **零构建、零运行时依赖**：纯 HTML / CSS / JavaScript；字体子集与图片全部自托管，不请求第三方 CDN、统计或追踪脚本。

## 本地预览

不需要安装依赖或执行构建。在仓库根目录启动任意静态文件服务器即可：

```powershell
python -m http.server 8765
# 打开 http://localhost:8765/
```

也可以直接双击 `index.html`，但通过本地 HTTP 服务器预览更接近 GitHub Pages 的实际效果。

## 部署

站点发布在 GitHub Pages：`.github/workflows/pages.yml` 会在每次推送到 `main` 时上传仓库根目录的静态文件并部署；也可以在 Actions 页面手动触发（`workflow_dispatch`）。`.nojekyll` 用于跳过 Jekyll 处理；`site.webmanifest`、Open Graph 图和 180 / 192 / 512 图标都已包含在仓库中。

```powershell
git add .
git commit -m "feat: launch exefuer project landing page"
git push origin main
```

## 目录

```text
.
├── index.html                     # 单页入口
├── site.webmanifest               # Web App Manifest
├── .nojekyll                      # GitHub Pages 静态发布标记
├── .github/workflows/pages.yml    # 推送到 main 后自动部署 Pages
├── THIRD_PARTY_NOTICES.md         # 第三方许可说明
└── assets
    ├── css
    │   ├── tokens.css             # 字体声明 + Miuix 配色桥接与页面令牌
    │   ├── main.css               # 布局、组件、大字排版、响应式与动效
    │   └── day-night-toggle.css   # 改编自参考仓库的切换按钮样式
    ├── js
    │   ├── day-night-toggle.js    # 切换按钮组件本体（ISC）
    │   └── site.js                # 主题同步、时钟、入场动画、无障碍逻辑
    ├── fonts
    │   ├── noto-sans-sc-subset.woff2   # 页面用到的中文字符子集
    │   ├── roboto-flex-latin.woff2     # 拉丁字母 / 数字可变字体
    │   ├── OFL-RobotoFlex.txt
    │   └── OFL-NotoSansSC.txt
    ├── images
    │   ├── lunch-watchface-maker.webp  # Lunch 表盘工坊界面截图
    │   ├── wristlauncher-apps.webp     # 腕启 WristLauncher 应用列表
    │   ├── wristlauncher-widgets.webp  # 腕启 WristLauncher 小组件页
    │   ├── avatar-exefuer.png          # GitHub 头像
    │   ├── icon-180.png / icon-192.png / icon-512.png
    │   └── og-cover.png                # 1200 × 630 社交分享封面
    └── vendor
        ├── day-night-toggle
        │   └── LICENSE.txt        # 参考项目的 ISC 许可原文
        └── miuix-console
            ├── core/tokens.css / animations.css
            ├── components/button.css / card.css / tag.css / avatar.css
            ├── utils/ripple.js
            ├── LICENSE.txt        # Apache License 2.0
            └── NOTICE.md          # 来源版本与改动说明
```

## 致谢与许可

- 昼夜切换按钮改编自 [Xiumuzaidiao/Day-night-toggle-button](https://github.com/Xiumuzaidiao/Day-night-toggle-button)，原作者 Xiumuzaidiao，ISC License。许可原文保留在 `assets/vendor/day-night-toggle/LICENSE.txt`，改编说明见 `THIRD_PARTY_NOTICES.md`。
- 组件样式来自 [bmbxwbh/miuix-console](https://github.com/bmbxwbh/miuix-console)（Apache License 2.0），按需引入的原始文件及其来源版本见 `assets/vendor/miuix-console/`；该 Web 组件库基于 [compose-miuix-ui/miuix](https://github.com/compose-miuix-ui/miuix) 的 Miuix 设计语言。
- 字体为 **Roboto Flex** 与 **Noto Sans SC**，均采用 SIL Open Font License 1.1；许可原文位于 `assets/fonts/`。
- 四个项目的名称、介绍、截图与头像来自 [exefuer 的 GitHub](https://github.com/exefuer) 对应仓库；截图仅用于项目展示，并已在页面和 README 中标注来源。
