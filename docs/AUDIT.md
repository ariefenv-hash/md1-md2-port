# 第 41 轮 · "诚实缺陷"全量核查报告

**对象**：`aosp-material-port.zip`（用户提供的 MD1/MD2 独立移植包，25 文件）。
**目标**：逐条确认包内标注的"诚实缺陷 / Web 适配"是否真的到达网页端极限；
只有确属平台边界才保留为缺陷，其余要么修掉、要么改写成准确描述。
**手段**：Chrome 153 headless + Playwright 真跑（不再是"沙盒无浏览器"）、
浏览器能力探测、AOSP/MDC 真源逐值抽查、静态分析。

## 一、真跑证据

```
$ node audit_run.cjs   # chromium.launch(executablePath=/opt/google/chrome/chrome)
  title       : AOSP Material Design 1 & 2 Port
  WebGL2      : true
  buttons     : 157 | sections : 7 | tables : 2
  header btns : ["Material 1 (AOSP 8.1)","Material 2 (MDC 1.4)","Light Theme"]
  ✅ 已切到 MD2   ✅ 明暗切换点击完成
  截图：shot_initial / shot_md2 / shot_dark / shot_interact（docs/screenshots/）
```

浏览器能力探测（同一页面 `CSS.supports` / 原型检查，**全部 true**）：

| 能力 | 结果 | 对应"缺陷" |
|---|---|---|
| `border-image-source` | true | 9-patch 下划线 |
| `CSS.supports('d','path(...)')` | true | AVD 路径形变 |
| `<dialog>.showModal` / `popover` | true | WindowManager 弹层 |
| `content-visibility:auto` | true | ListView recycling |
| `accent-color` / `drop-shadow` / View Transitions | true | 选择控件/阴影/过渡 |

结论：这四类适配所依赖的 Web 原生能力**全部存在**，"受限于网页端"不成立。

## 二、原包标注全量清点（16 条 manifest + 4 处独立声明）

| 类别 | 条数 | 核查结论 |
|---|---|---|
| `exact-port` | 9 | 抽查关键值全部逐值一致（见 §三），保留 |
| `md2-only` | 3 | **版本边界**，MD1 本无该组件，不是缺陷，保留 |
| `dom-adaptation` | 4 | 全部**不是平台极限** → 改标 `scope-cut`（见 §四） |
| MD1 OutlinedButton fallback | 1 | 版本边界，标注诚实，保留 |
| 阴影 "exact alpha curves" | 1 | **过度声明** → 改"视觉近似、alpha 为经验值"（见 §五） |
| ButtonBar Toggle Fallback 文案 | 1 | 与 `Button.Toggle` 实现矛盾 → 改标题 |
| 源码包下载链接 | 2 处 | **硬缺陷 404** → 已修（见 §六） |

## 三、真源逐值抽查（未发现造假）

| 值 | 项目 | 真源 | 结论 |
|---|---|---|---|
| `#FAFAFA` / `#303030` | MD1 背景 | AOSP 8.1 `colors_material.xml` `material_grey_50` / `material_grey_850`（`background_material_dark` 指向 850） | ✅ |
| `#009688` / `#80CBC4` | MD1 accent | `material_deep_teal_500` / `_200`（`accent_material_light/dark`） | ✅ |
| `#6200EE` / `#03DAC6` | MD2 亮色 | MDC 1.4.0 `design_default_color_primary` / `_secondary` | ✅ |
| `#BA86FC` / `#121212` | MD2 暗色 | `design_dark_default_color_primary` / `_background` | ✅ |
| `(4.5·ln(dp+1)+2)/100` | 高程叠加 | `ElevationOverlayProvider.java L34/L143`（`FORMULA_MULTIPLIER=4.5f`, `Math.log1p`） | ✅ |
| `Display4=112sp` / `Display3=56sp` / `Display2=45sp` / `Button=14sp` | 排版 | AOSP 8.1 `dimens_material.xml` 的 `text_size_*_material`（经 `api.github.com/contents` base64 通道取得 10,456 B 副本）；`styles_material.xml` 中各 `TextAppearance` 以 `@dimen/` 引用 | ✅ 4/4 逐值一致 |
| `textAllCaps=true`、`fontWeight 300/400/500` | 排版 | `styles_material.xml` `TextAppearance.Material.Button` `textAllCaps=true` | ✅ |

真源通道（按用户给的镜像清单实测）：
- `mirrors.bfsu.edu.cn/git/AOSP/platform/frameworks/base.git` **info/refs 200**
  （470,070 B / 0.45s），`git ls-remote` 确认 `android-8.1.0_r1` =
  `f616d6c1…`，manifest 仓同样 200；`--filter=blob:none` partial clone
  本侧 3 分钟未返回 pack（28K 停留），未强等。
- `mirrors.tuna.tsinghua.edu.cn/git/AOSP/...` 与 `mirrors.ustc.edu.cn/aosp/...`
  本侧 **403**（与用户侧实测 200 不同，环境差异如实记录）。
- 最终单文件副本改走 **GitHub `api.github.com/contents` base64 通道**
  （raw 曾两次 30s 超时，contents 一次 200），存 `docs/reference/`：
  `colors_material.xml` / `themes_material.xml` / `styles_material.xml` /
  `dimens_material.xml` / `mdc-colors.xml` / `mdc-ElevationOverlayProvider.java`。
- 清华 npm 镜像 404/403（`@google/genai` 被拦），依赖改走
  `mirrors.cloud.tencent.com/npm/`（metadata 200 / 0.42s）并复用本地
  `node_modules`。`android.googlesource.com` / `cs.android.com` /
  `dl.google.com` / `maven.google.com` 全路径 403 `policy_default_denied`。

## 四、4 条 `dom-adaptation` 逐条裁决（全部改为 `scope-cut`）

1. **TextField / 9-patch** —— Android `edit_text_material.xml` 9-patch 拉伸染色，
   当前用 CSS 1dp/2dp 底边框（视觉等价）。Web `border-image` 切片可用，
   原生 input 状态样式可用 → **未接线，不是极限**。
2. **CheckBox / RadioButton / Switch / AVD** —— Android `AnimatedVectorDrawable`
   路径形变，当前用确定性 SVG/CSS 状态过渡。Chrome 支持 CSS `d` 属性动画 /
   WAAPI 形变 → **未接线，不是极限**。14dp 轨道 / 20dp 拇指 / 40-48dp 涟漪晕仍逐值精确。
3. **Dialog / Snackbar / BottomSheet / Picker / WindowManager** —— 当前 fixed
   React overlay，缺 top-layer 与焦点陷阱。Chrome `<dialog>.showModal`、
   `popover`、`inert` 全部可用 → **未接线，不是极限**。32% scrim、296/256dp 钟面仍精确。
4. **ExpandableListView / FastScroll / recycling** —— 当前滚动 DOM 列表。
   `content-visibility:auto` 与虚拟滚动可用，回收仅长列表才需要 →
   **范围裁剪，不是极限**。8×48dp 滑块 / 44dp 气泡仍精确。

> 上述四项已把 `fidelityStatus` 从 `dom-adaptation` 改为 `scope-cut`，
> `notes` 写明"Web 原生能力已具备、当前实现止步于此"。它们依然**诚实**，
> 但不再冒充平台缺陷。

## 五、唯一保留的真边界：RenderThread 阴影

Android `RenderThread` 用独立 key + ambient 双光源投影；Web 没有等价的
原生阴影模型，只能用多层 `box-shadow` / SVG filter 逼近——**这是真平台边界**。
但原注释 "reproduces the exact ambient + key shadow alpha curves" 是错的：
`0.20 / 0.14 / 0.12` 是经验值，AOSP/MDC 没有这组曲线。已改为
"VISUAL APPROXIMATION · heuristic alphas · NOT verbatim"，并在 manifest
新增唯一一条 `web-boundary` 条目。MD2 高程叠加公式本身仍是精确移植。

## 六、硬缺陷修复

- 页面两处 `href="/aosp-material-port.zip"` 原本 404（`curl` 实测）。
  现 `public/aosp-material-port.zip` 放入**当轮源码归档**（568,210 B，含本轮全部修正与文档），
  链接改为 `${import.meta.env.BASE_URL}aosp-material-port.zip`，
  `vite.config.ts` 增加 `VITE_BASE_PATH` 感知的 `base`，
  根路径与 GitHub Pages 子路径均可下载。
- `ButtonBar Toggle Fallback` 标题改为「Button.Toggle 分段组（MD1 原生语义）」：
  组件在 MD1 下按 `Widget.Material.Button.Toggle` 语义渲染，并非 fallback。
- `boundaryNote` 改写：明确区分 exact ports / 版本边界 / 一条真 Web 边界 /
  范围裁剪，并声明后者"NOT platform limits"。
- `package.json` 去掉未使用且被清华源拦截的 AI Studio 依赖。

## 七、剩余限制（如实说明）

- `exact-port` 9 条**抽查关键值**（§三：MD1/MD2 共 8 色 + elevation 公式 +
  MD1 4 档字号），未对全部令牌/尺寸逐值全量复核；不宣称"全部逐字验证过"。
- 浏览器交互覆盖 MD1/MD2 切换、明暗切换、首个 section 按钮与 4 张截图，
  未遍历 157 个按钮的所有状态；无 JS 运行时错误（修复后复跑见部署记录）。
- Google Fonts 外链在受限网络下可能失败（CSS 已声明回退栈）；这是用户提到的
  网络硬限制，与移植完成度无关。
- MD2-only 与 MD1 OutlinedButton fallback 是设计语言版本差异，不是缺陷、
  也不是 Web 极限。
