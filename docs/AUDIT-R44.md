# 第 44 轮 · MD1 / MD2 全量核查与显示修复（2026-12-05）

对象：`ariefenv-hash/md1-md2-port`（AOSP 8.1 MD1 + MDC 1.4.0 MD2 移植展示）。
用户指令：找到名下 MD1/MD2 仓库，修复所有能发现的问题，重点在响应式、MD1 主题白字与底色重合、两代开关样式区分。

## 一、根因级问题（真浏览器取证）

Chrome 153 + Playwright，6 视口（320/375/414/768/1024/1280）× 4 主题（MD1/MD2 × light/dark）。

### ① Android ARGB 被当成 CSS 颜色 —— 最严重，MD1 文字整体消失

`src/aosp/tokens.ts` 直接抄了 AOSP XML 的 **#AARRGGBB** 字面量：

| 令牌 | AOSP 原值 | CSS 误解析 |
|---|---|---|
| `colorOnPrimary` / `colorOnBackground` / `colorOnSurface` | `#DE000000`（87% 黑） | `rgba(222, 0, 0, 0)` 完全透明的红 |
| `colorControlNormal` | `#8A000000`（54% 黑） | `rgba(138, 0, 0, 0)` 透明暗红 |
| `scrimColor`（MD2 light/dark） | `#52000000`（32% 黑） | `rgba(82, 0, 0, 0)` 透明暗红 |

实测 MD1 light 顶栏文字对比度 **1.00**（完全不可见），19 处文本受影响；`::backdrop` 的 32% scrim 也失效。
修复：统一转等价 CSS `rgba()`，注释保留 AOSP 原字面量并注明「Web 表示层转换」。修复后顶栏 `rgba(0,0,0,0.87)` / #F5F5F5，dialog backdrop `rgba(0,0,0,0.32)` 实测生效。

### ② 响应式：窄屏横向滚动

- 顶栏内部 `scrollWidth=460 > 375`，brand 被挤到 `x=-67`。
- 唯一未裁剪溢出元素是 `SectionHeading` 的 AOSP 长路径 `<span class="font-mono">`（461px 撑破 343px 容器）。

修复：顶栏改 `flex-wrap` + 短标签（小屏 `AOSP Port` / `MD1` / `MD2` / 纯图标主题按钮）；长路径加 `min-w-0 break-all`。修复后 6 个视口全部 `doc.scrollWidth == innerWidth`，header 亦不溢出。表格本就有 `overflow-x-auto`，保持不变。

### ③ MD1 亮色下浅色文字与底色重合

- NavigationRail 选中项把 `colorPrimary`（MD1 light = `#F5F5F5`）当文字色放在白色 rail 上，实测对比度 1.09。
  改为分代：MD1 用 `colorSecondary`（#009688），MD2 用 `colorPrimary` 并补 MDC active indicator 背景。
- `+ Select Item` 在 MD2 用 `colorSecondary`（#03DAC6）作浅底文字，对比度 1.77。
  改为分代：MD1 保持 teal，MD2 用 `colorPrimary`（#6200EE）。

### ④ 开关：两代共用一套实现

实测 MD1 与 MD2 的 `[role=switch]` DOM 几乎完全一致（仅颜色不同），都带 `md-avd-track` 方角↔胶囊形变。
按真源分离：

| | MD1（AOSP 8.1） | MD2（MDC 1.4.0 SwitchMaterial） |
|---|---|---|
| 轨道 | AVD 方角↔胶囊形变（`switch_track_material.xml`） | **固定胶囊，不形变** |
| 触摸目标 | 44×36 | **48×48**（`minTouchTargetSize`） |
| thumb 高程 | 1dp | **4dp**（`mtrl_switch_thumb_elevation`） |
| 颜色 | accent 38% track / #F1F1F1 thumb | 主题色 38% track / colorPrimary thumb |
| 标记 | `data-web-native="aosp-avd-switch"` | `data-web-native="mdc-switch"` |

依据：`docs/reference/mdc-1.4.0/switchmaterial-styles.xml`（`useMaterialThemeColors`、minWidth/minHeight=minTouchTargetSize）与 `switchmaterial-dimens.xml`（4dp）；MD1 依据 `docs/reference/colors_material.xml` 的 switch thumb 色值。

### ⑤ 折叠展开

`MaterialExpandableList` 的按钮无 `aria-expanded`，两代都用同一套「两枚箭头互换」。
修复：补 `aria-expanded` / `aria-controls`；MD1 保留 AOSP `expander_group_material` 的双箭头切换，MD2 改单枚 chevron 连续旋转 180°（带 200ms 过渡）。

### ⑥ 工程残留（顺带全量核查）

- `package.json` 名仍为 `react-example`，显式 `esbuild ^0.25` 与 Vite 8 的 `esbuild ^0.27` 冲突 → 干净 `npm install` 直接 `ERESOLVE`；已移除显式 esbuild 与未用的 `@types/express`，改名 `md1-md2-port`。
- `vite.config.ts` 带 AI Studio 模板残留（`DISABLE_HMR`、copy-unbundled-src-assets、`__dirname` 警告）→ 精简为纯 Vite 配置。
- 删除模板文件 `metadata.json`、`.env.example`（GEMINI_API_KEY 占位）。
- 主题按钮补 `data-theme-mode` / `aria-pressed`，使自动化与辅助技术能可靠读取当前明暗态。

## 二、验证（真 Chrome + Playwright，非断言模拟）

`docs/verify-r44.json`，**126 项 / 失败 0**：

- 6 视口 × 4 主题 = 24 组：文档无横向溢出、顶栏不溢出、可见文本对比度全部 ≥2.2、Switch 分代断言全过、主题状态断言全过
- 折叠 `aria-expanded` 点击翻转（375 / 1280）
- `<dialog>` 在 375 视口不越界、`::backdrop` = `rgba(0, 0, 0, 0.32)`（证明 scrim 修复生效）
- 6 视口 pageerror / console error 均为 0
- `tsc --noEmit` EXIT=0；`VITE_BASE_PATH=/md1-md2-port/ vite build` 通过

截图：`docs/screenshots/` 8 张（mobile/desktop × 4 主题）。

## 三、诚实说明（不粉饰）

1. **disabled 文字对比度 1.88 不是缺陷**：`rgba(0,0,0,0.26)` / `rgba(255,255,255,0.38)` 是 AOSP `disabled_alpha_material` / `mtrl_btn_text_color_disabled` 原值，移植即应保留，本轮不改。
2. **TimePicker 表盘数字白字不是缺陷**：选中数字由 SVG `<circle fill=accent>` 承载，截图确认白字在 teal / purple 圆上；自动对比度探测看不到 SVG 图元，属工具误报。
3. **MD1 的 NavigationRail / Chip 本不属于 AOSP 8.1**，是展示用「诚实边界」渲染，本轮只修可见性，不改版本归属声明。
4. **Google Fonts 外链**在受限网络下会失败，`src/index.css` 有 Roboto → system-ui 回退栈；本次真浏览器验证统一 abort 外链，验证的是布局与配色，不依赖字体加载。
5. **MD2 阴影仍为 Web 极限逼近**（第 43 轮 SVG 双路光源），Web 无场景级 RenderThread 管线，此边界未撤。
