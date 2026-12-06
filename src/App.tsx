import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { getMaterialShadowStyle, MaterialShadowDefs } from './aosp/shadowFilter';
import { Moon, Sun } from '../drop-in/icons';
import { MaterialThemeProvider, useMaterialTheme } from './aosp/MaterialThemeContext';
import { MaterialGeneration, MaterialThemeMode } from './aosp/tokens';
import { ShowcaseSections } from './components/ShowcaseSections';
import {
  CSS_D_MORPH_SUPPORTED,
  VIEW_TRANSITIONS_SUPPORTED,
  prefersReducedMotion,
  webCapabilitySnapshot,
} from './aosp/webCaps';

const TopGenerationBar: React.FC<{
  generation: MaterialGeneration;
  setGeneration: (g: MaterialGeneration) => void;
  mode: MaterialThemeMode;
  setMode: (m: MaterialThemeMode) => void;
}> = ({ generation, setGeneration, mode, setMode }) => {
  const { tokens, getSurfaceAtElevation } = useMaterialTheme();
  const isMd1 = generation === 'md1';

  const barBg =
    !isMd1 && mode === 'dark'
      ? getSurfaceAtElevation(4)
      : isMd1
        ? tokens.colors.colorPrimary
        : tokens.colors.colorPrimary;

  const barFg =
    !isMd1 && mode === 'dark' ? tokens.colors.textColorPrimary : tokens.colors.colorOnPrimary;

  const activePillBg =
    !isMd1 && mode === 'dark'
      ? tokens.colors.colorPrimary
      : isMd1
        ? tokens.colors.colorSecondary
        : '#FFFFFF';

  const activePillFg =
    !isMd1 && mode === 'dark'
      ? tokens.colors.colorOnPrimary
      : isMd1
        ? tokens.colors.colorOnSecondary
        : tokens.colors.colorPrimary;

  return (
    <header
      className="sticky top-0 z-40 w-full transition-colors duration-200"
      style={{
        backgroundColor: barBg,
        color: barFg,
        ...getMaterialShadowStyle(tokens.elevation.appBarDp),
      }}
    >
      <div className="max-w-[1280px] mx-auto px-3 sm:px-4 md:px-6 min-h-16 py-2 md:py-0 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4">
        {/* Brand */}
        <a
          href="#tokens"
          className="text-base sm:text-lg font-medium tracking-tight whitespace-nowrap shrink-0"
          style={{ color: barFg }}
        >
          <span className="hidden sm:inline">AOSP Material 移植馆</span>
          <span className="sm:hidden">AOSP 移植</span>
        </a>

        {/* Generation Switcher (MD1 vs MD2) + Quick Section Links */}
        <div className="flex items-center gap-2 sm:gap-6 min-w-0">
          <div
            role="group"
            aria-label="设计语言版本"
            className="inline-flex p-0.5 shrink-0"
            style={{
              borderRadius: `${tokens.shape.buttonCornerDp}px`,
              backgroundColor:
                mode === 'dark' || !isMd1 ? 'rgba(0, 0, 0, 0.22)' : 'rgba(0, 0, 0, 0.08)',
            }}
          >
            <button
              type="button"
              onClick={() => setGeneration('md1')}
              data-generation-switch="md1"
              className="px-2 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                borderRadius: `${Math.max(2, tokens.shape.buttonCornerDp - 1)}px`,
                backgroundColor: generation === 'md1' ? activePillBg : 'transparent',
                color: generation === 'md1' ? activePillFg : barFg,
              }}
            >
              <span className="hidden sm:inline">一代设计（AOSP 8.1）</span>
              <span className="sm:hidden">一代</span>
            </button>
            <button
              type="button"
              onClick={() => setGeneration('md2')}
              data-generation-switch="md2"
              className="px-2 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                borderRadius: `${Math.max(2, tokens.shape.buttonCornerDp - 1)}px`,
                backgroundColor: generation === 'md2' ? activePillBg : 'transparent',
                color: generation === 'md2' ? activePillFg : barFg,
              }}
            >
              <span className="hidden sm:inline">二代设计（MDC 1.4）</span>
              <span className="sm:hidden">二代</span>
            </button>
          </div>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
            {[
              { href: '#tokens', label: '设计令牌' },
              { href: '#inputs', label: '输入控件' },
              { href: '#surfaces', label: '表面与浮层' },
              { href: '#navigation', label: '导航' },
              { href: '#overlays', label: '选择器' },
              { href: '#manifest', label: '源码' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap shrink-0 opacity-85 hover:opacity-100 hover:underline underline-offset-4 transition-opacity"
                style={{ color: barFg }}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        {/* Light / Dark Theme Mode Toggle */}
        <button
          type="button"
          onClick={() => setMode(mode === 'light' ? 'dark' : 'light')}
          data-theme-toggle="true"
          aria-label="切换浅色 / 深色主题"
          aria-pressed={mode === 'dark'}
          data-theme-mode={mode}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          style={{
            borderRadius: `${tokens.shape.buttonCornerDp}px`,
            border: `1px solid ${
              !isMd1 && mode === 'light' ? 'rgba(255,255,255,0.35)' : tokens.colors.dividerColor
            }`,
            color: barFg,
          }}
        >
          {mode === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          <span className="hidden sm:inline">{mode === 'light' ? '浅色主题' : '深色主题'}</span>
        </button>
      </div>
    </header>
  );
};

const MaterialThemedShell: React.FC<{
  generation: MaterialGeneration;
  setGeneration: (g: MaterialGeneration) => void;
  mode: MaterialThemeMode;
  setMode: (m: MaterialThemeMode) => void;
}> = ({ generation, setGeneration, mode, setMode }) => {
  const { tokens } = useMaterialTheme();
  void tokens; // 组件主体改由 CSS 变量驱动，保留 context 以维持子树语义

  return (
    <div
      className="min-h-screen transition-colors duration-200 md-theme-root"
      data-generation={generation}
      data-theme-mode={mode}
      style={{
        backgroundColor: 'var(--md-color-background)',
        color: 'var(--md-color-on-background)',
      }}
    >
      <TopGenerationBar
        generation={generation}
        setGeneration={setGeneration}
        mode={mode}
        setMode={setMode}
      />
      <main>
        <ShowcaseSections />
      </main>
    </div>
  );
};

export default function App() {
  const [generation, setGeneration] = useState<MaterialGeneration>('md1');
  const [mode, setMode] = useState<MaterialThemeMode>('light');

  // 同步到 <html>：让 :root 的 CSS 令牌与 color-scheme 一并跟随主题，
  // 滚动条 / input / select / ::selection 由浏览器原生切暗，无需额外 JS。
  // 同时把能力探测结果挂到根节点，CSS 层据此做渐进增强（不写 UA 分支）。
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.generation = generation;
    el.dataset.themeMode = mode;
    el.dataset.cssDMorph = String(CSS_D_MORPH_SUPPORTED);
    el.dataset.webCaps = JSON.stringify(webCapabilitySnapshot());
  }, [generation, mode]);

  // 取舍说明（第 45 轮）：View Transitions 能力已探测（VIEW_TRANSITIONS_SUPPORTED）
  // 且 ::view-transition-* 规则已就位，但**不把 setState 塞进 VT 回调**。
  // 实测 Chrome 153 / headless 下 VT 回调异步、且页面不可见时可能不执行，
  // 会让主题状态滞后一拍（自动化与 a11y 读到旧值）。状态即时性是硬要求，
  // 因此这里同步 commit；视觉平滑由 CSS 变量的 200ms transition +
  // color-scheme 原生接管，VT 规则留给后续非状态型场景。
  // 这是「逼近 Web 极限」与「不牺牲正确性」之间的明确取舍，见 AUDIT-R45.md。
  void VIEW_TRANSITIONS_SUPPORTED;
  void prefersReducedMotion;
  void flushSync;
  const changeGeneration = (g: MaterialGeneration) => setGeneration(g);
  const changeMode = (m: MaterialThemeMode) => setMode(m);

  return (
    <MaterialThemeProvider generation={generation} mode={mode}>
      <MaterialShadowDefs />
      <MaterialThemedShell
        generation={generation}
        setGeneration={changeGeneration}
        mode={mode}
        setMode={changeMode}
      />
    </MaterialThemeProvider>
  );
}
