# 第 41 轮 · "诚实缺陷"全量核查报告

> **【第 43 轮追记 · 阴影已推到 Web 极限】** §五 / §8.5 里那条 `web-boundary`
> 的**表述**又前进了一步：从「三层 box-shadow + 双 drop-shadow 视觉近似」
> 升级为「**SVG filter 双路光源 + 真实 alpha 轮廓**」。
> 边界**不撤**，但边界的位置从「画不像」移到了「没有场景级 Z 排序 / 父级绘制 /
> 遮挡关系 / 系统光源位置」。详见 **§九**。

> **【第 42 轮追记 · 状态已升级】** 本报告 §四 把 4 条 `dom-adaptation` 改标为
> `scope-cut`（"能力齐备、实现止步于此"）。第 42 轮已把这四块**全部补全为
> `web-native` 真实现**，`fidelityStatus` 枚举中的 `scope-cut` 已移除。
> 完整实现与逐项验证见 **§八**；本轮唯一的平台边界结论（§五）保持不变，
> 但已把阴影逼近到 Web 极限。令牌复核从"抽查"升级为全量见
> `docs/TOKEN-AUDIT.md`。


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


---

# 八、第 42 轮 · 把"没做的"彻底补全

**目标**：上一轮判定的 4 条 `scope-cut` 不是 Web 极限，只是实现止步于此。
本轮把四块全部落地为浏览器原生能力承载的真实现，并把唯一平台边界
（RenderThread 阴影）逼近到 Web 能做到的极限。改的是代码，不是注释。

## 8.1 ① 9-patch 下划线 → `border-image` 9-slice

- 生成内联 SVG data URI（宽 12px、高 = 1 或 2px、左右各 3px 圆角 cap），
  `border-image-slice: 0 3 0 3 fill` → **左右 cap 不拉伸、中间横向 stretch**，
  与 AOSP 8.1 `edit_text_material.xml` 引用的 `.9.png` 语义一致。
- 状态驱动：rest 1px、focused/error 2px，颜色取 `tokens` 的
  `colorControlActivated` / `colorError`，disabled 降 alpha 到 0.38。
- **真跑证据**：`borderImageSource` 含 `data:image/svg+xml` ✅ ·
  `borderImageSlice` 含 cap `3` ✅ · focus 后 `1px → 2px` ✅。

## 8.2 ② AVD 路径形变 → CSS `d` / geometry / scale

> **历史记录（第 42 轮），现已被第 49 轮取代**：下表描述的是早期的
> `trimPathEnd` 描边近似实现。第 49 轮起改为直接渲染 AOSP 原始 pathData
> （`src/aosp/avdPaths.ts` + CSS `d: path()`），勾是 fill path 反向子路径挖空，
> 不再有 `stroke-dashoffset` trimPathEnd。现行口径见 `docs/AUDIT-R49.md`。

| 控件 | AOSP drawable | 第 42 轮 Web 实现（已取代） | 当时验证 |
|---|---|---|---|
| CheckBox | `btn_check_material_anim.xml`（pathData morph + trimPathEnd） | `@keyframes` 用等命令数 `d: path()` + `stroke-dashoffset` | computed `d` 前后不同 ✅ |
| RadioButton | `btn_radio_material_anim.xml`（**scale + alpha**） | `transform: scale(0↔1)` + `opacity`，附 `r` 渐进增强 | `getAnimations()>0` ✅ · 双态 opacity 不同 ✅ |
| Switch | `switch_track_material.xml`（shape 形变） | 等命令数 path `d` morph（线↔矩形，外层 clip 补 7px 圆角） | computed `d` 前后不同 ✅ |

> RadioButton 起初用 SVG geometry `r` 做主路径，Chrome 的 computed `r` 不随动画变化；
> 核对 AOSP 后确认该 drawable 本来就是 **scale + alpha**，改回 scale 反而更贴真源。
> 三处均 200/180ms 标准缓动，`prefers-reduced-motion` 下 `animation: none` 且状态不丢。

## 8.3 ③ WindowManager 弹层 → 原生 `<dialog>` / `popover`

- `MaterialDialog`、`MaterialBottomSheet` 改 `<dialog>` +
  `useEffect(() => showModal()/close())`：**浏览器原生 top-layer、
  焦点陷阱、背景 inert、Esc `onCancel`**；`::backdrop` 承载 32% scrim
  （`--md-scrim` 由 tokens 注入）。backdrop 点击判 `e.target === dialog`。
- `MaterialSnackbar` 改 `popover="manual"` + `showPopover()`：top-layer
  但非 modal，对应 Android Snackbar 语义。
- DatePicker / TimePicker 是内联卡片，本就不是弹层，未误改。
- **真跑证据**：`dialog[open]` ✅ · `matches(':modal')` ✅ ·
  `::backdrop` 32% ✅ · 焦点落在 dialog 内 ✅ · Esc 关闭 ✅ ·
  `:popover-open` Snackbar ✅。

## 8.4 ④ ListView recycling → `content-visibility` + 虚拟窗口

- `MaterialListItem` 接 `content-visibility:auto` +
  `contain-intrinsic-size:auto 48px`，视口外 item 跳过布局/绘制。
- 新增 `MaterialVirtualList`：按 `scrollTop / itemHeight` 算可见窗口 +
  overscan=4，只挂载可见区间；200 项长列表 DOM 节点数恒定。
- 展示页新增 `06b. Web-Native Capability Parity` 示范区。
- **真跑证据**：`contentVisibility === 'auto'` ✅ ·
  滚到底渲染 `row 200` ✅ · **DOM 节点 10 → 10（items=200）** ✅。

## 8.5 唯一真边界：RenderThread 阴影 → 曲线 + 双光源极限逼近

- `getMaterialShadowCss(dp)` 从线性经验值改为按 **Material elevation spec
  key / penumbra / ambient 三层曲线**：blur 与 alpha 随 dp 变化（高海拔
  更扩散而非更黑）。
- 新增 `getMaterialShadowFilter(dp)`：方向性 key light（偏下）+ 全向
  ambient 的双 `drop-shadow`，比 box-shadow 更接近 RenderThread 投影语义，
  在 `MaterialDialog` 上启用，实测 `filter` 含 `drop-shadow` ✅。
- **仍如实保留 `web-boundary`**：Web 没有原生双光源投影管线，这是
  Web 能做到的极限，不是逐像素一致。MD2 elevation-overlay 公式仍是精确移植。

## 8.6 令牌全量复核（从"抽查"升级）

`docs/TOKEN-AUDIT.md`：MDC-Android `1.4.0` **47 份** `dimens/colors/styles`
+ AOSP `8.1.0_r1` **4 份** XML 落库，26 个关键 resource name 逐一检索，
**22 项命中且值一致**，4 项未命中如实标 ◇（来自 M3 规范或上游命名不同，
不编造真源名）。`exact-port` 9 条不再停留在"抽查关键值"。

## 8.7 验证总表

```
tsc --noEmit                EXIT=0
vite build (BASE=/md1-md2-port/)  EXIT=0
Chrome 153 + Playwright 子路径真跑  26 项断言全绿
  9-patch 4 · AVD 4 · dialog/popover 6 · 虚拟列表 3
  · manifest 2 · 生成/reduced-motion 2 · 零错误 3 · 信息 1
JS errors 0 · 请求失败 0 · HTTP>=400 0 · WebGL2 true
```

## 8.8 仍存限制（不粉饰）

- `web-boundary` 阴影是 Web 极限逼近，不是 RenderThread 逐像素一致。
- 26 个 resource name 中 4 项未在真源集命中，已标 ◇，不宣称"全部逐字验证"。
- Chrome 的 computed `r` 不随 SVG geometry 动画变化，RadioButton 主路径
  改用 scale+alpha（与 AOSP 一致），`r` 仅作渐进增强。
- 浏览器交互覆盖典型路径 + 4 张截图，未遍历 157 个按钮的全部状态。
- Google Fonts 外链在受限网络下仍可能失败，CSS 已声明 Roboto→system-ui 回退。


---

# 九、第 43 轮 · 阴影：路径 B（SVG filter 双路光源 + 真实轮廓）

## 9.1 为什么三层 box-shadow 不是终点

AOSP Skia `SkShadowUtils::DrawShadow` 的签名是
`(path, z, lightPos, lightRadius, **ambientColor**, **spotColor**, flags)`——
**两** 路光，不是三层。第 42 轮把 Material elevation spec 的
key / penumbra / ambient 三层曲线搬过来，其实是把 spot 又拆成了两层，
方向上反而离真源更远。

更关键的是形状：`box-shadow` 只认 border-box 矩形，元素有 `clip-path`、
透明 PNG、伪元素尖角时一律框成方影；`drop-shadow()` 虽扫 alpha 通道，
但一次只给一个光源一个偏移。MDN 与 CSS-Tricks 都明确这个边界。[citation:50][citation:70]

## 9.2 落地的实现

`src/aosp/shadowFilter.tsx`：

```
filter: url(#md-elev-N)   →  作用于任意 HTML 元素（MDN 明确支持）[citation:63]
  SourceAlpha            →  元素渲染后的真实 alpha 轮廓
    ├─ key light:  feGaussianBlur → feOffset(dy) → feFlood(alpha) → feComposite(in)
    └─ ambient:    feGaussianBlur → feFlood(0.12) → feComposite(in)
  feMerge: [keyShadow, ambientShadow, SourceGraphic]
```

- **两路正对应 `ambientColor` / `spotColor`**；key 的 blur/alpha/dy 随 dp 变化，
  ambient 无偏移、全向扩散。[citation:48][citation:75]
- `colorInterpolationFilters="sRGB"` 规避 linearRGB 的颜色/alpha 偏色；
  filter region 放大到 `-60% / 220%` 防大 dp 阴影被裁。[citation:65]
- `SourceGraphic` 直接 merge 回去、**不经采样变换**，文字不被糊（截图已核）。
- 25 个整数档（0~24dp）一次挂在 App 根节点；`getMaterialShadowStyle(dp, enabled)`
  统一替换全部 31 处调用，5 类条件分支（`outlined` / `isMd1` / `progress>0.85` 等）
  用 `enabled` 参数承接，不留半新半旧。
- **能力探测**：`CSS.supports('filter','url(#...)')` + `'filter' in style`。
  失败则原样回退到第 42 轮三层曲线；`?shadowFallback=1` 可强制回退做对照。

## 9.3 边界为什么仍然保留（且移到了更准的位置）

`web-boundary` **不撤**，但理由从「Web 画不出双光源」改成：

> Web 没有 **场景级** RenderThread 管线——Z 排序、阴影由父级绘制、
> 低海拔兄弟视图被遮挡、系统光源位置与半径、View outline 参与投影几何。
> `AmbientShadow.cpp` / `ShadowTessellator.cpp` 是拿轮廓多边形逐顶点算射线、
> 外扩、生成 alpha 三角形带的真·几何投影，不是模糊叠加。[citation:68][citation:75]

SVG filter 已经把「两路独立合成 + 真实轮廓」这两件事做到了 Web 能给的上限；
剩下的是场景图语义，不属于 CSS filter 的能力域。MD2 elevation-overlay
表面合成公式仍是精确移植。

## 9.4 全量核查（按第 40 轮新纪律：改哪块就核查哪块）

| 项 | 结果 |
|---|---|
| 阴影 API 调用 | 16 文件 / **31 处**全量替换，旧 API 仅剩回退引用 |
| 条件分支 | 5 类全部由 `enabled` 承接，无遗漏 |
| dp 取值 | `elevationSteps [0,1,2,4,6,8,12,16,24]` + 硬编码 1/2/4/6/8/16 全覆盖 |
| 布局风险 | sticky header / `<dialog>` top-layer / `popover` / 焦点陷阱 / Esc 全部回归 |
| 过渡动画 | 3 处 `transition` 同时兼容 `box-shadow` 与 `filter` |
| 回退链路 | `?shadowFallback=1` 实测走三层 box-shadow、filter=none、零错误 |
| tsc / build | 均 EXIT=0 |
| Chrome 153 + Playwright | **36/36** 断言全绿（含第 42 轮 9 项回归） |
| 零错误 | JS errors 0 · 请求失败 0 · HTTP≥400 0 |

## 9.5 实证：透明星形对照

展示页 `06b` 加了一组并排对照：同一个透明星形 8dp，
左侧 `filter: url(#md-elev-8)` 影子跟随星形轮廓，
右侧 `box-shadow` 只能框出矩形。这是「真实 alpha 轮廓」从纸面声明
变成可见证据的一步，也顺带解释了为什么用户不会拿放大镜看、但机制确实不同。

## 9.6 仍存限制（不粉饰）

- 仍是 Web 极限逼近，非 RenderThread 逐像素一致（理由见 9.3）。
- SVG filter 走离屏 RGBA 中间图；静态卡片无感，**高频动画 / 长列表大量实例**
  需按性能实测收敛（相关资料也提示 filter 在动画中代价更高）。[citation:50][citation:58]
- filter 参数不能靠 CSS 插值动画，dp 变化是**换档**而非连续插值；
  当前组件都是静态 elevation，未受影响。
- `filter` 使元素成为 containing block / stacking context；已对 sticky、
  top-layer、popover 逐项回归通过，但新增 fixed 后代时需重新核查。
- 26 个 resource name 中 4 项未在真源集命中，`TOKEN-AUDIT.md` 已标 ◇。

## 第 44 轮（2026-12-05）· MD1/MD2 全量核查

详见 `docs/AUDIT-R44.md`。要点：Android ARGB 字面量误当 CSS 导致 MD1 顶栏文字完全透明；窄屏顶栏与长路径溢出；MD1 rail / MD2 accent 浅色文字重合；两代 Switch 共用 AVD 实现已按 MDC 1.4.0 真源分离；折叠补 aria 与分代指示；清理 AI Studio 模板与 `esbuild` 依赖冲突。真 Chrome + Playwright 6 视口 × 4 主题 **126/126**，`tsc` 0、生产构建通过。


---

## 第 45 轮（2026-12-06）· 逼近 Web 极限 + 易迁移性

完整报告：`docs/AUDIT-R45.md`，证据 `docs/verify-r45*.json`（三套合计 **202 项 / 0 失败**）。

- §9.6 的三条阴影限制逐条处理：`feComponentTransfer` gamma 衰减 + key dx +
  `@property --md-elev-dp` 连续插值双通道（静止 SVG 精确轮廓 / 交互 drop-shadow 可插值）。
- 折叠改 `interpolate-size` 原生 `height 0→auto`；dialog/popover 加
  `@starting-style` + `allow-discrete`；Tooltip 改 CSS Anchor Positioning；
  根容器加 Container Queries；状态层改 `color-mix()`；AVD 补 SMIL 回退。
- `<html data-generation data-theme-mode>` 同步，主题块声明 `color-scheme`，
  原生控件/滚动条随主题切暗（此前暗色下仍是亮控件，属真实缺陷）。
- 移除 Google Fonts 外链，实测外链请求 0 → §七「Google Fonts 外链」这条限制消除。
- 令牌唯一真源 + `npm run tokens` 零依赖生成 `tokens.css` / `tokens.json` (DTCG) /
  `tokens.manifest.json`；`src/index.ts` 单一入口 + `package.json exports`；
  `public/examples/vanilla.html` 零框架可运行（`file://` 直开）；
  `docs/MIGRATION.md` 三种接入方式；验证脚本归档 `scripts/`。
- **明确取舍**：View Transitions 能力已探测、CSS 规则就位，但状态切换保持同步 commit
  （实测把 setState 塞进 VT 回调会让状态滞后一拍，回归 20 项失败）。理由见 R45 §四。
- §五「唯一真边界（场景级 RenderThread 管线）」**不撤**；§9.6 的「换档 /
  无连续插值」与 §七的「Google Fonts 外链」两条已消除。


---

## 第 46 轮（2026-12-06）· MD2 Switch 打开态贴右缘

完整报告 `docs/AUDIT-R46.md`，证据 `docs/verify-r46-switch.json`（合计 219 项 / 0 失败）。

- 用户给的紫色当前状态图与 Android 11 系统图做像素比对：项目 Active thumb 右缘比轨道右缘少 30px（≈4dp），系统图差 2px（阴影/抗锯齿）。
- 拉 `android-11.0.0_r48` 与 `android-8.1.0_r1` 真源逐字节对比：track XML / 色表 / thumb AVD / 样式 / `getThumbScrollRange()` / `draw()` **全部一致**，11 相对 8.1 **无几何微调**；差异只在 BlendMode / 无障碍 / 内建属性。真源落 `docs/reference/aosp-11.0.0_r48/`。
- 源码 `Switch.java:1425-1442 / 1415-1423 / 1270-1303` + `switch_track_material.xml` 的 4dp inset 给出：checked 时 thumb 右缘 == track 可见右缘。
- 根因：行程被写死 `12px`（只对 44dp 的 MD1 成立），MD2 48dp 应为 `16`。改为按 `controlW - 4 - thumbDiameter - haloPad` 推导；MD1 结果不变，无回归。
- 新增 `scripts/verify-switch-geometry.cjs`：真浏览器量 `getBoundingClientRect`，两代 × 开/关/往返 17 项，MD2 打开态 `track.r - thumb.r = 0.00`。
- §五「唯一真边界」不撤；第 45 轮 202 项 + 本轮 17 项全绿。


---

## 第 47 轮（2026-12-06）· 全量中文化 + 二代弹性 AVD

完整报告 `docs/AUDIT-R47.md`，中文速览 `docs/中文速览.md`，
证据 `docs/verify-r47-avd.json` / `docs/verify-r47-i18n.json`
（六套合计 258 项 / 0 失败）。

- 页面 266 处展示文案中文化；HTML `<html lang="zh-CN">` / title / meta 全中文；
  `tokens.ts` 的移植清单描述与动态 toast 一并翻译。技术标识保留英文。
- 找回 AOSP `animated-selector` 弹性动画：`btn_radio_to_on_mtrl_*` 的
  1.5 倍过冲 / 外环反向 / 笔画 2→18→2，`btn_checkbox_to_checked_*` 的
  .9 挤压回弹。A8.1 与 A11 的勾选 / 单选动画资源逐字节一致，故两代共用。
  第 50 轮全量审计：真源已补齐为 A11 31 份 + A8.1 对照 31 份（30 一致 / 1 差异，
  差异为 `switch_track_material.xml`），详见 `COVERAGE.json`。本行「41 份」为当时快照。
- 中文化后四套验证脚本 15 处文本选择器改 data 属性，回归不降级。
- §五「唯一真边界」不撤；第 46 轮 219 项 + 本轮 39 项全绿。


---

## 第 48 轮（2026-12-06）· CheckBox 底版实心化 + 折角生长

完整报告 `docs/AUDIT-R48.md`，证据 `docs/verify-r48-checkbox.json`
（七套合计 324 项 / 0 失败）。

- 用户指出第 47 轮仍漏两层 morph，核对真源属实：`box_inner_merged` 内孔
  14×14→0.05（166ms）+ `box_outer.fillAlpha` 199ms 交接 =「变粗成实心」；
  `box_outer.pathData` 折角 `M -2.0,5.00001525879` 200ms 静止 + 300ms 展开
  =「从折角生长」。
- 6 份 morph + 2 份 vector 与 `android-8.1.0_r1` 逐字节一致，故两代共用。
- 组件三层重构，勾改用 `stroke-dashoffset` 不再依赖 CSS `d` morph；
  清掉死选择器 `.is-init-*.md-avd-check`。
  > **第 49 轮已取代**（见下文）：改回 CSS `d` morph 直接渲染真源 pathData。
- 按纪律对被改动板块全量核查：真源 / CSS / 逐帧 / 四主题 / disabled /
  连点 / 能力回退共 61 项。§五「唯一真边界」不撤。


---

## 第 49 轮（2026-12-06）· 视觉逐像素对齐

完整报告 `docs/AUDIT-R49.md`，证据 `docs/verify-r49-visual.json`，
八套合计 **398 项 / 0 失败**。

- 用户允许实现方案绕道、要求视觉尽可能一致 → 撤掉全部「Web 近似」。
- AOSP 四条 morph 的 from/to 命令串一致，故把**原始 pathData** 直接放进
  CSS `d: path()` 逐像素插值；group transform 在构建期烘焙进坐标。
- 勾改为真源 fill path 的反向子路径挖空（露出表面色）；
  尺寸按 32dp drawable 修正为 18×18px；RadioButton stroke 18 的裁切与 AOSP 一致。
- 多属性拆独立 animation 以对齐真源毫秒级时序；`d` morph 缺失时形状落终态，
  其余三段动画照常。
- `scripts/gen-avd-paths.py --check` 保证 TS/CSS 常量不漂移；
  新增像素级视觉对齐专项 45 项。§五「唯一真边界」不撤。


---

## 第 50 轮（2026-12-06）· 全量审计与忽略项补齐

完整报告 `docs/AUDIT-R50.md`，真源清单
`docs/reference/aosp-11.0.0_r48/COVERAGE.md` / `COVERAGE.json`，
元审计证据 `docs/verify-audit.json`。八套浏览器**合计 415 项 / 0 失败**。

按用户「全量审计，有忽略的补齐」逐项复核，共处理 5 类 16 项：

1. **真源层**：删除 4 份 `404: Not Found` 假文件（早期猜错 interpolator 命名），
   补入 2 份真实 interpolator；A8.1 对照 12 → 31 份，现 A11 31 + A8.1 31 = 62 份，
   无空文件 / 缺对照 / 孤立对照。MDC 参考仍 47 份。
2. **口径更正**：全量比对发现 **30 份一致 / 1 份实质差异** ——
   `switch_track_material.xml` 在 A8.1 是 color `<selector>`、A11 改为
   `14dp/7dp/4dp` 的 `<layer-list>` drawable。此前「两代几何与动画资源逐字节
   一致」为过度概括；勾选 / 单选资源全部一致，第 49 轮形状结论不受影响。
   R48 的「47 份副本」、R47/AUDIT 的「41 份」均为当时快照，已标注。
3. **过时文案**：CSS ① 注释、页面可见的 `tokens.ts` notes、§8.2 历史表格
   改为第 49 轮口径；R47 / R48 开头加审计指针，历史正文保留原貌。
4. **验证盲区**：视觉专项 45 → 60 项（动画中间帧像素、RadioButton stroke 18
   脉冲、MD1/MD2 开关轨道分支、disabled）；复选框 85 → 87 项（133ms 保持段）。
   发现 MD2 是 MDC 固定胶囊、只有 MD1 有 AOSP AVD 轨道形变，已分别断言。
5. **证据约定**：`docs/verify-*.json` 按套件命名、内容为最近一次生产运行结果，
   已在 `COVERAGE.md` 写明；新增 `npm run verify:audit` 静态元审计，
   覆盖真源 / 文档 / 脚本入口 / pathData 常量 / dist↔public / 凭据泄露。

§五「唯一真边界」（场景级 RenderThread 双光源阴影）不撤。

---

## 第 51 轮 · drop-in 自包含化（2026-12-06）

按用户「两个仓库的 drop-in 工作都做好」指令，本仓新增 `drop-in/` 自包含包，
并把 `src/aosp/*` 与 `src/components/material/*` 收敛为单一实现的转发壳；
图标由 `lucide-react` 换成内联自绘 SVG，全仓零 npm 图标包。
**零 AOSP 取值改动**（`tokens.ts` 源 sha `25cfbae5243e2015` 不变）。
`npm run verify:dropin` 挂进 prebuild 阻断漂移；Chrome + Playwright
两仓合计 **27 断言全绿**（含「只复制 drop-in 到全新项目」的裸宿主）。
完整报告 `docs/AUDIT-R51.md`，证据 `docs/verify-r51-dropin.json` /
`docs/verify-r51-browser.json` / `docs/screenshots/r51-*.png`。
§五「唯一真边界」不撤。

## 第 53 轮 · 宣传片截图实证：MD2 形状主题与折角 Toast 溯源（2026-12-13）

> 用户 2026-12-13 提供 2018 年 Google「Material makes it possible」宣传片的 5 张截图，
> 要求把考证并入本求证文档。完整报告 `docs/AUDIT-R53.md`，原图 `docs/screenshots/r53-reel-*.jpeg`。

**结论先行：用户记忆成立，且此前取证留口撤销。** 在此前的折角 Toast 溯源里写过
「宣传片逐帧文字记录里没有『折角』的明确记载，只能当成最可能的记忆来源」；
本组截图直接给出画面实证，该留口不再需要。

1. **最强证据是形状族四连演示**（`r53-reel-05`）：圆角方块 → **右上角 45° 直切矩形** →
   双圆角白卡 → 直角白卡。第二个与老版 `frostwaste-md3e` Toast 的
   `polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)`
   **同构且同角位**。这不是「应用里碰巧有个折角」，而是宣传片把**逐角 CUT 当成形状系统能力专门演示**。
2. **真源闭合**：MDC 1.4.0 `CutCornerTreatment.java` 的 KDoc「cuts or clips the original
   corner of a shape with a straight line」，新角在 `(size,0)` 与 `(0,size)` 连线；
   `ShapeAppearanceModel.java:512-536` 的 `cornerFamily` 默认 `ROUNDED`、
   `cornerFamilyTopRight` 等逐角覆盖，即「其余圆角 + 单角直切」的官方能力。
   Shrine 官方 study 的「asymmetrical shape, as it has a **single cut corner**」`Cut 24dp;0dp`、
   8dp 切角菜单、4dp 切角 FAB、Angled corners 按钮，与截图 ①③④ 逐项对上。
3. **精确化此前概括**：宣传片同时演示 **straight cut**（文章页标签右下直切、色板卡片左上单切角、
   形状族第二个）与 **curved cut / 自定义 edge**（玫红菜单按钮左侧单曲边），二者不可笼统混称；
   老版 Toast 属于前者。
4. **MDC Snackbar 默认仍是纯圆角**：本仓 `docs/reference/mdc-1.4.0/snackbar-dimens.xml`
   的 `mtrl_snackbar_background_corner_radius = 4dp`、`design_snackbar_background_color = #323232`，
   无任何切角资源。因此「圆角 + 单角折角」是 Material Theming 的 **shape theming 品牌化用法**，
   不是组件出厂皮肤；老版 CSS 注释自证「二次转化：不做胶囊，做带轨道刻度的信号条」。
5. **与本仓关系**：本仓不含该折角 Toast 实现（第 52 轮修的是 Snackbar 边距与圆角分代）；
   本轮只把宣传片实证与真源链条归档，供 `md1-md2-port` 与 `frostwaste-md3e-aosp17`
   两仓共同溯源。`frostwaste` 侧第 15 轮已把折角做成可切换开关。

**边界清单不变**：§五「唯一真边界 RenderThread 阴影」不撤；§8.8 仍存限制不撤；
第 50 轮「真源副本 62 份 / 30 份一致」口径不变；本轮**零 AOSP 取值改动、零组件代码改动**，
浏览器套件 477 项口径不变；元审计实测 **87 项 / 0 失败**（第 52 轮记 84 项为当时口径，证据文件增至 15 份使断言数增长）。
