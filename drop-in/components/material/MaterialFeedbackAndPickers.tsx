import React, { useState, useRef, useEffect } from 'react';
import { getMaterialShadowStyle } from '../../aosp/shadowFilter';
import { ChevronLeft, ChevronRight } from '../../icons';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';
import { MaterialButton } from './MaterialButton';

/**
 * Snackbar（第 52 轮按 MDC 1.4.0 真源调整边距）：
 * - MD1: design_snackbar_background_color=#323232,
 *        design_snackbar_background_corner_radius=0dp, elevation=6dp
 * - MD2: mtrl_snackbar_background_corner_radius=4dp,
 *        mtrl_snackbar_margin=8dp, elevation=6dp
 * - 两代共用 design_snackbar_padding_horizontal=12dp / vertical=14dp，
 *   与 mtrl_snackbar_margin 均由 src/index.css `.md-native-snackbar[popover]` 承载；
 *   不再用 px-4/py-3（会被 popover 规则覆盖，导致文字贴边）。
 *   详见 docs/AUDIT-R52.md。
 */
/** 按 alpha 线性叠加两色（MaterialColors.layer 的 Web 等价，仅用于淡化展示态）。 */
function layerColor(base: string, overlay: string, alpha: number): string {
  const parse = (c: string) => {
    const m = c.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return [0, 0, 0];
    const h = m[1].length === 3 ? m[1].split('').map(x => x + x).join('') : m[1];
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  };
  const a = parse(base), b = parse(overlay);
  return '#' + a.map((v, i) => Math.round(v * (1 - alpha) + b[i] * alpha)
    .toString(16).padStart(2, '0')).join('');
}

export const MaterialSnackbar: React.FC<{
  open: boolean;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
  /** MDC 1.4.0 backgroundOverlayColorAlpha=0.8f 的展示态；设置 backgroundTint 后该叠加被忽略（官方语义）。 */
  dimBackground?: boolean;
}> = ({ open, message, actionLabel, onAction, onClose, dimBackground = false }) => {
  const { generation, mode, tokens } = useMaterialTheme();
  const popRef = useRef<HTMLDivElement>(null);
  // popover=manual → top-layer 但不阻塞交互，等同 Android Snackbar 非 modal 语义
  useEffect(() => {
    if (open && popRef.current && !popRef.current.matches(':popover-open')) {
      popRef.current.showPopover();
    }
  }, [open]);
  if (!open) return null;

  const isMd1 = generation === 'md1';
  /* MDC 1.4.0 BaseTransientBottomBar：surfaceInverse 与 onSurfaceInverse 按
     backgroundOverlayColorAlpha(0.8f) 叠加成淡化底色；默认仍取真源 snackbarBackground。 */
  const bg = dimBackground
    ? layerColor(tokens.colors.snackbarBackground, tokens.colors.textColorPrimary, 0.8)
    : tokens.colors.snackbarBackground;
  const fg = !isMd1 && mode === 'dark' ? '#121212' : '#FFFFFF';
  const actionColor =
    !isMd1 && mode === 'dark'
      ? '#6200EE'
      : isMd1
        ? tokens.colors.colorSecondary
        : tokens.colors.colorSecondary;

  return (
    <div
      ref={popRef}
      popover="manual"
      role="status"
      data-web-native="popover"
      data-snackbar-dim={dimBackground ? 'true' : 'false'}
      className="md-native-snackbar flex items-center justify-between gap-4"
      style={{
        backgroundColor: bg,
        color: fg,
        borderRadius: `${tokens.shape.snackbarCornerDp}px`,
        ...getMaterialShadowStyle(tokens.elevation.snackbarDp),
        fontSize: '14px',
      }}
    >
      <span className="flex-1">{message}</span>
      <div className="flex items-center gap-2 shrink-0">
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={() => {
              onAction();
              onClose();
            }}
            style={{
              color: actionColor,
              fontSize: '14px',
              fontWeight: 500,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
            className="px-2 py-1 cursor-pointer hover:opacity-80"
          >
            {actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          style={{ color: fg, opacity: 0.72, fontSize: '12px' }}
          className="px-1.5 py-1 cursor-pointer hover:opacity-100"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};

/**
 * AlertDialog:
 * - MD1: dialog_background_material.xml (2dp corner, 24dp padding, 16dp Z)
 * - MD2: MaterialAlertDialog (4dp corner, 24dp padding, 24dp Z + dark ElevationOverlay, 32% scrim)
 */
export const MaterialDialog: React.FC<{
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}> = ({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
}) => {
  const { tokens, getSurfaceAtElevation } = useMaterialTheme();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // showModal() → 原生 top-layer + 焦点陷阱 + 背景 inert + Esc 取消，
  // ::backdrop 承载 32% scrim，精确对应 Android WindowManager modal 语义。
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  const surface = getSurfaceAtElevation(tokens.elevation.dialogDp);

  return (
    <dialog
      ref={dialogRef}
      data-web-native="dialog"
      className="md-native-dialog"
      aria-modal="true"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose(); // backdrop 点击
      }}
      style={
        {
          '--md-scrim': tokens.colors.scrimColor,
          backgroundColor: surface,
          color: tokens.colors.textColorPrimary,
          borderRadius: `${tokens.shape.dialogCornerDp}px`,
          // 双光源 drop-shadow：比三层 box-shadow 更接近 RenderThread 投影语义
          ...getMaterialShadowStyle(tokens.elevation.dialogDp),
          maxWidth: '420px',
          width: '100%',
        } as React.CSSProperties
      }
    >
      <div style={{ padding: '24px 24px 16px 24px' }}>
        <h3
          style={{
            fontSize: '20px',
            fontWeight: 500,
            marginBottom: '12px',
            color: tokens.colors.textColorPrimary,
          }}
        >
          {title}
        </h3>
        <p
          style={{
            fontSize: '14px',
            lineHeight: 1.5,
            color: tokens.colors.textColorSecondary,
          }}
        >
          {body}
        </p>
      </div>
      <div className="flex items-center justify-end gap-2 px-4 pb-3 pt-2">
        <MaterialButton variant="text" onClick={onClose}>
          {cancelLabel}
        </MaterialButton>
        <MaterialButton
          variant="text"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </MaterialButton>
      </div>
    </dialog>
  );
};

/**
 * Modal BottomSheet:
 * - Ported from MDC 1.4.0 bottomsheet/res/values/dimens.xml:
 *   design_bottom_sheet_modal_elevation=16dp, material_bottom_sheet_max_width=640dp, peek=64dp
 */
export const MaterialBottomSheet: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, onClose, children }) => {
  const { generation, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const sheetRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = sheetRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  const surface = getSurfaceAtElevation(tokens.elevation.bottomSheetModalDp);
  const topRadius = generation === 'md1' ? '0px' : '8px';

  return (
    <dialog
      ref={sheetRef}
      data-web-native="sheet-dialog"
      className="md-native-sheet pb-6 pt-3 px-6"
      aria-modal="true"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === sheetRef.current) onClose();
      }}
      style={
        {
          '--md-scrim': tokens.colors.scrimColor,
          backgroundColor: surface,
          color: tokens.colors.textColorPrimary,
          borderTopLeftRadius: topRadius,
          borderTopRightRadius: topRadius,
          ...getMaterialShadowStyle(tokens.elevation.bottomSheetModalDp),
        } as React.CSSProperties
      }
    >
      <div
        className="mx-auto mb-3 rounded-full"
        style={{
          width: '32px',
          height: '4px',
          backgroundColor: tokens.colors.dividerColor,
        }}
      />
      <div className="flex items-center justify-between mb-3">
        <h3 style={{ fontSize: '18px', fontWeight: 500 }}>{title}</h3>
        <MaterialButton variant="text" onClick={onClose}>
          Close
        </MaterialButton>
      </div>
      {children}
    </dialog>
  );
};

/**
 * DatePicker:
 * - MD1: dimens_material.xml (datepicker_header_height=30dp, date_picker_day_height=40dp, day_width=44dp)
 * - MD2: MaterialCalendar (mtrl_calendar_header_height=120dp, mtrl_calendar_action_height=52dp)
 */
export const MaterialDatePicker: React.FC<{
  selectedDay: number;
  onSelectDay: (day: number) => void;
}> = ({ selectedDay, onSelectDay }) => {
  const { generation, mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const isMd1 = generation === 'md1';
  const [monthOffset, setMonthOffset] = useState(0);

  const months = [
    { name: '2026 年 10 月', days: 31, startOffset: 4 },
    { name: '2026 年 11 月', days: 30, startOffset: 0 },
    { name: '2026 年 12 月', days: 31, startOffset: 2 },
  ];
  const current = months[(monthOffset + months.length) % months.length];
  const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const headerBg = isMd1
    ? tokens.colors.colorSecondary
    : mode === 'dark'
      ? getSurfaceAtElevation(8)
      : tokens.colors.colorPrimary;
  const headerFg = isMd1
    ? tokens.colors.colorOnSecondary
    : mode === 'dark'
      ? tokens.colors.textColorPrimary
      : tokens.colors.colorOnPrimary;
  const activeCircle = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;
  const activeCircleFg = isMd1 ? tokens.colors.colorOnSecondary : tokens.colors.colorOnPrimary;

  return (
    <div
      style={{
        width: '320px',
        backgroundColor: getSurfaceAtElevation(isMd1 ? 4 : 6),
        color: tokens.colors.textColorPrimary,
        borderRadius: `${tokens.shape.dialogCornerDp}px`,
        ...getMaterialShadowStyle(isMd1 ? 4 : 6),
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          backgroundColor: headerBg,
          color: headerFg,
          padding: isMd1 ? '16px 20px' : '16px 24px',
          minHeight: isMd1 ? '88px' : '112px',
        }}
        className="flex flex-col justify-between"
      >
        <div
          style={{
            fontSize: '12px',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            opacity: 0.85,
          }}
        >
          {isMd1 ? '2026' : '选择日期'}
        </div>
        <div style={{ fontSize: isMd1 ? '28px' : '30px', fontWeight: 400 }}>
          {current.name.split(' ')[0].slice(0, 3)} {selectedDay}, 2026
        </div>
      </div>

      {/* Month Switcher */}
      <div className="flex items-center justify-between px-4 py-2">
        <span style={{ fontSize: '14px', fontWeight: 500 }}>{current.name}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="上一月"
            onClick={() => setMonthOffset((m) => m - 1)}
            className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="下一月"
            onClick={() => setMonthOffset((m) => m + 1)}
            className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="px-3 pb-3">
        <div className="grid grid-cols-7 text-center mb-1">
          {weekdays.map((w, i) => (
            <span
              key={i}
              style={{ fontSize: '12px', color: tokens.colors.textColorSecondary, height: '28px' }}
              className="flex items-center justify-center"
            >
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-0.5 text-center">
          {Array.from({ length: current.startOffset }).map((_, i) => (
            <span key={`empty-${i}`} />
          ))}
          {Array.from({ length: current.days }).map((_, idx) => {
            const day = idx + 1;
            const selected = day === selectedDay;
            return (
              <button
                key={day}
                type="button"
                onClick={() => onSelectDay(day)}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  margin: '0 auto',
                  backgroundColor: selected ? activeCircle : 'transparent',
                  color: selected ? activeCircleFg : tokens.colors.textColorPrimary,
                  fontSize: '12px',
                  fontWeight: selected ? 500 : 400,
                }}
                className="flex items-center justify-center tabular-nums cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * TimePicker:
 * - MD1: timepicker_header_height=96dp, time_label_size=60dp, selector_radius=20dp
 * - MD2: material_clock_size=256dp, period_toggle 52dp x 96dp, hand_stroke_width=2dp
 */
export const MaterialTimePicker: React.FC<{
  hour: number;
  minute: number;
  isPm: boolean;
  onChange: (hour: number, minute: number, isPm: boolean) => void;
}> = ({ hour, minute, isPm, onChange }) => {
  const { generation, mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const [selecting, setSelecting] = useState<'hour' | 'minute'>('hour');
  const isMd1 = generation === 'md1';

  const accent = isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;
  const onAccent = isMd1 ? tokens.colors.colorOnSecondary : tokens.colors.colorOnPrimary;

  const numbers = selecting === 'hour' ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
  const activeIdx =
    selecting === 'hour' ? (hour % 12) : Math.round(minute / 5) % 12;
  const angleDeg = activeIdx * 30 - 90;
  const angleRad = (angleDeg * Math.PI) / 180;
  const clockRadius = 92;
  const handX = 128 + clockRadius * Math.cos(angleRad);
  const handY = 128 + clockRadius * Math.sin(angleRad);

  return (
    <div
      style={{
        width: '320px',
        backgroundColor: getSurfaceAtElevation(isMd1 ? 4 : 6),
        color: tokens.colors.textColorPrimary,
        borderRadius: `${tokens.shape.dialogCornerDp}px`,
        ...getMaterialShadowStyle(isMd1 ? 4 : 6),
        overflow: 'hidden',
      }}
    >
      {/* Header Display */}
      {isMd1 ? (
        <div
          style={{
            height: '96px',
            backgroundColor: accent,
            color: onAccent,
            padding: '0 24px',
          }}
          className="flex items-center justify-end gap-2"
        >
          <div className="flex items-baseline tabular-nums" style={{ fontSize: '52px', lineHeight: 1 }}>
            <button
              type="button"
              onClick={() => setSelecting('hour')}
              style={{ opacity: selecting === 'hour' ? 1 : 0.65 }}
              className="cursor-pointer"
            >
              {String(hour).padStart(2, '0')}
            </button>
            <span>:</span>
            <button
              type="button"
              onClick={() => setSelecting('minute')}
              style={{ opacity: selecting === 'minute' ? 1 : 0.65 }}
              className="cursor-pointer"
            >
              {String(minute).padStart(2, '0')}
            </button>
          </div>
          <div className="flex flex-col ml-2 text-sm font-medium">
            <button
              type="button"
              onClick={() => onChange(hour, minute, false)}
              style={{ opacity: !isPm ? 1 : 0.6 }}
              className="cursor-pointer"
            >
              AM
            </button>
            <button
              type="button"
              onClick={() => onChange(hour, minute, true)}
              style={{ opacity: isPm ? 1 : 0.6 }}
              className="cursor-pointer"
            >
              PM
            </button>
          </div>
        </div>
      ) : (
        <div className="px-6 pt-5 pb-2">
          <div
            style={{
              fontSize: '10px',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: tokens.colors.textColorSecondary,
              marginBottom: '12px',
            }}
          >选择时间</div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 tabular-nums">
              <button
                type="button"
                onClick={() => setSelecting('hour')}
                style={{
                  width: '84px',
                  height: '72px',
                  borderRadius: '4px',
                  fontSize: '44px',
                  backgroundColor:
                    selecting === 'hour'
                      ? mode === 'dark'
                        ? 'rgba(186, 134, 252, 0.24)'
                        : 'rgba(98, 0, 238, 0.12)'
                      : mode === 'dark'
                        ? 'rgba(255,255,255,0.08)'
                        : 'rgba(0,0,0,0.06)',
                  color: selecting === 'hour' ? accent : tokens.colors.textColorPrimary,
                }}
                className="flex items-center justify-center cursor-pointer"
              >
                {String(hour).padStart(2, '0')}
              </button>
              <span style={{ fontSize: '40px' }}>:</span>
              <button
                type="button"
                onClick={() => setSelecting('minute')}
                style={{
                  width: '84px',
                  height: '72px',
                  borderRadius: '4px',
                  fontSize: '44px',
                  backgroundColor:
                    selecting === 'minute'
                      ? mode === 'dark'
                        ? 'rgba(186, 134, 252, 0.24)'
                        : 'rgba(98, 0, 238, 0.12)'
                      : mode === 'dark'
                        ? 'rgba(255,255,255,0.08)'
                        : 'rgba(0,0,0,0.06)',
                  color: selecting === 'minute' ? accent : tokens.colors.textColorPrimary,
                }}
                className="flex items-center justify-center cursor-pointer"
              >
                {String(minute).padStart(2, '0')}
              </button>
            </div>
            {/* MD2 52dp AM/PM Period Toggle */}
            <div
              className="flex flex-col overflow-hidden"
              style={{
                width: '52px',
                height: '72px',
                borderRadius: '4px',
                border: `1px solid ${tokens.colors.dividerColor}`,
              }}
            >
              <button
                type="button"
                onClick={() => onChange(hour, minute, false)}
                style={{
                  flex: 1,
                  fontSize: '13px',
                  fontWeight: 500,
                  backgroundColor: !isPm
                    ? mode === 'dark'
                      ? 'rgba(186, 134, 252, 0.24)'
                      : 'rgba(98, 0, 238, 0.12)'
                    : 'transparent',
                  color: !isPm ? accent : tokens.colors.textColorSecondary,
                  borderBottom: `1px solid ${tokens.colors.dividerColor}`,
                }}
                className="cursor-pointer"
              >
                AM
              </button>
              <button
                type="button"
                onClick={() => onChange(hour, minute, true)}
                style={{
                  flex: 1,
                  fontSize: '13px',
                  fontWeight: 500,
                  backgroundColor: isPm
                    ? mode === 'dark'
                      ? 'rgba(186, 134, 252, 0.24)'
                      : 'rgba(98, 0, 238, 0.12)'
                    : 'transparent',
                  color: isPm ? accent : tokens.colors.textColorSecondary,
                }}
                className="cursor-pointer"
              >
                PM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Radial Clock Face (256dp) */}
      <div className="p-4 flex justify-center">
        <div
          className="relative rounded-full select-none"
          style={{
            width: '256px',
            height: '256px',
            backgroundColor:
              mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
          }}
        >
          <svg width="256" height="256" className="absolute inset-0 pointer-events-none">
            <line
              x1="128"
              y1="128"
              x2={handX}
              y2={handY}
              stroke={accent}
              strokeWidth="2"
            />
            <circle cx="128" cy="128" r="4" fill={accent} />
            <circle cx={handX} cy={handY} r="20" fill={accent} />
          </svg>
          {numbers.map((num, i) => {
            const rad = ((i * 30 - 90) * Math.PI) / 180;
            const x = 128 + clockRadius * Math.cos(rad);
            const y = 128 + clockRadius * Math.sin(rad);
            const isActive = i === activeIdx;
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  if (selecting === 'hour') {
                    onChange(num, minute, isPm);
                    setSelecting('minute');
                  } else {
                    onChange(hour, num, isPm);
                  }
                }}
                style={{
                  left: `${x}px`,
                  top: `${y}px`,
                  transform: 'translate(-50%, -50%)',
                  width: '36px',
                  height: '36px',
                  fontSize: '15px',
                  color: isActive ? onAccent : tokens.colors.textColorPrimary,
                }}
                className="absolute z-10 flex items-center justify-center rounded-full tabular-nums cursor-pointer"
              >
                {selecting === 'minute' ? String(num).padStart(2, '0') : num}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
