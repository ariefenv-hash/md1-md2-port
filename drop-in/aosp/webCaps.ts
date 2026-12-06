/**
 * 第 45 轮 · Web 原生能力探测（集中式，渐进增强的唯一开关）
 *
 * 设计原则：**不猜浏览器、不写 UA 分支**。所有"Web 极限"能力都用
 * CSS.supports / 全局 API 是否存在来判定；不支持时走等价降级，
 * 页面功能不减少，只是少了动画/定位增强。
 *
 * 迁移到别的项目时整个文件可原样复制，零依赖。
 */

const canCss = (prop: string, value?: string): boolean => {
  if (typeof window === 'undefined' || typeof CSS === 'undefined') return false;
  try {
    return value === undefined
      ? CSS.supports(prop)
      : CSS.supports(prop, value);
  } catch {
    return false;
  }
};

const hasApi = (name: string, obj?: unknown): boolean => {
  const root = (obj ?? (typeof window !== 'undefined' ? window : {})) as Record<string, unknown>;
  return typeof root[name] === 'function';
};

/** CSS `d: path()` 形变（AVD pathData morph）。Chrome/Edge 支持；Firefox/Safari 部分版本不支持。 */
export const CSS_D_MORPH_SUPPORTED = canCss('d', 'path("M0 0 L1 1")');
/** SMIL <animate> 作为 AVD 回退通道（比 CSS d 覆盖更广）。 */
export const SMIL_SUPPORTED =
  typeof document !== 'undefined' &&
  typeof document.createElementNS('http://www.w3.org/2000/svg', 'animate').getAttribute === 'function';

/** height: 0 → auto 原生过渡（Chrome 129+）。 */
export const CSS_INTERPOLATE_SIZE_SUPPORTED = canCss('interpolate-size', 'allow-keywords');
/** CSS anchor positioning（tooltip / dropdown 原生锚定与翻转）。 */
export const CSS_ANCHOR_SUPPORTED = canCss('anchor-name', '--md-a') && canCss('position-anchor', '--md-a');
/** display/overlay 离散属性可过渡 + @starting-style 进入动画。 */
export const CSS_STARTING_STYLE_SUPPORTED = canCss('transition-behavior', 'allow-discrete');
/** View Transitions：主题切换的跨快照淡入。 */
export const VIEW_TRANSITIONS_SUPPORTED = hasApi('startViewTransition', typeof document !== 'undefined' ? document : undefined);
/** CSS @property 注册（--md-elev-dp 可插值的前提）。 */
export const CSS_REGISTER_PROPERTY_SUPPORTED = hasApi('registerProperty', typeof CSS !== 'undefined' ? CSS : undefined);
/** CSS color-mix()：状态层由主色实时派生。 */
export const CSS_COLOR_MIX_SUPPORTED = canCss('color: color-mix(in srgb, red 20%, white)');
/** CSS container queries：组件脱离视口、按容器自适应。 */
export const CSS_CONTAINER_QUERIES_SUPPORTED = canCss('container-type', 'inline-size');

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function prefersForcedColors(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(forced-colors: active)').matches;
}

/** 能力快照，便于展示页 / CI 取证一次性 dump 到 data 属性或 JSON。 */
export function webCapabilitySnapshot(): Record<string, boolean> {
  return {
    cssDMorph: CSS_D_MORPH_SUPPORTED,
    smil: SMIL_SUPPORTED,
    interpolateSize: CSS_INTERPOLATE_SIZE_SUPPORTED,
    anchorPositioning: CSS_ANCHOR_SUPPORTED,
    startingStyle: CSS_STARTING_STYLE_SUPPORTED,
    viewTransitions: VIEW_TRANSITIONS_SUPPORTED,
    registerProperty: CSS_REGISTER_PROPERTY_SUPPORTED,
    colorMix: CSS_COLOR_MIX_SUPPORTED,
    containerQueries: CSS_CONTAINER_QUERIES_SUPPORTED,
    reducedMotion: prefersReducedMotion(),
    forcedColors: prefersForcedColors(),
  };
}
