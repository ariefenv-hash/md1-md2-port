import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';
import { getMaterialShadowCss, resolveElevatedSurfaceColor } from '../../aosp/tokens';
import { RippleLayer, useMaterialRipple } from './Ripple';

/**
 * CheckBox:
 * - MD1: Widget.Material.CompoundButton.CheckBox (40dp control_background_40dp_material ripple, 2dp corner)
 * - MD2: Widget.MaterialComponents.CompoundButton.CheckBox (48dp touch target, colorSecondary / colorPrimary)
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
        disabled={disabled}
        onClick={(e) => {
          triggerRipple(e);
          if (!disabled) onChange(!checked);
        }}
        style={{ width: haloSize, height: haloSize }}
        className="relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 cursor-pointer disabled:cursor-not-allowed"
      >
        <RippleLayer ripples={ripples} color={checked ? accent : tokens.colors.colorControlNormal} opacity={0.2} />
        <span
          className="relative z-10 flex items-center justify-center transition-colors duration-150"
          style={{
            width: 18,
            height: 18,
            borderRadius: '2px',
            backgroundColor: checked
              ? disabled
                ? tokens.colors.textColorDisabled
                : accent
              : 'transparent',
            border: checked
              ? 'none'
              : `2px solid ${disabled ? tokens.colors.textColorDisabled : tokens.colors.colorControlNormal}`,
            color: checkFg,
          }}
        >
          {checked && <Check size={14} strokeWidth={3} />}
        </span>
      </button>
      {label && (
        <span style={{ fontSize: `${tokens.typography.body2.fontSizePx}px` }}>{label}</span>
      )}
    </label>
  );
};

/**
 * RadioButton:
 * - MD1 & MD2: 20dp outer ring, 10dp inner dot, 40dp (MD1) / 48dp (MD2) ripple halo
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
        disabled={disabled}
        onClick={(e) => {
          triggerRipple(e);
          if (!disabled) onSelect();
        }}
        style={{ width: haloSize, height: haloSize }}
        className="relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 cursor-pointer disabled:cursor-not-allowed"
      >
        <RippleLayer ripples={ripples} color={selected ? accent : tokens.colors.colorControlNormal} opacity={0.2} />
        <span
          className="relative z-10 flex items-center justify-center rounded-full transition-colors duration-150"
          style={{
            width: 20,
            height: 20,
            border: `2px solid ${
              disabled
                ? tokens.colors.textColorDisabled
                : selected
                  ? accent
                  : tokens.colors.colorControlNormal
            }`,
          }}
        >
          {selected && (
            <span
              className="rounded-full"
              style={{
                width: 10,
                height: 10,
                backgroundColor: disabled ? tokens.colors.textColorDisabled : accent,
              }}
            />
          )}
        </span>
      </button>
      {label && (
        <span style={{ fontSize: `${tokens.typography.body2.fontSizePx}px` }}>{label}</span>
      )}
    </label>
  );
};

/**
 * Switch:
 * - MD1: switch_track_material.xml (14dp height, 7dp radius), switch_thumb_material_light/dark (#F1F1F1 / #BDBDBD, 20dp)
 * - MD2: Widget.MaterialComponents.CompoundButton.Switch (mtrl_switch_thumb_elevation=4dp, ElevationOverlay in dark theme)
 */
export const MaterialSwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, disabled = false }) => {
  const { generation, mode, tokens } = useMaterialTheme();
  const { ripples, triggerRipple } = useMaterialRipple(disabled);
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

  // MD2 dark mode applies 4dp ElevationOverlay composite onto thumb
  const md2DarkThumbColor = resolveElevatedSurfaceColor('#121212', 4, true, '#FFFFFF');
  const thumbColor = disabled
    ? tokens.colors.switchThumbDisabled
    : checked
      ? accent
      : generation === 'md2' && mode === 'dark'
        ? md2DarkThumbColor
        : tokens.colors.switchThumbNormal;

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
        disabled={disabled}
        onClick={(e) => {
          triggerRipple(e);
          if (!disabled) onChange(!checked);
        }}
        className="relative inline-flex items-center cursor-pointer disabled:cursor-not-allowed shrink-0"
        style={{ width: 44, height: 36 }}
      >
        {/* 14dp height track with 7dp radius from switch_track_material.xml */}
        <span
          className="absolute left-1 right-1 transition-colors duration-150"
          style={{
            height: `${tokens.dimens.switchTrackHeightDp}px`,
            borderRadius: '7px',
            backgroundColor: trackColor,
            opacity: trackOpacity,
          }}
        />
        {/* 20dp thumb with ripple halo */}
        <span
          className="relative z-10 flex items-center justify-center rounded-full overflow-hidden transition-transform duration-150"
          style={{
            width: 36,
            height: 36,
            transform: checked ? 'translateX(12px)' : 'translateX(-4px)',
          }}
        >
          <RippleLayer ripples={ripples} color={checked ? accent : tokens.colors.colorControlNormal} opacity={0.22} />
          <span
            className="relative z-10 rounded-full transition-colors duration-150"
            style={{
              width: `${tokens.dimens.switchThumbDiameterDp}px`,
              height: `${tokens.dimens.switchThumbDiameterDp}px`,
              backgroundColor: thumbColor,
              boxShadow: getMaterialShadowCss(tokens.elevation.switchThumbDp),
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
