# 迁移指南 · MD1 / MD2 Port（第 45 轮）

目标：**把这个包拆成三种粒度，想拿多少就拿多少**，且每一种都不绑架你的构建链。

| 方式 | 需要什么 | 拿到什么 | 适合 |
|---|---|---|---|
| ① 纯 CSS 令牌 | 1 个 `.css` 文件 | 全部颜色/形状/高程/尺寸/排版令牌 + 原生 `color-scheme` | Vue / Svelte / 原生 HTML / 小程序 WebView / 设计系统 |
| ② React 源码 drop-in | React 19 + 一个 CSS 文件（见 `drop-in/`） | 全部交互组件 + 主题上下文 + 阴影引擎 | 已有 React 项目 |
| ③ 整站 | `npm install && npm run build` | 完整展示站 + 归档包 | 直接部署 / 对照取证 |

---

## 方式 ① 纯 CSS 令牌（零 JS、零构建、零外链）

```html
<html data-generation="md2" data-theme-mode="dark">
  <link rel="stylesheet" href="tokens.css">
  <style>
    .btn { background: var(--md-primary); color: var(--md-color-on-primary);
           border-radius: var(--md-shape-button-corner-dp); }
    .btn:hover { background: var(--md-state-hover); }
  </style>
```

可运行示例：`public/examples/vanilla.html`（部署后为 `/md1-md2-port/examples/vanilla.html`），
**双击 `file://` 直接打开也能跑**，不联网、不打包。

- 换主题只改 `<html>` 的 `data-generation="md1|md2"` 与 `data-theme-mode="light|dark"`。
- `color-scheme` 随主题自动切换，滚动条 / `input` / `select` / `::selection` 一并走系统暗色，**不需要一行 JS**。
- `--md-state-hover / focus / pressed / selected` 用 `color-mix()` 从主色 + alpha 令牌实时派生，换主色只改一处。
- 变量名一览：`tokens.css` 头部注释、`public/tokens.json`（W3C DTCG 格式）、`public/tokens.manifest.json`。

### 令牌名称速查

| CSS 变量 | 含义 |
|---|---|
| `--md-primary` / `--md-color-on-primary` | 主色 / 主色上的内容色 |
| `--md-secondary` / `--md-color-on-secondary` | MD1 `colorAccent` / MD2 secondary |
| `--md-surface` / `--md-color-on-surface` | 卡片表面 / 表面文字 |
| `--md-background` / `--md-color-on-background` | 页面背景 / 背景文字 |
| `--md-color-error` / `--md-color-scrim-color` | 错误色 / 模态遮罩（AOSP ARGB 已转 CSS RGBA） |
| `--md-shape-corner-small-dp` / `--md-shape-corner-medium-dp` | 2dp / 4dp 圆角 |
| `--md-elevation-card-resting-dp` / `--md-elevation-dialog-dp` | 高程档（纯数字，可直接 `calc()`） |
| `--md-dimen-min-touch-target-dp` / `--md-dimen-button-min-height-dp` | 尺寸 |
| `--md-state-hover/ focus/ pressed/ selected` | 由 `color-mix()` 派生的状态层 |

> **AOSP ARGB 陷阱**：源 XML 是 `#AARRGGBB`，CSS 8 位 hex 是 `#RRGGBBAA`。生成器从
> `tokens.ts` 读取的是**已转换的 CSS 值**，不要再手工抄 XML 字面量。

---

## 方式 ② React 源码 drop-in

> **第 51 轮起推荐直接用 `drop-in/` 目录**：整体复制一个子目录即可，
> 零 `lucide-react` / 零 `@/` alias / 零 `vite/client` 类型依赖，
> 自带 `README.md` / `example.tsx` 与零依赖自检。
> 下方保留的分步复制法仍等价有效（`src/` 已是转发壳，复制哪份都是同一实现）。


```bash
# 1. 复制这两个目录到你的 src/
cp -r src/aosp <your>/src/aosp
cp -r src/components/material <your>/src/components/material

# 2. 复制样式（两个文件，顺序不可反）
cp src/aosp/tokens.generated.css <your>/src/
cp src/index.css <your>/src/

# 3. 入口引入
#   import './tokens.generated.css';
#   import './index.css';
#   import { MaterialThemeProvider, MaterialSwitch, AOSP_TOKENS } from './index';
```

`src/index.ts` 是单一入口，汇总导出全部组件、令牌、阴影工具与主题上下文：
`import { MaterialSwitch, useMaterialTheme, getMaterialShadowStyle } from '<pkg>/src'`。

**依赖清单（就这些，无 Tailwind 运行时、无字体 CDN、无图标服务）**：

```
react ^19  react-dom ^19  lucide-react ^0.546
```

布局用的是构建期生成的 Tailwind utility class。**迁移时不需要装 Tailwind**：
生产构建的 `dist/assets/index-*.css` 已包含页面用到的全部 utility，直接把这个 CSS
连同 `tokens.css` 一起 `<link>` 即可；若你要改源码重新构建，才需要
`@tailwindcss/vite` + `tailwindcss`（devDependencies 已列）。

根节点挂一次 `<MaterialThemeProvider generation mode>` 和 `<MaterialShadowDefs />`：

```tsx
<MaterialThemeProvider generation="md2" mode="dark">
  <MaterialShadowDefs />
  <MaterialSwitch checked={on} onChange={setOn} label="Wi-Fi" />
</MaterialThemeProvider>
```

`MaterialShadowDefs` 是纯 SVG `<defs>`（0×0、`aria-hidden`），不参与布局；
若目标环境不支持 `filter: url()`，模块内 `SVG_SHADOW_SUPPORTED` 会自动回退到
三层 `box-shadow`，`?shadowFallback=1` 可强制对照。

---

## 方式 ③ 整站

```bash
npm install --registry=https://mirrors.cloud.tencent.com/npm/
npm run tokens      # 改 tokens.ts 后重生成 tokens.css / tokens.json
npm run lint        # tsc --noEmit
npm run build       # Vite；prebuild 自动跑 tokens
VITE_BASE_PATH=/your-subpath/ npm run build   # GitHub Pages 子路径
```

`public/aosp-material-port.zip` 是当轮源码归档（页脚可下载），含 `docs/reference/`
的 AOSP 8.1 / MDC 1.4.0 真源 XML 副本，便于离线逐值核对。

---

## 令牌唯一真源与再生成

```
src/aosp/tokens.ts   ← 唯一真源（人写）
        │ npm run tokens（Node 24 --experimental-strip-types，零第三方依赖）
        ├─→ src/aosp/tokens.generated.css    React 应用 import
        ├─→ public/tokens.css                纯 CSS 分发物
        ├─→ public/tokens.json               W3C Design Tokens (DTCG)
        └─→ public/tokens.manifest.json      源 sha256 / 变量数 / 4 主题
```

生成器直接 `import` TypeScript 源，不复制数值、不解析正则，所以**三份产物不可能漂移**。
`tokens.manifest.json` 里的 `sourceSha256Prefix` 可用于 CI 校验产物是否 stale。

---

## 逐值保真 vs Web 极限（迁移时别踩）

- `getSurfaceAtElevation(dp)` 用 AOSP `ElevationOverlayProvider` 的对数公式
  `(4.5·ln(dp+1)+2)/100` 精确合成，CSS 里没有 `ln()`，**不要**拿 `color-mix()`
  近似替换它；需要抬升表面时调用 JS 函数。
- 阴影是 SVG `SourceAlpha` 双光源（key + ambient）+ 真实轮廓，属于 Web 极限逼近，
  不是 `RenderThread` 逐像素一致；细节见 `docs/AUDIT.md` §9.3、`docs/AUDIT-R45.md`。
- MD1 的 NavigationRail / Chip 不属于 AOSP 8.1，是展示用的「诚实边界」渲染。
- `disabled` 文字对比度 1.88 是 AOSP `disabled_alpha_material` 原值，不是缺陷。


---

## 可复现验证（第 45 轮）

```bash
npm run tokens             # 重生成三份令牌产物
npm run lint               # tsc --noEmit
npm run probe:caps         # 探测当前浏览器的 Web 能力矩阵 → caps.json
npm run verify:responsive  # 6 视口 × 4 主题，126 项
npm run verify:tokens      # 令牌同源 / color-scheme / 零外链 / vanilla，24 项
npm run verify:web         # Web 极限专项（阴影 / 折叠 / starting-style / anchor …），52 项
```

脚本在 `scripts/`，Playwright 优先用项目依赖、否则回落本机预装路径。
证据已落盘：`docs/verify-r45-responsive.json`、`docs/verify-r45-tokens.json`、
`docs/verify-r45.json`、`docs/evidence-r45/webcaps.json`。

## 第 45 轮新增的 Web 原生能力（迁移时会自动带上）

| 能力 | 位置 | 不支持时 |
|---|---|---|
| `@property --md-elev-dp` 连续高程 | `src/index.css` + `shadowFilter.tsx` | dp 变化退为换档，画面不变 |
| `interpolate-size` 折叠过渡 | `.md-native-expand` | 退为 `display` 切换 |
| `@starting-style` / `allow-discrete` | dialog / popover | 瞬间出现，功能不变 |
| CSS Anchor Positioning | Tooltip | 保留原百分比定位 |
| `color-mix()` 状态层 | `tokens.css` 派生层 | 需自行给回退色（生成器不假设） |
| `color-scheme` | 每个主题块 | 原生控件保持系统默认 |
| SMIL AVD 回退 | MD1 Switch | 静态终态，开关功能完整 |
| Container Queries | `.md-cq-stack` | 保持原 grid |

**取舍提醒**：View Transitions 规则已就位，但主题切换为保证状态即时性不把
`setState` 放进 VT 回调，详见 `docs/AUDIT-R45.md` §四。


## 第 46 轮补充

`npm run verify:switch` 量 Switch thumb 与 track 的真实像素贴合（两代 × 开/关/往返）。
迁移时若改了控件宽度或 thumb 尺寸，**不要**再写死 `translateX(12px)`：
行程按 `controlW - trackInset - thumbDiameter - haloPadding` 推导，
与 AOSP `Switch.getThumbScrollRange()` 同源。真源见
`docs/reference/aosp-11.0.0_r48/Switch.java` 与 `docs/AUDIT-R46.md`。


## 第 47 轮补充（中文界面下的自动化）

页面已全量中文化。**不要再写按英文文本定位的 Playwright 选择器**，用稳定 data 属性：

```
[data-generation-switch="md1|md2"]   [data-theme-toggle]   [data-dialog-open]
```

`npm run verify:i18n` 会扫描全页可见文本，发现残留英文句子即失败；
`npm run verify:avd` 校验二代弹性 AVD 的时长与过冲真值。
迁移后若改动了 CheckBox / RadioButton 结构，请同步跑这两套。


## 第 48 轮补充（CheckBox 结构）

`MaterialCheckBox` 现为三层：`md-cb-hole`（变粗）、`md-cb-fill`（实心化）、
`md-cb-arm`（两条从折角出发的勾臂）。迁移后若改了结构，
跑 `npm run verify:checkbox` —— 它会用 `getAnimations().currentTime`
精确取插值帧核对 166/199/200/500ms 的每个关键节点，不依赖计时容差。
勾不再用 CSS `d` morph，无该能力的浏览器也能完整播放动画。


## 第 49 轮补充（形状来自真源 pathData）

`src/aosp/avdPaths.ts` 由 `python3 scripts/gen-avd-paths.py` 从
`docs/reference/aosp-11.0.0_r48/` 生成，**不要手工编辑**。
`src/index.css` 里的 `d: path()` 常量必须与它逐字一致，`npm run verify:checkbox`
会做交叉校验；`npm run verify:paths` 检查与真源是否漂移。

迁移时若替换了 CheckBox / RadioButton 的 SVG，请保留：
- CheckBox `viewBox="0 0 48 48"` + SVG 32×32（对应 32dp drawable）；
- RadioButton `viewBox="0 0 32 32"` + SVG 32×32；
- 两条 path 的 `fill` 走 `--md-cb-tint` / `--md-rb-tint`；
- 每条属性各自一个 animation（`d` 与 `opacity` 不要合并进同一组关键帧）。
