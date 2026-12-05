import React from 'react';
import { getMaterialShadowCss } from './tokens';

/**
 * 第 43 轮 · 路径 B：SVG filter 双路光源 + 真实 alpha 轮廓
 *
 * 对齐 AOSP Skia `SkShadowUtils::DrawShadow` 的 **两** 路语义：
 *   ambientColor（全向环境光）+ spotColor（方向性 key light）
 * 旧的三层 box-shadow（key/penumbra/ambient）其实把 spot 拆成了两层，
 * 反而不贴真源；这里收敛成两路，并用 `SourceAlpha` 拿到元素渲染后的
 * 真实轮廓（圆角、clip-path、透明区、伪元素尖角都跟随），而不是 border-box 矩形。
 *
 * MDN: CSS `filter: url(#id)` 可作用于任意 HTML 元素；
 * SVG 滤镜链可用 `SourceAlpha` / `feComposite` / `feMerge` 组合多路光源。
 * 参考: AOSP gm/shadowutils.cpp · libs/hwui/AmbientShadow.cpp · ShadowTessellator.cpp
 *
 * 仍非 RenderThread 逐像素一致：Web 没有场景级 Z 排序、父级绘制、
 * 遮挡关系与系统光源位置/半径。此处是 Web 能做到的极限逼近。
 */

/** 覆盖组件实际用到的全部 elevation（0~24dp，整数档），未列出的 clamp 到边界 */
export const SHADOW_STEPS: number[] = Array.from({ length: 25 }, (_, i) => i);

export const SHADOW_AMBIENT_ALPHA = 0.12;

export function shadowFilterId(dp: number): string {
  const step = Math.max(0, Math.min(24, Math.round(dp)));
  return `md-elev-${step}`;
}

/** key light：方向性，偏下；blur 与 alpha 随 dp 变化（高海拔更扩散而非更黑） */
function keyBlur(dp: number): number { return Math.max(1, Math.round(dp * 1.0)); }
function keyDy(dp: number): number { return Math.max(1, Math.round(dp * 0.5)); }
function keyAlpha(dp: number): number { return +(0.20 - Math.min(dp, 24) * 0.002).toFixed(3); }
function ambientBlur(dp: number): number { return Math.max(2, Math.round(dp * 2.0)); }

const FORCE_FALLBACK =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('shadowFallback');

/** 能力探测：CSS.supports 的 url() 引用 + filter 属性可用性。?shadowFallback=1 可强制回退做对照。 */
export const SVG_SHADOW_SUPPORTED: boolean =
  !FORCE_FALLBACK &&
  (() => {
    if (typeof window === 'undefined' || typeof CSS === 'undefined') return false;
    try {
      return (
        CSS.supports('filter', 'url(#md-shadow-probe)') &&
        'filter' in document.documentElement.style
      );
    } catch {
      return false;
    }
  })();

/**
 * 统一的阴影样式入口。所有组件都用 `...getMaterialShadowStyle(dp)` 展开，
 * 支持 SVG 时走双路光源 + 真实轮廓，否则原样回退到第 42 轮的三层曲线。
 * enabled=false 用于条件分支（outlined / MD1 / 进度阈值等原本写 'none' 的地方）。
 */
export function getMaterialShadowStyle(dp: number, enabled = true): React.CSSProperties {
  if (!enabled || dp <= 0) return { boxShadow: 'none' };
  if (!SVG_SHADOW_SUPPORTED) return { boxShadow: getMaterialShadowCss(dp) };
  return { filter: `url(#${shadowFilterId(dp)})` };
}

/**
 * 挂在 App 根节点一次。每个 dp 档一个 filter：
 *   SourceAlpha → [key: blur → offset → flood → composite]
 *              → [ambient: blur → flood → composite]
 *              → feMerge(两路阴影 + SourceGraphic)
 * `colorInterpolationFilters="sRGB"` 避免 linearRGB 造成的颜色/alpha 偏色；
 * filter region 放大到 220% 防止大 dp 的阴影被裁切。
 */
export const MaterialShadowDefs: React.FC = () => (
  <svg
    className="md-shadow-defs"
    data-shadow-engine={SVG_SHADOW_SUPPORTED ? 'svg-dual-light' : 'css-fallback'}
    aria-hidden="true"
    focusable="false"
    width="0"
    height="0"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      {SHADOW_STEPS.map((dp) => (
        <filter
          key={dp}
          id={shadowFilterId(dp)}
          x="-60%"
          y="-60%"
          width="220%"
          height="220%"
          colorInterpolationFilters="sRGB"
        >
          {/* ① key light（方向性 spot shadow） */}
          <feGaussianBlur in="SourceAlpha" stdDeviation={keyBlur(dp)} result={`k${dp}b`} />
          <feOffset in={`k${dp}b`} dx="0" dy={keyDy(dp)} result={`k${dp}o`} />
          <feFlood floodColor="#000000" floodOpacity={keyAlpha(dp)} result={`k${dp}c`} />
          <feComposite in={`k${dp}c`} in2={`k${dp}o`} operator="in" result={`k${dp}s`} />
          {/* ② ambient light（全向环境光，无偏移） */}
          <feGaussianBlur in="SourceAlpha" stdDeviation={ambientBlur(dp)} result={`a${dp}b`} />
          <feFlood floodColor="#000000" floodOpacity={SHADOW_AMBIENT_ALPHA} result={`a${dp}c`} />
          <feComposite in={`a${dp}c`} in2={`a${dp}b`} operator="in" result={`a${dp}s`} />
          {/* ③ 两路合成 + 原图盖回（SourceGraphic 不经采样，文字不被糊） */}
          <feMerge>
            <feMergeNode in={`k${dp}s`} />
            <feMergeNode in={`a${dp}s`} />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      ))}
    </defs>
  </svg>
);
