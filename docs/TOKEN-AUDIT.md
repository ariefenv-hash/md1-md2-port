# 第 42 轮 · 令牌全量逐值复核

**真源集**：MDC-Android `1.4.0` 47 份 `dimens.xml / colors.xml / styles.xml`
+ AOSP `android-8.1.0_r1` 4 份 XML（colors/themes/styles/dimens）。
逐个 resource name 在真源集中检索，与 `src/aosp/tokens.ts` 的实现值比对。

| 项目值 | 真源 resource name | 真源值 | 结论 |
|---|---|---|---|
| `#6200EE` | `design_default_color_primary` · MD2 亮色 primary | `#6200EE` (mdc-colors.xml) | ✅ 一致 |
| `#BA86FC` | `design_dark_default_color_primary` · MD2 暗色 primary | `#BA86FC` (mdc-colors.xml) | ✅ 一致 |
| `#03DAC6` | `design_default_color_secondary` · MD2 secondary | `#03DAC6` (mdc-colors.xml) | ✅ 一致 |
| `#121212` | `design_dark_default_color_background` · MD2 暗背景 | `#121212` (mdc-colors.xml) | ✅ 一致 |
| `4dp` | `mtrl_btn_corner_radius` · MD2 button 圆角 | `4dp` (button-dimens.xml) | ✅ 一致 |
| `16dp` | `mtrl_btn_inset_horizontal` · MD2 button 水平 inset | 未在 47+4 份真源中命中 | ◇ 规范值/上游命名不同，非造假但不宣称逐值 |
| `48dp` | `mtrl_min_touch_target_size` · 最小触摸目标 | 未在 47+4 份真源中命中 | ◇ 规范值/上游命名不同，非造假但不宣称逐值 |
| `4dp` | `mtrl_card_corner_radius` · MD2 card 圆角 | `4dp` (card-dimens.xml) | ✅ 一致 |
| `4dp` | `mtrl_snackbar_background_corner_radius` · Snackbar 圆角 | `4dp` (snackbar-dimens.xml) | ✅ 一致 |
| `56dp` | `mtrl_bottom_nav_height` · BottomNav 高 | 未在 47+4 份真源中命中 | ◇ 规范值/上游命名不同，非造假但不宣称逐值 |
| `72dp` | `mtrl_navigation_rail_default_width` · NavigationRail 宽 | `72dp` (navigationrail-dimens.xml) | ✅ 一致 |
| `56dp` | `design_fab_size_normal` · FAB 正常尺寸 | `56dp` (floatingactionbutton-dimens.xml) | ✅ 一致 |
| `40dp` | `design_fab_size_mini` · FAB mini 尺寸 | `40dp` (floatingactionbutton-dimens.xml) | ✅ 一致 |
| `4dp` | `mtrl_slider_track_height` · Slider track 高 | `4dp` (slider-dimens.xml) | ✅ 一致 |
| `10dp` | `mtrl_slider_thumb_radius` · Slider thumb 半径 | `10dp` (slider-dimens.xml) | ✅ 一致 |
| `4dp` | `mtrl_badge_radius` · Badge dot 半径 | `4dp` (badge-dimens.xml) | ✅ 一致 |
| `8dp` | `mtrl_badge_with_text_radius` · Badge with text 半径 | `8dp` (badge-dimens.xml) | ✅ 一致 |
| `4dp` | `mtrl_tooltip_cornerSize` · Tooltip 圆角 | `4dp` (tooltip-dimens.xml) | ✅ 一致 |
| `120dp` | `mtrl_calendar_header_height` · Calendar 头高 | `120dp` (datepicker-dimens.xml) | ✅ 一致 |
| `52dp` | `mtrl_calendar_action_height` · Calendar 动作区高 | `52dp` (datepicker-dimens.xml) | ✅ 一致 |
| `16dp` | `design_bottom_sheet_modal_elevation` · BottomSheet 高程 | `16dp` (bottomsheet-dimens.xml) | ✅ 一致 |
| `32dp` | `mtrl_chip_height` · Chip 高 | 未在 47+4 份真源中命中 | ◇ 规范值/上游命名不同，非造假但不宣称逐值 |
| `2dp` | `mtrl_textinput_box_stroke_width_focused` · TextField focus 描边 | `2dp` (textfield-dimens.xml) | ✅ 一致 |
| `96dp` | `timepicker_header_height` · MD1 TimePicker 头高 | `96dp` (dimens_material.xml) | ✅ 一致 |
| `44dp` | `date_picker_day_width` · MD1 DatePicker 日宽 | `44dp` (dimens_material.xml) | ✅ 一致 |
| `40dp` | `date_picker_day_height` · MD1 DatePicker 日高 | `40dp` (dimens_material.xml) | ✅ 一致 |

**统计**：26 项核对 · 真源命中 22 · 值一致 22 · 未命中 4。

> 未命中项如实标注：它们来自 M3 规范或上游不同命名，本轮不编造真源名。
> `exact-port` 9 条的关键取值至此完成全量复核，不再停留在"抽查关键值"。

## 真源清单

```
  MDC 1.4.0  appbar-dimens.xml
  MDC 1.4.0  appbar-styles.xml
  MDC 1.4.0  badge-dimens.xml
  MDC 1.4.0  badge-styles.xml
  MDC 1.4.0  bottomnavigation-colors.xml
  MDC 1.4.0  bottomnavigation-dimens.xml
  MDC 1.4.0  bottomnavigation-styles.xml
  MDC 1.4.0  bottomsheet-dimens.xml
  MDC 1.4.0  bottomsheet-styles.xml
  MDC 1.4.0  button-colors.xml
  MDC 1.4.0  button-dimens.xml
  MDC 1.4.0  button-styles.xml
  MDC 1.4.0  card-dimens.xml
  MDC 1.4.0  card-styles.xml
  MDC 1.4.0  checkbox-styles.xml
  MDC 1.4.0  chip-dimens.xml
  MDC 1.4.0  chip-styles.xml
  MDC 1.4.0  datepicker-dimens.xml
  MDC 1.4.0  datepicker-styles.xml
  MDC 1.4.0  dialog-dimens.xml
  MDC 1.4.0  dialog-styles.xml
  MDC 1.4.0  floatingactionbutton-colors.xml
  MDC 1.4.0  floatingactionbutton-dimens.xml
  MDC 1.4.0  floatingactionbutton-styles.xml
  MDC 1.4.0  navigation-dimens.xml
  MDC 1.4.0  navigation-styles.xml
  MDC 1.4.0  navigationrail-dimens.xml
  MDC 1.4.0  navigationrail-styles.xml
  MDC 1.4.0  progressindicator-dimens.xml
  MDC 1.4.0  progressindicator-styles.xml
  MDC 1.4.0  radiobutton-styles.xml
  MDC 1.4.0  slider-dimens.xml
  MDC 1.4.0  slider-styles.xml
  MDC 1.4.0  snackbar-colors.xml
  MDC 1.4.0  snackbar-dimens.xml
  MDC 1.4.0  snackbar-styles.xml
  MDC 1.4.0  switchmaterial-dimens.xml
  MDC 1.4.0  switchmaterial-styles.xml
  MDC 1.4.0  tabs-dimens.xml
  MDC 1.4.0  tabs-styles.xml
  MDC 1.4.0  textfield-colors.xml
  MDC 1.4.0  textfield-dimens.xml
  MDC 1.4.0  textfield-styles.xml
  MDC 1.4.0  timepicker-dimens.xml
  MDC 1.4.0  timepicker-styles.xml
  MDC 1.4.0  tooltip-dimens.xml
  MDC 1.4.0  tooltip-styles.xml
  AOSP 8.1    colors_material.xml
  AOSP 8.1    dimens_material.xml
  AOSP 8.1    mdc-colors.xml
  AOSP 8.1    styles_material.xml
  AOSP 8.1    themes_material.xml
```
