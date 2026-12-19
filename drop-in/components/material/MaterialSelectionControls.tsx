import React, { useState, useRef } from 'react';
import { getMaterialShadowStyle } from '../../aosp/shadowFilter';
import { Check, X } from '../../icons';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';
import { resolveElevatedSurfaceColor } from '../../aosp/tokens';
import { CSS_D_MORPH_SUPPORTED, SMIL_SUPPORTED } from '../../aosp/webCaps';
import { RippleLayer, useMaterialRipple } from './Ripple';
import { AVD_PATHS } from '../../aosp/avdPaths';

/**
 * CheckBox（第 47 / 48 轮）：
 * - MD1: Widget.Material.CompoundButton.CheckBox (40dp ripple halo, 2dp corner)
 * - MD2: Widget.MaterialComponents.CompoundButton.CheckBox (48dp touch target, colorPrimary)
 * - 第 49 轮：原样渲染 AOSP vector 的 pathData + CSS `d` morph，
 *     形状逐像素一致（不再用 stroke / border 近似）；勾是反向子路径挖空，
 *     露出表面色。详见 docs/AUDIT-R49.md。
 */
export const MaterialCheckBox: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, disabled = false }) => {
  const { generation, tokens } = useMaterialTheme();
  const { ripples, triggerRipple } = useMaterialRipple(disabled);
  const accent = generation === 'md1' ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;
  const haloSize = generation === 'md1' ? 40 : 48;

  // 初渲染保持静态（Android 初始态不播动画），交互后才挂 is-on / is-off。
  const [interacted, setInteracted] = useState(false);
  const animCls = interacted
    ? checked ? 'is-on' : 'is-off'
    : checked ? 'is-init-on' : 'is-init-off';

  // AOSP vector 整体 tint = @color/control_checkable_material：
  // state_checked 立刻切到 colorControlActivated，动画全程用「目标态」颜色。
  // 勾是反向子路径挖空，露出控件后面的表面色（不是 onPrimary 白勾）。
  const tint = disabled
    ? tokens.colors.textColorDisabled
    : checked ? accent : tokens.colors.colorControlNormal;

  return (
    <label
      className={`inline-flex items-center gap-1 select-none ${
        disabled ? 'cursor-not-allowed' : 'cursor-pointer'
      }`}
      style={{ color: disabled ? tokens.colors.textColorDisabled : tokens.colors.textColorPrimary }}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        data-checkbox-avd={interacted ? (checked ? 'on' : 'off') : 'idle'}
        disabled={disabled}
        onClick={(e) => {
          triggerRipple(e);
          if (!disabled) { setInteracted(true); onChange(!checked); }
        }}
        style={{ width: haloSize, height: haloSize, '--md-cb-tint': tint } as React.CSSProperties}
        className="relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 cursor-pointer disabled:cursor-not-allowed"
      >
        <RippleLayer ripples={ripples} color={checked ? accent : tokens.colors.colorControlNormal} opacity={0.2} />
        {/* 第 49 轮：AOSP 原始 pathData 直接渲染（48 viewport，drawable 32dp→32px，方框 18px）。
            shape = check group 的 box_outer_merged / check_path_merged，
            hole  = box_dilate group 的 box_inner_merged。
            两条都是「外框 + 反向子路径」，fill-rule 默认 nonzero：
              unchecked → hole 可见（14×14 内孔 = 空心细框），shape 隐藏
              checked   → shape 可见（实心框挖出勾），hole 隐藏
            CSS `d` 对真源 from/to 做逐像素 morph，opacity 对应 fillAlpha。 */}
        <svg
          data-web-native="avd-check"
          viewBox="0 0 48 48"
          width="32"
          height="32"
          aria-hidden="true"
          className="relative z-10"
          style={{ display: 'block' }}
        >
          <g className={`md-cb-breathe ${animCls}`}>
            <path className={`md-cb-shape ${animCls}`} d={AVD_PATHS.cbUncheckedOuter} />
            <path className={`md-cb-hole ${animCls}`} d={AVD_PATHS.cbUncheckedInner} />
          </g>
        </svg>
      </button>
      {label && (
        <span style={{ fontSize: `${tokens.typography.body2.fontSizePx}px` }}>{label}</span>
      )}
    </label>
  );
};

/**
 * RadioButton（第 49 轮）：原样渲染 AOSP btn_radio_{on,off}_mtrl.xml。
 * viewport 32×32 → SVG 32px，环半径 9 + stroke 2 = 外径 20px，
 * 内点半径 5 = 直径 10px，与 MDC 口径一致。
 * ring_outer 与 dot_group 在真源里是兄弟 group，各自独立缩放：
 *   off→on 498ms：dot 0→1.5→1、ring 1→.5→.9→1、stroke 2→18→2
 *   on→off 499ms：dot 1→1.4→0、ring 1→.9→.5→1
 * stroke 18 在 32 viewport 里外半径达 18 > 16 会被裁 —— AOSP 原样如此，
 * 不是 Web 的偏差，按 32 viewport 搬运即可逐像素一致。
 */
export const MaterialRadioButton: React.FC<{
  selected: boolean;
  onSelect: () => void;
  label?: string;
  disabled?: boolean;
}> = ({ selected, onSelect, label, disabled = false }) => {
  const { generation, tokens } = useMaterialTheme();
  const { ripples, triggerRipple } = useMaterialRipple(disabled);
  const accent = generation === 'md1' ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;
  const haloSize = generation === 'md1' ? 40 : 48;
  const tint = disabled
    ? tokens.colors.textColorDisabled
    : selected ? accent : tokens.colors.colorControlNormal;

  const [interacted, setInteracted] = useState(false);
  const animCls = interacted
    ? selected ? 'is-on' : 'is-off'
    : selected ? 'is-init-on' : 'is-init-off';

  return (
    <label
      className={`inline-flex items-center gap-1 select-none ${
        disabled ? 'cursor-not-allowed' : 'cursor-pointer'
      }`}
      style={{ color: disabled ? tokens.colors.textColorDisabled : tokens.colors.textColorPrimary }}
    >
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        data-radio-avd={interacted ? (selected ? 'on' : 'off') : 'idle'}
        disabled={disabled}
        onClick={(e) => {
          triggerRipple(e);
          if (!disabled) { setInteracted(true); onSelect(); }
        }}
        style={{ width: haloSize, height: haloSize, '--md-rb-tint': tint } as React.CSSProperties}
        className="relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 cursor-pointer disabled:cursor-not-allowed"
      >
        <RippleLayer ripples={ripples} color={selected ? accent : tokens.colors.colorControlNormal} opacity={0.2} />
        <svg
          data-web-native="avd-radio"
          viewBox="0 0 32 32"
          width="32"
          height="32"
          aria-hidden="true"
          className="relative z-10"
          style={{ display: 'block' }}
        >
          <path
            className={`md-rb-ring ${animCls}`}
            d={AVD_PATHS.rbRing}
            strokeWidth="2"
          />
          <path
            className={`md-rb-dot ${animCls}`}
            d={AVD_PATHS.rbDot}
          />
        </svg>
      </button>
      {label && (
        <span style={{ fontSize: `${tokens.typography.body2.fontSizePx}px` }}>{label}</span>
      )}
    </label>
  );
};

/**
 * Switch —— 两代实现分离（用户 2026-12-05 指令）
 *
 * MD1 (AOSP android-8.1.0_r1)：switch_track_material.xml 是 animated-vector，
 *   轨道在「方角细线 ↔ 胶囊」之间形变，14dp track / 20dp thumb /
 *   switch_thumb_normal_material_light=#F1F1F1、dark=#BDBDBD，thumb 1dp 高程。
 *   本实现用 CSS `d` 形变复刻该 AVD（md-avd-track keyframes）。
 *
 * MD2 (MDC-Android 1.4.0 SwitchMaterial)：switchmaterial-styles.xml 的
 *   Widget.MaterialComponents.CompoundButton.Switch 指定 useMaterialThemeColors、
 *   minWidth/minHeight=minTouchTargetSize(48dp)；switchmaterial-dimens.xml 的
 *   mtrl_switch_thumb_elevation=4dp。轨道是**固定胶囊**、不做 AVD 形变，
 *   thumb 带 4dp 高程、48dp 触摸目标、颜色由主题色驱动。
 */
export const MaterialSwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, disabled = false }) => {
  const { generation, mode, tokens } = useMaterialTheme();
  const { ripples, triggerRipple } = useMaterialRipple(disabled);
  const isMd2 = generation === 'md2';
  const accent = generation === 'md1' ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  /* AOSP android-8.1.0_r1 core/java/android/widget/Switch.java onTouchEvent()：
     hitThumb → TOUCH_MODE_DOWN → 超过 mTouchSlop 转 TOUCH_MODE_DRAGGING →
     newPos = max(0, min(mThumbPosition + dx, getThumbScrollRange()))；
     stopDrag 用 VelocityTracker：|xvel| > mMinFlingVelocity 则按速度方向定态，
     否则 getTargetCheckedState() = mThumbPosition <= range/2；cancelSuperTouch 屏蔽 click。
     ⚠ 方向口径：AOSP mThumbPosition 0=checked、range=unchecked；
     本 Web 实现用 0=unchecked、1=checked（与 SwitchCompat.getThumbPosition 一致），
     故 fling 判据取反、阈值判据取 > 0.5，其余公式逐值照抄。 */
  const TOUCH_SLOP = 8;              // ViewConfiguration.getScaledTouchSlop 常用值
  const MIN_FLING_VELOCITY = 120;    // ViewConfiguration.getScaledMinimumFlingVelocity 量级
  const dragRef = useRef<{ mode: 'idle'|'down'|'dragging'; x:number; y:number;
                           t:number; vel:number; pointerId:number } | null>(null);
  const suppressClickRef = useRef(false);
  const posRef = useRef<number>(0);
  const [dragPos, setDragPos] = useState<number | null>(null);
  const controlHLocal = isMd2 ? 48 : 36;
  const controlWLocal = isMd2 ? 48 : 44;
  const thumbDLocal = tokens.dimens.switchThumbDiameterDp;
  const startXLocal = 4 - (36 - thumbDLocal) / 2;
  const endXLocal = controlWLocal - 4 - thumbDLocal - 8;
  const rangeLocal = endXLocal - startXLocal;

  const trackColor = disabled
    ? mode === 'light'
      ? 'rgba(0, 0, 0, 0.12)'
      : 'rgba(255, 255, 255, 0.12)'
    : checked
      ? accent
      : mode === 'light'
        ? '#000000'
        : '#FFFFFF';

  const trackOpacity = disabled
    ? 1
    : checked
      ? tokens.colors.switchTrackCheckedAlpha
      : tokens.colors.switchTrackUncheckedAlpha;

  // MD2 dark：4dp ElevationOverlay 合成到 thumb（MDC 1.4.0 elevation 语义）
  const md2DarkThumbColor = resolveElevatedSurfaceColor('#121212', 4, true, '#FFFFFF');
  const thumbColor = disabled
    ? tokens.colors.switchThumbDisabled
    : checked
      ? accent
      : isMd2 && mode === 'dark'
        ? md2DarkThumbColor
        : tokens.colors.switchThumbNormal;

  // MD2 48dp 触摸目标；MD1 保留 AOSP 36dp 控件高度
  const controlH = isMd2 ? 48 : 36;
  const controlW = isMd2 ? 48 : 44;

  return (
    <label
      className={`inline-flex items-center gap-3 select-none ${
        disabled ? 'cursor-not-allowed' : 'cursor-pointer'
      }`}
      style={{ color: disabled ? tokens.colors.textColorDisabled : tokens.colors.textColorPrimary }}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label || 'Switch'}
        data-switch-generation={generation}
        data-web-native={isMd2 ? 'mdc-switch' : 'aosp-avd-switch'}
        disabled={disabled}
        onClick={(e) => {
          if (suppressClickRef.current) { suppressClickRef.current = false; return; }
          triggerRipple(e);
          if (!disabled) onChange(!checked);
        }}
        onPointerDown={(e) => {
          if (disabled || e.button !== 0) return;
          dragRef.current = { mode:'down', x:e.clientX, y:e.clientY, t:performance.now(), vel:0, pointerId:e.pointerId };
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d || d.pointerId !== e.pointerId) return;
          const now = performance.now(), dt = Math.max(1, now - d.t), dx = e.clientX - d.x;
          d.vel = d.vel * 0.7 + (dx / dt) * 1000 * 0.3;
          d.t = now;
          if (d.mode === 'down') {
            if (Math.abs(e.clientX - d.x) <= TOUCH_SLOP &&
                Math.abs(e.clientY - d.y) <= TOUCH_SLOP) return;
            d.mode = 'dragging';
            d.x = e.clientX; d.y = e.clientY;    // 真源进入 dragging 时更新 mTouchX/Y
            posRef.current = checked ? 1 : 0;
            setDragPos(posRef.current);
            return;
          }
          if (d.mode === 'dragging') {
            const next = Math.max(0, Math.min(1, posRef.current + dx / rangeLocal));
            posRef.current = next;
            d.x = e.clientX;
            setDragPos(next);
          }
        }}
        onPointerUp={(e) => {
          const d = dragRef.current;
          if (!d || d.pointerId !== e.pointerId) return;
          if (d.mode === 'dragging') {
            const pos = posRef.current;
            // stopDrag：速度优先，其次看是否过半（真源 getTargetCheckedState）
            const next = Math.abs(d.vel) > MIN_FLING_VELOCITY
              ? d.vel > 0
              : pos > 0.5;
            suppressClickRef.current = true;   // cancelSuperTouch 等价：屏蔽合成 click
            setDragPos(null);
            dragRef.current = null;
            if (next !== checked) onChange(next);
          } else {
            dragRef.current = null;
          }
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
        }}
        onPointerCancel={() => { dragRef.current = null; setDragPos(null); }}
        className="relative inline-flex items-center cursor-pointer disabled:cursor-not-allowed shrink-0"
        style={{ width: controlW, height: controlH, touchAction: 'none' }}
      >
        {isMd2 ? (
          // MDC：固定胶囊轨道，无 path 形变；颜色 = 主题的 38% 状态层
          <span
            className="absolute left-1 right-1 rounded-full transition-colors duration-150"
            style={{
              height: `${tokens.dimens.switchTrackHeightDp}px`,
              backgroundColor: trackColor,
              opacity: trackOpacity,
            }}
          />
        ) : (
          // AOSP 8.1：animated-vector 方角 ↔ 胶囊
          <span
            className="absolute left-1 right-1 overflow-hidden"
            style={{ height: `${tokens.dimens.switchTrackHeightDp}px`, borderRadius: '7px' }}
          >
            <svg
              data-web-native="avd-track"
              viewBox="0 0 34 14"
              width="100%"
              height="14"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{ display: 'block' }}
            >
              <path
                key={checked ? 'avd-on' : 'avd-off'}
                className={CSS_D_MORPH_SUPPORTED ? `md-avd-track ${checked ? 'is-on' : 'is-off'}` : undefined}
                d={checked ? 'M7 1 L27 1 L27 13 L7 13' : 'M2 7 L2 7 L32 7 L32 7'}
                fill={trackColor}
                opacity={trackOpacity}
                stroke={trackColor}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                data-avd-engine={CSS_D_MORPH_SUPPORTED ? 'css-d' : SMIL_SUPPORTED ? 'smil' : 'static'}
              >
                {/* 跨浏览器回退：Firefox / 旧 Safari 没有 CSS `d` 形变时，
                    SMIL <animate> 用等命令数 path 完成同一段方角↔胶囊 morph。 */}
                {!CSS_D_MORPH_SUPPORTED && SMIL_SUPPORTED && (
                  <animate
                    attributeName="d"
                    dur="180ms"
                    fill="freeze"
                    calcMode="spline"
                    keyTimes="0;1"
                    keySplines="0.4 0 0.2 1"
                    from={checked ? 'M2 7 L2 7 L32 7 L32 7' : 'M7 1 L27 1 L27 13 L7 13'}
                    to={checked ? 'M7 1 L27 1 L27 13 L7 13' : 'M2 7 L2 7 L32 7 L32 7'}
                  />
                )}
              </path>
            </svg>
          </span>
        )}
        {/* 20dp thumb + 36dp ripple halo。
            行程以 Android 11 真源为准（docs/reference/aosp-11.0.0_r48/）：
              Switch.java:1425-1442 getThumbScrollRange()
                = switchWidth - thumbWidth - trackPadding.L - trackPadding.R
              Switch.java:1415-1423 getThumbOffset() = thumbPosition(0..1) × range
              Switch.java:1270-1303 draw()：thumbInitialLeft += trackPadding.left
                ⇒ checked(1) 时 thumb drawable 右缘 == track 可见右缘
                （range 扣掉的 8dp 在 draw() 里补回 4dp，净扣 4dp = track 的 end inset）
              switch_track_material.xml:19-25 → start/end 4dp、height 14dp、radius 7dp
            映射到 Web：track 可见 x = 4 .. controlW-4；halo 内边距 (36-20)/2 = 8
              关闭 halo = 4-8 = -4                     → thumb 左缘贴轨道左缘
              打开 halo = controlW-4-20-8 = controlW-32 → thumb 右缘贴轨道右缘
            旧实现两代共用写死的 12：该值只对 44dp 的 MD1 成立，MD2 是 48dp，
            打开态右缘少 4px —— 即「打开没到最右侧」。
            AOSP 8.1 与 11 的 track XML / 色表 / thumb AVD / 行程公式逐字节一致，
            所以这不是版本差异，是移植时把行程写死所致。 */}
        <span
          data-thumb-halo="true"
          data-thumb-travel={checked ? 'end' : 'start'}
          data-thumb-drag={dragPos !== null ? 'true' : 'false'}
          className="relative z-10 flex items-center justify-center rounded-full overflow-hidden"
          style={{
            width: 36,
            height: 36,
            transition: dragPos !== null ? 'none' : 'transform 150ms, background-color 150ms',
            transform: `translateX(${dragPos !== null
              ? startXLocal + dragPos * rangeLocal
              : checked ? endXLocal : startXLocal}px)`,
          }}
        >
          <RippleLayer ripples={ripples} color={checked ? accent : tokens.colors.colorControlNormal} opacity={0.22} />
          <span
            className="relative z-10 rounded-full transition-colors duration-150"
            style={{
              width: `${tokens.dimens.switchThumbDiameterDp}px`,
              height: `${tokens.dimens.switchThumbDiameterDp}px`,
              backgroundColor: thumbColor,
              // MD2 明确 4dp（mtrl_switch_thumb_elevation），MD1 用 1dp
              ...getMaterialShadowStyle(isMd2 ? 4 : tokens.elevation.switchThumbDp),
            }}
          />
        </span>
      </button>
      {label && (
        <span style={{ fontSize: `${tokens.typography.body2.fontSizePx}px` }}>{label}</span>
      )}
    </label>
  );
};

/**
 * Chip:
 * - MD2 native: material/chip/res/values/styles.xml (Action, Filter, Choice, Entry; 32dp height, 16dp pill radius)
 * - MD1 note: Not part of AOSP frameworks/base MD1; renders with honest MD1 boundary styling if viewed.
 */
export const MaterialChip: React.FC<{
  label: string;
  variant?: 'action' | 'filter' | 'choice' | 'entry';
  selected?: boolean;
  onClick?: () => void;
  onDelete?: () => void;
  icon?: React.ReactNode;
}> = ({ label, variant = 'action', selected = false, onClick, onDelete, icon }) => {
  const { generation, mode, tokens } = useMaterialTheme();
  const { ripples, triggerRipple } = useMaterialRipple(false);
  const [hovered, setHovered] = useState(false);

  const isMd1 = generation === 'md1';
  const activeColor = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  const baseBg = selected
    ? isMd1
      ? 'rgba(0, 150, 136, 0.16)'
      : mode === 'dark'
        ? 'rgba(186, 134, 252, 0.24)'
        : 'rgba(98, 0, 238, 0.12)'
    : mode === 'dark'
      ? 'rgba(255, 255, 255, 0.10)'
      : 'rgba(0, 0, 0, 0.08)';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={(e) => {
        triggerRipple(e);
        onClick?.();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        height: '32px',
        borderRadius: '16px',
        backgroundColor: baseBg,
        color: selected ? activeColor : tokens.colors.textColorPrimary,
        fontSize: '14px', // mtrl_chip_text_size=14sp
        paddingLeft: (variant === 'filter' && selected) || icon ? '8px' : '12px',
        paddingRight: onDelete ? '6px' : '12px',
        border: `1px solid ${selected ? activeColor : 'transparent'}`,
      }}
      className="relative inline-flex items-center gap-1.5 overflow-hidden select-none whitespace-nowrap shrink-0 cursor-pointer transition-colors"
    >
      {hovered && (
        <span
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ backgroundColor: tokens.colors.colorOnSurface, opacity: tokens.alphas.rippleHovered }}
        />
      )}
      <RippleLayer ripples={ripples} color={selected ? activeColor : tokens.colors.colorOnSurface} opacity={0.16} />
      {variant === 'filter' && selected && (
        <Check size={16} className="relative z-10 shrink-0" />
      )}
      {icon && !(variant === 'filter' && selected) && (
        <span className="relative z-10 inline-flex items-center shrink-0">{icon}</span>
      )}
      <span className="relative z-10">{label}</span>
      {onDelete && (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          style={{
            backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)',
            color: mode === 'dark' ? '#121212' : '#FFFFFF',
          }}
          className="relative z-10 inline-flex items-center justify-center w-4 h-4 rounded-full cursor-pointer ml-0.5"
        >
          <X size={11} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
};
