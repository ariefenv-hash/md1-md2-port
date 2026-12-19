/**
 * 系统级加载 / 进度指示器真源表（第 60 轮）
 *
 * 口径与 systemOverscrollComponents.ts 一致：系统里本来就有这个组件，
 * 不是应用自主设计，也不是「未找到的仿制品」。
 *   framework（设计来源）→ MDC 库层（二代）→ 本仓可交互观察壳。
 * Chromium / 官方 Web 文档只作旁证，不作为定基准的取证主战场。
 *
 * A 层实测（BFSU AOSP 镜像 platform/frameworks/base.git，HEAD 1cdfff55）：
 *   core/java/android/widget/ProgressBar.java（90933 B）：
 *     MAX_LEVEL=10000, PROGRESS_ANIM_DURATION=80,
 *     PROGRESS_ANIM_INTERPOLATOR=new DecelerateInterpolator(),
 *     mProgress / mSecondaryProgress / mMin / mMax / mTransformation /
 *     mAnimation(AlphaAnimation), setIndeterminate(), setProgress(),
 *     doRefreshProgress(R.id.progress, ...), R.id.secondaryProgress.
 *   core/res/res/drawable/progress_horizontal_material.xml（2244 B）：
 *     <layer-list> 三 item：background / secondaryProgress / progress，
 *     <scale android:scaleWidth="100%">，
 *     <size android:height="@dimen/progress_bar_height_material">，
 *     <corners android:radius="?attr/progressBarCornerRadius">，
 *     tint=?attr/colorControlActivated，底色 ?attr/colorProgressBackgroundNormal。
 *   core/res/res/values/styles.xml：Widget.ProgressBar /
 *     Widget.ProgressBar.Large / .Small / .Horizontal。
 *   仅路径经 tree 核对、内容本轮因镜像限流未逐字取回的文件见
 *   `FRAMEWORK_PROGRESS_PATHS_UNREAD`（如实留口，不编造数值）。
 */

export type SystemProgressLayer = 'framework' | 'mdc' | 'web-observation';

export interface SystemProgressComponent {
  readonly officialName: string;
  /** 展示用短名（避免把长文件名铺进界面；全名与路径进 title）。 */
  readonly shortName: string;
  readonly sourcePath: string;
  readonly since: string;
  readonly layer: SystemProgressLayer;
  readonly role: string;
}

/** framework 侧系统组件与资源（设计来源，按路径逐项核对）。 */
export const SYSTEM_PROGRESS_COMPONENTS: readonly SystemProgressComponent[] = [
  {
    officialName: 'android.widget.ProgressBar',
    shortName: 'ProgressBar',
    sourcePath: 'core/java/android/widget/ProgressBar.java',
    since: 'API 1',
    layer: 'framework',
    role: '系统组件本体：确定/不确定态、setProgress / setSecondaryProgress / setIndeterminate、MAX_LEVEL=10000 与 80ms 平滑插值。',
  },
  {
    officialName: 'Widget.ProgressBar.Horizontal',
    shortName: 'Horizontal 样式',
    sourcePath: 'core/res/res/values/styles.xml · core/res/res/drawable/progress_horizontal_material.xml',
    since: 'API 14 (material)',
    layer: 'framework',
    role: '线性进度条系统样式：layer-list 三 item、scaleWidth=100%、progress_bar_height_material 与 progressBarCornerRadius。',
  },
  {
    officialName: 'progress_indeterminate_horizontal_material.xml',
    shortName: '不确定态线性',
    sourcePath: 'core/res/res/drawable/progress_indeterminate_horizontal_material.xml',
    since: 'API 14 (material)',
    layer: 'framework',
    role: '不确定态线性动画（rect1 / rect2 双段缩放与平移），本仓 md-linear-bar-1/2 对应其双段观感。',
  },
  {
    officialName: 'vector_drawable_progress_bar_medium.xml',
    shortName: '环形矢量',
    sourcePath: 'core/res/res/drawable/vector_drawable_progress_bar_medium.xml',
    since: 'API 21 (vector)',
    layer: 'framework',
    role: '环形不确定态系统矢量资源（large / medium / small 三档），本仓 circular 观察壳按其档位梯度呈现。',
  },
  {
    officialName: 'com.google.android.material.progressindicator.BaseProgressIndicator',
    shortName: 'BaseProgressIndicator',
    sourcePath: 'material-components-android · lib/java/com/google/android/material/progressindicator',
    since: 'MDC 1.3.0',
    layer: 'mdc',
    role: '二代库层基类：LinearProgressIndicator / CircularProgressIndicator 共用 show/hide、indicator 尺寸与圆角规格。',
  },
  {
    officialName: 'LinearProgressIndicator / CircularProgressIndicator',
    shortName: 'Linear / Circular',
    sourcePath: 'material-components-android · progressindicator',
    since: 'MDC 1.3.0',
    layer: 'mdc',
    role: '二代线性/环形指示器；mtrl_progress_circular_size_extra_small=20dp 等尺寸真源由该库定义。',
  },
  {
    officialName: 'MaterialProgressIndicator（本仓观察壳）',
    shortName: 'Web 观察壳',
    sourcePath: 'drop-in/components/material/MaterialSliderAndProgress.tsx',
    since: '本仓第 45 轮',
    layer: 'web-observation',
    role: 'Web 可交互等价：role=progressbar、48×48 viewBox / r=20、md-circular-spinner 与 md-linear-bar-1/2；非系统组件本身。',
  },
];

/** 仅取 framework + MDC 平台侧，供 UI 展示紧凑真源链（不把观察壳当真源陈列）。 */
export const SYSTEM_PROGRESS_PLATFORM_COMPONENTS = SYSTEM_PROGRESS_COMPONENTS.filter(
  (c) => c.layer === 'framework' || c.layer === 'mdc',
);

/** framework 资源路径经 tree 核对，但内容本轮因镜像 403 限流未逐字取回，如实留口。 */
export const FRAMEWORK_PROGRESS_PATHS_UNREAD: readonly string[] = [
  'core/res/res/drawable/progress_indeterminate_horizontal_material.xml',
  'core/res/res/anim/progress_indeterminate_horizontal_rect1.xml',
  'core/res/res/anim/progress_indeterminate_horizontal_rect2.xml',
  'core/res/res/drawable/vector_drawable_progress_bar_medium.xml',
];

/** 真源链分层顺序，与 systemOverscrollComponents 的口径写法一致。 */
export const SYSTEM_PROGRESS_LAYER_ORDER: readonly SystemProgressLayer[] = [
  'framework', 'mdc', 'web-observation',
];
