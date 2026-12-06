# AOSP Material Design 1 & 2 · Web Port

忠实移植 **Material Design 1**（AOSP `android-8.1.0_r1` `frameworks/base`）与
**Material Design 2**（`material-components-android 1.4.0`）的主题、令牌与交互组件，
含 MD1/MD2 一键切换与明暗主题。

> **为什么另立仓库**：`md3e-try` 是 Material 3 Expressive / Android 17 的移植研究，
> 设计语言（动态取色、Morph 形状、弹簧动效、Expression 色彩规范）与 MD1/MD2
> 差别过大，混在一个仓库会互相污染真源口径与构建链，故独立成仓、互不引用。

## 运行 / 构建

```bash
npm install                      # 见下方「依赖源」
npm run dev                      # http://localhost:3000
npm run lint                     # tsc --noEmit
npm run build                    # 产物 dist/
VITE_BASE_PATH=/md1-md2-port/ npm run build   # GitHub Pages 子路径
```

**依赖源说明**：`package.json` 已移除 AI Studio 模板依赖、未用的 `@types/express`，
以及显式 `esbuild ^0.25`（与 Vite 8 自带的 `esbuild ^0.27` 冲突，会让干净
`npm install` 直接 `ERESOLVE`）。本环境实测：清华 npm 镜像
`https://mirrors.tuna.tsinghua.edu.cn/npm/` 返回 **404 / 403**，腾讯 npm 镜像
`https://mirrors.cloud.tencent.com/npm/` 可用（根路径 404 属正常，包 metadata 200）。
AOSP 真源主通道为 BFSU
`https://mirrors.bfsu.edu.cn/git/AOSP/<project>.git`（info/refs 200、
`android-8.1.0_r1` tag 确认），本侧单文件副本经 GitHub contents API 落地。
完整网络口径与实测差异见 `DEPLOY.md`。用户侧网络正常时可直接用默认 registry。

## 目录

```
src/aosp/tokens.ts              MD1/MD2 全部令牌 + AOSP_PORT_MANIFEST 审计表
src/components/material/        14 个组件文件（按钮/文本域/导航/选择器…）
src/components/ShowcaseSections.tsx  展示页（含边界披露表）
public/aosp-material-port.zip   当轮源码归档（页面两处下载链接指向它）
docs/AUDIT.md                   第 41~43 轮核查 / 补全 / 阴影极限报告
docs/TOKEN-AUDIT.md             令牌全量逐值复核（47+4 份真源）
docs/reference/                 抽查用真源副本（AOSP 8.1 / MDC 1.4.0）
docs/screenshots/               Chrome + Playwright 真跑截图（10 张）
docs/reference/mdc-1.4.0/       MDC 1.4.0 真源副本 47 份
```

## 审计结论摘要（详见 docs/AUDIT.md）

- 原包 4 条 `dom-adaptation` 经 Chrome 153 实测**全部不是 Web 平台极限**；
  **第 42 轮已彻底补全为 `web-native` 真实现**：9-patch 用 `border-image`
  9-slice、AVD 用 CSS `d`/scale 形变、弹层用原生 `<dialog>.showModal()` +
  `popover`、长列表用 `content-visibility` + 视口窗口回收。
- **唯一真边界**：Android RenderThread 场景级双光源阴影，Web 无原生等价。
  **第 43 轮已走路径 B 直达 Web 极限**：`filter: url(#md-elev-N)` 用
  `SourceAlpha` 取真实 alpha 轮廓，分 key light / ambient 两路独立合成后
  `feMerge` 盖回 `SourceGraphic`（sRGB、region 220%）。两路正对应
  `SkShadowUtils::DrawShadow(ambientColor, spotColor)`。三层 CSS 曲线与双
  `drop-shadow` 保留为能力探测失败时的回退（`?shadowFallback=1` 可对照）。
  边界不撤，但理由已移到「没有场景级 Z 排序 / 父级绘制 / 遮挡关系 /
  系统光源位置」。详见 `docs/AUDIT.md §九`。
- `docs/TOKEN-AUDIT.md`：47 份 MDC 1.4.0 + 4 份 AOSP 8.1 真源全量复核，
  26 个关键 resource name 中 22 项命中且逐值一致，4 项未命中如实标 ◇。
- MD2-only 组件与 MD1 OutlinedButton fallback 是**版本边界**，不是缺陷，标注保留。
- 硬缺陷 1 处已修：页面两个「下载源码包」链接原本 404，现 `public/` 提供
  真实 zip 且链接 `BASE_URL` 感知。
- 真源抽查：MD1 四色、MD2 四色、elevation 公式 `(4.5·log1p(dp)+2)/100`、
  MD1 四档字号（112/56/45/14sp）均与 AOSP 8.1 / MDC 1.4.0 逐值一致。

## 网络限制（如实标注）

- `index.html` 的 Google Fonts（Roboto / Roboto Mono）链接在受限网络下可能失败；
  `src/index.css` 已声明 `Roboto → -apple-system → sans-serif` 回退栈，离线排版可用。
- 除此之外组件、令牌、交互全部本地内联，无运行时 CDN 依赖。

## 来源

AOSP `android-8.1.0_r1`（Apache-2.0）、`material-components-android 1.4.0`
（Apache-2.0）。令牌与尺寸逐值转写，未编造；抽查副本见 `docs/reference/`。


## 第 44 轮修复（2026-12-05）

全量核查见 `docs/AUDIT-R44.md`，证据 `docs/verify-r44.json`（Chrome + Playwright
6 视口 × 4 主题，126 项全过）。

- **Android ARGB 误当 CSS**：`#DE000000` 等 AOSP `#AARRGGBB` 字面量在浏览器里被解析成
  透明红/黑，导致 MD1 亮色顶栏文字完全不可见、dialog scrim 失效 → 统一转等价 `rgba()`。
- **响应式**：窄屏顶栏溢出 / AOSP 长路径撑破容器 → 顶栏短标签 + flex-wrap、长路径换行。
- **MD1 白字重合**：NavigationRail 选中项误用 `colorPrimary`（#F5F5F5）→ 分代改用 accent；
  MD2 `+ Select Item` 的 #03DAC6 浅底低对比 → 改用 primary。
- **两代开关分离**：MD1 保留 AOSP 8.1 AVD 方角↔胶囊形变；MD2 按 MDC 1.4.0
  `SwitchMaterial` 改固定胶囊轨道、48dp 触摸目标、4dp thumb 高程，不再共用实现。
- **折叠**：补 `aria-expanded` / `aria-controls`，MD2 改单 chevron 旋转、MD1 保留双箭头切换。
- **工程**：删除 `metadata.json` / `.env.example` 模板，精简 `vite.config.ts`，修依赖冲突。


## 第 45 轮：逼近 Web 极限 + 易迁移性（2026-12-06）

见 `docs/AUDIT-R45.md` 与 `docs/MIGRATION.md`。三套真浏览器验证合计 **202 项 / 0 失败**。

**Web 极限**：阴影 gamma 衰减 + 方向光 + 连续高程插值（`@property --md-elev-dp`）；
折叠 `interpolate-size` 原生 `height:auto` 过渡；dialog/popover `@starting-style`；
Tooltip CSS Anchor Positioning；Container Queries；`color-mix()` 状态层；
`color-scheme` 原生暗色；AVD SMIL 回退；**零外链**（离线 / `file://` 可用）。

**易迁移**：
- `npm run tokens` 从 `src/aosp/tokens.ts` 零依赖生成 `tokens.css` / `tokens.json` /
  `tokens.manifest.json`，三份产物不漂移。
- 纯 CSS 令牌：`<link rel="stylesheet" href="tokens.css">` + 两个 data 属性即可换主题，
  可运行示例 `public/examples/vanilla.html`（零框架、零构建、零网络）。
- React drop-in：`src/index.ts` 单一入口 + `package.json exports`，依赖仅
  React 19 / lucide-react，迁移时**不需要装 Tailwind**（构建产物 CSS 已含全部 utility）。
- 验证脚本：`npm run verify:responsive` / `verify:tokens` / `verify:web` / `probe:caps`。

新增能力仍全部渐进增强：不支持的浏览器功能不减少，只少动画/定位增强。


## 第 46 轮：MD2 Switch 打开态贴右缘（2026-12-06）

见 `docs/AUDIT-R46.md`。以 Android 11 (`android-11.0.0_r48`) 真源为准核对：
A11 与 AOSP 8.1 的开关几何/资源逐字节一致，**没有版本微调**；
`Switch.getThumbScrollRange()` 要求 checked 时 thumb 右缘与轨道右缘对齐。
旧实现把行程写死 `12px`（只对 44dp MD1 成立），MD2 48dp 少 4px。
现按 `controlW - inset - thumb - haloPadding` 推导，MD2 得 16px、MD1 仍 12px。

新增 `npm run verify:switch`（真浏览器量像素，17 项）。
四套合计 **219 项 / 0 失败**（126 回归 + 24 令牌 + 52 Web 极限 + 17 开关几何）。
真源副本在 `docs/reference/aosp-11.0.0_r48/`。


## 第 47 轮：全量中文化 + 找回二代弹性 AVD 动画（2026-12-06）

见 `docs/AUDIT-R47.md`、`docs/中文速览.md`。

**中文化**：页面 266 处展示文案全部改为中文，含 7 个板块标题、全部按钮 / 标签 /
提示 / 边界说明、`<title>` 与 meta 描述、纯 CSS 示例；保留 AOSP / MDC / resource 名 /
dp/sp 等技术标识便于对照源码。新增 `npm run verify:i18n`（10 项）。

**动画**：用户指出的「二代里更有张力的 CheckBox / RadioButton 动画」找到了——
是 AOSP `btn_check_material_anim.xml` / `btn_radio_material_anim.xml` 那套
`animated-selector` + AVD，之前被简化成了普通淡入。拉
`android-11.0.0_r48` 与 `android-8.1.0_r1` 逐字节对比确认**两代共用、无版本微调**：

- 单选按钮选中 498ms：内点 `0 → 1.5`（16ms 过冲）`→ 1.0`（316ms 回弹），
  外环反向 `1 → 0.5 → 0.9 → 1`，笔画 `2 → 18 → 2`；
- 复选框勾选 500ms：整体挤压 `1 → 0.9 → 1`，勾 166ms 描出；
- 插值 `cubic-bezier(.3333,0,0,1)`（自定义 pathInterpolator）与
  `fast_out_slow_in` = `cubic-bezier(.4,0,.2,1)`。

41 份真源落 `docs/reference/aosp-11.0.0_r48/`。新增 `npm run verify:avd`（29 项）。
Web 用等命令数 `d` 形变 + `stroke-dashoffset` 近似 AOSP 的 pathData morph，
视觉节奏一致，已在代码注释标明不是逐像素插值。

**验证脚本同步**：中文化会让按英文文本定位的断言失效，已给控件加
`data-generation-switch` / `data-theme-toggle` / `data-dialog-open`，
四套既有脚本 15 处选择器全部改为 data 属性。

**六套合计 258 项 / 0 失败**（126 + 24 + 52 + 17 + 29 + 10），
dev 与生产子路径各跑一遍全绿。


## 第 48 轮：CheckBox 底版实心化 + 对勾从折角生长（2026-12-06）

见 `docs/AUDIT-R48.md`。用户指出第 47 轮仍漏了两层 morph，核对 AOSP 真源后完全属实：

- **底版变粗成实心** = `box_inner_merged` 内孔 `14×14 → 0.05`（166ms），
  加 `box_outer.fillAlpha` 166ms 后 33ms 内 0→1，两层在 **199ms** 交接。
- **对勾从折角生长** = `box_outer_merged.pathData` 起点固定
  `M -2.0,5.00001525879`（勾的折角），200ms 静止后 300ms 向两臂展开；
  取消时 166ms 收回折角。

真源 6 份 morph + 2 份 vector 与 A8.1 逐字节一致（共 47 份副本）。
组件改为三层 `md-cb-hole` / `md-cb-fill` / `md-cb-arm`，两臂 M 点同为折角
(7.2,12.6)，长短臂 5.4:11 ≈ 真源 1:2.14；`box-sizing:border-box` 保证变粗不撑大。
Web 近似已标注：AOSP 用 fill path 反向子路径挖勾，这里拆层以保留 MDC 的 onPrimary 勾色。

新增 `npm run verify:checkbox`（61 项，含 `getAnimations().currentTime` 精确逐帧）：
```
in  border-width  0ms=2px → 100ms=8px → 166ms=9px
in  勾短臂 offset 0~200ms=5.4（折角静止）→ 350ms=0.715 → 500ms=0
```
**七套合计 324 项 / 0 失败**（126 + 24 + 52 + 17 + 34 + 10 + 61）。
