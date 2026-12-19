// 第 50 轮 · 全量元审计（静态一致性核查，零浏览器依赖）
// 覆盖：真源副本与两代差异 / MDC 参考 / 脚本入口 / 证据 JSON / 过时技术词 /
//       pathData 常量 / 文档数字 / dist↔public / CSS 结构 / 组件结构 / 明文泄露
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'docs/verify-audit.json');
const R = path.join(ROOT, 'docs/reference/aosp-11.0.0_r48');

const out = { checks: [], errors: [] };
const rec = (k, ok, x) => { out.checks.push({ k, ok, x }); if (!ok) console.log('  ❌', k, String(JSON.stringify(x) ?? '').slice(0, 320)); };
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const exists = f => fs.existsSync(path.join(ROOT, f));

// ── 1. 真源副本完整性 ────────────────────────────────────────────────
const a11 = fs.readdirSync(R).filter(n => n.endsWith('.xml') && !n.includes('.android-8.1.0_r1.')).sort();
const a81 = fs.readdirSync(R).filter(n => n.endsWith('.android-8.1.0_r1.xml')).sort();
rec('A11 真源 31 份', a11.length === 31, a11.length);
rec('A8.1 对照 31 份', a81.length === 31, a81.length);
const stubs = a11.concat(a81).filter(n => {
  const s = fs.readFileSync(path.join(R, n), 'utf8');
  return s.length < 80 || s.includes('404: Not Found');
});
rec('无 404 假文件 / 空文件', stubs.length === 0, stubs);
const missingPairs = a11.filter(n => !a81.includes(n.replace('.xml', '.android-8.1.0_r1.xml')));
rec('每份 A11 真源都有 A8.1 对照', missingPairs.length === 0, missingPairs);

const identical = [], different = [];
for (const n of a11) {
  const a = fs.readFileSync(path.join(R, n.replace('.xml', '.android-8.1.0_r1.xml')));
  const c = fs.readFileSync(path.join(R, n));
  (a.equals(c) ? identical : different).push(n);
}
rec('A8.1↔A11 逐字节一致 30 份', identical.length === 30, identical.length);
rec('实质差异恰 1 份且为 switch_track_material.xml',
  different.length === 1 && different[0] === 'switch_track_material.xml', different);
const cov = JSON.parse(fs.readFileSync(path.join(R, 'COVERAGE.json'), 'utf8'));
rec('COVERAGE.json 与磁盘一致（identical/different）',
  cov.identical.length === identical.length && cov.different.join() === different.join() &&
  cov.a11_files === a11.length && cov.a81_pairs === a81.length,
  { json: [cov.a11_files, cov.a81_pairs, cov.identical.length, cov.different], disk: [a11.length, a81.length, identical.length, different] });
const d81 = fs.readFileSync(path.join(R, 'switch_track_material.android-8.1.0_r1.xml'), 'utf8');
const d11 = fs.readFileSync(path.join(R, 'switch_track_material.xml'), 'utf8');
rec('差异内容符合 AOSP 演进（selector → layer-list 14dp/7dp/4dp）',
  d81.includes('<selector') && d11.includes('<layer-list') &&
  d11.includes('14dp') && d11.includes('7dp') && d11.includes('4dp'),
  { a81: d81.includes('<selector'), a11: d11.includes('<layer-list') });
const cPair = ['switch_track_material.color.xml', 'switch_track_material.color.android-8.1.0_r1.xml']
  .map(n => fs.readFileSync(path.join(R, n)));
rec('res/color 轨道色表两代逐字节一致', cPair[0].equals(cPair[1]), '');
for (const n of ['btn_radio_to_off_mtrl_animation_interpolator_0.xml',
                 'btn_radio_to_on_mtrl_animation_interpolator_0.xml']) {
  rec(`补入真实 interpolator ${n}`, a11.includes(n) && a81.includes(n.replace('.xml', '.android-8.1.0_r1.xml')), '');
}
rec('COVERAGE.md 人可读清单存在且含更正说明',
  exists('docs/reference/aosp-11.0.0_r48/COVERAGE.md') &&
  rd('docs/reference/aosp-11.0.0_r48/COVERAGE.md').includes('30'), '');

// ── 2. MDC 参考 ──────────────────────────────────────────────────────
const mdc = fs.readdirSync(path.join(ROOT, 'docs/reference/mdc-1.4.0')).filter(n => n.endsWith('.xml'));
rec('MDC 1.4.0 真源 47 份', mdc.length === 47, mdc.length);
for (const n of ['checkbox-styles.xml', 'radiobutton-styles.xml', 'switchmaterial-dimens.xml']) {
  rec(`MDC 关键样式存在 ${n}`, mdc.includes(n), '');
}

// ── 3. 脚本入口 ↔ 文件 ───────────────────────────────────────────────
const pkg = JSON.parse(rd('package.json'));
const referenced = [];
for (const [k, v] of Object.entries(pkg.scripts)) {
  for (const m of v.matchAll(/(?:scripts|src)\/[\w./-]+\.(?:cjs|mjs|py|js|ts)/g)) referenced.push(m[0]);
}
const missRef = [...new Set(referenced)].filter(f => !exists(f));
rec('package.json 引用的脚本文件全部存在', missRef.length === 0, missRef);
const verifyFiles = fs.readdirSync(path.join(ROOT, 'scripts'))
  .filter(n => /^verify-.*\.(cjs|py)$/.test(n));
const noEntry = verifyFiles.filter(n => !Object.values(pkg.scripts).some(v => v.includes(n)));
rec('所有 verify 脚本都有 npm 入口', noEntry.length === 0, noEntry);
rec(`共 ${verifyFiles.length} 套验证脚本（含元审计，≥9）`,
  noEntry.length === 0 && verifyFiles.length >= 9, { n: verifyFiles.length, noEntry });

// ── 4. 证据 JSON ─────────────────────────────────────────────────────
const HISTORICAL = new Set(['verify-r42.json', 'verify-r43.json', 'verify-r51-dropin.json']);
// 浏览器套件（按首次引入轮次命名，内容始终为最近一次生产运行结果）
// 第 52 轮新增 verify-r52-ripple.json；第 64 轮新增 verify-r64-bound.json。
// 两者可在任意静态服务端口跑，
// url 由运行时决定，故列入 NO_URL（其余套件仍严格核对生产子路径）。
const BROWSER_SUITES = new Set([
  'verify-r45-responsive.json', 'verify-r45-tokens.json', 'verify-r45.json',
  'verify-r46-switch.json', 'verify-r47-avd.json', 'verify-r47-i18n.json',
  'verify-r48-checkbox.json', 'verify-r49-visual.json',
  'verify-r51-browser.json', 'verify-r52-ripple.json', 'verify-r64-bound.json',
]);
const NO_URL = new Set(['verify-r44.json', 'verify-r45-tokens.json',
  'verify-r51-browser.json', 'verify-r52-ripple.json']);
const PROD = 'http://127.0.0.1:5301/md1-md2-port/';
let total = 0;
const jsonFiles = fs.readdirSync(path.join(ROOT, 'docs')).filter(n => /^verify-.*\.json$/.test(n)).sort();
rec(`浏览器套件证据齐全（共 ${BROWSER_SUITES.size} 套）`, [...BROWSER_SUITES].every(f => jsonFiles.includes(f)),
  [...BROWSER_SUITES].filter(f => !jsonFiles.includes(f)));
for (const f of jsonFiles) {
  // 本脚本自己的输出即将被覆盖，跳过自引用检查（否则上次失败会污染本次结果）
  if (f === 'verify-audit.json') continue;
  const d = JSON.parse(rd('docs/' + f));
  if (HISTORICAL.has(f)) {
    rec(`${f} 为无 checks 数组的历史格式（保留原貌）`, !Array.isArray(d.checks), '');
    continue;
  }
  const bad = d.checks.filter(x => !x.ok).length;
  if (BROWSER_SUITES.has(f)) total += d.checks.length;
  rec(`${f} 0 失败`, bad === 0, { checks: d.checks.length, bad });
  if (!NO_URL.has(f)) rec(`${f} 来自生产子路径`, d.url === PROD, d.url);
}
rec(`浏览器套件合计项数 > 350（实测 ${total}）`, total > 350, total);

// ── 5. 过时技术词 / 页面可见文案 ─────────────────────────────────────
const UI_FILES = ['src/index.css', 'src/aosp/tokens.ts', 'src/components/material/MaterialSelectionControls.tsx'];
// 只禁止「肯定式」的过时描述；注释里「勾不是 trimPathEnd 描边」属正确的否定说明，
// 保留它比删掉更有价值，故用正则而非简单 includes。
const BANNED = [/trimPathEnd\s*0→1/, /stroke-dashoffset\s*trim/i, /从中心展开/, /勾用[^。]*trimPathEnd/];
for (const f of UI_FILES) {
  const s = rd(f);
  const hit = BANNED.filter(re => re.test(s)).map(String);
  rec(`${f} 无过时技术描述`, hit.length === 0, hit);
}
rec('CSS ① 注释明确否定 trimPathEnd 描边（第 49 轮口径）',
  /不是 trimPathEnd/.test(rd('src/index.css')) && /反向子路径/.test(rd('src/index.css')), '');
const notes = rd('drop-in/aosp/tokens.ts'); // 第 52 轮：R51 后 src/ 为转发壳，真源在 drop-in/
rec('页面移植清单 notes 已更新为第 49 轮口径',
  /第 49 轮/.test(notes) && /反向子路径/.test(notes) && !/stroke-dashoffset trimPathEnd/.test(notes), '');
rec('notes 如实标注开关轨道两代差异',
  /switch_track_material\.xml/.test(notes) && /并不逐字节一致|唯一一份/.test(notes), '');
const css = rd('src/index.css');
rec('circular progress 的 stroke-dashoffset 属正当用法且注释标明',
  /Indeterminate Circular Progress/.test(css) && css.includes('stroke-dashoffset: -124'), '');
rec('AUDIT.md 8.2 历史表格已标注被第 49 轮取代',
  rd('docs/AUDIT.md').includes('现已被第 49 轮取代'), '');
rec('AUDIT-R47 / R48 开头有第 50 轮审计指针',
  rd('docs/AUDIT-R47.md').slice(0, 300).includes('第 50 轮全量审计更正') &&
  rd('docs/AUDIT-R48.md').slice(0, 300).includes('第 50 轮全量审计更正'), '');

// ── 6. pathData 常量 ─────────────────────────────────────────────────
const ts = rd('drop-in/aosp/avdPaths.ts');
const baked = {};
for (const m of ts.matchAll(/(\w+):\s*\n\s*'(M [^']+)'/g)) baked[m[1]] = m[2];
rec('avdPaths.ts 导出 10 条真源 path', Object.keys(baked).length === 10, Object.keys(baked));
const cssPaths = [...css.matchAll(/d: path\("(M [^"]+)"\)/g)].map(m => m[1]);
const cbPaths = Object.entries(baked).filter(([k]) => k.startsWith('cb')).map(([, v]) => v);
rec('CSS 与 TS 的 8 条 morph path 逐字一致',
  cbPaths.length === 8 && cbPaths.every(v => cssPaths.includes(v)),
  { cb: cbPaths.length, missing: cbPaths.filter(v => !cssPaths.includes(v)).length });
try {
  const r = execFileSync('python3', ['scripts/gen-avd-paths.py', '--check'], { cwd: ROOT, encoding: 'utf8' });
  rec('gen-avd-paths.py --check 与真源一致', /一致/.test(r), r.trim().slice(0, 120));
} catch (e) { rec('gen-avd-paths.py --check 与真源一致', false, String(e.stdout || e.message).slice(0, 160)); }

// ── 7. CSS 结构（死选择器 / 终态一致） ───────────────────────────────
const DEAD = ['md-avd-check ', 'md-cb-fill', 'md-cb-arm', 'md-avd-radio-dot', 'md-avd-radio-ring', 'md-avd-radio-stroke'];
const deadHits = DEAD.filter(w => css.includes(w));
rec('CSS 无第 47/48 轮死选择器残留', deadHits.length === 0, deadHits);
const initD = [...css.matchAll(/\.is-init-(on|off)\.md-cb-(shape|hole)\s*\{\s*d: path\("([^"]+)"\)/g)]
  .map(m => m[3]);
// 取第一个 reduced-motion 块的完整文本，再提取其中全部 4 条 d 终态
const rmStart = css.indexOf('@media (prefers-reduced-motion: reduce)');
const rmBlock = css.slice(rmStart, css.indexOf('\n}', rmStart));
const rmD = [...rmBlock.matchAll(/d: path\("([^"]+)"\) !important/g)].map(m => m[1]);
const fbD = [...css.matchAll(/\[data-css-d-morph="false"\] \.md-cb-(?:shape|hole)\.is-(?:on|off)[^}]*d: path\("([^"]+)"\)/g)].map(m => m[1]);
rec('reduced-motion 4 条 d 终态与 is-init 一致',
  rmD.length === 4 && initD.length === 4 && rmD.every(v => initD.includes(v)), { rm: rmD.length, init: initD.length });
rec('无 d-morph 回退 4 条 d 终态与 is-init 一致',
  fbD.length === 4 && fbD.every(v => initD.includes(v)), { fb: fbD.length });

// ── 8. 组件结构 ──────────────────────────────────────────────────────
const comp = rd('drop-in/components/material/MaterialSelectionControls.tsx');
rec('组件导入 AVD_PATHS 并渲染两条真源 path',
  comp.includes('AVD_PATHS') && comp.includes('md-cb-shape') && comp.includes('md-cb-hole') &&
  comp.includes('md-rb-ring') && comp.includes('md-rb-dot'), '');
rec('R51 单一真源：src/ 组件为转发壳',
  /export \* from/.test(rd('src/components/material/MaterialSelectionControls.tsx')) &&
  /export \* from/.test(rd('src/aosp/avdPaths.ts')), '');
rec('SVG viewport 与 32dp drawable 尺寸正确',
  comp.includes('viewBox="0 0 48 48"') && comp.includes('viewBox="0 0 32 32"') &&
  (comp.match(/width="32"/g) || []).length >= 2, '');

// ── 9. dist ↔ public 一致性 / 无外链 ─────────────────────────────────
for (const f of ['tokens.css', 'tokens.json', 'tokens.manifest.json', 'examples/vanilla.html', 'aosp-material-port.zip']) {
  const a = path.join(ROOT, 'public', f), z = path.join(ROOT, 'dist', f);
  rec(`public/dist 一致 ${f}`,
    fs.existsSync(a) && fs.existsSync(z) && fs.readFileSync(a).equals(fs.readFileSync(z)), '');
}
const idx = fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8');
rec('index.html 无外链字体', !idx.includes('fonts.googleapis') && !idx.includes('fonts.gstatic'), '');
rec('index.html 引用的 hash 资源在 dist 中存在',
  [...idx.matchAll(/index-[\w-]+\.(?:js|css)/g)].every(m => exists('dist/assets/' + m[0])),
  [...idx.matchAll(/index-[\w-]+\.(?:js|css)/g)].map(m => m[0]));

// ── 10. 文档完整性与当前合计口径 ─────────────────────────────────────
for (const f of ['README.md', 'docs/AUDIT.md', 'docs/AUDIT-R44.md', 'docs/AUDIT-R45.md',
                 'docs/AUDIT-R46.md', 'docs/AUDIT-R47.md', 'docs/AUDIT-R48.md',
                 'docs/AUDIT-R49.md', 'docs/AUDIT-R50.md',
                 'docs/MIGRATION.md', 'docs/中文速览.md', 'docs/TOKEN-AUDIT.md']) {
  rec(`文档存在 ${f}`, exists(f), '');
}
const SUMMARY = ['README.md', 'docs/中文速览.md', 'docs/AUDIT-R50.md'];
for (const f of SUMMARY) {
  const s = rd(f);
  // 历史轮次的合计数（219/258/324/398…）允许保留，但必须出现当前实际合计
  const m = [...s.matchAll(/合计\s*\*?\*?(\d+)\s*项/g)].map(x => +x[1]);
  rec(`${f} 含当前实际合计 ${total} 项`, m.includes(total), { found: m, expected: total });
  rec(`${f} 含 62 份 / 30 份一致口径`, /62\s*份/.test(s) && /30\s*份/.test(s), '');
}
rec('R49 报告已精确化两代一致性口径',
  rd('docs/AUDIT-R49.md').includes('31 份中 30 份一致'), '');

// ── 11. 明文凭据泄露 ─────────────────────────────────────────────────
const SECRET = /github_pat_[A-Za-z0-9_]{20,}/g;
const leaks = [];
const walk = d => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const rel = path.relative(ROOT, path.join(d, e.name));
    if (['node_modules', '.git', 'dist', 'aosp-material-port.zip'].some(x => rel.includes(x))) continue;
    if (e.isDirectory()) walk(path.join(d, e.name));
    else if (e.isFile() && !rel.endsWith('.log')) {
      try { if (SECRET.test(fs.readFileSync(path.join(d, e.name), 'utf8'))) leaks.push(rel); } catch {}
    }
  }
};
walk(ROOT);
rec('仓库无明文 GitHub token 残留', leaks.length === 0, leaks);

fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
const bad = out.checks.filter(c => !c.ok);
console.log(`\n=== 全量元审计 ${out.checks.length} 项 / 失败 ${bad.length} ===`);
if (bad.length) console.log('  ', bad.map(x => x.k).join(', '));
console.log(`  浏览器套件合计 ${total} 项（不含元审计 ${out.checks.length} 项）`);
process.exit(bad.length ? 1 : 0);
