# 第 45 轮 · 逼近 Web 极限 + 易迁移性（2026-12-06）

对象：`ariefenv-hash/md1-md2-port`。承接第 44 轮（ARGB / 响应式 / 对比度 / 两代 Switch 修复，
126 项全绿）后的进一步升级。

用户指令：**确保一切取舍尽可能逼近 Web 极限，同时升级易迁移性**。
本轮不改 Android 真源取值，只把「Web 侧能做到但之前止步于此」的部分推到能力上限，
并把包拆成三种可被外部项目直接取用的粒度。

---

## 一、能力矩阵（Chrome 153 真浏览器实测，非查文档推断）

`docs/evidence-r45/webcaps.json`，由 `scripts/probe-caps.cjs` 生成。

| 能力 | 实测 | 本轮是否落地 |
|---|---|---|
| `d: path()` AVD 形变 | ✅ | 已用；并补 SMIL 回退 |
| `interpolate-size: allow-keywords` | ✅ | 折叠 `height 0→auto` 原生过渡 |
| `calc-size()` / `field-sizing` | ✅ | 探测留档（不强行使用） |
| `anchor-name` / `position-anchor` / `anchor()` | ✅ | Tooltip 原生锚定 |
| `view-transition-name` / `startViewTransition` | ✅ | 规则就位，**状态切换不耦合**（见 §四） |
| `transition-behavior: allow-discrete` / `@starting-style` | ✅ | dialog / popover 进入动画 |
| `light-dark()` / `color-mix()` | ✅ | 状态层由主色实时派生 |
| `content-visibility` / `container-type` | ✅ | 列表回收（第 42 轮）+ 容器查询 |
| `@property` / Typed OM / `computedStyleMap` | ✅ | `--md-elev-dp` 可插值注册 |
| `filter: url()` / `drop-shadow()` | ✅ | 阴影双通道 |
| `popover` / `showModal` / Navigation API / Highlight API | ✅ | 已用或留档 |
| `shape()` / `offset-path: shape()` / Paint Worklet | ❌ | 不用，不假装支持 |
| `:has()` 单参 `CSS.supports` 写法 | 探测写法返回 false | 属调用形式问题，未据此下结论 |

> 所有判定集中在 `src/aosp/webCaps.ts`，**零 UA 分支**；能力快照序列化到
> `<html data-web-caps>`，CSS 层据此渐进增强，能力缺失时功能不减少。

---

## 二、Web 极限：逐项把「取舍」往前推

### ① 阴影：从「换档」升级为「gamma 衰减 + 连续插值双通道」

第 43 轮把阴影推到 SVG `SourceAlpha` 双光源 + 真实轮廓，但 §9.6 留了三条限制：
filter 参数不能插值、dp 变化靠换档、静态卡片离屏代价。本轮逐条处理：

- **几何衰减**：key / ambient 两路各加 `feComponentTransfer` 的
  `feFuncA type="gamma"`，`exponent` 随 dp 从 1.08→1.18 / 1.02→1.07，
  逼近 `ShadowTessellator` 的多边形外扩衰减（边缘不是线性糊开）。
- **光源方向**：key 补 `dx = dp × 0.12`（系统光源偏左上 → 投影略偏右下），
  不再只是正下方。仍是**两路**，与 `SkShadowUtils::DrawShadow` 的
  ambient / spot 语义一致，没有为了"更像"擅自加第三路。
- **连续插值**：`getMaterialShadowStyle()` 改为输出 `--md-elev-dp` /
  `--md-elev-url` + `filter: var(--md-elev-mode, var(--md-elev-url))`。
  `@property --md-elev-dp { syntax: '<number>' }` 让它可插值。
  - **静止态** → `--md-elev-mode: var(--md-elev-url)`，仍是 SVG 双光源 + gamma 精确轮廓。
  - **交互态**（`data-md-elev-animating="true"`，由 Button / FAB / Card 的 hover 驱动）
    → 切到三层 `drop-shadow()` 链（key / ambient / 远场长尾），dp 连续过渡而非换档。
  - 内联 `transition` 同步追加 `--md-elev-dp`，否则会被组件原有简写覆盖（实测踩过，已修）。
- **性能与系统偏好**：`will-change: filter` 只给交互态；`forced-colors` 下阴影整体关闭；
  `prefers-reduced-motion` 下关过渡与 `will-change`。

**仍未撤的真边界**：Web 没有场景级 RenderThread 管线（Z 排序、父级绘制、
兄弟视图遮挡、View outline 参与投影几何）。这是能力域之外，不是实现偷懒。

### ② 折叠：`height: 0 → auto` 原生过渡

第 44 轮给折叠补了 `aria-expanded`，但展开是条件渲染、瞬间出现。
本轮改为常驻 DOM + `data-expanded` + `.md-native-expand`：

```css
.md-native-expand { interpolate-size: allow-keywords; height: 0; overflow: clip; opacity: 0;
                    transition: height 200ms ..., opacity 160ms; }
.md-native-expand[data-expanded="true"] { height: auto; opacity: 1; }
@supports not (interpolate-size: allow-keywords) { /* 退回 display 切换，功能完整 */ }
```

不用 JS 量 `scrollHeight`、不写 max-height 魔法数。实测中间帧高度介于 0 与终值之间
（`docs/verify-r45.json` 的 `fold-height-animates`）。

### ③ `<dialog>` / popover：`@starting-style` + `allow-discrete`

`display` / `overlay` / `::backdrop` 全部原生可过渡，进入淡入缩放、
backdrop 从透明渐变到 32% scrim。不再靠 JS 加 class 做两帧切换。
实测 `transition-behavior` 含 `allow-discrete`，settled 后 backdrop 仍为
`rgba(0,0,0,0.32)`（第 44 轮 ARGB 修复未被回归）。

### ④ 主题根：`color-scheme` 原生驱动

`<html data-generation data-theme-mode>` 与 React 状态同步；
`tokens.css` 里每个主题块声明 `color-scheme: light|dark`。
滚动条 / `input` / `select` / `::selection` 由浏览器切暗，**零 JS**。
（第 44 轮之前暗色主题下原生控件仍是亮的，这是实际缺陷，本轮修掉。）

### ⑤ 状态层：`color-mix()` 实时派生

`--md-state-hover / focus / pressed / selected / --md-on-surface-secondary`
由主色 + alpha 令牌用 `color-mix(in srgb, var(--md-primary) calc(alpha*100%), transparent)`
派生。换主色只改一个变量，不再到处硬编码 `rgba(98,0,238,0.12)`。

### ⑥ Tooltip：CSS Anchor Positioning

`@supports (anchor-name: --md-a)` 块内用 `anchor-name` / `position-anchor` /
`position-area: block-start` / `justify-self: anchor-center` /
`position-visibility: anchors-visible`，替代 `left-1/2 -translate-x-1/2` 的百分比猜位，
并让浏览器自动处理翻转。不支持时原定位规则继续生效（实测计算样式确认锚定已绑定）。

### ⑦ Container Queries 与排版收敛

根容器 `container-type: inline-size`；`@container (max-width: 560px)` 让
`.md-cq-stack` 改单列，组件脱离视口媒体查询、放到任意窄容器里都自适应。
标题 `text-wrap: balance`；`pointer: coarse` 下开关/勾选框 `touch-action: manipulation`。

### ⑧ AVD 跨浏览器回退

CSS `d` 形变并非全浏览器支持。MD1 Switch 的轨道 path 现在：
- 支持 `d` → `md-avd-track` CSS 动画（Chrome 153 实测引擎 `css-d`）
- 不支持且 SMIL 可用 → `<animate attributeName="d">` 用等命令数 path 完成同一段 morph
- 都没有 → 静态终态，功能不减

`webCaps.ts` 集中探测，结果挂 `<html data-css-d-morph>` 供 CSS 收敛动画。

### ⑨ 零外链

移除 `index.html` 三条 Google Fonts `preconnect` / `stylesheet`，字体栈改本地/系统。
实测**外链请求 0、HTTP≥400 0**，`file://` 直接打开示例也能跑。
第 43/44 轮文档里"Google Fonts 外链在受限网络下可能失败"这条已知限制至此消除。

---

## 三、易迁移性：三种粒度，都不绑架你的构建链

| 方式 | 依赖 | 交付物 |
|---|---|---|
| ① 纯 CSS 令牌 | 1 个 `.css`，零 JS | `public/tokens.css` + `public/examples/vanilla.html` |
| ② React 源码 drop-in | React 19 + 1 个 CSS | `src/index.ts` 单一入口 + `src/aosp/` + `src/components/material/` |
| ③ 整站 | `npm install && npm run build` | 现有展示站 |

### 令牌唯一真源，三份产物不可能漂移

```
src/aosp/tokens.ts   ← 人写的唯一真源
      │ npm run tokens（Node 24 --experimental-strip-types，零第三方依赖）
      ├─→ src/aosp/tokens.generated.css   React 应用 import
      ├─→ public/tokens.css                纯 CSS 分发（4 主题 × 125 变量）
      ├─→ public/tokens.json               W3C Design Tokens (DTCG)
      └─→ public/tokens.manifest.json      源 sha256 / 变量数，CI 可查 stale
```

生成器直接 `import` TypeScript 源，不复制数值、不用正则解析。
`prebuild` 自动跑 `tokens`，`public/tokens.manifest.json` 的 `sourceSha256Prefix`
可用于 CI 断言产物未过期。

> 命名坑已修：生成器初版把 `colorPrimary` 写成 `--md-color-color-primary`，
> 导致根背景 `var()` 解析失败、暗色对比度回归 12 项。现统一为
> `--md-color-primary` / `--md-color-on-primary`，并给高频项建
> `--md-primary` / `--md-on-primary` 别名。

### 其它

- `src/index.ts` 汇总导出全部组件、令牌、阴影工具、主题上下文；
  `package.json` 加 `exports` 映射（`.` / `./tokens.css` / `./tokens.json` / `./src/*`）。
- `docs/MIGRATION.md`：三种接入方式 + 变量名速查 + 依赖清单 + 保真边界。
- `public/examples/vanilla.html`：**零框架可运行示例**，`file://` 双击即开，
  4 主题切换、原生控件随 `color-scheme` 变暗、`color-mix` 状态层全部可见。
- 展示页 manifest 区新增 `tokens.css` / `tokens.json` / 零框架示例三个入口。
- 清理：包名 `md1-md2-port`、移除 `esbuild` 冲突与 AI Studio 模板残留（第 44 轮已完成）。
- 可复现验证脚本归档到 `scripts/`（responsive / tokens / web-limits / probe-caps），
  Playwright 依赖优先项目内、其次本机预装，沙盒与 CI 都能跑。

---

## 四、明确取舍（不粉饰）

1. **View Transitions 不接管状态更新**。能力已探测、`::view-transition-*` 规则已就位，
   但实测 Chrome 153 / headless 下 VT 回调异步、页面不可见时可能不执行，
   把 `setState` 塞进回调会让主题状态滞后一拍（自动化与 a11y 读到旧值，
   实测回归 20 项失败）。**状态即时性是硬要求**，因此同步 commit + CSS 变量 200ms
   过渡 + `color-scheme` 原生接管；VT 规则保留给后续非状态型场景。
   这是"逼近极限"与"不牺牲正确性"之间的明确取舍，不是能力缺失。
2. **SVG filter 仍走离屏 RGBA 中间图**。静态卡片无感；高频动画走可插值
   `drop-shadow` 通道，`will-change` 只给交互态，但长列表大量实例仍需按性能实测收敛。
3. **`color-mix()` 不替代 elevation-overlay 公式**。AOSP
   `(4.5·ln(dp+1)+2)/100` 是精确移植，CSS 没有 `ln()`；需要抬升表面时调用
   `getSurfaceAtElevation(dp)`，不用 `color-mix` 近似糊弄。
4. **Anchor positioning 是渐进增强**。`@supports` 包住，不支持时原百分比定位继续生效；
   只验证到计算样式绑定与规则命中，未在所有浏览器上逐像素比位置。
5. **SMIL 回退在 Chrome 153 未被触发**（该浏览器 `css-d` 可用），代码路径已接线并由
   `webCaps` 判定，但本轮证据不含 Firefox/Safari 实机截图。
6. **disabled 文字 1.88 对比度 / TimePicker SVG 圆上白字** 仍是第 44 轮已说明的
   AOSP 原值与工具误报，本轮不改。
7. **MD1 的 NavigationRail / Chip** 仍是不属于 AOSP 8.1 的展示用「诚实边界」渲染。

---

## 五、验证（真 Chrome + Playwright，全部落盘可复现）

| 套件 | 项数 | 结果 | 证据 |
|---|---:|---|---|
| 响应式 / 对比度 / Switch / 折叠 / dialog 回归 | 126 | **0 失败** | `docs/verify-r45-responsive.json` |
| 令牌同源 / color-scheme / 零外链 / vanilla 示例 | 24 | **0 失败** | `docs/verify-r45-tokens.json` |
| 第 45 轮 Web 极限专项（能力矩阵 / CSSOM / 阴影 gamma / 连续高程 / 折叠中间帧 / starting-style / anchor / color-mix / AVD 引擎） | 52 | **0 失败** | `docs/verify-r45.json` |
| 合计 | **202** | **0 失败** | |

- `tsc --noEmit` EXIT=0
- `VITE_BASE_PATH=/md1-md2-port/ vite build` 通过；生产产物在子路径静态服务下
  复跑三套验证同样全绿
- 6 视口（320/375/414/768/1024/1280）× 4 主题：pageerror 0、console error 0、
  外链请求 0、HTTP≥400 0
- 能力矩阵：`docs/evidence-r45/webcaps.json`

`?shadowFallback=1` 回退链路、第 44 轮 126 项断言全部保留并复跑通过。
