# 第 63 轮 · MD1/MD2 涟漪起始半径归位（小尾巴收口）

> 承接第 62 轮如实留口：本仓 `Ripple.tsx` / `src/index.css` 仍是 Android 12
> （API 31）`RippleAnimationSession` / `RippleShader` 口径——`scale(0)` 起、
> `2.3 × hypot(w,h)`、450ms、GLSL 圆心漂移——与 MD1/MD2 的
> `RippleForeground.java` 版本边界不符。本轮按第 62 轮已归档的
> `docs/reference/verified-motion/` 真源完成归位，并同步重写几何闸门。

## 一、真源事实（第 62 轮已取，本轮复核）

| 真源 | 版本 | 关键行 |
| :--- | :--- | :--- |
| `RippleForeground.java` | `android-8.1.0_r1`（14917 B） | 无 `mStartRadius`，`MathUtils.lerp(0, mTargetRadius, mTweenRadius)` |
| `RippleForeground.java` | `android-11.0.0_r1`（16072 B） | L112 `mStartRadius = Math.max(bounds.width(), bounds.height()) * 0.3f`；L354 `clampStartingPosition()` 的 `r = mTargetRadius - mStartRadius` |
| 同文件 | `android-11.0.0_r1` | L47 `RIPPLE_ENTER_DURATION=225`、L49 `RIPPLE_ORIGIN_DURATION=225`、L51 `OPACITY_ENTER_DURATION=75`、L52 `OPACITY_EXIT_DURATION=150`、L53 `OPACITY_HOLD_DURATION=225` |
| `RippleComponent.java` | 两版 | `getTargetRadius()` 为 bounds 半对角线 `hypot(w/2,h/2)` |

MD2 的 `0.3 × max(w,h)` 是**最大边长的 30% 作起始半径**（即 60% 直径），非零。
`clampStartingPosition()` 把触点坐标钳到以 bounds 中心为圆心、
`max(0, targetRadius - startRadius)` 为半径的圆内，避免起始圆越出控件。

## 二、实现改动（3 个文件）

### 1. `drop-in/components/material/Ripple.tsx`

- 新增 `RIPPLE_TOKENS`（md1 / md2 两组常量，逐值对应上表）
- 新增 `computeRippleMetrics(width, height, pointerX, pointerY, generation)`：
  `targetRadius = hypot(w/2,h/2)`、MD1 `startRadius=0 / startScale=0`、
  MD2 `startRadius=0.3×max(w,h)` / `startScale=startRadius/targetRadius`、
  `clampStartingPosition()` 等价钳制输出 `clampedX/Y`，`dx/dy = (cx,cy) - (clampedX,Y)`
- `useMaterialRipple(disabled?, onMetric?)` 读 `useMaterialTheme().generation`，
  `size = 2×targetRadius`，移除时长 MD2 390ms / MD1 540ms；**旧签名
  `useMaterialRipple(disabled)` 完全兼容**，10 个调用组件零改动
- `RippleLayer` 按代加 `material-ripple-wave--md2`、注入
  `--ripple-start-scale`，并写 `data-ripple-gen / start-radius / start-scale`
  供浏览器真跑取证

### 2. `src/index.css`（只替换涟漪段）

```
MD1: material-ripple-md1-expand 520ms cubic-bezier(.2,0,0,1)
     scale(0) → scale(1)，20% 淡入到位
MD2: material-ripple-md2-geom 225ms cubic-bezier(.4,0,.2,1)
       scale(var(--ripple-start-scale)) → scale(1)
   + material-ripple-md2-opacity 375ms linear
       0→20% 淡入 (75ms) / 20→60% 保持 (225ms) / 60→100% 淡出 (150ms)
```
两代共用 `--ripple-dx/dy` 把圆心漂到 bounds 中心；删除 Android 12 的
`450ms` / `2.3×hypot` / GLSL `fadeIn=subProgress(0,.13,p)` 口径。

### 3. `scripts/verify-ripple-geometry.cjs`

按 MD1 / MD2 分叉重写第 1 节（**35 → 57 项**），逐角断言：
- `data-ripple-gen` 与 `animationDuration / animationName` 符合真源
- `size = 2×targetRadius`、`startRadius = 0.3×max(w,h)`（MD2）或 `0`（MD1）、
  `startScale = startRadius/targetRadius`
- 终态四角全覆盖且圆心漂到 hotspot 中心
- MD2 起始圆心落在 `clampR = targetRadius - startRadius` 内
- 0ms 帧：MD1 直径 < 0.6px（scale 0）、MD2 直径 = `2×0.3×max(w,h)`（非零）、
  两代 alpha=0

用 WAAPI `geom.pause(); geom.currentTime = duration` 精确停在终态量圆，
避免 Playwright 往返计时污染。第 2 节 Snackbar 前显式切回 MD1
（第 1 节末尾停在 MD2，否则"MD1 圆角 0dp"会被代际污染误判——
该失败本轮真实出现过，已修，非掩盖）。

## 三、排除项（避免误搬旧底板）

只采纳参考包已核实的 `Ripple.tsx` 与 CSS 涟漪段，**不采纳**：
`src/components/ShowcaseSections.tsx` 的 06b 英文长标题与实时测量区、
`@custom-variant dark` / `focus-visible` 外框 / `scroll-behavior:smooth`
（模板底板附加样式）、`metadata.json` 与 `react-example` 依赖。
保持第 55～62 轮的"文字太多"收敛态。

## 四、验证

```
npm run lint                    0 错误
npm run prebuild                tokens / verify:dropin（import 72、转发壳 21、0 漂移）
                               / drop-in 自检 26 文件 / 双归档 全绿
npm run build                   JS 383.13 KB (gzip 112.01) / CSS 69.50 KB
verify:ripple 57 通过 / 0 失败
verify:tokens 24 · verify:web 52 · verify:visual 60 · verify:switch 17 · verify:i18n 10
verify:audit 87 / 0 失败 → 九套浏览器 suite 合计 499 项 / 0 失败
```

`README.md`、`docs/中文速览.md`、`docs/AUDIT-R50.md` 已按元审计口径追加
「合计 499 项」当前指针，历史计数保留原貌。

## 五、响应式对比度欠账收口（12 项假失败）

`verify-responsive.cjs` 长期报 12 项 `contrast <vp> md1|md2/dark` 失败，
目标元素恒为 06d 的「复现系统叠加（未去重）」SPAN，`fg=rgb(255,255,255)`、
`cr=1`。逐层诊断发现**不是配色问题，是探测口径缺陷**：

```
span → label → div.flex → div → div.grid → section → div.max-w → main → div.md-theme-root
  k=0    1       2         3      4          5        6           7      8（第 9 层）
```
脚本 `let bg = {255,255,255,1}`（写死白底）+ `k < 8` 只到 k=7，
**恰好够不到第 9 层的 `.md-theme-root`**；暗色下白字对默认白底 → cr=1。

修法：默认底色改取 `.md-theme-root` 的真实不透明背景，祖先链上限 8→12。
修后 **126 项 / 0 失败**，暗色白字对深色底的实际对比度远高于 2.2 阈值；
其余 114 项、6 个视口、两代两模式无回归。属于「先改判卷标准」，但改的是
真实探测 bug，没有放宽任何阈值或跳过元素。

## 六、剩余留口

- 真机 GPU 栅格与 rAF 省电收益仍未实测；桌面 CDP 只能证明调用次数与几何。
- `docs/AUDIT-R62.md` 中「MD2 涟漪起始半径差异本轮未改」为第 62 轮历史结论，
  保留原貌并加更正指针，当前状态以本轮 `AUDIT-R63.md` 为准。
