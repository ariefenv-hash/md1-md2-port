// Playwright 定位：优先项目依赖，其次本机预装路径（沙盒/CI 兼容）
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('fs');
const path = require('path');
const URL = process.argv[2] || 'http://127.0.0.1:5300/';
const OUT = process.argv[3] || '/data/workspace/r46/verify45.json';

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [], external = [], fails = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 180)));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errs.push(m.text().slice(0, 180)); });
  p.on('request', r => { const u = r.url(); if (!u.startsWith(URL) && !u.startsWith('data:') && !u.startsWith('about:')) external.push(u); });
  p.on('response', r => { if (r.status() >= 400) fails.push(r.status() + ' ' + r.url()); });
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForSelector('header', { timeout: 30000 });
  await p.waitForTimeout(700);

  const out = { url: URL, checks: [], snapshots: {}, errors: [], external: [], fails: [] };
  const rec = (k, ok, x) => { out.checks.push({ k, ok, x }); if (!ok) console.log('  ❌', k, JSON.stringify(x).slice(0, 300)); };

  const caps = await p.evaluate(() => {
    const el = document.documentElement;
    return {
      dataset: { ...el.dataset },
      parsedCaps: (() => { try { return JSON.parse(el.dataset.webCaps || '{}'); } catch { return {}; } })(),
      interpolateSize: getComputedStyle(el).interpolateSize,
      containerType: getComputedStyle(document.querySelector('.md-theme-root')).containerType,
      colorScheme: getComputedStyle(el).colorScheme,
      textWrap: getComputedStyle(document.querySelector('h2')).textWrap,
      h2Balance: getComputedStyle(document.querySelector('h2')).textWrapStyle || getComputedStyle(document.querySelector('h2')).textWrap,
      registerProperty: typeof CSS.registerProperty === 'function',
      startingStyleRule: typeof CSSStartingStyleRule !== 'undefined',
      vtApi: typeof document.startViewTransition === 'function',
      anchorSupported: CSS.supports('anchor-name', '--a') && CSS.supports('position-anchor', '--a'),
      colorMix: CSS.supports('color', 'color-mix(in srgb, red 20%, white)'),
    };
  });
  out.snapshots.caps = caps;
  for (const [k, v] of Object.entries(caps.parsedCaps)) {
    if (['reducedMotion', 'forcedColors'].includes(k)) continue;
    rec(`cap:${k}`, v === true, { v });
  }
  rec('html-webCaps-present', Object.keys(caps.parsedCaps).length >= 10, Object.keys(caps.parsedCaps).length);
  rec('interpolate-size', caps.interpolateSize === 'allow-keywords', caps.interpolateSize);
  rec('container-type', caps.containerType === 'inline-size', caps.containerType);
  rec('color-scheme-light', caps.colorScheme === 'light', caps.colorScheme);
  rec('text-wrap-balance', /balance/.test(String(caps.h2Balance)), caps.h2Balance);
  rec('registerProperty-api', caps.registerProperty, caps.registerProperty);
  rec('starting-style-rule', caps.startingStyleRule, caps.startingStyleRule);
  rec('view-transitions-api', caps.vtApi, caps.vtApi);
  rec('anchor-api', caps.anchorSupported, caps.anchorSupported);
  rec('color-mix-api', caps.colorMix, caps.colorMix);

  // CSSOM 里确实存在 @starting-style / @property / @container 规则
  const cssom = await p.evaluate(() => {
    const found = { property: 0, startingStyle: 0, container: 0, supportsAnchor: 0, viewTransition: 0 };
    const walk = (rules) => {
      for (const r of rules) {
        const n = r.constructor.name;
        if (n === 'CSSPropertyRule') found.property++;
        if (n.includes('StartingStyle')) found.startingStyle++;
        if (n.includes('Container')) found.container++;
        if (n.includes('Supports') && (r.conditionText || '').includes('anchor-name')) found.supportsAnchor++;
        if ((r.selectorText || '').includes('view-transition')) found.viewTransition++;
        if (r.cssRules && r.cssRules.length) walk(r.cssRules);
      }
    };
    for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { /* cross-origin */ } }
    return found;
  });
  out.snapshots.cssom = cssom;
  rec('cssom-@property', cssom.property >= 1, cssom);
  rec('cssom-@starting-style', cssom.startingStyle >= 1, cssom);
  rec('cssom-@container', cssom.container >= 1, cssom);
  rec('cssom-anchor-@supports', cssom.supportsAnchor >= 1, cssom);
  rec('cssom-view-transition', cssom.viewTransition >= 1, cssom);

  // 阴影：SVG filter 链含 gamma 衰减与 dx
  const shadow = await p.evaluate(() => {
    const svg = document.querySelector('svg.md-shadow-defs');
    const f = svg && svg.querySelector('filter#md-elev-8');
    const defIds = svg ? [...svg.querySelectorAll('filter')].map(x => x.id) : [];
    const usedIds = new Set();
    for (const el of document.querySelectorAll('*')) {
      const m = getComputedStyle(el).filter.match(/url\(["']?#(md-elev-\d+)["']?\)/);
      if (m) usedIds.add(m[1]);
    }
    return {
      engine: svg ? svg.getAttribute('data-shadow-engine') : null,
      ramp: svg ? svg.getAttribute('data-shadow-ramp') : null,
      gammaNodes: f ? f.querySelectorAll('feComponentTransfer feFuncA[type="gamma"]').length : 0,
      dx: f ? f.querySelector('feOffset[dx]:not([dx="0"])')?.getAttribute('dx') : null,
      mergeNodes: f ? f.querySelectorAll('feMergeNode').length : 0,
      filterCount: defIds.length,
      defIds,
      usedIds: [...usedIds].sort(),
      dangling: [...usedIds].filter(u => !defIds.includes(u)),
    };
  });
  out.snapshots.shadow = shadow;
  rec('shadow-engine', shadow.engine === 'svg-dual-light', shadow);
  rec('shadow-gamma-ramp', shadow.ramp === 'gamma-45' && shadow.gammaNodes === 2, shadow);
  rec('shadow-key-dx', !!shadow.dx && parseFloat(shadow.dx) > 0, shadow);
  // 第 57 轮口径：档位自 AOSP_TOKENS 派生（25→10），不再要求固定 25 个 defs；
  // 硬要求改为「每个实际 url(#md-elev-N) 引用都有对应 filter，且无重复档」。
  rec('shadow-steps-cover',
    shadow.dangling.length === 0 && shadow.usedIds.length > 0 &&
    new Set(shadow.defIds).size === shadow.defIds.length,
    { filterCount: shadow.filterCount, usedIds: shadow.usedIds, dangling: shadow.dangling });
  rec('shadow-merge-3', shadow.mergeNodes === 3, shadow);

  // 连续高程：静止 SVG url，hover 切 drop-shadow 链，@property 可插值
  const btn = p.locator('button.md-elev-animated').first();
  const elevStatic = await btn.evaluate(el => ({
    filter: getComputedStyle(el).filter,
    dp: getComputedStyle(el).getPropertyValue('--md-elev-dp').trim(),
    url: getComputedStyle(el).getPropertyValue('--md-elev-url').trim(),
    animating: el.getAttribute('data-md-elev-animating'),
  }));
  out.snapshots.elevStatic = elevStatic;
  rec('elev-static-svg', /url\(/.test(elevStatic.filter), elevStatic);
  rec('elev-dp-var', /^\d/.test(elevStatic.dp), elevStatic);
  await btn.hover();
  await p.waitForTimeout(260);
  const elevHover = await btn.evaluate(el => ({
    filter: getComputedStyle(el).filter,
    animating: el.getAttribute('data-md-elev-animating'),
    transition: getComputedStyle(el).transitionProperty,
  }));
  out.snapshots.elevHover = elevHover;
  rec('elev-hover-drop-shadow', /drop-shadow/.test(elevHover.filter), elevHover);
  rec('elev-hover-flag', elevHover.animating === 'true', elevHover);
  rec('elev-transition-dp', /--md-elev-dp/.test(elevHover.transition), elevHover);
  await p.mouse.move(0, 0);
  await p.waitForTimeout(200);

  // 折叠：height 0→auto 原生过渡，采样中间帧
  const fold = p.locator('button[aria-controls^="expand-group-"]').first();
  await fold.scrollIntoViewIfNeeded();
  // 默认第一组是展开态：先收起并等过渡结束，再点击展开采样中间帧
  if ((await fold.getAttribute('aria-expanded')) === 'true') {
    await fold.click();
    await p.waitForTimeout(420);
  }
  const before = await fold.getAttribute('aria-expanded');
  const exp = p.locator('.md-native-expand').first();
  const h0 = await exp.evaluate(el => ({ h: getComputedStyle(el).height, disp: getComputedStyle(el).display, ov: getComputedStyle(el).overflow }));
  await fold.click();
  await p.waitForTimeout(60);
  const hMid = await exp.evaluate(el => ({ h: getComputedStyle(el).height, op: getComputedStyle(el).opacity }));
  await p.waitForTimeout(420);
  const hEnd = await exp.evaluate(el => ({ h: getComputedStyle(el).height, op: getComputedStyle(el).opacity, exp: getComputedStyle(el).interpolateSize }));
  const after = await fold.getAttribute('aria-expanded');
  out.snapshots.fold = { before, after, h0, hMid, hEnd };
  rec('fold-aria-toggle', before !== after, { before, after });
  rec('fold-height-animates', parseFloat(hMid.h) > 0 && parseFloat(hMid.h) < parseFloat(hEnd.h), { h0, hMid, hEnd });
  rec('fold-end-visible', parseFloat(hEnd.h) > 40 && hEnd.op === '1', hEnd);
  rec('fold-overflow-clip', h0.ov === 'clip', h0);

  // dialog：@starting-style / allow-discrete / backdrop 过渡
  const dlgBtn = p.locator('[data-dialog-open]').first();
  if (await dlgBtn.count()) {
    await dlgBtn.click().catch(() => {});
    await p.waitForTimeout(340);
    const d = await p.evaluate(() => {
      const x = document.querySelector('dialog[open]');
      if (!x) return null;
      const cs = getComputedStyle(x), bd = getComputedStyle(x, '::backdrop');
      return {
        opacity: cs.opacity, transform: cs.transform,
        transitionBehavior: cs.transitionBehavior,
        backdrop: bd.backgroundColor, backdropTransition: bd.transitionProperty,
        w: Math.round(x.getBoundingClientRect().width),
      };
    });
    out.snapshots.dialog = d;
    rec('dialog-settled', !!d && d.opacity === '1' && d.transform === 'matrix(1, 0, 0, 1, 0, 0)', d);
    rec('dialog-allow-discrete', !!d && /allow-discrete/.test(d.transitionBehavior), d && d.transitionBehavior);
    rec('dialog-backdrop', !!d && d.backdrop === 'rgba(0, 0, 0, 0.32)', d && d.backdrop);
    rec('dialog-backdrop-transition', !!d && /background-color|all/.test(d.backdropTransition), d && d.backdropTransition);
    await p.evaluate(() => { const x = document.querySelector('dialog[open]'); if (x) x.close(); });
  }

  // anchor positioning：tooltip 原生锚定
  const tip = await p.evaluate(() => {
    const host = document.querySelector('.md-anchor-host');
    const t = document.querySelector('.md-anchor-tip');
    if (!host) return { host: false };
    const hs = getComputedStyle(host);
    return {
      host: true, anchorName: hs.anchorName,
      tip: !!t,
      tipAnchor: t ? getComputedStyle(t).positionAnchor : null,
      tipArea: t ? getComputedStyle(t).positionArea : null,
      tipVisibility: t ? getComputedStyle(t).positionVisibility : null,
    };
  });
  out.snapshots.anchor = tip;
  rec('anchor-host-name', tip.host && /--md-tip/.test(tip.anchorName), tip);
  rec('anchor-tip-bound', !tip.tip || /--md-tip/.test(tip.tipAnchor || ''), tip);

  // color-mix 状态层
  const mix = await p.evaluate(() => {
    const el = document.querySelector('.md-theme-root');
    const cs = getComputedStyle(el);
    return { hover: cs.getPropertyValue('--md-state-hover').trim(), selected: cs.getPropertyValue('--md-state-selected').trim(),
      onSec: cs.getPropertyValue('--md-on-surface-secondary').trim() };
  });
  out.snapshots.colorMix = mix;
  rec('color-mix-state-layer', mix.hover.includes('color-mix') && mix.selected.includes('color-mix'), mix);

  // 四主题 color-scheme 跟随
  for (const [g, m] of [['md1', 'dark'], ['md2', 'dark'], ['md2', 'light']]) {
    await p.locator('[data-generation-switch="md1"]').click().catch(() => {});
    if (g === 'md2') await p.locator('[data-generation-switch="md2"]').click();
    const mb = p.locator('header button[data-theme-toggle]');
    if ((await mb.getAttribute('data-theme-mode')) !== m) await mb.click();
    await p.waitForTimeout(200);
    const cs = await p.evaluate(() => ({
      scheme: getComputedStyle(document.documentElement).colorScheme,
      htmlMode: document.documentElement.dataset.themeMode,
      htmlGen: document.documentElement.dataset.generation,
      primary: getComputedStyle(document.documentElement).getPropertyValue('--md-primary').trim(),
    }));
    rec(`scheme-${g}-${m}`, cs.scheme === m && cs.htmlMode === m && cs.htmlGen === g, cs);
  }

  // AVD 引擎（MD1 才有 AVD 轨道，切回 md1）
  await p.locator('[data-generation-switch="md1"]').click().catch(() => {});
  await p.waitForTimeout(200);
  const avd = await p.evaluate(() => {
    const t = document.querySelector('[data-avd-engine]');
    return { engine: t ? t.getAttribute('data-avd-engine') : null, cssDMorph: document.documentElement.dataset.cssDMorph };
  });
  out.snapshots.avd = avd;
  rec('avd-css-d-engine', avd.engine === 'css-d' && avd.cssDMorph === 'true', avd);

  out.errors = [...new Set(errs)];
  out.external = [...new Set(external)];
  out.fails = [...new Set(fails)];
  rec('zero-pageerrors', out.errors.length === 0, out.errors);
  rec('zero-external', out.external.length === 0, out.external);
  rec('zero-http-fails', out.fails.length === 0, out.fails);

  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  const bad = out.checks.filter(c => !c.ok);
  console.log(`\n=== 第 45 轮专项 ${out.checks.length} 项 / 失败 ${bad.length} ===`);
  if (bad.length) console.log(bad.map(x => x.k).join(', '));
  await b.close();
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
