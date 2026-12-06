// 第 47 轮 · 二代 CheckBox / RadioButton 弹性 AVD 动画核验
// 真源：docs/reference/aosp-11.0.0_r48/（与 android-8.1.0_r1 逐字节一致）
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
  // 两代逐字节一致
  for (const f of ['btn_check_material_anim', 'btn_radio_material_anim',
                   'btn_checkbox_to_checked_icon_null_animation',
                   'btn_radio_to_on_mtrl_dot_group_animation']) {
    const a = fs.readFileSync(path.join(R, `${f}.android-8.1.0_r1.xml`));
    const c = fs.readFileSync(path.join(R, `${f}.xml`));
    rec(`A8.1 与 A11 一致 · ${f}`, a.equals(c), { a: a.length, c: c.length });
  }
  // CSS 声明与真源时长一致
  const css = fs.readFileSync(path.join(REPO, 'src/index.css'), 'utf8');
  rec('CSS radio-in 498ms', /md-avd-radio-in\s+498ms/.test(css), '');
  rec('CSS radio-out 499ms', /md-avd-radio-out\s+499ms/.test(css), '');
  rec('CSS checkbox 实心化 500ms', /md-cb-fill-in\s+500ms/.test(css), '');
  rec('CSS checkbox 折角生长 500ms', /md-cb-arm-in\s+500ms/.test(css), '');
  rec('CSS 含 1.5 / 1.4 / .5 过冲', /scale\(1\.5\)/.test(css) && /scale\(1\.4\)/.test(css) && /scale\(\.5\)/.test(css), '');
  rec('CSS 含 stroke 2→18 脉冲', /stroke-width: 18/.test(css), '');
  rec('CSS 含 icon 挤压 .9', /scale\(\.9\)/.test(css), '');

  // ── B. 浏览器真跑 ──────────────────────────────────────────────────
  await p.locator('[data-generation-switch="md2"]').click();
  await p.waitForTimeout(250);

  const animOf = sel => p.evaluate(s => {
    const e = document.querySelector(s);
    if (!e) return null;
    const cs = getComputedStyle(e);
    return { name: cs.animationName, dur: cs.animationDuration, transform: cs.transform };
  }, sel);

  // 初渲染不播动画
  const init = await p.evaluate(() => ({
    cb: document.querySelector('[role="checkbox"]')?.getAttribute('data-checkbox-avd'),
    rb: document.querySelector('[role="radio"]')?.getAttribute('data-radio-avd'),
    cbAnim: getComputedStyle(document.querySelector('.md-cb-arm')).animationName,
    rbAnim: getComputedStyle(document.querySelector('.md-avd-radio-dot')).animationName,
  }));
  rec('初渲染静态（Android 初始态不播）', init.cb === 'idle' && init.rb === 'idle' && init.cbAnim === 'none' && init.rbAnim === 'none', init);

  const cb = p.locator('[role="checkbox"]').first();
  const rb = p.locator('[role="radio"]').first();

  // CheckBox：true → false → true
  await cb.click(); await p.waitForTimeout(60);
  let a = await animOf('.md-cb-arm');
  let box = await animOf('.md-avd-check-box');
  let fill = await animOf('.md-cb-fill');
  let hole = await animOf('.md-cb-hole');
  out.measurements.push({ label: 'checkbox→off', a, box, fill, hole });
  rec('checkbox 取消：勾 499ms 收回折角', a && a.name === 'md-cb-arm-out' && a.dur === '0.499s', a);
  rec('checkbox 取消：实心层 499ms 淡出', fill && fill.name === 'md-cb-fill-out', fill);
  rec('checkbox 取消：空心层孔展开', hole && hole.name === 'md-cb-hole-out', hole);
  rec('checkbox 取消：整体挤压呼吸', box && box.name === 'md-avd-check-breathe-out', box);

  await cb.click(); await p.waitForTimeout(60);
  a = await animOf('.md-cb-arm');
  box = await animOf('.md-avd-check-box');
  fill = await animOf('.md-cb-fill');
  hole = await animOf('.md-cb-hole');
  out.measurements.push({ label: 'checkbox→on', a, box, fill, hole });
  rec('checkbox 勾选：勾 500ms 从折角展开', a && a.name === 'md-cb-arm-in' && a.dur === '0.5s', a);
  rec('checkbox 勾选：实心层 500ms 淡入', fill && fill.name === 'md-cb-fill-in', fill);
  rec('checkbox 勾选：底版变粗成实心', hole && hole.name === 'md-cb-hole-in', hole);
  rec('checkbox 勾选：整体挤压回弹', box && box.name === 'md-avd-check-breathe-in', box);

  // RadioButton：点第二个（初始未选中）→ off→on
  const rb2 = p.locator('[role="radio"]').nth(1);
  const before = await p.evaluate(() => document.querySelectorAll('[role="radio"]')[1].getAttribute('aria-checked'));
  await rb2.click(); await p.waitForTimeout(60);
  const on = await p.evaluate(() => {
    const r = document.querySelectorAll('[role="radio"]')[1];
    const q = s => { const e = r.querySelector(s); if (!e) return null; const c = getComputedStyle(e); return { name: c.animationName, dur: c.animationDuration }; };
    return { state: r.getAttribute('data-radio-avd'), dot: q('.md-avd-radio-dot'), ring: q('.md-avd-radio-ring'), stroke: q('.md-avd-radio-stroke') };
  });
  out.measurements.push({ label: 'radio→on', ...on, before });
  rec('radio 打开：状态 on', on.state === 'on', on.state);
  rec('radio 打开：内点 498ms 过冲', on.dot && on.dot.name === 'md-avd-radio-in' && on.dot.dur === '0.498s', on.dot);
  rec('radio 打开：外环联动缩放', on.ring && on.ring.name === 'md-avd-radio-ring-in', on.ring);
  rec('radio 打开：笔画粗细脉冲', on.stroke && on.stroke.name === 'md-avd-radio-stroke-in', on.stroke);

  // 再点第一个 → 第二个变 off
  await rb.click(); await p.waitForTimeout(60);
  const off = await p.evaluate(() => {
    const r = document.querySelectorAll('[role="radio"]')[1];
    const q = s => { const e = r.querySelector(s); if (!e) return null; const c = getComputedStyle(e); return { name: c.animationName, dur: c.animationDuration }; };
    return { state: r.getAttribute('data-radio-avd'), dot: q('.md-avd-radio-dot'), ring: q('.md-avd-radio-ring'), stroke: q('.md-avd-radio-stroke') };
  });
  out.measurements.push({ label: 'radio→off', ...off });
  rec('radio 关闭：内点 499ms 回弹', off.dot && off.dot.name === 'md-avd-radio-out' && off.dot.dur === '0.499s', off.dot);
  rec('radio 关闭：外环/笔画反向', off.ring && off.ring.name === 'md-avd-radio-ring-out' && off.stroke && off.stroke.name === 'md-avd-radio-stroke-out', { r: off.ring, s: off.stroke });

  // ── C. 减少动效收敛 ────────────────────────────────────────────────
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.waitForTimeout(120);
  const rm = await p.evaluate(() => ({
    cb: getComputedStyle(document.querySelector('.md-cb-arm')).animationName,
    rb: getComputedStyle(document.querySelector('.md-avd-radio-dot')).animationName,
    sw: getComputedStyle(document.querySelector('.md-avd-radio-stroke')).strokeWidth,
  }));
  rec('reduced-motion 动画全收敛', rm.cb === 'none' && rm.rb === 'none' && rm.sw === '2px', rm);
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
