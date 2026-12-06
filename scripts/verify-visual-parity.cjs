// 第 49 轮 · 像素级视觉对齐：把 AOSP vector 渲染结果与真源几何/配色逐项比对
// 手法：Playwright 截图 → 页面内 Image + Canvas 解码 → 像素分类与 bbox 测量
// 零外部依赖（PNG 由浏览器自己解码）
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

  /** 截一个控件，把 PNG 送回页面用 canvas 解码，返回像素分类统计 */
  const sample = async (locator, label) => {
    await locator.scrollIntoViewIfNeeded();
    await p.waitForTimeout(180);
    const buf = await locator.screenshot();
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
      // 方框理论区域：控件 48px，SVG 36px 居中，方框 18px 居中 → [15,33]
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
               center: at(Math.round(c.width / 2), Math.round(c.height / 2)) };
    }, b64);
    out.samples.push({ label, ...r });
    return r;
  };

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

    // ① 尺寸：AOSP 32dp drawable → 方框 16dp；项目按 MDC 口径缩到 18px，两代一致
    rec(`${T} 勾选态方框 bbox ≈ 18px`, Math.abs(on.bw - 18) <= 2 && Math.abs(on.bh - 18) <= 2, { bw: on.bw, bh: on.bh });
    rec(`${T} 未勾选态方框 bbox ≈ 18px`, Math.abs(off.bw - 18) <= 2 && Math.abs(off.bh - 18) <= 2, { bw: off.bw, bh: off.bh });
    // ② 实心 / 空心：勾选态内部前景占多数，未勾选态内部背景占多数
    rec(`${T} 勾选态为实心（内部前景 > 45%）`, on.innerRatio > 0.45, { ratio: on.innerRatio, innerFg: on.innerFg, innerBg: on.innerBg });
    rec(`${T} 未勾选态为空心（内部背景 > 60%）`, off.innerRatio < 0.40, { ratio: off.innerRatio, innerFg: off.innerFg, innerBg: off.innerBg });
    // ③ 勾是「反向子路径挖空」：实心框内部仍存在背景色像素，且中心附近就是背景
    rec(`${T} 勾挖空露出表面色（内部有背景像素）`, on.innerBg > 12, { innerBg: on.innerBg, bg: on.bg });
    // ④ 前景色 == AOSP vector tint（组件 --md-cb-tint），不是自造色
    const tint = await p.evaluate((i) => {
      const c = document.querySelectorAll('[role="checkbox"]')[i];
      const s = c.style.getPropertyValue('--md-cb-tint');
      const d = document.createElement('div'); d.style.color = s; document.body.appendChild(d);
      const v = getComputedStyle(d).color; d.remove(); return v;
    }, onIdx);
    const rgb = (tint.match(/\d+/g) || []).slice(0, 3).map(Number);
    // 取 bbox 内一个明确的前景像素与 tint 比较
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

    // RadioButton：环 20px / 点 10px，选中态中心为前景、环点之间为背景
    const rbs = p.locator('[role="radio"]');
    const rOn = await p.evaluate(() => [...document.querySelectorAll('[role="radio"]')].findIndex(c => c.getAttribute('aria-checked') === 'true' && !c.disabled));
    const rOff = await p.evaluate(() => [...document.querySelectorAll('[role="radio"]')].findIndex(c => c.getAttribute('aria-checked') === 'false' && !c.disabled));
    if (rOn >= 0) {
      const rb = await sample(rbs.nth(rOn), `${T}/radio-on`);
      rec(`${T} 选中态环外径 ≈ 20px`, Math.abs(rb.bw - 20) <= 2 && Math.abs(rb.bh - 20) <= 2, { bw: rb.bw, bh: rb.bh });
      // 中心点（内点）是前景色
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

  // 无外链 & 无页面错误
  out.errors = [...new Set(errs)];
  rec('zero-pageerrors', out.errors.length === 0, out.errors);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  const bad = out.checks.filter(c => !c.ok);
  console.log(`\n=== 像素级视觉对齐 ${out.checks.length} 项 / 失败 ${bad.length} ===`);
  if (bad.length) console.log('  ', bad.map(x => x.k).join(', '));
  const s = out.samples.find(x => x.label === 'md2/light/checkbox-on');
  if (s) console.log(`  md2/light 勾选态：bbox ${s.bw}×${s.bh}px  内部前景占比 ${(s.innerRatio * 100).toFixed(1)}%  挖空背景像素 ${s.innerBg}`);
  await b.close();
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
