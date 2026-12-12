# 第 52 轮 · 涟漪几何与 Snackbar 边距考证（AOSP 17 / MDC 1.4.0 真源）

> 用户 2026-12-12 指令：「md1 & 2 进一步考证并调整 UI，涟漪扩散貌似半径不是从零起，
> 如果源代码如此当我说没说；checkbox、radiobutton 点边缘涟漪可能扩散不全；
> 弹出的消息条等离边缘太近」。本轮逐项回源，结论如下。

## 一、涟漪起始半径：**源码确实从 0 起，按用户约定不改**

| 证据 | 位置 | 值 |
|---|---|---|
| `shader.setProgress(.0f)` | AOSP A17 `RippleDrawable.java:1008` | 初始 progress = 0 |
| `ValueAnimator.ofFloat(0f, 1f)` | `RippleAnimationSession.java:207-218` | enter 推 0 → 1 |
| `currentRadius = radius * progress` | `RippleShader.java:72` | 环半径线性随 progress |
| `scaleIn = subProgress(0., 1.0, in_progress)` | `RippleShader.java:104` | 波前半径 `in_maxRadius * scaleIn` |
| `fadeIn = subProgress(0., 0.13, in_progress)` | `RippleShader.java:103` | 0 时 alpha=0，视觉从零起 |
| `ENTER_ANIM_DURATION = 450` | `RippleAnimationSession.java:42` | 与 Web 450ms 一致 |

结论：**「半径不是从零起」在 AOSP 源码中不成立**，Web 版 `scale(0)` 是对的，本轮保留。
（GLSL `softRing` 在 progress=0 时 `thickness=0.05*radius` 会算出一个极小的外缘，
但 `fadeIn` 同时为 0，合成 alpha 为零，肉眼不可见；不构成非零起始半径。）

## 二、边缘点击扩散不全：**用户观察正确，已修**

**真因**（真浏览器 Chrome 153 实测，375×812 / DPR2，MD1 CheckBox 40×40）：

```
点击 (2,2) → 涟漪圆半径 = max(40,40)*2.2/2 = 44.0px
控件四角到圆心距离 = 2.8 / 38.1 / 38.1 / 53.7px
最远角 53.7 > 44.0  →  右下角覆盖不全
```

AOSP 语义：

- `RippleDrawable.computeRadius()`（`RippleDrawable.java:975-979`）
  = `sqrt((w/2)² + (h/2)²)`，即 **hotspot 半对角线**，不是 `max(w,h)`。
- `RippleShader.setRadius(r)`（`RippleShader.java:138-140`）
  → `in_maxRadius = r * 2.3f`（**2.3 倍**）。
- `center = mix(in_touch, in_origin, saturate(in_progress * 2.0))`
  （`RippleShader.java:107`）：**前 50% 行程从触点漂向 hotspotBounds 中心**。
- 换算 Web 圆直径：`2 × 2.3 × hypot(w,h)/2 = 2.3 × hypot(w,h)`。

**改动**：

- `Ripple.tsx`：`size = 2.3 * Math.hypot(w, h)`（旧 `max(w,h)*2.2` 废弃）；
  新增 `dx/dy = 控件中心 − 触点`，写入 `--ripple-dx/--ripple-dy`。
- `index.css` 关键帧按 GLSL 重排：0% `scale(0)`、13% 淡入到位、40% 起淡出、
  50% 完成圆心漂移且 `scale(.5)`、100% `scale(1)`；撤销旧版 70%→1 / 100%→1.05
  的 Web 自拟节奏。插值改 `cubic-bezier(.42,0,.58,1)`（Android ValueAnimator 默认
  `AccelerateDecelerateInterpolator` 等价）。
- 450ms、从 0 起、无平台近似；**没有新增任何「取舍」标注**。

## 三、Snackbar「离边缘太近」：**内边距被 CSS 清零，已按真源修**

真浏览器实测（修复前，375×812）：

```
rect = {x:37.5, y:767, w:300, h:29}
padding = "0px"         ← .md-native-snackbar[popover] 的 padding:0 覆盖了组件 px-4/py-3
bottomGap = 16px
```

**MDC 1.4.0 真源**（`docs/reference/mdc-1.4.0/snackbar-dimens.xml` / `snackbar-styles.xml`）：

| 项 | 值 | 位置 |
|---|---|---|
| `design_snackbar_padding_horizontal` | 12dp | dimens.xml:24 |
| `design_snackbar_padding_vertical` | 14dp | dimens.xml:36 |
| `mtrl_snackbar_margin` | 8dp | dimens.xml:42 / styles.xml:50 |
| `mtrl_snackbar_background_corner_radius` | 4dp | dimens.xml:41 |
| `design_snackbar_background_corner_radius` | 0dp | dimens.xml:22 |
| `design_snackbar_elevation` | 6dp | dimens.xml:21 |

**改动**：

- CSS 改为 `inset: auto 8px 16px 8px; padding: 14px 12px; width:auto;
  max-width:560px; min-width:0; margin:0 auto`；`transform` 由 `translate(-50%,0)`
  改为 `translateY(0)`（不再靠 left:50% 居中），`@starting-style` 同步改 `translateY(12px)`。
- 组件移除被覆盖的 `px-4 py-3 min-w-[300px] max-w-[560px]`；圆角仍由
  `tokens.shape.snackbarCornerDp` 分代内联（MD1 0 / MD2 4）。
- **如实标注**：`bottom: 16px` 是 Web 演示留白（避开移动端手势区与内容重叠），
  MDC 真值是四边 8dp；MD1 真源为 MATCH_PARENT 全宽贴底 0dp 圆角。
  这两处属主动演示取舍，**不是网页端平台极限**，不占用「真边界」名额。

顺带核查同类弹层：AlertDialog 24dp padding（真源 24dp ✓）、BottomSheet
`px-6 pt-3 pb-6`（24/12/24dp ✓）、Tooltip `margin: 0 0 8px`（8dp ✓），
均无「文字贴边」问题，未改动。

## 四、验证

- `tsc --noEmit` 0；`VITE_BASE_PATH=/md1-md2-port/ vite build` EXIT=0。
- 真 Chrome 153 + Playwright：涟漪点四角覆盖、圆心漂移、13%/40% alpha 节点、
  Snackbar padding / 四边留白 / 两代圆角，详见 `scripts/verify-ripple-geometry.cjs`。
- 既有 8 套回归（126 + 24 + 52 + 17 + 39 + 10 + 85 + 45 项）与 83 项元审计
  `npm run verify:audit` 全绿，无降级。

## 五、边界清单不变

场景级 RenderThread 双光源管线仍是唯一 `web-boundary`（第 43/50 轮结论）。
本轮没有把任何新项标成平台极限，也没有撤销已成立的极限。
