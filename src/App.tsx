import React, { useState } from 'react';
import { getMaterialShadowStyle, MaterialShadowDefs } from './aosp/shadowFilter';
import { Moon, Sun } from 'lucide-react';
import { MaterialThemeProvider, useMaterialTheme } from './aosp/MaterialThemeContext';
import { MaterialGeneration, MaterialThemeMode } from './aosp/tokens';
import { ShowcaseSections } from './components/ShowcaseSections';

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
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <a
          href="#tokens"
          className="text-lg font-medium tracking-tight whitespace-nowrap shrink-0"
          style={{ color: barFg }}
        >
          AOSP Material Port
        </a>

        {/* Generation Switcher (MD1 vs MD2) + Quick Section Links */}
        <div className="flex items-center gap-6 min-w-0">
          <div
            role="group"
            aria-label="Material Design Generation"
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
              className="px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                borderRadius: `${Math.max(2, tokens.shape.buttonCornerDp - 1)}px`,
                backgroundColor: generation === 'md1' ? activePillBg : 'transparent',
                color: generation === 'md1' ? activePillFg : barFg,
              }}
            >
              Material 1 (AOSP 8.1)
            </button>
            <button
              type="button"
              onClick={() => setGeneration('md2')}
              className="px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              style={{
                borderRadius: `${Math.max(2, tokens.shape.buttonCornerDp - 1)}px`,
                backgroundColor: generation === 'md2' ? activePillBg : 'transparent',
                color: generation === 'md2' ? activePillFg : barFg,
              }}
            >
              Material 2 (MDC 1.4)
            </button>
          </div>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
            {[
              { href: '#tokens', label: 'Tokens' },
              { href: '#inputs', label: 'Inputs' },
              { href: '#surfaces', label: 'Surfaces' },
              { href: '#navigation', label: 'Navigation' },
              { href: '#overlays', label: 'Pickers' },
              { href: '#manifest', label: 'Source' },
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
          aria-label="Toggle light and dark Material theme"
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          style={{
            borderRadius: `${tokens.shape.buttonCornerDp}px`,
            border: `1px solid ${
              !isMd1 && mode === 'light' ? 'rgba(255,255,255,0.35)' : tokens.colors.dividerColor
            }`,
            color: barFg,
          }}
        >
          {mode === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          <span>{mode === 'light' ? 'Light Theme' : 'Dark Theme'}</span>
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

  return (
    <div
      className="min-h-screen transition-colors duration-200"
      style={{
        backgroundColor: tokens.colors.colorBackground,
        color: tokens.colors.textColorPrimary,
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

  return (
    <MaterialThemeProvider generation={generation} mode={mode}>
      <MaterialShadowDefs />
      <MaterialThemedShell
        generation={generation}
        setGeneration={setGeneration}
        mode={mode}
        setMode={setMode}
      />
    </MaterialThemeProvider>
  );
}
