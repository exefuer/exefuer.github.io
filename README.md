# Lunch 表盘工坊

![预览](preview.png)

一个跑在浏览器里的 Lunch 表盘设计器：左侧调参数，右侧 320 × 320 实时预览，改完可以导出 PNG，或者直接导出能塞进 Android 工程的布局、Java 与配置文件。

参考项目：[dudu-cyan/Lunch](https://github.com/dudu-cyan/Lunch)

## 打开

直接双击 `index.html` 即可，无需构建、无需联网、没有第三方依赖。

小彩蛋：地址栏加 `#round` 直接进入圆形预览，加 `#export` 直接打开导出面板（`#export-java` 可定位到 Java 标签）。

## 功能

- **6 套预设**：数码太空人、琥珀时刻、深海、绿光、纸白、极简
- **实时渲染**：Canvas 手绘七段数码管，时间跟随系统时钟
- **显示内容**：电量 / 步数 / 日期 / 星期 / 装饰图形独立开关，关掉的条带连分隔线一起消失
- **外观**：前景色、背景色、点缀色、七段 / 等宽 / 无衬线字体、时间字号
- **演示数据**：电量、充电状态、步数、12/24 小时制、显示秒
- **圆形预览**：切到圆形机身检查安全区，边缘越界的内容会被裁切
- **导出 PNG**：960 × 960 高清图
- **导出工程**：`watchface_config.xml`、`layout_watchface.xml`、`WatchFaceImpl.java`、接入步骤说明
- 生成的布局只包含当前用到的控件，不会留下 `visibility="gone"` 的占位
- 设计自动存在浏览器 `localStorage`，刷新不丢

> 导出前记得把包名 `com.dudu.watchface.mine` 改成自己工程的包名，并同步修改 `watchface_config.xml` 的 `watchface` 属性，否则 Lunch 找不到表盘。

## 目录

```
index.html        页面结构
css/style.css     界面样式
js/face.js        表盘绘制（七段数码、图标、装饰、布局）
js/codegen.js     导出文件生成
js/app.js         状态、交互、导出 PNG
```

## 和 Lunch 表盘的关系

Lunch 的表盘本质是一个 Android View（`WatchFace extends FrameLayout`）：启动器扫描 `com.dudu.wearlauncher.WATCHFACE` 的 intent-filter，读取 `res/xml/watchface_config.xml`，再反射实例化 `WatchFaceImpl`。因此导出的文件结构与仓库里的 `watchface-example` 保持一致，替换包名后即可编译。

网页里是这套布局的等比复刻（320 × 320 设计空间），方便快速试配色和排版；真机效果仍以 Android 布局为准。
