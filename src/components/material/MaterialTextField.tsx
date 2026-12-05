import React, { useId, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';

/**
 * AOSP 8.1 edit_text_material.xml 是 StateListDrawable，引用
 * textfield_default/activated_mtrl_alpha.9.png —— 9-patch 语义：
 * 左右 cap 不拉伸、中间横向 stretch、底边 1dp(rest) / 2dp(focused) 染色条。
 * Web 无 .9.png，此处用 border-image 的 9-slice 精确复刻同一语义
 * （slice 左/右 3px 为 cap，中间 stretch；slice 上/下 0 → 整条作为底边）。
 */
function ninePatchUnderline(color: string, thicknessPx: number, alpha: number): string {
  const W = 12;
  const cap = 3;
  const H = thicknessPx;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<rect x="0" y="0" width="${W}" height="${H}" fill="${color}" fill-opacity="${alpha}"/>` +
    `<rect x="0" y="0" width="${cap}" height="${H}" rx="${H / 2}" fill="${color}" fill-opacity="${alpha}"/>` +
    `<rect x="${W - cap}" y="0" width="${cap}" height="${H}" rx="${H / 2}" fill="${color}" fill-opacity="${alpha}"/>` +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export type TextFieldVariant = 'standard' | 'filled' | 'outlined';

interface MaterialTextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  variant?: TextFieldVariant;
  helperText?: string;
  errorText?: string;
  maxLength?: number;
  placeholder?: string;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  disabled?: boolean;
  type?: string;
}

/**
 * Ported from:
 * - MD1: Widget.Material.EditText & drawable/edit_text_material.xml (underline-only, 10dp top / 7dp bottom inset)
 * - MD2: Widget.MaterialComponents.TextInputLayout.FilledBox (4dp top corners, #0A000000 fill, 1dp->2dp bottom bar)
 *        and Widget.MaterialComponents.TextInputLayout.OutlinedBox (4dp corners, 1dp->2dp border with notched label cutout)
 */
export const MaterialTextField: React.FC<MaterialTextFieldProps> = ({
  label,
  value,
  onChange,
  variant,
  helperText,
  errorText,
  maxLength,
  placeholder,
  leadingIcon,
  trailingIcon,
  disabled = false,
  type = 'text',
}) => {
  const { generation, tokens } = useMaterialTheme();
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const inputId = useId();

  // In MD1, native AOSP EditText is always standard underlined; FilledBox/OutlinedBox are MD2 TextInputLayout variants
  const resolvedVariant: TextFieldVariant =
    generation === 'md1' ? 'standard' : variant ?? 'filled';

  const hasError = Boolean(errorText);
  const isFloating = focused || value.length > 0 || Boolean(placeholder);
  const activeColor = hasError
    ? tokens.colors.colorError
    : generation === 'md1'
      ? tokens.colors.colorControlActivated
      : tokens.colors.colorPrimary;

  const borderColor = disabled
    ? tokens.colors.textColorDisabled
    : hasError
      ? tokens.colors.colorError
      : focused
        ? activeColor
        : hovered
          ? tokens.colors.textInputBoxStrokeHovered
          : tokens.colors.textInputBoxStrokeDefault;

  const labelColor = disabled
    ? tokens.colors.textColorDisabled
    : hasError
      ? tokens.colors.colorError
      : focused
        ? activeColor
        : tokens.colors.textColorSecondary;

  return (
    <div className="w-full max-w-[320px]">
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative flex items-center"
        style={{
          minHeight: resolvedVariant === 'standard' ? '48px' : '56px',
          backgroundColor:
            resolvedVariant === 'filled' ? tokens.colors.textInputFilledBg : 'transparent',
          borderTopLeftRadius: resolvedVariant === 'standard' ? 0 : '4px',
          borderTopRightRadius: resolvedVariant === 'standard' ? 0 : '4px',
          borderBottomLeftRadius: resolvedVariant === 'outlined' ? '4px' : 0,
          borderBottomRightRadius: resolvedVariant === 'outlined' ? '4px' : 0,
          border:
            resolvedVariant === 'outlined'
              ? `${focused || hasError ? 2 : 1}px solid ${borderColor}`
              : 'none',
          paddingLeft:
            resolvedVariant === 'standard'
              ? '4px'
              : leadingIcon
                ? '12px'
                : '16px',
          paddingRight: trailingIcon || hasError ? '12px' : resolvedVariant === 'standard' ? '4px' : '16px',
        }}
      >
        {leadingIcon && (
          <span
            className="mr-3 inline-flex items-center shrink-0"
            style={{ color: tokens.colors.colorControlNormal }}
          >
            {leadingIcon}
          </span>
        )}

        <div className="relative flex-1 min-w-0">
          {/* Floating Label */}
          <label
            htmlFor={inputId}
            className="pointer-events-none absolute left-0 transition-all duration-150 origin-top-left truncate max-w-full"
            style={{
              color: labelColor,
              ...(resolvedVariant === 'outlined'
                ? {
                    top: isFloating ? '-10px' : '17px',
                    fontSize: isFloating ? '12px' : '16px',
                    backgroundColor: isFloating ? tokens.colors.colorSurface : 'transparent',
                    paddingLeft: isFloating ? '4px' : 0,
                    paddingRight: isFloating ? '4px' : 0,
                    marginLeft: isFloating ? '-4px' : 0,
                    zIndex: 2,
                  }
                : resolvedVariant === 'filled'
                  ? {
                      top: isFloating ? '8px' : '18px',
                      fontSize: isFloating ? '12px' : '16px',
                    }
                  : {
                      top: isFloating ? '2px' : '18px',
                      fontSize: isFloating ? '12px' : '16px',
                    }),
            }}
          >
            {label}
          </label>

          <input
            id={inputId}
            type={type}
            value={value}
            maxLength={maxLength}
            disabled={disabled}
            placeholder={focused || isFloating ? placeholder : undefined}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-transparent outline-none"
            style={{
              color: disabled ? tokens.colors.textColorDisabled : tokens.colors.textColorPrimary,
              fontSize: '16px',
              paddingTop:
                resolvedVariant === 'filled'
                  ? '24px'
                  : resolvedVariant === 'standard'
                    ? '18px'
                    : '15px',
              paddingBottom:
                resolvedVariant === 'filled'
                  ? '8px'
                  : resolvedVariant === 'standard'
                    ? '7px'
                    : '15px',
              caretColor: activeColor,
            }}
          />
        </div>

        {(hasError || trailingIcon) && (
          <span
            className="ml-2 inline-flex items-center shrink-0"
            style={{ color: hasError ? tokens.colors.colorError : tokens.colors.colorControlNormal }}
          >
            {hasError ? <AlertCircle size={18} /> : trailingIcon}
          </span>
        )}

        {/* 9-patch 下划线（MD1 edit_text_material.xml）/ MD2 底边条 */}
        {resolvedVariant !== 'outlined' && (
          <span
            data-web-native="nine-patch"
            className="pointer-events-none absolute left-0 right-0 bottom-0 md-nine-patch-underline"
            style={{
              borderBottomWidth: `${focused || hasError ? 2 : 1}px`,
              borderBottomColor: 'transparent',
              borderImageSource: ninePatchUnderline(
                borderColor,
                focused || hasError ? 2 : 1,
                disabled ? 0.38 : 1,
              ),
              borderImageSlice: '0 3 0 3 fill',
              borderImageWidth: `0 0 ${focused || hasError ? 2 : 1}px 0`,
            }}
          />
        )}
      </div>

      {/* Helper / Error & Character Counter row */}
      {(helperText || errorText || maxLength !== undefined) && (
        <div
          className="flex items-start justify-between gap-2 pt-1"
          style={{
            paddingLeft: resolvedVariant === 'standard' ? '4px' : '16px',
            paddingRight: resolvedVariant === 'standard' ? '4px' : '16px',
            fontSize: '12px',
          }}
        >
          <span style={{ color: hasError ? tokens.colors.colorError : tokens.colors.textColorSecondary }}>
            {errorText || helperText || ''}
          </span>
          {maxLength !== undefined && (
            <span
              className="tabular-nums shrink-0"
              style={{
                color:
                  value.length > maxLength
                    ? tokens.colors.colorError
                    : tokens.colors.textColorSecondary,
              }}
            >
              {value.length}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
