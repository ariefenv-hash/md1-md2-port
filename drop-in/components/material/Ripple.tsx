import React, { useCallback, useState } from 'react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';

/**
 * AOSP RippleForeground.java 逐值真源对齐：
 * - MD1（android-8.1.0_r1 RippleForeground.java）：
 *     mStartRadius = 0（MathUtils.lerp(0, mTargetRadius, mTweenRadius)）
 *     bounded exit: origin 300ms / radius 800ms / opacity 400ms
 * - MD2（android-9.0.0_r1 ~ android-11.0.0_r1 RippleForeground.java，第 112 行）：
 *     mStartRadius = Math.max(bounds.width(), bounds.height()) * 0.3f;（最大边长 60% 直径，非零！）
 *     clampStartingPosition() 将触点钳制到半径 r = max(0, mTargetRadius - mStartRadius) 内；
 *     RIPPLE_ENTER_DURATION = 225ms，RIPPLE_ORIGIN_DURATION = 225ms（0.4, 0, 0.2, 1），
 *     OPACITY_ENTER_DURATION = 75ms，OPACITY_HOLD_DURATION = 225ms，OPACITY_EXIT_DURATION = 150ms。
 *
 * 注：远端第 52 轮误用了 Android 12（API 31）RippleAnimationSession / RippleShader（scale 0 起、
 * 2.3 × hypot），现修正回 MD1/MD2 对应真源版本。
 */
export const RIPPLE_TOKENS = {
  md1: {
    startRadiusRatioOfMaxDim: 0,
    boundedOriginExitDurationMs: 300,
    boundedRadiusExitDurationMs: 800,
    boundedOpacityExitDurationMs: 400,
    opacityEnterDurationFastMs: 120,
    rippleEnterDelayMs: 80,
    maxBoundedRadiusDp: 350,
  },
  md2: {
    startRadiusRatioOfMaxDim: 0.3,
    rippleEnterDurationMs: 225,
    rippleOriginDurationMs: 225,
    opacityEnterDurationMs: 75,
    opacityHoldDurationMs: 225,
    opacityExitDurationMs: 150,
    totalDurationMs: 375,
    easingCss: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
} as const;

export interface RippleMetrics {
  generation: 'md1' | 'md2';
  boundsWidth: number;
  boundsHeight: number;
  pointerX: number;
  pointerY: number;
  clampedX: number;
  clampedY: number;
  startRadius: number;
  targetRadius: number;
  startScale: number;
  dx: number;
  dy: number;
}

export interface RippleWave extends RippleMetrics {
  id: number;
  size: number;
}

export function computeRippleMetrics(
  width: number,
  height: number,
  pointerX: number,
  pointerY: number,
  generation: 'md1' | 'md2'
): RippleMetrics {
  const cx = width / 2;
  const cy = height / 2;
  const targetRadius = Math.hypot(cx, cy);

  if (generation === 'md1') {
    return {
      generation,
      boundsWidth: width,
      boundsHeight: height,
      pointerX,
      pointerY,
      clampedX: pointerX,
      clampedY: pointerY,
      startRadius: 0,
      targetRadius,
      startScale: 0,
      dx: cx - pointerX,
      dy: cy - pointerY,
    };
  }

  // MD2 android-9.0.0_r1 ~ android-11.0.0_r1 RippleForeground.java:112
  const startRadius = Math.max(width, height) * RIPPLE_TOKENS.md2.startRadiusRatioOfMaxDim;
  const startScale = targetRadius > 0 ? Math.min(1, startRadius / targetRadius) : 0;

  // clampStartingPosition()
  const rawDx = pointerX - cx;
  const rawDy = pointerY - cy;
  const r = Math.max(0, targetRadius - startRadius);
  const distSq = rawDx * rawDx + rawDy * rawDy;
  let clampedX = pointerX;
  let clampedY = pointerY;
  if (distSq > r * r && distSq > 0) {
    const scale = r / Math.sqrt(distSq);
    clampedX = cx + rawDx * scale;
    clampedY = cy + rawDy * scale;
  }

  return {
    generation,
    boundsWidth: width,
    boundsHeight: height,
    pointerX,
    pointerY,
    clampedX,
    clampedY,
    startRadius,
    targetRadius,
    startScale,
    dx: cx - clampedX,
    dy: cy - clampedY,
  };
}

interface UseRippleResult {
  ripples: RippleWave[];
  triggerRipple: (e: React.MouseEvent<HTMLElement>) => void;
}

export function useMaterialRipple(
  disabled?: boolean,
  onMetric?: (metrics: RippleMetrics) => void
): UseRippleResult {
  const { generation } = useMaterialTheme();
  const [ripples, setRipples] = useState<RippleWave[]>([]);

  const triggerRipple = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (disabled) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const pointerX = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const pointerY = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const metrics = computeRippleMetrics(rect.width, rect.height, pointerX, pointerY, generation);
      const size = metrics.targetRadius * 2;
      const id = Date.now() + Math.random();
      const removeAfterMs = generation === 'md2' ? 390 : 540;

      if (onMetric) onMetric(metrics);

      setRipples((prev) => [...prev.slice(-3), { ...metrics, id, size }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, removeAfterMs);
    },
    [disabled, generation, onMetric]
  );

  return { ripples, triggerRipple };
}

export const RippleLayer: React.FC<{
  ripples: RippleWave[];
  color: string;
  opacity?: number;
}> = ({ ripples, color, opacity = 0.24 }) => (
  <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
    {ripples.map((r) => (
      <span
        key={r.id}
        data-ripple-gen={r.generation}
        data-ripple-start-radius={r.startRadius.toFixed(2)}
        data-ripple-start-scale={r.startScale.toFixed(4)}
        className={
          r.generation === 'md2'
            ? 'material-ripple-wave material-ripple-wave--md2'
            : 'material-ripple-wave'
        }
        style={
          {
            left: r.clampedX,
            top: r.clampedY,
            width: r.size,
            height: r.size,
            backgroundColor: color,
            '--ripple-opacity': String(opacity),
            '--ripple-start-scale': String(r.startScale),
            '--ripple-dx': `${r.dx}px`,
            '--ripple-dy': `${r.dy}px`,
          } as React.CSSProperties
        }
      />
    ))}
  </span>
);
