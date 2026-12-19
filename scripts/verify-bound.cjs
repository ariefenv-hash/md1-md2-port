/* 第 64 轮 · 全局封边与展示合并（真 Chrome + Playwright）
 * 断言：① 页面不被任何展示容器撑破；② 演示面板封边可见且不越界；
 *       ③ 横滑容器统一 contain 且不越界；④ 应用展示已合并（控件同区、
 *       组件链与两栏演示同面板）；⑤ 两代切换后口径不变。
 * 用法：node scripts/verify-bound.cjs [url] [out.json]
 */
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('fs');
const path = require('path');
const URL = process.argv[2] || 'http://127.0.0.1:5301/md1-md2-port/';
const OUT = process.argv[3] || path.join(__dirname, '../docs/verify-r64-bound.json');

const checks = [];
let pass = 0, fail = 0;
const ok = (c, m) => {
  checks.push({ k: m, ok: !!c });
  if (c) pass++; else { fail++; console.log('  ✗ ' + m); }
};

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const httpFail = [], errs = [];
  for (const w of [360, 480, 768, 1280]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    p.on('response', r => { if (r.status() >= 400) httpFail.push([r.status(), r.url()]); });
    p.on('pageerror', e => errs.push(String(e.message).slice(0, 160)));
    await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForSelector('header', { timeout: 30000 });

    const r = await p.evaluate(() => {
      const box = e => { const x = e.getBoundingClientRect(); return { l: Math.round(x.left), r: Math.round(x.right), w: Math.round(x.width), h: Math.round(x.height) }; };
      const cs = e => getComputedStyle(e);
      const panels = [...document.querySelectorAll('.md-demo-panel')].map(e => ({
        ...box(e), border: cs(e).borderTopWidth, radius: cs(e).borderTopLeftRadius,
        maxW: cs(e).maxWidth,
      }));
      const scrolls = [...document.querySelectorAll('.md-scroll-bound')].map(e => ({
        ...box(e), ov: cs(e).overflowX, contain: cs(e).overscrollBehaviorX,
      }));
      const cutSel = [...document.querySelectorAll('[data-cut-select]')];
      const sizeSel = [...document.querySelectorAll('[data-cut-size-select]')];
      const chain = document.querySelector('[data-system-overscroll-chain]');
      const swipe = document.querySelector('[data-swipe-demo]');
      const edge = document.querySelector('[data-edge-demo]');
      const root = document.querySelector('.md-bound');
      return {
        vw: innerWidth, scrollW: document.documentElement.scrollWidth,
        root: root ? { ...box(root), bound: root.classList.contains('md-bound'),
          maxW: cs(root).maxWidth, boxSizing: cs(root).boxSizing } : null,
        panels, scrolls,
        leftoverOverflow: document.querySelectorAll('.overflow-x-auto').length,
        cutMerged: cutSel.length === 4 && sizeSel.length === 3 &&
          cutSel.every(e => e.parentElement === sizeSel[0].parentElement) &&
          sizeSel[0].parentElement.classList.contains('md-demo-actions'),
        chainMerged: !!(chain && swipe && edge &&
          chain.parentElement === swipe.parentElement && edge.parentElement === swipe.parentElement &&
          swipe.parentElement.classList.contains('md-demo-panel')),
        chainContain: chain ? cs(chain).overscrollBehaviorX : null,
      };
    });

    ok(r.scrollW <= r.vw + 1 && r.root && r.root.bound &&
       r.root.maxW === '100%' && r.root.boxSizing === 'border-box' &&
       r.root.l >= 0 && r.root.r <= r.vw + 1,
      `${w}px 全局封边：页面零外溢，主容器锁在边界内`);
    ok(r.panels.length === 2 && r.panels.every(x => x.border === '1px' && x.l >= 0 && x.r <= r.vw + 1 && x.maxW === '100%'),
      `${w}px 演示面板 2 个，均封边可见且不越界`);
    ok(r.scrolls.length === 3 && r.scrolls.every(x => x.ov === 'auto' && x.contain === 'contain' && x.r <= r.vw + 1),
      `${w}px 横滑容器 3 个，统一 contain 且不越界`);
    ok(r.leftoverOverflow <= 1 && r.chainContain === 'contain',
      `${w}px 宿主层无散写滑动容器，移植包内部由全局规则兜住`);
    ok(r.cutMerged && r.chainMerged,
      `${w}px 应用展示已合并（控件同区 / 组件链与两栏同面板）`);
    await p.close();
  }

  // ── 第 65 轮 · 切角斜边「封边」真源口径 ─────────────────────────────
  // 用户澄清「封个边」指的是 06c 直切画布被 clipPath 裁掉 border 后裸露的斜边。
  // MDC 1.4.0 button-styles.xml:93-94 strokeColor/strokeWidth（mtrl_btn_stroke_size=1dp）
  // → 沿整条 shape path 补一层闭合描边，斜边与四边一次封住。
  const cp = await b.newPage({ viewport: { width: 480, height: 900 }, deviceScaleFactor: 1 });
  await cp.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await cp.waitForSelector('[data-cut-stroke]', { timeout: 30000 });
  for (const [corner, sz] of [['topLeft', 4], ['topRight', 24], ['bottomRight', 8], ['bottomLeft', 4]]) {
    await cp.locator(`[data-cut-select="${corner}"]`).click();
    await cp.locator(`[data-cut-size-select="${sz}"]`).click();
    await cp.waitForTimeout(80);
    const c = await cp.evaluate(() => {
      const svg = document.querySelector('[data-cut-stroke]');
      const poly = svg.querySelector('polygon');
      const surf = document.querySelector('[data-cut-surface]');
      const parse = s => (s.match(/-?[\d.]+/g) || []).map(Number);
      const points = poly.getAttribute('points').trim().split(/\s+/).map(x => x.split(',').map(Number));
      const clip = getComputedStyle(surf).clipPath;
      const clipPts = [];
      const nums = parse(clip);
      for (let i = 0; i + 1 < nums.length; i += 2) clipPts.push([nums[i], nums[i + 1]]);
      const a = svg.getBoundingClientRect(), z = surf.getBoundingClientRect();
      return {
        points, clipPts,
        stroke: poly.getAttribute('stroke'), sw: poly.getAttribute('stroke-width'),
        vec: poly.getAttribute('vector-effect'), fill: poly.getAttribute('fill'),
        border: getComputedStyle(surf).borderTopWidth,
        aligned: Math.abs(a.x - z.x) < 0.5 && Math.abs(a.y - z.y) < 0.5 &&
                 Math.abs(a.width - z.width) < 0.5 && Math.abs(a.height - z.height) < 0.5,
        viewBox: svg.getAttribute('viewBox'),
      };
    });
    ok(c.points.length === 5 && c.clipPts.length === 5 &&
       c.points.every((q, i) => Math.abs(q[0] - c.clipPts[i][0]) < 0.01 && Math.abs(q[1] - c.clipPts[i][1]) < 0.01),
      `${corner}/${sz}dp 描边与 clipPath 同源，5 点闭合`);
    // 斜边两点：差向量恰为 (±size, ±size)，即 (size,0)–(0,size) 的 45° 直线
    const bevel = c.points.find((q, i) => {
      const n = c.points[(i + 1) % 5];
      return Math.abs(Math.abs(q[0] - n[0]) - sz) < 0.01 && Math.abs(Math.abs(q[1] - n[1]) - sz) < 0.01;
    });
    ok(!!bevel, `${corner}/${sz}dp 斜边端点符合真源 (size,0)–(0,size)`);
    ok(c.sw === '1' && c.vec === 'non-scaling-stroke' && c.fill === 'none' && c.stroke &&
       c.border === '0px' && c.aligned,
      `${corner}/${sz}dp 单层 1dp 描边、无双重边框、与画布重合`);
    ok(c.viewBox === '0 0 210 150', `${corner}/${sz}dp viewBox 与画布 border-box 尺寸一致`);
  }
  // 暗色 + MD2 下描边跟随真源 dividerColor（不再是浅色那支色值）
  const dark = await cp.evaluate(() => ({ light: getComputedStyle(document.querySelector('[data-cut-stroke] polygon')).stroke }));
  await cp.locator('[data-generation-switch="md2"]').click();
  await cp.locator('[data-theme-toggle="true"]').click();
  await cp.waitForTimeout(220);
  const after = await cp.evaluate(() => ({
    gen: document.documentElement.dataset.generation,
    mode: document.documentElement.dataset.themeMode,
    stroke: getComputedStyle(document.querySelector('[data-cut-stroke] polygon')).stroke,
    scrollW: document.documentElement.scrollWidth, vw: innerWidth,
  }));
  ok(after.gen === 'md2' && after.mode === 'dark' && after.stroke &&
     after.stroke !== dark.light && after.scrollW <= after.vw + 1,
    `MD2/暗色下描边随 dividerColor 切换且页面零外溢（${dark.light} → ${after.stroke}）`);
  await cp.close();

  // 两代切换后封边口径不变（同一页面切到 MD2 复测关键项）
  const p = await b.newPage({ viewport: { width: 768, height: 900 }, deviceScaleFactor: 1 });
  await p.goto(URL, { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('[data-generation-switch="md2"]');
  await p.locator('[data-generation-switch="md2"]').click();
  await p.waitForTimeout(220);
  const g = await p.evaluate(() => ({
    gen: document.documentElement.dataset.generation,
    scrollW: document.documentElement.scrollWidth, vw: innerWidth,
    border: getComputedStyle(document.querySelector('[data-cut-demo]')).borderTopWidth,
    panels: document.querySelectorAll('.md-demo-panel').length,
    scrolls: document.querySelectorAll('.md-scroll-bound').length,
  }));
  ok(g.gen === 'md2' && g.border === '1px' && g.panels === 2 && g.scrolls === 3 && g.scrollW <= g.vw + 1,
    '切到 MD2 后封边与合并口径不变');
  await p.close();
  await b.close();

  ok(httpFail.length === 0, 'HTTP>=400 共 0（' + httpFail.slice(0, 2).map(x => x.join(' ')).join(';') + '）');
  ok(errs.length === 0, 'pageerror 共 0（' + errs.slice(0, 2).join(';') + '）');

  console.log(`\n  ${pass} 通过 / ${fail} 失败`);
  fs.writeFileSync(OUT, JSON.stringify({
    url: URL, checks,
    summary: { pass, fail },
    note: '第 64 轮：全局封边（面板/横滑容器统一边界）与应用展示合并',
  }, null, 2) + '\n');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
