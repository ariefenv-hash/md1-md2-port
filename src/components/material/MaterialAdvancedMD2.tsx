import React, { useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Share2, Trash2, X } from 'lucide-react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';
import { getMaterialShadowCss } from '../../aosp/tokens';
import { MaterialButton } from './MaterialButton';
import { MaterialCheckBox, MaterialRadioButton } from './MaterialSelectionControls';

/**
 * Ported from MDC 1.4.0 slider/RangeSlider.java:
 * - 4dp track height, 10dp thumb radius, dual thumbs, 26dp floating value labels
 */
export const MaterialRangeSlider: React.FC<{
  min?: number;
  max?: number;
  values: [number, number];
  onChange: (next: [number, number]) => void;
  label?: string;
}> = ({ min = 0, max = 100, values, onChange, label }) => {
  const { generation, tokens } = useMaterialTheme();
  const [activeThumb, setActiveThumb] = useState<0 | 1 | null>(null);
  const isMd1 = generation === 'md1';
  const accent = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;
  const onAccent = isMd1 ? tokens.colors.colorOnSecondary : tokens.colors.colorOnPrimary;

  const [low, high] = values;
  const lowPct = ((low - min) / (max - min)) * 100;
  const highPct = ((high - min) / (max - min)) * 100;

  return (
    <div className="w-full max-w-[340px] select-none">
      {label && (
        <div className="flex items-center justify-between mb-1">
          <span style={{ fontSize: '14px', color: tokens.colors.textColorPrimary }}>{label}</span>
          <span className="font-mono text-xs tabular-nums" style={{ color: tokens.colors.textColorSecondary }}>
            {low} – {high}
          </span>
        </div>
      )}
      <div className="relative flex items-center" style={{ height: '48px' }}>
        <div
          className="absolute left-0 right-0 rounded-full"
          style={{ height: `${tokens.dimens.sliderTrackHeightDp}px`, backgroundColor: accent, opacity: 0.24 }}
        />
        <div
          className="absolute rounded-full"
          style={{
            height: `${tokens.dimens.sliderTrackHeightDp}px`,
            left: `${lowPct}%`,
            width: `${highPct - lowPct}%`,
            backgroundColor: accent,
          }}
        />

        {[
          { idx: 0 as const, val: low, pct: lowPct },
          { idx: 1 as const, val: high, pct: highPct },
        ].map((t) => (
          <React.Fragment key={t.idx}>
            {!isMd1 && activeThumb === t.idx && (
              <div
                className="pointer-events-none absolute -top-5 -translate-x-1/2 flex items-center justify-center rounded-full text-xs font-medium tabular-nums"
                style={{
                  left: `${t.pct}%`,
                  width: '28px',
                  height: '28px',
                  backgroundColor: accent,
                  color: onAccent,
                  boxShadow: getMaterialShadowCss(2),
                }}
              >
                {t.val}
              </div>
            )}
            <div
              className="pointer-events-none absolute -translate-x-1/2 rounded-full"
              style={{
                left: `${t.pct}%`,
                width: `${tokens.dimens.sliderThumbRadiusDp * 2}px`,
                height: `${tokens.dimens.sliderThumbRadiusDp * 2}px`,
                backgroundColor: accent,
                boxShadow: isMd1 ? 'none' : getMaterialShadowCss(1),
              }}
            />
          </React.Fragment>
        ))}

        {/* Two overlapping range inputs restricted by pointer events */}
        <input
          type="range"
          min={min}
          max={max}
          value={low}
          aria-label="Minimum value"
          onMouseDown={() => setActiveThumb(0)}
          onMouseUp={() => setActiveThumb(null)}
          onChange={(e) => onChange([Math.min(Number(e.target.value), high - 5), high])}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer pointer-events-auto"
          style={{ clipPath: `inset(0 ${100 - (lowPct + highPct) / 2}% 0 0)` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          value={high}
          aria-label="Maximum value"
          onMouseDown={() => setActiveThumb(1)}
          onMouseUp={() => setActiveThumb(null)}
          onChange={(e) => onChange([low, Math.max(Number(e.target.value), low + 5)])}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer pointer-events-auto"
          style={{ clipPath: `inset(0 0 0 ${(lowPct + highPct) / 2}%)` }}
        />
      </div>
    </div>
  );
};

/**
 * Ported from AOSP Widget.Material.ActionMode (Contextual Action Bar / CAB):
 * - cab_background_top_material.xml, 56dp height, close item + selection count + contextual actions
 */
export const MaterialContextualActionBar: React.FC<{
  selectedCount: number;
  onClear: () => void;
  onAction: (action: string) => void;
}> = ({ selectedCount, onClear, onAction }) => {
  const { generation, mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const isMd1 = generation === 'md1';
  const bg = isMd1
    ? mode === 'light'
      ? '#263238' // primary_material_settings / dark contextual bar
      : '#212121'
    : getSurfaceAtElevation(8);
  const fg = isMd1 || mode === 'dark' ? '#FFFFFF' : tokens.colors.textColorPrimary;

  return (
    <div
      style={{
        height: '56px',
        backgroundColor: bg,
        color: fg,
        boxShadow: getMaterialShadowCss(4),
        borderRadius: `${tokens.shape.cornerSmallDp}px`,
      }}
      className="w-full flex items-center justify-between px-3 select-none"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Exit ActionMode"
          onClick={onClear}
          className="p-2 rounded-full hover:bg-white/10 cursor-pointer"
        >
          <X size={20} />
        </button>
        <span className="text-lg font-medium tabular-nums">
          {selectedCount} selected
        </span>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Share selected"
          onClick={() => onAction('share')}
          className="p-2.5 rounded-full hover:bg-white/10 cursor-pointer"
        >
          <Share2 size={20} />
        </button>
        <button
          type="button"
          aria-label="Delete selected"
          onClick={() => onAction('delete')}
          className="p-2.5 rounded-full hover:bg-white/10 cursor-pointer"
        >
          <Trash2 size={20} />
        </button>
      </div>
    </div>
  );
};

/**
 * Ported from MDC 1.4.0 appbar/CollapsingToolbarLayout (expandedTitleMargin=32dp):
 * - Interactive scrollable viewport showing 152dp expanded -> 56dp collapsed transition
 */
export const MaterialCollapsingToolbarDemo: React.FC = () => {
  const { generation, mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const [scrollTop, setScrollTop] = useState(0);
  const isMd1 = generation === 'md1';

  const progress = Math.min(1, scrollTop / 96);
  const height = 148 - progress * 92; // 148dp -> 56dp
  const bg =
    !isMd1 && mode === 'dark'
      ? getSurfaceAtElevation(4)
      : tokens.colors.colorPrimary;
  const fg =
    !isMd1 && mode === 'dark' ? tokens.colors.textColorPrimary : tokens.colors.colorOnPrimary;

  return (
    <div
      className="w-full overflow-hidden"
      style={{
        height: '260px',
        border: `1px solid ${tokens.colors.dividerColor}`,
        borderRadius: `${tokens.shape.cornerSmallDp}px`,
        backgroundColor: getSurfaceAtElevation(0),
      }}
    >
      <div
        className="relative flex flex-col justify-between px-4 py-3 transition-shadow"
        style={{
          height: `${height}px`,
          backgroundColor: bg,
          color: fg,
          boxShadow: progress > 0.85 ? getMaterialShadowCss(4) : 'none',
        }}
      >
        <div className="flex items-center gap-3">
          <ArrowLeft size={20} />
          {progress > 0.75 && (
            <span style={{ fontSize: '20px', fontWeight: 500 }}>CollapsingToolbar</span>
          )}
        </div>
        {progress <= 0.75 && (
          <div
            style={{
              fontSize: `${32 - progress * 12}px`,
              fontWeight: 400,
              paddingLeft: '16px',
              opacity: 1 - progress * 1.1,
            }}
          >
            CollapsingToolbar
          </div>
        )}
      </div>

      <div
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        className="overflow-y-auto px-4 py-3 space-y-2"
        style={{ height: `${260 - height}px` }}
      >
        <p className="text-xs font-mono" style={{ color: tokens.colors.textColorSecondary }}>
          Scroll this container to collapse the 148dp AppBar into a 56dp Toolbar:
        </p>
        {Array.from({ length: 10 }).map((_, idx) => (
          <div
            key={idx}
            className="py-2 text-sm"
            style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}
          >
            AOSP NestedScrollView Row #{idx + 1}
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Ported from MDC 1.4.0 datepicker/RangeDateSelector.java:
 * - Interactive start-end range selection with translucent range band
 */
export const MaterialDateRangePicker: React.FC = () => {
  const { generation, mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const [range, setRange] = useState<[number, number]>([8, 18]);
  const [pickingEnd, setPickingEnd] = useState(false);

  const isMd1 = generation === 'md1';
  const accent = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;
  const onAccent = isMd1 ? tokens.colors.colorOnSecondary : tokens.colors.colorOnPrimary;
  const bandBg = isMd1
    ? 'rgba(0, 150, 136, 0.16)'
    : mode === 'dark'
      ? 'rgba(186, 134, 252, 0.20)'
      : 'rgba(98, 0, 238, 0.12)';

  const handleDayClick = (d: number) => {
    if (!pickingEnd) {
      setRange([d, d]);
      setPickingEnd(true);
    } else {
      const start = Math.min(range[0], d);
      const end = Math.max(range[0], d);
      setRange([start, end]);
      setPickingEnd(false);
    }
  };

  return (
    <div
      style={{
        width: '320px',
        backgroundColor: getSurfaceAtElevation(4),
        borderRadius: `${tokens.shape.dialogCornerDp}px`,
        boxShadow: getMaterialShadowCss(4),
        overflow: 'hidden',
      }}
    >
      <div
        className="px-6 py-4"
        style={{
          backgroundColor: mode === 'dark' && !isMd1 ? getSurfaceAtElevation(8) : accent,
          color: mode === 'dark' && !isMd1 ? tokens.colors.textColorPrimary : onAccent,
        }}
      >
        <div className="text-[11px] uppercase tracking-wider opacity-80">SELECT RANGE</div>
        <div className="text-xl font-normal mt-1 tabular-nums">
          Oct {range[0]} – Oct {range[1]}
        </div>
      </div>

      <div className="flex items-center justify-between px-4 py-2 text-sm font-medium">
        <span>October 2026</span>
        <div className="flex items-center gap-1" style={{ color: tokens.colors.textColorSecondary }}>
          <ChevronLeft size={16} />
          <ChevronRight size={16} />
        </div>
      </div>

      <div className="grid grid-cols-7 px-3 pb-4 text-center">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
          <span key={i} className="text-xs py-1" style={{ color: tokens.colors.textColorSecondary }}>
            {w}
          </span>
        ))}
        <span />
        <span />
        <span />
        <span />
        {Array.from({ length: 31 }).map((_, i) => {
          const d = i + 1;
          const isStart = d === range[0];
          const isEnd = d === range[1];
          const inRange = d > range[0] && d < range[1];
          return (
            <div
              key={d}
              style={{
                backgroundColor: inRange || (isStart && !isEnd) || (isEnd && !isStart) ? bandBg : 'transparent',
                borderTopLeftRadius: isStart ? '50%' : 0,
                borderBottomLeftRadius: isStart ? '50%' : 0,
                borderTopRightRadius: isEnd ? '50%' : 0,
                borderBottomRightRadius: isEnd ? '50%' : 0,
              }}
              className="my-0.5 flex items-center justify-center"
            >
              <button
                type="button"
                onClick={() => handleDayClick(d)}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  backgroundColor: isStart || isEnd ? accent : 'transparent',
                  color: isStart || isEnd ? onAccent : tokens.colors.textColorPrimary,
                  fontSize: '12px',
                }}
                className="flex items-center justify-center tabular-nums cursor-pointer"
              >
                {d}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Ported from AOSP AlertDialog Single-Choice & Multi-Choice Builders (dialog_select_item_material.xml)
 */
export const MaterialChoiceDialog: React.FC<{
  open: boolean;
  modeType: 'single' | 'multi';
  onClose: () => void;
  onConfirm: (summary: string) => void;
}> = ({ open, modeType, onClose, onConfirm }) => {
  const { tokens, getSurfaceAtElevation } = useMaterialTheme();
  const [singleChoice, setSingleChoice] = useState('Ringtone Default');
  const [multiChoices, setMultiChoices] = useState<string[]>(['Vibration', 'LED Pulse']);

  if (!open) return null;

  const options =
    modeType === 'single'
      ? ['None', 'Ringtone Default', 'Chime Crystal', 'AOSP Classic']
      : ['Vibration', 'LED Pulse', 'Heads-Up Banner', 'Bypass DND'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ backgroundColor: tokens.colors.scrimColor }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: getSurfaceAtElevation(tokens.elevation.dialogDp),
          color: tokens.colors.textColorPrimary,
          borderRadius: `${tokens.shape.dialogCornerDp}px`,
          boxShadow: getMaterialShadowCss(tokens.elevation.dialogDp),
          maxWidth: '380px',
          width: '100%',
        }}
      >
        <div className="px-6 pt-6 pb-3">
          <h3 style={{ fontSize: '20px', fontWeight: 500 }}>
            {modeType === 'single' ? 'Single-Choice AlertDialog' : 'Multi-Choice AlertDialog'}
          </h3>
        </div>
        <div className="px-3 max-h-64 overflow-y-auto">
          {options.map((opt) =>
            modeType === 'single' ? (
              <div key={opt} className="px-2 py-0.5">
                <MaterialRadioButton
                  selected={singleChoice === opt}
                  onSelect={() => setSingleChoice(opt)}
                  label={opt}
                />
              </div>
            ) : (
              <div key={opt} className="px-2 py-0.5">
                <MaterialCheckBox
                  checked={multiChoices.includes(opt)}
                  onChange={(chk) =>
                    setMultiChoices((prev) =>
                      chk ? [...prev, opt] : prev.filter((x) => x !== opt)
                    )
                  }
                  label={opt}
                />
              </div>
            )
          )}
        </div>
        <div className="flex items-center justify-end gap-2 px-4 py-3 mt-2" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
          <MaterialButton variant="text" onClick={onClose}>
            Cancel
          </MaterialButton>
          <MaterialButton
            variant="text"
            icon={<Check size={16} />}
            onClick={() => {
              onConfirm(
                modeType === 'single'
                  ? `Selected: ${singleChoice}`
                  : `Enabled: ${multiChoices.join(', ') || 'None'}`
              );
              onClose();
            }}
          >
            OK
          </MaterialButton>
        </div>
      </div>
    </div>
  );
};
