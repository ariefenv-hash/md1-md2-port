import React, { useState } from 'react';
import { getMaterialShadowStyle } from '../../aosp/shadowFilter';
import { CheckCircle2 } from 'lucide-react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';

import { RippleLayer, useMaterialRipple } from './Ripple';

/**
 * Ported from:
 * - MD1: CardView (2dp cornerRadius, 2dp resting elevation, #FFFFFF / #424242)
 * - MD2: Widget.MaterialComponents.CardView (mtrl_card_corner_radius=4dp, mtrl_card_elevation=1dp,
 *        mtrl_card_dragged_z=5dp, checkedIcon=24dp @ 8dp margin, ElevationOverlay in dark theme)
 */
export const MaterialCard: React.FC<{
  outlined?: boolean;
  elevationDp?: number;
  checkable?: boolean;
  checked?: boolean;
  onToggleCheck?: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({
  outlined = false,
  elevationDp,
  checkable = false,
  checked = false,
  onToggleCheck,
  children,
  className = '',
}) => {
  const { generation, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const { ripples, triggerRipple } = useMaterialRipple(!checkable);
  const [hovered, setHovered] = useState(false);

  const isMd1 = generation === 'md1';
  const restingDp = outlined ? 0 : elevationDp ?? tokens.elevation.cardRestingDp;
  const activeDp =
    checkable && (checked || hovered)
      ? isMd1
        ? restingDp + 2
        : tokens.elevation.cardDraggedDp
      : restingDp;

  const surfaceBg = getSurfaceAtElevation(activeDp);
  const accent = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  return (
    <div
      onClick={(e) => {
        if (checkable) {
          triggerRipple(e);
          onToggleCheck?.();
        }
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        backgroundColor: surfaceBg,
        color: tokens.colors.textColorPrimary,
        borderRadius: `${tokens.shape.cornerMediumDp}px`,
        ...getMaterialShadowStyle(activeDp, !outlined),
        border: outlined
          ? `1px solid ${checked ? accent : tokens.colors.dividerColor}`
          : checked
            ? `1px solid ${accent}`
            : '1px solid transparent',
        transition: 'box-shadow 150ms cubic-bezier(0.4,0,0.2,1), filter 150ms cubic-bezier(0.4,0,0.2,1), background-color 150ms ease, --md-elev-dp 200ms cubic-bezier(0.4,0,0.2,1)',
      }}
      className={`relative overflow-hidden md-elev-animated ${checkable ? 'cursor-pointer select-none' : ''} ${className}`}
      data-md-elev-animating={hovered ? 'true' : undefined}
    >
      {checkable && (
        <>
          <RippleLayer ripples={ripples} color={accent} opacity={0.14} />
          {checked && (
            <span
              className="absolute top-2 right-2 z-10 pointer-events-none"
              style={{ color: accent }}
            >
              <CheckCircle2 size={24} />
            </span>
          )}
        </>
      )}
      {children}
    </div>
  );
};

/**
 * Ported from AOSP Widget.Material.ListView & MDC lists
 * - list_item_padding_horizontal_material = 16dp
 */
export const MaterialListItem: React.FC<{
  primaryText: string;
  secondaryText?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  selected?: boolean;
  divider?: boolean;
  onClick?: () => void;
}> = ({
  primaryText,
  secondaryText,
  leading,
  trailing,
  selected = false,
  divider = false,
  onClick,
}) => {
  const { generation, tokens } = useMaterialTheme();
  const { ripples, triggerRipple } = useMaterialRipple(!onClick);
  const [hovered, setHovered] = useState(false);

  const accent = generation === 'md1' ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={(e) => {
        if (onClick) {
          triggerRipple(e);
          onClick();
        }
      }}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        paddingLeft: `${tokens.dimens.actionBarContentInsetDp}px`,
        paddingRight: `${tokens.dimens.actionBarContentInsetDp}px`,
        minHeight: secondaryText ? '64px' : '48px',
        contentVisibility: 'auto',
        containIntrinsicSize: 'auto 48px',
        backgroundColor: selected
          ? generation === 'md1'
            ? 'rgba(0, 150, 136, 0.12)'
            : tokens.mode === 'dark'
              ? 'rgba(186, 134, 252, 0.14)'
              : 'rgba(98, 0, 238, 0.08)'
          : 'transparent',
        borderBottom: divider ? `1px solid ${tokens.colors.dividerColor}` : 'none',
      }}
      data-web-native="content-visibility"
      className={`md-virtual-item relative flex items-center gap-4 py-2.5 overflow-hidden ${
        onClick ? 'cursor-pointer select-none' : ''
      }`}
    >
      {onClick && hovered && (
        <span
          className="pointer-events-none absolute inset-0"
          style={{ backgroundColor: tokens.colors.colorOnSurface, opacity: tokens.alphas.rippleHovered }}
        />
      )}
      {onClick && <RippleLayer ripples={ripples} color={accent} opacity={0.14} />}
      {leading && (
        <span
          className="relative z-10 inline-flex items-center justify-center shrink-0"
          style={{ color: selected ? accent : tokens.colors.colorControlNormal }}
        >
          {leading}
        </span>
      )}
      <div className="relative z-10 flex-1 min-w-0">
        <div
          className="truncate"
          style={{
            fontSize: '16px',
            fontWeight: 400,
            color: selected ? accent : tokens.colors.textColorPrimary,
          }}
        >
          {primaryText}
        </div>
        {secondaryText && (
          <div
            className="truncate"
            style={{
              fontSize: '14px',
              color: tokens.colors.textColorSecondary,
            }}
          >
            {secondaryText}
          </div>
        )}
      </div>
      {trailing && (
        <span
          className="relative z-10 inline-flex items-center shrink-0"
          style={{ color: tokens.colors.textColorSecondary }}
        >
          {trailing}
        </span>
      )}
    </div>
  );
};

/**
 * Ported from:
 * - MD1: Widget.Material.PopupMenu (popup_background_material.xml, 2dp corner, 8dp elevation)
 * - MD2: Widget.MaterialComponents.PopupMenu (4dp corner, 8dp elevation, dark ElevationOverlay)
 */
export const MaterialMenu: React.FC<{
  items: { id: string; label: string; icon?: React.ReactNode; disabled?: boolean }[];
  onSelect: (id: string) => void;
}> = ({ items, onSelect }) => {
  const { tokens, getSurfaceAtElevation } = useMaterialTheme();
  const bg = getSurfaceAtElevation(8);

  return (
    <div
      role="menu"
      style={{
        backgroundColor: bg,
        borderRadius: `${tokens.shape.cornerSmallDp}px`,
        ...getMaterialShadowStyle(8),
        paddingTop: '8px',
        paddingBottom: '8px',
        minWidth: '180px',
      }}
      className="inline-flex flex-col"
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          onClick={() => onSelect(item.id)}
          style={{
            height: '48px',
            padding: '0 16px',
            fontSize: '16px',
            color: item.disabled ? tokens.colors.textColorDisabled : tokens.colors.textColorPrimary,
          }}
          className="flex items-center gap-3 text-left whitespace-nowrap cursor-pointer disabled:cursor-not-allowed hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        >
          {item.icon && (
            <span style={{ color: tokens.colors.colorControlNormal }}>{item.icon}</span>
          )}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
};

/**
 * Ported from:
 * - MD1: tooltip_background_dark (#e6616161, 2dp corner)
 * - MD2: mtrl_tooltip_cornerSize=4dp, mtrl_tooltip_padding=12dp, minHeight=32dp
 */
export const MaterialTooltip: React.FC<{
  text: string;
  children: React.ReactNode;
}> = ({ text, children }) => {
  const { generation, mode, tokens } = useMaterialTheme();
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative inline-flex md-anchor-host"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && (
        <div
          role="tooltip"
          style={{
            backgroundColor: tokens.colors.tooltipBackground,
            color: generation === 'md2' && mode === 'dark' ? '#121212' : '#FFFFFF',
            borderRadius: `${tokens.shape.tooltipCornerDp}px`,
            padding: generation === 'md1' ? '6px 12px' : '6px 12px',
            minHeight: '32px',
            fontSize: '12px',
            ...getMaterialShadowStyle(2),
          }}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-30 flex items-center justify-center whitespace-nowrap md-anchor-tip"
        >
          {text}
        </div>
      )}
    </div>
  );
};

/**
 * Ported from MDC 1.4.0 material/badge/res/values/dimens.xml:
 * - mtrl_badge_radius=4dp (dot), mtrl_badge_with_text_radius=8dp, mtrl_badge_text_size=10sp
 */
export const MaterialBadge: React.FC<{
  count?: number;
  maxCount?: number;
  dot?: boolean;
  children: React.ReactNode;
}> = ({ count, maxCount = 99, dot = false, children }) => {
  const { generation, tokens } = useMaterialTheme();
  const bg = generation === 'md1' ? tokens.colors.colorError : tokens.colors.colorError;
  const fg = tokens.colors.colorOnError;

  const display =
    count !== undefined ? (count > maxCount ? `${maxCount}+` : String(count)) : null;

  return (
    <span className="relative inline-flex items-center justify-center">
      {children}
      {dot ? (
        <span
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '4px',
            backgroundColor: bg,
          }}
          className="absolute -top-0.5 -right-0.5 pointer-events-none"
        />
      ) : (
        display !== null && (
          <span
            style={{
              minWidth: '16px',
              height: '16px',
              borderRadius: '8px',
              padding: display.length > 1 ? '0 4px' : '0',
              fontSize: '10px',
              fontWeight: 500,
              backgroundColor: bg,
              color: fg,
            }}
            className="absolute -top-1.5 -right-2 pointer-events-none inline-flex items-center justify-center tabular-nums"
          >
            {display}
          </span>
        )
      )}
    </span>
  );
};


/**
 * 第 42 轮：ListView recycling 的 Web 原生等价。
 * - content-visibility:auto + contain-intrinsic-size 让视口外 item 跳过布局/绘制
 * - 视口窗口 + overscan 只挂载可见区间，长列表 DOM 节点数恒定
 * - FastScroll 8×48dp thumb / 44dp teardrop 由上层保持精确
 */
export const MaterialVirtualList: React.FC<{
  items: { primaryText: string; secondaryText?: string }[];
  itemHeight?: number;
  height?: number;
  overscan?: number;
}> = ({ items, itemHeight = 48, height = 320, overscan = 4 }) => {
  const [scrollTop, setScrollTop] = useState(0);
  const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const end = Math.min(items.length, Math.ceil((scrollTop + height) / itemHeight) + overscan);
  const visible = items.slice(start, end);

  return (
    <div
      data-web-native="virtual-scroll"
      className="md-virtual-viewport"
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      style={{ height, overflowY: 'auto', border: '1px solid rgba(128,128,128,0.24)', borderRadius: '4px' }}
    >
      <div style={{ height: items.length * itemHeight, position: 'relative' }}>
        <div style={{ position: 'absolute', top: start * itemHeight, left: 0, right: 0 }}>
          {visible.map((it, i) => (
            <MaterialListItem key={start + i} {...it} divider />
          ))}
        </div>
      </div>
    </div>
  );
};
