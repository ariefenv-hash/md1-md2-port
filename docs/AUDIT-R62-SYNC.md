# AUDIT-R62 · 远端仓库同步与真源校正记录

本轮以远端仓库 `ariefenv-hash/md1-md2-port` 为完整底板同步至工作区，并叠加以下经真实 AOSP / AndroidX 源码逐行核实的修正：

## 1. MD2 点击涟漪初始半径修正（`drop-in/components/material/Ripple.tsx`、`src/index.css`）
- **原问题**：远端第 52 轮误引用 Android 12（API 31）`RippleAnimationSession` / `RippleShader`（`scale(0)`、`2.3 × hypot(w, h)`、`450ms`）。
- **真源核实**：
  - MD1：`android-8.1.0_r1` `frameworks/base/graphics/java/android/graphics/drawable/RippleForeground.java` → `mStartRadius = 0`。
  - MD2：`android-9.0.0_r1` ~ `android-11.0.0_r1` `RippleForeground.java` 第 112 行 → `mStartRadius = Math.max(bounds.width(), bounds.height()) * 0.3f`（最大边长 60% 直径，**不为零**）；`clampStartingPosition()` 将触点钳制在 `max(0, mTargetRadius - mStartRadius)` 半径内；`RIPPLE_ENTER_DURATION = 225ms`、`RIPPLE_ORIGIN_DURATION = 225ms`（`cubic-bezier(0.4, 0, 0.2, 1)`），`OPACITY_ENTER_DURATION = 75ms`、`OPACITY_HOLD_DURATION = 225ms`、`OPACITY_EXIT_DURATION = 150ms`（总计 `375ms`）。

## 2. 触边光晕淡化修正（`drop-in/components/material/MaterialEdgeGlow.tsx`）
- **原问题**：远端沿用了 Android 4.x Holo 旧常量（`MAX_ALPHA=1`、`RECEDE_TIME=1000`、`PULL_DECAY_TIME=1000`、`PULL_GLOW_BEGIN=1`、`HELD_EDGE_SCALE_Y`、`PULL_EDGE_BEGIN`），使用了自拟的 `Math.pow(k, 0.16)` 逐帧复合衰减，且多绘制了一条 AOSP 8.1/11 不存在的 `edgeLayer` 描边。
- **真源核实**：`android-8.1.0_r1` 与 `android-11.0.0_r1` `frameworks/base/core/java/android/widget/EdgeEffect.java` 光晕常量完全一致：
  - `RECEDE_TIME = 600`、`PULL_TIME = 167`、`PULL_DECAY_TIME = 2000`
  - `MAX_ALPHA = 0.15f`、`GLOW_ALPHA_START = 0.09f`、`MAX_GLOW_SCALE = 2.0f`、`PULL_GLOW_BEGIN = 0.0f`
  - `MIN_VELOCITY = 100`、`MAX_VELOCITY = 10000`、`EPSILON = 0.001f`
  - `PULL_DISTANCE_ALPHA_GLOW_FACTOR = 0.8f`、`VELOCITY_GLOW_FACTOR = 6`
  - 插值器为 `DecelerateInterpolator`（`1 - (1 - t)^2`），对 `mGlowAlpha` 与 `mGlowScaleY` 做 `start -> finish` 线性插值淡出。
  - 另：`themes_material.xml` 默认 `colorEdgeEffect = ?attr/colorPrimary`（MD1 浅色 `#F5F5F5` 在白底本身极淡），组件提供切换到 `?attr/colorAccent` 的观察开关与实时状态读数。

## 3. 下拉刷新指示器（`drop-in/components/material/MaterialSwipeRefresh.tsx`）
- 远端实现与 `androidx.swiperefreshlayout.widget.SwipeRefreshLayout` 及 `CircularProgressDrawable`（40dp、`r=8.75dp`、`stroke=2.5dp`、`10×5dp` 三角箭头、`1332ms / 216°`）保持一致，完整保留。

## 4. 新增独立考证源码包（`aosp-audit-sources.zip`）
- 新增 `docs/reference/verified-motion/` 收录本次复核的 6 份原始 Java 文件：
  - `RippleForeground_md1.java`（`android-8.1.0_r1`）
  - `RippleForeground_md2.java`（`android-11.0.0_r1`）
  - `EdgeEffect_8_1.java`（`android-8.1.0_r1`）
  - `EdgeEffect_11.java`（`android-11.0.0_r1`）
  - `SwipeRefreshLayout.java`（`androidx-main`）
  - `CircularProgressDrawable.java`（`androidx-main`）
- `scripts/build-archive.mjs` 已扩展为同时输出：
  - `public/aosp-material-port.zip`（与根目录 `./aosp-material-port.zip`）：完整工程源码包（可直接推送回远端仓库）
  - `public/aosp-audit-sources.zip`（与根目录 `./aosp-audit-sources.zip`）：`docs/reference/` 全量 XML/Java 真源及 `docs/*.md`、`docs/*.json` 考证审计文档包
