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
} from '../../drop-in/icons';
import { useMaterialTheme } from '../aosp/MaterialThemeContext';
import { SYSTEM_OVERSCROLL_PLATFORM_COMPONENTS } from '../aosp/systemOverscrollComponents';
import { SYSTEM_PROGRESS_PLATFORM_COMPONENTS } from '../aosp/systemProgressComponents';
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
import { MaterialSwipeRefresh } from './material/MaterialSwipeRefresh';
import { MaterialEdgeGlow } from './material/MaterialEdgeGlow';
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


/** 画布 border-box 总尺寸（原 content 180×120 + padding 14×2 + border 1×2），
 *  供 CutCornerTreatment 的 (size,0)–(0,size) 直线换算坐标。 */
const CUT_W = 210;
const CUT_H = 150;

/**
 * CutCornerTreatment：以 (size,0)–(0,size) 之间的直线裁切原角；其余角保持原状。
 * 第 65 轮：点串改为 clipPath 与描边 SVG 的**唯一真源**，避免两份口径漂移。
 */
function cutPoints(corner: string, size: number): [number, number][] {
  const s = size, w = CUT_W, h = CUT_H;
  const P: Record<string, [number, number][]> = {
    topLeft: [[0, s], [s, 0], [w, 0], [w, h], [0, h]],
    topRight: [[0, 0], [w - s, 0], [w, s], [w, h], [0, h]],
    bottomRight: [[0, 0], [w, 0], [w, h - s], [w - s, h], [0, h]],
    bottomLeft: [[0, 0], [w, 0], [w, h], [s, h], [0, h - s]],
  };
  return P[corner] || P.topRight;
}

function cutClip(corner: string, size: number): string {
  return `polygon(${cutPoints(corner, size).map(([x, y]) => `${x}px ${y}px`).join(', ')})`;
}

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

  const [chips, setChips] = useState(['Material', 'AOSP', 'XML 移植']);
  const [filterChips, setFilterChips] = useState<string[]>(['Elevation', 'Ripple']);

  const [textStandard, setTextStandard] = useState('Theme.Material');
  const [textFilled, setTextFilled] = useState('Widget.MaterialComponents');
  const [textOutlined, setTextOutlined] = useState('');
  const [textError, setTextError] = useState('无效资源');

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
  const [snackbarMsg, setSnackbarMsg] = useState('AOSP 资源令牌已同步。');
  const [snackbarDim, setSnackbarDim] = useState(false);
  const [cutCorner, setCutCorner] = useState<'topLeft' | 'topRight' | 'bottomRight' | 'bottomLeft'>('topRight');
  const [cutSize, setCutSize] = useState(8);
  const [repeatBoost, setRepeatBoost] = useState(false);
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
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 space-y-12 md-bound">
      {/* Source Package Download Strip */}
      <MaterialCard outlined className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div style={{ fontSize: '16px', fontWeight: 500, color: tokens.colors.textColorPrimary }}>AOSP Material 一代 / 二代组件库源码包（aosp-material-port.zip）</div>
          <div className="font-mono text-xs mt-0.5 truncate" style={{ color: tokens.colors.textColorSecondary }}>包含完整 src/aosp/ 令牌、src/components/material/ 全量移植组件与配置文件</div>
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
          title="01. 设计令牌：颜色、高程叠加与排版"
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
              Elevation Scale ({isMd1 ? '静态表面 #FFFFFF / #424242 + 阴影' : '阴影 + 高程叠加提供器'})
            </h3>
            <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
              {tokens.elevation.overlayEnabled
                ? '二代暗色叠加公式：(4.5 × ln(dp + 1) + 2)%'
                : '叠加已关闭（静态表面）'}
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
        <MaterialCard outlined className="md-scroll-bound">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
                <th className="py-2.5 px-4 text-xs font-mono font-medium" style={{ color: tokens.colors.textColorSecondary }}>AOSP 样式</th>
                <th className="py-2.5 px-4 text-xs font-mono font-medium" style={{ color: tokens.colors.textColorSecondary }}>字号 / 字重 / 字距</th>
                <th className="py-2.5 px-4 text-xs font-mono font-medium" style={{ color: tokens.colors.textColorSecondary }}>渲染样本</th>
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
                    {t.allCaps ? ' · 全大写' : ''}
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
                      Material {isMd1 ? '一代设计' : '组件 2'} ({t.fontSizePx}sp)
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
          title="02. 按钮、悬浮按钮、选择控件与标签片"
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
                    setSnackbarMsg(isMd1 ? '已按下 Widget.Material.Button.Colored' : '已按下填充按钮');
                    setSnackbarOpen(true);
                  }}
                >
                  {isMd1 ? 'Colored' : 'Contained'}
                </MaterialButton>
                <MaterialButton
                  variant="default"
                  onClick={() => {
                    setSnackbarMsg(isMd1 ? '已按下 Widget.Material.Button' : '已按下无高程按钮');
                    setSnackbarOpen(true);
                  }}
                >
                  {isMd1 ? 'Default' : 'Unelevated'}
                </MaterialButton>
                <MaterialButton
                  variant="outlined"
                  icon={<Send size={16} />}
                  onClick={() => {
                    setSnackbarMsg('已按下描边按钮');
                    setSnackbarOpen(true);
                  }}
                >
                  Outlined
                </MaterialButton>
                <MaterialButton
                  variant="text"
                  onClick={() => {
                    setSnackbarMsg(isMd1 ? '已按下无边框按钮' : '已按下文字按钮');
                    setSnackbarOpen(true);
                  }}
                >
                  {isMd1 ? 'Borderless' : 'Text'}
                </MaterialButton>
                <MaterialButton variant="contained" disabled>不可用</MaterialButton>
              </div>
              {isMd1 && (
                <div className="mt-3">
                  <BoundaryCallout message="一代说明：描边按钮是 MDC（二代）引入的；一代模式下会干净地回退为带边框的无边框按钮。" />
                </div>
              )}
            </div>

            <div className="pt-3" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <h3 className="mb-3" style={{ fontSize: '14px', fontWeight: 500, color: tokens.colors.textColorSecondary }}>
                {isMd1 ? '切换按钮分段组（一代原生语义）' : 'MaterialButtonToggleGroup'}
              </h3>
              <MaterialButtonToggleGroup
                options={[
                  { id: 'left', label: '左' },
                  { id: 'center', label: '居中' },
                  { id: 'right', label: '右' },
                ]}
                selectedIds={toggleGroupIds}
                onChange={setToggleGroupIds}
              />
            </div>

            <div className="pt-3" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <h3 className="mb-3" style={{ fontSize: '16px', fontWeight: 500 }}>悬浮按钮（56dp / 40dp / 延伸式）</h3>
              <div className="flex flex-wrap items-center gap-4">
                <MaterialFAB
                  icon={<Plus size={24} />}
                  onClick={() => {
                    setSnackbarMsg('已点击标准 56dp 悬浮按钮');
                    setSnackbarOpen(true);
                  }}
                />
                <MaterialFAB
                  size="mini"
                  icon={<Edit3 size={20} />}
                  onClick={() => {
                    setSnackbarMsg('已点击 40dp 迷你悬浮按钮');
                    setSnackbarOpen(true);
                  }}
                />
                <MaterialFAB
                  size="extended"
                  icon={<Plus size={24} />}
                  label="创建"
                  onClick={() => {
                    setSnackbarMsg('已点击延伸悬浮按钮');
                    setSnackbarOpen(true);
                  }}
                />
              </div>
              {isMd1 && (
                <div className="mt-3">
                  <BoundaryCallout message="一代说明：延伸式悬浮按钮（48dp 高、24dp 胶囊圆角）是 MDC 1.1（二代）引入的；AOSP 一代只有 56dp 与 40dp 圆形悬浮按钮。" />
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
                  <MaterialCheckBox checked={cb1} onChange={setCb1} label="可用" />
                  <MaterialCheckBox checked={cb2} onChange={setCb2} label="可选" />
                  <MaterialCheckBox checked={true} onChange={() => {}} label="不可用" disabled />
                </div>
              </div>

              <div>
                <h3 className="mb-2" style={{ fontSize: '14px', fontWeight: 500 }}>RadioButton</h3>
                <div className="flex flex-col" role="radiogroup">
                  <MaterialRadioButton selected={radioVal === 'a'} onSelect={() => setRadioVal('a')} label="选项 A" />
                  <MaterialRadioButton selected={radioVal === 'b'} onSelect={() => setRadioVal('b')} label="选项 B" />
                  <MaterialRadioButton selected={radioVal === 'c'} onSelect={() => setRadioVal('c')} label="不可用" disabled />
                </div>
              </div>

              <div>
                <h3 className="mb-2" style={{ fontSize: '14px', fontWeight: 500 }}>Switch</h3>
                <div className="flex flex-col gap-2">
                  <MaterialSwitch checked={sw1} onChange={setSw1} label="开启" />
                  <MaterialSwitch checked={sw2} onChange={setSw2} label="关闭" />
                  <MaterialSwitch checked={true} onChange={() => {}} label="不可用" disabled />
                </div>
              </div>
            </div>

            <div className="pt-4" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <div className="flex items-center justify-between mb-3">
                <h3 style={{ fontSize: '16px', fontWeight: 500 }}>标签片（操作、筛选、输入）</h3>
                {chips.length < 3 && (
                  <button
                    type="button"
                    onClick={() => setChips(['Material', 'AOSP', 'XML 移植'])}
                    className="text-xs underline cursor-pointer"
                    style={{ color: tokens.colors.colorSecondary }}
                  >恢复标签片</button>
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
                <BoundaryCallout message="一代边界：AOSP 8.1 frameworks/base 中没有 Chip 与 ChipGroup，它们是 MDC 1.0（二代）才引入的。" />
              )}
            </div>
          </MaterialCard>
        </div>
      </section>

      {/* 3. TEXT FIELDS, SLIDERS & PROGRESS */}
      <section>
        <SectionHeading
          id="fields"
          title="03. 输入框、滑块、进度指示器与评分条"
          aospRef={
            isMd1
              ? 'core/java/android/widget/ProgressBar.java · progress_horizontal_material.xml · edit_text_material.xml'
              : 'core/java/android/widget/ProgressBar.java · material/progressindicator · material/slider'
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MaterialCard className="p-5 space-y-5">
            <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
              {isMd1 ? '下划线输入框（Widget.Material.EditText）' : '输入框容器（填充 / 描边）'}
            </h3>
            {isMd1 && (
              <BoundaryCallout message="一代边界：填充式与描边式输入框是 MDC 1.0（二代）新增的。在一代模式下，所有输入框都按原生下划线 EditText 呈现。" />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <MaterialTextField
                label="标准 / 填充"
                variant="filled"
                value={textFilled}
                onChange={setTextFilled}
                helperText="辅助说明文字"
                leadingIcon={<Search size={18} />}
              />
              <MaterialTextField
                label="描边标签"
                variant="outlined"
                value={textOutlined}
                onChange={setTextOutlined}
                placeholder="输入内容…"
                maxLength={24}
              />
              <MaterialTextField
                label="下划线输入框"
                variant="standard"
                value={textStandard}
                onChange={setTextStandard}
                helperText="上 10dp / 下 7dp 内缩"
              />
              <MaterialTextField
                label="错误状态"
                variant="outlined"
                value={textError}
                onChange={setTextError}
                errorText="超出架构约束"
              />
            </div>
          </MaterialCard>

          <MaterialCard className="p-5 space-y-6">
            <div>
              <h3 className="mb-3" style={{ fontSize: '16px', fontWeight: 500 }}>
                {isMd1 ? '拖动条与离散拖动条' : '滑块（连续 / 离散）'}
              </h3>
              <div className="space-y-2">
                <MaterialSlider
                  label="连续数值"
                  value={sliderVal}
                  onChange={setSliderVal}
                />
                <MaterialSlider
                  label="离散步进（步长 20）"
                  value={discreteVal}
                  step={20}
                  discrete
                  onChange={setDiscreteVal}
                />
              </div>
            </div>

            <div className="pt-4 space-y-4" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
                {isMd1 ? '进度条与评分条' : '线性与环形进度指示器'}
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
              <div data-system-progress-chain="true" className="flex flex-wrap items-center gap-2"
                   style={{ fontSize: '12px', color: tokens.colors.textColorSecondary }}>
                <span title="framework ProgressBar 家族无箭头；带箭头的圆形指示器是 androidx 的 CircularProgressDrawable，见 06d">系统组件</span>
                {SYSTEM_PROGRESS_PLATFORM_COMPONENTS.map((c) => (
                  <span key={c.officialName} title={`${c.officialName} · ${c.sourcePath} · ${c.role}`}
                    style={{ padding: '2px 8px', borderRadius: '999px',
                             border: `1px solid ${tokens.colors.dividerColor}`,
                             color: tokens.colors.textColorPrimary }}>
                    {c.shortName} <span style={{ opacity: 0.7 }}>{c.since}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4" style={{ borderTop: `1px solid ${tokens.colors.dividerColor}` }}>
              <MaterialRangeSlider
                label={isMd1 ? '双滑块范围条（二代扩展）' : '范围滑块（双滑块）'}
                values={rangeValues}
                onChange={setRangeValues}
              />
              {isMd1 && (
                <div className="mt-1">
                  <BoundaryCallout message="一代边界：双滑块范围条是 MDC 1.2（二代）新增的；AOSP 一代的 SeekBar 只有单个滑块。" />
                </div>
              )}
            </div>
          </MaterialCard>
        </div>

        {/* Dropdowns, SearchView & Toggle/Star */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          <MaterialCard className="p-5 space-y-4">
            <h3 style={{ fontSize: '16px', fontWeight: 500 }}>
              {isMd1 ? 'Widget.Material.Spinner' : '外露下拉菜单（填充 / 描边）'}
            </h3>
            <div className="space-y-4">
              <MaterialDropdown
                label={isMd1 ? '下拉选择（下划线式）' : '填充式外露下拉'}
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
                label={isMd1 ? 'Spinner.Underlined' : '描边式外露下拉'}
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
            <h3 style={{ fontSize: '16px', fontWeight: 500 }}>搜索视图与自动补全输入框</h3>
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
              <div className="text-sm font-medium mb-2">切换按钮组与星形勾选控件</div>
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
              label="2dp 选中分隔线 · 48dp 间距"
            />
          </MaterialCard>
        </div>
      </section>

      {/* 4. CARDS, LISTS, MENUS, TOOLTIPS & BADGES */}
      <section>
        <SectionHeading
          id="surfaces"
          title="04. 卡片、列表、弹出菜单、提示与角标"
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
                <div style={{ fontSize: '18px', fontWeight: 500 }}>可勾选卡片</div>
                <p className="mt-1" style={{ fontSize: '14px', color: tokens.colors.textColorSecondary }}>
                  点击可切换勾选状态（{tokens.shape.cornerMediumDp}dp radius, {tokens.elevation.cardRestingDp}dp resting / {tokens.elevation.cardDraggedDp}dp active Z).
                </p>
              </div>
            </MaterialCard>

            <MaterialCard outlined className="p-4 space-y-3">
              <div style={{ fontSize: '16px', fontWeight: 500 }}>描边卡片 + 提示 + 角标</div>
              <div className="flex flex-wrap items-center gap-4">
                <MaterialTooltip text="AOSP 提示（12dp 内边距）">
                  <MaterialButton variant="outlined" onClick={() => setSnackbarOpen(true)}>悬停提示</MaterialButton>
                </MaterialTooltip>
                <MaterialBadge count={12}>
                  <button
                    type="button"
                    aria-label="通知"
                    onClick={() => {
                      setSnackbarMsg('角标显示 12 条未读');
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
              <span style={{ fontSize: '14px', fontWeight: 500, color: tokens.colors.textColorSecondary }}>列表（16dp 水平内缩）</span>
            </div>
            {[
              { title: 'Theme.Material.Light', sub: 'background_material_light · #FAFAFA', icon: <Inbox size={20} /> },
              { title: 'Theme.MaterialComponents', sub: 'colorSurface · #121212 + 叠加', icon: <Bookmark size={20} /> },
              { title: 'RippleDrawable', sub: '以触点为起点的受限水波', icon: <Share2 size={20} /> },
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
              <span style={{ fontSize: '14px', fontWeight: 500 }}>弹出菜单（8dp 高程）</span>
              <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                Selected: {lastMenuAction}
              </span>
            </div>
            <MaterialMenu
              items={[
                { id: 'copy', label: '复制 XML 令牌', icon: <Bookmark size={18} /> },
                { id: 'share', label: '分享规格', icon: <Share2 size={18} /> },
                { id: 'settings', label: '查看属性', icon: <Settings size={18} /> },
                { id: 'archived', label: '不可用项', disabled: true },
              ]}
              onSelect={(id) => {
                setLastMenuAction(id);
                setSnackbarMsg(`菜单操作：${id}`);
                setSnackbarOpen(true);
              }}
            />
          </div>
        </div>

        {/* ExpandableListView & FastScroll Teardrop List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6 md-cq-stack">
          <MaterialCard className="p-5 space-y-3">
            <h3 style={{ fontSize: '16px', fontWeight: 500 }}>可展开列表、分隔标题与勾选文本</h3>
            <MaterialExpandableList />
          </MaterialCard>

          <MaterialCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 style={{ fontSize: '16px', fontWeight: 500 }}>快速滚动（44dp 水滴标签）</h3>
              <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>滚动列表以预览</span>
            </div>
            <MaterialFastScrollList />
          </MaterialCard>
        </div>
      </section>

      {/* 5. NAVIGATION COMPONENTS */}
      <section>
        <SectionHeading
          id="navigation"
          title="05. 顶栏、标签、底部导航、底部应用栏、抽屉与导航栏"
          aospRef={
            isMd1
              ? '工具栏 · 标签页 · 导航抽屉视图'
              : 'material/appbar · tabs · bottomnavigation · bottomappbar · navigation · navigationrail'
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <MaterialCard className="overflow-hidden">
              <MaterialAppBar
                title={isMd1 ? '工具栏（一代）' : '顶部应用栏（二代）'}
                subtitle="56dp 高度 · 4dp 高程"
                onNavClick={() => {
                  setSnackbarMsg('已按下导航抽屉图标');
                  setSnackbarOpen(true);
                }}
              />
              <MaterialTabLayout
                tabs={[
                  { id: 'overview', label: '概览', icon: <Home size={18} /> },
                  { id: 'explore', label: '探索', icon: <Compass size={18} /> },
                  { id: 'saved', label: '已保存', icon: <Heart size={18} /> },
                ]}
                activeTabId={activeTab}
                onChange={setActiveTab}
                onPrimarySurface
              />
              <div className="p-5">
                <div style={{ fontSize: '14px', color: tokens.colors.textColorSecondary }}>当前标签：<strong style={{ color: tokens.colors.textColorPrimary }}>{activeTab}</strong>
                </div>
              </div>
              <MaterialBottomNavigation
                items={[
                  { id: 'inbox', label: '收件箱', icon: <Inbox size={22} />, badgeCount: 4 },
                  { id: 'explore', label: '探索', icon: <Compass size={22} /> },
                  { id: 'saved', label: '已保存', icon: <Bookmark size={22} /> },
                  { id: 'settings', label: '设置', icon: <Settings size={22} /> },
                ]}
                activeId={bottomNavId}
                onChange={setBottomNavId}
              />
            </MaterialCard>

            {/* BottomAppBar */}
            <MaterialCard outlined className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span style={{ fontSize: '14px', fontWeight: 500 }}>底部应用栏（56dp + 5dp 凹口边距）</span>
                {isMd1 && (
                  <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>二代新增</span>
                )}
              </div>
              <MaterialBottomAppBar
                fabIcon={<Plus size={24} />}
                onFabClick={() => {
                  setSnackbarMsg('已按下底部应用栏悬浮按钮');
                  setSnackbarOpen(true);
                }}
                leftActions={
                  <button
                    type="button"
                    aria-label="搜索"
                    className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Search size={20} />
                  </button>
                }
                rightActions={
                  <button
                    type="button"
                    aria-label="分享"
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
              subtitle={isMd1 ? '280dp · 16dp 高程' : '280dp · 8dp 条目间距'}
              items={[
                { id: 'inbox', label: '收件箱', icon: <Inbox size={18} />, badge: 24 },
                { id: 'sent', label: '已发送', icon: <Send size={18} /> },
                { id: 'saved', label: '书签', icon: <Bookmark size={18} />, badge: 3 },
                { id: 'settings', label: '设置', icon: <Settings size={18} /> },
              ]}
              activeId={drawerItemId}
              onSelect={setDrawerItemId}
            />
            <MaterialNavigationRail
              fabIcon={<Plus size={22} />}
              onFabClick={() => {
                setSnackbarMsg('已点击导航栏悬浮按钮');
                setSnackbarOpen(true);
              }}
              items={[
                { id: 'home', label: '首页', icon: <Home size={20} /> },
                { id: 'explore', label: '探索', icon: <Compass size={20} /> },
                { id: 'saved', label: '已保存', icon: <Heart size={20} /> },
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
              <h3 style={{ fontSize: '16px', fontWeight: 500 }}>上下文操作栏（Widget.Material.ActionMode）</h3>
              <button
                type="button"
                onClick={() => setCabSelectedCount((c) => c + 1)}
                className="text-xs underline cursor-pointer"
                style={{ color: isMd1 ? tokens.colors.colorSecondary : tokens.colors.colorPrimary }}
              >+ 选择条目</button>
            </div>
            <MaterialContextualActionBar
              selectedCount={cabSelectedCount}
              onClear={() => setCabSelectedCount(0)}
              onAction={(act) => {
                setSnackbarMsg(`上下文操作：${act}，已选 ${cabSelectedCount} 项`);
                setSnackbarOpen(true);
              }}
            />
          </MaterialCard>

          <MaterialCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 style={{ fontSize: '16px', fontWeight: 500 }}>可折叠工具栏（148dp → 56dp）</h3>
              {isMd1 && (
                <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>设计支持库 / 二代</span>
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
          title="06. 对话框、底部抽屉、轻提示、日期与时间选择器"
          aospRef={
            isMd1
              ? 'dialog_background_material.xml · dimens_material.xml (datepicker_*, timepicker_*)'
              : 'material/dialog · bottomsheet · snackbar · datepicker · timepicker'
          }
        />

        <div className="flex flex-wrap gap-3 mb-6">
          <MaterialButton variant="contained" data-dialog-open="true" onClick={() => setDialogOpen(true)}>
            警告对话框
          </MaterialButton>
          <MaterialButton variant="outlined" onClick={() => setChoiceDialogMode('single')}>单选对话框</MaterialButton>
          <MaterialButton variant="outlined" onClick={() => setChoiceDialogMode('multi')}>多选对话框</MaterialButton>
          <MaterialButton variant="outlined" onClick={() => setSheetOpen(true)}>模态底部抽屉</MaterialButton>
          <MaterialButton
            variant="default"
            onClick={() => {
              setSnackbarMsg(`Snackbar (${isMd1 ? '0dp 圆角' : '4dp 圆角'}) triggered`);
              setSnackbarOpen(true);
            }}
          >显示轻提示</MaterialButton>
          <div className="inline-flex items-center" data-snackbar-dim-control="true">
            <MaterialSwitch checked={snackbarDim} onChange={setSnackbarDim} label="淡化底色" />
          </div>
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


      {/* 6c. Shape Theming 原生 CUT 演示（第 54 轮） */}
      <section>
        <SectionHeading
          id="shape-theming"
          title="06c. 形状主题：逐角直切（CornerFamily.CUT）"
          aospRef="MDC 1.4.0 CutCornerTreatment.java · ShapeAppearanceModel.java"
          boundaryNote="系统能力演示，不改动任何组件默认皮肤；MDC Snackbar 出厂仍为 4dp 纯圆角。"
        />
        <div
          className="md-demo-panel md-bound-frame"
          data-cut-demo="true"
        >
          {/* 第 65 轮：clipPath 会连 border 一起裁掉，切出来的斜边是裸的。
              按 MDC 1.4.0 button-styles.xml:93-94 的 strokeColor/strokeWidth
              （mtrl_btn_stroke_size=1dp）给整条 shape path 补一层闭合描边，
              斜边与四边一次封住；颜色沿用 AOSP dividerColor，不新增色值。 */}
          <div
            className="md-cut-shape md-bound"
            data-cut-shape="true"
            style={{ position: 'relative', width: `${CUT_W}px`, height: `${CUT_H}px`, flex: '0 0 auto' }}
          >
            <div
              data-cut-surface="true"
              data-cut-corner={cutCorner}
              data-cut-size={cutSize}
              style={{
                position: 'absolute',
                inset: 0,
                boxSizing: 'border-box',
                backgroundColor: getSurfaceAtElevation(1),
                color: tokens.colors.textColorPrimary,
                clipPath: cutClip(cutCorner, cutSize),
                padding: '14px',
                fontSize: '13px',
              }}
            >
              单角直切
            </div>
            <svg
              className="md-cut-stroke"
              data-cut-stroke="true"
              width={CUT_W}
              height={CUT_H}
              viewBox={`0 0 ${CUT_W} ${CUT_H}`}
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}
            >
              <polygon
                points={cutPoints(cutCorner, cutSize).map(([x, y]) => `${x},${y}`).join(' ')}
                fill="none"
                stroke={tokens.colors.dividerColor}
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
          {/* 第 64 轮：两组控件合并进同一个应用展示区，不再各占一个滑动/换行容器 */}
          <div className="md-demo-actions">
            {([
              ['topLeft', '左上'],
              ['topRight', '右上'],
              ['bottomRight', '右下'],
              ['bottomLeft', '左下'],
            ] as const).map(([id, name]) => (
              <button
                key={id}
                type="button"
                data-cut-select={id}
                aria-pressed={cutCorner === id}
                onClick={() => setCutCorner(id)}
                className="px-2 py-1 text-xs cursor-pointer"
                style={{
                  borderRadius: `${tokens.shape.cornerSmallDp}px`,
                  border: `1px solid ${tokens.colors.dividerColor}`,
                  backgroundColor: cutCorner === id ? tokens.colors.colorPrimary : 'transparent',
                  color: cutCorner === id ? tokens.colors.colorOnPrimary : tokens.colors.textColorPrimary,
                }}
              >{name}</button>
            ))}
            {[4, 8, 24].map(sz => (
              <button
                key={sz}
                type="button"
                data-cut-size-select={sz}
                aria-pressed={cutSize === sz}
                onClick={() => setCutSize(sz)}
                className="px-2 py-1 text-xs cursor-pointer font-mono"
                style={{
                  borderRadius: `${tokens.shape.cornerSmallDp}px`,
                  border: `1px solid ${tokens.colors.dividerColor}`,
                  backgroundColor: cutSize === sz ? tokens.colors.colorPrimary : 'transparent',
                  color: cutSize === sz ? tokens.colors.colorOnPrimary : tokens.colors.textColorPrimary,
                }}
              >Cut {sz}dp</button>
            ))}
          </div>
        </div>
      </section>


      {/* 6d. 滑动反馈（第 55 轮） */}
      <section>
        <SectionHeading
          id="scroll-feedback"
          title="06d. 系统 overscroll 组件观察"
          aospRef="frameworks/base/.../EdgeEffect.java · androidx.../SwipeRefreshLayout · CircularProgressDrawable.java"
          boundaryNote="系统组件本就存在：EdgeEffect（API 14 glow / API 31 stretch）、SwipeRefreshLayout 与带箭头的 CircularProgressDrawable；Chromium 为同源复刻与调度，本页仅为可交互观察壳。重复下拉叠加是组件未去重的原生行为。光晕淡化按 8.1/11 的 DecelerateInterpolator 与 600/167/2000ms 状态时序。"
        />
        {/* 第 64 轮：两栏演示与组件链合并进同一个封边面板；组件链由换行散装
            改为统一横滑容器，滑动不外溢到页面（全局 .md-scroll-bound 口径）。 */}
        <div className="md-demo-panel md-bound-frame">
          <div className="md-bound" data-swipe-demo="true" style={{ flex: '1 1 280px' }}>
            <div className="flex items-center justify-between mb-2">
              <span style={{ fontSize: '13px', color: tokens.colors.textColorSecondary }}>下拉刷新</span>
              <MaterialSwitch checked={repeatBoost} onChange={setRepeatBoost} label="复现系统叠加（未去重）" />
            </div>
            <MaterialSwipeRefresh accelerateOnRepeat={repeatBoost} />
          </div>
          <div className="md-bound" data-edge-demo="true" style={{ flex: '1 1 280px' }}>
            <div className="mb-2" style={{ fontSize: '13px', color: tokens.colors.textColorSecondary }}>拖动到边界 / 快速滑动</div>
            <MaterialEdgeGlow />
          </div>
          <div data-system-overscroll-chain="true" className="md-scroll-bound md-bound"
               style={{ flexBasis: '100%', fontSize: '12px', color: tokens.colors.textColorSecondary }}>
            <div className="flex items-center gap-2 flex-nowrap w-max">
          <span>系统组件</span>
          {SYSTEM_OVERSCROLL_PLATFORM_COMPONENTS.map((c) => {
            const short = c.officialName
              .replace(/^android\.widget\./, '')
              .replace(/^androidx\.swiperefreshlayout\.widget\./, '')
              .split(' / ')[0];
            return (
              <span key={c.officialName} title={`${c.officialName} · ${c.sourcePath} · ${c.role}`}
                style={{ padding: '2px 8px', borderRadius: '999px',
                         border: `1px solid ${tokens.colors.dividerColor}`,
                         color: tokens.colors.textColorPrimary }}>
                {short} <span style={{ opacity: 0.7 }}>{c.since}</span>
              </span>
            );
          })}
            </div>
          </div>
        </div>
      </section>

      {/* 6b. Web 原生能力补全示范区（第 42 轮） */}
      <section id="web-native">
        <SectionHeading
          id="web-native-heading"
          title="06b. 浏览器原生能力对齐（第 42 轮补全）"
          aospRef="Chrome 153 · CSS d / <dialog> / popover / content-visibility"
          boundaryNote="9-patch 边框图、AVD 路径形变、原生 top-layer 弹层、长列表回收——四项均由浏览器原生能力承载，不再是范围裁剪。"
        />
        <MaterialCard outlined className="p-4">
          <div className="mb-3 text-sm" style={{ color: tokens.colors.textColorSecondary }}>长列表 200 项，DOM 节点按视口窗口回收；滚动时观察节点数恒定。</div>
          <MaterialVirtualList
            height={260}
            items={Array.from({ length: 200 }, (_, i) => ({
              primaryText: `Recycled row ${i + 1}`,
              secondaryText: i % 3 === 0 ? 'content-visibility: auto · 固有尺寸占位' : undefined,
            }))}
          />
        </MaterialCard>

        {/* 第 43 轮：真实 alpha 轮廓对照 —— 透明星形图上，SVG 双路光源跟随轮廓，
            CSS box-shadow 只能框出 border-box 矩形。这是路径 B 相对路径 A 的实证。 */}
        <MaterialCard outlined className="p-4 mt-4">
          <div className="mb-3 text-sm" style={{ color: tokens.colors.textColorSecondary }}>透明星形（非矩形）· 8dp：左侧影子跟随真实轮廓，右侧被框成矩形</div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col items-center gap-2">
              <img
                data-shadow-contour="svg"
                src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath fill='%231a73e8' d='M50 4 L61 36 L95 36 L67 57 L78 91 L50 70 L22 91 L33 57 L5 36 L39 36 Z'/%3E%3C/svg%3E"
                width="86"
                height="86"
                alt="SVG 双光源真实轮廓"
                style={{ ...getMaterialShadowStyle(8) }}
              />
              <span className="font-mono text-[11px]" style={{ color: tokens.colors.textColorPrimary }}>SVG SourceAlpha · 真实轮廓</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <img
                data-shadow-contour="css"
                src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath fill='%231a73e8' d='M50 4 L61 36 L95 36 L67 57 L78 91 L50 70 L22 91 L33 57 L5 36 L39 36 Z'/%3E%3C/svg%3E"
                width="86"
                height="86"
                alt="CSS 盒阴影轮廓"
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
          title="07. AOSP 源码移植清单与真实边界说明"
          aospRef="android-8.1.0_r1 (frameworks/base) & material-components-android 1.4.0"
          boundaryNote="Every token and dimension above is sourced directly from AOSP XML/Java resources. The audit below separates exact ports, MD2-only version boundaries, and ONE genuine Web platform boundary (RenderThread shadows). Shadows now use SVG dual-light filters on the real alpha contour (第 43 轮); the four former scope-cuts are fully wired as web-native."
        />

        <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
          <span className="font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>工作区归档：./aosp-material-port.zip</span>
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
              <span>下载源码包</span>
            </a>
          </div>
        </div>

        <MaterialCard outlined className="md-scroll-bound">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
                <th className="py-2.5 px-4 text-xs font-medium" style={{ color: tokens.colors.textColorSecondary }}>组件 / 包</th>
                <th className="py-2.5 px-4 text-xs font-medium" style={{ color: tokens.colors.textColorSecondary }}>AOSP 一代源码</th>
                <th className="py-2.5 px-4 text-xs font-medium" style={{ color: tokens.colors.textColorSecondary }}>AOSP / MDC 二代源码</th>
                <th className="py-2.5 px-4 text-xs font-medium" style={{ color: tokens.colors.textColorSecondary }}>状态与网页端真实边界说明</th>
              </tr>
            </thead>
            <tbody>
              {AOSP_PORT_MANIFEST.map((entry) => (
                <tr key={entry.component} style={{ borderBottom: `1px solid ${tokens.colors.dividerColor}` }}>
                  <td className="py-3 px-4 text-sm font-medium whitespace-nowrap">
                    {entry.component}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs" style={{ color: tokens.colors.textColorSecondary }}>
                    {entry.md1Source || 'AOSP 一代未包含'}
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
        title={isMd1 ? '一代警告对话框' : 'Material 警告对话框（二代）'}
        body={`Rendered with ${tokens.shape.dialogCornerDp}dp corner radius, ${tokens.dimens.dialogPaddingDp}dp padding, ${tokens.elevation.dialogDp}dp elevation, and ${tokens.colors.scrimColor} modal scrim directly from AOSP.`}
        confirmLabel="Accept"
        cancelLabel="Cancel"
        onConfirm={() => {
          setSnackbarMsg('对话框已确认');
          setSnackbarOpen(true);
        }}
        onClose={() => setDialogOpen(false)}
      />

      <MaterialBottomSheet
        open={sheetOpen}
        title="模态底部抽屉（最宽 640dp）"
        onClose={() => setSheetOpen(false)}
      >
        <div className="divide-y" style={{ borderColor: tokens.colors.dividerColor }}>
          <MaterialListItem
            primaryText="分享 AOSP 移植版"
            secondaryText="导出一代 / 二代令牌"
            leading={<Share2 size={20} />}
            onClick={() => {
              setSheetOpen(false);
              setSnackbarMsg('共用 AOSP 令牌');
              setSnackbarOpen(true);
            }}
          />
          <MaterialListItem
            primaryText="查看高程叠加提供器"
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
        dimBackground={snackbarDim}
        actionLabel="Undo"
        onAction={() => setSnackbarOpen(false)}
        onClose={() => setSnackbarOpen(false)}
      />
    </div>
  );
};
