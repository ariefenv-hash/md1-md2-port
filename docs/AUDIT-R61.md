# 第 61 轮 · 视觉归位：系统 overscroll 圆弧光晕与带箭头加载指示器

> 口径：系统里本就有这些组件（见 `systemOverscrollComponents.ts` /
> `systemProgressComponents.ts`）。本轮不是新增玩法或逻辑重构，而是把此前
> **自绘近似的视觉形态**替换为 AOSP / androidx 真源 `draw()` 的几何等价，
> 并纠正「加载指示器」的真源归属。取证主战场为 AOSP 镜像，不以 Chromium 为主。

## 一、问题

第 55–60 轮把状态机、懒启动 rAF、真源表与命名都归位了，但**视觉仍是早期自绘版本**：

1. `MaterialEdgeGlow` 用 `div` 矩形 + `filter: blur(6px)` + `scaleY()` 表达光晕，
   高度由 `glowScaleY × MAX_GLOW_HEIGHT × 12` 推得，是等高矩形条，
   与 `EdgeEffect.draw()` 的圆弧形态不符。
2. `MaterialSwipeRefresh` 的圆圈是 `r=14` 大圆环 + `M 12 -4 L 18 0 L 12 4 Z`
   朝右小三角，属于自绘近似，不是 `CircularProgressDrawable` 的形态。
3. 第 60 轮把「加载指示器」归位到 framework `android.widget.ProgressBar` 家族。
   该家族（含 `vector_drawable_progress_bar_*`、`progress_indeterminate_*`）**无箭头**；
   带箭头的加载指示器是 androidx `CircularProgressDrawable`，第 59 轮真源表已列但
   未用于视觉定基准。

## 二、取证（BFSU AOSP 镜像）

| 真源 | 版本 / 分支 | 大小 | 关键内容 |
| :--- | :--- | :--- | :--- |
| `core/java/android/widget/EdgeEffect.java` | `android-8.1.0_r1` | 15192 B | `setSize()` / `draw()` glow 版 |
| `core/java/android/widget/EdgeEffect.java` | A17 r1（`1cdfff55`） | 33300 B | 五态 + `TYPE_STRETCH`（仅作版本边界） |
| `CircularProgressDrawable.java` | `androidx-swiperefreshlayout-release` | 31567 B | `Ring.draw()` / `drawTriangle()` / `applyTransformation()` |
| `SwipeRefreshLayout.java` | 同上 | 55256 B | `CIRCLE_DIAMETER=40` / `DRAG_RATE=.5` / `MAX_PROGRESS_ANGLE=.8` / `DEFAULT_CIRCLE_TARGET=64` / `moveSpinner` |
| framework 14 份资源 | A17 r1 | — | 双段 rect 动画、48dp 环形矢量、trim/rotation 动画 |

此前第 60 轮因镜像 403 限流留口的 4 份 framework 资源本轮 **14/14 逐字取回**，
`FRAMEWORK_PROGRESS_PATHS_UNREAD` 置空，不再编造数值。

## 三、几何推导（android-8.1.0_r1 `EdgeEffect`）

```
setSize(width, height):
  r  = width  * RADIUS_FACTOR / SIN        RADIUS_FACTOR=.6, ANGLE=π/6, SIN=.5 → r=1.2*width
  h  = r - COS*r                            COS=√3/2 → h≈0.134*r
  or = height * .6/SIN; oh = or - COS*or
  baseGlowScale = min(oh/h, 1)
  mBounds.set(..., width, min(height, h))

draw(canvas):
  centerX = mBounds.centerX(); centerY = mBounds.height() - mRadius
  canvas.scale(1, min(mGlowScaleY,1)*mBaseGlowScale, centerX, 0)
  translateX = width * (clamp(mDisplacement)-.5) / 2
  canvas.clipRect(mBounds); canvas.translate(translateX, 0)
  mPaint.setAlpha(0xff*mGlowAlpha)
  canvas.drawCircle(centerX, centerY, mRadius, mPaint)
```

Web 等价：`rx = r`、`ry = r*scaleY`、`cy = (h-r)*scaleY`、
`cx = width/2 + translateX`，椭圆被 `clipPath` 裁到 `(0,0,width,h)`，
露出**中间厚、两端收拢的圆弧带**；底边由宿主 `rotate(180)` 得到。
`mPaint` 初值 `(themeColor & 0xffffff) | 0x33000000`、`Xfermode SRC_ATOP`；
本仓按 `mGlowAlpha` 作 opacity，无 blur、无装饰性渐变。

## 四、带箭头指示器（`CircularProgressDrawable`）

```
DEFAULT: CENTER_RADIUS=7.5, STROKE_WIDTH=2.5, ARROW_WIDTH=10, ARROW_HEIGHT=5
arcRadius = 7.5 + 2.5/2 = 8.75
MAX_PROGRESS_ARC=.8f, MIN_PROGRESS_ARC=.01f, ANIMATION_DURATION=1332
GROUP_FULL_ROTATION=216f, SHRINK_OFFSET=.5f, RING_ROTATION=.21f
MATERIAL_INTERPOLATOR = FastOutSlowInInterpolator (0.4,0,0.2,1)
mPaint: Cap.SQUARE / STROKE / antiAlias; mCirclePaint = TRANSPARENT

Ring.draw(): drawArc(arcBounds, (mStartTrim+mRotation)*360,
                     (mEndTrim-mStartTrim)*360, false, mPaint)
Ring.drawTriangle(): 等腰三角 (0,0)→(10*s,0)→(5*s,5*s)，
  offset(centerRadius+centerX-inset, centerY+STROKE_WIDTH/2)，
  rotate(startAngle+sweepAngle, centerX, centerY)
start(): setShowArrow(false)，进入 applyTransformation() 的 trim 伸缩 + groupRotation 自转
```

`SwipeRefreshLayout.moveSpinner()` 的 `setStartEndTrim(0, min(.8, strokeStart))`、
`setArrowScale(min(1, adjustedPercent))`、`setProgressRotation(rotation)` 与本仓
`swipeRefreshMoveSpinner()` 返回的 `trimEnd / arrowScale / rotation` 一一对应，
故**逻辑与数值零改动**，只替换渲染：
`r=8.75` / `strokeWidth=2.5` / `strokeLinecap=square` 的 dash 弧 +
`rotate(startAngle)`，以及贴弧末端的 10×5 等腰三角；refresh 期箭头收起、
`applyTransformationTrim()` 驱动弧伸缩、`216/1332 deg/ms` 自转。

## 五、同步改动

- `drop-in/components/material/MaterialEdgeGlow.tsx`：加 `EDGE_EFFECT_GEOMETRY`、
  `ResizeObserver` 容器宽、`snap.displacement`；渲染改 SVG `ellipse + clipPath`，
  移除矩形 blur 层；`EDGE_EFFECT_TOKENS` 与 `EdgeGlowEngine` 一字未动。
- `drop-in/components/material/MaterialSwipeRefresh.tsx`：加 `CIRCULAR_PROGRESS_RING`、
  `fastOutSlowIn()`、`applyTransformationTrim()`；自转速率按真源；SVG 改真源形态。
- `drop-in/aosp/systemProgressComponents.ts`：`SystemProgressLayer` 加 `androidx`，
  新增 `CircularProgressDrawable（带箭头）` 条目，平台展示集合含 androidx，
  分层顺序与留口清单同步；头注释明确「framework ProgressBar 家族无箭头」。
- `src/components/ShowcaseSections.tsx`：06d `aospRef` / `boundaryNote` 标注
  `CircularProgressDrawable.java`；03 区块「系统组件」标签 `title` 说明箭头归属。

## 六、验证

```
npm run lint                    0 错误
npm run prebuild                tokens / verify:dropin / drop-in 自检 / archive 全绿
npm run build                  JS 379.80 KB (gzip 110.98) / CSS 69.07 KB
verify:tokens 24 · verify:web 52 · verify:visual 60 · verify:ripple 35
verify:switch 17 · verify:i18n 10 · verify:audit 87（失败 0，浏览器套件合计 477）
真实 pointer 滑动核对 23/23：弧半径 / stroke / 箭头三角 / trim 伸缩 /
  ellipse rx=1.2×clientWidth / clip 高 / ry 增长 / 旧矩形 blur 已移除 /
  absorb 与收敛、零 JS 错误、零 4xx
```

首屏与两类手势截图见本轮交付物；真机 GPU 栅格与省电收益仍未实测。
