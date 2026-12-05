import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';
import { getMaterialShadowCss } from '../../aosp/tokens';

/**
 * Ported from:
 * - MD1: Widget.Material.Spinner / Widget.Material.Spinner.Underlined (spinner_background_material.xml)
 * - MD2: Widget.MaterialComponents.TextInputLayout.FilledBox.ExposedDropdownMenu
 *        & OutlinedBox.ExposedDropdownMenu (mtrl_exposed_dropdown_menu_popup_elevation=8dp)
 */
export const MaterialDropdown: React.FC<{
  label: string;
  options: string[];
  value: string;
  onChange: (val: string) => void;
  variant?: 'filled' | 'outlined' | 'underlined';
}> = ({ label, options, value, onChange, variant = 'filled' }) => {
  const { generation, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isMd1 = generation === 'md1';
  const resolvedVariant = isMd1 ? 'underlined' : variant;
  const activeColor = isMd1 ? tokens.colors.colorControlActivated : tokens.colors.colorPrimary;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const popupBg = getSurfaceAtElevation(isMd1 ? 16 : 8);

  return (
    <div ref={containerRef} className="relative w-full max-w-[280px] select-none">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{
          width: '100%',
          minHeight: resolvedVariant === 'underlined' ? '48px' : '56px',
          backgroundColor:
            resolvedVariant === 'filled' ? tokens.colors.textInputFilledBg : 'transparent',
          borderTopLeftRadius: resolvedVariant === 'underlined' ? 0 : '4px',
          borderTopRightRadius: resolvedVariant === 'underlined' ? 0 : '4px',
          borderBottomLeftRadius: resolvedVariant === 'outlined' ? '4px' : 0,
          borderBottomRightRadius: resolvedVariant === 'outlined' ? '4px' : 0,
          border:
            resolvedVariant === 'outlined'
              ? `${open ? 2 : 1}px solid ${open ? activeColor : tokens.colors.textInputBoxStrokeDefault}`
              : 'none',
          padding:
            resolvedVariant === 'underlined'
              ? '14px 4px 6px 4px'
              : resolvedVariant === 'filled'
                ? '20px 12px 6px 16px'
                : '14px 12px 14px 16px',
        }}
        className="relative flex items-center justify-between text-left cursor-pointer"
      >
        {/* Floating Label */}
        <span
          className="pointer-events-none absolute truncate max-w-[85%]"
          style={{
            color: open ? activeColor : tokens.colors.textColorSecondary,
            ...(resolvedVariant === 'outlined'
              ? {
                  top: '-10px',
                  left: '12px',
                  fontSize: '12px',
                  backgroundColor: tokens.colors.colorSurface,
                  padding: '0 4px',
                }
              : resolvedVariant === 'filled'
                ? {
                    top: '6px',
                    left: '16px',
                    fontSize: '12px',
                  }
                : {
                    top: '2px',
                    left: '4px',
                    fontSize: '12px',
                  }),
          }}
        >
          {label}
        </span>

        <span className="truncate" style={{ fontSize: '16px', color: tokens.colors.textColorPrimary }}>
          {value}
        </span>

        <ChevronDown
          size={20}
          className="shrink-0 transition-transform duration-150"
          style={{
            color: open ? activeColor : tokens.colors.colorControlNormal,
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />

        {resolvedVariant !== 'outlined' && (
          <span
            className="pointer-events-none absolute left-0 right-0 bottom-0"
            style={{
              height: open ? '2px' : '1px',
              backgroundColor: open ? activeColor : tokens.colors.textInputBoxStrokeDefault,
            }}
          />
        )}
      </button>

      {open && (
        <ul
          role="listbox"
          style={{
            backgroundColor: popupBg,
            borderRadius: `${tokens.shape.cornerSmallDp}px`,
            boxShadow: getMaterialShadowCss(isMd1 ? 16 : 8),
            padding: '8px 0',
          }}
          className="absolute left-0 right-0 mt-1 z-30 max-h-56 overflow-y-auto"
        >
          {options.map((opt) => {
            const selected = opt === value;
            return (
              <li key={opt}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  style={{
                    width: '100%',
                    height: '44px',
                    padding: '0 16px',
                    fontSize: '16px',
                    textAlign: 'left',
                    color: selected ? activeColor : tokens.colors.textColorPrimary,
                    backgroundColor: selected
                      ? isMd1
                        ? 'rgba(0, 150, 136, 0.12)'
                        : tokens.mode === 'dark'
                          ? 'rgba(186, 134, 252, 0.16)'
                          : 'rgba(98, 0, 238, 0.08)'
                      : 'transparent',
                  }}
                  className="cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  {opt}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/**
 * Ported from:
 * - MD1: Widget.Material.SearchView & Widget.Material.AutoCompleteTextView
 *        (textfield_search_material.xml, ic_search_api_material.xml, ic_clear_material.xml, popupElevation=16dp)
 * - MD2: Material AutoCompleteTextView / SearchBar surface pattern
 */
export const MaterialSearchView: React.FC<{
  query: string;
  onQueryChange: (q: string) => void;
  suggestions: string[];
  placeholder?: string;
}> = ({ query, onQueryChange, suggestions, placeholder = 'Search AOSP resources...' }) => {
  const { generation, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const [focused, setFocused] = useState(false);

  const isMd1 = generation === 'md1';
  const accent = isMd1 ? tokens.colors.colorControlActivated : tokens.colors.colorPrimary;
  const filtered = query.trim()
    ? suggestions.filter((s) => s.toLowerCase().includes(query.toLowerCase()))
    : suggestions.slice(0, 4);

  return (
    <div className="relative w-full max-w-[360px]">
      <div
        className="relative flex items-center gap-2 px-3"
        style={{
          height: '48px',
          backgroundColor: isMd1 ? 'transparent' : getSurfaceAtElevation(2),
          borderRadius: isMd1 ? 0 : `${tokens.shape.cornerSmallDp}px`,
          boxShadow: isMd1 ? 'none' : getMaterialShadowCss(2),
        }}
      >
        <Search size={20} style={{ color: focused ? accent : tokens.colors.colorControlNormal }} />
        <input
          type="text"
          value={query}
          placeholder={placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 150)}
          onChange={(e) => onQueryChange(e.target.value)}
          className="flex-1 bg-transparent outline-none min-w-0"
          style={{
            fontSize: '16px',
            color: tokens.colors.textColorPrimary,
            caretColor: accent,
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear query"
            onClick={() => onQueryChange('')}
            className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            style={{ color: tokens.colors.colorControlNormal }}
          >
            <X size={18} />
          </button>
        )}
        {isMd1 && (
          <span
            className="pointer-events-none absolute left-2 right-2 bottom-1"
            style={{
              height: focused ? '2px' : '1px',
              backgroundColor: focused ? accent : tokens.colors.colorControlNormal,
            }}
          />
        )}
      </div>

      {focused && filtered.length > 0 && (
        <ul
          style={{
            backgroundColor: getSurfaceAtElevation(isMd1 ? 16 : 8),
            borderRadius: `${tokens.shape.cornerSmallDp}px`,
            boxShadow: getMaterialShadowCss(isMd1 ? 16 : 8),
          }}
          className="absolute left-0 right-0 mt-1 z-30 py-1"
        >
          {filtered.map((item) => (
            <li key={item}>
              <button
                type="button"
                onMouseDown={() => onQueryChange(item)}
                className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                style={{ color: tokens.colors.textColorPrimary }}
              >
                <Search size={15} style={{ color: tokens.colors.textColorSecondary }} />
                <span className="truncate">{item}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
