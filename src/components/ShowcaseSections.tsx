import React, { useState } from 'react';
import { getMaterialShadowStyle } from '../aosp/shadowFilter';
import {
  Bell,
  Bookmark,
  Compass,
  Download,
  Edit3,
  Heart,
  Home,
  Inbox,
  Mail,
  Plus,
  Search,
  Send,
  Settings,
  Share2,
  User,
} from 'lucide-react';
import { useMaterialTheme } from '../aosp/MaterialThemeContext';
import {
  AOSP_PORT_MANIFEST,
  calculateMd2ElevationOverlayAlpha,
  getMaterialShadowCss,
} from '../aosp/tokens';
import { MaterialButton, MaterialButtonToggleGroup } from './material/MaterialButton';
import {
  MaterialBadge,
  MaterialCard,
  MaterialListItem,
  MaterialMenu,
  MaterialTooltip,
  MaterialVirtualList,
} from './material/MaterialCardsAndLists';
import { MaterialFAB } from './material/MaterialFAB';
import {
  MaterialBottomSheet,
  MaterialDatePicker,
  MaterialDialog,
  MaterialSnackbar,
  MaterialTimePicker,
} from './material/MaterialFeedbackAndPickers';
import {
  MaterialAppBar,
  MaterialBottomAppBar,
  MaterialBottomNavigation,
  MaterialNavigationDrawer,
  MaterialNavigationRail,
  MaterialTabLayout,
} from './material/MaterialNavigation';
import {
  MaterialCheckBox,
  MaterialChip,
  MaterialRadioButton,
  MaterialSwitch,
} from './material/MaterialSelectionControls';
import {
  MaterialProgressIndicator,
  MaterialRatingBar,
  MaterialSlider,
} from './material/MaterialSliderAndProgress';
import { MaterialTextField } from './material/MaterialTextField';
import { MaterialDropdown, MaterialSearchView } from './material/MaterialDropdownAndSearch';
import {
  MaterialExpandableList,
  MaterialFastScrollList,
  MaterialNumberPicker,
  MaterialToggleAndStar,
} from './material/MaterialPickersAndListsExtended';
import {
  MaterialChoiceDialog,
  MaterialCollapsingToolbarDemo,
  MaterialContextualActionBar,
  MaterialDateRangePicker,
  MaterialRangeSlider,
} from './material/MaterialAdvancedMD2';

const SectionHeading: React.FC<{
  id: string;
  title: string;
  aospRef: string;
  boundaryNote?: string;
}> = ({ id, title, aospRef, boundaryNote }) => {
  const { tokens } = useMaterialTheme();
  return (
    <div id={id} className="scroll-mt-24 mb-5 pb-3" style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 min-w-0">
        <h2
          style={{
            fontSize: '20px',
            fontWeight: 500,
            color: tokens.colors.textColorPrimary,
          }}
        >
          {title}
        </h2>
        <span
          className="font-mono min-w-0 break-all"
          style={{ fontSize: '12px', color: tokens.colors.textColorSecondary }}
        >
          {aospRef}
        </span>
      </div>
      {boundaryNote && (
        <p
          className="mt-1.5"
          style={{ fontSize: '13px', color: tokens.colors.textColorSecondary }}
        >
          {boundaryNote}
        </p>
      )}
    </div>
  );
};

const BoundaryCallout: React.FC<{ message: string }> = ({ message }) => {
  const { tokens, getSurfaceAtElevation } = useMaterialTheme();
  return (
    <div
      className="px-3 py-2 text-xs font-mono"
      style={{
        backgroundColor: getSurfaceAtElevation(1),
        border: `1px solid ${tokens.colors.dividerColor}`,
        borderRadius: `${tokens.shape.cornerSmallDp}px`,
        color: tokens.colors.textColorSecondary,
      }}
    >
      {message}
    </div>
  );
};

export const ShowcaseSections: React.FC = () => {
  const { generation, mode, tokens, getSurfaceAtElevation } = useMaterialTheme();
  const isMd1 = generation === 'md1';

  // Interactive component states
  const [toggleGroupIds, setToggleGroupIds] = useState<string[]>(['center']);
  const [cb1, setCb1] = useState(true);
  const [cb2, setCb2] = useState(false);
  const [radioVal, setRadioVal] = useState<'a' | 'b' | 'c'>('a');
  const [sw1, setSw1] = useState(true);
  const [sw2, setSw2] = useState(false);

  const [chips, setChips] = useState(['Material', 'AOSP', 'XML Port']);
  const [filterChips, setFilterChips] = useState<string[]>(['Elevation', 'Ripple']);

  const [textStandard, setTextStandard] = useState('Theme.Material');
  const [textFilled, setTextFilled] = useState('Widget.MaterialComponents');
  const [textOutlined, setTextOutlined] = useState('');
  const [textError, setTextError] = useState('Invalid resource');

  const [sliderVal, setSliderVal] = useState(64);
  const [discreteVal, setDiscreteVal] = useState(40);
  const [rating, setRating] = useState(4);

  const [checkedCard, setCheckedCard] = useState(true);
  const [selectedListIdx, setSelectedListIdx] = useState(0);
  const [lastMenuAction, setLastMenuAction] = useState<string>('None');

  const [activeTab, setActiveTab] = useState('overview');
  const [bottomNavId, setBottomNavId] = useState('inbox');
  const [drawerItemId, setDrawerItemId] = useState('inbox');
  const [railItemId, setRailItemId] = useState('home');

  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMsg, setSnackbarMsg] = useState('AOSP resource tokens synchronized.');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [selectedDay, setSelectedDay] = useState(14);
  const [hour, setHour] = useState(10);
  const [minute, setMinute] = useState(30);
  const [isPm, setIsPm] = useState(false);

  // Expanded component states
  const [dropdownFilled, setDropdownFilled] = useState('Theme.MaterialComponents');
  const [dropdownOutlined, setDropdownOutlined] = useState('ElevationOverlayProvider');
  const [searchQuery, setSearchQuery] = useState('');
  const [rangeValues, setRangeValues] = useState<[number, number]>([25, 75]);
  const [toggleBtn, setToggleBtn] = useState(true);
  const [starChecked, setStarChecked] = useState(true);
  const [numberVal, setNumberVal] = useState(24);
  const [cabSelectedCount, setCabSelectedCount] = useState(3);
  const [choiceDialogMode, setChoiceDialogMode] = useState<'single' | 'multi' | null>(null);

  const elevationSteps = [0, 1, 2, 4, 6, 8, 12, 16, 24];

  const colorTokens = [
    { name: 'colorPrimary', value: tokens.colors.colorPrimary },
    { name: 'colorPrimaryDark', value: tokens.colors.colorPrimaryDark },
    { name: isMd1 ? 'colorAccent' : 'colorSecondary', value: tokens.colors.colorSecondary },
    { name: 'colorBackground', value: tokens.colors.colorBackground },
    { name: 'colorSurface', value: tokens.colors.colorSurface },
    { name: 'colorError', value: tokens.colors.colorError },
    { name: 'colorButtonNormal', value: tokens.colors.colorButtonNormal },
    { name: 'colorControlNormal', value: tokens.colors.colorControlNormal },
  ];

  const typeEntries = Object.values(tokens.typography);

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 space-y-12">
      {/* Source Package Download Strip */}
      <MaterialCard outlined className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div style={{ fontSize: '16px', fontWeight: 500, color: tokens.colors.textColorPrimary }}>
            AOSP Material Design 1 &amp; 2 组件库源码包 (aosp-material-port.zip)
          </div>
          <div className="font-mono text-xs mt-0.5 truncate" style={{ color: tokens.colors.textColorSecondary }}>
            包含完整 src/aosp/ tokens、src/components/material/ 全量移植组件与配置文件
          </div>
        </div>
        <a
          href={`${import.meta.env.BASE_URL}aosp-material-port.zip`}
          download="aosp-material-port.zip"
          style={{
            backgroundColor: isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary,
            color: isMd1 ? tokens.colors.colorOnSecondary : tokens.colors.colorOnPrimary,
            borderRadius: `${tokens.shape.buttonCornerDp}px`,
            fontSize: `${tokens.typography.button.fontSizePx}px`,
            fontWeight: tokens.typography.button.fontWeight,
            letterSpacing: `${tokens.typography.button.letterSpacingEm}em`,
            textTransform: 'uppercase',
            ...getMaterialShadowStyle(tokens.elevation.buttonRestingDp),
            minHeight: '36px',
            padding: `6px ${tokens.dimens.buttonPaddingHorizontalDp}px`,
          }}
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 no-underline hover:opacity-90 transition-opacity"
        >
          <Download size={16} />
          <span>下载 ZIP 源码包</span>
        </a>
      </MaterialCard>

      {/* 1. TOKENS: COLOR, ELEVATION & TYPOGRAPHY */}
      <section>
        <SectionHeading
          id="tokens"
          title="01. Design Tokens: Color, Elevation Overlay & Typography"
          aospRef={tokens.aospSourceRef}
          boundaryNote={`Active Theme: ${tokens.aospThemeName} · Corner Small: ${tokens.shape.cornerSmallDp}dp · Corner Medium: ${tokens.shape.cornerMediumDp}dp`}
        />

        {/* Color Swatches */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-8">
          {colorTokens.map((tok) => (
            <MaterialCard key={tok.name} outlined className="p-2.5 flex flex-col gap-2">
              <div
                className="w-full h-12"
                style={{
                  backgroundColor: tok.value,
                  borderRadius: `${tokens.shape.cornerSmallDp}px`,
                  border: `1px solid ${tokens.colors.dividerColor}`,
                }}
              />
              <div>
                <div
                  className="font-mono truncate"
                  style={{ fontSize: '11px', color: tokens.colors.textColorPrimary }}
                >
                  {tok.name}
                </div>
                <div
                  className="font-mono truncate tabular-nums"
                  style={{ fontSize: '11px', color: tokens.colors.textColorSecondary }}
                >
                  {tok.value}
                </div>
              </div>
            </MaterialCard>
          ))}
        </div>

        {/* Elevation & Dark Mode Overlay Scale */}
        <div className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
              Elevation Scale ({isMd1 ? 'Static Surface #FFFFFF / #424242 + Shadow' : 'Shadow + ElevationOverlayProvider.java'})
            </h3>
            <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
              {tokens.elevation.overlayEnabled
                ? 'MD2 Dark Overlay Formula: (4.5 * ln(dp + 1) + 2)%'
                : 'Overlay Disabled (Static Surface)'}
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
            {elevationSteps.map((dp) => {
              const resolvedHex = getSurfaceAtElevation(dp);
              const alphaPct = tokens.elevation.overlayEnabled
                ? (calculateMd2ElevationOverlayAlpha(dp) * 100).toFixed(1)
                : '0.0';
              return (
                <div
                  key={dp}
                  style={{
                    backgroundColor: resolvedHex,
                    borderRadius: `${tokens.shape.cornerMediumDp}px`,
                    ...getMaterialShadowStyle(dp),
                    border: dp === 0 ? `1px solid ${tokens.colors.dividerColor}` : 'none',
                  }}
                  className="p-3 flex flex-col justify-between min-h-[80px]"
                >
                  <span className="font-mono text-xs font-medium tabular-nums">{dp}dp</span>
                  <div>
                    <div className="font-mono text-[11px] tabular-nums" style={{ color: tokens.colors.textColorSecondary }}>
                      {resolvedHex}
                    </div>
                    <div className="font-mono text-[10px] tabular-nums" style={{ color: tokens.colors.textColorSecondary }}>
                      +{alphaPct}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Typography Scale Table */}
        <MaterialCard outlined className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
                <th className="py-2.5 px-4 text-xs font-mono font-medium" style={{ color: tokens.colors.textColorSecondary }}>
                  AOSP Style
                </th>
                <th className="py-2.5 px-4 text-xs font-mono font-medium" style={{ color: tokens.colors.textColorSecondary }}>
                  Size / Weight / Tracking
                </th>
                <th className="py-2.5 px-4 text-xs font-mono font-medium" style={{ color: tokens.colors.textColorSecondary }}>
                  Rendered Specimen
                </th>
              </tr>
            </thead>
            <tbody>
              {typeEntries.map((t) => (
                <tr key={t.aospName} style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
                  <td className="py-2.5 px-4 font-mono text-xs whitespace-nowrap" style={{ color: tokens.colors.textColorSecondary }}>
                    {t.aospName}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs whitespace-nowrap tabular-nums" style={{ color: tokens.colors.textColorSecondary }}>
                    {t.fontSizePx}sp · w{t.fontWeight} · {t.letterSpacingEm.toFixed(4)}em
                    {t.allCaps ? ' · ALL CAPS' : ''}
                  </td>
                  <td className="py-2.5 px-4 overflow-hidden">
                    <span
                      className="block truncate max-w-[460px]"
                      style={{
                        fontSize: `${Math.min(t.fontSizePx, 36)}px`,
                        fontWeight: t.fontWeight,
                        letterSpacing: `${t.letterSpacingEm}em`,
                        textTransform: t.allCaps ? 'uppercase' : 'none',
                        lineHeight: 1.25,
                      }}
                    >
                      Material {isMd1 ? 'Design 1' : 'Components 2'} ({t.fontSizePx}sp)
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </MaterialCard>
      </section>

      {/* 2. BUTTONS, FABS & SELECTION CONTROLS */}
      <section>
        <SectionHeading
          id="inputs"
          title="02. Buttons, FABs, Selection Controls & Chips"
          aospRef={
            isMd1
              ? 'styles_material.xml · btn_default_material.xml · switch_track_material.xml'
              : 'material/button · material/floatingactionbutton · material/chip · material/switchmaterial'
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Buttons & Toggle Group */}
          <MaterialCard className="p-5 space-y-5">
            <div>
              <h3 className="mb-3" style={{ fontSize: '16px', fontWeight: 500 }}>
                {isMd1 ? 'Widget.Material.Button*' : 'Widget.MaterialComponents.Button*'}
              </h3>
              <div className="flex flex-wrap items-center gap-3">
                <MaterialButton
                  variant="contained"
                  onClick={() => {
                    setSnackbarMsg(isMd1 ? 'Pressed Widget.Material.Button.Colored' : 'Pressed Contained Button');
                    setSnackbarOpen(true);
                  }}
                >
                  {isMd1 ? 'Colored' : 'Contained'}
                </MaterialButton>
                <MaterialButton
                  variant="default"
                  onClick={() => {
                    setSnackbarMsg(isMd1 ? 'Pressed Widget.Material.Button' : 'Pressed Unelevated Button');
                    setSnackbarOpen(true);
                  }}
                >
                  {isMd1 ? 'Default' : 'Unelevated'}
                </MaterialButton>
                <MaterialButton
                  variant="outlined"
                  icon={<Send size={16} />}
                  onClick={() => {
                    setSnackbarMsg('Pressed Outlined Button');
                    setSnackbarOpen(true);
                  }}
                >
                  Outlined
                </MaterialButton>
                <MaterialButton
                  variant="text"
                  onClick={() => {
                    setSnackbarMsg(isMd1 ? 'Pressed Borderless Button' : 'Pressed Text Button');
                    setSnackbarOpen(true);
                  }}
                >
                  {isMd1 ? 'Borderless' : 'Text'}
                </MaterialButton>
                <MaterialButton variant="contained" disabled>
                  Disabled
                </MaterialButton>
              </div>
              {isMd1 && (
                <div className="mt-3">
                  <BoundaryCallout message="MD1 Note: OutlinedButton was introduced in MDC (MD2); in MD1 it falls back cleanly to a bordered borderless button." />
                </div>
              )}
            </div>

            <div className="pt-3" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <h3 className="mb-3" style={{ fontSize: '14px', fontWeight: 500, color: tokens.colors.textColorSecondary }}>
                {isMd1 ? 'Button.Toggle 分段组（MD1 原生语义）' : 'MaterialButtonToggleGroup'}
              </h3>
              <MaterialButtonToggleGroup
                options={[
                  { id: 'left', label: 'Left' },
                  { id: 'center', label: 'Center' },
                  { id: 'right', label: 'Right' },
                ]}
                selectedIds={toggleGroupIds}
                onChange={setToggleGroupIds}
              />
            </div>

            <div className="pt-3" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <h3 className="mb-3" style={{ fontSize: '16px', fontWeight: 500 }}>
                Floating Action Buttons (56dp / 40dp / Extended)
              </h3>
              <div className="flex flex-wrap items-center gap-4">
                <MaterialFAB
                  icon={<Plus size={24} />}
                  onClick={() => {
                    setSnackbarMsg('Standard 56dp FAB clicked');
                    setSnackbarOpen(true);
                  }}
                />
                <MaterialFAB
                  size="mini"
                  icon={<Edit3 size={20} />}
                  onClick={() => {
                    setSnackbarMsg('Mini 40dp FAB clicked');
                    setSnackbarOpen(true);
                  }}
                />
                <MaterialFAB
                  size="extended"
                  icon={<Plus size={24} />}
                  label="Create"
                  onClick={() => {
                    setSnackbarMsg('Extended FAB clicked');
                    setSnackbarOpen(true);
                  }}
                />
              </div>
              {isMd1 && (
                <div className="mt-3">
                  <BoundaryCallout message="MD1 Note: ExtendedFloatingActionButton (48dp height, 24dp pill corner) was introduced in MDC 1.1 (MD2); AOSP MD1 only included 56dp & 40dp circular FABs." />
                </div>
              )}
            </div>
          </MaterialCard>

          {/* Selection Controls & Chips */}
          <MaterialCard className="p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <h3 className="mb-2" style={{ fontSize: '14px', fontWeight: 500 }}>CheckBox</h3>
                <div className="flex flex-col">
                  <MaterialCheckBox checked={cb1} onChange={setCb1} label="Enabled" />
                  <MaterialCheckBox checked={cb2} onChange={setCb2} label="Optional" />
                  <MaterialCheckBox checked={true} onChange={() => {}} label="Disabled" disabled />
                </div>
              </div>

              <div>
                <h3 className="mb-2" style={{ fontSize: '14px', fontWeight: 500 }}>RadioButton</h3>
                <div className="flex flex-col" role="radiogroup">
                  <MaterialRadioButton selected={radioVal === 'a'} onSelect={() => setRadioVal('a')} label="Option A" />
                  <MaterialRadioButton selected={radioVal === 'b'} onSelect={() => setRadioVal('b')} label="Option B" />
                  <MaterialRadioButton selected={radioVal === 'c'} onSelect={() => setRadioVal('c')} label="Disabled" disabled />
                </div>
              </div>

              <div>
                <h3 className="mb-2" style={{ fontSize: '14px', fontWeight: 500 }}>Switch</h3>
                <div className="flex flex-col gap-2">
                  <MaterialSwitch checked={sw1} onChange={setSw1} label="Active" />
                  <MaterialSwitch checked={sw2} onChange={setSw2} label="Inactive" />
                  <MaterialSwitch checked={true} onChange={() => {}} label="Disabled" disabled />
                </div>
              </div>
            </div>

            <div className="pt-4" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <div className="flex items-center justify-between mb-3">
                <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
                  Chips (Action, Filter, Entry)
                </h3>
                {chips.length < 3 && (
                  <button
                    type="button"
                    onClick={() => setChips(['Material', 'AOSP', 'XML Port'])}
                    className="text-xs underline cursor-pointer"
                    style={{ color: tokens.colors.colorSecondary }}
                  >
                    Restore Chips
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {['Elevation', 'Ripple', 'Shape'].map((f) => (
                  <MaterialChip
                    key={f}
                    variant="filter"
                    label={f}
                    selected={filterChips.includes(f)}
                    onClick={() =>
                      setFilterChips((prev) =>
                        prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
                      )
                    }
                  />
                ))}
                {chips.map((c) => (
                  <MaterialChip
                    key={c}
                    variant="entry"
                    label={c}
                    icon={<User size={15} />}
                    onDelete={() => setChips((prev) => prev.filter((x) => x !== c))}
                  />
                ))}
              </div>
              {isMd1 && (
                <BoundaryCallout message="MD1 Boundary: Chip & ChipGroup do not exist in AOSP 8.1 frameworks/base; introduced in MDC 1.0 (MD2)." />
              )}
            </div>
          </MaterialCard>
        </div>
      </section>

      {/* 3. TEXT FIELDS, SLIDERS & PROGRESS */}
      <section>
        <SectionHeading
          id="fields"
          title="03. Text Fields, Sliders, Progress Indicators & RatingBar"
          aospRef={
            isMd1
              ? 'edit_text_material.xml · seekbar_track_material.xml · progress_horizontal_material.xml'
              : 'material/textfield · material/slider · material/progressindicator'
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MaterialCard className="p-5 space-y-5">
            <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
              {isMd1 ? 'Widget.Material.EditText (Underline)' : 'TextInputLayout (FilledBox & OutlinedBox)'}
            </h3>
            {isMd1 && (
              <BoundaryCallout message="MD1 Boundary: FilledBox & OutlinedBox were added in MDC 1.0 (MD2). In MD1 mode, all text fields render as authentic underlined EditText." />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <MaterialTextField
                label="Standard / Filled"
                variant="filled"
                value={textFilled}
                onChange={setTextFilled}
                helperText="Helper caption text"
                leadingIcon={<Search size={18} />}
              />
              <MaterialTextField
                label="Outlined Label"
                variant="outlined"
                value={textOutlined}
                onChange={setTextOutlined}
                placeholder="Type value..."
                maxLength={24}
              />
              <MaterialTextField
                label="Underlined EditText"
                variant="standard"
                value={textStandard}
                onChange={setTextStandard}
                helperText="10dp top / 7dp bottom inset"
              />
              <MaterialTextField
                label="Error State"
                variant="outlined"
                value={textError}
                onChange={setTextError}
                errorText="Exceeds schema constraint"
              />
            </div>
          </MaterialCard>

          <MaterialCard className="p-5 space-y-6">
            <div>
              <h3 className="mb-3" style={{ fontSize: '16px', fontWeight: 500 }}>
                {isMd1 ? 'SeekBar & SeekBar.Discrete' : 'Slider (Continuous & Discrete)'}
              </h3>
              <div className="space-y-2">
                <MaterialSlider
                  label="Continuous Value"
                  value={sliderVal}
                  onChange={setSliderVal}
                />
                <MaterialSlider
                  label="Discrete Steps (step=20)"
                  value={discreteVal}
                  step={20}
                  discrete
                  onChange={setDiscreteVal}
                />
              </div>
            </div>

            <div className="pt-4 space-y-4" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
                {isMd1 ? 'ProgressBar & RatingBar' : 'Linear & Circular ProgressIndicators'}
              </h3>
              <div className="space-y-3">
                <MaterialProgressIndicator type="linear" value={sliderVal} rounded={!isMd1} />
                <MaterialProgressIndicator type="linear" rounded={!isMd1} />
              </div>
              <div className="flex flex-wrap items-center gap-5 pt-2">
                <MaterialProgressIndicator type="circular" size="large" />
                <MaterialProgressIndicator type="circular" size="medium" />
                <MaterialProgressIndicator type="circular" size="small" />
                <MaterialProgressIndicator type="circular" size="extra_small" />
                <MaterialProgressIndicator type="circular" value={sliderVal} rounded={!isMd1} />
                <div className="ml-auto">
                  <MaterialRatingBar rating={rating} onChange={setRating} />
                </div>
              </div>
            </div>

            <div className="pt-4" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <MaterialRangeSlider
                label={isMd1 ? 'Dual Range Slider (MD2 Extension)' : 'RangeSlider (Dual Thumb)'}
                values={rangeValues}
                onChange={setRangeValues}
              />
              {isMd1 && (
                <div className="mt-1">
                  <BoundaryCallout message="MD1 Boundary: RangeSlider was added in MDC 1.2 (MD2); AOSP MD1 SeekBar is single-thumb only." />
                </div>
              )}
            </div>
          </MaterialCard>
        </div>

        {/* Dropdowns, SearchView & Toggle/Star */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          <MaterialCard className="p-5 space-y-4">
            <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
              {isMd1 ? 'Widget.Material.Spinner' : 'ExposedDropdownMenu (Filled & Outlined)'}
            </h3>
            <div className="space-y-4">
              <MaterialDropdown
                label={isMd1 ? 'Spinner (Underlined)' : 'Filled ExposedDropdown'}
                variant="filled"
                options={[
                  'Theme.Material',
                  'Theme.Material.Light',
                  'Theme.MaterialComponents',
                  'Theme.MaterialComponents.Light',
                ]}
                value={dropdownFilled}
                onChange={setDropdownFilled}
              />
              <MaterialDropdown
                label={isMd1 ? 'Spinner.Underlined' : 'Outlined ExposedDropdown'}
                variant="outlined"
                options={[
                  'ElevationOverlayProvider',
                  'ShapeAppearanceModel',
                  'MaterialButtonHelper',
                  'RippleDrawable',
                ]}
                value={dropdownOutlined}
                onChange={setDropdownOutlined}
              />
            </div>
          </MaterialCard>

          <MaterialCard className="p-5 space-y-4">
            <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
              SearchView & AutoCompleteTextView
            </h3>
            <MaterialSearchView
              query={searchQuery}
              onQueryChange={setSearchQuery}
              suggestions={[
                'colors_material.xml',
                'dimens_material.xml',
                'styles_material.xml',
                'themes_material.xml',
                'ElevationOverlayProvider.java',
                'RangeSlider.java',
                'CollapsingToolbarLayout.java',
                'MaterialCalendar.java',
              ]}
            />
            <div className="pt-3" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <div className="text-sm font-medium mb-2">
                Button.Toggle & CompoundButton.Star
              </div>
              <MaterialToggleAndStar
                toggled={toggleBtn}
                onToggle={setToggleBtn}
                starred={starChecked}
                onStar={setStarChecked}
              />
            </div>
          </MaterialCard>

          <MaterialCard className="p-5 flex flex-col items-center justify-center">
            <h3 className="self-start mb-2" style={{ fontSize: '16px', fontWeight: 500 }}>
              Widget.Material.NumberPicker
            </h3>
            <MaterialNumberPicker
              value={numberVal}
              min={0}
              max={59}
              onChange={setNumberVal}
              label="2dp selectionDivider · 48dp distance"
            />
          </MaterialCard>
        </div>
      </section>

      {/* 4. CARDS, LISTS, MENUS, TOOLTIPS & BADGES */}
      <section>
        <SectionHeading
          id="surfaces"
          title="04. Cards, Lists, PopupMenu, Tooltip & BadgeDrawable"
          aospRef={
            isMd1
              ? 'CardView · ListView · popup_background_material.xml · tooltip_background_dark'
              : 'material/card · material/lists · material/menu · material/tooltip · material/badge'
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Elevated & Checkable Cards */}
          <div className="space-y-4">
            <MaterialCard
              checkable
              checked={checkedCard}
              onToggleCheck={() => setCheckedCard((c) => !c)}
              className="p-4"
            >
              <div className="pr-8">
                <div style={{ fontSize: '18px', fontWeight: 500 }}>Checkable MaterialCard</div>
                <p className="mt-1" style={{ fontSize: '14px', color: tokens.colors.textColorSecondary }}>
                  Tap to toggle checked state ({tokens.shape.cornerMediumDp}dp radius, {tokens.elevation.cardRestingDp}dp resting / {tokens.elevation.cardDraggedDp}dp active Z).
                </p>
              </div>
            </MaterialCard>

            <MaterialCard outlined className="p-4 space-y-3">
              <div style={{ fontSize: '16px', fontWeight: 500 }}>Outlined Card + Tooltip + Badge</div>
              <div className="flex flex-wrap items-center gap-4">
                <MaterialTooltip text="AOSP Tooltip (12dp padding)">
                  <MaterialButton variant="outlined" onClick={() => setSnackbarOpen(true)}>
                    Hover Tooltip
                  </MaterialButton>
                </MaterialTooltip>
                <MaterialBadge count={12}>
                  <button
                    type="button"
                    aria-label="Notifications"
                    onClick={() => {
                      setSnackbarMsg('12 unread items in BadgeDrawable');
                      setSnackbarOpen(true);
                    }}
                    className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <Bell size={22} />
                  </button>
                </MaterialBadge>
                <MaterialBadge dot>
                  <span className="p-2 inline-flex">
                    <Mail size={22} />
                  </span>
                </MaterialBadge>
              </div>
            </MaterialCard>
          </div>

          {/* List Items */}
          <MaterialCard className="overflow-hidden">
            <div className="px-4 py-3" style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
              <span style={{ fontSize: '14px', fontWeight: 500, color: tokens.colors.textColorSecondary }}>
                ListView (16dp Horizontal Inset)
              </span>
            </div>
            {[
              { title: 'Theme.Material.Light', sub: 'background_material_light · #FAFAFA', icon: <Inbox size={20} /> },
              { title: 'Theme.MaterialComponents', sub: 'colorSurface · #121212 + overlay', icon: <Bookmark size={20} /> },
              { title: 'RippleDrawable', sub: 'Pointer-origin bounded ink wave', icon: <Share2 size={20} /> },
            ].map((row, idx) => (
              <MaterialListItem
                key={row.title}
                primaryText={row.title}
                secondaryText={row.sub}
                leading={row.icon}
                selected={selectedListIdx === idx}
                divider={idx < 2}
                onClick={() => setSelectedListIdx(idx)}
              />
            ))}
          </MaterialCard>

          {/* PopupMenu */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span style={{ fontSize: '14px', fontWeight: 500 }}>PopupMenu (8dp Elevation)</span>
              <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                Selected: {lastMenuAction}
              </span>
            </div>
            <MaterialMenu
              items={[
                { id: 'copy', label: 'Copy XML Token', icon: <Bookmark size={18} /> },
                { id: 'share', label: 'Share Spec', icon: <Share2 size={18} /> },
                { id: 'settings', label: 'Inspect Attributes', icon: <Settings size={18} /> },
                { id: 'archived', label: 'Disabled Item', disabled: true },
              ]}
              onSelect={(id) => {
                setLastMenuAction(id);
                setSnackbarMsg(`Menu action: ${id}`);
                setSnackbarOpen(true);
              }}
            />
          </div>
        </div>

        {/* ExpandableListView & FastScroll Teardrop List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6 md-cq-stack">
          <MaterialCard className="p-5 space-y-3">
            <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
              ExpandableListView, ListSeparator & CheckedTextView
            </h3>
            <MaterialExpandableList />
          </MaterialCard>

          <MaterialCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
                Widget.Material.FastScroll (44dp Teardrop Label)
              </h3>
              <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                Scroll list to preview
              </span>
            </div>
            <MaterialFastScrollList />
          </MaterialCard>
        </div>
      </section>

      {/* 5. NAVIGATION COMPONENTS */}
      <section>
        <SectionHeading
          id="navigation"
          title="05. AppBar, TabLayout, BottomNavigation, BottomAppBar, Drawer & Rail"
          aospRef={
            isMd1
              ? 'Widget.Material.Toolbar · TabWidget · Design NavigationView'
              : 'material/appbar · tabs · bottomnavigation · bottomappbar · navigation · navigationrail'
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <MaterialCard className="overflow-hidden">
              <MaterialAppBar
                title={isMd1 ? 'Toolbar (MD1)' : 'TopAppBar (MD2)'}
                subtitle="56dp height · 4dp elevation"
                onNavClick={() => {
                  setSnackbarMsg('Navigation drawer icon pressed');
                  setSnackbarOpen(true);
                }}
              />
              <MaterialTabLayout
                tabs={[
                  { id: 'overview', label: 'Overview', icon: <Home size={18} /> },
                  { id: 'explore', label: 'Explore', icon: <Compass size={18} /> },
                  { id: 'saved', label: 'Saved', icon: <Heart size={18} /> },
                ]}
                activeTabId={activeTab}
                onChange={setActiveTab}
                onPrimarySurface
              />
              <div className="p-5">
                <div style={{ fontSize: '14px', color: tokens.colors.textColorSecondary }}>
                  Active Tab: <strong style={{ color: tokens.colors.textColorPrimary }}>{activeTab}</strong>
                </div>
              </div>
              <MaterialBottomNavigation
                items={[
                  { id: 'inbox', label: 'Inbox', icon: <Inbox size={22} />, badgeCount: 4 },
                  { id: 'explore', label: 'Explore', icon: <Compass size={22} /> },
                  { id: 'saved', label: 'Saved', icon: <Bookmark size={22} /> },
                  { id: 'settings', label: 'Settings', icon: <Settings size={22} /> },
                ]}
                activeId={bottomNavId}
                onChange={setBottomNavId}
              />
            </MaterialCard>

            {/* BottomAppBar */}
            <MaterialCard outlined className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span style={{ fontSize: '14px', fontWeight: 500 }}>
                  BottomAppBar (56dp + 5dp Cradle Margin)
                </span>
                {isMd1 && (
                  <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                    MD2 Addition
                  </span>
                )}
              </div>
              <MaterialBottomAppBar
                fabIcon={<Plus size={24} />}
                onFabClick={() => {
                  setSnackbarMsg('BottomAppBar FAB pressed');
                  setSnackbarOpen(true);
                }}
                leftActions={
                  <button
                    type="button"
                    aria-label="Search"
                    className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Search size={20} />
                  </button>
                }
                rightActions={
                  <button
                    type="button"
                    aria-label="Share"
                    className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Share2 size={20} />
                  </button>
                }
              />
            </MaterialCard>
          </div>

          {/* Drawer & Rail */}
          <div className="lg:col-span-4 flex flex-wrap gap-4">
            <MaterialNavigationDrawer
              title="NavigationView"
              subtitle={isMd1 ? '280dp · 16dp Z' : '280dp · 8dp item margin'}
              items={[
                { id: 'inbox', label: 'Inbox', icon: <Inbox size={18} />, badge: 24 },
                { id: 'sent', label: 'Sent', icon: <Send size={18} /> },
                { id: 'saved', label: 'Bookmarks', icon: <Bookmark size={18} />, badge: 3 },
                { id: 'settings', label: 'Settings', icon: <Settings size={18} /> },
              ]}
              activeId={drawerItemId}
              onSelect={setDrawerItemId}
            />
            <MaterialNavigationRail
              fabIcon={<Plus size={22} />}
              onFabClick={() => {
                setSnackbarMsg('NavigationRail FAB clicked');
                setSnackbarOpen(true);
              }}
              items={[
                { id: 'home', label: 'Home', icon: <Home size={20} /> },
                { id: 'explore', label: 'Explore', icon: <Compass size={20} /> },
                { id: 'saved', label: 'Saved', icon: <Heart size={20} /> },
              ]}
              activeId={railItemId}
              onSelect={setRailItemId}
            />
          </div>
        </div>

        {/* ActionMode & CollapsingToolbarLayout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <MaterialCard className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
                Widget.Material.ActionMode (Contextual Action Bar)
              </h3>
              <button
                type="button"
                onClick={() => setCabSelectedCount((c) => c + 1)}
                className="text-xs underline cursor-pointer"
                style={{ color: isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary }}
              >
                + Select Item
              </button>
            </div>
            <MaterialContextualActionBar
              selectedCount={cabSelectedCount}
              onClear={() => setCabSelectedCount(0)}
              onAction={(act) => {
                setSnackbarMsg(`ActionMode: ${act} ${cabSelectedCount} items`);
                setSnackbarOpen(true);
              }}
            />
          </MaterialCard>

          <MaterialCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
                CollapsingToolbarLayout (148dp → 56dp)
              </h3>
              {isMd1 && (
                <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                  Design Support Library / MD2
                </span>
              )}
            </div>
            <MaterialCollapsingToolbarDemo />
          </MaterialCard>
        </div>
      </section>

      {/* 6. OVERLAYS & PICKERS */}
      <section>
        <SectionHeading
          id="overlays"
          title="06. Dialog, BottomSheet, Snackbar, DatePicker & TimePicker"
          aospRef={
            isMd1
              ? 'dialog_background_material.xml · dimens_material.xml (datepicker_*, timepicker_*)'
              : 'material/dialog · bottomsheet · snackbar · datepicker · timepicker'
          }
        />

        <div className="flex flex-wrap gap-3 mb-6">
          <MaterialButton variant="contained" onClick={() => setDialogOpen(true)}>
            AlertDialog
          </MaterialButton>
          <MaterialButton variant="outlined" onClick={() => setChoiceDialogMode('single')}>
            Single-Choice Dialog
          </MaterialButton>
          <MaterialButton variant="outlined" onClick={() => setChoiceDialogMode('multi')}>
            Multi-Choice Dialog
          </MaterialButton>
          <MaterialButton variant="outlined" onClick={() => setSheetOpen(true)}>
            Modal BottomSheet
          </MaterialButton>
          <MaterialButton
            variant="default"
            onClick={() => {
              setSnackbarMsg(`Snackbar (${isMd1 ? '0dp radius' : '4dp radius'}) triggered`);
              setSnackbarOpen(true);
            }}
          >
            Show Snackbar
          </MaterialButton>
        </div>

        <div className="flex flex-wrap gap-8 items-start">
          <MaterialDatePicker selectedDay={selectedDay} onSelectDay={setSelectedDay} />
          <MaterialDateRangePicker />
          <MaterialTimePicker
            hour={hour}
            minute={minute}
            isPm={isPm}
            onChange={(h, m, pm) => {
              setHour(h);
              setMinute(m);
              setIsPm(pm);
            }}
          />
        </div>
      </section>

      {/* 6b. Web 原生能力补全示范区（第 42 轮） */}
      <section id="web-native">
        <SectionHeading
          id="web-native-heading"
          title="06b. Web-Native Capability Parity（第 42 轮补全）"
          aospRef="Chrome 153 · CSS d / <dialog> / popover / content-visibility"
          boundaryNote="9-patch border-image、AVD path morph、原生 top-layer 弹层、长列表回收——四项均由浏览器原生能力承载，不再是范围裁剪。"
        />
        <MaterialCard outlined className="p-4">
          <div className="mb-3 text-sm" style={{ color: tokens.colors.textColorSecondary }}>
            长列表 200 项，DOM 节点按视口窗口回收；滚动时观察节点数恒定。
          </div>
          <MaterialVirtualList
            height={260}
            items={Array.from({ length: 200 }, (_, i) => ({
              primaryText: `Recycled row ${i + 1}`,
              secondaryText: i % 3 === 0 ? 'content-visibility: auto · contain-intrinsic-size' : undefined,
            }))}
          />
        </MaterialCard>

        {/* 第 43 轮：真实 alpha 轮廓对照 —— 透明星形图上，SVG 双路光源跟随轮廓，
            CSS box-shadow 只能框出 border-box 矩形。这是路径 B 相对路径 A 的实证。 */}
        <MaterialCard outlined className="p-4 mt-4">
          <div className="mb-3 text-sm" style={{ color: tokens.colors.textColorSecondary }}>
            透明星形（非矩形）· 8dp：左侧影子跟随真实轮廓，右侧被框成矩形
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col items-center gap-2">
              <img
                data-shadow-contour="svg"
                src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath fill='%231a73e8' d='M50 4 L61 36 L95 36 L67 57 L78 91 L50 70 L22 91 L33 57 L5 36 L39 36 Z'/%3E%3C/svg%3E"
                width="86"
                height="86"
                alt="SVG dual-light contour"
                style={{ ...getMaterialShadowStyle(8) }}
              />
              <span className="font-mono text-[11px]" style={{ color: tokens.colors.textColorPrimary }}>
                SVG SourceAlpha · 真实轮廓
              </span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <img
                data-shadow-contour="css"
                src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath fill='%231a73e8' d='M50 4 L61 36 L95 36 L67 57 L78 91 L50 70 L22 91 L33 57 L5 36 L39 36 Z'/%3E%3C/svg%3E"
                width="86"
                height="86"
                alt="CSS box-shadow contour"
                style={{ boxShadow: getMaterialShadowCss(8) }}
              />
              <span className="font-mono text-[11px]" style={{ color: tokens.colors.textColorPrimary }}>
                CSS box-shadow · 矩形框
              </span>
            </div>
          </div>
        </MaterialCard>
      </section>

      {/* 7. HONEST AOSP SOURCE MANIFEST & BOUNDARIES */}
      <section>
        <SectionHeading
          id="manifest"
          title="07. AOSP Source Porting Manifest & Honest Boundary Disclosure"
          aospRef="android-8.1.0_r1 (frameworks/base) & material-components-android 1.4.0"
          boundaryNote="Every token and dimension above is sourced directly from AOSP XML/Java resources. The audit below separates exact ports, MD2-only version boundaries, and ONE genuine Web platform boundary (RenderThread shadows). Shadows now use SVG dual-light filters on the real alpha contour (第 43 轮); the four former scope-cuts are fully wired as web-native."
        />

        <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
          <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
            Workspace Archive: ./aosp-material-port.zip
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={`${import.meta.env.BASE_URL}tokens.css`}
              className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4"
              style={{ color: isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary }}
            >
              tokens.css
            </a>
            <a
              href={`${import.meta.env.BASE_URL}tokens.json`}
              className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4"
              style={{ color: isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary }}
            >
              tokens.json
            </a>
            <a
              href={`${import.meta.env.BASE_URL}examples/vanilla.html`}
              className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4"
              style={{ color: isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary }}
            >
              零框架示例
            </a>
            <a
              href={`${import.meta.env.BASE_URL}aosp-material-port.zip`}
              download="aosp-material-port.zip"
              className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4"
              style={{ color: isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary }}
            >
              <Download size={15} />
              <span>Download aosp-material-port.zip</span>
            </a>
          </div>
        </div>

        <MaterialCard outlined className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
                <th className="py-2.5 px-4 text-xs font-medium" style={{ color: tokens.colors.textColorSecondary }}>
                  Component / Package
                </th>
                <th className="py-2.5 px-4 text-xs font-medium" style={{ color: tokens.colors.textColorSecondary }}>
                  AOSP MD1 Source
                </th>
                <th className="py-2.5 px-4 text-xs font-medium" style={{ color: tokens.colors.textColorSecondary }}>
                  AOSP / MDC MD2 Source
                </th>
                <th className="py-2.5 px-4 text-xs font-medium" style={{ color: tokens.colors.textColorSecondary }}>
                  Status & Honest Web Boundary Notes
                </th>
              </tr>
            </thead>
            <tbody>
              {AOSP_PORT_MANIFEST.map((entry) => (
                <tr key={entry.component} style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
                  <td className="py-3 px-4 text-sm font-medium whitespace-nowrap">
                    {entry.component}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                    {entry.md1Source || 'Not in AOSP MD1'}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                    {entry.md2Source}
                  </td>
                  <td className="py-3 px-4 text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                    <span className="font-mono font-medium mr-2" style={{ color: tokens.colors.textColorPrimary }}>
                      [{entry.fidelityStatus}]
                    </span>
                    {entry.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </MaterialCard>
      </section>

      {/* Active Modals / Portals */}
      <MaterialDialog
        open={dialogOpen}
        title={isMd1 ? 'Material 1 AlertDialog' : 'MaterialAlertDialog (MD2)'}
        body={`Rendered with ${tokens.shape.dialogCornerDp}dp corner radius, ${tokens.dimens.dialogPaddingDp}dp padding, ${tokens.elevation.dialogDp}dp elevation, and ${tokens.colors.scrimColor} modal scrim directly from AOSP.`}
        confirmLabel="Accept"
        cancelLabel="Cancel"
        onConfirm={() => {
          setSnackbarMsg('Dialog confirmed');
          setSnackbarOpen(true);
        }}
        onClose={() => setDialogOpen(false)}
      />

      <MaterialBottomSheet
        open={sheetOpen}
        title="Modal BottomSheet (640dp max width)"
        onClose={() => setSheetOpen(false)}
      >
        <div className="divide-y" style={{ borderColor: tokens.colors.dividerColor }}>
          <MaterialListItem
            primaryText="Share AOSP Port"
            secondaryText="Export MD1 / MD2 tokens"
            leading={<Share2 size={20} />}
            onClick={() => {
              setSheetOpen(false);
              setSnackbarMsg('Shared AOSP tokens');
              setSnackbarOpen(true);
            }}
          />
          <MaterialListItem
            primaryText="Inspect ElevationOverlayProvider"
            secondaryText={`Current Surface: ${getSurfaceAtElevation(16)}`}
            leading={<Settings size={20} />}
            onClick={() => setSheetOpen(false)}
          />
        </div>
      </MaterialBottomSheet>

      <MaterialChoiceDialog
        open={choiceDialogMode !== null}
        modeType={choiceDialogMode ?? 'single'}
        onClose={() => setChoiceDialogMode(null)}
        onConfirm={(summary) => {
          setSnackbarMsg(summary);
          setSnackbarOpen(true);
        }}
      />

      <MaterialSnackbar
        open={snackbarOpen}
        message={snackbarMsg}
        actionLabel="Undo"
        onAction={() => setSnackbarOpen(false)}
        onClose={() => setSnackbarOpen(false)}
      />
    </div>
  );
};
