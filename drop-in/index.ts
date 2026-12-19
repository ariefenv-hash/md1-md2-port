/**
 * MD1 / MD2 Port · 自包含 drop-in 入口（第 51 轮）
 *
 * 用法：把整个 drop-in/ 目录复制到新项目的任意子目录，
 *   import { MaterialButton, AOSP_TOKENS, MaterialThemeProvider } from './drop-in';
 *   import './drop-in/aosp/tokens.generated.css';
 * 只依赖 react / react-dom；不依赖 lucide-react、Vite alias、Tailwind 或本仓其它文件。
 */

/* 设计令牌 / 主题 / 阴影引擎 / 能力探测 / AVD 路径 */
export * from './aosp/tokens';
export * from './aosp/MaterialThemeContext';
export * from './aosp/shadowFilter';
export * from './aosp/webCaps';
export * from './aosp/avdPaths';
export * from './aosp/systemOverscrollComponents';
export * from './aosp/systemProgressComponents';

/* 内联图标（自绘简化，零 npm 图标包） */
export * from './icons';

/* 组件 */
export * from './components/material/MaterialAdvancedMD2';
export * from './components/material/MaterialButton';
export * from './components/material/MaterialCardsAndLists';
export * from './components/material/MaterialDropdownAndSearch';
export * from './components/material/MaterialFAB';
export * from './components/material/MaterialFeedbackAndPickers';
export * from './components/material/MaterialNavigation';
export * from './components/material/MaterialPickersAndListsExtended';
export * from './components/material/MaterialSelectionControls';
export * from './components/material/MaterialSliderAndProgress';
export * from './components/material/MaterialTextField';
export * from './components/material/MaterialSwipeRefresh';
export * from './components/material/MaterialEdgeGlow';
export * from './components/material/Ripple';
