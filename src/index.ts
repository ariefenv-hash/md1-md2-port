/**
 * AOSP Material MD1 / MD2 Port · 单一入口（第 45 轮 · 易迁移性）
 *
 * 迁移到别的 React / TS 项目时，只需要：
 *   import { MaterialThemeProvider, MaterialSwitch, AOSP_TOKENS } from '<this>/src';
 *   import '<this>/src/aosp/tokens.generated.css';
 *
 * 零框架项目不需要本文件，直接 <link rel="stylesheet" href="tokens.css">，
 * 见 public/examples/vanilla.html 与 docs/MIGRATION.md。
 */

/* 令牌与主题 */
export * from './aosp/tokens';
export * from './aosp/MaterialThemeContext';
export * from './aosp/shadowFilter';

/* 组件（每个文件自洽，可单独复制） */
export * from './components/material/Ripple';
export * from './components/material/MaterialButton';
export * from './components/material/MaterialFAB';
export * from './components/material/MaterialCardsAndLists';
export * from './components/material/MaterialSelectionControls';
export * from './components/material/MaterialTextField';
export * from './components/material/MaterialSliderAndProgress';
export * from './components/material/MaterialNavigation';
export * from './components/material/MaterialDropdownAndSearch';
export * from './components/material/MaterialFeedbackAndPickers';
export * from './components/material/MaterialPickersAndListsExtended';
export * from './components/material/MaterialAdvancedMD2';

/* 展示页（整站搬迁时才需要） */
export { ShowcaseSections } from './components/ShowcaseSections';
