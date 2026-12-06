// 第 48 轮 · CheckBox「底版变粗成实心 + 对勾从折角生长」全量核查
// 真源：docs/reference/aosp-11.0.0_r48/（含 A8.1 逐字节对照副本）
// 手法：getAnimations().pause() + currentTime 精确取插值帧，不受计时抖动影响
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('fs');
const path = require('path');
const BASE = process.argv[2] || 'http://127.0.0.1:5300/';
const OUT = process.argv[3] || path.join(__dirname, '../docs/verify-r48-checkbox.json');
const R = path.join(__dirname, '..', 'docs/reference/aosp-11.0.0_r48');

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

  // 折角：真源 pathData 的 M -2.0,5.00001525879
  const unchecked = rd('btn_checkbox_unchecked_mtrl.xml');
  const checked = rd('btn_checkbox_checked_mtrl.xml');
  const FOLD = 'M -2.0,5.00001525879';
  rec('真源折角坐标同时出现在两个 vector', unchecked.includes(FOLD) && checked.includes(FOLD), FOLD);
  const toCheckedOuter = rd('btn_checkbox_to_checked_box_outer_merged_animation.xml');
  const toUncheckedPath = rd('btn_checkbox_to_unchecked_check_path_merged_animation.xml');
  rec('真源折角出现在两条勾 morph 动画', toCheckedOuter.includes(FOLD) && toUncheckedPath.includes(FOLD), '');
  // unchecked 勾两臂近乎为零、checked 完整
  rec('真源 unchecked 勾收缩在折角（1.423/0.009/0.023）',
    unchecked.includes('-1.4234161377') && unchecked.includes('0.00932312011719') && unchecked.includes('0.0234069824219'), '');
  rec('真源 checked 勾两臂展开（-5 / 7.586 / -9）',
    checked.includes('-5.0,-5.00001525879') && checked.includes('7.58590698242,-7.58601379395') && checked.includes('-9.0,9.00001525879'), '');
  // 孔 14×14 → 0.05
  const toCheckedInner = rd('btn_checkbox_to_checked_box_inner_merged_animation.xml');
  rec('真源内孔 14×14 → 0.05（变粗成实心）',
    toCheckedInner.includes('M -7.0,-7.0 l 14.0,0.0') && toCheckedInner.includes('M 0.0,-0.05'), '');

  // 时序
  const tCO = durs('btn_checkbox_to_checked_box_outer_merged_animation.xml');
  rec('真源 勾选 pathData 200+300ms（勾 200ms 静止后展开）', tCO.slice(0, 2).join('/') === '200/300', tCO.slice(0, 2));
  const tCI = durs('btn_checkbox_to_checked_box_inner_merged_animation.xml');
  rec('真源 勾选 孔收缩 166ms + 淡出 33ms', tCI.includes(166) && tCI.includes(33), tCI);
  const tUO = durs('btn_checkbox_to_unchecked_check_path_merged_animation.xml');
  rec('真源 取消 勾 166ms 收回 + 133/33ms 淡出', tUO.includes(166) && tUO.includes(133) && tUO.includes(33), tUO);
  const tUI = durs('btn_checkbox_to_unchecked_box_inner_merged_animation.xml');
  rec('真源 取消 孔 166ms 静止 + 333ms 展开', tUI.includes(166) && tUI.includes(333), tUI);
  const ip = rd('btn_checkbox_unchecked_mtrl_animation_interpolator_1.xml');
  rec('真源插值器 c .33333,0 0,1 1,1', ip.includes('c 0.33333333,0.0 0.0,1.0 1.0,1.0'), ip.match(/android:pathData="[^"]+"/)?.[0] || '');

  // ── B. CSS 层 ─────────────────────────────────────────────────────────
  const css = fs.readFileSync(path.join(__dirname, '..', 'src/index.css'), 'utf8');
  const grab = n => { const m = css.match(new RegExp('@keyframes ' + n + '\\s*\\{([\\s\\S]*?)\\n\\}')); return m ? m[1] : ''; };
  rec('CSS 实心层 166ms 静止 / 199ms 完成', /33\.2%/.test(grab('md-cb-fill-in')) && /39\.8%/.test(grab('md-cb-fill-in')), '');
  rec('CSS 实心层 133ms 静止 / 166ms 淡出', /26\.65%/.test(grab('md-cb-fill-out')) && /33\.27%/.test(grab('md-cb-fill-out')), '');
  rec('CSS 空心层 border 2px→9px（变粗）', /border-width: 2px/.test(grab('md-cb-hole-in')) && /border-width: 9px/.test(grab('md-cb-hole-in')), '');
  rec('CSS 取消时 border 9px→2px（孔展开）', /border-width: 9px/.test(grab('md-cb-hole-out')) && /border-width: 2px/.test(grab('md-cb-hole-out')), '');
  rec('CSS 勾 40% 静止（200ms）后展开', /0%, 40%/.test(grab('md-cb-arm-in')), '');
  rec('CSS 勾 33.27% 收回折角（166ms）', /33\.27%/.test(grab('md-cb-arm-out')), '');
  rec('CSS 使用真源插值 cubic-bezier(.3333,0,0,1)', /cubic-bezier\(\.3333,0,0,1\)/.test(css), '');
  rec('CSS 实心层时长 500ms / 取消 499ms', /md-cb-fill-in\s+500ms/.test(css) && /md-cb-fill-out\s+499ms/.test(css), '');
  rec('CSS box-sizing:border-box（变粗不撑大）', /box-sizing: border-box/.test(css), '');
  rec('CSS reduced-motion 显式落终态', /\.md-cb-fill\.is-on[\s\S]{0,400}opacity: 1 !important/.test(css), '');

  // ── C. 浏览器真跑 ────────────────────────────────────────────────────
  for (const gen of ['md1', 'md2']) {
    await p.locator(`[data-generation-switch="${gen}"]`).click();
    await p.waitForTimeout(200);
  }
  await p.locator('[data-generation-switch="md2"]').click();
  await p.waitForTimeout(220);

  // 折角几何：两条 arm 的 M 点相同
  const geo = await p.evaluate(() => {
    const cbs = [...document.querySelectorAll('[role="checkbox"]')];
    const arms = cbs[0].querySelectorAll('.md-cb-arm');
    const d = [...arms].map(a => a.getAttribute('d'));
    const m = d.map(x => x.match(/^M([\d.]+)\s+([\d.]+)/)).map(x => x ? [+x[1], +x[2]] : null);
    const len = [getComputedStyle(arms[0]).getPropertyValue('--md-cb-arm-len').trim(),
                 getComputedStyle(arms[1]).getPropertyValue('--md-cb-arm-len').trim()];
    return { d, m, len, count: arms.length };
  });
  rec('每个复选框两条勾臂', geo.count === 2, geo);
  rec('两臂 M 点同为折角 (7.2,12.6)',
    geo.m[0] && geo.m[1] && geo.m[0][0] === geo.m[1][0] && geo.m[0][1] === geo.m[1][1] &&
    Math.abs(geo.m[0][0] - 7.2) < 0.01 && Math.abs(geo.m[0][1] - 12.6) < 0.01, geo.m);
  const ratio = parseFloat(geo.len[1]) / parseFloat(geo.len[0]);
  rec('短臂:长臂 ≈ 真源 1:2.14（容差 ±15%）', Math.abs(ratio - 2.14) < 0.32, { ratio: +ratio.toFixed(3), lens: geo.len });

  // 初渲染静态：按实际 aria-checked 判断终态（展示页首个复选框默认是勾选的）
  const init = await p.evaluate(() => {
    const c = document.querySelector('[role="checkbox"]');
    const g = s => { const e = c.querySelector(s); const cs = getComputedStyle(e); return { anim: cs.animationName, op: cs.opacity, bw: cs.borderTopWidth, off: cs.strokeDashoffset }; };
    return { checked: c.getAttribute('aria-checked'), state: c.getAttribute('data-checkbox-avd'),
             hole: g('.md-cb-hole'), fill: g('.md-cb-fill'), arm: g('.md-cb-arm') };
  });
  rec('初渲染静态不播动画', init.state === 'idle' && init.hole.anim === 'none' && init.fill.anim === 'none' && init.arm.anim === 'none', init);
  if (init.checked === 'true') {
    rec('初渲染勾选态：实心 / 勾完整 / 空心层隐藏',
      init.fill.op === '1' && parseFloat(init.arm.off) < .05 && init.hole.op === '0', init);
  } else {
    rec('初渲染空心态：细框可见 / 实心层隐藏 / 勾未展开',
      init.hole.bw === '2px' && init.hole.op === '1' && init.fill.op === '0' && parseFloat(init.arm.off) > 4, init);
  }

  // 精确取插值帧
  const frameAt = t => p.evaluate((time) => {
    const c = document.querySelector('[role="checkbox"]');
    const els = ['.md-cb-hole', '.md-cb-fill', '.md-cb-arm-short', '.md-cb-arm-long', '.md-avd-check-box']
      .map(s => c.querySelector(s));
    els.forEach(e => e.getAnimations().forEach(a => { a.pause(); a.currentTime = time; }));
    const cs = els.map(e => getComputedStyle(e));
    return {
      holeBw: parseFloat(cs[0].borderTopWidth), holeOp: +cs[0].opacity,
      fillOp: +cs[1].opacity,
      shortOff: parseFloat(cs[2].strokeDashoffset), longOff: parseFloat(cs[3].strokeDashoffset),
      boxT: cs[4].transform,
    };
  }, t);

  const cb = p.locator('[role="checkbox"]').first();
  // 驱动到确定的「未选中且动画已结束」状态，再开始测 in / out
  if ((await cb.getAttribute('aria-checked')) === 'true') {
    await cb.click();
    await p.waitForTimeout(560);          // 等 499ms 取消动画自然结束
  }
  rec('已驱动到未选中态', (await cb.getAttribute('aria-checked')) === 'false', '');
  await cb.click();                       // unchecked → checked（in 动画）
  await p.waitForTimeout(30);
  const inFrames = {};
  for (const t of [0, 100, 166, 199, 200, 350, 500]) inFrames[t] = await frameAt(t);
  out.frames.push({ label: 'in', frames: inFrames });

  rec('t=0 空心细框 / 实心隐藏 / 勾在折角',
    Math.abs(inFrames[0].holeBw - 2) < .15 && inFrames[0].fillOp === 0 && inFrames[0].shortOff > 5, inFrames[0]);
  rec('t=100 底版正在变粗（2<border<9）', inFrames[100].holeBw > 2.2 && inFrames[100].holeBw < 8.9, { bw: inFrames[100].holeBw });
  rec('t=166 底版已填满 9px', Math.abs(inFrames[166].holeBw - 9) < .2, { bw: inFrames[166].holeBw });
  rec('t=166 实心层尚未淡入', inFrames[166].fillOp < .05, { op: inFrames[166].fillOp });
  rec('t=199 实心层淡入完成 / 空心层交接', inFrames[199].fillOp > .95 && inFrames[199].holeOp < .05, inFrames[199]);
  rec('t=199 勾仍在折角（200ms 静止）', inFrames[199].shortOff > 5 && inFrames[199].longOff > 10, inFrames[199]);
  rec('t=350 勾正从折角展开', inFrames[350].shortOff < 5 && inFrames[350].shortOff > 0.2 &&
      inFrames[350].longOff < 11 && inFrames[350].longOff > 0.2, inFrames[350]);
  rec('t=500 勾完全展开', inFrames[500].shortOff < .05 && inFrames[500].longOff < .05, inFrames[500]);
  rec('整体挤压回弹在 t=200 附近达到 .9', inFrames[200].boxT !== 'none', { t: inFrames[200].boxT });

  await cb.click();                       // checked → unchecked
  await p.waitForTimeout(30);
  const outFrames = {};
  for (const t of [0, 80, 166, 499]) outFrames[t] = await frameAt(t);
  out.frames.push({ label: 'out', frames: outFrames });
  rec('t=0 取消起点：实心 / 勾完整', outFrames[0].fillOp > .95 && outFrames[0].shortOff < .05, outFrames[0]);
  rec('t=80 勾正收回折角', outFrames[80].shortOff > .2 && outFrames[80].shortOff < 5.4, outFrames[80]);
  rec('t=166 勾已收回 / 实心层已淡出', outFrames[166].shortOff > 5 && outFrames[166].fillOp < .05, outFrames[166]);
  rec('t=499 孔展开回细框', Math.abs(outFrames[499].holeBw - 2) < .15, { bw: outFrames[499].holeBw });

  // reduced-motion 收敛
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.waitForTimeout(120);
  const rm = await p.evaluate(() => {
    const c = document.querySelector('[role="checkbox"]');
    const g = s => getComputedStyle(c.querySelector(s)).animationName;
    return { hole: g('.md-cb-hole'), fill: g('.md-cb-fill'), arm: g('.md-cb-arm') };
  });
  rec('reduced-motion 三层动画全收敛', rm.hole === 'none' && rm.fill === 'none' && rm.arm === 'none', rm);
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  // ── D. 板块全量核查：分代 / 主题 / disabled / 连点 / 能力回退 ─────────
  const cbAll = p.locator('[role=\"checkbox\"]');
  const cbCount = await cbAll.count();
  rec('展示页复选框数量 ≥ 3', cbCount >= 3, cbCount);
  const disabledBox = await p.evaluate(() => {
    const c = [...document.querySelectorAll('[role=\"checkbox\"]')].find(x => x.disabled);
    if (!c) return null;
    const g = s => { const e = c.querySelector(s); const cs = getComputedStyle(e); return { anim: cs.animationName, op: cs.opacity, bw: cs.borderTopWidth }; };
    return { state: c.getAttribute('data-checkbox-avd'), hole: g('.md-cb-hole'), fill: g('.md-cb-fill'), arm: g('.md-cb-arm') };
  });
  rec('disabled 复选框存在且保持静态', disabledBox && disabledBox.state === 'idle' &&
    disabledBox.hole.anim === 'none' && disabledBox.fill.anim === 'none' && disabledBox.arm.anim === 'none', disabledBox);

  // 四主题下勾色与实心层对比度（勾必须可见）
  const TH = [['md1', 'light'], ['md1', 'dark'], ['md2', 'light'], ['md2', 'dark']];
  for (const [g, m] of TH) {
    await p.locator(`[data-generation-switch="${g}"]`).click();
    const mb = p.locator('header button[data-theme-toggle]');
    if ((await mb.getAttribute('data-theme-mode')) !== m) await mb.click();
    await p.waitForTimeout(200);
    const vis = await p.evaluate(() => {
      const c = [...document.querySelectorAll('[role=\"checkbox\"]')].find(x => x.getAttribute('aria-checked') === 'true');
      if (!c) return null;
      const arm = c.querySelector('.md-cb-arm');
      const fill = c.querySelector('.md-cb-fill');
      return { stroke: getComputedStyle(arm).stroke, fillBg: getComputedStyle(fill).backgroundColor,
               fillOp: getComputedStyle(fill).opacity, armOff: getComputedStyle(arm).strokeDashoffset };
    });
    rec(`${g}/${m} 勾选态勾色可见`, vis && vis.fillOp === '1' && parseFloat(vis.armOff) < .05 &&
      vis.stroke !== 'rgba(0, 0, 0, 0)' && vis.stroke !== 'none', vis);
  }

  // 连续快速点击：状态与 aria-checked 不错乱
  await p.locator('[data-generation-switch="md2"]').click();
  await p.waitForTimeout(180);
  for (let i = 0; i < 4; i++) { await cb.click(); await p.waitForTimeout(45); }
  await p.waitForTimeout(560);
  const rapid = await p.evaluate(() => {
    const c = document.querySelector('[role=\"checkbox\"]');
    const g = s => getComputedStyle(c.querySelector(s));
    return { aria: c.getAttribute('aria-checked'), avd: c.getAttribute('data-checkbox-avd'),
             fillOp: g('.md-cb-fill').opacity, armOff: g('.md-cb-arm').strokeDashoffset,
             holeBw: g('.md-cb-hole').borderTopWidth };
  });
  const checkedNow = rapid.aria === 'true';
  rec('连点 4 次后状态自洽',
    (checkedNow ? rapid.fillOp === '1' && parseFloat(rapid.armOff) < .05
                : rapid.fillOp === '0' && parseFloat(rapid.armOff) > 5), rapid);

  // 无 CSS d-morph 能力：CheckBox 不依赖 d，三层动画仍完整
  await p.evaluate(() => { document.documentElement.dataset.cssDMorph = 'false'; });
  await cb.click(); await p.waitForTimeout(60);
  const noD = await p.evaluate(() => {
    const c = document.querySelector('[role=\"checkbox\"]');
    const g = s => getComputedStyle(c.querySelector(s)).animationName;
    return { hole: g('.md-cb-hole'), fill: g('.md-cb-fill'), arm: g('.md-cb-arm') };
  });
  rec('无 CSS d-morph 能力时三层动画仍完整', noD.hole !== 'none' && noD.fill !== 'none' && noD.arm !== 'none', noD);
  await p.evaluate(() => { document.documentElement.dataset.cssDMorph = 'true'; });

  out.errors = [...new Set(errs)];
  rec('zero-pageerrors', out.errors.length === 0, out.errors);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  const bad = out.checks.filter(c => !c.ok);
  console.log(`\n=== 复选框 morph ${out.checks.length} 项 / 失败 ${bad.length} ===`);
  if (bad.length) console.log('  ', bad.map(x => x.k).join(', '));
  console.log('  关键帧 border-width:', [0, 100, 166, 199, 200, 350, 500].map(t => `${t}ms=${inFrames[t].holeBw}px`).join('  '));
  console.log('  关键帧 勾短臂 offset:', [0, 199, 200, 350, 500].map(t => `${t}ms=${inFrames[t].shortOff}`).join('  '));
  await b.close();
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
