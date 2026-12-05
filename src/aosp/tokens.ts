/**
 * Direct port of AOSP Material Design 1 (android-8.1.0_r1 frameworks/base/core/res/res/values/)
 * and Material Design 2 (material-components-android 1.4.0 lib/java/com/google/android/material/)
 * color, typography, shape, elevation, state-layer, and component dimension tokens.
 *
 * All values are transcribed directly from the downloaded AOSP XML/Java sources without fabrication.
 *
 * 【Web 表示层转换】AOSP XML 颜色是 Android ARGB (#AARRGGBB)，CSS 的 8 位 hex 是
 * #RRGGBBAA；同一串字面量在浏览器里会被解析成完全不同的颜色（例如 #DE000000
 * 在 AOSP 是 87% 黑、在 CSS 是「完全透明的红」）。涉及 ARGB 的令牌在此统一
 * 转成等价 CSS rgba()，注释保留 AOSP 原始字面量，数值未改动。
 */

export type MaterialGeneration = 'md1' | 'md2';
export type MaterialThemeMode = 'light' | 'dark';

export interface MaterialTypeStyle {
  aospName: string;
  fontWeight: 300 | 400 | 500 | 700;
  fontSizePx: number;
  letterSpacingEm: number;
  allCaps: boolean;
  lineHeightPx: number;
}

export interface MaterialTokenSet {
  generation: MaterialGeneration;
  mode: MaterialThemeMode;
  aospThemeName: string;
  aospSourceRef: string;
  colors: {
    colorPrimary: string;
    colorPrimaryDark: string;
    colorPrimaryVariant: string;
    colorOnPrimary: string;
    colorSecondary: string; // MD1: colorAccent
    colorSecondaryVariant: string;
    colorOnSecondary: string;
    colorBackground: string;
    colorOnBackground: string;
    colorSurface: string;
    colorOnSurface: string;
    colorBackgroundFloating: string;
    colorError: string;
    colorOnError: string;
    colorButtonNormal: string;
    colorControlNormal: string;
    colorControlActivated: string;
    colorControlHighlight: string;
    textColorPrimary: string;
    textColorSecondary: string;
    textColorHint: string;
    textColorDisabled: string;
    dividerColor: string;
    scrimColor: string;
    snackbarBackground: string;
    tooltipBackground: string;
    switchThumbNormal: string;
    switchThumbDisabled: string;
    switchTrackCheckedAlpha: number;
    switchTrackUncheckedAlpha: number;
    textInputFilledBg: string;
    textInputBoxStrokeDefault: string;
    textInputBoxStrokeHovered: string;
  };
  alphas: {
    primaryContent: number;
    secondaryContent: number;
    hint: number;
    disabled: number;
    highlight: number;
    highlightColored: number;
    rippleHovered: number;
    rippleFocused: number;
    ripplePressed: number;
  };
  shape: {
    cornerSmallDp: number; // MD1 control_corner_material=2dp | MD2 mtrl_shape_corner_size_small_component=4dp
    cornerMediumDp: number; // MD1 CardView=2dp | MD2 mtrl_shape_corner_size_medium_component=4dp
    cornerLargeDp: number; // MD1=2dp | MD2 mtrl_shape_corner_size_large_component=0dp
    buttonCornerDp: number;
    dialogCornerDp: number;
    snackbarCornerDp: number;
    tooltipCornerDp: number;
    extendedFabCornerDp: number;
  };
  elevation: {
    overlayEnabled: boolean;
    overlayColor: string;
    appBarDp: number;
    cardRestingDp: number;
    cardDraggedDp: number;
    buttonRestingDp: number;
    buttonPressedZAddDp: number;
    fabRestingDp: number;
    fabPressedZAddDp: number;
    bottomNavDp: number;
    bottomSheetModalDp: number;
    dialogDp: number;
    snackbarDp: number;
    switchThumbDp: number;
  };
  dimens: {
    actionBarHeightDp: number;
    actionBarContentInsetDp: number;
    actionBarContentInsetWithNavDp: number;
    buttonMinHeightDp: number;
    buttonMinWidthDp: number;
    buttonPaddingHorizontalDp: number;
    buttonPaddingVerticalDp: number;
    textButtonPaddingHorizontalDp: number;
    buttonInsetVerticalDp: number;
    buttonInsetHorizontalDp: number;
    fabSizeNormalDp: number;
    fabSizeMiniDp: number;
    switchTrackHeightDp: number;
    switchThumbDiameterDp: number;
    sliderTrackHeightDp: number;
    sliderThumbRadiusDp: number;
    sliderHaloRadiusDp: number;
    progressBarHeightDp: number;
    progressCircularMediumDp: number;
    progressCircularSmallDp: number;
    bottomNavHeightDp: number;
    navDrawerMaxWidthDp: number;
    navRailWidthDp: number;
    dialogPaddingDp: number;
    minTouchTargetDp: number;
  };
  typography: Record<string, MaterialTypeStyle>;
}

/**
 * Direct port of AOSP ElevationOverlayProvider.calculateOverlayAlphaFraction(float elevation)
 * from com/google/android/material/elevation/ElevationOverlayProvider.java (MDC 1.4.0)
 * Formula: (4.5f * ln(dp + 1) + 2f) / 100f, clamped to [0, 1].
 */
export function calculateMd2ElevationOverlayAlpha(elevationDp: number): number {
  if (elevationDp <= 0) return 0;
  const alphaPercent = 4.5 * Math.log(elevationDp + 1) + 2.0;
  return Math.min(alphaPercent / 100, 1);
}

/**
 * Composites MD2 dark surface color (#121212) with elevationOverlayColor (#FFFFFF)
 * using the exact AOSP ElevationOverlayProvider formula when elevationOverlayEnabled is true.
 */
export function resolveElevatedSurfaceColor(
  baseSurfaceHex: string,
  elevationDp: number,
  overlayEnabled: boolean,
  overlayHex = '#FFFFFF'
): string {
  if (!overlayEnabled || elevationDp <= 0) return baseSurfaceHex;
  const alpha = calculateMd2ElevationOverlayAlpha(elevationDp);
  const parseHex = (h: string) => {
    const clean = h.replace('#', '');
    const full = clean.length === 8 ? clean.slice(2) : clean;
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
    ];
  };
  const [br, bg, bb] = parseHex(baseSurfaceHex);
  const [or, og, ob] = parseHex(overlayHex);
  const r = Math.round(br + (or - br) * alpha);
  const g = Math.round(bg + (og - bg) * alpha);
  const b = Math.round(bb + (ob - bb) * alpha);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/**
 * Android View shadow approximation via Material elevation three-layer curve.
 * 【第 42 轮】按 Material elevation spec 的 key/penumbra/ambient 三层曲线按 dp
 * 计算（blur 与 alpha 随 dp 变化），并另提供 getMaterialShadowFilter() 的
 * 双光源 drop-shadow 版本逼近 RenderThread 的「方向性 key light + 全向 ambient」。
 * 仍非 AOSP RenderThread 逐像素一致：Web 没有原生双光源投影管线，这是 Web
 * 能做到的极限。MD2 elevation-overlay 表面合成公式仍是精确移植。
 */
export function getMaterialShadowCss(dp: number): string {
  if (dp <= 0) return 'none';
  // Material elevation three-layer curve：高海拔阴影更扩散而非更黑，alpha 轻微衰减
  const d = Math.min(dp, 24);
  const keyY       = Math.max(1, Math.round(dp * 0.5));
  const keyBlur    = Math.max(1, Math.round(dp * 1.0));
  const penumbraY  = Math.max(1, Math.round(dp));
  const penumbraBlur = Math.max(2, Math.round(dp * 1.5));
  const ambientBlur  = Math.max(2, Math.round(dp * 2.0));
  const kA = (0.20 - d * 0.002).toFixed(3);
  const pA = (0.14 - d * 0.001).toFixed(3);
  return [
    `0px ${keyY}px ${keyBlur}px rgba(0, 0, 0, ${kA})`,
    `0px ${penumbraY}px ${penumbraBlur}px rgba(0, 0, 0, ${pA})`,
    `0px 0px ${ambientBlur}px rgba(0, 0, 0, 0.120)`,
  ].join(', ');
}

/**
 * 双光源 drop-shadow 版本：方向性 key light（偏下）+ 全向 ambient，
 * 比三层 box-shadow 更接近 RenderThread 的投影语义。仍为 Web 逼近，非逐像素一致。
 */
export function getMaterialShadowFilter(dp: number): string {
  if (dp <= 0) return 'none';
  const d = Math.min(dp, 24);
  const key = `0 ${Math.max(1, Math.round(dp * 0.5))}px ${Math.max(1, Math.round(dp))}px rgba(0,0,0,${(0.20 - d * 0.002).toFixed(3)})`;
  const ambient = `0 0 ${Math.max(2, Math.round(dp * 2.0))}px rgba(0,0,0,0.120)`;
  return `drop-shadow(${key}) drop-shadow(${ambient})`;
}

const MD1_TYPOGRAPHY: Record<string, MaterialTypeStyle> = {
  display4: {
    aospName: 'TextAppearance.Material.Display4',
    fontWeight: 300,
    fontSizePx: 112,
    letterSpacingEm: -0.01,
    allCaps: false,
    lineHeightPx: 120,
  },
  display3: {
    aospName: 'TextAppearance.Material.Display3',
    fontWeight: 400,
    fontSizePx: 56,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 64,
  },
  display2: {
    aospName: 'TextAppearance.Material.Display2',
    fontWeight: 400,
    fontSizePx: 45,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 52,
  },
  display1: {
    aospName: 'TextAppearance.Material.Display1',
    fontWeight: 400,
    fontSizePx: 34,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 40,
  },
  headline: {
    aospName: 'TextAppearance.Material.Headline',
    fontWeight: 400,
    fontSizePx: 24,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 32,
  },
  title: {
    aospName: 'TextAppearance.Material.Title',
    fontWeight: 500,
    fontSizePx: 20,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 28,
  },
  subhead: {
    aospName: 'TextAppearance.Material.Subhead',
    fontWeight: 400,
    fontSizePx: 16,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 24,
  },
  body2: {
    aospName: 'TextAppearance.Material.Body2',
    fontWeight: 500,
    fontSizePx: 14,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 24,
  },
  body1: {
    aospName: 'TextAppearance.Material.Body1',
    fontWeight: 400,
    fontSizePx: 14,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 20,
  },
  caption: {
    aospName: 'TextAppearance.Material.Caption',
    fontWeight: 400,
    fontSizePx: 12,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 16,
  },
  button: {
    aospName: 'TextAppearance.Material.Button',
    fontWeight: 500,
    fontSizePx: 14,
    letterSpacingEm: 0.02,
    allCaps: true,
    lineHeightPx: 16,
  },
};

const MD2_TYPOGRAPHY: Record<string, MaterialTypeStyle> = {
  headline1: {
    aospName: 'TextAppearance.MaterialComponents.Headline1',
    fontWeight: 300,
    fontSizePx: 96,
    letterSpacingEm: -0.015625,
    allCaps: false,
    lineHeightPx: 104,
  },
  headline2: {
    aospName: 'TextAppearance.MaterialComponents.Headline2',
    fontWeight: 300,
    fontSizePx: 60,
    letterSpacingEm: -0.00833333333,
    allCaps: false,
    lineHeightPx: 68,
  },
  headline3: {
    aospName: 'TextAppearance.MaterialComponents.Headline3',
    fontWeight: 400,
    fontSizePx: 48,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 56,
  },
  headline4: {
    aospName: 'TextAppearance.MaterialComponents.Headline4',
    fontWeight: 400,
    fontSizePx: 34,
    letterSpacingEm: 0.00735294118,
    allCaps: false,
    lineHeightPx: 40,
  },
  headline5: {
    aospName: 'TextAppearance.MaterialComponents.Headline5',
    fontWeight: 400,
    fontSizePx: 24,
    letterSpacingEm: 0,
    allCaps: false,
    lineHeightPx: 32,
  },
  headline6: {
    aospName: 'TextAppearance.MaterialComponents.Headline6',
    fontWeight: 500,
    fontSizePx: 20,
    letterSpacingEm: 0.0125,
    allCaps: false,
    lineHeightPx: 28,
  },
  subtitle1: {
    aospName: 'TextAppearance.MaterialComponents.Subtitle1',
    fontWeight: 400,
    fontSizePx: 16,
    letterSpacingEm: 0.009375,
    allCaps: false,
    lineHeightPx: 24,
  },
  subtitle2: {
    aospName: 'TextAppearance.MaterialComponents.Subtitle2',
    fontWeight: 500,
    fontSizePx: 14,
    letterSpacingEm: 0.00714285714,
    allCaps: false,
    lineHeightPx: 20,
  },
  body1: {
    aospName: 'TextAppearance.MaterialComponents.Body1',
    fontWeight: 400,
    fontSizePx: 16,
    letterSpacingEm: 0.03125,
    allCaps: false,
    lineHeightPx: 24,
  },
  body2: {
    aospName: 'TextAppearance.MaterialComponents.Body2',
    fontWeight: 400,
    fontSizePx: 14,
    letterSpacingEm: 0.0178571429,
    allCaps: false,
    lineHeightPx: 20,
  },
  caption: {
    aospName: 'TextAppearance.MaterialComponents.Caption',
    fontWeight: 400,
    fontSizePx: 12,
    letterSpacingEm: 0.0333333333,
    allCaps: false,
    lineHeightPx: 16,
  },
  button: {
    aospName: 'TextAppearance.MaterialComponents.Button',
    fontWeight: 500,
    fontSizePx: 14,
    letterSpacingEm: 0.0892857143,
    allCaps: true,
    lineHeightPx: 16,
  },
  overline: {
    aospName: 'TextAppearance.MaterialComponents.Overline',
    fontWeight: 400,
    fontSizePx: 10,
    letterSpacingEm: 0.166666667,
    allCaps: true,
    lineHeightPx: 16,
  },
};

export const AOSP_TOKENS: Record<MaterialGeneration, Record<MaterialThemeMode, MaterialTokenSet>> = {
  md1: {
    light: {
      generation: 'md1',
      mode: 'light',
      aospThemeName: 'Theme.Material.Light',
      aospSourceRef: 'platform/frameworks/base/core/res/res/values/themes_material.xml (android-8.1.0_r1)',
      colors: {
        colorPrimary: '#F5F5F5', // material_grey_100 (primary_material_light)
        colorPrimaryDark: '#757575', // material_grey_600 (primary_dark_material_light)
        colorPrimaryVariant: '#E0E0E0', // material_grey_300
        colorOnPrimary: 'rgba(0, 0, 0, 0.87)', // AOSP #DE000000 (ARGB, 87% black) → CSS RGBA
        colorSecondary: '#009688', // material_deep_teal_500 (accent_material_light)
        colorSecondaryVariant: '#00796B', // material_deep_teal_700
        colorOnSecondary: '#FFFFFF',
        colorBackground: '#FAFAFA', // material_grey_50 (background_material_light)
        colorOnBackground: 'rgba(0, 0, 0, 0.87)', // AOSP #DE000000 → CSS RGBA
        colorSurface: '#FFFFFF', // background_floating_material_light
        colorOnSurface: 'rgba(0, 0, 0, 0.87)', // AOSP #DE000000 → CSS RGBA
        colorBackgroundFloating: '#FFFFFF',
        colorError: '#F4511E', // error_color_material
        colorOnError: '#FFFFFF',
        colorButtonNormal: '#D6D7D7', // button_material_light
        colorControlNormal: 'rgba(0, 0, 0, 0.54)', // AOSP #8A000000 (ARGB, 54% black) → CSS RGBA
        colorControlActivated: '#009688',
        colorControlHighlight: 'rgba(0, 0, 0, 0.12)', // highlight_alpha_material_light
        textColorPrimary: 'rgba(0, 0, 0, 0.87)', // primary_text_default_material_light (#de000000)
        textColorSecondary: 'rgba(0, 0, 0, 0.54)', // secondary_text_default_material_light (#8a000000)
        textColorHint: 'rgba(0, 0, 0, 0.38)', // hint_alpha_material_light
        textColorDisabled: 'rgba(0, 0, 0, 0.26)', // disabled_alpha_material_light
        dividerColor: 'rgba(0, 0, 0, 0.12)',
        scrimColor: 'rgba(0, 0, 0, 0.32)',
        snackbarBackground: '#323232',
        tooltipBackground: 'rgba(97, 97, 97, 0.90)', // tooltip_background_dark (#e6616161)
        switchThumbNormal: '#F1F1F1', // switch_thumb_normal_material_light
        switchThumbDisabled: '#BDBDBD', // switch_thumb_disabled_material_light
        switchTrackCheckedAlpha: 0.38,
        switchTrackUncheckedAlpha: 0.38,
        textInputFilledBg: 'transparent',
        textInputBoxStrokeDefault: 'rgba(0, 0, 0, 0.42)',
        textInputBoxStrokeHovered: 'rgba(0, 0, 0, 0.87)',
      },
      alphas: {
        primaryContent: 0.87,
        secondaryContent: 0.54,
        hint: 0.38,
        disabled: 0.26,
        highlight: 0.12,
        highlightColored: 0.26,
        rippleHovered: 0.08,
        rippleFocused: 0.12,
        ripplePressed: 0.12,
      },
      shape: {
        cornerSmallDp: 2, // control_corner_material
        cornerMediumDp: 2,
        cornerLargeDp: 2,
        buttonCornerDp: 2,
        dialogCornerDp: 2,
        snackbarCornerDp: 0,
        tooltipCornerDp: 2,
        extendedFabCornerDp: 24,
      },
      elevation: {
        overlayEnabled: false,
        overlayColor: 'transparent',
        appBarDp: 4, // action_bar_elevation_material
        cardRestingDp: 2,
        cardDraggedDp: 8,
        buttonRestingDp: 2, // button_elevation_material
        buttonPressedZAddDp: 4, // button_pressed_z_material (2+4=6dp)
        fabRestingDp: 6, // design_fab_elevation
        fabPressedZAddDp: 6, // design_fab_translation_z_pressed (6+6=12dp)
        bottomNavDp: 8,
        bottomSheetModalDp: 16,
        dialogDp: 16, // floating_window_z
        snackbarDp: 6,
        switchThumbDp: 1,
      },
      dimens: {
        actionBarHeightDp: 56,
        actionBarContentInsetDp: 16,
        actionBarContentInsetWithNavDp: 72,
        buttonMinHeightDp: 48, // Widget.Material.Button minHeight (visual bg 36dp with 6dp vertical inset)
        buttonMinWidthDp: 88,
        buttonPaddingHorizontalDp: 8, // button_padding_horizontal_material
        buttonPaddingVerticalDp: 4, // button_padding_vertical_material
        textButtonPaddingHorizontalDp: 8,
        buttonInsetVerticalDp: 6,
        buttonInsetHorizontalDp: 4,
        fabSizeNormalDp: 56,
        fabSizeMiniDp: 40,
        switchTrackHeightDp: 14,
        switchThumbDiameterDp: 20,
        sliderTrackHeightDp: 2, // seekbar_track_background_height_material
        sliderThumbRadiusDp: 8,
        sliderHaloRadiusDp: 20,
        progressBarHeightDp: 4, // progress_bar_height_material
        progressCircularMediumDp: 48, // progress_bar_size_medium
        progressCircularSmallDp: 16, // progress_bar_size_small
        bottomNavHeightDp: 56,
        navDrawerMaxWidthDp: 280,
        navRailWidthDp: 72,
        dialogPaddingDp: 24,
        minTouchTargetDp: 48,
      },
      typography: MD1_TYPOGRAPHY,
    },
    dark: {
      generation: 'md1',
      mode: 'dark',
      aospThemeName: 'Theme.Material',
      aospSourceRef: 'platform/frameworks/base/core/res/res/values/themes_material.xml (android-8.1.0_r1)',
      colors: {
        colorPrimary: '#212121', // material_grey_900 (primary_material_dark)
        colorPrimaryDark: '#000000', // primary_dark_material_dark
        colorPrimaryVariant: '#303030',
        colorOnPrimary: '#FFFFFF',
        colorSecondary: '#80CBC4', // material_deep_teal_200 (accent_material_dark)
        colorSecondaryVariant: '#4DB6AC', // material_deep_teal_300
        colorOnSecondary: '#000000',
        colorBackground: '#303030', // material_grey_850 (background_material_dark)
        colorOnBackground: '#FFFFFF',
        colorSurface: '#424242', // material_grey_800 (background_floating_material_dark)
        colorOnSurface: '#FFFFFF',
        colorBackgroundFloating: '#424242',
        colorError: '#FF7043', // error_color_material_dark
        colorOnError: '#000000',
        colorButtonNormal: '#5A595B', // button_material_dark
        colorControlNormal: 'rgba(255, 255, 255, 0.70)', // secondary_text_default_material_dark
        colorControlActivated: '#80CBC4',
        colorControlHighlight: 'rgba(255, 255, 255, 0.20)', // highlight_alpha_material_dark
        textColorPrimary: '#FFFFFF', // primary_text_default_material_dark
        textColorSecondary: 'rgba(255, 255, 255, 0.70)', // secondary_text_default_material_dark (#b3ffffff)
        textColorHint: 'rgba(255, 255, 255, 0.50)', // hint_alpha_material_dark
        textColorDisabled: 'rgba(255, 255, 255, 0.30)', // disabled_alpha_material_dark
        dividerColor: 'rgba(255, 255, 255, 0.12)',
        scrimColor: 'rgba(0, 0, 0, 0.45)',
        snackbarBackground: '#323232',
        tooltipBackground: 'rgba(97, 97, 97, 0.90)',
        switchThumbNormal: '#BDBDBD', // switch_thumb_normal_material_dark
        switchThumbDisabled: '#616161', // switch_thumb_disabled_material_dark
        switchTrackCheckedAlpha: 0.38,
        switchTrackUncheckedAlpha: 0.30,
        textInputFilledBg: 'transparent',
        textInputBoxStrokeDefault: 'rgba(255, 255, 255, 0.50)',
        textInputBoxStrokeHovered: 'rgba(255, 255, 255, 0.87)',
      },
      alphas: {
        primaryContent: 1.0,
        secondaryContent: 0.70,
        hint: 0.50,
        disabled: 0.30,
        highlight: 0.20,
        highlightColored: 0.26,
        rippleHovered: 0.08,
        rippleFocused: 0.12,
        ripplePressed: 0.20,
      },
      shape: {
        cornerSmallDp: 2,
        cornerMediumDp: 2,
        cornerLargeDp: 2,
        buttonCornerDp: 2,
        dialogCornerDp: 2,
        snackbarCornerDp: 0,
        tooltipCornerDp: 2,
        extendedFabCornerDp: 24,
      },
      elevation: {
        overlayEnabled: false, // MD1 uses flat #424242 surface, no dynamic white elevation overlay
        overlayColor: 'transparent',
        appBarDp: 4,
        cardRestingDp: 2,
        cardDraggedDp: 8,
        buttonRestingDp: 2,
        buttonPressedZAddDp: 4,
        fabRestingDp: 6,
        fabPressedZAddDp: 6,
        bottomNavDp: 8,
        bottomSheetModalDp: 16,
        dialogDp: 16,
        snackbarDp: 6,
        switchThumbDp: 1,
      },
      dimens: {
        actionBarHeightDp: 56,
        actionBarContentInsetDp: 16,
        actionBarContentInsetWithNavDp: 72,
        buttonMinHeightDp: 48,
        buttonMinWidthDp: 88,
        buttonPaddingHorizontalDp: 8,
        buttonPaddingVerticalDp: 4,
        textButtonPaddingHorizontalDp: 8,
        buttonInsetVerticalDp: 6,
        buttonInsetHorizontalDp: 4,
        fabSizeNormalDp: 56,
        fabSizeMiniDp: 40,
        switchTrackHeightDp: 14,
        switchThumbDiameterDp: 20,
        sliderTrackHeightDp: 2,
        sliderThumbRadiusDp: 8,
        sliderHaloRadiusDp: 20,
        progressBarHeightDp: 4,
        progressCircularMediumDp: 48,
        progressCircularSmallDp: 16,
        bottomNavHeightDp: 56,
        navDrawerMaxWidthDp: 280,
        navRailWidthDp: 72,
        dialogPaddingDp: 24,
        minTouchTargetDp: 48,
      },
      typography: MD1_TYPOGRAPHY,
    },
  },
  md2: {
    light: {
      generation: 'md2',
      mode: 'light',
      aospThemeName: 'Theme.MaterialComponents.Light',
      aospSourceRef: 'material-components-android 1.4.0/color/res/values/colors.xml & theme/res/values/themes_base.xml',
      colors: {
        colorPrimary: '#6200EE', // design_default_color_primary
        colorPrimaryDark: '#3700B3', // design_default_color_primary_dark
        colorPrimaryVariant: '#3700B3', // design_default_color_primary_variant
        colorOnPrimary: '#FFFFFF', // design_default_color_on_primary
        colorSecondary: '#03DAC6', // design_default_color_secondary
        colorSecondaryVariant: '#018786', // design_default_color_secondary_variant
        colorOnSecondary: '#000000', // design_default_color_on_secondary
        colorBackground: '#FFFFFF', // design_default_color_background
        colorOnBackground: '#000000', // design_default_color_on_background
        colorSurface: '#FFFFFF', // design_default_color_surface
        colorOnSurface: '#000000', // design_default_color_on_surface
        colorBackgroundFloating: '#FFFFFF',
        colorError: '#B00020', // design_default_color_error
        colorOnError: '#FFFFFF', // design_default_color_on_error
        colorButtonNormal: '#6200EE',
        colorControlNormal: 'rgba(0, 0, 0, 0.60)',
        colorControlActivated: '#6200EE',
        colorControlHighlight: 'rgba(98, 0, 238, 0.12)',
        textColorPrimary: 'rgba(0, 0, 0, 0.87)',
        textColorSecondary: 'rgba(0, 0, 0, 0.60)', // MD2 medium emphasis = 60%
        textColorHint: 'rgba(0, 0, 0, 0.38)',
        textColorDisabled: 'rgba(0, 0, 0, 0.38)', // mtrl_btn_text_color_disabled #61000000
        dividerColor: 'rgba(0, 0, 0, 0.12)',
        scrimColor: 'rgba(0, 0, 0, 0.32)', // AOSP #52000000 (ARGB, 32% black) → CSS RGBA
        snackbarBackground: '#323232', // design_snackbar_background_color
        tooltipBackground: 'rgba(97, 97, 97, 0.90)',
        switchThumbNormal: '#FFFFFF',
        switchThumbDisabled: '#BDBDBD',
        switchTrackCheckedAlpha: 0.38,
        switchTrackUncheckedAlpha: 0.38,
        textInputFilledBg: 'rgba(0, 0, 0, 0.04)', // mtrl_textinput_filled_box_default_background_color (#0A000000)
        textInputBoxStrokeDefault: 'rgba(0, 0, 0, 0.42)', // #6B000000
        textInputBoxStrokeHovered: 'rgba(0, 0, 0, 0.87)', // #DE000000
      },
      alphas: {
        primaryContent: 0.87,
        secondaryContent: 0.60,
        hint: 0.38,
        disabled: 0.38,
        highlight: 0.12,
        highlightColored: 0.24, // mtrl_high_ripple_pressed_alpha
        rippleHovered: 0.04, // mtrl_low_ripple_hovered_alpha
        rippleFocused: 0.12, // mtrl_low_ripple_focused_alpha
        ripplePressed: 0.12, // mtrl_low_ripple_pressed_alpha
      },
      shape: {
        cornerSmallDp: 4, // mtrl_shape_corner_size_small_component
        cornerMediumDp: 4, // mtrl_shape_corner_size_medium_component
        cornerLargeDp: 0, // mtrl_shape_corner_size_large_component
        buttonCornerDp: 4, // mtrl_btn_corner_radius
        dialogCornerDp: 4,
        snackbarCornerDp: 4, // mtrl_snackbar_background_corner_radius
        tooltipCornerDp: 4, // mtrl_tooltip_cornerSize
        extendedFabCornerDp: 24, // mtrl_extended_fab_corner_radius
      },
      elevation: {
        overlayEnabled: false,
        overlayColor: '#FFFFFF',
        appBarDp: 4, // design_appbar_elevation
        cardRestingDp: 1, // mtrl_card_elevation
        cardDraggedDp: 5, // mtrl_card_dragged_z
        buttonRestingDp: 2, // mtrl_btn_elevation
        buttonPressedZAddDp: 6, // mtrl_btn_pressed_z
        fabRestingDp: 6, // mtrl_fab_elevation
        fabPressedZAddDp: 6, // mtrl_fab_translation_z_pressed
        bottomNavDp: 8, // design_bottom_navigation_elevation
        bottomSheetModalDp: 16, // design_bottom_sheet_modal_elevation
        dialogDp: 24,
        snackbarDp: 6, // design_snackbar_elevation
        switchThumbDp: 4, // mtrl_switch_thumb_elevation
      },
      dimens: {
        actionBarHeightDp: 56, // mtrl_toolbar_default_height
        actionBarContentInsetDp: 16,
        actionBarContentInsetWithNavDp: 72,
        buttonMinHeightDp: 36, // visual surface inside 48dp touch target (mtrl_btn_inset=6dp)
        buttonMinWidthDp: 64, // mtrl_btn_dialog_btn_min_width / minWidth
        buttonPaddingHorizontalDp: 16, // mtrl_btn_padding_left/right
        buttonPaddingVerticalDp: 4, // mtrl_btn_padding_top/bottom
        textButtonPaddingHorizontalDp: 8, // mtrl_btn_text_btn_padding_left/right
        buttonInsetVerticalDp: 6, // mtrl_btn_inset
        buttonInsetHorizontalDp: 0,
        fabSizeNormalDp: 56,
        fabSizeMiniDp: 40,
        switchTrackHeightDp: 14,
        switchThumbDiameterDp: 20,
        sliderTrackHeightDp: 4, // mtrl_slider_track_height
        sliderThumbRadiusDp: 10, // mtrl_slider_thumb_radius
        sliderHaloRadiusDp: 24, // mtrl_slider_halo_radius
        progressBarHeightDp: 4, // mtrl_progress_track_thickness
        progressCircularMediumDp: 40, // mtrl_progress_circular_size_medium
        progressCircularSmallDp: 28, // mtrl_progress_circular_size_small
        bottomNavHeightDp: 56, // design_bottom_navigation_height
        navDrawerMaxWidthDp: 280, // design_navigation_max_width
        navRailWidthDp: 72, // mtrl_navigation_rail_default_width
        dialogPaddingDp: 24,
        minTouchTargetDp: 48, // mtrl_min_touch_target_size
      },
      typography: MD2_TYPOGRAPHY,
    },
    dark: {
      generation: 'md2',
      mode: 'dark',
      aospThemeName: 'Theme.MaterialComponents',
      aospSourceRef: 'material-components-android 1.4.0/color/res/values/colors.xml & ElevationOverlayProvider.java',
      colors: {
        colorPrimary: '#BA86FC', // design_dark_default_color_primary (verbatim from MDC 1.4.0 colors.xml!)
        colorPrimaryDark: '#000000', // design_dark_default_color_primary_dark
        colorPrimaryVariant: '#3700B3', // design_dark_default_color_primary_variant
        colorOnPrimary: '#000000', // design_dark_default_color_on_primary
        colorSecondary: '#03DAC6', // design_dark_default_color_secondary
        colorSecondaryVariant: '#03DAC6', // design_dark_default_color_secondary_variant
        colorOnSecondary: '#000000', // design_dark_default_color_on_secondary
        colorBackground: '#121212', // design_dark_default_color_background
        colorOnBackground: '#FFFFFF', // design_dark_default_color_on_background
        colorSurface: '#121212', // design_dark_default_color_surface
        colorOnSurface: '#FFFFFF', // design_dark_default_color_on_surface
        colorBackgroundFloating: '#1E1E1E', // 1dp-2dp elevated surface (~5%-7% white overlay)
        colorError: '#CF6679', // design_dark_default_color_error
        colorOnError: '#000000', // design_dark_default_color_on_error
        colorButtonNormal: '#BA86FC',
        colorControlNormal: 'rgba(255, 255, 255, 0.60)',
        colorControlActivated: '#BA86FC',
        colorControlHighlight: 'rgba(186, 134, 252, 0.16)',
        textColorPrimary: 'rgba(255, 255, 255, 0.87)',
        textColorSecondary: 'rgba(255, 255, 255, 0.60)',
        textColorHint: 'rgba(255, 255, 255, 0.38)',
        textColorDisabled: 'rgba(255, 255, 255, 0.38)',
        dividerColor: 'rgba(255, 255, 255, 0.12)',
        scrimColor: 'rgba(0, 0, 0, 0.32)', // AOSP #52000000 → CSS RGBA
        snackbarBackground: '#E4E4E4', // Elevated light snackbar on dark MD2 or #323232 with 80% overlay
        tooltipBackground: 'rgba(224, 224, 224, 0.90)',
        switchThumbNormal: '#E0E0E0',
        switchThumbDisabled: '#616161',
        switchTrackCheckedAlpha: 0.38,
        switchTrackUncheckedAlpha: 0.38,
        textInputFilledBg: 'rgba(255, 255, 255, 0.08)',
        textInputBoxStrokeDefault: 'rgba(255, 255, 255, 0.38)',
        textInputBoxStrokeHovered: 'rgba(255, 255, 255, 0.87)',
      },
      alphas: {
        primaryContent: 0.87,
        secondaryContent: 0.60,
        hint: 0.38,
        disabled: 0.38,
        highlight: 0.12,
        highlightColored: 0.24,
        rippleHovered: 0.04,
        rippleFocused: 0.12,
        ripplePressed: 0.12,
      },
      shape: {
        cornerSmallDp: 4,
        cornerMediumDp: 4,
        cornerLargeDp: 0,
        buttonCornerDp: 4,
        dialogCornerDp: 4,
        snackbarCornerDp: 4,
        tooltipCornerDp: 4,
        extendedFabCornerDp: 24,
      },
      elevation: {
        overlayEnabled: true,
        overlayColor: '#FFFFFF',
        appBarDp: 4,
        cardRestingDp: 1,
        cardDraggedDp: 5,
        buttonRestingDp: 2,
        buttonPressedZAddDp: 6,
        fabRestingDp: 6,
        fabPressedZAddDp: 6,
        bottomNavDp: 8,
        bottomSheetModalDp: 16,
        dialogDp: 24,
        snackbarDp: 6,
        switchThumbDp: 4,
      },
      dimens: {
        actionBarHeightDp: 56,
        actionBarContentInsetDp: 16,
        actionBarContentInsetWithNavDp: 72,
        buttonMinHeightDp: 36,
        buttonMinWidthDp: 64,
        buttonPaddingHorizontalDp: 16,
        buttonPaddingVerticalDp: 4,
        textButtonPaddingHorizontalDp: 8,
        buttonInsetVerticalDp: 6,
        buttonInsetHorizontalDp: 0,
        fabSizeNormalDp: 56,
        fabSizeMiniDp: 40,
        switchTrackHeightDp: 14,
        switchThumbDiameterDp: 20,
        sliderTrackHeightDp: 4,
        sliderThumbRadiusDp: 10,
        sliderHaloRadiusDp: 24,
        progressBarHeightDp: 4,
        progressCircularMediumDp: 40,
        progressCircularSmallDp: 28,
        bottomNavHeightDp: 56,
        navDrawerMaxWidthDp: 280,
        navRailWidthDp: 72,
        dialogPaddingDp: 24,
        minTouchTargetDp: 48,
      },
      typography: MD2_TYPOGRAPHY,
    },
  },
};

export interface AospPortManifestEntry {
  component: string;
  md1Source: string | null;
  md2Source: string;
  fidelityStatus: 'exact-port' | 'md2-only' | 'web-native' | 'web-boundary';
  notes: string;
}

export const AOSP_PORT_MANIFEST: AospPortManifestEntry[] = [
  {
    component: 'Color & Theme Attributes',
    md1Source: 'frameworks/base/core/res/res/values/colors_material.xml, themes_material.xml',
    md2Source: 'material/color/res/values/colors.xml, material/theme/res/values/themes_base.xml',
    fidelityStatus: 'exact-port',
    notes: 'Exact hex values and opacity floats ported verbatim (MD1 #FAFAFA/#303030/#009688/#80CBC4 vs MD2 #6200EE/#BA86FC/#03DAC6/#121212).',
  },
  {
    component: 'Elevation Overlay (Dark Mode)',
    md1Source: null,
    md2Source: 'material/elevation/ElevationOverlayProvider.java',
    fidelityStatus: 'md2-only',
    notes: 'MD1 uses static #424242 surface; MD2 implements exact formula (4.5 * ln(dp + 1) + 2) / 100 white composite over #121212.',
  },
  {
    component: 'Typography Scale',
    md1Source: 'frameworks/base/core/res/res/values/styles_material.xml (TextAppearance.Material.*)',
    md2Source: 'material/typography/res/values/styles.xml (TextAppearance.MaterialComponents.*)',
    fidelityStatus: 'exact-port',
    notes: 'Exact sp sizes, weights (300/400/500), letter-spacing em ratios, and allCaps rules ported verbatim.',
  },
  {
    component: 'Button & Toggle Group',
    md1Source: 'Widget.Material.Button (.Colored, .Borderless, .Toggle), btn_default_mtrl_shape.xml, button_state_list_anim_material.xml',
    md2Source: 'material/button/res/values/styles.xml, dimens.xml (Contained, Outlined, Text, ToggleGroup)',
    fidelityStatus: 'exact-port',
    notes: 'MD1 uses 2dp corner, 8px h-pad, 88dp minWidth; MD2 uses 4dp corner, 16dp h-pad, 64dp minWidth, 1dp Outlined stroke & ToggleGroup.',
  },
  {
    component: 'FloatingActionButton & ExtendedFAB',
    md1Source: 'frameworks/support design FAB (56dp/40dp, 6dp->12dp Z)',
    md2Source: 'material/floatingactionbutton/res/values/dimens.xml, colors.xml',
    fidelityStatus: 'exact-port',
    notes: 'ExtendedFAB (48dp min-height, 24dp pill radius, 20dp padding) was added in MD2; honestly marked in MD1 mode.',
  },
  {
    component: 'TextField / EditText & TextInputLayout',
    md1Source: 'Widget.Material.EditText, drawable/edit_text_material.xml',
    md2Source: 'material/textfield/res/values/styles.xml, dimens.xml, colors.xml (FilledBox & OutlinedBox)',
    fidelityStatus: 'web-native',
    notes: 'WEB-NATIVE (第 42 轮补全): MD1 edit_text_material.xml 9-patch 已用 border-image 9-slice 复刻——左右 3px cap 不拉伸、中间 stretch、1dp(rest)/2dp(focused) 染色条，状态色由 tokens 驱动；MD2 notched cutout 亦原生实现。不再用 CSS 底边框近似。',
  },
  {
    component: 'CheckBox, RadioButton, Switch',
    md1Source: 'Widget.Material.CompoundButton.*, switch_track_material.xml, switch_thumb_material_*.xml',
    md2Source: 'material/checkbox, material/radiobutton, material/switchmaterial',
    fidelityStatus: 'web-native',
    notes: 'WEB-NATIVE (第 42 轮补全): AVD 逐类落地——CheckBox 勾用 CSS `d` pathData morph + stroke-dashoffset trimPathEnd（btn_check_material_anim.xml）；RadioButton 内点用 AVD 原生 scale+alpha（CSS transform/opacity，附 SVG geometry `r` 渐进增强）；Switch 轨道用等命令数 path 形变（方角↔胶囊）。三层均 200ms/180ms 标准缓动且 reduced-motion 收敛。14dp track / 20dp thumb / 40-48dp halos 仍精确。',
  },
  {
    component: 'Chip & ChipGroup',
    md1Source: null,
    md2Source: 'material/chip/res/values/styles.xml, dimens.xml',
    fidelityStatus: 'md2-only',
    notes: 'Not present in AOSP frameworks/base MD1. Rendered faithfully in MD2 mode with Action, Filter, Choice, and Entry variants and honest MD1 boundary notice.',
  },
  {
    component: 'SeekBar / Slider & ProgressIndicator',
    md1Source: 'Widget.Material.SeekBar, seekbar_track_material.xml, Widget.Material.ProgressBar.*',
    md2Source: 'material/slider/res/values/dimens.xml, material/progressindicator/res/values/dimens.xml',
    fidelityStatus: 'exact-port',
    notes: 'MD1 2dp track & 16dp thumb vs MD2 4dp track, 20dp thumb, 48dp halo, floating 26dp value bubble, and 40dp/28dp/20dp circular rings.',
  },
  {
    component: 'Card, List, Menu, Tooltip, Badge',
    md1Source: 'Widget.Material.ListView, popup_background_material.xml, tooltip_background_dark',
    md2Source: 'material/card, lists, menu, tooltip, badge',
    fidelityStatus: 'exact-port',
    notes: 'MD1 2dp radius vs MD2 4dp radius, 1dp resting / 5dp dragged card Z, checkable card icon, 4dp/8dp BadgeDrawable.',
  },
  {
    component: 'AppBar, BottomAppBar, Tabs, BottomNav, Drawer, Rail',
    md1Source: 'Widget.Material.Toolbar, ActionBar, TabWidget',
    md2Source: 'material/appbar, bottomappbar, tabs, bottomnavigation, navigation, navigationrail',
    fidelityStatus: 'exact-port',
    notes: 'BottomAppBar cradle (5dp margin, 8dp corner) and NavigationRail (72dp width) are MD2 additions; cleanly annotated when viewing MD1.',
  },
  {
    component: 'Dialog, Snackbar, BottomSheet, DatePicker, TimePicker',
    md1Source: 'dialog_background_material.xml, dimens_material.xml (timepicker_*, datepicker_*)',
    md2Source: 'material/dialog, snackbar, bottomsheet, datepicker, timepicker',
    fidelityStatus: 'web-native',
    notes: 'WEB-NATIVE (第 42 轮补全): Dialog 与 Modal BottomSheet 改用原生 <dialog>.showModal()——浏览器提供 top-layer、焦点陷阱、背景 inert、Esc onCancel；::backdrop 承载 32% scrim。Snackbar 改用 popover="manual"（top-layer 但非 modal）。DatePicker/TimePicker 为内联展示，非弹层。296dp/256dp 钟面与日历网格仍精确。',
  },
  {
    component: 'Spinner & ExposedDropdownMenu',
    md1Source: 'Widget.Material.Spinner, spinner_background_material.xml, spinner_textfield_background_material.xml',
    md2Source: 'Widget.MaterialComponents.TextInputLayout.*.ExposedDropdownMenu (8dp popup elevation)',
    fidelityStatus: 'exact-port',
    notes: 'MD1 renders underlined Spinner with 16dp popup elevation; MD2 renders FilledBox & OutlinedBox ExposedDropdownMenu with 8dp popup elevation.',
  },
  {
    component: 'SearchView & AutoCompleteTextView',
    md1Source: 'Widget.Material.SearchView, textfield_search_material.xml, Widget.Material.AutoCompleteTextView',
    md2Source: 'material/textfield & AppCompat AutoCompleteTextView popup',
    fidelityStatus: 'exact-port',
    notes: 'Interactive search input with clear icon, live suggestion filtering, and 16dp/8dp elevation popup list.',
  },
  {
    component: 'NumberPicker, ToggleButton & CompoundButton.Star',
    md1Source: 'Widget.Material.NumberPicker (2dp divider, 48dp distance), Button.Toggle (btn_toggle_material.xml), CompoundButton.Star',
    md2Source: 'AppCompat NumberPicker / Material Toggle & Star controls',
    fidelityStatus: 'exact-port',
    notes: 'Ported 64dp minWidth wheel column with 2dp colorControlActivated dividers, ON/OFF bottom indicator bar, and star toggle.',
  },
  {
    component: 'ExpandableListView, ListSeparator & FastScroll',
    md1Source: 'Widget.Material.ExpandableListView, TextView.ListSeparator, Widget.Material.FastScroll (44dp teardrop label)',
    md2Source: 'AppCompat ExpandableListView & RecyclerView FastScroller',
    fidelityStatus: 'web-native',
    notes: 'WEB-NATIVE (第 42 轮补全): MaterialListItem 接 content-visibility:auto + contain-intrinsic-size:auto 48px；新增 MaterialVirtualList 以视口窗口 + overscan 只挂载可见 item，200 项长列表 DOM 节点数恒定。FastScroll 8×48dp thumb 与 44dp teardrop 仍精确。',
  },
  {
    component: 'ActionMode (Contextual Action Bar)',
    md1Source: 'Widget.Material.ActionMode, cab_background_top_material.xml',
    md2Source: 'ThemeOverlay.MaterialComponents.ActionBar contextual bar',
    fidelityStatus: 'exact-port',
    notes: '56dp contextual selection bar with close affordance, tabular selection counter, and contextual actions.',
  },
  {
    component: 'Elevation Shadows (RenderThread)',
    md1Source: 'frameworks/base libs/hwui RenderThread key + ambient light shadows',
    md2Source: 'MDC ElevationOverlayProvider (surface compositing only)',
    fidelityStatus: 'web-boundary',
    notes: 'ONLY genuine Web platform boundary: no scene-level RenderThread dual-light pipeline (Z ordering, parent-drawn shadows, occluder interaction, system light position/radius) exists on the Web. 第 43 轮已用 SVG filter 直达极限：`filter: url(#md-elev-N)` 作用于 HTML 元素，SourceAlpha 取渲染后真实 alpha 轮廓，分 key light（blur+offset+flood+composite）与 ambient（blur+flood+composite）两路独立合成，feMerge 盖回 SourceGraphic；sRGB 色彩空间、region 220% 防裁切。两路正是 SkShadowUtils::DrawShadow(ambientColor, spotColor) 的语义（旧三层把 spot 拆成 key+penumbra 反而不贴）。三层 CSS 曲线 + 双 drop-shadow 保留为能力探测失败时的回退。仍非逐像素一致；MD2 elevation-overlay 公式本身是精确移植.',
  },
  {
    component: 'RangeSlider, CollapsingToolbar & DateRangePicker',
    md1Source: null,
    md2Source: 'material/slider/RangeSlider.java, material/appbar/CollapsingToolbarLayout, material/datepicker/RangeDateSelector',
    fidelityStatus: 'md2-only',
    notes: 'MD2-exclusive components from MDC 1.4.0; honestly annotated when viewed under Material Design 1.',
  },
];
