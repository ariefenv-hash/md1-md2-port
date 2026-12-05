import React, { createContext, useContext, useMemo } from 'react';
import {
  AOSP_TOKENS,
  MaterialGeneration,
  MaterialThemeMode,
  MaterialTokenSet,
  resolveElevatedSurfaceColor,
} from './tokens';

interface MaterialThemeContextValue {
  generation: MaterialGeneration;
  mode: MaterialThemeMode;
  tokens: MaterialTokenSet;
  getSurfaceAtElevation: (dp: number) => string;
}

const MaterialThemeContext = createContext<MaterialThemeContextValue | null>(null);

export const MaterialThemeProvider: React.FC<{
  generation: MaterialGeneration;
  mode: MaterialThemeMode;
  children: React.ReactNode;
}> = ({ generation, mode, children }) => {
  const value = useMemo<MaterialThemeContextValue>(() => {
    const tokens = AOSP_TOKENS[generation][mode];
    return {
      generation,
      mode,
      tokens,
      getSurfaceAtElevation: (dp: number) =>
        resolveElevatedSurfaceColor(
          tokens.colors.colorSurface,
          dp,
          tokens.elevation.overlayEnabled,
          tokens.elevation.overlayColor
        ),
    };
  }, [generation, mode]);

  return (
    <MaterialThemeContext.Provider value={value}>
      {children}
    </MaterialThemeContext.Provider>
  );
};

export function useMaterialTheme(): MaterialThemeContextValue {
  const ctx = useContext(MaterialThemeContext);
  if (!ctx) {
    throw new Error('useMaterialTheme must be used inside MaterialThemeProvider');
  }
  return ctx;
}
