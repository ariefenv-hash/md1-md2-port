import React, { useState } from 'react';
import { getMaterialShadowStyle } from '../../aosp/shadowFilter';
import { Check, X } from 'lucide-react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';
import { resolveElevatedSurfaceColor } from '../../aosp/tokens';
import { CSS_D_MORPH_SUPPORTED, SMIL_SUPPORTED } from '../../aosp/webCaps';
import { RippleLayer, useMaterialRipple } from './Ripple';

/**
 * CheckBox（第 47 / 48 轮）：
 * - MD1: Widget.Material.CompoundButton.CheckBox (40dp ripple halo, 2dp corner)
 * - MD2: Widget.MaterialComponents.CompoundButton.CheckBox (48dp touch target, colorPrimary)
 * - 动画真源 AOSP btn_check_material_anim.xml（A8.1 与 A11 逐字节一致）：
 *     底版内孔收缩变粗 → 实心化（166+33ms），对勾从折角生长（200+300ms），
 *     整体挤压回弹 1→.9→1（200+300ms）；取消为 499ms 反向。
 *   详见 docs/AUDIT-R48.md 与 docs/reference/aosp-11.0.0_r48/。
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
  const checkFg = generation === 'md1' ? tokens.colors.colorOnSecondary : tokens.colors.colorOnPrimary;
  const haloSize = generation === 'md1' ? 40 : 48;

  // 第 47 轮：接入 AOSP animated-selector 的真版 AVD 动画。
  // 初渲染保持静态（Android 初始态不播动画），交互后才挂 is-on / is-off。
  const [interacted, setInteracted] = useState(false);
  const animCls = interacted
    ? checked ? 'is-on' : 'is-off'
    : checked ? 'is-init-on' : 'is-init-off';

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
        style={{ width: haloSize, height: haloSize }}
        className="relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 cursor-pointer disabled:cursor-not-allowed"
      >
        <RippleLayer ripples={ripples} color={checked ? accent : tokens.colors.colorControlNormal} opacity={0.2} />
        {/* 第 48 轮：按 AOSP 三层 morph 重建（真源 docs/reference/aosp-11.0.0_r48/）
             ① md-cb-hole  = box_inner_merged：内孔 14×14 → 0.05（166ms）＝边框变粗成实心
             ② md-cb-fill  = box_outer_merged.fillAlpha：166ms 后 33ms 内 0→1
             ③ md-cb-arm   = box_outer_merged.pathData：200ms 静止 → 300ms 从折角展开
            两臂 M 点同为折角 (7.2,12.6)，dashoffset 从折角起描 → 「对勾从折角处生长」。
            短臂:长臂 = 5.4:11 ≈ 1:2.04，真源 5:10.7 ≈ 1:2.14。 */}
        <span
          className={`relative z-10 flex items-center justify-center md-avd-check-box ${animCls}`}
          style={{
            width: 18,
            height: 18,
            color: checkFg,
            '--md-cb-accent': disabled ? tokens.colors.textColorDisabled : accent,
            '--md-cb-idle': disabled ? tokens.colors.textColorDisabled : tokens.colors.colorControlNormal,
            '--md-cb-check-fg': checkFg,
          } as React.CSSProperties}
        >
          <span className={`md-cb-hole ${animCls}`} />
          <span className={`md-cb-fill ${animCls}`} />
          <svg
            data-web-native="avd-check"
            viewBox="0 0 18 18"
            width="18"
            height="18"
            aria-hidden="true"
            style={{ display: 'block', position: 'relative', zIndex: 1 }}
          >
            <path
              className={`md-cb-arm md-cb-arm-short ${animCls}`}
              d="M7.2 12.6 L3.4 9"
              style={{ '--md-cb-arm-len': '5.4' } as React.CSSProperties}
            />
            <path
              className={`md-cb-arm md-cb-arm-long ${animCls}`}
              d="M7.2 12.6 L14.6 4.6"
              style={{ '--md-cb-arm-len': '11' } as React.CSSProperties}
            />
          </svg>
        </span>
      </button>
      {label && (
        <span style={{ fontSize: `${tokens.typography.body2.fontSizePx}px` }}>{label}</span>
      )}
    </label>
  );
};

/**
 * RadioButton（第 47 轮）：接回 AOSP btn_radio_material_anim 的弹性 AVD。
 * 真源 android-11.0.0_r48 / android-8.1.0_r1（两者逐字节一致）：
 *   off→on 498ms：内点 0 → 1.5 过冲(16ms) → 1.0(316ms)，
 *                 外环 1 → 0.5 → 0.9 → 1，笔画 2 → 18 → 2；
 *   on→off 499ms：内点 1 → 1.4 → 0，外环与笔画反向联动。
 * 这就是二代里「更有张力」的那一版：弹性过冲 + 外环反向收缩 + 长尾回弹。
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
  const ringColor = disabled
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
        style={{ width: haloSize, height: haloSize }}
        className="relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 cursor-pointer disabled:cursor-not-allowed"
      >
        <RippleLayer ripples={ripples} color={selected ? accent : tokens.colors.colorControlNormal} opacity={0.2} />
        <span className="relative z-10 flex items-center justify-center" style={{ width: 20, height: 20 }}>
          <svg
            data-web-native="avd-radio"
            viewBox="0 0 20 20"
            width="20"
            height="20"
            aria-hidden="true"
            style={{ display: 'block' }}
          >
            {/* ring_outer 与 dot_group 在真源里是兄弟 group，各自独立缩放 */}
            <g className={`md-avd-radio-ring ${animCls}`}>
              <circle
                className={`md-avd-radio-stroke ${animCls}`}
                cx="10" cy="10" r="9"
                fill="none" stroke={ringColor} strokeWidth="2"
              />
            </g>
            <circle
              className={`md-avd-radio-dot ${animCls}`}
              cx="10" cy="10" r="5"
              fill={disabled ? tokens.colors.textColorDisabled : accent}
            />
          </svg>
        </span>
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
          triggerRipple(e);
          if (!disabled) onChange(!checked);
        }}
        className="relative inline-flex items-center cursor-pointer disabled:cursor-not-allowed shrink-0"
        style={{ width: controlW, height: controlH }}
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
          className="relative z-10 flex items-center justify-center rounded-full overflow-hidden transition-transform duration-150"
          style={{
            width: 36,
            height: 36,
            transform: checked
              ? `translateX(${controlW - 4 - tokens.dimens.switchThumbDiameterDp - 8}px)`
              : `translateX(${4 - (36 - tokens.dimens.switchThumbDiameterDp) / 2}px)`,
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
