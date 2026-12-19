/**
 * 系统级 overscroll 能力真源表（第 59 轮）
 *
 * 口径：下拉刷新与触边光晕既不是应用自主设计，也不是「未找到的仿制品」。
 * 设计来源是 Android framework / androidx 里本来就存在的系统组件；Chromium
 * 只是把同一状态机逐值复刻到 C++ 合成器层并调度到四条边。
 *
 * A 层实测（本会话）：
 *   BFSU AOSP 镜像 platform/frameworks/base.git，HEAD 1cdfff55，
 *   core/java/android/widget/EdgeEffect.java（33300 B）原文：
 *     RECEDE_TIME=600, PULL_TIME=167, PULL_DECAY_TIME=2000,
 *     MAX_ALPHA=.15f, MAX_GLOW_SCALE=2.f, MIN_VELOCITY=100,
 *     MAX_VELOCITY=10000, VELOCITY_GLOW_FACTOR=6,
 *     PULL_DISTANCE_ALPHA_GLOW_FACTOR=.8f, EPSILON=.001f,
 *     DecelerateInterpolator, STATE_IDLE..STATE_PULL_DECAY 五态,
 *     TYPE_GLOW=0 / TYPE_STRETCH=1, USE_STRETCH_EDGE_EFFECT_BY_DEFAULT.
 *   第 62 轮复核：android-8.1.0_r1（15192 B）与 android-11.0.0_r1（16364 B）
 *   的 EdgeEffect.java 常量与上面 A17 的 glow 段逐项一致，draw() 也同为
 *   纯色 drawCircle + mPaint.setAlpha(0xff*mGlowAlpha)，**无 RadialGradient**。
 *   此前本仓 EDGE_EFFECT_TOKENS 的
 *   （RECEDE_TIME=1000 / MAX_ALPHA=1.f / MAX_GLOW_HEIGHT=4.f /
 *     PULL_DECAY_TIME=1000 / HELD_EDGE_SCALE_Y=.5f / PULL_GLOW_BEGIN=1.f /
 *     VELOCITY_GLOW_FACTOR=12 / PULL_DISTANCE_ALPHA_GLOW_FACTOR=1.1f）
 *   经逐项比对命中 **android-4.4.4_r2**（Holo，overscroll_glow/overscroll_edge
 *   九宫格 drawable），属错标版本；第 62 轮已换为 8.1/11 真值并按真源
 *   update() 的 DecelerateInterpolator start→finish 线性淡出重写衰减。
 *   android-5.0.0_r1 为中间态（MAX_ALPHA=.5f / RECEDE_TIME=600）。
 *
 *   第 62 轮另核 graphics/java/android/graphics/drawable/RippleForeground.java：
 *     android-8.1.0_r1 无 mStartRadius（起始半径 0）；
 *     android-11.0.0_r1 L112 `mStartRadius = Math.max(w, h) * 0.3f`、
 *     L354 clampStartingPosition 用 `r = mTargetRadius - mStartRadius`、
 *     RIPPLE_ENTER_DURATION=225 / RIPPLE_ORIGIN_DURATION=225 /
 *     OPACITY_ENTER_DURATION=75 / OPACITY_EXIT_DURATION=150 /
 *     OPACITY_HOLD_DURATION=225。
 *
 * 官方英文真名（第 58 轮检索）：
 *   Overscroll Glow / Animate a scroll gesture（framework）；
 *   Swipe to Refresh（androidx）；Pull-to-refresh effect / Overscroll Glow
 *   （Chromium / Chrome for Android）。
 */

export type SystemOverscrollLayer =
  | 'framework'
  | 'androidx'
  | 'chromium-reimplementation'
  | 'css';

export interface SystemOverscrollComponent {
  /** 官方英文真名 / 类名 */
  readonly officialName: string;
  /** 真源路径或 artifact */
  readonly sourcePath: string;
  /** 起始 API / 版本 */
  readonly since: string;
  readonly layer: SystemOverscrollLayer;
  /** 职责（一句话） */
  readonly role: string;
}

/**
 * 真源链：framework → androidx → Chromium 复刻/调度 → CSS 侧开关。
 * `chromium-reimplementation` 明确标注为「复刻」，不是设计来源。
 */
export const SYSTEM_OVERSCROLL_COMPONENTS: readonly SystemOverscrollComponent[] = [
  {
    officialName: 'android.widget.EdgeEffect',
    sourcePath: 'platform/frameworks/base/core/java/android/widget/EdgeEffect.java',
    since: 'API 14',
    layer: 'framework',
    role: '系统组件本体：onPull / onAbsorb / onRelease / draw / isFinished 五态光晕；API 31 起 TYPE_STRETCH 拉伸弹回。',
  },
  {
    officialName: 'android.widget.OverScroller',
    sourcePath: 'platform/frameworks/base/core/java/android/widget/OverScroller.java',
    since: 'API 9',
    layer: 'framework',
    role: '平台标准滚动物理；getCurrVelocity() 为 EdgeEffect.onAbsorb(int) 提供撞击速度。',
  },
  {
    officialName: 'View.overScrollBy / AbsListView.mEdgeGlowTop',
    sourcePath: 'platform/frameworks/base/core/java/android/widget/AbsListView.java',
    since: 'API 14',
    layer: 'framework',
    role: '系统内置宿主：到边界时调用 onPull / onAbsorb，并在 View.draw 里绘制 EdgeEffect。',
  },
  {
    officialName: 'androidx.swiperefreshlayout.widget.SwipeRefreshLayout',
    sourcePath: 'androidx.swiperefreshlayout:swiperefreshlayout',
    since: '1.0.0',
    layer: 'androidx',
    role: 'Swipe to Refresh 界面模式完全由该 widget 实现；OnRefreshListener 每次手势完成都回调，组件不内置去重。',
  },
  {
    officialName: 'androidx.swiperefreshlayout.widget.CircularProgressDrawable',
    sourcePath: 'androidx.swiperefreshlayout:swiperefreshlayout',
    since: '1.0.0',
    layer: 'androidx',
    role: '蓝色旋转箭头（arrow）+ 进度弧：setStartEndTrim / getArrowScale / getColorSchemeColors。',
  },
  {
    officialName: 'ui::EdgeEffect / ui::OverscrollGlow',
    sourcePath: 'ui/android/edge_effect.cc · ui/android/overscroll_glow.cc',
    since: 'Chromium 2014',
    layer: 'chromium-reimplementation',
    role: '系统 EdgeEffect 状态机的 C++ 逐值复刻 + 四边调度（非设计来源）。',
  },
  {
    officialName: 'OverscrollControllerAndroid / OverscrollRefresh',
    sourcePath: 'content/browser/android/overscroll_controller_android.cc · ui/android/overscroll_refresh.cc',
    since: 'Chrome m41',
    layer: 'chromium-reimplementation',
    role: 'Pull-to-refresh effect 的浏览器侧分发与激活判定；active refresh 优先于 passive glow。',
  },
  {
    officialName: 'disable-pull-to-refresh-effect',
    sourcePath: 'chrome://flags · ui/base/ui_base_switches.h (kDisablePullToRefreshEffect)',
    since: 'Chrome m41',
    layer: 'chromium-reimplementation',
    role: '浏览器原生手势开关；OverscrollRefreshHandler 为 Java 侧刷新处理器。',
  },
  {
    officialName: 'overscroll-behavior-y',
    sourcePath: 'CSS Overscroll Behavior / Chrome Developers',
    since: 'Chrome 63',
    layer: 'css',
    role: 'contain 只关原生 pull-to-refresh 而保留 overscroll glow；none 两者皆关。',
  },
];

/** API 里程碑：解释本仓为何用 8.1 glow 常量而非 A17 stretch。 */
export const EDGE_EFFECT_API_MILESTONES = [
  { api: 14, label: 'EdgeEffect 引入（glow）' },
  { api: 29, label: 'DEFAULT_BLEND_MODE / getBlendMode' },
  { api: 31, label: 'TYPE_STRETCH 拉伸弹回 · onPullDistance / getDistance' },
] as const;

export const SYSTEM_OVERSCROLL_LAYER_ORDER: readonly SystemOverscrollLayer[] = [
  'framework', 'androidx', 'chromium-reimplementation', 'css',
];

/** 只取系统本体（framework + androidx），供 UI 展示紧凑真源链。 */
export const SYSTEM_OVERSCROLL_PLATFORM_COMPONENTS = SYSTEM_OVERSCROLL_COMPONENTS.filter(
  (c) => c.layer === 'framework' || c.layer === 'androidx',
);
