/**
 * 第 51 轮 · drop-in 单一真源一致性校验（零第三方依赖）
 *
 * 每次 `npm run build` 由 prebuild 自动跑，防止：
 *   ① 主仓 src 壳被重新实现（漂移）  ② 两份 tokens.generated.css 不一致
 *   ③ drop-in 内出现 lucide-react / @/ 别名  ④ import 悬空 / 聚合导出缺失
 * 失败即退出码 1，阻断构建。
 */
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const DI = path.join(ROOT, 'drop-in');
const SRC = path.join(ROOT, 'src');
const errors = [];
const facts = {};

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.isFile()) acc.push(p);
  }
  return acc;
}
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const ok = (c, msg) => { if (!c) errors.push(msg); };

// ① drop-in 存在且结构完整
ok(fs.existsSync(DI), 'drop-in/ 不存在');
const diFiles = fs.existsSync(DI) ? walk(DI).map(rel) : [];
facts.dropInFiles = diFiles.length;
for (const f of ['index.ts', 'README.md', 'example.tsx', 'aosp/tokens.generated.css', 'icons/index.tsx']) {
  ok(diFiles.includes('drop-in/' + f), 'drop-in/ 缺 ' + f);
}

// ② 主仓 src 全部是转发壳（单一实现只在 drop-in）
const aospSrc = fs.readdirSync(path.join(SRC, 'aosp'))
  .filter((n) => /\.(ts|tsx)$/.test(n));
const matSrc = fs.readdirSync(path.join(SRC, 'components', 'material'))
  .filter((n) => /\.tsx$/.test(n));
facts.forwardShells = 0;
for (const n of aospSrc) {
  const s = fs.readFileSync(path.join(SRC, 'aosp', n), 'utf8');
  const stem = n.replace(/\.(ts|tsx)$/, '');
  ok(/export \* from '\.\.\/\.\.\/drop-in\/aosp\//.test(s), `src/aosp/${n} 不是 drop-in 转发壳`);
  ok(s.length < 400, `src/aosp/${n} 疑似重新实现（${s.length} B）`);
  ok(fs.existsSync(path.join(DI, 'aosp', stem + '.ts')) ||
     fs.existsSync(path.join(DI, 'aosp', stem + '.tsx')), `src/aosp/${n} 对应实现缺失`);
  facts.forwardShells++;
}
for (const n of matSrc) {
  const s = fs.readFileSync(path.join(SRC, 'components', 'material', n), 'utf8');
  ok(/export \* from '\.\.\/\.\.\/\.\.\/drop-in\/components\/material\//.test(s),
     `src/components/material/${n} 不是 drop-in 转发壳`);
  ok(s.length < 400, `src/components/material/${n} 疑似重新实现（${s.length} B）`);
  ok(fs.existsSync(path.join(DI, 'components', 'material', n)), `对应实现缺失 ${n}`);
  facts.forwardShells++;
}

// ③ 两份 CSS 由同一生成器产出，必须逐字一致
const cssA = fs.readFileSync(path.join(SRC, 'aosp', 'tokens.generated.css'));
const cssB = fs.readFileSync(path.join(DI, 'aosp', 'tokens.generated.css'));
facts.cssSha256 = createHash('sha256').update(cssA).digest('hex').slice(0, 16);
ok(cssA.equals(cssB), '两份 tokens.generated.css 不一致（请跑 npm run tokens）');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/tokens.manifest.json'), 'utf8'));
ok(manifest.outputs.includes('drop-in/aosp/tokens.generated.css'),
   'tokens.manifest.json outputs 未登记 drop-in 路径');

// ④ drop-in 内零外部图标包 / 零别名 / import 闭合
const tsFiles = diFiles.filter((f) => /\.(ts|tsx)$/.test(f));
let importCount = 0;
for (const f of tsFiles) {
  const full = path.join(ROOT, f);
  let s = fs.readFileSync(full, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  ok(!/from\s*['"]lucide-react['"]/.test(s), `${f} 残留 lucide-react`);
  ok(!/from\s*['"]@\//.test(s), `${f} 残留 @/ 别名`);
  const re = /(?:from\s+|import\s*)['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(s))) {
    const spec = m[1];
    if (!spec.startsWith('.')) continue;
    importCount++;
    const p = path.resolve(path.dirname(full), spec);
    const cands = [p, p + '.ts', p + '.tsx', p + '.css', path.join(p, 'index.ts'), path.join(p, 'index.tsx')];
    ok(cands.some((c) => fs.existsSync(c)), `${f} 悬空 import → ${spec}`);
  }
}
facts.importsChecked = importCount;

// ⑤ 聚合导出目标存在
const idx = fs.readFileSync(path.join(DI, 'index.ts'), 'utf8');
const exportTargets = [...idx.matchAll(/export \* from '\.\/([^']+)'/g)].map((m) => m[1]);
facts.aggregateExports = exportTargets.length;
for (const e of exportTargets) {
  const p = path.join(DI, e);
  ok([p + '.ts', p + '.tsx', path.join(p, 'index.ts'), path.join(p, 'index.tsx')]
       .some((c) => fs.existsSync(c)), `index.ts 导出目标缺失 → ${e}`);
}

// ⑥ 系统 overscroll 组件真源表（第 59 轮）：防止把系统组件写成应用自研
const sysTable = path.join(DI, 'aosp', 'systemOverscrollComponents.ts');
ok(fs.existsSync(sysTable), '缺系统组件真源表 aosp/systemOverscrollComponents.ts');
if (fs.existsSync(sysTable)) {
  const s = fs.readFileSync(sysTable, 'utf8');
  for (const name of ['android.widget.EdgeEffect',
                      'androidx.swiperefreshlayout.widget.SwipeRefreshLayout',
                      'CircularProgressDrawable',
                      'frameworks/base/core/java/android/widget/EdgeEffect.java']) {
    ok(s.includes(name), `系统组件真源表缺 ${name}`);
  }
  ok(s.includes("'chromium-reimplementation'") || s.includes('chromium-reimplementation'),
     '真源表未标注 Chromium 复刻层');
  ok(/export \* from '\.\/aosp\/systemOverscrollComponents'/.test(idx),
     'index.ts 未聚合系统组件真源表');
  ok(fs.existsSync(path.join(SRC, 'aosp', 'systemOverscrollComponents.ts')),
     'src/aosp 缺系统组件真源表转发壳');
}
facts.systemOverscrollComponents = true;

// ⑥b 第 62 轮：EdgeEffect 常量与淡化不得回退到 android-4.4.4_r2（Holo）
const edgeComp = path.join(DI, 'components', 'material', 'MaterialEdgeGlow.tsx');
if (fs.existsSync(edgeComp)) {
  const s = fs.readFileSync(edgeComp, 'utf8');
  ok(/RECEDE_TIME: 600/.test(s) && /MAX_ALPHA: 0\.15/.test(s) &&
     /PULL_DECAY_TIME: 2000/.test(s) && /GLOW_ALPHA_START: 0\.09/.test(s),
     'EdgeEffect 常量未取 android-8.1.0_r1 / android-11.0.0_r1 真值');
  ok(!/RECEDE_TIME: 1000|MAX_ALPHA: 1,|PULL_DECAY_TIME: 1000/.test(s),
     'EdgeEffect 常量回退到 android-4.4.4_r2 Holo 旧值');
  ok(/DecelerateInterpolator|decelerate\(/.test(s) &&
     /glowAlphaStart \+ \(this\.glowAlphaFinish - this\.glowAlphaStart\) \* interp/.test(s),
     '淡化未采用真源 update() 的 start→finish 线性插值');
  ok(!/Math\.pow\(k, 0\.(16|3|2)\)/.test(s), '淡化仍为复合指数衰减');
  ok(!/data-edge-layer/.test(s), 'AOSP 8.1/11 无独立 edgeLayer 描边，组件不应回灌 4.4 Holo 的双 drawable');
  ok(/Math\.floor\(clampedV \/ 100\)/.test(s), 'onAbsorb 未采用真源整型除法 velocity/100');
}
facts.edgeEffectFade = true;

// ⑦ 系统进度指示器真源表（第 60 轮）：同样防止把系统组件写成应用自研
const progTable = path.join(DI, 'aosp', 'systemProgressComponents.ts');
ok(fs.existsSync(progTable), '缺系统进度指示器真源表 aosp/systemProgressComponents.ts');
if (fs.existsSync(progTable)) {
  const s = fs.readFileSync(progTable, 'utf8');
  for (const name of ['android.widget.ProgressBar',
                      'progress_horizontal_material.xml',
                      'BaseProgressIndicator',
                      'core/java/android/widget/ProgressBar.java']) {
    ok(s.includes(name), `进度指示器真源表缺 ${name}`);
  }
  ok(s.includes("'web-observation'"), '进度指示器真源表未标注观察壳层');
  ok(/export \* from '\.\/aosp\/systemProgressComponents'/.test(idx),
     'index.ts 未聚合进度指示器真源表');
  ok(fs.existsSync(path.join(SRC, 'aosp', 'systemProgressComponents.ts')),
     'src/aosp 缺进度指示器真源表转发壳');
}
facts.systemProgressComponents = true;

// 证据落盘（生成件，随树再生）
fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs/verify-r51-dropin.json'),
  JSON.stringify({ ok: errors.length === 0, checkedAt: new Date().toISOString(), facts, errors }, null, 2) + '\n');

if (errors.length) {
  console.error(`  ❌ verify:dropin 失败 ${errors.length} 项`);
  errors.forEach((e) => console.error('     - ' + e));
  process.exit(1);
}
console.log(`  ✅ verify:dropin · 转发壳 ${facts.forwardShells} · import ${facts.importsChecked} · ` +
            `聚合导出 ${facts.aggregateExports} · CSS sha ${facts.cssSha256} · 0 漂移`);
