/**
 * MD1 / MD2 drop-in 自包含自检 · 零依赖（第 51 轮）
 *
 * 复制到新项目后直接跑：
 *   node src/drop-in/verify.mjs
 * 只检查「复制过来的这个目录」自身是否闭合，不依赖仓库其它文件、不依赖 npm 包。
 * 失败退出码 1。
 *
 * 与仓库级 `npm run verify:dropin` 的分工：
 *   · 本脚本 = 随包携带，验 drop-in 自身（import / 导出 / 图标 / CSS）
 *   · verify:dropin.cjs = 仓库级，额外验 src/ 转发壳与 CSS 双份一致性
 */
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const DI = dirname(fileURLToPath(import.meta.url));
const errors = [];
const facts = {};
const ok = (c, msg) => { if (!c) errors.push(msg); };
const rel = (p) => relative(DI, p).split('\\').join('/');

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.isFile()) acc.push(p);
  }
  return acc;
}

const files = walk(DI).filter((p) => !p.endsWith('verify.mjs'));
facts.files = files.length;

// ① 关键文件齐全
for (const f of ['index.ts', 'README.md', 'example.tsx',
                 'aosp/tokens.ts', 'aosp/tokens.generated.css',
                 'aosp/MaterialThemeContext.tsx', 'aosp/shadowFilter.tsx',
                 'aosp/webCaps.ts', 'aosp/avdPaths.ts',
                 'icons/index.tsx', 'components/material/MaterialButton.tsx']) {
  ok(existsSync(join(DI, f)), '缺文件 ' + f);
}

// ② 全部相对 import 可解析、零 @/ 别名、零 npm 图标包
const tsFiles = files.filter((p) => /\.(ts|tsx)$/.test(p));
let importCount = 0;
for (const f of tsFiles) {
  let s = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  ok(!/from\s*['"]lucide-react['"]/.test(s), `${rel(f)} 残留 lucide-react`);
  ok(!/from\s*['"]@\//.test(s), `${rel(f)} 残留 @/ 别名`);
  const re = /(?:from\s+|import\s*)['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(s))) {
    const spec = m[1];
    if (!spec.startsWith('.')) continue;
    importCount++;
    const p = resolve(dirname(f), spec);
    const cands = [p, p + '.ts', p + '.tsx', p + '.css', join(p, 'index.ts'), join(p, 'index.tsx')];
    ok(cands.some((c) => existsSync(c) && statSync(c).isFile()), `${rel(f)} 悬空 import → ${spec}`);
  }
}
facts.importsChecked = importCount;

// ③ 聚合入口导出目标存在
const idx = readFileSync(join(DI, 'index.ts'), 'utf8');
const targets = [...idx.matchAll(/export \* from '\.\/([^']+)'/g)].map((m) => m[1]);
facts.aggregateExports = targets.length;
for (const e of targets) {
  const p = join(DI, e);
  ok([p + '.ts', p + '.tsx', join(p, 'index.ts'), join(p, 'index.tsx')]
       .some((c) => existsSync(c)), `index.ts 导出目标缺失 → ${e}`);
}

// ④ 组件实现文件全部被 index 聚合（不留孤岛）
const stems = new Set(tsFiles.map((p) => rel(p).replace(/\.(ts|tsx)$/, '')));
const exported = new Set(targets);
const islands = [...stems].filter((s) => !exported.has(s) && !/^index$|^example$|^icons\/index$/.test(s));
facts.islands = islands;
ok(islands.length === 0, 'index.ts 未聚合: ' + islands.join(', '));

// ⑤ CSS 令牌随包存在且含变量声明
const css = readFileSync(join(DI, 'aosp/tokens.generated.css'), 'utf8');
facts.cssVars = (css.match(/--md-[a-z0-9-]+:/g) || []).length;
ok(facts.cssVars > 100, 'tokens.generated.css 变量声明不足');

if (errors.length) {
  console.error(`  ❌ drop-in 自检失败 ${errors.length} 项`);
  errors.forEach((e) => console.error('     - ' + e));
  process.exit(1);
}
console.log(`  ✅ drop-in 自检 · ${facts.files} 文件 · ${facts.importsChecked} 个相对 import · ` +
            `${facts.aggregateExports} 条聚合导出 · ${facts.cssVars} 个 CSS 变量 · ` +
            `0 悬空 / 0 别名 / 0 孤岛`);
