import React, { useEffect, useRef, useState } from 'react';
import { useMaterialTheme } from '../../aosp/MaterialThemeContext';

/**
 * Swipe to Refresh —— 系统级支持库组件 `androidx.swiperefreshlayout.widget.SwipeRefreshLayout`
 * 的 Web 可交互观察壳（按 support-v4 / androidx 原文移植）。
 *
 * 【第 59 轮 · 真源归位】系统/支持库里本来就有这个组件：官方明确写
 * 「滑动刷新界面模式完全在 SwipeRefreshLayout widget 中实现」，蓝色旋转箭头
 * 由同 artifact 的 `CircularProgressDrawable` 绘制。Chrome 侧
 * `SwipeRefreshHandler` / `OverscrollRefresh` 只是把手势分发给该组件的 handler，
 * 不是浏览器自研一套刷新动画。真源链见 drop-in/aosp/systemOverscrollComponents.ts。
 *
 * 逐值常量（真源 private static final / 官方 API）：
 *   CIRCLE_DIAMETER=40dp, DRAG_RATE=.5f, MAX_PROGRESS_ANGLE=.8f,
 *   STARTING_PROGRESS_ALPHA=.3f*MAX_ALPHA(255), DECELERATE_INTERPOLATION_FACTOR=2f,
 *   DEFAULT_CIRCLE_TARGET=64dp, CIRCLE_BG_LIGHT=0xFFFAFAFA,
 *   SCALE_DOWN_DURATION=150, ALPHA_ANIMATION_DURATION=300,
 *   ANIMATE_TO_TRIGGER_DURATION=200, ANIMATE_TO_START_DURATION=200.
 * moveSpinner 公式逐行照抄；ACTION_UP 过 mTotalDragDistance 才 setRefreshing(true,true)。
 *
 * 【第 61 轮 · 视觉归位：带箭头的就是它】
 * 本组件的「加载指示器」是 `CircularProgressDrawable`（artifact
 * androidx.swiperefreshlayout:swiperefreshlayout，分支
 * androidx-swiperefreshlayout-release），**不是** framework 无箭头的
 * `android.widget.ProgressBar` / `vector_drawable_progress_bar_*` 家族。
 * 真源 CircularProgressDrawable.java（31567 B）逐值：
 *   DEFAULT: CENTER_RADIUS=7.5, STROKE_WIDTH=2.5,
 *            ARROW_WIDTH=10, ARROW_HEIGHT=5;
 *   MAX_PROGRESS_ARC=.8f, MIN_PROGRESS_ARC=.01f, ANIMATION_DURATION=1332,
 *   GROUP_FULL_ROTATION=1080/5=216f, SHRINK_OFFSET=.5f,
 *   RING_ROTATION=1f-(.8f-.01f)=.21f, COLORS={Color.BLACK},
 *   MATERIAL_INTERPOLATOR=FastOutSlowInInterpolator;
 *   mPaint: Cap.SQUARE / STROKE / antiAlias, mCirclePaint=TRANSPARENT.
 * Ring.draw(): arcRadius=CENTER_RADIUS+STROKE_WIDTH/2=8.75;
 *   drawArc(arcBounds, (mStartTrim+mRotation)*360, (mEndTrim-mStartTrim)*360);
 * Ring.drawTriangle(): 等腰三角 (0,0)→(10*s,0)→(5*s,5*s)，offset 到
 *   (centerRadius+centerX-inset, centerY+STROKE_WIDTH/2)，再
 *   rotate(startAngle+sweepAngle, centerX, centerY) 贴到弧末端；
 *   start() 时 setShowArrow(false) 收箭头，进入 trim 伸缩 + groupRotation 自转。
 * 此前 Web 壳的 r=14 大圆环 + 朝右小三角属自绘近似，本轮改为上述真源形态。
 *
 * 口径（第 58 轮更正）：下拉刷新本身是 **support library / androidx 提供的
 * 原生系统能力**（SwipeRefreshLayout + CircularProgressDrawable），不是应用
 * 自主设计；「可抓住」是这套系统组件的真源行为。
 * 官方英文真名：应用侧 **Swipe to Refresh**；浏览器侧 **Pull-to-Refresh /
 * Pull-to-refresh effect**（Chrome for Android m41，`OverscrollRefresh` /
 * `OverscrollControllerAndroid`），触边效果 **Overscroll Glow**（`ui::EdgeEffect`）。
 * 「多次下滑看起来转得更快」同样不是应用设计，而是 `OnRefreshListener` 每次
 * 手势完成都回调、组件不内置去重导致的**原生叠加行为**；它与 MD2 规范
 * （过阈值 rotation slows down）不是一回事，也不冒充真源。
 * 本组件真源态按 Gmail 口径去重（刷新中禁止第二次下拉）；展示页另设
 * `accelerateOnRepeat` 观察开关，用于复现系统未去重时的叠加观感，默认关闭。
 */
export const SWIPE_REFRESH_TOKENS = {
  CIRCLE_DIAMETER: 40,
  DRAG_RATE: 0.5,
  MAX_PROGRESS_ANGLE: 0.8,
  STARTING_PROGRESS_ALPHA: 0.3,
  DECELERATE_INTERPOLATION_FACTOR: 2,
  DEFAULT_CIRCLE_TARGET: 64,
  CIRCLE_BG_LIGHT: '#FAFAFA',
  SCALE_DOWN_DURATION: 150,
  ALPHA_ANIMATION_DURATION: 300,
  ANIMATE_TO_TRIGGER_DURATION: 200,
  ANIMATE_TO_START_DURATION: 200,
} as const;

/**
 * CircularProgressDrawable.Ring 的 DEFAULT 规格（逐值真源，见头注释）。
 * 单位按 `setSizeParameters()` 的 dp 口径，Web 侧 1dp ≈ 1CSS px。
 */
export const CIRCULAR_PROGRESS_RING = {
  CENTER_RADIUS: 7.5, STROKE_WIDTH: 2.5, ARROW_WIDTH: 10, ARROW_HEIGHT: 5,
  get ARC_RADIUS() { return this.CENTER_RADIUS + this.STROKE_WIDTH / 2; },   // 8.75
  MAX_PROGRESS_ARC: 0.8, MIN_PROGRESS_ARC: 0.01,
  ANIMATION_DURATION: 1332, GROUP_FULL_ROTATION: 216,
  SHRINK_OFFSET: 0.5, RING_ROTATION: 0.21,
} as const;

/** FastOutSlowInInterpolator（0.4,0,0.2,1）的轻量数值求解，供 trim 伸缩用。 */
function fastOutSlowIn(x: number): number {
  const bx = (t: number) => 3 * 0.4 * t * (1 - t) ** 2 + 3 * 0.2 * t ** 2 * (1 - t) + t ** 3;
  const by = (t: number) => 3 * 0 * t * (1 - t) ** 2 + 3 * 1 * t ** 2 * (1 - t) + t ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) {
    const t = (lo + hi) / 2;
    if (bx(t) < x) lo = t; else hi = t;
  }
  return by((lo + hi) / 2);
}

/** CircularProgressDrawable.applyTransformation() 的前半扩张 / 后半收缩 trim。 */
function applyTransformationTrim(t: number) {
  const R = CIRCULAR_PROGRESS_RING;
  const span = R.MAX_PROGRESS_ARC - R.MIN_PROGRESS_ARC;
  if (t < R.SHRINK_OFFSET) {
    const e = fastOutSlowIn(t / R.SHRINK_OFFSET);
    return { startTrim: 0, endTrim: span * e + R.MIN_PROGRESS_ARC };
  }
  const e = fastOutSlowIn((t - R.SHRINK_OFFSET) / (1 - R.SHRINK_OFFSET));
  const endTrim = span;
  return { startTrim: endTrim - (span * (1 - e) + R.MIN_PROGRESS_ARC), endTrim };
}

/** SwipeRefreshLayout.moveSpinner() 的纯函数等价（不含 View 动画时序）。 */
export function swipeRefreshMoveSpinner(overscrollTop: number,
  totalDragDistance = SWIPE_REFRESH_TOKENS.DEFAULT_CIRCLE_TARGET,
  slingshotDist = SWIPE_REFRESH_TOKENS.DEFAULT_CIRCLE_TARGET,
  originalOffsetTop = 0) {
  const originalDragPercent = overscrollTop / totalDragDistance;
  const dragPercent = Math.min(1, Math.abs(originalDragPercent));
  const adjustedPercent = Math.max(dragPercent - 0.4, 0) * 5 / 3;
  const extraOS = Math.abs(overscrollTop) - totalDragDistance;
  const tensionSlingshotPercent = Math.max(0, Math.min(extraOS, slingshotDist * 2) / slingshotDist);
  const tensionPercent = ((tensionSlingshotPercent / 4) - Math.pow(tensionSlingshotPercent / 4, 2)) * 2;
  const extraMove = slingshotDist * tensionPercent * 2;
  const targetY = originalOffsetTop + (slingshotDist * dragPercent + extraMove);
  const strokeStart = adjustedPercent * 0.8;
  const trimEnd = Math.min(SWIPE_REFRESH_TOKENS.MAX_PROGRESS_ANGLE, strokeStart);
  const arrowScale = Math.min(1, adjustedPercent);
  const rotation = (-0.25 + 0.4 * adjustedPercent + tensionPercent * 2) * 0.5;
  const alpha = overscrollTop < totalDragDistance
    ? SWIPE_REFRESH_TOKENS.STARTING_PROGRESS_ALPHA
    : 1;
  return { dragPercent, adjustedPercent, tensionPercent, targetY, trimEnd, arrowScale, rotation, alpha };
}

export const MaterialSwipeRefresh: React.FC<{
  /** 观察开关：复现 SwipeRefreshLayout 未去重时的原生叠加观感。
   *  自转速率 `1 + .25 × (pullCount-1)` 是 Web 侧对该观感的近似表达，
   *  非 AOSP 逐值常量；不改动 moveSpinner 公式、不重复提交刷新。默认关。 */
  accelerateOnRepeat?: boolean;
}> = ({ accelerateOnRepeat = false }) => {
  const { tokens, generation } = useMaterialTheme();
  const accent = generation === 'md1' ? tokens.colors.colorSecondary : tokens.colors.colorPrimary;
  const [state, setState] = useState<'idle' | 'pull' | 'refreshing'>('idle');
  const [frame, setFrame] = useState(() => swipeRefreshMoveSpinner(0));
  const [spin, setSpin] = useState(0);
  const pullCount = useRef(0);
  const drag = useRef<{ y: number; pointerId: number } | null>(null);
  const timer = useRef<number | null>(null);

  // 刷新态自转（CircularProgressDrawable.start() 的 Web 等价）
  useEffect(() => {
    if (state !== 'refreshing') return;
    let raf = 0, last = performance.now();
    const rate = accelerateOnRepeat ? 1 + 0.25 * Math.max(0, pullCount.current - 1) : 1;
    const loop = (now: number) => {
      const dt = now - last; last = now;
      // GROUP_FULL_ROTATION=216deg / ANIMATION_DURATION=1332ms（真源自转速率）
      setSpin(v => (v + dt * (CIRCULAR_PROGRESS_RING.GROUP_FULL_ROTATION /
                             CIRCULAR_PROGRESS_RING.ANIMATION_DURATION) * rate) % 360);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    timer.current = window.setTimeout(() => {
      setState('idle'); setFrame(swipeRefreshMoveSpinner(0)); setSpin(0);
    }, 1800);
    return () => { cancelAnimationFrame(raf); if (timer.current) clearTimeout(timer.current); };
  }, [state, accelerateOnRepeat]);

  const onDown = (e: React.PointerEvent) => {
    if (state === 'refreshing') return;   // Gmail 去重：刷新中禁止第二手势
    drag.current = { y: e.clientY, pointerId: e.pointerId };
    pullCount.current += 1;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const overscrollTop = (e.clientY - d.y) * SWIPE_REFRESH_TOKENS.DRAG_RATE;
    if (overscrollTop <= 0) return;
    setState('pull');
    setFrame(swipeRefreshMoveSpinner(overscrollTop));
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const overscrollTop = (e.clientY - d.y) * SWIPE_REFRESH_TOKENS.DRAG_RATE;
    drag.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    if (overscrollTop > SWIPE_REFRESH_TOKENS.DEFAULT_CIRCLE_TARGET) {
      // setRefreshing(true, true)：归位到 mSpinnerOffsetEnd 后自转
      setFrame(swipeRefreshMoveSpinner(SWIPE_REFRESH_TOKENS.DEFAULT_CIRCLE_TARGET));
      setState('refreshing');
    } else {
      setFrame(swipeRefreshMoveSpinner(0)); setState('idle');
    }
  };

  // 【第 61 轮】Ring.draw() / drawTriangle() 的 Web 等价（真源形态，非自绘近似）
  const R = CIRCULAR_PROGRESS_RING;
  const refreshing = state === 'refreshing';
  const t = refreshing ? (spin / R.GROUP_FULL_ROTATION) % 1 : 0;
  const trim = refreshing ? applyTransformationTrim(t)
                          : { startTrim: 0, endTrim: frame.trimEnd };
  const ringRotation = refreshing ? R.RING_ROTATION * t : frame.rotation;
  const startAngle = (trim.startTrim + ringRotation) * 360;
  const sweepAngle = (trim.endTrim - trim.startTrim) * 360;
  const arrowScale = refreshing ? 0 : frame.arrowScale;   // start() 的 setShowArrow(false)
  const alpha = refreshing ? 1 : frame.alpha;
  const circumference = 2 * Math.PI * R.ARC_RADIUS;
  const groupRotation = refreshing ? spin : 0;
  // drawTriangle(): 等腰三角先 offset 到 3 点钟弧末端，再 rotate(startAngle+sweepAngle)
  const inset = R.ARROW_WIDTH * arrowScale / 2;
  const ax = R.ARC_RADIUS + 20 - inset;
  const ay = 20 + R.STROKE_WIDTH / 2;
  const aw = R.ARROW_WIDTH * arrowScale;
  const ah = R.ARROW_HEIGHT * arrowScale;
  const arrowPath = `M ${ax} ${ay} L ${ax + aw} ${ay} L ${ax + aw / 2} ${ay + ah} Z`;
  return (
    <div
      data-swipe-refresh="true"
      data-swipe-state={state}
      onPointerDown={onDown} onPointerMove={onMove}
      onPointerUp={onUp} onPointerCancel={onUp}
      className="relative overflow-hidden select-none"
      style={{
        height: 180, touchAction: 'none', cursor: 'grab',
        border: `1px solid ${tokens.colors.dividerColor}`,
        borderRadius: `${tokens.shape.cornerSmallDp}px`,
        backgroundColor: tokens.colors.colorSurface,
      }}
    >
      {/* 内容层：真源 mCircleView 从 mOriginalOffsetTop 位移到 targetY */}
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${frame.targetY}px)` }}>
        <div style={{
          position: 'absolute', top: 12, left: 16,
          fontSize: `${tokens.typography.body2.fontSizePx}px`,
          color: tokens.colors.textColorSecondary,
        }}>下拉查看刷新指示器</div>
      </div>
      {/* CircleImageView 40dp + CircularProgressDrawable */}
      <div
        data-swipe-circle="true"
        style={{
          position: 'absolute', top: 8, left: '50%', marginLeft: -20,
          width: SWIPE_REFRESH_TOKENS.CIRCLE_DIAMETER,
          height: SWIPE_REFRESH_TOKENS.CIRCLE_DIAMETER,
          borderRadius: '50%', backgroundColor: SWIPE_REFRESH_TOKENS.CIRCLE_BG_LIGHT,
          boxShadow: '0 1px 3px rgba(0,0,0,0.16)',
          transform: `translateY(${frame.targetY}px)`,
          opacity: frame.alpha,
          transition: state === 'pull' ? 'none' : 'transform 200ms, opacity 300ms',
        }}
      >
        <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"
          style={{ display: 'block' }}>
          {/* setRotation(groupRotation)：整个 drawable 自转 */}
          <g transform={`rotate(${groupRotation} 20 20)`}>
            {/* drawArc(arcBounds, startAngle, sweepAngle, false, mPaint) · Cap.SQUARE */}
            <circle cx="20" cy="20" r={R.ARC_RADIUS} fill="none"
              stroke={accent} strokeWidth={R.STROKE_WIDTH} strokeLinecap="square"
              strokeDasharray={`${Math.max(0.001, sweepAngle / 360 * circumference)} ${circumference}`}
              transform={`rotate(${startAngle} 20 20)`} opacity={alpha} />
            {/* drawTriangle(): 10×5 等腰三角贴弧末端，start() 后收起 */}
            {arrowScale > 0 && (
              <path d={arrowPath} fill={accent} opacity={alpha}
                transform={`rotate(${startAngle + sweepAngle} 20 20)`} />
            )}
          </g>
        </svg>
      </div>
    </div>
  );
};
