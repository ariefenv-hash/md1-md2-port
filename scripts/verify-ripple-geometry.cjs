/* 第 63 轮：涟漪几何按 AOSP RippleForeground.java（MD1 8.1 / MD2 9~11）逐值断言；
 * 附 Snackbar 边距（MDC 1.4.0）。真 Chrome + Playwright。
 * 用法：node scripts/verify-ripple-geometry.cjs [url]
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

  console.log('1) 涟漪：MD1/MD2 起始半径、钳制、四角覆盖、圆心漂移、时长口径');
  // 真源：android-8.1.0_r1 / android-11.0.0_r1 RippleForeground.java
  //   MD1 mStartRadius = 0；MD2 L112 mStartRadius = max(w,h)*0.3f（非零）；
  //   L354 clampStartingPosition() 的 r = max(0, mTargetRadius - mStartRadius)；
  //   targetRadius = hypot(w/2, h/2)（RippleComponent.getTargetRadius，半对角线）。
  //   两代终态圆直径 = 2*targetRadius = hypot(w,h)；圆心由 --ripple-dx/dy 漂到 bounds 中心。
  for (const gen of ['md1', 'md2']) {
    await p.locator(`[data-generation-switch="${gen}"]`).click();
    await p.waitForTimeout(180);
    const cb = p.locator('[role="checkbox"]').first();
    await cb.scrollIntoViewIfNeeded();
    const box = await cb.boundingBox();
    const targetRadius = Math.hypot(box.width / 2, box.height / 2);
    const expectStart = gen === 'md2' ? 0.3 * Math.max(box.width, box.height) : 0;
    const expectScale = expectStart / targetRadius;
    const geomDur = gen === 'md2' ? '0.225s, 0.375s' : '0.52s';
    const geomName = gen === 'md2'
      ? 'material-ripple-md2-geom, material-ripple-md2-opacity'
      : 'material-ripple-md1-expand';

    for (const [name, px, py] of [
      ['左上', 2, 2], ['右上', box.width - 2, 2],
      ['左下', 2, box.height - 2], ['右下', box.width - 2, box.height - 2],
    ]) {
      await p.mouse.click(box.x + px, box.y + py);
      const r = await p.evaluate((g) => {
        const all = [...document.querySelectorAll(`[data-ripple-gen="${g}"]`)];
        const w = all[all.length - 1];
        if (!w) return null;
        const anims = w.getAnimations();
        const geom = anims[0];
        if (!geom) return null;
        geom.pause();
        geom.currentTime = geom.effect.getComputedTiming().duration;
        const rect = w.getBoundingClientRect();
        const host = w.parentElement.getBoundingClientRect();
        const cs = getComputedStyle(w);
        return {
          wave: { x: rect.x, y: rect.y, w: rect.width, h: rect.height },
          host: { x: host.x, y: host.y, w: host.width, h: host.height },
          dx: parseFloat(cs.getPropertyValue('--ripple-dx')) || 0,
          dy: parseFloat(cs.getPropertyValue('--ripple-dy')) || 0,
          baseW: parseFloat(w.style.width),
          startRadius: parseFloat(w.dataset.rippleStartRadius),
          startScale: parseFloat(w.dataset.rippleStartScale),
          gen: w.dataset.rippleGen,
          dur: cs.animationDuration, anim: cs.animationName,
        };
      }, gen);
      ok(!!r, `${gen}/${name} 涟漪元素存在`);
      if (!r) continue;
      ok(r.gen === gen && r.dur === geomDur && r.anim === geomName,
         `${gen}/${name} 动画时长/名称符合真源 (${r.dur} / ${r.anim})`);
      ok(Math.abs(r.baseW - 2 * targetRadius) < 0.5 &&
         Math.abs(r.startRadius - (gen === 'md2' ? 0.3 * Math.max(r.host.w, r.host.h) : 0)) < 0.5 &&
         Math.abs(r.startScale - (r.startRadius / targetRadius)) < 0.002,
         `${gen}/${name} 直径=2×targetRadius 且起始半径=0.3×max(w,h) 或 0 (startR=${r.startRadius.toFixed(2)}, scale=${r.startScale.toFixed(4)})`);
      const cx = r.wave.x + r.wave.w / 2, cy = r.wave.y + r.wave.h / 2;
      const radius = r.wave.w / 2;
      const corners = [[r.host.x, r.host.y], [r.host.x + r.host.w, r.host.y],
                       [r.host.x, r.host.y + r.host.h], [r.host.x + r.host.w, r.host.y + r.host.h]];
      const d = corners.map(([a, c]) => Math.hypot(a - cx, c - cy));
      const hcx = r.host.x + r.host.w / 2, hcy = r.host.y + r.host.h / 2;
      ok(d.every(v => v <= radius + 0.8) && Math.hypot(cx - hcx, cy - hcy) < 1.0,
         `${gen}/${name} 四角全覆盖且圆心漂到 hotspot 中心 (r=${radius.toFixed(1)}, dmax=${Math.max(...d).toFixed(1)})`);
      // MD2 起始圆心受 clampStartingPosition() 钳在 targetRadius-startRadius 内
      const startCx = r.wave.x + r.wave.w / 2 - r.dx;
      const startCy = r.wave.y + r.wave.h / 2 - r.dy;
      const clampR = Math.max(0, targetRadius - expectStart);
      const startDist = Math.hypot(startCx - hcx, startCy - hcy);
      ok(gen === 'md2' ? startDist <= clampR + 1.0 : true,
         `${gen}/${name} 起始圆心在 clamp 半径内 (${startDist.toFixed(1)} ≤ ${clampR.toFixed(1)})`);
    }

    // 0ms 帧：MD1 scale(0)，MD2 非零 startScale（这是两代最本质的差异）
    await p.mouse.click(box.x + 2, box.y + 2);
    const zero = await p.evaluate((g) => {
      const all = [...document.querySelectorAll(`[data-ripple-gen="${g}"]`)];
      const w = all[all.length - 1];
      if (!w) return null;
      const a = w.getAnimations()[0]; a.pause(); a.currentTime = 0;
      const r = w.getBoundingClientRect();
      return { w: r.width, h: r.height, op: parseFloat(getComputedStyle(w).opacity),
               startRadius: parseFloat(w.dataset.rippleStartRadius) };
    }, gen);
    ok(zero && (gen === 'md2'
        ? Math.abs(zero.w - 2 * expectStart) < 1.0 && zero.startRadius > 1
        : zero.w < 0.6 && zero.h < 0.6),
       `${gen} 0ms 起始半径 ${gen === 'md2' ? `= 0.3×max(w,h)（非零，实测 ${zero ? zero.w.toFixed(1) : '-'}px 直径）` : '= 0（scale 0）'}`);
    ok(zero && zero.op < 0.02, `${gen} 0ms alpha=0（OPACITY_ENTER 淡入）`);
  }

  // 第 1 节末尾停在 MD2，Snackbar 的 MD1 圆角断言需先切回
  await p.locator('[data-generation-switch="md1"]').click();
  await p.waitForTimeout(180);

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
    note: '第 63 轮：AOSP RippleForeground.java MD1/MD2 起始半径与钳制；MDC 1.4.0 Snackbar 边距',
  }, null, 2) + '\n');
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
