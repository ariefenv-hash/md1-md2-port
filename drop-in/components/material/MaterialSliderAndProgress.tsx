import React, { useState } from 'react';
import { getMaterialShadowStyle } from '../../aosp/shadowFilter';
import { Star } from '../../icons';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';


/**
 * SeekBar (MD1) / Slider (MD2):
 * - MD1: seekbar_track_background_height_material=2dp, thumb=16dp, colorControlActivated (#009688 / #80CBC4)
 * - MD2: mtrl_slider_track_height=4dp, thumb_radius=10dp (20dp), halo=24dp (48dp), floating value label 26dp
 */
export const MaterialSlider: React.FC<{
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
  discrete?: boolean;
  label?: string;
}> = ({ value, min = 0, max = 100, step = 1, onChange, discrete = false, label }) => {
  const { generation, tokens } = useMaterialTheme();
  const [dragging, setDragging] = useState(false);

  const isMd1 = generation === 'md1';
  const accent = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;
  const pct = ((value - min) / (max - min)) * 100;
  const trackH = tokens.dimens.sliderTrackHeightDp;
  const thumbD = tokens.dimens.sliderThumbRadiusDp * 2;
  const tickCount = discrete && step > 0 ? Math.floor((max - min) / step) + 1 : 0;

  return (
    <div className="w-full max-w-[320px] select-none">
      {label && (
        <div className="flex items-center justify-between mb-1">
          <span style={{ fontSize: '14px', color: tokens.colors.textColorPrimary }}>{label}</span>
          <span
            className="font-mono tabular-nums"
            style={{ fontSize: '12px', color: tokens.colors.textColorSecondary }}
          >
            {value}
          </span>
        </div>
      )}
      <div className="relative flex items-center" style={{ height: '48px' }}>
        {/* Inactive Track */}
        <div
          className="absolute left-0 right-0 rounded-full overflow-hidden"
          style={{
            height: `${trackH}px`,
            backgroundColor: accent,
            opacity: isMd1 ? 0.3 : 0.24,
          }}
        />
        {/* Active Track */}
        <div
          className="absolute left-0 rounded-full"
          style={{
            height: `${trackH}px`,
            width: `${pct}%`,
            backgroundColor: accent,
          }}
        />

        {/* Discrete Tick Marks */}
        {tickCount > 1 && tickCount <= 21 && (
          <div className="pointer-events-none absolute left-0 right-0 flex justify-between px-0.5">
            {Array.from({ length: tickCount }).map((_, i) => (
              <span
                key={i}
                className="rounded-full"
                style={{
                  width: 2,
                  height: 2,
                  backgroundColor:
                    (i / (tickCount - 1)) * 100 <= pct
                      ? isMd1
                        ? tokens.colors.colorOnSecondary
                        : tokens.colors.colorOnPrimary
                      : accent,
                  opacity: 0.75,
                }}
              />
            ))}
          </div>
        )}

        {/* MD2 Floating Value Label Bubble (mtrl_slider_label_square_side=26dp) */}
        {!isMd1 && dragging && (
          <div
            className="pointer-events-none absolute -top-5 -translate-x-1/2 flex items-center justify-center rounded-full font-medium tabular-nums"
            style={{
              left: `${pct}%`,
              width: '28px',
              height: '28px',
              backgroundColor: accent,
              color: tokens.colors.colorOnPrimary,
              fontSize: '12px',
              ...getMaterialShadowStyle(2),
            }}
          >
            {value}
          </div>
        )}

        {/* Visual Thumb + Halo */}
        <div
          className="pointer-events-none absolute -translate-x-1/2 flex items-center justify-center rounded-full transition-transform duration-100"
          style={{
            left: `${pct}%`,
            width: `${tokens.dimens.sliderHaloRadiusDp * 2}px`,
            height: `${tokens.dimens.sliderHaloRadiusDp * 2}px`,
            backgroundColor: dragging ? accent : 'transparent',
            opacity: dragging ? 0.18 : 1,
          }}
        />
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-full transition-transform duration-100"
          style={{
            left: `${pct}%`,
            width: `${thumbD}px`,
            height: `${thumbD}px`,
            backgroundColor: accent,
            ...getMaterialShadowStyle(1, !isMd1),
            transform: dragging && isMd1 ? 'scale(1.25)' : 'scale(1)',
          }}
        />

        {/* Accessible Range Input */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onMouseDown={() => setDragging(true)}
          onMouseUp={() => setDragging(false)}
          onTouchStart={() => setDragging(true)}
          onTouchEnd={() => setDragging(false)}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={label || 'Slider'}
          className="relative z-10 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
};

/**
 * 系统进度指示器（加载圈 / 加载条）的 Web 可交互观察壳。
 *
 * 【第 60 轮 · 真源归位】系统里本来就有这个组件，不是应用自主设计，也不是
 * 「未找到的仿制品」。真源链见 drop-in/aosp/systemProgressComponents.ts：
 *   ① framework（设计来源）：`android.widget.ProgressBar`（API 1，
 *      core/java/android/widget/ProgressBar.java；MAX_LEVEL=10000、
 *      PROGRESS_ANIM_DURATION=80、DecelerateInterpolator）+ 系统资源
 *      `progress_horizontal_material.xml`（layer-list 三 item、
 *      scaleWidth=100%）、`progress_indeterminate_horizontal_material.xml`
 *      与 `vector_drawable_progress_bar_*` 三档环形矢量。
 *   ② MDC 库层（二代）：`BaseProgressIndicator` /
 *      `LinearProgressIndicator` / `CircularProgressIndicator`，
 *      `mtrl_progress_circular_size_extra_small=20dp` 等尺寸真源。
 *   ③ 本仓：仅做等价于 role=progressbar 的观察壳，不冒充系统组件本身。
 *
 * 尺寸口径（与既有真源逐值一致，本轮未改）：
 * - MD1: 4dp height, square corners; circular medium 48dp / small 16dp
 * - MD2: 4dp thickness, optional 2dp rounded corners; circular medium 40dp / small 28dp
 */
export const MaterialProgressIndicator: React.FC<{
  type?: 'linear' | 'circular';
  value?: number; // undefined => indeterminate
  size?: 'extra_small' | 'small' | 'medium' | 'large';
  rounded?: boolean;
}> = ({ type = 'linear', value, size = 'medium', rounded = false }) => {
  const { generation, tokens } = useMaterialTheme();
  const isMd1 = generation === 'md1';
  const color = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  if (type === 'linear') {
    const corner = !isMd1 && rounded ? '2px' : '0px';
    return (
      <div
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative w-full overflow-hidden"
        style={{
          height: `${tokens.dimens.progressBarHeightDp}px`,
          borderRadius: corner,
          backgroundColor: 'transparent',
        }}
      >
        <div
          className="absolute inset-0"
          style={{ backgroundColor: color, opacity: 0.24 }}
        />
        {value !== undefined ? (
          <div
            className="h-full transition-all duration-200"
            style={{
              width: `${Math.max(0, Math.min(100, value))}%`,
              backgroundColor: color,
              borderRadius: corner,
            }}
          />
        ) : (
          <>
            <div
              className="md-linear-bar-1 absolute top-0 bottom-0"
              style={{ backgroundColor: color, borderRadius: corner }}
            />
            <div
              className="md-linear-bar-2 absolute top-0 bottom-0"
              style={{ backgroundColor: color, borderRadius: corner }}
            />
          </>
        )}
      </div>
    );
  }

  const diameter =
    size === 'large'
      ? isMd1
        ? 76 // progress_bar_size_large=76dp
        : 56
      : size === 'extra_small'
        ? 20 // mtrl_progress_circular_size_extra_small=20dp
        : size === 'small'
          ? tokens.dimens.progressCircularSmallDp
          : tokens.dimens.progressCircularMediumDp;
  const strokeWidth =
    size === 'extra_small'
      ? 2.5
      : size === 'small'
        ? isMd1
          ? 2.5
          : 3
        : 4;
  const radius = 20;
  const circumference = 2 * Math.PI * radius;

  return (
    <svg
      role="progressbar"
      aria-valuenow={value}
      width={diameter}
      height={diameter}
      viewBox="0 0 48 48"
      className={value === undefined ? 'md-circular-spinner' : undefined}
    >
      {!isMd1 && (
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={color}
          strokeOpacity={0.18}
          strokeWidth={strokeWidth}
        />
      )}
      <circle
        cx="24"
        cy="24"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap={!isMd1 && rounded ? 'round' : 'butt'}
        className={value === undefined ? 'md-circular-path' : undefined}
        strokeDasharray={value !== undefined ? circumference : undefined}
        strokeDashoffset={
          value !== undefined
            ? circumference * (1 - Math.max(0, Math.min(100, value)) / 100)
            : undefined
        }
        transform={value !== undefined ? 'rotate(-90 24 24)' : undefined}
      />
    </svg>
  );
};

/**
 * Widget.Material.RatingBar (MD1 native; preserved for consistency across generations)
 */
export const MaterialRatingBar: React.FC<{
  rating: number;
  max?: number;
  onChange: (r: number) => void;
}> = ({ rating, max = 5, onChange }) => {
  const { generation, tokens } = useMaterialTheme();
  const activeColor = generation === 'md1' ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="评分">
      {Array.from({ length: max }).map((_, idx) => {
        const starVal = idx + 1;
        const filled = starVal <= rating;
        return (
          <button
            key={starVal}
            type="button"
            onClick={() => onChange(starVal)}
            aria-label={`Rate ${starVal} of ${max}`}
            className="p-1 cursor-pointer transition-transform active:scale-90"
          >
            <Star
              size={24}
              fill={filled ? activeColor : 'transparent'}
              stroke={filled ? activeColor : tokens.colors.colorControlNormal}
              strokeWidth={1.75}
            />
          </button>
        );
      })}
    </div>
  );
};
