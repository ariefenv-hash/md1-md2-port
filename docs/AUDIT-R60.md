# 第 60 轮 · 加载指示器真源归位（framework → MDC 库层 → Web 观察壳）

> 承接第 59 轮「系统是有那个组件的，别光上 Chrome 查」。上一轮把 overscroll
> 链归位到 framework，但 03 区块的**加载指示器（进度条 / 加载圈）**仍只写了
> 「ProgressBar (MD1) / Linear & CircularProgressIndicator (MD2)」一句组件名，
> 没有系统真源链，也没有闸门保护。本轮补齐，不做第 61 个组件、不改任何取值。

## 一、A 层取证（AOSP framework，非 Chromium / 官方 Web 文档）

BFSU 镜像 `platform/frameworks/base.git`，HEAD `1cdfff55`：

| 文件 | 大小 | 核对到的真值 |
| --- | --- | --- |
| `core/java/android/widget/ProgressBar.java` | 90933 B | `MAX_LEVEL=10000`、`PROGRESS_ANIM_DURATION=80`、`PROGRESS_ANIM_INTERPOLATOR=new DecelerateInterpolator()`、`mProgress` / `mSecondaryProgress` / `mMin` / `mMax`、`mTransformation` / `mAnimation(AlphaAnimation)`、`setIndeterminate()` / `setProgress()` / `doRefreshProgress(R.id.progress, ...)` |
| `core/res/res/drawable/progress_horizontal_material.xml` | 2244 B | `<layer-list>` 三 item：`background` / `secondaryProgress` / `progress`；`<scale android:scaleWidth="100%">`；`<size android:height="@dimen/progress_bar_height_material">`；`<corners android:radius="?attr/progressBarCornerRadius">`；tint `?attr/colorControlActivated`、底色 `?attr/colorProgressBackgroundNormal` |
| `core/res/res/values/styles.xml` | 78197 B | `Widget.ProgressBar` / `.Large` / `.Small` / `.Horizontal`，主题里 `progressBarStyle` 指向 Horizontal |

`git ls-tree -r HEAD` 另核对到的 framework 资源路径：
`progress_indeterminate_horizontal_material.xml`、
`anim/progress_indeterminate_horizontal_rect1.xml` / `rect2.xml`、
`drawable/vector_drawable_progress_bar_{large,medium,small}.xml`、
`interpolator/progress_indeterminate_horizontal_rect{1,2}_*`。

**如实留口**：上列 4 个资源在 `git cat-file` 取回时遇 BFSU 403 限流，
本轮只核到路径、未逐字读回内容，登记在
`FRAMEWORK_PROGRESS_PATHS_UNREAD`，不编造数值；已取回的 3 份原文足以坐实
「系统组件本体存在」。

## 二、真源链

```
framework（设计来源）
  android.widget.ProgressBar + progress_horizontal_material.xml
  + progress_indeterminate_horizontal_material.xml + vector_drawable_progress_bar_*
        ↓
MDC 库层（二代）
  BaseProgressIndicator / LinearProgressIndicator / CircularProgressIndicator
  （mtrl_progress_circular_size_extra_small=20dp 等尺寸真源）
        ↓
本仓观察壳
  MaterialProgressIndicator：role=progressbar、48×48 viewBox / r=20、
  md-linear-bar-1/2、md-circular-spinner —— 非系统组件本身
```

`androidx.swiperefreshlayout.widget.CircularProgressDrawable` 已在
`systemOverscrollComponents.ts` 归位（蓝色旋转箭头），本表不重复登记。

## 三、实质改动

1. 新增 `drop-in/aosp/systemProgressComponents.ts`：7 条系统组件真源表
   （官方名 / 真源路径 / 起始版本 / 分层 / 职责）、
   `SYSTEM_PROGRESS_PLATFORM_COMPONENTS` 筛选、`SYSTEM_PROGRESS_LAYER_ORDER`、
   `FRAMEWORK_PROGRESS_PATHS_UNREAD` 留口清单；`index.ts` 聚合导出，
   `src/aosp/` 同步转发壳，遵守单一真源纪律。
2. `MaterialSliderAndProgress.tsx` 的 `MaterialProgressIndicator` 头注释改写为
   三层真源链，明确「系统本就有该组件，不是自研仿制品」；尺寸口径原样保留。
3. 展示页 03 区块 `aospRef` 换成 framework 真源路径；进度指示器子块下新增
   `data-system-progress-chain`，由真源表驱动渲染 6 个紧凑 chip
   （全名 / 路径 / 职责进 `title`，不堆正文），与 06d 的 overscroll 链同一手法。
4. `scripts/verify-dropin.cjs` 加 ⑦ 段完整性断言，防止以后再把系统组件写成应用层设计。

## 四、零改动边界与验证

**真源常量与组件行为零改动**：`progressBarHeightDp`、
`progressCircularSmallDp` / `progressCircularMediumDp`、76dp large / 20dp
extra_small / 2.5–4dp stroke、48×48 viewBox 与 r=20、
`md-linear-bar-1/2` 与 `md-circular-spinner` 动画、两代令牌、
`EDGE_EFFECT_TOKENS`、`swipeRefreshMoveSpinner`、`EdgeGlowEngine` 状态机、
rAF 懒启动，全部保持第 57–59 轮口径。

闸门：`tsc --noEmit` 0 错、`verify:dropin`、`drop-in/verify.mjs`、
`vite build`（prebuild 全绿）；浏览器套件
visual-parity 60 / web-limits 52 / ripple 35 / switch 17 / tokens 24 /
i18n 10 / 元审计 87 全绿；`verify-responsive` 12 项暗色对比度失败为既有欠账，
集合与第 59 轮逐字一致。新增断言：03 区块 6 个 chip 生效、零 4xx /
零外链 / 零 JS 错误。

**与「加载形变组件滥用」的区分**：`cursor-odyssey` 仓被批评的是把
`M3LoadingIndicator` 当常驻展品；本仓是 AOSP 组件移植馆，03 区块陈列
`ProgressBar` 家族本就是展示职责，且本轮刻意用 chip + `title` 而非长文，
不增加正文负担。两者不同仓、不同语境，不做同一处理。
