/* 第 52 轮：涟漪几何（AOSP 2.3×半对角线 + 圆心漂移）与 Snackbar 边距（MDC 1.4.0）
 * 真 Chrome + Playwright 断言。用法：node scripts/verify-ripple-geometry.cjs [url]
 */
const { chromium } = require('/opt/yb/runtimes/node/24/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8899/md1-md2-port/';
let pass = 0, fail = 0;
const checks = [];
const ok = (c, m) => {
  checks.push({ k: m, ok: !!c });
  if (c) { pass++; } else { fail++; console.log('  ✗ ' + m); }
};

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await b.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const httpFail = [], errs = [];
  p.on('response', r => { if (r.status() >= 400) httpFail.push([r.status(), r.url()]); });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'networkidle' });

  console.log('1) 涟漪：起始半径、2.3×直径、四角覆盖、圆心漂移');
  const cb = p.locator('[role="checkbox"]').first();
  await cb.scrollIntoViewIfNeeded();
  const box = await cb.boundingBox();

  // 依次点击四个角，逐个用 WAAPI 精确停在 440/450ms 量最终圆
  for (const [name, px, py] of [
    ['左上', 2, 2], ['右上', box.width - 2, 2],
    ['左下', 2, box.height - 2], ['右下', box.width - 2, box.height - 2],
  ]) {
    await p.mouse.click(box.x + px, box.y + py);
    const r = await p.evaluate(() => {
      const w = document.querySelector('.material-ripple-wave');
      if (!w) return null;
      const a = w.getAnimations()[0];
      if (!a) return null;
      a.pause(); a.currentTime = 440;
      const rect = w.getBoundingClientRect();
      const host = w.parentElement.getBoundingClientRect();
      const cs = getComputedStyle(w);
      return {
        wave: { x: rect.x, y: rect.y, w: rect.width, h: rect.height },
        host: { x: host.x, y: host.y, w: host.width, h: host.height },
        dx: cs.getPropertyValue('--ripple-dx').trim(),
        dy: cs.getPropertyValue('--ripple-dy').trim(),
        baseW: parseFloat(w.style.width), baseH: parseFloat(w.style.height),
        dur: cs.animationDuration, anim: cs.animationName,
      };
    });
    ok(!!r, `${name} 涟漪元素存在`);
    if (!r) continue;
    const cx = r.wave.x + r.wave.w / 2, cy = r.wave.y + r.wave.h / 2;
    const radius = r.wave.w / 2;
    const corners = [[r.host.x, r.host.y], [r.host.x + r.host.w, r.host.y],
                     [r.host.x, r.host.y + r.host.h], [r.host.x + r.host.w, r.host.y + r.host.h]];
    const d = corners.map(([a, c]) => Math.hypot(a - cx, c - cy));
    ok(d.every(v => v <= radius + 0.6), `${name} 四角全覆盖 (r=${radius.toFixed(1)}, dmax=${Math.max(...d).toFixed(1)})`);
    ok(r.dur === '0.45s', `${name} ENTER_ANIM_DURATION=450ms`);
    ok(Math.abs(r.baseW - 2.3 * Math.hypot(box.width, box.height)) < 0.5,
       `${name} 直径=2.3×hypot(w,h) (${r.baseW.toFixed(1)})`);
    // 圆心漂移：最终圆心应落在控件中心附近
    const hcx = r.host.x + r.host.w / 2, hcy = r.host.y + r.host.h / 2;
    ok(Math.hypot(cx - hcx, cy - hcy) < 1.0, `${name} 圆心漂到 hotspot 中心`);
  }

  // 0ms 起始半径必须为 0（AOSP setProgress(.0f)）
  await p.mouse.click(box.x + 2, box.y + 2);
  const zero = await p.evaluate(() => {
    const w = document.querySelector('.material-ripple-wave');
    if (!w) return null;
    const a = w.getAnimations()[0]; a.pause(); a.currentTime = 0;
    const r = w.getBoundingClientRect();
    return { w: r.width, h: r.height, op: getComputedStyle(w).opacity };
  });
  ok(zero && zero.w < 0.6 && zero.h < 0.6, '0ms 起始半径为 0（源码如此，不改）');
  ok(zero && parseFloat(zero.op) < 0.02, '0ms alpha=0（fadeIn=subProgress(0,.13)）');

  console.log('2) Snackbar：内边距、四边留白、两代圆角、零溢出');
  const btn = p.locator('button', { hasText: '悬停提示' }).first();
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await p.waitForTimeout(300);
  const sb = await p.evaluate(() => {
    const e = document.querySelector('.md-native-snackbar');
    if (!e) return null;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return { rect: { x: r.x, y: r.y, w: r.width, h: r.height },
             padding: cs.padding, padL: cs.paddingLeft, padT: cs.paddingTop,
             bottomGap: innerHeight - r.bottom, leftGap: r.left, rightGap: innerWidth - r.right,
             radius: cs.borderRadius, minW: cs.minWidth, overflow: document.documentElement.scrollWidth - innerWidth };
  });
  ok(!!sb, 'Snackbar 打开');
  if (sb) {
    ok(sb.padL === '12px', 'padding-left = 12dp (design_snackbar_padding_horizontal)');
    ok(sb.padT === '14px', 'padding-top = 14dp (design_snackbar_padding_vertical)');
    ok(sb.rect.h >= 48, `消息条高度 >=48px（修复前 29px，实测 ${sb.rect.h}）`);
    ok(sb.leftGap >= 7.5 && sb.rightGap >= 7.5, '左右留白 >=8dp');
    ok(sb.bottomGap >= 15.5, '底部演示留白 16px');
    ok(sb.overflow <= 0, '无横向溢出');
    ok(sb.minW === '0px', 'min-width 不再锁 300px（窄屏不溢出）');
    ok(sb.radius === '0px', 'MD1 圆角 0dp');
  }
  // 切 MD2 再测圆角 4dp
  await p.locator('[data-generation-switch="md2"]').click();
  await p.waitForTimeout(250);
  const sb2 = await p.evaluate(() => {
    const e = document.querySelector('.md-native-snackbar');
    return e ? { radius: getComputedStyle(e).borderRadius, gen: document.documentElement.dataset.generation } : null;
  });
  ok(sb2 && sb2.gen === 'md2', '切换到 MD2');
  ok(sb2 && sb2.radius === '4px', 'MD2 圆角 4dp (mtrl_snackbar_background_corner_radius)');

  console.log('3) 全局');
  ok(httpFail.length === 0, 'HTTP>=400 共 0（' + httpFail.slice(0, 3).map(x => x.join(' ')).join(';') + '）');
  ok(errs.length === 0, 'pageerror 共 0');
  console.log(`\n  ${pass} 通过 / ${fail} 失败`);
  // 证据 JSON：按套件命名，内容永远为最近一次运行结果。
  // url 保留实际运行地址（本套件可在任意端口的静态服务跑，元审计列入 NO_URL）。
  const fs = require('fs'), path = require('path');
  const out = process.argv[3] || path.join(__dirname, '../docs/verify-r52-ripple.json');
  fs.writeFileSync(out, JSON.stringify({
    url: URL, checks,
    summary: { pass, fail },
    note: '第 52 轮：AOSP 涟漪 2.3×半对角线 + 圆心漂移；MDC 1.4.0 Snackbar 边距',
  }, null, 2) + '\n');
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
