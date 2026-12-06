import React, { useCallback, useState } from 'react';

interface RippleWave {
  id: number;
  x: number;
  y: number;
  size: number;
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
      const size = Math.max(rect.width, rect.height) * 2.2;
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);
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
          } as React.CSSProperties
        }
      />
    ))}
  </span>
);
