# 第 55 轮 · 下拉刷新圈样式分析（A2）、连续提速口径定稿（A3）、开关拖拽（A1）、触边光晕（A6）

> 依据：v4 `SwipeRefreshLayout.java` / `CircularProgressDrawable`（androidx.swiperefreshlayout 同源）、
> AOSP `android-8.1.0_r1` `Switch.java` 与 `EdgeEffect.java` 原文常量。
> 官方 Web 文档只作旁证，不用于定 MD1/MD2 基准。

> **第 58 轮口径更正**：本轮曾把「连续下拉提速」写成"应用层设计"，与本文件 §二
> "重复触发的副作用"判定自相矛盾。下拉刷新与触边光晕都是 **framework / support
> library 的原生系统能力**（`android.widget.EdgeEffect`、`SwipeRefreshLayout` +
> `CircularProgressDrawable`），App 只调用系统控件；重复下拉叠加是系统组件
> 不内置去重导致的原生行为，不是任何应用自主设计。§二落地口径与展示页文案
> 已按此更正，代码与全部真源常量零改动。
>
> **对应官方英文真名（本轮检索补齐）**：
> - 浏览器侧 **Pull-to-Refresh / Pull-to-refresh effect**（Chrome for Android m41 起；
>   flag `disable-pull-to-refresh-effect`、switch `kDisablePullToRefreshEffect`）与
>   **Overscroll Glow**（Chromium `OverscrollControllerAndroid` / `OverscrollGlow` /
>   `OverscrollRefresh` / `OverscrollRefreshHandler`，底层 `ui::EdgeEffect`）；
>   官方文档 "Overscroll & Pull-to-refresh in Chrome for Android"。
> - 应用侧 **Swipe to Refresh**（`androidx.swiperefreshlayout.widget.SwipeRefreshLayout`
>   + `CircularProgressDrawable`，蓝色旋转箭头即其 `arrow`）；
>   系统侧 **Animate a scroll gesture**（`android.widget.EdgeEffect`，API 14 起）。
> - 版本界限官方措辞：Android 12（API 31）起 "stretch and bounce"（拉伸并弹回），
>   Android 11 及以下 "glow"（发光）。CSS `overscroll-behavior-y: contain` 可只关
>   浏览器原生 pull-to-refresh 而保留 overscroll glow，是"两者皆系统能力"的直接旁证。

> **第 59 轮 · 真源归位（不只补名字）**：上一轮只把英文真名写进注释，仍把 Chromium
> 侧当取证主战场，口径偏了。**系统里本来就有那个组件**——`frameworks/base/core/java/
> android/widget/EdgeEffect.java`，以及 `androidx.swiperefreshlayout.widget.SwipeRefreshLayout`；
> Chromium 不是设计来源，只是把同一套状态机逐值复刻到 C++ 并调度。
>
> A 层实测（BFSU AOSP 镜像 `platform/frameworks/base.git`，HEAD `1cdfff55`，
> `EdgeEffect.java` 33300 B）：
> ```
> RECEDE_TIME=600, PULL_TIME=167, PULL_DECAY_TIME=2000,
> MAX_ALPHA=.15f, GLOW_ALPHA_START=.09f, MAX_GLOW_SCALE=2.f,
> PULL_GLOW_BEGIN=0.f, MIN_VELOCITY=100, MAX_VELOCITY=10000,
> VELOCITY_GLOW_FACTOR=6, PULL_DISTANCE_ALPHA_GLOW_FACTOR=.8f,
> EPSILON=.001f, DecelerateInterpolator,
> STATE_IDLE/PULL/ABSORB/RECEDE/PULL_DECAY,
> TYPE_GLOW=0, TYPE_STRETCH=1, USE_STRETCH_EDGE_EFFECT_BY_DEFAULT.
> ```
> Chromium `ui/android/edge_effect.cc` 的 `Pull/Absorb/Release/Update` 与
> `kPullTimeMs / kRecedeTimeMs / kPullDecayTimeMs / kPullDistanceAlphaGlowFactor /
> kVelocityGlowFactor / Damp` 是该文件状态机的 C++ 逐值复刻；
> `overscroll_glow.cc` 调度四边，`overscroll_controller_android.cc` 分发，
> `overscroll_refresh.cc` 只做激活判定（`kDefaultNavigationEdgeWidth=24`）。
>
> 本轮实质改动（非仅文案）：
> 1. 新增 `drop-in/aosp/systemOverscrollComponents.ts`（9 条系统组件真源表 +
>    `EDGE_EFFECT_API_MILESTONES` + 分层顺序），`index.ts` 聚合导出，
>    `src/aosp/` 同步转发壳，遵守既有单一真源纪律；
> 2. 两个组件头注释改写为「framework 设计来源 → Chromium 同源复刻 → 本仓观察壳」三层；
> 3. 展示页 06d 由真源表驱动渲染紧凑系统组件链（全名/路径进 `title`，不堆文字），
>    `aospRef` 与 `boundaryNote` 换成 framework 真源路径；
> 4. `scripts/verify-dropin.cjs` 新增真源表完整性断言，防止以后再把系统组件写成自研。
>
> **真源常量与引擎行为零改动**：`EDGE_EFFECT_TOKENS` 仍是 android-8.1.0_r1 glow 版
> （`RECEDE_TIME=1000 / MAX_ALPHA=1.f / MAX_GLOW_HEIGHT=4.f`），与 A17 stretch 数值
> 分列不混用；`swipeRefreshMoveSpinner` 公式、`EdgeGlowEngine` 状态机、
> rAF 懒启动与首屏像素一致性保持第 57/58 轮口径。

## 一、A2 · 下拉加载圈样式分析（移植映射表）

### 真源常量（`SWIPE_REFRESH_TOKENS`）

| 常量 | 真值 | 落点 |
| --- | --- | --- |
| `CIRCLE_DIAMETER` | 40dp | 圆形容器 40px（density=1 口径） |
| `DRAG_RATE` | .5f | `overscrollTop = (y - mInitialMotionY) * .5` |
| `MAX_PROGRESS_ANGLE` | .8f | `trimEnd` 上限 |
| `STARTING_PROGRESS_ALPHA` | .3f × 255 | 起始 alpha |
| `DECELERATE_INTERPOLATION_FACTOR` | 2f | `DecelerateInterpolator(2)` |
| `DEFAULT_CIRCLE_TARGET` | 64dp | `mTotalDragDistance` / `mSpinnerFinalOffset` |
| `CIRCLE_BG_LIGHT` | 0xFFFAFAFA | 圆底 |
| `SCALE_DOWN_DURATION` | 150 | 收起 |
| `ALPHA_ANIMATION_DURATION` | 300 | alpha 过渡 |
| `ANIMATE_TO_TRIGGER_DURATION` | 200 | 归位到触发点 |
| `ANIMATE_TO_START_DURATION` | 200 | 复位 |

### `moveSpinner()` 逐行公式（`swipeRefreshMoveSpinner` 纯函数）

```
originalDragPercent  = overscrollTop / mTotalDragDistance
dragPercent          = min(1, |originalDragPercent|)
adjustedPercent      = max(dragPercent - .4, 0) * 5 / 3
extraOS              = |overscrollTop| - mTotalDragDistance
tensionSlingshotPercent = max(0, min(extraOS, slingshotDist * 2) / slingshotDist)
tensionPercent       = ((tensionSlingshotPercent / 4) - (tensionSlingshotPercent / 4)^2) * 2
extraMove            = slingshotDist * tensionPercent * 2
targetY              = mOriginalOffsetTop + (slingshotDist * dragPercent + extraMove)
strokeStart          = adjustedPercent * .8
trimEnd              = min(MAX_PROGRESS_ANGLE, strokeStart)
arrowScale           = min(1, adjustedPercent)
rotation             = (-.25 + .4 * adjustedPercent + tensionPercent * 2) * .5
```

- `overscrollTop < mTotalDragDistance`：alpha 从 STARTING_PROGRESS_ALPHA 起，
  `setStartEndTrim(0, trimEnd)`、`setArrowScale(arrowScale)`；
- 越过阈值：`startProgressAlphaMaxAnimation()` 升到 MAX_ALPHA；
- **ACTION_UP**：`overscrollTop > mTotalDragDistance` → `setRefreshing(true, true)`；
  否则 `setStartEndTrim(0,0)` + `animateOffsetToStartPosition` + `showArrow(false)`。

### 「可抓住」的链路

`onInterceptTouchEvent` 的 `mIsBeingDragged` / `mActivePointerId` / `mTouchSlop`
→ `ACTION_MOVE` 算 `overscrollTop` → `moveSpinner()` 让 `mCircleView` 跟手位移。
`CircularProgressDrawable` 提供 `setProgressRotation` / `setStartEndTrim` / `setArrowEnabled`。
Web 侧映射为 pointer 事件 + SVG 弧 `strokeDasharray` + `rotate(rotation*360)` + 箭头 `scale`。

## 二、A3 · 连续提速口径定稿

**判定：不是 MD2 规范，也不是应用自主设计；是原生系统能力未去重的叠加行为。**

- MD2「Swipe to refresh」规范的阈值线索是「spinner 达到 100% 不透明度」
  「**rotation of the circular spinner slows down**」「平移速率变慢」，即**减速**；
  越过阈值再完成手势才刷新，反向越阈值取消。
- `SwipeRefreshLayout` 不内置去重，`OnRefreshListener` 每次手势完成都回调；
  刷新中再次下拉会重复回调、动画叠加，观感像「转得更快」。
  Gmail 的做法相反：**刷新期间禁止第二次下拉**。
- 官方 API 亦无「连续下拉提速」项；`animationMode` 只有 slide / fade（Snackbar 侧）。

**本仓落地口径**：

1. 真源态：跟手拖拽、过阈值减速线索、过阈值才提交、**刷新中禁止第二手势**（去重）；
2. 展示页提供一项观察开关「复现系统叠加（未去重）」，默认关；
   开启后仅提高 `refreshing` 态自转速率（`1 + .25 × (pullCount-1)`，Web 侧对
   叠加观感的近似表达，非 AOSP 逐值常量），**不改变拖拽公式、不重复提交刷新**；
3. 文案明确标注「framework / support library 原生系统能力」与「非 MD2 规范」，
   既不当作应用自主设计，也不冒充逐值真源。

## 三、A1 · 开关拇指可拖拽

按 `Switch.java onTouchEvent()`：

```
hitThumb → TOUCH_MODE_DOWN → 超过 mTouchSlop 转 TOUCH_MODE_DRAGGING
newPos = max(0, min(mThumbPosition + dx, getThumbScrollRange()))
stopDrag()：|xvel| > mMinFlingVelocity ? (xvel < 0) : getTargetCheckedState()
cancelSuperTouch() 发给 super，屏蔽合成 click
```

方向口径如实标注：AOSP `mThumbPosition` 是 **0=checked、range=unchecked**，
本 Web 实现用 **0=unchecked、1=checked**（与 `SwitchCompat.getThumbPosition()` 一致），
故 fling 判据取反、阈值判据取 `> 0.5`，其余公式逐值照抄。
`TOUCH_SLOP=8`、`MIN_FLING_VELOCITY=120` 取 `ViewConfiguration` 常用量级，
`VelocityTracker` 用指数平滑的 px/s 等价。

无拖拽时点击切换、halo 行程、两代几何与第 52/54 轮完全一致。

## 四、A6 · 滑动触边光晕与动画逻辑

> **第 62 轮更正（结论性）**：本节下面这组常量与「纯色 + blur 渲染」均已被后续轮次替换。
> 经 BFSU 镜像逐版本取原文比对，本节常量
> （`RECEDE_TIME=1000 / MAX_ALPHA=1.f / HELD_EDGE_SCALE_Y=.5f /
> MAX_GLOW_HEIGHT=4.f / PULL_GLOW_BEGIN=1.f / PULL_EDGE_BEGIN=.6f /
> PULL_DECAY_TIME=1000 / VELOCITY_GLOW_FACTOR=12`）
> **逐项命中 `android-4.4.4_r2` 的 EdgeEffect.java（Holo）**，不是 8.1/11；
> 当时「MD1/MD2 版本边界」的解释是错标。8.1/11 真值见 `docs/AUDIT-R62.md`，
> 视觉形态与淡化分别由第 61、62 轮归位。以下保留第 55 轮原始记录供追溯。

**版本边界**：MD1/MD2（Android 11 及以下）overscroll 是 **glow**；
Android 12（API 31）起才是 stretch + bounce。本组件只做 glow。

`EdgeEffect.java` 逐值常量（`EDGE_EFFECT_TOKENS`）：

```
RECEDE_TIME=1000, PULL_TIME=167, PULL_DECAY_TIME=1000,
MAX_ALPHA=1.f, HELD_EDGE_SCALE_Y=.5f, MAX_GLOW_HEIGHT=4.f,
PULL_GLOW_BEGIN=1.f, PULL_EDGE_BEGIN=.6f,
MIN_VELOCITY=100, EPSILON=.001f, MIN_WIDTH=300
```

状态机 `STATE_IDLE / PULL / ABSORB / RECEDE / PULL_DECAY`，
`onPull(deltaDistance, displacement)` / `onAbsorb(velocity)` / `onRelease()` /
`update(dt)` / `isFinished()`；宿主在 `isFinished()` 为 false 时继续申请下一帧。

- **drag 态**：拖到边界才 `onPull`，`displacement` 取触点横向比例；
- **fling 态**：松手速度 > `MIN_VELOCITY` 则 `onAbsorb`；
- **滑动动画逻辑**：`glide` 用 `0.94^(dt/16)` 摩擦衰减继续滚动，
  对应官方「以摩擦力、速度等平台标准滚动物理逐帧取新坐标」；
- 光晕渲染用**纯色 + `filter: blur()`** 表达柔和边缘，配色走 tokens，
  不引入装饰性 CSS 渐变。

## 五、如实留口

- `EdgeEffect` 的 `mGlowAlpha` / `mEdgeScaleY` 逐帧插值按常量与状态机语义实现，
  **不宣称与 `EdgeEffect.java` 逐行字节同源**；常量、状态名、API 语义逐值取自真源。
- `SwipeRefreshLayout` 的 View Animation 时序（`Animation` 子类 + `DecelerateInterpolator(2)`）
  在 Web 侧用 `transition` 与 rAF 自转等价，未复刻 `Transformation` 对象。
- 本轮未改两代令牌、涟漪几何、Snackbar 口径、折角演示与二创归档。
