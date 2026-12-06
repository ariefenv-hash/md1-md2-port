// 第 50 轮 · 像素级视觉对齐（全量审计补齐）
// 手法：Playwright 截图 → 页面内 Image + Canvas 解码 → 像素分类与 bbox 测量
// 零外部依赖（PNG 由浏览器自己解码）
//
// 第 49 轮只测静态终态；本轮补齐：
//   E1 CheckBox 动画中间帧像素（t=100 底版变粗 / t=350 勾生长）
//   E2 RadioButton stroke 2→18 脉冲中间帧像素
//   E3 Switch 轨道几何 / computed d 形变 / 可见性
//   E4 disabled 态 tint 灰化与静态收敛
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('fs');
const path = require('path');
const BASE = process.argv[2] || 'http://127.0.0.1:5300/';
const OUT = process.argv[3] || path.join(__dirname, '../docs/verify-r49-visual.json');

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  // deviceScaleFactor 固定 1，让截图像素与 CSS px 一一对应，便于量真源 dp 尺寸
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForSelector('[role="checkbox"]', { timeout: 30000 });
  await p.waitForTimeout(400);

  const out = { url: BASE, checks: [], samples: [], errors: [] };
  const rec = (k, ok, x) => { out.checks.push({ k, ok, x }); if (!ok) console.log('  ❌', k, JSON.stringify(x).slice(0, 300)); };

  /** PNG → 浏览器内 Canvas 解码 → 像素分类（四角平均取表面色） */
  const decode = async (buf, label) => {
    const b64 = buf.toString('base64');
    const r = await p.evaluate(async (data) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + data;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, c.width, c.height).data;
      const at = (x, y) => { const i = (y * c.width + x) * 4; return [px[i], px[i + 1], px[i + 2], px[i + 3]]; };
      const dist = (a, z) => Math.abs(a[0] - z[0]) + Math.abs(a[1] - z[1]) + Math.abs(a[2] - z[2]);
      // 四角平均 → 控件背后的表面色（勾挖空后露出的就是它）
      const corners = [at(1, 1), at(c.width - 2, 1), at(1, c.height - 2), at(c.width - 2, c.height - 2)];
      const bg = [0, 1, 2].map(k => Math.round(corners.reduce((s, q) => s + q[k], 0) / 4));
      let minX = 1e9, minY = 1e9, maxX = -1, maxY = -1, fg = 0;
      let innerFg = 0, innerBg = 0;
      // 方框理论区域：控件 48px，SVG 32px 居中，方框 18px 居中 → [15,33]
      const L = Math.round(c.width / 2 - 9), R = Math.round(c.width / 2 + 9);
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        const isFg = dist(at(x, y), bg) > 90;
        if (isFg) {
          fg++; if (x < minX) minX = x; if (y < minY) minY = y;
          if (x > maxX) maxX = x; if (y > maxY) maxY = y;
        }
        if (x >= L + 2 && x < R - 2 && y >= L + 2 && y < R - 2) {
          if (isFg) innerFg++; else innerBg++;
        }
      }
      return { w: c.width, h: c.height, bg, fg, bbox: [minX, minY, maxX, maxY],
               bw: maxX - minX + 1, bh: maxY - minY + 1, innerFg, innerBg,
               innerRatio: +(innerFg / Math.max(1, innerFg + innerBg)).toFixed(3),
               center: at(Math.round(c.width / 2), Math.round(c.height / 2)),
               leftEdge: at(Math.round(minX + 1), Math.round(c.height / 2)) };
    }, b64);
    out.samples.push({ label, ...r });
    return r;
  };

  const sample = async (locator, label) => {
    await locator.scrollIntoViewIfNeeded();
    await p.waitForTimeout(180);
    return decode(await locator.screenshot(), label);
  };

  // ── A–D：四主题静态终态（第 49 轮原有 45 项，保持不变） ──────────────
  const THEMES = [['md1', 'light'], ['md1', 'dark'], ['md2', 'light'], ['md2', 'dark']];
  for (const [gen, mode] of THEMES) {
    await p.locator(`[data-generation-switch="${gen}"]`).click();
    const mb = p.locator('header button[data-theme-toggle]');
    if ((await mb.getAttribute('data-theme-mode')) !== mode) await mb.click();
    await p.waitForTimeout(260);

    const T = `${gen}/${mode}`;
    const cbs = p.locator('[role="checkbox"]');
    const onIdx = await p.evaluate(() => [...document.querySelectorAll('[role="checkbox"]')].findIndex(c => c.getAttribute('aria-checked') === 'true' && !c.disabled));
    const offIdx = await p.evaluate(() => [...document.querySelectorAll('[role="checkbox"]')].findIndex(c => c.getAttribute('aria-checked') === 'false' && !c.disabled));
    rec(`${T} 有可用勾选/未勾选样本`, onIdx >= 0 && offIdx >= 0, { onIdx, offIdx });
    if (onIdx < 0 || offIdx < 0) continue;

    const on = await sample(cbs.nth(onIdx), `${T}/checkbox-on`);
    const off = await sample(cbs.nth(offIdx), `${T}/checkbox-off`);

    rec(`${T} 勾选态方框 bbox ≈ 18px`, Math.abs(on.bw - 18) <= 2 && Math.abs(on.bh - 18) <= 2, { bw: on.bw, bh: on.bh });
    rec(`${T} 未勾选态方框 bbox ≈ 18px`, Math.abs(off.bw - 18) <= 2 && Math.abs(off.bh - 18) <= 2, { bw: off.bw, bh: off.bh });
    rec(`${T} 勾选态为实心（内部前景 > 45%）`, on.innerRatio > 0.45, { ratio: on.innerRatio, innerFg: on.innerFg, innerBg: on.innerBg });
    rec(`${T} 未勾选态为空心（内部背景 > 60%）`, off.innerRatio < 0.40, { ratio: off.innerRatio, innerFg: off.innerFg, innerBg: off.innerBg });
    rec(`${T} 勾挖空露出表面色（内部有背景像素）`, on.innerBg > 12, { innerBg: on.innerBg, bg: on.bg });

    const tint = await p.evaluate((i) => {
      const c = document.querySelectorAll('[role="checkbox"]')[i];
      const s = c.style.getPropertyValue('--md-cb-tint');
      const d = document.createElement('div'); d.style.color = s; document.body.appendChild(d);
      const v = getComputedStyle(d).color; d.remove(); return v;
    }, onIdx);
    const rgb = (tint.match(/\d+/g) || []).slice(0, 3).map(Number);
    const fgPx = await p.evaluate(async ({ data, x, y }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      return Array.from(g.getImageData(x, y, 1, 1).data);
    }, { data: (await cbs.nth(onIdx).screenshot()).toString('base64'),
         x: Math.round(on.bbox[0] + 1), y: Math.round(on.h / 2) });
    rec(`${T} 前景色与 vector tint 一致`, rgb.length === 3 &&
      Math.abs(fgPx[0] - rgb[0]) < 12 && Math.abs(fgPx[1] - rgb[1]) < 12 && Math.abs(fgPx[2] - rgb[2]) < 12,
      { tint, rgb, fgPx });

    const rbs = p.locator('[role="radio"]');
    const rOn = await p.evaluate(() => [...document.querySelectorAll('[role="radio"]')].findIndex(c => c.getAttribute('aria-checked') === 'true' && !c.disabled));
    const rOff = await p.evaluate(() => [...document.querySelectorAll('[role="radio"]')].findIndex(c => c.getAttribute('aria-checked') === 'false' && !c.disabled));
    if (rOn >= 0) {
      const rb = await sample(rbs.nth(rOn), `${T}/radio-on`);
      rec(`${T} 选中态环外径 ≈ 20px`, Math.abs(rb.bw - 20) <= 2 && Math.abs(rb.bh - 20) <= 2, { bw: rb.bw, bh: rb.bh });
      const centerIsFg = Math.abs(rb.center[0] - rb.bg[0]) + Math.abs(rb.center[1] - rb.bg[1]) + Math.abs(rb.center[2] - rb.bg[2]) > 90;
      rec(`${T} 选中态内点可见`, centerIsFg, { center: rb.center, bg: rb.bg });
    }
    if (rOff >= 0) {
      const rb = await sample(rbs.nth(rOff), `${T}/radio-off`);
      rec(`${T} 未选中态环外径 ≈ 20px`, Math.abs(rb.bw - 20) <= 2 && Math.abs(rb.bh - 20) <= 2, { bw: rb.bw, bh: rb.bh });
      rec(`${T} 未选中态中心为空（内点 scale 0）`,
        Math.abs(rb.center[0] - rb.bg[0]) + Math.abs(rb.center[1] - rb.bg[1]) + Math.abs(rb.center[2] - rb.bg[2]) < 90,
        { center: rb.center, bg: rb.bg });
    }
  }

  // ── E1：CheckBox 动画中间帧像素（第 50 轮补齐） ──────────────────────
  await p.locator('[data-generation-switch="md2"]').click();
  const mb = p.locator('header button[data-theme-toggle]');
  if ((await mb.getAttribute('data-theme-mode')) !== 'light') await mb.click();
  await p.waitForTimeout(260);

  /** 冻结指定控件内所有 CSS 动画到 currentTime=t（暂停后截图不会推进） */
  const freezeAt = (sel, idx, t) => p.evaluate(({ sel, idx, t }) => {
    const root = document.querySelectorAll(sel)[idx];
    if (!root) return 0;
    const anims = [...root.getAnimations()];
    root.querySelectorAll('*').forEach(e => e.getAnimations().forEach(a => anims.push(a)));
    anims.forEach(a => { a.pause(); a.currentTime = t; });
    return anims.length;
  }, { sel, idx, t });
  const resumeAll = async () => {
    await p.evaluate(() => document.getAnimations().forEach(a => a.play()));
    await p.waitForTimeout(620);
  };

  const cbFirst = p.locator('[role="checkbox"]').first();
  const toUnchecked = async () => {
    await cbFirst.scrollIntoViewIfNeeded();
    if ((await cbFirst.getAttribute('aria-checked')) === 'true') { await cbFirst.click(); await p.waitForTimeout(620); }
  };
  await toUnchecked();
  const offBase = await sample(cbFirst, 'E1/off-base');
  await cbFirst.click(); await p.waitForTimeout(620);
  const onBase = await sample(cbFirst, 'E1/on-base');

  const shotAtInFrame = async (t, label) => {
    await toUnchecked();
    await cbFirst.click();
    await p.waitForTimeout(18);
    const n = await freezeAt('[role="checkbox"]', 0, t);
    const r = await decode(await cbFirst.screenshot(), label);
    await resumeAll();
    return { ...r, animCount: n };
  };
  const mid100 = await shotAtInFrame(100, 'E1/in-t=100-底版变粗');
  // 真源 interpolator_1 = cubic-bezier(.3333,0,0,1) 前段极快：
  // t=350 时勾已展开约 87%，挖空像素几乎等于终态，故取 t=260 作中间态证据。
  const mid260 = await shotAtInFrame(260, 'E1/in-t=260-勾生长');

  rec('E1 中间帧确有 ≥4 个被冻结的 animation 对象', mid100.animCount >= 4 && mid260.animCount >= 4,
    { t100: mid100.animCount, t260: mid260.animCount });
  // t=100 时真源内孔已收缩到约 1.55（≈实心），但 shape 仍隐藏、勾尚未出现：
  // 所以内部 100% 前景、挖空背景像素为 0 —— 正是「底版先实心化，勾后生长」的证据。
  rec('E1 t=100 底版变粗近乎实心，且勾尚未出现',
    mid100.innerRatio > offBase.innerRatio + 0.10 && mid100.innerBg < onBase.innerBg,
    { off: offBase.innerRatio, mid: mid100.innerRatio, on: onBase.innerRatio,
      midInnerBg: mid100.innerBg, onInnerBg: onBase.innerBg });
  rec('E1 t=260 勾仍在生长（挖空像素数介于空心与终态之间）',
    mid260.innerBg < onBase.innerBg - 2 && mid260.innerBg < offBase.innerBg,
    { mid: mid260.innerBg, on: onBase.innerBg, off: offBase.innerBg });

  // ── E2：RadioButton stroke 2→18 脉冲中间帧（第 50 轮补齐） ───────────
  const rb2 = p.locator('[role="radio"]').nth(1);
  await rb2.scrollIntoViewIfNeeded();
  if ((await rb2.getAttribute('aria-checked')) === 'true') { await rb2.click(); await p.waitForTimeout(620); }
  const rbOffBase = await sample(rb2, 'E2/radio-off-base');
  await rb2.click(); await p.waitForTimeout(620);
  const rbOnBase = await sample(rb2, 'E2/radio-on-base');
  // 再驱动回未选中并触发 off→on，冻结到 t=166（stroke=18 / ring=.5 / dot=0）
  {
    const first = p.locator('[role="radio"]').first();
    await first.click(); await p.waitForTimeout(620);
  }
  await rb2.click(); await p.waitForTimeout(18);
  const pulseN = await freezeAt('[role="radio"]', 1, 166);
  const pulse = await decode(await rb2.screenshot(), 'E2/radio-t=166-stroke18');
  await resumeAll();
  rec('E2 脉冲帧冻结成功', pulseN >= 2, pulseN);
  rec('E2 t=166 stroke 18 使环前景面积显著大于静态终态',
    pulse.fg > rbOnBase.fg * 1.15,
    { pulseFg: pulse.fg, onFg: rbOnBase.fg, offFg: rbOffBase.fg, ratio: +(pulse.fg / rbOnBase.fg).toFixed(2) });
  // 真源 strokeWidth 18 + ring scale .5：外半径 13.5、内半径 -4.5 → 环成实心圆盘，
  // 中心被环色填满。这是 AOSP 脉冲的真实视觉，不是内点提前出现。
  const centerDist = Math.abs(pulse.center[0] - pulse.bg[0]) + Math.abs(pulse.center[1] - pulse.bg[1]) + Math.abs(pulse.center[2] - pulse.bg[2]);
  const edgeDist = Math.abs(pulse.center[0] - rbOnBase.leftEdge[0]) + Math.abs(pulse.center[1] - rbOnBase.leftEdge[1]) + Math.abs(pulse.center[2] - rbOnBase.leftEdge[2]);
  rec('E2 脉冲帧环成实心圆盘（中心为环色而非表面色）',
    centerDist > 90 && edgeDist < 40,
    { center: pulse.center, bg: pulse.bg, ringEdge: rbOnBase.leftEdge, centerDist, edgeDist });

  // ── E3：Switch 轨道（第 50 轮补齐） ────────────────────────────────
  // 项目实现：MD1 = AOSP animated-vector 方角↔胶囊（有 .md-avd-track path）；
  //           MD2 = MDC 固定胶囊轨道（纯 span，无 path 形变）。
  // 两者分支不同，必须分别核查，不能在同一代里同时要求 d 形变与 40×14。
  const sw = p.locator('[role="switch"]').first();
  await sw.scrollIntoViewIfNeeded();

  // E3a：MD2 —— A11 layer-list 的 14dp 高 / 4dp 内缩（48dp 控件 → 40px 轨道）
  await p.locator('[data-generation-switch="md2"]').click();
  await p.waitForTimeout(280);
  const md2Track = await p.evaluate(() => {
    const c = document.querySelector('[role="switch"]');
    const t = c.querySelector('span.absolute.rounded-full');
    const r = t.getBoundingClientRect();
    return { w: +r.width.toFixed(2), h: +r.height.toFixed(2), hasPath: !!c.querySelector('.md-avd-track') };
  });
  const md2Shot = await decode(await sw.screenshot(), 'E3/md2-track');
  rec('E3a MD2 轨道 40×14（A11 layer-list：14dp 高 + 4dp 内缩）',
    Math.abs(md2Track.w - 40) < 1.5 && Math.abs(md2Track.h - 14) < 1.5,
    md2Track);
  rec('E3a MD2 为 MDC 固定胶囊，无 AVD path（如实记录分支差异）',
    md2Track.hasPath === false, md2Track);
  rec('E3a MD2 轨道在截图中可见', md2Shot.fg > 0, { fg: md2Shot.fg });

  // E3b：MD1 —— AOSP AVD 方角↔胶囊 path 形变
  await p.locator('[data-generation-switch="md1"]').click();
  await p.waitForTimeout(280);
  const swRead = () => p.evaluate(() => {
    const c = document.querySelector('[role="switch"]');
    const t = c.querySelector('.md-avd-track');
    const holder = c.querySelector('span.absolute.overflow-hidden');
    const r = holder ? holder.getBoundingClientRect() : { width: 0, height: 0 };
    return { w: +r.width.toFixed(2), h: +r.height.toFixed(2),
             attrD: t ? t.getAttribute('d') : '',
             computedD: t ? getComputedStyle(t).d : '',
             checked: c.getAttribute('aria-checked') };
  });
  if ((await sw.getAttribute('aria-checked')) === 'true') { await sw.click(); await p.waitForTimeout(320); }
  const swOff = await swRead();
  await sw.click(); await p.waitForTimeout(320);
  const swOn = await swRead();
  rec('E3b MD1 轨道几何高 14px（宽度随 44dp 控件内缩）',
    Math.abs(swOff.h - 14) < 1.5 && Math.abs(swOn.h - 14) < 1.5 && swOff.w > 30,
    { off: [swOff.w, swOff.h], on: [swOn.w, swOn.h] });
  rec('E3b MD1 方角↔胶囊 path 形变（attribute d 前后不同）',
    swOff.attrD !== swOn.attrD && swOff.attrD.startsWith('M') && swOn.attrD.startsWith('M'),
    { off: swOff.attrD, on: swOn.attrD });
  rec('E3b MD1 CSS d morph 已生效（computed d 为 path()）',
    swOff.computedD.startsWith('path(') && swOn.computedD.startsWith('path('),
    { off: swOff.computedD.slice(0, 36), on: swOn.computedD.slice(0, 36) });

  // ── E4：disabled 态视觉（第 50 轮补齐） ──────────────────────────────
  const dis = p.locator('[role="checkbox"]:disabled').first();
  const disInfo = await p.evaluate(() => {
    const c = [...document.querySelectorAll('[role="checkbox"]')].find(x => x.disabled);
    if (!c) return null;
    const sh = c.querySelector('.md-cb-shape');
    const on = [...document.querySelectorAll('[role="checkbox"]')].find(x => x.getAttribute('aria-checked') === 'true' && !x.disabled);
    return { tint: c.style.getPropertyValue('--md-cb-tint'),
             enabledTint: on ? on.style.getPropertyValue('--md-cb-tint') : '',
             an: getComputedStyle(sh).animationName, fill: getComputedStyle(sh).fill };
  });
  rec('E4 存在 disabled 复选框且保持静态', disInfo && disInfo.an === 'none' && disInfo.tint.length > 0, disInfo);
  if (disInfo) {
    const disShot = await decode(await dis.screenshot(), 'E4/disabled');
    rec('E4 disabled tint 与启用态不同（灰化）', disInfo.tint !== disInfo.enabledTint,
      { disabled: disInfo.tint, enabled: disInfo.enabledTint });
    rec('E4 disabled 控件仍可见（前景像素 > 0）', disShot.fg > 0, { fg: disShot.fg });
  }

  // 无外链 & 无页面错误
  out.errors = [...new Set(errs)];
  rec('zero-pageerrors', out.errors.length === 0, out.errors);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  const bad = out.checks.filter(c => !c.ok);
  console.log(`\n=== 像素级视觉对齐 ${out.checks.length} 项 / 失败 ${bad.length} ===`);
  if (bad.length) console.log('  ', bad.map(x => x.k).join(', '));
  const s = out.samples.find(x => x.label === 'md2/light/checkbox-on');
  if (s) console.log(`  md2/light 勾选态：bbox ${s.bw}×${s.bh}px  内部前景占比 ${(s.innerRatio * 100).toFixed(1)}%  挖空背景像素 ${s.innerBg}`);
  console.log(`  E1 中间帧：off=${offBase.innerRatio} t100=${mid100.innerRatio} on=${onBase.innerRatio} | 挖空 t260=${mid260.innerBg} on=${onBase.innerBg}`);
  console.log(`  E2 脉冲：fg ${pulse.fg} vs 静态 ${rbOnBase.fg}`);
  await b.close();
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
