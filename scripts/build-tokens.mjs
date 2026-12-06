/**
 * 令牌同源生成器（第 45 轮 · 易迁移性）
 *
 * 真源唯一：drop-in/aosp/tokens.ts 的 AOSP_TOKENS（第 51 轮起，src 为转发壳）。
 * 用 Node 24 原生 --experimental-strip-types 直接 import .ts，无 esbuild /
 * 无 ts-node / 无第三方依赖，保证三份产物永不漂移。
 *
 *   npm run tokens
 *     → src/aosp/tokens.generated.css   CSS 自定义属性（React 应用自己 import）
 *     → public/tokens.css               纯 CSS 副本，任何框架 / 原生 HTML 直接 <link>
 *     → public/tokens.json              W3C Design Tokens (DTCG) 格式
 *     → public/tokens.manifest.json     生成元数据（源 hash / 变量数 / 4 主题）
 *
 * 运行：node --experimental-strip-types scripts/build-tokens.mjs
 */
import { AOSP_TOKENS } from '../drop-in/aosp/tokens.ts';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'drop-in/aosp/tokens.ts');
const srcHash = createHash('sha256').update(readFileSync(SRC)).digest('hex').slice(0, 16);

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const px = (n) => `${n}px`;
const num = (n) => String(n);

/** 颜色令牌 → --md-color-*；同时给高频项建无前缀别名 */
const COLOR_ALIAS = {
  colorPrimary: 'primary', colorOnPrimary: 'on-primary',
  colorSecondary: 'secondary', colorOnSecondary: 'on-secondary',
  colorSurface: 'surface', colorOnSurface: 'on-surface',
  colorBackground: 'background', colorOnBackground: 'on-background',
  colorError: 'error', colorOnError: 'on-error',
};

function declarations(t) {
  const out = [];
  const push = (k, v) => out.push(`    --md-${k}: ${v};`);
  for (const [k, v] of Object.entries(t.colors)) {
    // colorPrimary → --md-color-primary（不写成 --md-color-color-primary）
    // dividerColor → --md-color-divider-color（非 color 前缀者保持完整）
    const base = k.startsWith('color') ? k.slice(5) : k;
    const name = `color-${kebab(base.charAt(0).toLowerCase() + base.slice(1))}`;
    push(name, v);
    if (COLOR_ALIAS[k]) push(COLOR_ALIAS[k], v);
  }
  for (const [k, v] of Object.entries(t.alphas)) push(`alpha-${kebab(k)}`, num(v));
  for (const [k, v] of Object.entries(t.shape)) push(`shape-${kebab(k)}`, px(v));
  for (const [k, v] of Object.entries(t.elevation)) {
    if (typeof v === 'number') push(`elevation-${kebab(k)}`, num(v));
    else if (typeof v === 'string') push(`elevation-${kebab(k)}`, v);
    else push(`elevation-${kebab(k)}-enabled`, v ? '1' : '0');
  }
  for (const [k, v] of Object.entries(t.dimens)) push(`dimen-${kebab(k)}`, px(v));
  // 排版：只导出会用得到的尺寸/字重/字距，避免 40+ 档污染变量表
  for (const [name, st] of Object.entries(t.typography)) {
    for (const field of ['body1', 'body2', 'button', 'caption', 'subtitle1', 'headline6']) {
      if (name !== field) continue;
      push(`type-${kebab(name)}-size`, px(st.fontSizePx));
      push(`type-${kebab(name)}-weight`, num(st.fontWeight));
      push(`type-${kebab(name)}-tracking`, `${st.letterSpacingEm}em`);
      push(`type-${kebab(name)}-line-height`, px(st.lineHeightPx));
    }
  }
  return out;
}

/** 派生层：用 Web 原生 color-mix / calc 表达状态层与高程，零 JS */
const DERIVED = `    /* 派生层：Web 原生 color-mix() / calc()，换主色只改上面一个变量 */
    --md-state-hover: color-mix(in srgb, var(--md-color-primary) calc(var(--md-alpha-ripple-hovered) * 100%), transparent);
    --md-state-focus: color-mix(in srgb, var(--md-color-primary) calc(var(--md-alpha-ripple-focused) * 100%), transparent);
    --md-state-pressed: color-mix(in srgb, var(--md-color-primary) calc(var(--md-alpha-ripple-pressed) * 100%), transparent);
    --md-state-selected: color-mix(in srgb, var(--md-primary) calc(var(--md-alpha-highlight-colored) * 100%), transparent);
    --md-on-surface-secondary: color-mix(in srgb, var(--md-color-on-surface) calc(var(--md-alpha-secondary-content) * 100%), transparent);
    --md-on-surface-disabled: color-mix(in srgb, var(--md-color-on-surface) calc(var(--md-alpha-disabled) * 100%), transparent);`;

const header = `/* ==========================================================================
 * AOSP Material MD1 / MD2 令牌 · CSS 自定义属性（自动生成，请勿手改）
 * 真源：src/aosp/tokens.ts  sha256:${srcHash}
 * 生成：npm run tokens（Node 24 --experimental-strip-types，零第三方依赖）
 *
 * 迁移用法（零框架 / 零 JS）：
 *   <html data-generation="md2" data-theme-mode="dark">
 *     <link rel="stylesheet" href="tokens.css">
 *   然后直接用 var(--md-primary) / var(--md-surface) / var(--md-color-on-primary) …
 *
 * 主题切换只需改根元素的两个 data 属性；color-scheme 同步驱动原生控件
 * （滚动条、input、select、::selection）走系统暗色，无需额外 JS。
 * ========================================================================== */

`;

const blocks = [];
const themes = [
  ['md1', 'light'], ['md1', 'dark'], ['md2', 'light'], ['md2', 'dark'],
];
for (const [g, m] of themes) {
  const t = AOSP_TOKENS[g][m];
  const sel = `[data-generation="${g}"][data-theme-mode="${m}"]`;
  const lines = [...declarations(t), '', DERIVED,
    `    color-scheme: ${m};`,
  ];
  blocks.push(`${sel} {\n${lines.join('\n')}\n}`);
}
// 兜底：未标注属性的根元素默认 MD1 light，保证纯 HTML 片段也有值
const def = AOSP_TOKENS.md1.light;
blocks.unshift(`:root {\n${[...declarations(def), '', DERIVED, '    color-scheme: light;'].join('\n')}\n}`);

// 原生能力收敛：强制颜色 / 高对比 / 减少动效
const tail = `
/* 系统偏好收敛：把这些交给浏览器，而不是 JS 分支 */
@media (forced-colors: active) {
  :root, [data-generation] { --md-state-hover: Highlight; --md-state-focus: Highlight; }
}
@media (prefers-reduced-motion: reduce) {
  :root, [data-generation] { --md-motion-duration: 0ms; }
}
:root, [data-generation] { --md-motion-duration: 200ms; }
`;

const css = header + blocks.join('\n\n') + '\n' + tail;
writeFileSync(join(ROOT, 'src/aosp/tokens.generated.css'), css, 'utf8');
// 第 51 轮：drop-in 自带同一份 CSS，两份由同一生成器产出，逐字一致（非第二份实现）。
mkdirSync(join(ROOT, 'drop-in/aosp'), { recursive: true });
writeFileSync(join(ROOT, 'drop-in/aosp/tokens.generated.css'), css, 'utf8');
mkdirSync(join(ROOT, 'public'), { recursive: true });
writeFileSync(join(ROOT, 'public/tokens.css'), css, 'utf8');

// ---- W3C Design Tokens (DTCG) ----
function dtcgValue(v, k) {
  if (typeof v === 'number') {
    if (/dp|^elevation|corner|height|width|size|padding|inset|radius|target/i.test(k)) return { $value: v, $type: 'dimension', $unit: 'px' };
    return { $value: v, $type: 'number' };
  }
  if (typeof v === 'string' && /^(#|rgba?\(|transparent)/.test(v)) return { $value: v, $type: 'color' };
  return { $value: v, $type: 'string' };
}
const dtcg = {
  $description: 'AOSP Material Design 1 (android-8.1.0_r1) & Material Design 2 (MDC 1.4.0) tokens',
  $source: 'drop-in/aosp/tokens.ts',
  $sourceSha256Prefix: srcHash,
  $schema: 'https://tr.designtokens.org/format/',
};
for (const [g, m] of themes) {
  const t = AOSP_TOKENS[g][m];
  const group = {};
  for (const section of ['colors', 'alphas', 'shape', 'elevation', 'dimens']) {
    const sub = {};
    for (const [k, v] of Object.entries(t[section])) sub[kebab(k)] = dtcgValue(v, k);
    group[section] = sub;
  }
  dtcg[`${g}-${m}`] = { $description: `${t.aospThemeName} · ${t.aospSourceRef}`, ...group };
}
writeFileSync(join(ROOT, 'public/tokens.json'), JSON.stringify(dtcg, null, 2) + '\n', 'utf8');

// ---- manifest ----
const varCount = (css.match(/--md-[a-z0-9-]+:/g) || []).length;
writeFileSync(join(ROOT, 'public/tokens.manifest.json'), JSON.stringify({
  source: 'drop-in/aosp/tokens.ts', sourceSha256Prefix: srcHash,
  generatedAt: new Date().toISOString(),
  themes, cssVariableDeclarations: varCount,
  outputs: ['src/aosp/tokens.generated.css', 'drop-in/aosp/tokens.generated.css', 'public/tokens.css', 'public/tokens.json'],
}, null, 2) + '\n', 'utf8');

console.log(`  ✅ tokens.css / tokens.generated.css / tokens.json / tokens.manifest.json`);
console.log(`     源 sha256=${srcHash} · 变量声明 ${varCount} 处 · 主题 ${themes.length} 组`);
