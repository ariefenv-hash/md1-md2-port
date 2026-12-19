# AOSP Material Design 1 & 2 · Web Port

忠实移植 **Material Design 1**（AOSP `android-8.1.0_r1` `frameworks/base`）与
**Material Design 2**（`material-components-android 1.4.0`）的主题、令牌与交互组件，
含 MD1/MD2 一键切换与明暗主题。

> **为什么另立仓库**：`md3e-try` 是 Material 3 Expressive / Android 17 的移植研究，
> 设计语言（动态取色、Morph 形状、弹簧动效、Expression 色彩规范）与 MD1/MD2
> 差别过大，混在一个仓库会互相污染真源口径与构建链，故独立成仓、互不引用。



> **二创样式另放一处**：`derived/fan-made-toast/` 是星墟项目折角信号条的归档参考，
> 不参与展示站、不进源码包；展示页里的折角演示是 MDC 1.4.0 `CornerFamily.CUT` 原生 shape theming 能力。

## 复制即用：`drop-in/`

新项目里**创建一个子目录、复制过去就能直接 import**，不需要挑文件、不需要装图标包、
不需要 Vite alias：

```bash
cp -r drop-in/ your-project/src/drop-in
npm i react react-dom
```

```tsx
import { MaterialThemeProvider, MaterialButton, AOSP_TOKENS } from './drop-in';
import './drop-in/aosp/tokens.generated.css';
node src/drop-in/verify.mjs   # 随包自检（零依赖）
```

`src/` 里的 17 个文件现在都是 `export * from '../../drop-in/...'` 转发壳，
全仓只有一份实现。详见 `drop-in/README.md`、`docs/MIGRATION.md` 方式 ②、
`docs/AUDIT-R51.md`。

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
A11 与 AOSP 8.1 的开关几何/资源经第 50 轮全量比对：**31 份真源中 30 份逐字节一致**，
唯一例外 `switch_track_material.xml`（A8.1 为 color selector、A11 改为 14dp/7dp/4dp 的
`layer-list` drawable）；项目按 A11 几何实现，两代共用。其余资源没有版本微调；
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

真源 6 份 morph + 2 份 vector 与 A8.1 逐字节一致。
> **第 50 轮更正**：当时写「共 47 份副本」有误；现 AOSP 副本共 **62 份**
> （A11 31 + A8.1 对照 31，含 30 份一致 / 1 份差异），清单见 `COVERAGE.json`。
组件改为三层 `md-cb-hole` / `md-cb-fill` / `md-cb-arm`，两臂 M 点同为折角
(7.2,12.6)，长短臂 5.4:11 ≈ 真源 1:2.14；`box-sizing:border-box` 保证变粗不撑大。
Web 近似已标注：AOSP 用 fill path 反向子路径挖勾，这里拆层以保留 MDC 的 onPrimary 勾色。
> **第 49 轮已取代**：现改为直接渲染 AOSP 原始 pathData（`CSS d: path()`），
> 勾为挖空形状、露出表面色，不再拆层近似。见 `docs/AUDIT-R49.md`。

新增 `npm run verify:checkbox`（61 项，含 `getAnimations().currentTime` 精确逐帧）：
```
in  border-width  0ms=2px → 100ms=8px → 166ms=9px
in  勾短臂 offset 0~200ms=5.4（折角静止）→ 350ms=0.715 → 500ms=0
```
**七套合计 324 项 / 0 失败**（126 + 24 + 52 + 17 + 34 + 10 + 61）。


## 第 49 轮：视觉逐像素对齐（实现方案绕道，形状不再近似）

见 `docs/AUDIT-R49.md`。用户口径「取舍可以绕道，视觉尽可能一致」，
本轮撤掉前几轮全部「Web 近似」标注：

- **关键发现**：AOSP 四条 morph 的 `valueFrom` / `valueTo` 命令序列**完全一致**
  （本来就是为 AVD `pathData` 插值设计的），可直接放进 CSS `d: path()` 逐像素插值。
- **绕道**：构建期把 group transform（`scale 1.5 + translate 24`）烘焙进
  pathData（仿射保持形状、命令串不变），SVG 里只剩两条 `<path>`；
  每条属性用**独立 animation**（`d` / `opacity` / `transform`），
  绕开 CSS 单 keyframes 的逐段 timing-function 限制。
- **不再拆层**：两条真源 fill path 用默认 `nonzero` 反向子路径，
  unchecked 是空心框、checked 是实心框**挖出勾**（勾露出表面色，
  不是 `onPrimary` 白勾 —— AOSP 真实行为，深色下为深勾）。
- **尺寸修正**：SVG 36→32px（AOSP 32dp drawable 真值），
  方框 bbox 从 20×21px 回到 **18×18px**，边框 2px / 圆角 2px 全部对上。
- 撤销「`strokeWidth 18` 是 Web 裁切偏差」：按 32 viewport 搬运后与 AOSP 一致
  （AOSP 自己也会裁到边界）。
- `scripts/gen-avd-paths.py` 可复现（`npm run verify:paths` 做漂移检查）；
  CSS 与 TS 的 8 条 morph path 逐字交叉校验。

逐帧证据：
```
shape d  0/200ms=21.035 → 350ms=30.877 → 500ms=32.379（200ms 前静止在折角）
hole  d  0ms=13.5,13.5 → 100ms=23.2249 → 166ms=24,23.925（内孔 14×14→0.05）
radio    t=182 stroke 2px / ring .9 / dot 1.5 → t=498 全部回 1
```
新增 `npm run verify:visual`（45 项，截图 → 浏览器内 Canvas 解码 → 像素分类）。
**八套合计 398 项 / 0 失败**（126+24+52+17+39+10+85+45）。


## 第 50 轮：全量审计与忽略项补齐（2026-12-06）

见 `docs/AUDIT-R50.md`。本轮不新增视觉特性，把累积的未核实说法逐项翻出：

- **真源残缺**：删掉 4 份早期按猜测文件名下载失败留下的 `404: Not Found`
  空壳，补入 2 份真实 interpolator；A8.1 对照从 12 份补齐到 **31 份**
  （A11 31 份 + A8.1 31 份 = **62 份**，30 份逐字节一致）。
- **唯一实质差异**：`switch_track_material.xml` 在 A8.1 是 color `<selector>`、
  A11 改成 `14dp / 7dp / 4dp` 的 `<layer-list>` drawable。此前「两代几何与动画
  资源逐字节一致」属过度概括，已更正为「31 份中 **30 份**一致，勾选 / 单选
  全部一致，仅开关轨道按 A11 实现」。清单见 `reference/aosp-11.0.0_r48/COVERAGE.md`。
- **过时文案**：CSS ① 注释、页面可见的 `tokens.ts` 移植清单 notes、
  AUDIT.md 8.2 历史表格，均已从第 42 轮 `trimPathEnd` 口径改为第 49 轮口径；
  R47 / R48 报告开头加审计指针，R48 的「47 份副本」「onPrimary 白勾」已更正。
- **验证盲区**：视觉专项补 15 项（动画中间帧像素、RadioButton stroke 18 脉冲、
  MD1/MD2 开关轨道分支、disabled）；复选框专项补 2 项（取消方向 133ms 保持段）。
- **新增** `npm run verify:audit`：真源 / 文档 / 脚本 / 产物 / 凭据的静态元审计，
  把「审计」本身变成可复跑断言。

```
E1 t=100 底版变粗：内部前景 0.204 → 1.000，挖空 0（勾尚未出现）
E1 t=260 勾生长中：挖空 0，终态 18，空心态 156
E2 脉冲 t=166：前景 310 vs 静态 227（stroke 18 使环成实心圆盘）
```

八套浏览器**合计 415 项 / 0 失败**（126+24+52+17+39+10+87+60），
另加元审计套件；`tsc`、生产子路径、Pages 部署树逐位核对均通过。

## 第 52 轮 · 涟漪几何与 Snackbar 边距（2026-12-12）

- 涟漪**起始半径从 0 起经 AOSP `RippleShader.java` / `RippleDrawable.java` 逐值确认属真源，未改**；
  修的是「点角落覆盖不全」：`size` 由 `max(w,h)*2.2` 改为 `2.3*hypot(w,h)`
  （`computeRadius()` 半对角线 × `setRadius` 的 2.3 倍），并按 GLSL
  `mix(in_touch, in_origin, saturate(progress*2))` 补上前 50% 圆心漂移。
  改动落在 **drop-in 真源** `drop-in/components/material/Ripple.tsx` 与 `src/index.css`。
- Snackbar 的 `padding:0` 覆盖了组件内边距（实测消息条仅 29px 高、文字贴边），
  按 MDC 1.4.0 `design_snackbar_padding_*` / `mtrl_snackbar_margin` 改为
  14px×12px 内边距 + 8px 左右留白；两代圆角仍按 tokens 分代。
- 完整行号、实测数据与「16px 底距属演示取舍」的如实标注见 `docs/AUDIT-R52.md`。
- 验证：**九套浏览器合计 477 项 / 0 失败**（126+24+52+17+39+10+87+60+27+35，
  第 52 轮新增专项 35 项），另加元审计 84 项；`tsc --noEmit`、生产子路径构建、
  8 套既有回归全绿。

## 第 53 轮 · 宣传片截图实证与折角溯源归档（2026-12-13）

- 用户提供 2018 年「Material makes it possible」宣传片 5 张截图，坐实此前折角 Toast 取证的
  最后一条留口：**形状族四连的第二个就是右上角 45° 直切矩形**，与老版 Toast 同构同角位。
- 真源闭合：MDC 1.4.0 `CutCornerTreatment`（`(size,0)`–`(0,size)` 直线）+
  `ShapeAppearanceModel` 逐角 `cornerFamily*` + Shrine study 的 `Cut 24dp;0dp` 单切角 backdrop。
- 精确化：宣传片同时有 straight cut 与 curved cut；**MDC Snackbar 默认 4dp 纯圆角、无切角**，
  折角是 shape theming 的品牌化用法，不是组件出厂皮肤。本仓不含该 Toast 实现，只归档证据链。
- 完整考证 `docs/AUDIT-R53.md`，主求证文档 `docs/AUDIT.md` 第 53 轮章节，
  原图 `docs/screenshots/r53-reel-*.jpeg`、放大对照 `docs/screenshots/r53-reel-cuts.png`。
- **零 AOSP 取值改动、零组件代码改动**；九套浏览器合计 477 项 / 0 失败口径不变，元审计实测 **87 项 / 0 失败**（第 52 轮记 84 项为当时口径，证据文件增至 15 份使断言数增长），
  §五唯一真边界不撤。

## 第 54 轮 · 原生折角整合、二创归档与 Snackbar 淡化开关（2026-12-19）

- **原生整合**：展示页新增 `#shape-theming`，按 MDC 1.4.0 `CutCornerTreatment`（`(size,0)`–`(0,size)` 直线）
  与 `ShapeAppearanceModel` 逐角 `cornerFamily*` 演示四角位 × `Cut 4/8/24dp`（Shrine study 真值）；
  纯演示，不改任何组件默认皮肤，MDC Snackbar 出厂仍为 4dp 纯圆角。
- **二创归档**：`derived/fan-made-toast/` 只放说明与 CSS 参考片段，不进展示页、
  不进 `public/aosp-material-port.zip`（`scripts/build-archive.mjs` 排除 `derived`），仅本 README 一句提及。
- **A5 开关**：Snackbar 演示区加「淡化底色」一项开关，对应 MDC 1.4.0 `backgroundOverlayColorAlpha = 0.8f`
  计算真源底色、显式 `backgroundTint` 后忽略叠加的官方语义：开关切到 `colorSurface` 底 +
  `colorOnSurface` 字的覆盖态；默认仍是真源 `snackbarBackground`，
  组件新增可选 `dimBackground` 与 `data-snackbar-dim` 供核查。
- 依据见本轮调研报告与 `docs/AUDIT-R53.md`；两代令牌、涟漪几何、边距口径均不变。

## 第 55 轮 · 下拉刷新圈、开关拖拽与触边光晕（2026-12-19）

- **A2/A3**：移植 `SwipeRefreshLayout` + `CircularProgressDrawable` 加载圈，`moveSpinner()` 公式逐值照抄；
  二者属 framework / support library **原生系统能力**，非应用自主设计。「可抓住」是真源；
  「多次下滑转得更快」是组件未去重的原生叠加行为（第 58 轮更正：此前误标为应用层设计），
  与 MD2 规范（过阈值减速）不是一回事；默认关、做去重、展示页仅一项观察开关。
  官方英文真名：浏览器侧 **Pull-to-refresh effect / Overscroll Glow**
  （Chromium `OverscrollControllerAndroid`、`OverscrollRefresh`、`OverscrollGlow`），
  应用侧 **Swipe to Refresh**，系统侧 `android.widget.EdgeEffect`；
  API 31 起为 stretch and bounce。完整样式分析与口径见 `docs/AUDIT-R55.md`。
  **第 59 轮真源归位**：系统里本就有 `frameworks/base/core/java/android/widget/EdgeEffect.java`
  与 `androidx.swiperefreshlayout.widget.SwipeRefreshLayout`；Chromium `ui::EdgeEffect` /
  `OverscrollGlow` 只是同一状态机的 C++ 逐值复刻与四边调度，不是设计来源。
  新增 `drop-in/aosp/systemOverscrollComponents.ts` 真源表（9 条 + API 里程碑），
  由 06d 展示页紧凑渲染，`verify:dropin` 加完整性断言；真源常量与引擎行为零改动。
- **A1**：`MaterialSwitch` 补拇指拖拽，按 AOSP 8.1 `Switch.java` 的 `TOUCH_MODE_DRAGGING`、
  `getThumbScrollRange()`、`stopDrag()` 速度判据与 `cancelSuperTouch` 语义落地。
- **A6**：新增 `MaterialEdgeGlow`，按 AOSP 8.1 `EdgeEffect.java` 常量与状态机做 glow；
  drag / fling 双态、摩擦衰减滑动逻辑，纯色 + blur 光晕无装饰渐变。
- 新增两块转发壳与聚合导出；两代令牌、涟漪几何、折角演示、二创归档均未改动。

## 第 60 轮 · 加载指示器真源归位（2026-12-20）

- 系统里本就有 `android.widget.ProgressBar`（`core/java/android/widget/ProgressBar.java`，
  API 1：`MAX_LEVEL=10000`、`PROGRESS_ANIM_DURATION=80`、`DecelerateInterpolator`）与
  `core/res/res/drawable/progress_horizontal_material.xml`（layer-list 三 item、
  `scaleWidth=100%`、`progress_bar_height_material`、`progressBarCornerRadius`）；
  二代由 MDC `BaseProgressIndicator` / `LinearProgressIndicator` /
  `CircularProgressIndicator` 承载。Chromium 与官方 Web 文档只作旁证。
- 新增 `drop-in/aosp/systemProgressComponents.ts`（7 条真源表 + 分层顺序 + 限流留口清单），
  `index.ts` 聚合导出、`src/aosp` 同步转发壳；03 区块由真源表驱动渲染紧凑组件链，
  `verify:dropin` 加完整性断言。真源常量与全部组件行为零改动。
- 4 份 framework 资源只核到路径、因镜像 403 未逐字取回，登记在
  `FRAMEWORK_PROGRESS_PATHS_UNREAD`，不编造数值。详见 `docs/AUDIT-R60.md`。

## 第 61 轮 · 视觉归位：圆弧光晕与带箭头加载指示器（2026-12-20）

- **口径更正**：带箭头的加载指示器不是 framework 无箭头的 `ProgressBar` 家族，
  而是 androidx `CircularProgressDrawable`（第 59 轮真源表已列，本轮用于定基准）。
  从 `androidx-swiperefreshlayout-release` 取回 31567 B 原文，按 `Ring.draw()` /
  `drawTriangle()` / `applyTransformation()` 重画：8.75 半径弧 +
  10×5 等腰三角贴弧末端、`Cap.SQUARE`、refresh 期收箭头做 trim 伸缩与
  216°/1332ms 自转；`moveSpinner` 公式与全部数值零改动。
- **光晕形态**：按 `android-8.1.0_r1` `EdgeEffect.setSize()/draw()` 几何
  （`r=1.2×width`、`baseGlowScale`、`clipRect`、`drawCircle`），改为 SVG
  `ellipse + clipPath` 的中间厚两端收拢圆弧，移除早期矩形 blur 近似；
  `EDGE_EFFECT_TOKENS` 与 `EdgeGlowEngine` 一字未动。
- 进度真源表补 `androidx` 层与 `CircularProgressDrawable（带箭头）` 条目；
  第 60 轮 4 份限流留口的 framework 资源 **14/14 逐字取回**，留口关闭。
- 全套闸门与真实 pointer 滑动核对 **23/23** 全绿。详见 `docs/AUDIT-R61.md`。

## 第 62 轮 · 光晕淡化真源归位与参考包甄别（2026-12-20）

- **更正第 55～61 轮的版本错标**：那组常量
  （`RECEDE_TIME=1000 / MAX_ALPHA=1 / MAX_GLOW_HEIGHT=4 / PULL_DECAY_TIME=1000`）经逐项比对
  命中 `android-4.4.4_r2` 的 **Holo** `EdgeEffect.java`，不是 8.1/11；8.1 与 11 的
  glow 段常量逐项一致（`600 / 167 / 2000 / .15f / .09f / .8f / 6`）。
- `EdgeGlowEngine` 按真源 `update()` 重写：`DecelerateInterpolator`（`1-(1-t)²`）的
  start→finish 线性淡出、ABSORB→RECEDE / PULL→PULL_DECAY→RECEDE→IDLE 时序、
  `onAbsorb` 的整型除法与 `GLOW_ALPHA_START`、`onRelease` 仅 PULL/PULL_DECAY 生效；
  移除 4.4 Holo 才有的独立 `edgeLayer` 描边。自拟 `Math.pow(k,.16/.3/.2)` 复合衰减删除。
- 光晕色回到 `themes_material.xml` 的 `?attr/colorPrimary` 真源口径，右上角一个
  `primary/accent` 极简 chip 供肉眼观察淡出曲线，不改布局、不堆文字。
- 收入 `docs/reference/verified-motion/` 六份考证真源（与 BFSU 镜像 **6/6 逐位一致**）
  与 `docs/AUDIT-R62-SYNC.md`；`build-archive.mjs` 增加 `archive:audit` 双归档能力。
  参考包的 AI Studio 模板底板（`metadata.json`、`react-example` 依赖、Google Fonts 外链、
  06b 英文长标题等）**全部排除**，避免误搬老版本。
- 真实 pointer + 页面内 rAF 真实时间戳核对 **9/9**：α 曲线与
  `α0·(1-u)²` 平均误差 < 0.008、600ms 归 idle、α 与 ry 同源、零 JS 错误。
  详见 `docs/AUDIT-R62.md`。
- **留口（已由第 63 轮关闭）**：本仓 `Ripple.tsx`/`index.css` 当时仍是 Android 12
  `RippleShader` 口径（`2.3×hypot`、450ms），与 MD1/MD2 的 `RippleForeground.java`
  版本边界不符；真源已核实并随仓归档，牵动涟漪几何闸门，留待下一轮独立处理。

## 第 63 轮 · MD1/MD2 涟漪起始半径归位（2026-12-20）

- `drop-in/components/material/Ripple.tsx` 按两份 `verified-motion` 真源重写：
  MD1 `mStartRadius=0`；MD2 `mStartRadius = 0.3×max(w,h)`、
  `clampStartingPosition()` 把起始圆心钳在 `targetRadius - startRadius` 内、
  `targetRadius = hypot(w/2,h/2)`（半对角线）。
  `computeRippleMetrics()` 输出 `startRadius / startScale / clampedX,Y`，
  `RippleLayer` 带 `data-ripple-*` 便于真跑取证。
- `src/index.css` 涟漪动画由 Android 12 `RippleShader` 的 450ms / 2.3×hypot
  改为 MD1 `material-ripple-md1-expand 520ms` 与 MD2
  `geom 225ms cubic-bezier(.4,0,.2,1) + opacity 375ms`（75 淡入 / 225 保持 / 150 淡出）。
- `verify-ripple-geometry.cjs` 按两代分叉重写断言：直径、起始半径、clamp、
  四角覆盖、圆心漂移、时长/动画名、0ms 帧，**35 → 57 项**；
  Snackbar 断言前显式切回 MD1，避免代际污染。
- 10 个调用组件签名兼容（`useMaterialRipple(disabled?)` 不变），零改动。
  九套浏览器 suite **合计 499 项 / 0 失败**（不含元审计 87 项）。详见 `docs/AUDIT-R63.md`。

## 第 64 轮 · 全局封边与应用展示合并（2026-12-20）

- **封边**：`src/index.css` 新增 `.md-bound`（`min-width:0 / max-width:100% / box-sizing / overflow-wrap`）、
  `.md-bound-frame`（1px 边框色沿用 AOSP `--md-color-divider-color`）、
  `.md-scroll-bound`（统一横滑 + `overscroll-behavior-x:contain`）、`.md-demo-panel` / `.md-demo-actions`。
  06c 逐角直切与 06d overscroll 观察两处散装演示区首次封上边界；
  主内容容器挂 `md-bound`，移植包内部自带横滑容器由全局规则兜住、不改 drop-in。
- **合并**：06c 的两组控件（四角 + Cut 4/8/24dp）合并进同一个 `md-demo-actions`；
  06d 的两栏演示与「系统组件」链合并进同一个封边面板，组件链由换行散装改为统一横滑容器；
  两处表格的 `overflow-x-auto` 统一为 `md-scroll-bound`，宿主层不再散写滑动规则。
- **闸门**：新增 `scripts/verify-bound.cjs` 23 项（4 视口 × 5 组 + 两代切换 + 全局），
  并入元审计 `BROWSER_SUITES`。十套浏览器 suite **合计 522 项 / 0 失败**（不含元审计 89 项）。
  详见 `docs/AUDIT-R64.md`。

## 第 65 轮 · 更正：「封个边」指的是切角斜边（2026-12-20）

> 第 64 轮把「封个边」理解成演示**容器级外框**。用户随后圈出 06c 画布右上角
> 澄清：指的是 `clipPath` 裁掉 `border` 后**裸露的那条 45° 斜边**。
> 容器封边与应用展示合并按「全局如此」的要求保留，但不再当作该需求的答复。

- 抽出 `cutPoints(corner, size)` 作为 `clipPath` 与描边 SVG 的**唯一真源**
  （画布 border-box 统一为 210×150 = 原 content 180×120 + padding 14×2 + border 1×2）。
- `data-cut-surface` 去掉 `border`，改由兄弟层 `md-cut-stroke` 的 `<polygon>`
  沿整条 shape path 描一层闭合边：四边 + 斜边一次封住，`strokeWidth=1`、
  `vectorEffect=non-scaling-stroke`，颜色沿用 AOSP `dividerColor`。
  真源对应 MDC 1.4.0 `button-styles.xml:93-94` 的 `strokeColor`/`strokeWidth`
  与 `button-dimens.xml:49` 的 `mtrl_btn_stroke_size=1dp`。
- `verify-bound.cjs` 由 23 项扩至 **40 项**：四角 × 三尺寸组合逐组验
  5 点闭合、描边与 clipPath 同源、斜边 `(size,0)–(0,size)`、1dp 单层无双框、
  viewBox 对齐，以及 MD2/暗色下描边随 `dividerColor` 切换。
  十套浏览器 suite **合计 539 项 / 0 失败**（不含元审计 89 项）。详见 `docs/AUDIT-R65.md`。
