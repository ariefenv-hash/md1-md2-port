// Playwright 定位：优先项目依赖，其次本机预装路径（沙盒/CI 兼容）
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('fs');
const path = require('path');
const BASE_URL = process.argv[2] || 'http://127.0.0.1:5300/';
const OUT = process.argv[3] || path.join(__dirname, '../docs/verify-r46-switch.json');

/**
 * 第 46 轮 · MD2 Switch 打开态必须「到最右侧」
 *
 * 真源：Android 11 frameworks/base
 *   Switch.java:1425-1442 getThumbScrollRange / :1415-1423 getThumbOffset
 *   Switch.java:1270-1303 draw()（thumbInitialLeft += trackPadding.left）
 *   res/drawable/switch_track_material.xml: start=4dp end=4dp height=14dp radius=7dp
 * ⇒ checked 时 thumb 右缘 == track 可见右缘；unchecked 时 thumb 左缘 == track 可见左缘。
 *
 * 量的是 getBoundingClientRect 的真实像素，不是读 style 声明。
 */
(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 180)));
  await p.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForSelector('[role="switch"]', { timeout: 30000 });
  await p.waitForTimeout(500);

  const out = { url: BASE_URL, checks: [], measurements: [], errors: [] };
  const rec = (k, ok, x) => { out.checks.push({ k, ok, x }); if (!ok) console.log('  ❌', k, JSON.stringify(x).slice(0, 300)); };

  const measure = async () => p.evaluate(() => {
    const sw = document.querySelector('[role="switch"]');
    const gen = sw.getAttribute('data-switch-generation');
    const checked = sw.getAttribute('aria-checked') === 'true';
    const track = gen === 'md2'
      ? sw.querySelector('span.absolute.rounded-full')
      : sw.querySelector('span.absolute.overflow-hidden');
    const halo = sw.querySelector('[data-thumb-halo]');
    const thumb = halo ? halo.querySelector('span.rounded-full') : null;
    const box = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: +r.left.toFixed(2), r: +r.right.toFixed(2), t: +r.top.toFixed(2), b: +r.bottom.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
    return {
      gen, checked,
      switch: box(sw), track: box(track), halo: box(halo), thumb: box(thumb),
      travel: halo ? halo.getAttribute('data-thumb-travel') : null,
      transform: halo ? getComputedStyle(halo).transform : null,
    };
  });

  const clickGen = async (g) => {
    await p.getByRole('button', { name: g === 'md1' ? /Material 1|MD1/ : /Material 2|MD2/ }).first().click();
    await p.waitForTimeout(260);
  };

  for (const gen of ['md1', 'md2']) {
    await clickGen(gen);
    const sw = p.locator('[role="switch"]').first();

    // 当前展示页首行 = checked，读一次
    let m = await measure();
    m.label = `${gen}/checked`;
    out.measurements.push(m);
    rec(`${gen} checked track found`, !!m.track, m);
    rec(`${gen} checked thumb found`, !!m.thumb, m);
    rec(`${gen} checked travel=end`, m.travel === 'end', m.travel);
    if (m.track && m.thumb) {
      const gap = +(m.track.r - m.thumb.r).toFixed(2);
      rec(`${gen} checked 右缘贴合`, Math.abs(gap) <= 1.0, { trackRight: m.track.r, thumbRight: m.thumb.r, gap });
      rec(`${gen} checked thumb 不越出轨道`, m.thumb.r <= m.track.r + 1, { gap });
    }

    // 点一下切到 unchecked（展示页首行可交互）
    await sw.click();
    await p.waitForTimeout(260);
    m = await measure();
    m.label = `${gen}/unchecked`;
    out.measurements.push(m);
    rec(`${gen} unchecked travel=start`, m.travel === 'start', m.travel);
    if (m.track && m.thumb) {
      const gap = +(m.thumb.l - m.track.l).toFixed(2);
      rec(`${gen} unchecked 左缘贴合`, Math.abs(gap) <= 1.0, { trackLeft: m.track.l, thumbLeft: m.thumb.l, gap });
    }

    // 再点回 checked，确认往返无累积漂移
    await sw.click();
    await p.waitForTimeout(260);
    m = await measure();
    m.label = `${gen}/checked-roundtrip`;
    out.measurements.push(m);
    if (m.track && m.thumb) {
      const gap = +(m.track.r - m.thumb.r).toFixed(2);
      rec(`${gen} 往返后右缘仍贴合`, Math.abs(gap) <= 1.0, { gap });
    }
  }

  out.errors = [...new Set(errs)];
  rec('zero-pageerrors', out.errors.length === 0, out.errors);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  const bad = out.checks.filter(c => !c.ok);
  console.log(`\n=== 开关几何 ${out.checks.length} 项 / 失败 ${bad.length} ===`);
  if (bad.length) console.log('  ', bad.map(x => x.k).join(', '));
  console.log('  MD2 打开态:', JSON.stringify(out.measurements.find(x => x.label === 'md2/checked'), null, 0).slice(0, 420));
  await b.close();
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
