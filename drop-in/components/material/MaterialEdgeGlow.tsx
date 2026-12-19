import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';

/**
 * EdgeEffect（glow）—— 系统组件 `android.widget.EdgeEffect` 的 Web 可交互观察壳。
 *
 * 【第 59 轮 · 真源归位】系统里本来就有这个组件，不是应用自主设计，也不是
 * 「未找到的仿制品」。真源链见 drop-in/aosp/systemOverscrollComponents.ts：
 *   ① framework（设计来源）：
 *      platform/frameworks/base/core/java/android/widget/EdgeEffect.java
 *      —— API 14 起 onPull / onAbsorb / onRelease / draw / isFinished 五态光晕；
 *      系统宿主 AbsListView.mEdgeGlowTop 与 View.overScrollBy 负责调用，
 *      OverScroller.getCurrVelocity() 提供 onAbsorb 速度。
 *   ② Chromium（同源复刻，非设计来源）：ui/android/edge_effect.cc 把同一状态机
 *      逐值复刻成 C++（kPullTimeMs / kRecedeTimeMs / kPullDecayTimeMs /
 *      kPullDistanceAlphaGlowFactor / kVelocityGlowFactor / Damp），
 *      ui/android/overscroll_glow.cc 调度四边，OverscrollControllerAndroid 分发。
 *   ③ 本仓：按 android-8.1.0_r1 同一文件的 glow 版常量做观察壳，
 *      供 MD1/MD2 版本边界复现，不冒充系统组件本身。
 *
 * ⚠ 版本边界：MD1/MD2（Android 11 及以下）overscroll 是 **glow**；
 *   Android 12（API 31）起才改为 stretch + bounce（TYPE_STRETCH）。
 *   本组件只做 glow，不拿 A17 的 stretch 顶替。
 * 官方英文真名：**Overscroll Glow** / `android.widget.EdgeEffect`
 *   （文档 "Animate a scroll gesture"）；Chromium 侧 `ui::EdgeEffect` +
 *   `OverscrollGlow` / `OverscrollControllerAndroid`。
 *
 * 逐值常量（android-8.1.0_r1 / android-11.0.0_r1 原文，两版逐项一致）：
 *   RECEDE_TIME=600, PULL_TIME=167, PULL_DECAY_TIME=2000,
 *   MAX_ALPHA=.15f, GLOW_ALPHA_START=.09f, MAX_GLOW_SCALE=2.f,
 *   PULL_GLOW_BEGIN=0.f, MIN_VELOCITY=100, MAX_VELOCITY=10000,
 *   VELOCITY_GLOW_FACTOR=6, PULL_DISTANCE_ALPHA_GLOW_FACTOR=.8f,
 *   EPSILON=.001f, RADIUS_FACTOR=.6f, ANGLE=π/6,
 *   mInterpolator = new DecelerateInterpolator()（1-(1-t)²）。
 * 状态：STATE_IDLE / PULL / ABSORB / RECEDE / PULL_DECAY。
 *
 * 【第 62 轮 · 常量与淡化口径更正】此前头注释把本组件常量称作
 * 「android-8.1.0_r1 的 glow 版」，实际那组
 * （RECEDE_TIME=1000 / PULL_DECAY_TIME=1000 / MAX_ALPHA=1.f /
 *   HELD_EDGE_SCALE_Y=.5f / MAX_GLOW_HEIGHT=4.f / PULL_GLOW_BEGIN=1.f /
 *   PULL_EDGE_BEGIN=.6f / VELOCITY_GLOW_FACTOR=12 / PULL_DISTANCE...=1.1f）
 * 逐项命中 **android-4.4.4_r2 EdgeEffect.java**（Holo，用
 * R.drawable.overscroll_glow / overscroll_edge 两个九宫格 drawable），
 * 不是 8.1/11。本轮把常量换成 8.1/11 真值，并把 update() 从复合指数衰减
 * （Math.pow(k, .16/.3/.2)）改为真源 update() 的
 * `t=(time-mStartTime)/mDuration` → DecelerateInterpolator →
 * `mGlowAlphaStart + (mGlowAlphaFinish - mGlowAlphaStart) * interp`
 * 的 start→finish 线性淡出，状态转移 ABSORB→RECEDE、PULL→PULL_DECAY→
 * RECEDE→IDLE 按 PULL_TIME/PULL_DECAY_TIME/RECEDE_TIME 时序。
 * `edgeAlpha / edgeScaleY` 仅保留字段兼容旧接口，恒为 0：AOSP 8.1/11
 * 的 draw() 只有一次 drawCircle，没有独立 edge 层描边（4.4 Holo 才有）。
 *
 * 【第 61 轮 · 视觉归位】此前用「矩形 blur 条」表达光晕属自绘近似，
 * 与真源形态不符。android-8.1.0_r1 EdgeEffect.java（15192 B）draw() 原文：
 *   setSize(): r = width * RADIUS_FACTOR / SIN (RADIUS_FACTOR=.6, ANGLE=π/6,
 *     SIN=.5, COS=√3/2) → r = 1.2*width；h = r - COS*r；
 *     or = height*.6/SIN；oh = or - COS*or；baseGlowScale = min(oh/h, 1)；
 *     mBounds.set(..., width, min(height, h)).
 *   draw(): centerX=mBounds.centerX(), centerY=mBounds.height()-mRadius;
 *     canvas.scale(1, min(mGlowScaleY,1)*mBaseGlowScale, centerX, 0);
 *     displacement=clamp(mDisplacement)-.5; translateX=width*displacement/2;
 *     canvas.clipRect(mBounds); canvas.translate(translateX,0);
 *     mPaint.setAlpha(0xff*mGlowAlpha); canvas.drawCircle(centerX,centerY,mRadius,mPaint).
 * 即：半径 1.2×宽的大圆被纵向压成椭圆、裁到顶边薄带，露出的是**弧形光晕**，
 * 随手指位移横移，不是等高矩形条。mPaint 初值 (themeColor&0xffffff)|0x33000000、
 * Xfermode SRC_ATOP。本轮按上述公式用 SVG ellipse + clipPath 等价表达。
 */
export const EDGE_EFFECT_TOKENS = {
  RECEDE_TIME: 600, PULL_TIME: 167, PULL_DECAY_TIME: 2000,
  MAX_ALPHA: 0.15, GLOW_ALPHA_START: 0.09, MAX_GLOW_SCALE: 2,
  PULL_GLOW_BEGIN: 0,
  MIN_VELOCITY: 100, MAX_VELOCITY: 10000,
  VELOCITY_GLOW_FACTOR: 6, PULL_DISTANCE_ALPHA_GLOW_FACTOR: 0.8,
  EPSILON: 0.001,
} as const;

/** android-8.1.0_r1 EdgeEffect.setSize() 的几何常量（逐值真源）。 */
export const EDGE_EFFECT_GEOMETRY = {
  RADIUS_FACTOR: 0.6,
  ANGLE: Math.PI / 6,
  get SIN() { return Math.sin(this.ANGLE); },
  get COS() { return Math.cos(this.ANGLE); },
} as const;

export type EdgeState = 'idle' | 'pull' | 'absorb' | 'recede' | 'pull_decay';

/** AOSP 8.1/11 EdgeEffect 的纯逻辑引擎：DecelerateInterpolator 线性 start -> finish 淡化。 */
export class EdgeGlowEngine {
  state: EdgeState = 'idle';
  pullDistance = 0;
  displacement = 0.5;
  targetDisplacement = 0.5;
  glowAlpha = 0;
  glowScaleY = 0;
  edgeAlpha = 0; // 保留字段兼容旧接口，AOSP 8.1/11 无独立 edgeLayer，始终为 0
  edgeScaleY = 0;
  edge: 'top' | 'bottom' = 'top';

  private glowAlphaStart = 0;
  private glowAlphaFinish = 0;
  private glowScaleYStart = 0;
  private glowScaleYFinish = 0;
  private elapsed = 0;
  private duration = 0;
  private boundsHeight = 160;

  private decelerate(t: number): number {
    return 1 - (1 - t) * (1 - t);
  }

  setBoundsHeight(height: number) {
    this.boundsHeight = Math.max(1, height);
  }

  onPull(delta: number, displacement = 0.5, edge: 'top' | 'bottom' = 'top') {
    this.edge = edge;
    this.targetDisplacement = Math.max(0, Math.min(1, displacement));
    if (this.state === 'pull_decay' && this.elapsed < this.duration) {
      return;
    }
    if (this.state !== 'pull') {
      this.glowScaleY = Math.max(EDGE_EFFECT_TOKENS.PULL_GLOW_BEGIN, this.glowScaleY);
    }
    this.state = 'pull';
    this.elapsed = 0;
    this.duration = EDGE_EFFECT_TOKENS.PULL_TIME;
    this.pullDistance += delta;

    const absdd = Math.abs(delta);
    this.glowAlpha = this.glowAlphaStart = Math.min(
      EDGE_EFFECT_TOKENS.MAX_ALPHA,
      this.glowAlpha + absdd * EDGE_EFFECT_TOKENS.PULL_DISTANCE_ALPHA_GLOW_FACTOR
    );

    if (this.pullDistance === 0) {
      this.glowScaleY = this.glowScaleYStart = 0;
    } else {
      const denom = Math.sqrt(Math.abs(this.pullDistance) * this.boundsHeight);
      const scale = denom > 0 ? Math.max(0, 1 - 1 / denom - 0.3) / 0.7 : 0;
      this.glowScaleY = this.glowScaleYStart = scale;
    }

    this.glowAlphaFinish = this.glowAlpha;
    this.glowScaleYFinish = this.glowScaleY;
  }

  onAbsorb(velocity: number, edge: 'top' | 'bottom' = this.edge) {
    this.edge = edge;
    this.state = 'absorb';
    const clampedV = Math.min(
      Math.max(EDGE_EFFECT_TOKENS.MIN_VELOCITY, Math.abs(velocity)),
      EDGE_EFFECT_TOKENS.MAX_VELOCITY
    );
    this.elapsed = 0;
    this.duration = 0.15 + clampedV * 0.02;
    this.glowAlphaStart = EDGE_EFFECT_TOKENS.GLOW_ALPHA_START;
    this.glowScaleYStart = Math.max(this.glowScaleY, 0);
    this.glowScaleYFinish = Math.min(
      0.025 + (clampedV * Math.floor(clampedV / 100) * 0.00015) / 2,
      1
    );
    this.glowAlphaFinish = Math.max(
      this.glowAlphaStart,
      Math.min(
        clampedV * EDGE_EFFECT_TOKENS.VELOCITY_GLOW_FACTOR * 0.00001,
        EDGE_EFFECT_TOKENS.MAX_ALPHA
      )
    );
    this.targetDisplacement = 0.5;
  }

  onRelease() {
    this.pullDistance = 0;
    if (this.state !== 'pull' && this.state !== 'pull_decay') {
      return;
    }
    this.state = 'recede';
    this.glowAlphaStart = this.glowAlpha;
    this.glowScaleYStart = this.glowScaleY;
    this.glowAlphaFinish = 0;
    this.glowScaleYFinish = 0;
    this.elapsed = 0;
    this.duration = EDGE_EFFECT_TOKENS.RECEDE_TIME;
  }

  /** 逐帧推进；dt 毫秒。isFinished() 为 false 时宿主需继续申请下一帧。 */
  update(dt: number) {
    if (this.state === 'idle') return;
    this.elapsed += dt;
    const t = this.duration > 0 ? Math.min(this.elapsed / this.duration, 1) : 1;
    const interp = this.decelerate(t);

    this.glowAlpha =
      this.glowAlphaStart + (this.glowAlphaFinish - this.glowAlphaStart) * interp;
    this.glowScaleY =
      this.glowScaleYStart + (this.glowScaleYFinish - this.glowScaleYStart) * interp;
    this.displacement = (this.displacement + this.targetDisplacement) / 2;

    if (t >= 1 - EDGE_EFFECT_TOKENS.EPSILON) {
      switch (this.state) {
        case 'absorb':
          this.state = 'recede';
          this.elapsed = 0;
          this.duration = EDGE_EFFECT_TOKENS.RECEDE_TIME;
          this.glowAlphaStart = this.glowAlpha;
          this.glowScaleYStart = this.glowScaleY;
          this.glowAlphaFinish = 0;
          this.glowScaleYFinish = 0;
          break;
        case 'pull':
          this.state = 'pull_decay';
          this.elapsed = 0;
          this.duration = EDGE_EFFECT_TOKENS.PULL_DECAY_TIME;
          this.glowAlphaStart = this.glowAlpha;
          this.glowScaleYStart = this.glowScaleY;
          this.glowAlphaFinish = 0;
          this.glowScaleYFinish = 0;
          break;
        case 'pull_decay':
          this.state = 'recede';
          this.elapsed = 0;
          this.duration = EDGE_EFFECT_TOKENS.RECEDE_TIME;
          this.glowAlphaStart = this.glowAlpha;
          this.glowScaleYStart = this.glowScaleY;
          this.glowAlphaFinish = 0;
          this.glowScaleYFinish = 0;
          break;
        case 'recede':
          this.state = 'idle';
          this.glowAlpha = 0;
          this.glowScaleY = 0;
          break;
      }
    }

    if (this.state === 'recede' && this.glowScaleY === 0) {
      this.state = 'idle';
    }
  }

  isFinished() {
    return this.state === 'idle';
  }
}

export const MaterialEdgeGlow: React.FC = () => {
  const { tokens } = useMaterialTheme();
  // themes_material.xml：colorEdgeEffect = ?attr/colorPrimary（MD1 浅色 #F5F5F5 在白底极淡）。
  // accent 预览仅作肉眼观察淡化曲线的开关，默认保持真源口径。
  const [useAccentPreview, setUseAccentPreview] = useState(false);
  const glowColor = useAccentPreview ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;
  const engine = useRef(new EdgeGlowEngine());
  const [snap, setSnap] = useState({ glowAlpha: 0, glowScaleY: 0, edgeAlpha: 0, edgeScaleY: 0,
                                    displacement: 0.5,
                                    state: 'idle' as EdgeState, edge: 'top' as 'top' | 'bottom' });
  const [boxWidth, setBoxWidth] = useState(608);
  const H = 160, CONTENT = 420;                 // 容器高 / 内容高
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setBoxWidth(el.clientWidth || 608));
    ro.observe(el);
    setBoxWidth(el.clientWidth || 608);
    return () => ro.disconnect();
  }, []);
  const [offset, setOffset] = useState(0);
  const offsetRef = useRef(0);
  const drag = useRef<{ y: number; t: number; vel: number; pointerId: number; edge: 'top' | 'bottom' } | null>(null);
  const raf = useRef(0);
  const lastTs = useRef(0);

  /**
   * 【第 57 轮 · 逐帧循环改懒启动】
   * 原实现挂载即起一条永不停止的 rAF：即使 engine.isFinished() 为真，
   * 仍每帧申请下一帧（实测 idle 60.3 次/秒空转），页面生命周期内持续唤醒主线程。
   * 现改为：仅 onPull / onAbsorb / onRelease 使引擎脱离 idle 时唤醒，
   * isFinished() 归真即停止申请。官方「宿主应继续申请下一帧」的语义保留在
   * 非 idle 期间；dt 仍取自 rAF 时间戳、首帧基准为唤醒时刻，与常驻版下一帧
   * 的 dt 口径一致，引擎 update() 的逐值行为零改动。
   */
  const ensureLoop = useCallback(() => {
    if (raf.current) return;                 // 已在跑，不重复申请
    if (engine.current.isFinished()) return; // idle 不唤醒
    lastTs.current = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(64, now - lastTs.current); lastTs.current = now;
      const e = engine.current;
      if (!e.isFinished()) {
        e.update(dt);
        setSnap({ glowAlpha: e.glowAlpha, glowScaleY: e.glowScaleY, edgeAlpha: e.edgeAlpha,
                  edgeScaleY: e.edgeScaleY, displacement: e.displacement,
                  state: e.state, edge: e.edge });
      }
      if (e.isFinished()) { raf.current = 0; return; }  // 归零帧已 setSnap，此后自停
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  }, []);

  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current); }, []);

  /** EdgeEffect.setSize() 等价：mBounds.height() = min(height, r - COS·r)。 */
  useEffect(() => {
    const G = EDGE_EFFECT_GEOMETRY;
    const r = boxWidth * G.RADIUS_FACTOR / G.SIN;
    engine.current.setBoundsHeight(Math.min(H, r - G.COS * r));
  }, [boxWidth]);

  const maxOffset = 0, minOffset = H - CONTENT;  // 上下边界

  const onDown = (e: React.PointerEvent) => {
    drag.current = { y: e.clientY, t: performance.now(), vel: 0, pointerId: e.pointerId,
                     edge: 'top' };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const now = performance.now(), dt = Math.max(1, now - d.t);
    const dy = e.clientY - d.y;
    d.vel = d.vel * 0.7 + (dy / dt) * 1000 * 0.3;
    d.t = now; d.y = e.clientY;
    const next = Math.min(maxOffset, Math.max(minOffset, offsetRef.current + dy));
    offsetRef.current = next;
    setOffset(next);
    // 到边界才 onPull：drag 态
    if (next === maxOffset && dy > 0) {
      engine.current.onPull(dy / H, e.nativeEvent.offsetX / Math.max(1, e.currentTarget.clientWidth), 'top');
      d.edge = 'top';
    } else if (next === minOffset && dy < 0) {
      engine.current.onPull(-dy / H, e.nativeEvent.offsetX / Math.max(1, e.currentTarget.clientWidth), 'bottom');
      d.edge = 'bottom';
    }
    ensureLoop();
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    // fling 态：速度达 MIN_VELOCITY 则 onAbsorb，否则 onRelease
    if (Math.abs(d.vel) > EDGE_EFFECT_TOKENS.MIN_VELOCITY &&
        (offsetRef.current === maxOffset || offsetRef.current === minOffset)) {
      engine.current.onAbsorb(d.vel, d.edge);
    } else {
      engine.current.onRelease();
    }
    ensureLoop();
    // 滑动动画逻辑：按摩擦衰减继续滚动（平台标准滚动物理的 Web 等价）
    let v = d.vel * 0.016, last = performance.now();
    const glide = (now: number) => {
      const ddt = Math.min(64, now - last); last = now;
      v *= Math.pow(0.94, ddt / 16);
      if (Math.abs(v) < 0.1) return;
      setOffset(prev => { const n = Math.min(maxOffset, Math.max(minOffset, prev + v)); offsetRef.current = n; return n; });
      requestAnimationFrame(glide);
    };
    if (Math.abs(v) > 0.1) requestAnimationFrame(glide);
  };

  // 【第 61 轮】android-8.1.0_r1 EdgeEffect.setSize()/draw() 几何等价
  const G = EDGE_EFFECT_GEOMETRY;
  const r = boxWidth * G.RADIUS_FACTOR / G.SIN;        // 1.2 × width
  const h = r - G.COS * r;                              // mBounds.height()
  const or = H * G.RADIUS_FACTOR / G.SIN;
  const oh = or - G.COS * or;
  const baseGlowScale = h > 0 ? Math.min(oh / h, 1) : 1;
  const scaleY = Math.min(snap.glowScaleY, 1) * baseGlowScale;
  const translateX = boxWidth * (Math.max(0, Math.min(1, snap.displacement)) - 0.5) / 2;
  const cx = boxWidth / 2 + translateX;
  const cy = (h - r) * scaleY;                         // centerY 经 canvas.scale 后
  const ry = r * scaleY;
  const bottomRotation = snap.edge === 'bottom' ? `rotate(180 ${boxWidth / 2} ${H / 2})` : '';
  const clipId = 'md-edge-glow-clip';
  return (
    <div
      ref={hostRef}
      data-edge-glow="true"
      data-edge-state={snap.state}
      onPointerDown={onDown} onPointerMove={onMove}
      onPointerUp={onUp} onPointerCancel={onUp}
      className="relative overflow-hidden select-none"
      style={{
        height: H, touchAction: 'none', cursor: 'grab',
        border: `1px solid ${tokens.colors.dividerColor}`,
        borderRadius: `${tokens.shape.cornerSmallDp}px`,
        backgroundColor: tokens.colors.colorSurface,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${offset}px)` }}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} style={{
            height: 44, display: 'flex', alignItems: 'center', paddingLeft: 16,
            borderBottom: `1px solid ${tokens.colors.dividerColor}`,
            fontSize: `${tokens.typography.body2.fontSizePx}px`,
            color: tokens.colors.textColorSecondary,
          }}>列表项 {i + 1}</div>
        ))}
      </div>
      {/* 真源口径开关：默认 ?attr/colorPrimary，切 ?attr/colorAccent 仅为肉眼观察淡出 */}
      <button type="button" data-edge-color-toggle="true"
        onPointerDown={e => e.stopPropagation()}
        onClick={() => setUseAccentPreview(v => !v)}
        title="AOSP themes_material.xml：colorEdgeEffect = ?attr/colorPrimary（MD1 浅色极淡）；切到 ?attr/colorAccent 便于观察淡出曲线"
        style={{ position: 'absolute', top: 4, right: 6, zIndex: 2, fontSize: '11px',
                 fontFamily: 'monospace', padding: '1px 6px', cursor: 'pointer',
                 border: `1px solid ${tokens.colors.dividerColor}`,
                 borderRadius: '999px', color: tokens.colors.textColorSecondary,
                 backgroundColor: tokens.colors.colorSurface }}>
        {useAccentPreview ? 'accent' : 'primary'}
      </button>
      {/* setSize + draw(): 大圆纵向压缩后 clip 到 mBounds，露出弧形光晕薄带；8.1/11 无独立 edge 层 */}
      <svg data-edge-glow-visual="true" width="100%" height="100%"
        viewBox={`0 0 ${boxWidth} ${H}`} preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <clipPath id={clipId}><rect x="0" y="0" width={boxWidth} height={h} /></clipPath>
        </defs>
        <g transform={bottomRotation}>
          <g clipPath={`url(#${clipId})`}>
            {snap.glowAlpha > 0 && (
              <ellipse data-glow-layer="true" cx={cx} cy={cy} rx={r} ry={ry}
                fill={glowColor} opacity={snap.glowAlpha} />
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};
