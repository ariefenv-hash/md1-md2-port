/**
 * 第 51 轮 · drop-in 浏览器实证（Chrome + Playwright）
 *
 *   node scripts/verify-dropin-browser.cjs <主站URL> <裸宿主URL> <输出JSON> <截图目录>
 * 覆盖：MD1↔MD2 / 明暗切换、内联图标、原生 dialog、零外链、零 console/pageerror，
 *       以及「只复制 drop-in 到全新项目」的裸宿主渲染与交互。
 */
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('node:fs');
const path = require('node:path');

const SITE = process.argv[2] || 'http://127.0.0.1:8850/md1-md2-port/';
const BARE = process.argv[3] || 'http://127.0.0.1:8851/';
const OUT = process.argv[4] || 'docs/verify-r51-browser.json';
const SHOTS = process.argv[5] || '/data/workspace/r45/shots';

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox'],
  });
  const result = { site: SITE, bare: BARE, checks: [], errors: [], screenshots: [] };
  const rec = (k, ok, extra) => {
    result.checks.push({ k, ok: !!ok, extra });
    if (!ok) { result.errors.push(k + ' ' + JSON.stringify(extra)); console.log('  ❌', k, JSON.stringify(extra)); }
    else console.log('  ✅', k, extra === undefined ? '' : JSON.stringify(extra));
  };

  async function open(url, tag) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    const errs = [], externals = [], failed = [];
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    p.on('request', (r) => {
      const u = r.url();
      if (/^https?:\/\//.test(u) && !u.startsWith(new URL(url).origin)) externals.push(u.slice(0, 120));
    });
    p.on('requestfailed', (r) => {
      if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) failed.push(r.url().slice(0, 120));
    });
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForSelector('#root', { timeout: 30000 });
    await p.waitForTimeout(900);
    return { p, errs, externals, failed, tag };
  }

  // ---------- A. 主站点 ----------
  {
    const { p, errs, externals, failed } = await open(SITE, 'site');
    const rootLen = await p.evaluate(() => document.getElementById('root').innerHTML.length);
    rec('site/root 已渲染', rootLen > 5000, { rootLen });
    rec('site/header 存在', await p.locator('header').count() > 0);
    const svgCount = await p.evaluate(() => document.querySelectorAll('svg').length);
    rec('site/内联图标 SVG', svgCount > 20, { svgCount });
    const lucide = await p.evaluate(() => document.querySelectorAll('[class*="lucide"]').length);
    rec('site/零 lucide 类名', lucide === 0, { lucide });

    const genSwitch = async (g) => {
      await p.locator(`[data-generation-switch="${g}"]`).click();
      await p.waitForTimeout(220);
      return p.evaluate(() => document.documentElement.dataset.generation);
    };
    const g1 = await genSwitch('md2');
    rec('site/切到 MD2', g1 === 'md2', { generation: g1 });
    const g2 = await genSwitch('md1');
    rec('site/切回 MD1', g2 === 'md1', { generation: g2 });

    const th = p.locator('header button[data-theme-toggle]');
    const m0 = await th.getAttribute('data-theme-mode');
    await th.click(); await p.waitForTimeout(220);
    const m1 = await th.getAttribute('data-theme-mode');
    rec('site/明暗切换', m0 !== m1, { from: m0, to: m1 });

    // 原生 dialog：站点用 <dialog>.showModal()
    const dlgBtn = p.locator('button:has-text("对话框")').first();
    let dlgOpen = 0;
    if (await dlgBtn.count()) {
      await dlgBtn.click().catch(() => {});
      await p.waitForTimeout(350);
      dlgOpen = await p.evaluate(() => document.querySelectorAll('dialog[open]').length);
    }
    rec('site/原生 dialog 可开', dlgOpen > 0, { dlgOpen, btnFound: await dlgBtn.count() });

    rec('site/零外链请求', externals.length === 0, { externals });
    rec('site/零请求失败', failed.length === 0, { failed });
    rec('site/零 JS 错误', errs.length === 0, { errs });
    const s1 = path.join(SHOTS, 'r51-site-md1.png');
    await p.screenshot({ path: s1, fullPage: false }); result.screenshots.push(s1);
    await p.close();
  }

  // ---------- B. 裸宿主（只复制了 drop-in/） ----------
  {
    const { p, errs, externals, failed } = await open(BARE, 'bare');
    const bare = await p.locator('[data-bare-check="ok"]').textContent().catch(() => null);
    rec('bare/聚合导出可用', !!bare && /md1,md2/.test(bare) && /function\|function/.test(bare), { bare });
    const svgCount = await p.evaluate(() => document.querySelectorAll('svg').length);
    rec('bare/内联图标渲染', svgCount > 0, { svgCount });
    const dlgBtn = p.locator('button:has-text("打开对话框")').first();
    await dlgBtn.click().catch(() => {});
    await p.waitForTimeout(350);
    const dlgOpen = await p.evaluate(() => document.querySelectorAll('dialog[open]').length);
    rec('bare/原生 dialog 可开', dlgOpen > 0, { dlgOpen });
    const btnCount = await p.locator('button').count();
    rec('bare/组件已挂载', btnCount >= 2, { btnCount });
    rec('bare/零外链请求', externals.length === 0, { externals });
    rec('bare/零请求失败', failed.length === 0, { failed });
    rec('bare/零 JS 错误', errs.length === 0, { errs });
    const s2 = path.join(SHOTS, 'r51-bare-host.png');
    await p.screenshot({ path: s2, fullPage: false }); result.screenshots.push(s2);
    await p.close();
  }

  await b.close();
  result.ok = result.errors.length === 0;
  result.checkedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2) + '\n');
  console.log(`\n  ${result.ok ? '✅ 全绿' : '❌ 失败'} · ${result.checks.length} 断言 · 错误 ${result.errors.length}`);
  process.exit(result.ok ? 0 : 1);
})();
