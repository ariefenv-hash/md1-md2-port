import React from 'react';
import { getMaterialShadowStyle } from '../../aosp/shadowFilter';
import { Menu, MoreVertical } from 'lucide-react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';

import { MaterialBadge } from './MaterialCardsAndLists';
import { MaterialFAB } from './MaterialFAB';
import { RippleLayer, useMaterialRipple } from './Ripple';

/**
 * Ported from:
 * - MD1: Widget.Material.Toolbar & ActionBar.Solid (56dp height, 4dp elevation, 20sp Title)
 * - MD2: Widget.MaterialComponents.Toolbar & AppBarLayout.Primary (56dp, 4dp elevation, dark Surface overlay)
 */
export const MaterialAppBar: React.FC<{
  title: string;
  subtitle?: string;
  onNavClick?: () => void;
  actions?: React.ReactNode;
}> = ({ title, subtitle, onNavClick, actions }) => {
  const { generation, mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const isMd1 = generation === 'md1';

  // MD2 Dark Mode uses 4dp elevated surface for TopAppBar; MD2 Light uses colorPrimary (#6200EE)
  // MD1 Light uses material_grey_100 (#F5F5F5) with dark text (or colored toolbar); MD1 Dark uses #212121
  const bg =
    !isMd1 && mode === 'dark'
      ? getSurfaceAtElevation(tokens.elevation.appBarDp)
      : tokens.colors.colorPrimary;

  const fg =
    !isMd1 && mode === 'dark' ? tokens.colors.textColorPrimary : tokens.colors.colorOnPrimary;

  return (
    <div
      style={{
        height: `${tokens.dimens.actionBarHeightDp}px`,
        backgroundColor: bg,
        color: fg,
        ...getMaterialShadowStyle(tokens.elevation.appBarDp),
        paddingLeft: onNavClick ? '4px' : `${tokens.dimens.actionBarContentInsetDp}px`,
        paddingRight: '8px',
      }}
      className="w-full flex items-center justify-between gap-2 select-none"
    >
      <div className="flex items-center gap-3 min-w-0">
        {onNavClick && (
          <button
            type="button"
            onClick={onNavClick}
            aria-label="Navigation menu"
            style={{ width: 48, height: 48, color: fg }}
            className="inline-flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <Menu size={24} />
          </button>
        )}
        <div className="min-w-0">
          <div
            className="truncate"
            style={{
              fontSize: '20px',
              fontWeight: 500,
              letterSpacing: isMd1 ? '0' : '0.0125em',
            }}
          >
            {title}
          </div>
          {subtitle && (
            <div className="truncate" style={{ fontSize: '14px', opacity: 0.78 }}>
              {subtitle}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {actions || (
          <button
            type="button"
            aria-label="More options"
            style={{ width: 40, height: 40, color: fg }}
            className="inline-flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <MoreVertical size={20} />
          </button>
        )}
      </div>
    </div>
  );
};

export interface MaterialTabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

/**
 * Ported from:
 * - MD1: Widget.Material.ActionBar.TabView & TabWidget
 * - MD2: Widget.MaterialComponents.TabLayout (48dp/72dp, 2dp bottom indicator, 14sp text)
 */
export const MaterialTabLayout: React.FC<{
  tabs: MaterialTabItem[];
  activeTabId: string;
  onChange: (id: string) => void;
  onPrimarySurface?: boolean;
}> = ({ tabs, activeTabId, onChange, onPrimarySurface = false }) => {
  const { generation, mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const isMd1 = generation === 'md1';

  const bg = onPrimarySurface
    ? !isMd1 && mode === 'dark'
      ? getSurfaceAtElevation(4)
      : tokens.colors.colorPrimary
    : getSurfaceAtElevation(0);

  const activeColor = onPrimarySurface
    ? !isMd1 && mode === 'dark'
      ? tokens.colors.colorPrimary
      : isMd1
        ? tokens.colors.colorSecondary
        : tokens.colors.colorOnPrimary
    : isMd1
      ? tokens.colors.colorSecondary
      : tokens.colors.colorPrimary;

  const inactiveColor = onPrimarySurface
    ? !isMd1 && mode === 'dark'
      ? tokens.colors.textColorSecondary
      : isMd1
        ? tokens.colors.textColorSecondary
        : 'rgba(255,255,255,0.74)'
    : tokens.colors.textColorSecondary;

  return (
    <div
      role="tablist"
      style={{
        backgroundColor: bg,
        borderBottom: `1px solid ${tokens.colors.dividerColor}`,
      }}
      className="flex w-full overflow-x-auto"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTabId;
        return (
          <TabButton
            key={tab.id}
            tab={tab}
            active={active}
            activeColor={activeColor}
            inactiveColor={inactiveColor}
            onClick={() => onChange(tab.id)}
          />
        );
      })}
    </div>
  );
};

const TabButton: React.FC<{
  tab: MaterialTabItem;
  active: boolean;
  activeColor: string;
  inactiveColor: string;
  onClick: () => void;
}> = ({ tab, active, activeColor, inactiveColor, onClick }) => {
  const { ripples, triggerRipple } = useMaterialRipple(false);
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={(e) => {
        triggerRipple(e);
        onClick();
      }}
      style={{
        minWidth: '90px',
        height: tab.icon ? '64px' : '48px',
        padding: '0 16px',
        color: active ? activeColor : inactiveColor,
        fontSize: '14px',
        fontWeight: 500,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
      }}
      className="relative flex-1 inline-flex flex-col items-center justify-center gap-1 overflow-hidden whitespace-nowrap shrink-0 cursor-pointer transition-colors"
    >
      <RippleLayer ripples={ripples} color={activeColor} opacity={0.16} />
      {tab.icon && <span className="relative z-10">{tab.icon}</span>}
      <span className="relative z-10">{tab.label}</span>
      {active && (
        <span
          className="absolute bottom-0 left-0 right-0"
          style={{ height: '2px', backgroundColor: activeColor }}
        />
      )}
    </button>
  );
};

export interface BottomNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badgeCount?: number;
}

/**
 * Ported from MDC 1.4.0 bottomnavigation/res/values/dimens.xml:
 * - height=56dp, elevation=8dp, icon=24dp, text=12sp/14sp
 */
export const MaterialBottomNavigation: React.FC<{
  items: BottomNavItem[];
  activeId: string;
  onChange: (id: string) => void;
}> = ({ items, activeId, onChange }) => {
  const { generation, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const bg = getSurfaceAtElevation(tokens.elevation.bottomNavDp);
  const activeColor = generation === 'md1' ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  return (
    <nav
      aria-label="Bottom Navigation"
      style={{
        height: `${tokens.dimens.bottomNavHeightDp}px`,
        backgroundColor: bg,
        ...getMaterialShadowStyle(tokens.elevation.bottomNavDp),
        borderTop: `1px solid ${tokens.colors.dividerColor}`,
      }}
      className="w-full flex items-stretch justify-around select-none"
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            style={{
              color: active ? activeColor : tokens.colors.textColorSecondary,
              minWidth: '56px',
              maxWidth: '168px',
            }}
            className="flex-1 flex flex-col items-center justify-center gap-0.5 px-2 cursor-pointer transition-colors"
          >
            <MaterialBadge count={item.badgeCount}>
              <span className="inline-flex items-center justify-center">{item.icon}</span>
            </MaterialBadge>
            <span
              className="truncate max-w-full"
              style={{
                fontSize: active ? '13px' : '12px',
                fontWeight: active ? 500 : 400,
              }}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

/**
 * Ported from MDC 1.4.0 bottomappbar/res/values/dimens.xml (MD2 exclusive):
 * - mtrl_bottomappbar_height=56dp, fab_cradle_margin=5dp, fab_cradle_rounded_corner_radius=8dp
 */
export const MaterialBottomAppBar: React.FC<{
  fabIcon: React.ReactNode;
  fabAlignment?: 'center' | 'end';
  onFabClick?: () => void;
  leftActions?: React.ReactNode;
  rightActions?: React.ReactNode;
}> = ({ fabIcon, fabAlignment = 'center', onFabClick, leftActions, rightActions }) => {
  const { mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const bg = mode === 'dark' ? getSurfaceAtElevation(8) : tokens.colors.colorPrimary;
  const fg = mode === 'dark' ? tokens.colors.textColorPrimary : tokens.colors.colorOnPrimary;

  return (
    <div className="relative w-full pt-7">
      {/* Cradle Bar */}
      <div
        style={{
          height: '56px',
          backgroundColor: bg,
          color: fg,
          ...getMaterialShadowStyle(8),
        }}
        className="relative w-full flex items-center justify-between px-3"
      >
        <div className="flex items-center gap-2">{leftActions}</div>
        <div className="flex items-center gap-2">{rightActions}</div>
      </div>

      {/* FAB docked in cradle */}
      <div
        className="absolute top-0"
        style={
          fabAlignment === 'center'
            ? { left: '50%', transform: 'translateX(-50%)' }
            : { right: '16px' }
        }
      >
        <div
          className="rounded-full p-[5px]"
          style={{ backgroundColor: tokens.colors.colorBackground }}
        >
          <MaterialFAB icon={fabIcon} onClick={onFabClick} ariaLabel="Bottom App Bar Action" />
        </div>
      </div>
    </div>
  );
};

/**
 * Ported from:
 * - MD1: design_navigation_max_width=280dp, 16dp elevation, full-bleed active row
 * - MD2: mtrl_navigation_item_shape_horizontal_margin=8dp, 4dp rounded active pill, 22dp h-padding
 */
export const MaterialNavigationDrawer: React.FC<{
  title: string;
  subtitle: string;
  items: { id: string; label: string; icon: React.ReactNode; badge?: number }[];
  activeId: string;
  onSelect: (id: string) => void;
}> = ({ title, subtitle, items, activeId, onSelect }) => {
  const { generation, mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const isMd1 = generation === 'md1';
  const bg = getSurfaceAtElevation(16);
  const accent = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  return (
    <aside
      style={{
        width: '280px',
        backgroundColor: bg,
        color: tokens.colors.textColorPrimary,
        ...getMaterialShadowStyle(isMd1 ? 16 : 4),
        border: `1px solid ${tokens.colors.dividerColor}`,
      }}
      className="flex flex-col py-2 select-none"
    >
      <div
        className="px-4 py-3 mb-2"
        style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}
      >
        <div style={{ fontSize: '20px', fontWeight: 500 }}>{title}</div>
        <div style={{ fontSize: '14px', color: tokens.colors.textColorSecondary }}>{subtitle}</div>
      </div>

      <div className="flex flex-col gap-1">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              style={{
                height: '44px',
                marginLeft: isMd1 ? 0 : '8px',
                marginRight: isMd1 ? 0 : '8px',
                paddingLeft: isMd1 ? '16px' : '14px',
                paddingRight: isMd1 ? '16px' : '14px',
                borderRadius: isMd1 ? 0 : '4px',
                backgroundColor: active
                  ? isMd1
                    ? 'rgba(0, 150, 136, 0.12)'
                    : mode === 'dark'
                      ? 'rgba(186, 134, 252, 0.16)'
                      : 'rgba(98, 0, 238, 0.12)'
                  : 'transparent',
                color: active ? accent : tokens.colors.textColorPrimary,
                fontSize: '14px',
                fontWeight: 500,
              }}
              className="flex items-center justify-between gap-3 text-left cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            >
              <span className="flex items-center gap-4 min-w-0">
                <span style={{ color: active ? accent : tokens.colors.colorControlNormal }}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span className="tabular-nums text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
};

/**
 * Ported from MDC 1.4.0 navigationrail/res/values/dimens.xml (MD2 exclusive):
 * - mtrl_navigation_rail_default_width=72dp, margin=8dp, text=12dp/14dp
 */
export const MaterialNavigationRail: React.FC<{
  items: { id: string; label: string; icon: React.ReactNode }[];
  activeId: string;
  onSelect: (id: string) => void;
  fabIcon?: React.ReactNode;
  onFabClick?: () => void;
}> = ({ items, activeId, onSelect, fabIcon, onFabClick }) => {
  const { generation, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const bg = getSurfaceAtElevation(0);
  // MD1 无 NavigationRail 组件（AOSP 8.1）；展示时用 accent 作选中色，避免把
  // colorPrimary(#F5F5F5) 当文字色放在白底上。MD2 按 MDC 给 active indicator。
  const activeInk = generation === 'md1' ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  return (
    <nav
      aria-label="Navigation Rail"
      style={{
        width: `${tokens.dimens.navRailWidthDp}px`,
        backgroundColor: bg,
        borderRight: `1px solid ${tokens.colors.dividerColor}`,
      }}
      className="flex flex-col items-center py-4 gap-3 select-none"
    >
      {fabIcon && (
        <div className="mb-3">
          <MaterialFAB icon={fabIcon} size="normal" onClick={onFabClick} ariaLabel="Rail Action" />
        </div>
      )}
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            style={{
              width: '56px',
              height: '56px',
              color: active ? activeInk : tokens.colors.textColorSecondary,
              backgroundColor:
                active && generation === 'md2' ? tokens.colors.colorControlHighlight : 'transparent',
              borderRadius: generation === 'md2' ? '16px' : `${tokens.shape.cornerSmallDp}px`,
              transition: 'background-color 150ms cubic-bezier(0.4,0,0.2,1)',
            }}
            className="flex flex-col items-center justify-center gap-1 rounded cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            {item.icon}
            <span
              className="truncate max-w-full"
              style={{
                fontSize: active ? '13px' : '12px',
                fontWeight: active ? 500 : 400,
              }}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
