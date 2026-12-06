// 第 49 轮 · CheckBox 视觉逐像素对齐：真源 pathData + CSS `d` morph 逐帧核查
// 手法：getAnimations().pause() + currentTime 精确取插值帧，解析 computed d 的全部数值
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('fs');
const path = require('path');
const BASE = process.argv[2] || 'http://127.0.0.1:5300/';
const OUT = process.argv[3] || path.join(__dirname, '../docs/verify-r48-checkbox.json');
const R = path.join(__dirname, '..', 'docs/reference/aosp-11.0.0_r48');

const nums = d => (d.match(/-?\d+\.?\d*(?:[eE][-+]?\d+)?/g) || []).map(Number);
const sig = d => (d.match(/[A-Za-z]/g) || []).join('');

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForSelector('[role="checkbox"]', { timeout: 30000 });
  await p.waitForTimeout(350);

  const out = { url: BASE, checks: [], frames: [], errors: [] };
  const rec = (k, ok, x) => { out.checks.push({ k, ok, x }); if (!ok) console.log('  ❌', k, JSON.stringify(x).slice(0, 300)); };
  const rd = f => fs.readFileSync(path.join(R, f), 'utf8');
  const durs = f => (rd(f).match(/android:duration="(\d+)"/g) || []).map(x => +x.match(/\d+/)[0]);
  const vfs = (f, k) => (rd(f).match(new RegExp('android:' + k + '="(M[^"]+)"', 'g')) || [])
    .map(x => x.match(/"(M[^"]+)"/)[1]);

  // ── A. 真源层 ────────────────────────────────────────────────────────
  const MORPH = [
    'btn_checkbox_to_checked_box_outer_merged_animation',
    'btn_checkbox_to_checked_box_inner_merged_animation',
    'btn_checkbox_to_unchecked_box_inner_merged_animation',
    'btn_checkbox_to_unchecked_check_path_merged_animation',
    'btn_checkbox_unchecked_mtrl',
    'btn_checkbox_checked_mtrl',
  ];
  for (const n of MORPH) {
    const a = path.join(R, `${n}.android-8.1.0_r1.xml`);
    const c = path.join(R, `${n}.xml`);
    rec(`真源副本齐全 ${n}`, fs.existsSync(a) && fs.existsSync(c), '');
    rec(`A8.1 与 A11 逐字节一致 ${n}`,
      fs.existsSync(a) && fs.readFileSync(a).equals(fs.readFileSync(c)), '');
  }

  // 命令串一致 = CSS d 可逐像素插值的前提（AOSP 本来就是为 morph 设计的）
  const ANIM = {
    inShape:  ['btn_checkbox_to_checked_box_outer_merged_animation.xml', 'valueFrom', 'valueTo'],
    inHole:   ['btn_checkbox_to_checked_box_inner_merged_animation.xml', 'valueFrom', 'valueTo'],
    outShape: ['btn_checkbox_to_unchecked_check_path_merged_animation.xml', 'valueFrom', 'valueTo'],
    outHole:  ['btn_checkbox_to_unchecked_box_inner_merged_animation.xml', 'valueFrom', 'valueTo'],
  };
  for (const [name, [f, k1, k2]] of Object.entries(ANIM)) {
    const a = vfs(f, k1), z = vfs(f, k2);
    rec(`morph 命令串一致 ${name}`, a.length > 0 && z.length > 0 && sig(a[0]) === sig(z[z.length - 1]),
      { from: sig(a[0]), to: sig(z[z.length - 1]), nFrom: a.length, nTo: z.length });
    rec(`morph 数值个数一致 ${name}`, nums(a[0]).length === nums(z[z.length - 1]).length,
      { from: nums(a[0]).length, to: nums(z[z.length - 1]).length });
    const A = nums(a[0]), Z = nums(z[z.length - 1]);
    const diff = A.filter((v, i) => Math.abs(v - Z[i]) > 1e-6).length;
    rec(`morph 确有形状变化 ${name}`, diff > 0, { changed: diff });
  }

  const unchecked = rd('btn_checkbox_unchecked_mtrl.xml');
  const checked = rd('btn_checkbox_checked_mtrl.xml');
  const FOLD = 'M -2.0,5.00001525879';
  rec('真源折角坐标同时出现在两个 vector', unchecked.includes(FOLD) && checked.includes(FOLD), FOLD);
  rec('真源 unchecked 勾收缩在折角', unchecked.includes('-1.4234161377') && unchecked.includes('0.00932312011719'), '');
  rec('真源 checked 勾两臂展开', checked.includes('-5.0,-5.00001525879') && checked.includes('7.58590698242,-7.58601379395'), '');
  rec('真源内孔 14×14 → 0.05', rd('btn_checkbox_to_checked_box_inner_merged_animation.xml').includes('M -7.0,-7.0 l 14.0,0.0') &&
    rd('btn_checkbox_to_checked_box_inner_merged_animation.xml').includes('M 0.0,-0.05'), '');
  const tCO = durs('btn_checkbox_to_checked_box_outer_merged_animation.xml');
  rec('真源 勾选 pathData 200+300ms', tCO.slice(0, 2).join('/') === '200/300', tCO.slice(0, 2));
  const tCI = durs('btn_checkbox_to_checked_box_inner_merged_animation.xml');
  rec('真源 勾选 孔 166ms + 淡出 33ms', tCI.includes(166) && tCI.includes(33), tCI);
  const tUO = durs('btn_checkbox_to_unchecked_check_path_merged_animation.xml');
  rec('真源 取消 勾 166ms + 133/33ms', tUO.includes(166) && tUO.includes(133) && tUO.includes(33), tUO);
  const tUI = durs('btn_checkbox_to_unchecked_box_inner_merged_animation.xml');
  rec('真源 取消 孔 166ms 静止 + 333ms 展开', tUI.includes(166) && tUI.includes(333), tUI);
  rec('真源插值器 c .33333,0 0,1 1,1',
    rd('btn_checkbox_unchecked_mtrl_animation_interpolator_1.xml').includes('c 0.33333333,0.0 0.0,1.0 1.0,1.0'), '');

  // ── B. CSS / TS 常量层 ───────────────────────────────────────────────
  const css = fs.readFileSync(path.join(__dirname, '..', 'src/index.css'), 'utf8');
  const ts = fs.readFileSync(path.join(__dirname, '..', 'src/aosp/avdPaths.ts'), 'utf8');
  const grab = n => { const m = css.match(new RegExp('@keyframes ' + n + '\\s*\\{([\\s\\S]*?)\\n\\}')); return m ? m[1] : ''; };
  rec('CSS shape-d-in 0%/40% 静止后展开', /0%\s*\{ d: path/.test(grab('md-cb-shape-d-in')) && /40%\s*\{ d: path/.test(grab('md-cb-shape-d-in')) && /100%\s*\{ d: path/.test(grab('md-cb-shape-d-in')), '');
  rec('CSS shape-d-out 33.27% 收回折角', /33\.27%/.test(grab('md-cb-shape-d-out')), '');
  rec('CSS hole-d-in 33.2% 孔收缩完成', /33\.2%/.test(grab('md-cb-hole-d-in')), '');
  rec('CSS hole-d-out 33.27% 静止 + 100% 展开', /33\.27%/.test(grab('md-cb-hole-d-out')) && /100%/.test(grab('md-cb-hole-d-out')), '');
  rec('CSS 实心层 166ms 静止 / 199ms 完成', /33\.2%/.test(grab('md-cb-shape-op-in')) && /39\.8%/.test(grab('md-cb-shape-op-in')), '');
  rec('CSS 实心层 133ms 静止 / 166ms 淡出', /26\.65%/.test(grab('md-cb-shape-op-out')) && /33\.27%/.test(grab('md-cb-shape-op-out')), '');
  rec('CSS 使用真源插值 cubic-bezier(.3333,0,0,1)', /cubic-bezier\(\.3333,0,0,1\)/.test(css), '');
  rec('CSS shape 500ms / out 499ms', /md-cb-shape-d-in 500ms/.test(css) && /md-cb-shape-d-out 499ms/.test(css), '');
  rec('CSS 不再用 border-width / stroke-dashoffset 近似', !/border-width: 9px/.test(css) && !/md-cb-arm/.test(css), '');
  rec('CSS reduced-motion 显式落 d 终态', /\.md-cb-shape\.is-on[\s\S]{0,220}d: path\([^)]*\) !important/.test(css), '');
  // 烘焙后的 TS 常量与真源命令串一致
  const baked = {};
  for (const m of ts.matchAll(/(\w+):\s*\n\s*'(M [^']+)'/g)) baked[m[1]] = m[2];
  rec('TS 导出 10 条烘焙 path', Object.keys(baked).length >= 10, Object.keys(baked));
  for (const [k, srcK] of [['cbUncheckedOuter', 'CB_IN_SHAPE_FROM'], ['cbCheckedPath', 'CB_IN_SHAPE_TO'],
                            ['cbUncheckedInner', 'CB_IN_HOLE_FROM'], ['rbRing', 'RB_RING']]) {
    const src = { CB_IN_SHAPE_FROM: vfs(ANIM.inShape[0], 'valueFrom')[0],
                  CB_IN_SHAPE_TO: vfs(ANIM.inShape[0], 'valueTo')[1],
                  CB_IN_HOLE_FROM: vfs(ANIM.inHole[0], 'valueFrom')[0],
                  RB_RING: (rd('btn_radio_off_mtrl.xml').match(/android:pathData="(M[^"]+)"/g) || [])[0]?.match(/"(M[^"]+)"/)[1] }[srcK];
    rec(`烘焙保持命令串 ${k}`, baked[k] && src && sig(baked[k]) === sig(src), { baked: sig(baked[k] || ''), src: sig(src || '') });
  }
  // CSS 里的 path() 常量必须与 TS 常量逐字一致（避免两份真源副本漂移）
  const cssPaths = [...css.matchAll(/d: path\("(M [^"]+)"\)/g)].map(m => m[1]);
  // 只有 CheckBox 的 8 条参与 CSS `d` morph；RadioButton 两条是静态 vector，
  // 以 SVG attribute 形式渲染，不出现在 CSS path() 里。
  const tsMorph = Object.entries(baked).filter(([k]) => k.startsWith('cb')).map(([, v]) => v);
  const missing = tsMorph.filter(v => !cssPaths.includes(v));
  rec('CSS 与 TS 的 8 条 morph path 逐字一致', missing.length === 0,
    { cssCount: cssPaths.length, tsMorphCount: tsMorph.length, missing: missing.map(x => x.slice(0, 30)) });
  rec('RadioButton 2 条静态 path 已导出',
    baked.rbRing && baked.rbDot && baked.rbRing.startsWith('M 16 7') && baked.rbDot.startsWith('M 16 11'), '');
  rec('烘焙缩放 1.5 + 平移 24（外框起点 34.5,10.5）',
    baked.cbUncheckedOuter && baked.cbUncheckedOuter.startsWith('M 34.5 10.5'), baked.cbUncheckedOuter?.slice(0, 20));
  rec('烘焙 RadioButton 平移 16（环起点 16,7）', baked.rbRing && baked.rbRing.startsWith('M 16 7'), baked.rbRing?.slice(0, 14));

  // ── C. 浏览器逐帧：computed d 真的在插值 ────────────────────────────
  await p.locator('[data-generation-switch="md2"]').click();
  await p.waitForTimeout(220);
  const cb = p.locator('[role="checkbox"]').first();
  if ((await cb.getAttribute('aria-checked')) === 'true') { await cb.click(); await p.waitForTimeout(560); }
  rec('已驱动到未选中态', (await cb.getAttribute('aria-checked')) === 'false', '');

  const frameAt = t => p.evaluate((time) => {
    const c = document.querySelector('[role="checkbox"]');
    const sh = c.querySelector('.md-cb-shape'), ho = c.querySelector('.md-cb-hole'), br = c.querySelector('.md-cb-breathe');
    const anims = [...sh.getAnimations(), ...ho.getAnimations(), ...br.getAnimations()];
    anims.forEach(a => { a.pause(); a.currentTime = time; });
    const s = getComputedStyle(sh), h = getComputedStyle(ho), g = getComputedStyle(br);
    return { shapeD: s.d, shapeOp: +s.opacity, holeD: h.d, holeOp: +h.opacity, boxT: g.transform,
             names: anims.map(a => a.animationName) };
  }, t);

  await cb.click(); await p.waitForTimeout(25);
  const inF = {};
  for (const t of [0, 100, 166, 199, 200, 350, 500]) inF[t] = await frameAt(t);
  out.frames.push({ label: 'in', frames: Object.fromEntries(Object.entries(inF).map(([t, v]) => [t, {
    shapeOp: v.shapeOp, holeOp: v.holeOp, shapeN: nums(v.shapeD).length, holeN: nums(v.holeD).length, boxT: v.boxT }])) });

  rec('shape/hole 各 2 个独立 animation（d 与 opacity 分离）', inF[0].names.length === 5, inF[0].names);
  const S = t => nums(inF[t].shapeD), H = t => nums(inF[t].holeD);
  const eq = (a, z) => a.length === z.length && a.every((v, i) => Math.abs(v - z[i]) < 1e-3);
  rec('shape d 0→200ms 静止在折角', eq(S(0), S(200)), { a: S(0).slice(-6), b: S(200).slice(-6) });
  rec('hole d 在 100ms 正在收缩（介于两端）', !eq(H(100), H(0)) && !eq(H(100), H(166)), { t0: H(0).slice(0, 4), t100: H(100).slice(0, 4), t166: H(166).slice(0, 4) });
  rec('hole d 166ms 已收缩到 0.05 终态', eq(H(166), H(500)), { t166: H(166).slice(0, 4), t500: H(500).slice(0, 4) });
  rec('shape d 350ms 正在从折角展开', !eq(S(350), S(200)) && !eq(S(350), S(500)), { t200: S(200).slice(-6), t350: S(350).slice(-6), t500: S(500).slice(-6) });
  // 单调性：找一个变化最大的数值位，验证中间帧介于起终之间
  const A = S(200), Z = S(500), M = S(350);
  let best = 0, bd = 0;
  for (let i = 0; i < Math.min(A.length, Z.length); i++) {
    const d = Math.abs(A[i] - Z[i]); if (d > bd) { bd = d; best = i; }
  }
  const lo = Math.min(A[best], Z[best]), hi = Math.max(A[best], Z[best]);
  rec('shape d 中间帧数值单调落在真源两端之间', M[best] > lo + bd * 0.02 && M[best] < hi - bd * 0.02,
    { idx: best, from: A[best], mid: M[best], to: Z[best] });
  rec('t=0 空心态：hole 可见 / shape 隐藏', inF[0].holeOp === 1 && inF[0].shapeOp === 0, { h: inF[0].holeOp, s: inF[0].shapeOp });
  rec('t=166 两层尚未交接', inF[166].holeOp === 1 && inF[166].shapeOp === 0, { h: inF[166].holeOp, s: inF[166].shapeOp });
  rec('t=199 实心层交接完成', inF[199].holeOp === 0 && inF[199].shapeOp === 1, { h: inF[199].holeOp, s: inF[199].shapeOp });
  rec('t=500 勾完全展开', eq(S(500), Z), '');
  rec('整体挤压回弹在 t=200 达到 .9', /0\.9/.test(inF[200].boxT), { t: inF[200].boxT });

  await cb.click(); await p.waitForTimeout(25);
  const ouF = {};
  for (const t of [0, 80, 133, 166, 332, 499]) ouF[t] = await frameAt(t);
  out.frames.push({ label: 'out', frames: Object.fromEntries(Object.entries(ouF).map(([t, v]) => [t, {
    shapeOp: v.shapeOp, holeOp: v.holeOp, boxT: v.boxT }])) });
  const OS = t => nums(ouF[t].shapeD), OH = t => nums(ouF[t].holeD);
  rec('t=0 取消起点：实心 / 勾完整', ouF[0].shapeOp === 1 && ouF[0].holeOp === 0, { s: ouF[0].shapeOp, h: ouF[0].holeOp });
  // 真源 fillAlpha：133ms 保持段 + 33ms 淡变（第 50 轮补齐的分段断言）
  rec('t=133 仍处 133ms 保持段（实心未开始淡出 / 空心未开始淡入）',
    ouF[133].shapeOp > 0.99 && ouF[133].holeOp < 0.01,
    { s: ouF[133].shapeOp, h: ouF[133].holeOp });
  rec('t=133→166 是 33ms 线性交接段（中间帧 133 与终帧 166 不同）',
    Math.abs(ouF[133].shapeOp - ouF[166].shapeOp) > 0.9,
    { s133: ouF[133].shapeOp, s166: ouF[166].shapeOp });
  rec('shape d 166ms 收回折角', eq(OS(166), OS(499)), '');
  rec('shape d 80ms 正在收回', !eq(OS(80), OS(0)) && !eq(OS(80), OS(166)), '');
  rec('hole d 166ms 仍静止（真源 linear 段）', eq(OH(0), OH(166)), '');
  rec('hole d 332ms 正在展开孔', !eq(OH(332), OH(166)) && !eq(OH(332), OH(499)), '');
  rec('hole d 499ms 展开回 14×14', !eq(OH(499), OH(0)), '');
  rec('t=166 实心层已淡出 / 空心层已淡入', ouF[166].shapeOp < 0.01 && ouF[166].holeOp > 0.99, { s: ouF[166].shapeOp, h: ouF[166].holeOp });

  // ── D. 板块全量核查 ─────────────────────────────────────────────────
  const cbCount = await p.locator('[role="checkbox"]').count();
  rec('展示页复选框数量 ≥ 3', cbCount >= 3, cbCount);
  const disabledBox = await p.evaluate(() => {
    const c = [...document.querySelectorAll('[role="checkbox"]')].find(x => x.disabled);
    if (!c) return null;
    const g = s => getComputedStyle(c.querySelector(s));
    return { state: c.getAttribute('data-checkbox-avd'), sh: g('.md-cb-shape').animationName, ho: g('.md-cb-hole').animationName };
  });
  rec('disabled 复选框存在且保持静态', disabledBox && disabledBox.state === 'idle' && disabledBox.sh === 'none' && disabledBox.ho === 'none', disabledBox);

  // 四主题：tint 必须随状态切到 accent / idle，且勾挖空用同一 tint
  for (const [g, m] of [['md1', 'light'], ['md1', 'dark'], ['md2', 'light'], ['md2', 'dark']]) {
    await p.locator(`[data-generation-switch="${g}"]`).click();
    const mb = p.locator('header button[data-theme-toggle]');
    if ((await mb.getAttribute('data-theme-mode')) !== m) await mb.click();
    await p.waitForTimeout(200);
    const vis = await p.evaluate(() => {
      const c = [...document.querySelectorAll('[role="checkbox"]')].find(x => x.getAttribute('aria-checked') === 'true');
      if (!c) return null;
      const sh = c.querySelector('.md-cb-shape'), ho = c.querySelector('.md-cb-hole');
      const f = getComputedStyle(sh).fill, h = getComputedStyle(ho).fill;
      return { shapeFill: f, holeFill: h, rule: getComputedStyle(sh).fillRule, tint: c.style.getPropertyValue('--md-cb-tint') };
    });
    rec(`${g}/${m} 两条 path 同 tint（AOSP 整体 vector tint）`, vis && vis.shapeFill === vis.holeFill && vis.tint.length > 0, vis);
    rec(`${g}/${m} fill-rule 为 nonzero（反向子路径挖勾）`, vis && vis.rule !== 'evenodd', vis?.rule);
  }

  // 连点自洽
  await p.locator('[data-generation-switch="md2"]').click();
  await p.waitForTimeout(180);
  for (let i = 0; i < 4; i++) { await cb.click(); await p.waitForTimeout(45); }
  await p.waitForTimeout(560);
  const rapid = await p.evaluate(() => {
    const c = document.querySelector('[role="checkbox"]');
    const g = s => getComputedStyle(c.querySelector(s));
    return { aria: c.getAttribute('aria-checked'), avd: c.getAttribute('data-checkbox-avd'),
             shOp: g('.md-cb-shape').opacity, hoOp: g('.md-cb-hole').opacity,
             d: g('.md-cb-shape').d.startsWith('path(') };
  });
  rec('连点 4 次后状态自洽且 d 落终态',
    (rapid.aria === 'true' ? rapid.shOp === '1' && rapid.hoOp === '0' : rapid.shOp === '0' && rapid.hoOp === '1') && rapid.d, rapid);

  // 无 CSS d-morph：形状落终态，opacity / breathe 仍播放
  await p.evaluate(() => { document.documentElement.dataset.cssDMorph = 'false'; });
  await cb.click(); await p.waitForTimeout(50);
  const noD = await p.evaluate(() => {
    const c = document.querySelector('[role="checkbox"]');
    const g = s => { const x = getComputedStyle(c.querySelector(s)); return { an: x.animationName, d: x.d }; };
    return { sh: g('.md-cb-shape'), ho: g('.md-cb-hole'), br: g('.md-cb-breathe') };
  });
  rec('无 d-morph 能力：形状落终态、opacity/breathe 仍播放',
    noD.sh.an.includes('md-cb-shape-op-') && !noD.sh.an.includes('-d-') && noD.sh.d.startsWith('path(') &&
    noD.ho.an.includes('md-cb-hole-op-') && noD.br.an.includes('md-cb-breathe-'), noD);
  await p.evaluate(() => { document.documentElement.dataset.cssDMorph = 'true'; });

  // reduced-motion
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.waitForTimeout(120);
  const rm = await p.evaluate(() => {
    const c = document.querySelector('[role="checkbox"]');
    const g = s => { const x = getComputedStyle(c.querySelector(s)); return { an: x.animationName, d: x.d }; };
    return { sh: g('.md-cb-shape'), ho: g('.md-cb-hole'), br: g('.md-cb-breathe') };
  });
  rec('reduced-motion 全收敛且 d 显式落终态',
    rm.sh.an === 'none' && rm.ho.an === 'none' && rm.br.an === 'none' && rm.sh.d.startsWith('path('), rm);
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  out.errors = [...new Set(errs)];
  rec('zero-pageerrors', out.errors.length === 0, out.errors);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  const bad = out.checks.filter(c => !c.ok);
  console.log(`\n=== 复选框真源 path 逐帧 ${out.checks.length} 项 / 失败 ${bad.length} ===`);
  if (bad.length) console.log('  ', bad.map(x => x.k).join(', '));
  console.log('  shape d 关键帧（变化最大位）:', [0, 200, 350, 500].map(t => `${t}ms=${S(t)[best]?.toFixed(3)}`).join('  '));
  console.log('  hole  d 关键帧首值:', [0, 100, 166, 500].map(t => `${t}ms=${H(t).slice(0, 2).join(',')}`).join('  '));
  await b.close();
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
