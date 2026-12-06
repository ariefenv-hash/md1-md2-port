// 第 47 轮 · 页面全量中文化核验（白名单保留源码专名，便于对照 AOSP）
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs = require('fs');
const path = require('path');
const BASE = process.argv[2] || 'http://127.0.0.1:5300/';
const OUT = process.argv[3] || path.join(__dirname, '../docs/verify-r47-i18n.json');

// 允许保留的英文：资源名 / 类名 / 单位 / CSS 属性 / 版本 / 字体 / 文件名
const ALLOW = [
  /^AOSP\b/, /^MDC\b/, /\bMD1\b/, /\bMD2\b/, /\bAOSP\b/, /\bMDC\b/,
  /\bWidget\.Material/, /\bTheme\.Material/, /\bcolor[A-Z]/, /\bRippleDrawable/,
  /\bSeekBar\b/, /\bEditText\b/, /\bTextInputLayout\b/, /\bFAB\b/, /\bChip\b/,
  /\bSnackbar\b/, /\bDatePicker\b/, /\bTimePicker\b/, /\bToolbar\b/, /\bActionMode\b/,
  /\bdp\b/, /\bsp\b/, /\bXML\b/, /\bSVG\b/, /\bCSS\b/, /\bDOM\b/, /\bChrome\b/,
  /\bWebGL\b/, /\bpopover\b/, /\bdialog\b/, /\bcontent-visibility\b/, /\bcolor-mix\b/,
  /\bcolor-scheme\b/, /\bcontain-intrinsic-size\b/, /\bfast_out_slow_in\b/,
  /\bON\/OFF\b/, /\bALL CAPS\b/, /\bRoboto\b/, /\bSegoe UI\b/,
  /^#?[0-9A-Fa-f]{3,8}$/, /^\d+(\.\d+)?(dp|sp|px|%|ms|s)$/,
  /^[\w./@-]+\.(xml|java|kt|css|ts|tsx|js|json|zip|png|woff2)$/,
  /^android-/, /^material\//, /^frameworks\//, /^fonts/, /^http/,
];

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForSelector('header', { timeout: 30000 });
  await p.waitForTimeout(400);

  const out = { url: BASE, checks: [], offenders: [], errors: [] };
  const rec = (k, ok, x) => { out.checks.push({ k, ok, x }); if (!ok) console.log('  ❌', k, JSON.stringify(x).slice(0, 300)); };

  const meta = await p.evaluate(() => ({
    lang: document.documentElement.lang,
    title: document.title,
    desc: document.querySelector('meta[name="description"]')?.content || '',
    gen1: document.querySelector('[data-generation-switch="md1"]')?.innerText.trim(),
    gen2: document.querySelector('[data-generation-switch="md2"]')?.innerText.trim(),
    mode: document.querySelector('[data-theme-toggle]')?.innerText.trim(),
  }));
  rec('<html lang="zh-CN">', meta.lang === 'zh-CN', meta.lang);
  rec('页面标题为中文', /[\u4e00-\u9fa5]/.test(meta.title), meta.title);
  rec('meta 描述为中文', /[\u4e00-\u9fa5]/.test(meta.desc) && !/^Faithful/.test(meta.desc), meta.desc.slice(0, 60));
  rec('分代按钮为中文', /[\u4e00-\u9fa5]/.test(meta.gen1) && /[\u4e00-\u9fa5]/.test(meta.gen2), { g1: meta.gen1, g2: meta.gen2 });
  rec('主题按钮为中文', /[\u4e00-\u9fa5]/.test(meta.mode), meta.mode);

  // 遍历所有可见文本节点，找「连续 >=3 个英文单词」的英文句子
  const scan = await p.evaluate(() => {
    const bad = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const t = (n.textContent || '').trim();
      if (!t || t.length < 8) continue;
      const par = n.parentElement;
      if (!par) continue;
      const tag = par.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'code' || tag === 'svg' || tag === 'path') continue;
      const cs = getComputedStyle(par);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      // 连续 3 个及以上英文单词（允许中间有常见标点）
      if (/[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){2,}/.test(t)) bad.push({ t: t.slice(0, 160), tag });
    }
    return bad;
  });
  const offenders = scan.filter(x => !ALLOW.some(r => r.test(x.t)));
  out.offenders = offenders;
  rec('无残留英文展示句子', offenders.length === 0, offenders.slice(0, 8));

  // 七个板块标题必须中文
  const heads = await p.evaluate(() =>
    [...document.querySelectorAll('section h2, section [class*="section"] h2, h2')]
      .map(e => e.innerText.trim()).filter(Boolean));
  rec('板块标题全部中文', heads.length >= 7 && heads.every(h => /[\u4e00-\u9fa5]/.test(h)), heads.slice(0, 10));

  // 关键控件文案
  const labels = await p.evaluate(() => ({
    cb: [...document.querySelectorAll('[role="checkbox"]')].map(e => e.parentElement.innerText.trim()).slice(0, 3),
    rb: [...document.querySelectorAll('[role="radio"]')].map(e => e.parentElement.innerText.trim()).slice(0, 3),
    sw: [...document.querySelectorAll('[role="switch"]')].map(e => e.parentElement.innerText.trim()).slice(0, 3),
  }));
  rec('选择控件标签中文',
    labels.cb.concat(labels.rb, labels.sw).every(t => /[\u4e00-\u9fa5]/.test(t)), labels);

  // vanilla 示例
  const p2 = await b.newPage({ viewport: { width: 900, height: 800 } });
  await p2.goto(new URL('examples/vanilla.html', BASE).href, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const v = await p2.evaluate(() => ({
    lang: document.documentElement.lang,
    btns: [...document.querySelectorAll('button')].map(e => e.innerText.trim()),
  }));
  rec('vanilla 示例中文', v.lang === 'zh-CN' && /[\u4e00-\u9fa5]/.test(v.btns[0]), v);

  out.errors = [...new Set(errs)];
  rec('zero-pageerrors', out.errors.length === 0, out.errors);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  const bad = out.checks.filter(c => !c.ok);
  console.log(`\n=== 全量中文化 ${out.checks.length} 项 / 失败 ${bad.length} ===`);
  if (out.offenders.length) console.log('  残留英文:', out.offenders.map(x => x.t).join(' | '));
  await b.close();
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
