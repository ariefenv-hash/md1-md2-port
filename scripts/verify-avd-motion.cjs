// 第 49 轮 · 二代 CheckBox / RadioButton 弹性 AVD 动画核验
// 真源：docs/reference/aosp-11.0.0_r48/（与 android-8.1.0_r1 逐字节一致）
// 本轮起形状由 AOSP 原始 pathData + CSS `d` morph 驱动，不再用 stroke/border 近似。
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('fs');
const path = require('path');
const BASE = process.argv[2] || 'http://127.0.0.1:5300/';
const OUT = process.argv[3] || path.join(__dirname, '../docs/verify-r47-avd.json');
const REPO = path.join(__dirname, '..');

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
  await p.waitForTimeout(400);

  const out = { url: BASE, checks: [], measurements: [], errors: [] };
  const rec = (k, ok, x) => { out.checks.push({ k, ok, x }); if (!ok) console.log('  ❌', k, JSON.stringify(x).slice(0, 260)); };

  // ── A. 真源文件与数值固化 ───────────────────────────────────────────
  const R = path.join(REPO, 'docs/reference/aosp-11.0.0_r48');
  const rd = f => fs.readFileSync(path.join(R, f), 'utf8');
  const durs = f => (rd(f).match(/android:duration="(\d+)"/g) || []).map(x => +x.match(/\d+/)[0]);
  const vals = f => (rd(f).match(/android:valueTo="([\d.]+)"/g) || []).map(x => +x.match(/[\d.]+/)[0]);

  const onDot = durs('btn_radio_to_on_mtrl_dot_group_animation.xml');
  rec('真源 radio off→on 三段 166/16/316', onDot.slice(0, 3).join('/') === '166/16/316', onDot.slice(0, 3));
  rec('真源 radio 过冲 1.5', vals('btn_radio_to_on_mtrl_dot_group_animation.xml').includes(1.5), vals('btn_radio_to_on_mtrl_dot_group_animation.xml').slice(0, 3));
  const offDot = durs('btn_radio_to_off_mtrl_dot_group_animation.xml');
  rec('真源 radio on→off 三段 183/16/300', offDot.slice(0, 3).join('/') === '183/16/300', offDot.slice(0, 3));
  rec('真源 radio 回弹过冲 1.4', vals('btn_radio_to_off_mtrl_dot_group_animation.xml').includes(1.4), vals('btn_radio_to_off_mtrl_dot_group_animation.xml').slice(0, 3));
  const chk = durs('btn_checkbox_to_checked_icon_null_animation.xml');
  rec('真源 checkbox 挤压呼吸 200/300', chk.slice(0, 2).join('/') === '200/300', chk.slice(0, 2));
  rec('真源 checkbox 挤压到 0.18', vals('btn_checkbox_to_checked_icon_null_animation.xml').includes(0.18), vals('btn_checkbox_to_checked_icon_null_animation.xml').slice(0, 3));
  for (const f of ['btn_check_material_anim', 'btn_radio_material_anim',
                   'btn_checkbox_to_checked_icon_null_animation',
                   'btn_radio_to_on_mtrl_dot_group_animation']) {
    const a = fs.readFileSync(path.join(R, `${f}.android-8.1.0_r1.xml`));
    const c = fs.readFileSync(path.join(R, `${f}.xml`));
    rec(`A8.1 与 A11 一致 · ${f}`, a.equals(c), { a: a.length, c: c.length });
  }

  // ── B. 真源 pathData 与 CSS / TS 常量一致性 ─────────────────────────
  const css = fs.readFileSync(path.join(REPO, 'src/index.css'), 'utf8');
  const ts = fs.readFileSync(path.join(REPO, 'src/aosp/avdPaths.ts'), 'utf8');
  rec('TS 常量导出 10 条真源 path', (ts.match(/:\s*\n\s*'M /g) || []).length >= 10, (ts.match(/:\s*\n\s*'M /g) || []).length);
  const pathsInCss = (css.match(/d: path\("M /g) || []).length;
  rec('CSS 含 ≥ 20 条 d: path 真源常量', pathsInCss >= 20, pathsInCss);
  rec('CSS radio-in 498ms', /md-rb-dot-in\s+498ms/.test(css), '');
  rec('CSS radio-out 499ms', /md-rb-ring-out\s+499ms/.test(css), '');
  rec('CSS 含 1.5 / 1.4 / .5 过冲', /scale\(1\.5\)/.test(css) && /scale\(1\.4\)/.test(css) && /scale\(\.5\)/.test(css), '');
  rec('CSS 含 stroke 2→18 脉冲', /stroke-width: 18/.test(css), '');
  rec('CSS 含 icon 挤压 .9', /scale\(\.9\)/.test(css), '');
  rec('CSS 使用真源插值 cubic-bezier(.3333,0,0,1)', /cubic-bezier\(\.3333,0,0,1\)/.test(css), '');
  rec('CSS checkbox shape 走复合 animation（d + opacity 分离）',
    /\.md-cb-shape\.is-on\s*\{\s*animation: md-cb-shape-d-in 500ms both, md-cb-shape-op-in 500ms both/.test(css), '');
  rec('CSS checkbox hole 走复合 animation',
    /\.md-cb-hole\.is-off\s*\{\s*animation: md-cb-hole-d-out 499ms both, md-cb-hole-op-out 499ms both/.test(css), '');
  rec('CSS 无 d-morph 能力时形状落终态（功能不减少）',
    /\[data-css-d-morph="false"\] \.md-cb-shape\.is-on\s*\{[^}]*d: path/.test(css), '');
  rec('CSS reduced-motion 显式落 d 终态',
    /\.md-cb-shape\.is-on[\s\S]{0,200}d: path\([^)]*\) !important/.test(css), '');

  // ── C. 浏览器真跑 ──────────────────────────────────────────────────
  await p.locator('[data-generation-switch="md2"]').click();
  await p.waitForTimeout(250);
  const support = await p.evaluate(() => CSS.supports('d', 'path("M0 0 L1 1")'));
  rec('浏览器支持 CSS d morph', support === true, support);
  rec('根节点 data-css-d-morph=true', await p.evaluate(() => document.documentElement.dataset.cssDMorph) === 'true', '');

  const animOf = sel => p.evaluate(s => {
    const e = document.querySelector(s);
    if (!e) return null;
    const cs = getComputedStyle(e);
    return { name: cs.animationName, dur: cs.animationDuration, transform: cs.transform, d: cs.d };
  }, sel);

  // 初渲染不播动画
  const init = await p.evaluate(() => ({
    cb: document.querySelector('[role="checkbox"]')?.getAttribute('data-checkbox-avd'),
    rb: document.querySelector('[role="radio"]')?.getAttribute('data-radio-avd'),
    cbAnim: getComputedStyle(document.querySelector('.md-cb-shape')).animationName,
    rbAnim: getComputedStyle(document.querySelector('.md-rb-dot')).animationName,
    cbD: getComputedStyle(document.querySelector('.md-cb-shape')).d.slice(0, 20),
  }));
  rec('初渲染静态（Android 初始态不播）', init.cb === 'idle' && init.rb === 'idle' && init.cbAnim === 'none' && init.rbAnim === 'none', init);
  rec('初渲染 d 已落静态终态', init.cbD.startsWith('path('), init.cbD);

  const cb = p.locator('[role="checkbox"]').first();
  const rb = p.locator('[role="radio"]').first();

  // CheckBox：先驱动到「已勾选」，再点一次得 out（取消），再点一次得 in（勾选）
  if ((await cb.getAttribute('aria-checked')) === 'false') { await cb.click(); await p.waitForTimeout(560); }
  await cb.click(); await p.waitForTimeout(50);
  let sh = await animOf('.md-cb-shape');
  let ho = await animOf('.md-cb-hole');
  let br = await animOf('.md-cb-breathe');
  out.measurements.push({ label: 'checkbox→off', sh, ho, br });
  rec('checkbox 取消：shape 走 d-out + op-out（499ms）',
    sh && sh.name.includes('md-cb-shape-d-out') && sh.name.includes('md-cb-shape-op-out') && sh.dur.includes('0.499s'), sh);
  rec('checkbox 取消：hole 走 d-out + op-out',
    ho && ho.name.includes('md-cb-hole-d-out') && ho.name.includes('md-cb-hole-op-out'), ho);
  rec('checkbox 取消：整体挤压呼吸', br && br.name === 'md-cb-breathe-out', br);

  await cb.click(); await p.waitForTimeout(50);
  sh = await animOf('.md-cb-shape'); ho = await animOf('.md-cb-hole'); br = await animOf('.md-cb-breathe');
  out.measurements.push({ label: 'checkbox→on', sh, ho, br });
  rec('checkbox 勾选：shape 走 d-in + op-in（500ms）',
    sh && sh.name.includes('md-cb-shape-d-in') && sh.name.includes('md-cb-shape-op-in') && sh.dur.includes('0.5s'), sh);
  rec('checkbox 勾选：hole 孔收缩', ho && ho.name.includes('md-cb-hole-d-in'), ho);
  rec('checkbox 勾选：整体挤压回弹', br && br.name === 'md-cb-breathe-in', br);

  // RadioButton：点第二个（初始未选中）→ off→on
  const rb2 = p.locator('[role="radio"]').nth(1);
  await rb2.click(); await p.waitForTimeout(50);
  const on = await p.evaluate(() => {
    const r = document.querySelectorAll('[role="radio"]')[1];
    const q = s => { const e = r.querySelector(s); if (!e) return null; const c = getComputedStyle(e); return { name: c.animationName, dur: c.animationDuration }; };
    return { state: r.getAttribute('data-radio-avd'), dot: q('.md-rb-dot'), ring: q('.md-rb-ring') };
  });
  out.measurements.push({ label: 'radio→on', ...on });
  rec('radio 打开：状态 on', on.state === 'on', on.state);
  rec('radio 打开：内点 498ms 过冲', on.dot && on.dot.name === 'md-rb-dot-in' && on.dot.dur === '0.498s', on.dot);
  rec('radio 打开：外环 498ms 联动（scale + stroke）', on.ring && on.ring.name === 'md-rb-ring-in' && on.ring.dur === '0.498s', on.ring);

  await rb.click(); await p.waitForTimeout(50);
  const off = await p.evaluate(() => {
    const r = document.querySelectorAll('[role="radio"]')[1];
    const q = s => { const e = r.querySelector(s); if (!e) return null; const c = getComputedStyle(e); return { name: c.animationName, dur: c.animationDuration }; };
    return { state: r.getAttribute('data-radio-avd'), dot: q('.md-rb-dot'), ring: q('.md-rb-ring') };
  });
  out.measurements.push({ label: 'radio→off', ...off });
  rec('radio 关闭：内点 499ms 回弹', off.dot && off.dot.name === 'md-rb-dot-out' && off.dot.dur === '0.499s', off.dot);
  rec('radio 关闭：外环反向', off.ring && off.ring.name === 'md-rb-ring-out', off.ring);

  // ── D. 减少动效收敛 ────────────────────────────────────────────────
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.waitForTimeout(120);
  const rm = await p.evaluate(() => ({
    sh: getComputedStyle(document.querySelector('.md-cb-shape')).animationName,
    ho: getComputedStyle(document.querySelector('.md-cb-hole')).animationName,
    rb: getComputedStyle(document.querySelector('.md-rb-dot')).animationName,
    sw: getComputedStyle(document.querySelector('.md-rb-ring')).strokeWidth,
    d: getComputedStyle(document.querySelector('.md-cb-shape')).d.startsWith('path('),
  }));
  rec('reduced-motion 动画全收敛且 d 落终态',
    rm.sh === 'none' && rm.ho === 'none' && rm.rb === 'none' && rm.sw === '2px' && rm.d, rm);
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  out.errors = [...new Set(errs)];
  rec('zero-pageerrors', out.errors.length === 0, out.errors);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  const bad = out.checks.filter(c => !c.ok);
  console.log(`\n=== 二代弹性 AVD ${out.checks.length} 项 / 失败 ${bad.length} ===`);
  if (bad.length) console.log('  ', bad.map(x => x.k).join(', '));
  await b.close();
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
