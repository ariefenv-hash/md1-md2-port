import React, { useRef, useState } from 'react';
import { getMaterialShadowStyle } from '../../aosp/shadowFilter';
import { Check, ChevronDown, ChevronRight, ChevronUp, Star } from 'lucide-react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';


/**
 * Ported from AOSP Widget.Material.NumberPicker (styles_material.xml & number_picker_divider_material.xml):
 * - selectionDividerHeight=2dp, selectionDividersDistance=48dp, internalMinWidth=64dp, internalMaxHeight=180dp
 */
export const MaterialNumberPicker: React.FC<{
  value: number;
  min?: number;
  max?: number;
  onChange: (val: number) => void;
  label?: string;
}> = ({ value, min = 0, max = 59, onChange, label }) => {
  const { generation, tokens } = useMaterialTheme();
  const isMd1 = generation === 'md1';
  const dividerColor = isMd1 ? tokens.colors.colorControlActivated : tokens.colors.colorPrimary;

  const prev = value > min ? value - 1 : max;
  const next = value < max ? value + 1 : min;

  return (
    <div className="inline-flex flex-col items-center select-none" style={{ minWidth: '64px' }}>
      {label && (
        <span className="text-xs mb-1" style={{ color: tokens.colors.textColorSecondary }}>
          {label}
        </span>
      )}
      <button
        type="button"
        aria-label="Increment"
        onClick={() => onChange(prev)}
        className="w-16 h-8 flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 rounded"
        style={{ color: tokens.colors.colorControlNormal }}
      >
        <ChevronUp size={18} />
      </button>

      <div className="flex flex-col items-center w-16 tabular-nums">
        <div
          className="h-9 flex items-center justify-center text-sm"
          style={{ color: tokens.colors.textColorSecondary }}
        >
          {String(prev).padStart(2, '0')}
        </div>
        {/* 2dp selection divider from number_picker_divider_material.xml */}
        <div className="w-full" style={{ height: '2px', backgroundColor: dividerColor }} />
        <div
          className="flex items-center justify-center text-xl font-medium"
          style={{ height: '48px', color: tokens.colors.textColorPrimary }}
        >
          {String(value).padStart(2, '0')}
        </div>
        <div className="w-full" style={{ height: '2px', backgroundColor: dividerColor }} />
        <div
          className="h-9 flex items-center justify-center text-sm"
          style={{ color: tokens.colors.textColorSecondary }}
        >
          {String(next).padStart(2, '0')}
        </div>
      </div>

      <button
        type="button"
        aria-label="Decrement"
        onClick={() => onChange(next)}
        className="w-16 h-8 flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 rounded"
        style={{ color: tokens.colors.colorControlNormal }}
      >
        <ChevronDown size={18} />
      </button>
    </div>
  );
};

/**
 * Ported from AOSP Widget.Material.Button.Toggle & btn_toggle_material.xml
 * + Widget.Material.CompoundButton.Star (btn_star_material.xml)
 */
export const MaterialToggleAndStar: React.FC<{
  toggled: boolean;
  onToggle: (v: boolean) => void;
  starred: boolean;
  onStar: (v: boolean) => void;
}> = ({ toggled, onToggle, starred, onStar }) => {
  const { generation, tokens } = useMaterialTheme();
  const isMd1 = generation === 'md1';
  const accent = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  return (
    <div className="flex items-center gap-4">
      {/* Widget.Material.Button.Toggle (ON/OFF bottom bar indicator) */}
      <button
        type="button"
        aria-pressed={toggled}
        onClick={() => onToggle(!toggled)}
        style={{
          minWidth: '88px',
          height: '40px',
          backgroundColor: tokens.colors.colorButtonNormal,
          color: isMd1 ? tokens.colors.textColorPrimary : tokens.colors.colorOnPrimary,
          borderRadius: `${tokens.shape.buttonCornerDp}px`,
          ...getMaterialShadowStyle(tokens.elevation.buttonRestingDp),
          fontSize: '14px',
          fontWeight: 500,
          letterSpacing: '0.04em',
        }}
        className="relative inline-flex flex-col items-center justify-center px-4 cursor-pointer overflow-hidden"
      >
        <span>{toggled ? 'ON' : 'OFF'}</span>
        <span
          className="absolute left-2 right-2 bottom-1.5"
          style={{
            height: '3px',
            borderRadius: '1px',
            backgroundColor: toggled ? accent : 'rgba(128,128,128,0.35)',
          }}
        />
      </button>

      {/* Widget.Material.CompoundButton.Star */}
      <button
        type="button"
        role="checkbox"
        aria-checked={starred}
        aria-label="Favorite Star"
        onClick={() => onStar(!starred)}
        style={{ width: 44, height: 44 }}
        className="inline-flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
      >
        <Star
          size={24}
          fill={starred ? accent : 'transparent'}
          stroke={starred ? accent : tokens.colors.colorControlNormal}
          strokeWidth={2}
        />
      </button>
    </div>
  );
};

/**
 * Ported from AOSP Widget.Material.ExpandableListView & TextView.ListSeparator & CheckedTextView:
 * - expander_group_material.xml (open/close chevron)
 * - list_section_divider_material.xml (uppercase ListSeparator)
 */
export const MaterialExpandableList: React.FC = () => {
  const { generation, tokens } = useMaterialTheme();
  const [openGroups, setOpenGroups] = useState<string[]>(['colors']);
  const [checkedItems, setCheckedItems] = useState<string[]>(['colors_material.xml', 'dimens_material.xml']);

  const isMd1 = generation === 'md1';
  const accent = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;

  const groups = [
    {
      id: 'colors',
      title: 'AOSP Color & Theme XMLs',
      children: ['colors_material.xml', 'themes_material.xml', 'color_state_list.xml'],
    },
    {
      id: 'dimens',
      title: 'AOSP Dimensions & Drawables',
      children: ['dimens_material.xml', 'btn_default_material.xml'],
    },
  ];

  const toggleGroup = (id: string) =>
    setOpenGroups((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));

  const toggleItem = (item: string) =>
    setCheckedItems((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));

  return (
    <div
      className="w-full overflow-hidden"
      style={{
        border: `1px solid ${tokens.colors.dividerColor}`,
        borderRadius: `${tokens.shape.cornerSmallDp}px`,
      }}
    >
      {/* TextView.ListSeparator */}
      <div
        className="px-4 py-2 font-medium uppercase"
        style={{
          fontSize: '12px',
          letterSpacing: '0.06em',
          color: accent,
          borderBottom: `1px solid ${tokens.colors.dividerColor}`,
        }}
      >
        Resource Packages (Expandable + CheckedTextView)
      </div>

      {groups.map((grp) => {
        const expanded = openGroups.includes(grp.id);
        return (
          <div key={grp.id} style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
            <button
              type="button"
              onClick={() => toggleGroup(grp.id)}
              aria-expanded={expanded}
              aria-controls={`expand-group-${grp.id}`}
              className="w-full flex items-center justify-between px-4 py-3 text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
              style={{ fontSize: '15px', fontWeight: 500, color: tokens.colors.textColorPrimary }}
            >
              <span>{grp.title}</span>
              {/* MD1 (AOSP expander_group_material)：开/闭两枚不同箭头切换；
                  MD2 (MDC)：单枚 chevron 连续旋转 180°，带 state-layer 过渡 */}
              <span
                style={{
                  color: tokens.colors.colorControlNormal,
                  display: 'inline-flex',
                  transform: isMd1 ? 'none' : expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 200ms cubic-bezier(0.4,0,0.2,1)',
                }}
              >
                {isMd1 ? (
                  expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />
                ) : (
                  <ChevronDown size={18} />
                )}
              </span>
            </button>
            <div
              id={`expand-group-${grp.id}`}
              className="md-native-expand"
              data-expanded={expanded}
              aria-hidden={!expanded}
            >
                {grp.children.map((child) => {
                  const checked = checkedItems.includes(child);
                  return (
                    <button
                      key={child}
                      type="button"
                      onClick={() => toggleItem(child)}
                      className="w-full flex items-center justify-between pl-8 pr-4 py-2.5 text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                      style={{
                        borderTop: `1px solid ${tokens.colors.dividerColor}`,
                        fontSize: '14px',
                        color: tokens.colors.textColorSecondary,
                      }}
                    >
                      <span className="font-mono text-xs">{child}</span>
                      <span
                        className="w-5 h-5 flex items-center justify-center rounded-sm"
                        style={{
                          backgroundColor: checked ? accent : 'transparent',
                          border: checked ? 'none' : `2px solid ${tokens.colors.colorControlNormal}`,
                          color: isMd1 ? tokens.colors.colorOnSecondary : tokens.colors.colorOnPrimary,
                        }}
                      >
                        {checked && <Check size={13} strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Ported from AOSP Widget.Material.FastScroll:
 * - fastscroll_thumb_material.xml (8dp x 48dp), fastscroll_track_material.xml (8dp),
 *   fastscroll_label_right_material.xml (topLeft=44dp, topRight=44dp, bottomLeft=44dp teardrop, 45sp text)
 */
export const MaterialFastScrollList: React.FC = () => {
  const { generation, tokens } = useMaterialTheme();
  const listRef = useRef<HTMLDivElement>(null);
  const [scrollPct, setScrollPct] = useState(0);
  const [scrolling, setScrolling] = useState(false);

  const isMd1 = generation === 'md1';
  const accent = isMd1 ? tokens.colors.colorControlActivated : tokens.colors.colorPrimary;
  const onAccent = isMd1 ? tokens.colors.colorOnSecondary : tokens.colors.colorOnPrimary;

  const items = [
    'ActionBar', 'AlertDialog', 'AppBarLayout', 'AutoCompleteTextView',
    'BadgeDrawable', 'BottomAppBar', 'BottomNavigationView', 'BottomSheetDialog',
    'Button', 'CardView', 'CheckBox', 'CheckedTextView', 'ChipGroup',
    'CollapsingToolbarLayout', 'DatePicker', 'DrawerLayout', 'EditText',
    'ExpandableListView', 'ExtendedFloatingActionButton', 'FastScroll',
    'FloatingActionButton', 'LinearProgressIndicator', 'ListView',
    'MaterialCalendar', 'NavigationRailView', 'NumberPicker', 'PopupMenu',
    'RadioButton', 'RangeSlider', 'RatingBar', 'SearchView', 'SeekBar',
    'Snackbar', 'Spinner', 'SwitchMaterial', 'TabLayout', 'TextInputLayout',
    'TimePicker', 'Toolbar', 'Tooltip',
  ];

  const activeIdx = Math.min(items.length - 1, Math.floor(scrollPct * (items.length - 1)));
  const activeLetter = items[activeIdx][0];

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll > 0) {
      setScrollPct(el.scrollTop / maxScroll);
    }
    setScrolling(true);
  };

  return (
    <div
      className="relative flex w-full overflow-hidden"
      style={{
        height: '240px',
        border: `1px solid ${tokens.colors.dividerColor}`,
        borderRadius: `${tokens.shape.cornerSmallDp}px`,
      }}
      onMouseLeave={() => setScrolling(false)}
    >
      <div
        ref={listRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto pr-5"
      >
        {items.map((name) => (
          <div
            key={name}
            className="px-4 py-2 text-sm truncate"
            style={{
              borderBottom: `1px solid ${tokens.colors.dividerColor}`,
              color: tokens.colors.textColorPrimary,
            }}
          >
            {name}
          </div>
        ))}
      </div>

      {/* AOSP FastScroll 8dp Track & 8dp x 48dp Thumb */}
      <div
        className="absolute top-2 bottom-2 right-1.5 flex justify-center"
        style={{ width: '8px', backgroundColor: 'rgba(128,128,128,0.16)', borderRadius: '2px' }}
      >
        <div
          className="w-2 rounded-sm transition-colors"
          style={{
            height: '48px',
            backgroundColor: scrolling ? accent : tokens.colors.colorControlNormal,
            transform: `translateY(${scrollPct * 168}px)`,
          }}
        />
      </div>

      {/* fastscroll_label_right_material.xml 44dp teardrop bubble */}
      {scrolling && (
        <div
          className="pointer-events-none absolute right-6 flex items-center justify-center font-normal"
          style={{
            top: `${Math.max(8, Math.min(156, scrollPct * 156))}px`,
            width: '72px',
            height: '72px',
            borderTopLeftRadius: '44px',
            borderTopRightRadius: '44px',
            borderBottomLeftRadius: '44px',
            borderBottomRightRadius: '0px',
            backgroundColor: accent,
            color: onAccent,
            fontSize: '36px',
            ...getMaterialShadowStyle(6),
          }}
        >
          {activeLetter}
        </div>
      )}
    </div>
  );
};
