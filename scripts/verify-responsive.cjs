// Playwright 定位：优先项目依赖，其次本机预装路径（沙盒/CI 兼容）
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('fs');

const URL = process.argv[2] || 'http://127.0.0.1:5300/';
const OUT = process.argv[3] || '/data/workspace/r46/verify.json';
const VPS = [
  { w: 320, h: 720, n: '320' }, { w: 375, h: 812, n: '375' },
  { w: 414, h: 896, n: '414' }, { w: 768, h: 1024, n: '768' },
  { w: 1024, h: 800, n: '1024' }, { w: 1280, h: 900, n: '1280' },
];
const TH = [['md1', 'light'], ['md1', 'dark'], ['md2', 'light'], ['md2', 'dark']];

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const out = { url: URL, runs: [], checks: [], errors: [] };
  const rec = (k, ok, extra) => { out.checks.push({ k, ok, extra }); if (!ok) console.log('  ❌', k, JSON.stringify(extra)); };

  for (const vp of VPS) {
    const p = await b.newPage({ viewport: { width: vp.w, height: vp.h } });
    const errs = [];
    p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
    p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errs.push(m.text().slice(0, 150)); });
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForSelector('header', { timeout: 30000 });
    await p.waitForTimeout(500);

    for (const [gen, mode] of TH) {
      await p.locator('[data-generation-switch="md1"]').click().catch(() => {});
      if (gen === 'md2') await p.locator('[data-generation-switch="md2"]').click();
      const mb = p.locator('header button[data-theme-toggle]');
      const curMode = await mb.getAttribute('data-theme-mode');
      if (curMode !== mode) await mb.click();
      const nowMode = await mb.getAttribute('data-theme-mode');
      rec(`theme-state ${vp.n} ${gen}/${mode}`, nowMode === mode, { nowMode });
      await p.waitForTimeout(260);

      const r = await p.evaluate(() => {
        const doc = document.documentElement, hdr = document.querySelector('header');
        const cs = getComputedStyle(hdr);
        // 顶栏文字色与背景
        const brand = hdr.querySelector('a');
        const brandColor = brand ? getComputedStyle(brand).color : '';
        // Switch
        const sw = document.querySelector('[role="switch"]');
        const swInfo = sw ? {
          gen: sw.getAttribute('data-switch-generation'),
          native: sw.getAttribute('data-web-native'),
          w: Math.round(sw.getBoundingClientRect().width),
          h: Math.round(sw.getBoundingClientRect().height),
          hasAvd: !!sw.querySelector('[data-web-native="avd-track"]'),
          thumbShadow: (() => { const t = sw.querySelector('span.rounded-full.transition-colors'); return t ? getComputedStyle(t).boxShadow : ''; })(),
        } : null;
        // 折叠按钮
        const folds = [...document.querySelectorAll('button[aria-expanded]')].map(x => ({ text: x.innerText.trim().slice(0, 40), v: x.getAttribute('aria-expanded') }));
        // 可见低对比（排除 disabled 规范值与表盘 SVG 圆误报）
        const parse = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const q = m[1].split(',').map(Number); return { r: q[0], g: q[1], b: q[2], a: q.length > 3 ? q[3] : 1 }; };
        const lum = (c) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
        const comp = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
        const bad = [];
        for (const el of document.querySelectorAll('body *')) {
          if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
          const box = el.getBoundingClientRect();
          if (box.width <= 0 || box.height <= 0 || box.left >= innerWidth) continue;
          const fg0 = parse(getComputedStyle(el).color);
          if (!fg0) continue;
          const st = getComputedStyle(el);
          // 跳过 disabled 规范态（26%/38% alpha 是 AOSP 原值）
          if (fg0.a < 0.45) continue;
          // 第 63 轮：默认底色取 .md-theme-root 的真实不透明背景，祖先链上限 8→12。
          // 原实现写死白底且只向上找 8 层，恰好够不到 .md-theme-root（第 9 层），
          // 暗色下白字被误判成 cr=1（12 项假失败）。这是探测口径缺陷，不是配色问题。
          const themeRoot = document.querySelector('.md-theme-root') || document.body;
          const rootBg = parse(getComputedStyle(themeRoot).backgroundColor);
          let bg = rootBg && rootBg.a > 0.95 ? rootBg : { r: 255, g: 255, b: 255, a: 1 };
          let q = el;
          for (let k = 0; k < 12 && q; k++, q = q.parentElement) {
            const bb = parse(getComputedStyle(q).backgroundColor);
            if (bb && bb.a > 0.95) { bg = bb; break; }
            if (bb && bb.a > 0) bg = comp(bb, bg);
          }
          const fg = comp(fg0, bg), L1 = lum(fg), L2 = lum(bg);
          const cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
          const txt = (el.innerText || '').trim().slice(0, 30);
          // 表盘数字由 SVG 圆承载，跳过
          const inDial = !!el.closest('div.relative.rounded-full.select-none');
          if (cr < 2.2 && !inDial) bad.push({ cr: +cr.toFixed(2), fg: st.color, txt, tag: el.tagName });
        }
        return {
          docW: doc.scrollWidth, innerW: innerWidth, overflow: doc.scrollWidth > innerWidth + 1,
          headerW: hdr.scrollWidth, headerColor: cs.color, headerBg: cs.backgroundColor, brandColor,
          sw: swInfo, folds, bad: bad.slice(0, 12), badCount: bad.length,
        };
      });
      out.runs.push({ vp: vp.n, gen, mode, ...r });
      rec(`overflow ${vp.n} ${gen}/${mode}`, !r.overflow, { docW: r.docW, innerW: r.innerW });
      rec(`header ${vp.n} ${gen}/${mode}`, r.headerW <= vp.w + 1, { headerW: r.headerW });
      rec(`contrast ${vp.n} ${gen}/${mode}`, r.badCount === 0, r.bad.slice(0, 4));
      rec(`switch ${vp.n} ${gen}/${mode}`, !!r.sw && r.sw.gen === gen && (gen === 'md1' ? r.sw.hasAvd && r.sw.w === 44 : !r.sw.hasAvd && r.sw.w === 48), r.sw);
    }
    out.errors.push({ vp: vp.n, errs: [...new Set(errs)].slice(0, 6) });
    await p.close();
  }

  // 交互：折叠展开、dialog、snackbar（单一视口 375 + 1280）
  for (const vp of [{ w: 375, h: 812, n: '375' }, { w: 1280, h: 900, n: '1280' }]) {
    const p = await b.newPage({ viewport: { width: vp.w, height: vp.h } });
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForSelector('header', { timeout: 30000 });
    const fold = p.locator('button[aria-expanded]').first();
    if (await fold.count()) {
      const before = await fold.getAttribute('aria-expanded');
      await fold.click();
      const after = await fold.getAttribute('aria-expanded');
      rec(`fold-toggle ${vp.n}`, before !== after, { before, after });
    }
    // dialog 打开后不超出视口
    const dlgBtn = p.locator('[data-dialog-open]').first();
    if (await dlgBtn.count()) {
      await dlgBtn.click().catch(() => {});
      await p.waitForTimeout(300);
      const d = await p.evaluate(() => { const x = document.querySelector('dialog[open]'); if (!x) return null; const r = x.getBoundingClientRect(); return { w: Math.round(r.width), left: Math.round(r.left), right: Math.round(r.right), iw: innerWidth }; });
      if (d) rec(`dialog-fit ${vp.n}`, d.left >= -1 && d.right <= vp.w + 1, d);
      const esc = await p.evaluate(() => { const x = document.querySelector('dialog[open]'); return x ? getComputedStyle(x, '::backdrop').backgroundColor : null; });
      rec(`dialog-backdrop ${vp.n}`, !!esc && esc !== 'rgba(0, 0, 0, 0)', { esc });
    }
    await p.close();
  }

  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  const fail = out.checks.filter(c => !c.ok);
  console.log(`\n=== 总计 ${out.checks.length} 项，失败 ${fail.length} ===`);
  console.log('errors:', JSON.stringify(out.errors));
  await b.close();
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
