import React, { useState } from 'react';
import { getMaterialShadowStyle } from '../../aosp/shadowFilter';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';

import { RippleLayer, useMaterialRipple } from './Ripple';

interface MaterialFABProps {
  icon: React.ReactNode;
  label?: string;
  size?: 'normal' | 'mini' | 'extended';
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Ported from:
 * - MD1: design_fab_size_normal=56dp, mini=40dp, elevation=6dp, pressedZ=+6dp (12dp)
 * - MD2: mtrl_fab_elevation=6dp, mtrl_extended_fab_corner_radius=24dp, min_height=48dp, padding=20dp
 */
export const MaterialFAB: React.FC<MaterialFABProps> = ({
  icon,
  label,
  size = 'normal',
  onClick,
  ariaLabel = 'Floating Action Button',
}) => {
  const { generation, tokens } = useMaterialTheme();
  const { ripples, triggerRipple } = useMaterialRipple(false);
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  const isExtended = size === 'extended' && Boolean(label);
  const dim = size === 'mini' ? tokens.dimens.fabSizeMiniDp : tokens.dimens.fabSizeNormalDp;
  const elevationDp = pressed
    ? tokens.elevation.fabRestingDp + tokens.elevation.fabPressedZAddDp
    : hovered
      ? tokens.elevation.fabRestingDp + (generation === 'md2' ? 2 : 0)
      : tokens.elevation.fabRestingDp;

  const bgColor = tokens.colors.colorSecondary;
  const fgColor = tokens.colors.colorOnSecondary;

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onMouseDown={(e) => {
        setPressed(true);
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
        height: isExtended ? '48px' : `${dim}px`,
        minWidth: isExtended ? '120px' : `${dim}px`,
        width: isExtended ? 'auto' : `${dim}px`,
        paddingLeft: isExtended ? '12px' : 0,
        paddingRight: isExtended ? '20px' : 0,
        borderRadius: isExtended ? `${tokens.shape.extendedFabCornerDp}px` : '50%',
        backgroundColor: bgColor,
        color: fgColor,
        ...getMaterialShadowStyle(elevationDp),
        border:
          generation === 'md1'
            ? '0.5px solid rgba(255,255,255,0.18)' // design_fab_stroke_top_outer_color
            : 'none',
        fontSize: `${tokens.typography.button.fontSizePx}px`,
        fontWeight: tokens.typography.button.fontWeight,
        letterSpacing: `${tokens.typography.button.letterSpacingEm}em`,
        textTransform: 'uppercase',
        transition: 'box-shadow 150ms cubic-bezier(0.4, 0, 0.2, 1), filter 150ms cubic-bezier(0.4, 0, 0.2, 1), transform 150ms ease, --md-elev-dp 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
      className="relative inline-flex items-center justify-center gap-3 overflow-hidden select-none whitespace-nowrap shrink-0 cursor-pointer md-elev-animated"
      data-md-elev-animating={hovered ? 'true' : undefined}
    >
      {hovered && (
        <span
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ backgroundColor: fgColor, opacity: tokens.alphas.rippleHovered }}
        />
      )}
      <RippleLayer ripples={ripples} color={fgColor} opacity={0.24} />
      <span className="relative z-10 inline-flex items-center justify-center">{icon}</span>
      {isExtended && <span className="relative z-10">{label}</span>}
    </button>
  );
};
