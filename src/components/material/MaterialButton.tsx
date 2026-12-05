import React, { useState } from 'react';
import { getMaterialShadowStyle } from '../../aosp/shadowFilter';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';

import { RippleLayer, useMaterialRipple } from './Ripple';

export type MaterialButtonVariant =
  | 'contained' // MD1: Widget.Material.Button.Colored | MD2: Widget.MaterialComponents.Button
  | 'default'   // MD1: Widget.Material.Button (grey) | MD2: UnelevatedButton
  | 'outlined'  // MD2: OutlinedButton (1dp stroke)
  | 'text';     // MD1: Borderless | MD2: TextButton

interface MaterialButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: MaterialButtonVariant;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Ported from:
 * - MD1: frameworks/base/core/res/res/values/styles_material.xml (Widget.Material.Button*)
 *        & drawable/btn_default_material.xml, btn_colored_material.xml, anim/button_state_list_anim_material.xml
 * - MD2: material/button/res/values/styles.xml, dimens.xml (Widget.MaterialComponents.Button*)
 */
export const MaterialButton: React.FC<MaterialButtonProps> = ({
  variant = 'contained',
  icon,
  disabled = false,
  className = '',
  children,
  onClick,
  ...rest
}) => {
  const { generation, mode, tokens } = useMaterialTheme();
  const { ripples, triggerRipple } = useMaterialRipple(disabled);
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  const isMd1 = generation === 'md1';
  const btnType = tokens.typography.button;

  // Resolve exact AOSP colors & elevation per generation + variant
  let bgColor = 'transparent';
  let textColor = tokens.colors.colorPrimary;
  let border = 'none';
  let shadowDp = 0;
  let rippleColor = tokens.colors.colorPrimary;
  let rippleOpacity = tokens.alphas.ripplePressed;

  if (isMd1) {
    // MD1: primary accent for .Colored, button_material_light/dark (#D6D7D7 / #5A595B) for default
    if (variant === 'contained') {
      bgColor = disabled
        ? mode === 'light'
          ? 'rgba(0,0,0,0.12)'
          : 'rgba(255,255,255,0.12)'
        : tokens.colors.colorSecondary; // MD1 colorAccent (#009688 / #80CBC4)
      textColor = disabled ? tokens.colors.textColorDisabled : tokens.colors.colorOnSecondary;
      shadowDp = disabled
        ? 0
        : pressed
          ? tokens.elevation.buttonRestingDp + tokens.elevation.buttonPressedZAddDp
          : tokens.elevation.buttonRestingDp;
      rippleColor = tokens.colors.colorOnSecondary;
      rippleOpacity = 0.26;
    } else if (variant === 'default') {
      bgColor = disabled
        ? mode === 'light'
          ? 'rgba(0,0,0,0.12)'
          : 'rgba(255,255,255,0.12)'
        : tokens.colors.colorButtonNormal;
      textColor = disabled ? tokens.colors.textColorDisabled : tokens.colors.textColorPrimary;
      shadowDp = disabled
        ? 0
        : pressed
          ? tokens.elevation.buttonRestingDp + tokens.elevation.buttonPressedZAddDp
          : tokens.elevation.buttonRestingDp;
      rippleColor = mode === 'light' ? '#000000' : '#FFFFFF';
      rippleOpacity = tokens.alphas.highlight;
    } else if (variant === 'outlined') {
      // MD1 had no OutlinedButton in frameworks/base; render bordered borderless fallback honestly
      bgColor = 'transparent';
      textColor = disabled ? tokens.colors.textColorDisabled : tokens.colors.colorSecondary;
      border = `1px solid ${disabled ? tokens.colors.textColorDisabled : tokens.colors.dividerColor}`;
      rippleColor = tokens.colors.colorSecondary;
    } else {
      // Borderless / Borderless.Colored
      bgColor = 'transparent';
      textColor = disabled ? tokens.colors.textColorDisabled : tokens.colors.colorSecondary;
      rippleColor = tokens.colors.colorSecondary;
    }
  } else {
    // MD2 (MaterialComponents 1.4.0)
    if (variant === 'contained') {
      bgColor = disabled
        ? mode === 'light'
          ? 'rgba(0,0,0,0.12)'
          : 'rgba(255,255,255,0.12)'
        : tokens.colors.colorPrimary;
      textColor = disabled ? tokens.colors.textColorDisabled : tokens.colors.colorOnPrimary;
      shadowDp = disabled
        ? 0
        : pressed
          ? tokens.elevation.buttonRestingDp + tokens.elevation.buttonPressedZAddDp
          : hovered
            ? tokens.elevation.buttonRestingDp + 2
            : tokens.elevation.buttonRestingDp;
      rippleColor = tokens.colors.colorOnPrimary;
      rippleOpacity = tokens.alphas.highlightColored;
    } else if (variant === 'default') {
      // UnelevatedButton
      bgColor = disabled
        ? mode === 'light'
          ? 'rgba(0,0,0,0.12)'
          : 'rgba(255,255,255,0.12)'
        : tokens.colors.colorPrimary;
      textColor = disabled ? tokens.colors.textColorDisabled : tokens.colors.colorOnPrimary;
      shadowDp = 0;
      rippleColor = tokens.colors.colorOnPrimary;
      rippleOpacity = tokens.alphas.highlightColored;
    } else if (variant === 'outlined') {
      bgColor = 'transparent';
      textColor = disabled ? tokens.colors.textColorDisabled : tokens.colors.colorPrimary;
      border = `1px solid ${disabled ? tokens.colors.textColorDisabled : tokens.colors.dividerColor}`;
      rippleColor = tokens.colors.colorPrimary;
      rippleOpacity = tokens.alphas.ripplePressed;
    } else {
      // TextButton
      bgColor = 'transparent';
      textColor = disabled ? tokens.colors.textColorDisabled : tokens.colors.colorPrimary;
      rippleColor = tokens.colors.colorPrimary;
      rippleOpacity = tokens.alphas.ripplePressed;
    }
  }

  const horizontalPadding =
    variant === 'text'
      ? tokens.dimens.textButtonPaddingHorizontalDp
      : icon
        ? isMd1
          ? 12
          : 12 // mtrl_btn_icon_btn_padding_left = 12dp
        : tokens.dimens.buttonPaddingHorizontalDp;

  return (
    <button
      type="button"
      disabled={disabled}
      onMouseDown={(e) => {
        if (!disabled) setPressed(true);
        triggerRipple(e);
      }}
      onMouseUp={() => setPressed(false)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setPressed(false);
        setHovered(false);
      }}
      onClick={onClick}
      style={{
        backgroundColor: bgColor,
        color: textColor,
        border,
        borderRadius: `${tokens.shape.buttonCornerDp}px`,
        minWidth: `${variant === 'text' ? 64 : tokens.dimens.buttonMinWidthDp}px`,
        minHeight: '36px',
        paddingLeft: `${horizontalPadding}px`,
        paddingRight: `${variant === 'text' ? tokens.dimens.textButtonPaddingHorizontalDp : tokens.dimens.buttonPaddingHorizontalDp}px`,
        paddingTop: `${tokens.dimens.buttonPaddingVerticalDp}px`,
        paddingBottom: `${tokens.dimens.buttonPaddingVerticalDp}px`,
        fontSize: `${btnType.fontSizePx}px`,
        fontWeight: btnType.fontWeight,
        letterSpacing: `${btnType.letterSpacingEm}em`,
        textTransform: btnType.allCaps ? 'uppercase' : 'none',
        ...getMaterialShadowStyle(shadowDp),
        transition: 'box-shadow 100ms cubic-bezier(0.4, 0, 0.2, 1), filter 100ms cubic-bezier(0.4, 0, 0.2, 1), background-color 120ms ease, --md-elev-dp 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
      className={`relative inline-flex items-center justify-center gap-2 overflow-hidden select-none whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 md-elev-animated ${className}`}
      data-md-elev-animating={hovered ? 'true' : undefined}
      {...rest}
    >
      {/* State-layer hover overlay */}
      {!disabled && hovered && (
        <span
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            backgroundColor: rippleColor,
            opacity: tokens.alphas.rippleHovered,
          }}
        />
      )}
      <RippleLayer ripples={ripples} color={rippleColor} opacity={rippleOpacity} />
      {icon && <span className="relative z-10 inline-flex items-center shrink-0">{icon}</span>}
      <span className="relative z-10">{children}</span>
    </button>
  );
};

interface ToggleGroupOption {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

/**
 * Ported from:
 * - MD2: Widget.MaterialComponents.MaterialButtonToggleGroup
 * - MD1: Equivalent Widget.Material.ButtonBar segmented toggle buttons (2dp corners)
 */
export const MaterialButtonToggleGroup: React.FC<{
  options: ToggleGroupOption[];
  selectedIds: string[];
  onChange: (next: string[]) => void;
  singleSelection?: boolean;
}> = ({ options, selectedIds, onChange, singleSelection = true }) => {
  const { generation, tokens } = useMaterialTheme();
  const accent = generation === 'md1' ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  const toggle = (id: string) => {
    if (singleSelection) {
      onChange([id]);
    } else {
      onChange(
        selectedIds.includes(id)
          ? selectedIds.filter((x) => x !== id)
          : [...selectedIds, id]
      );
    }
  };

  return (
    <div
      className="inline-flex overflow-hidden"
      style={{
        borderRadius: `${tokens.shape.buttonCornerDp}px`,
        border: `1px solid ${tokens.colors.dividerColor}`,
      }}
      role="group"
    >
      {options.map((opt, idx) => {
        const selected = selectedIds.includes(opt.id);
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => toggle(opt.id)}
            style={{
              height: '36px',
              padding: '0 14px',
              fontSize: `${tokens.typography.button.fontSizePx}px`,
              fontWeight: tokens.typography.button.fontWeight,
              letterSpacing: `${tokens.typography.button.letterSpacingEm}em`,
              textTransform: 'uppercase',
              color: selected ? accent : tokens.colors.textColorSecondary,
              backgroundColor: selected
                ? generation === 'md1'
                  ? 'rgba(0, 150, 136, 0.12)'
                  : tokens.mode === 'dark'
                    ? 'rgba(186, 134, 252, 0.16)'
                    : 'rgba(98, 0, 238, 0.08)'
                : 'transparent',
              borderLeft: idx > 0 ? `1px solid ${tokens.colors.dividerColor}` : 'none',
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
