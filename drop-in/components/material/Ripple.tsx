import React, { useCallback, useState } from 'react';

interface RippleWave {
  id: number;
  x: number;
  y: number;
  size: number;
  /** AOSP GLSL: center = mix(in_touch, in_origin, saturate(in_progress * 2.0)) */
  dx: number;
  dy: number;
}

interface UseRippleResult {
  ripples: RippleWave[];
  triggerRipple: (e: React.MouseEvent<HTMLElement>) => void;
}

export function useMaterialRipple(disabled?: boolean): UseRippleResult {
  const [ripples, setRipples] = useState<RippleWave[]>([]);

  const triggerRipple = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (disabled) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;

      // AOSP RippleDrawable.computeRadius() = sqrt((w/2)^2 + (h/2)^2)（hotspot 半对角线）；
      // RippleShader.setRadius(r) → in_maxRadius = r * 2.3f。
      // 换算成 Web 圆的直径：size = 2 * 2.3 * hypot(w,h)/2 = 2.3 * hypot(w,h)。
      // 旧实现 max(w,h)*2.2 在方形控件上半径 = 1.1*w，点角落时到对角 1.414*w 覆盖不全。
      const size = 2.3 * Math.hypot(rect.width, rect.height);

      // GLSL: center = mix(in_touch, in_origin, saturate(in_progress * 2.0))
      // → 前 50% 行程从触点漂向 hotspotBounds 中心，之后固定。
      const dx = rect.width / 2 - x;
      const dy = rect.height / 2 - y;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-3), { id, x, y, size, dx, dy }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 480);
    },
    [disabled]
  );

  return { ripples, triggerRipple };
}

export const RippleLayer: React.FC<{
  ripples: RippleWave[];
  color: string;
  opacity?: number;
}> = ({ ripples, color, opacity = 0.2 }) => (
  <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
    {ripples.map((r) => (
      <span
        key={r.id}
        className="material-ripple-wave"
        style={
          {
            left: r.x,
            top: r.y,
            width: r.size,
            height: r.size,
            backgroundColor: color,
            '--ripple-opacity': String(opacity),
            '--ripple-dx': `${r.dx}px`,
            '--ripple-dy': `${r.dy}px`,
          } as React.CSSProperties
        }
      />
    ))}
  </span>
);
