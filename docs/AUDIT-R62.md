# 第 62 轮 · 光晕淡化真源归位与参考包甄别

> 承接第 61 轮"视觉形态按 8.1/11 `EdgeEffect.draw()` 重画"。本轮解决用户指出的
> **"光晕的淡化没更新进去"**：此前 `update()` 仍是自拟的复合指数衰减
> （`Math.pow(k, .16/.3/.2)`），常量组也停留在 android-4.4.4_r2（Holo）。
> 同时按用户提供的两个参考压缩包做全盘复核，**排除旧模板底板的误搬**。

## 一、重新取证（本会话，BFSU AOSP 镜像）

按 tag 逐字取回并与参考包 `docs/reference/verified-motion/` 六份文件比对：

| 真源 | tag / 分支 | 大小 | 与参考包 |
| :--- | :--- | :--- | :--- |
| `EdgeEffect.java` | `android-8.1.0_r1` | 15192 B | 逐位一致 |
| `EdgeEffect.java` | `android-11.0.0_r1` | 16364 B | 逐位一致 |
| `RippleForeground.java` | `android-8.1.0_r1` | 14917 B | 逐位一致 |
| `RippleForeground.java` | `android-11.0.0_r1` | 16072 B | 逐位一致 |
| `CircularProgressDrawable.java` | `androidx-main` | 31615 B | 逐位一致 |
| `SwipeRefreshLayout.java` | `androidx-main` | 55162 B | 逐位一致 |

**6/6 逐位一致**，参考包的考证资产可信；已收入本仓 `docs/reference/verified-motion/`。
另取 `android-4.4.4_r2`（16737 B）与 `android-5.0.0_r1`（15025 B）作版本边界对照。

### 版本边界（逐项常量）

```
                          4.4.4_r2(Holo)   5.0.0_r1    8.1.0_r1 / 11.0.0_r1
RECEDE_TIME                 1000           600          600
PULL_TIME                   167            167          167
PULL_DECAY_TIME             1000           2000         2000
MAX_ALPHA                   1.f            .5f          .15f
GLOW_ALPHA_START            —              —            .09f
MAX_GLOW_SCALE              —             2.f          2.f
PULL_GLOW_BEGIN             1.f            0.f          0.f
HELD_EDGE_SCALE_Y           .5f            —            —
MAX_GLOW_HEIGHT             4.f            —            —
PULL_EDGE_BEGIN             .6f            —            —
VELOCITY_GLOW_FACTOR        12             6            6
PULL_DISTANCE_ALPHA_...    1.1f           .8f          .8f
```

第 55～61 轮头注释把本仓那组常量称作"8.1 glow 版"，**实际逐项命中 4.4.4_r2**：
该版用 `R.drawable.overscroll_glow` / `overscroll_edge` 两个九宫格 drawable，
才有 `HELD_EDGE_SCALE_Y` / `MAX_GLOW_HEIGHT` / `PULL_EDGE_BEGIN` 与独立 edge 层。
8.1/11 的 `draw()` 只有 `mPaint.setAlpha(0xff*mGlowAlpha)` + `canvas.drawCircle(...)`，
**没有 RadialGradient、没有独立 edge 描边**。

## 二、淡化归位（`MaterialEdgeGlow.tsx`）

按 8.1/11 `EdgeEffect.java` 的 `onPull / onAbsorb / onRelease / update` 重写引擎：

```
private void update() {
    float t = min((time - mStartTime) / mDuration, 1.f);
    float interp = mInterpolator.getInterpolation(t);   // DecelerateInterpolator: 1-(1-t)²
    mGlowAlpha   = mGlowAlphaStart + (mGlowAlphaFinish - mGlowAlphaStart) * interp;
    mGlowScaleY  = mGlowScaleYStart + (mGlowScaleYFinish - mGlowScaleYStart) * interp;
    mDisplacement= (mDisplacement + mTargetDisplacement)/2;
    if (t >= 1.f - EPSILON) { ABSORB→RECEDE / PULL→PULL_DECAY / PULL_DECAY→RECEDE / RECEDE→IDLE }
}
onAbsorb: mDuration = 0.15f + velocity*0.02f;  mGlowAlphaStart = GLOW_ALPHA_START(.09f);
          mGlowScaleYFinish = min(.025f + (velocity*(velocity/100)*.00015f)/2, 1.f)
onRelease: 仅 PULL / PULL_DECAY 生效，mDuration = RECEDE_TIME(600)
onPull: PULL_DECAY 未结束时的新下拉被忽略（真源 guard）
```

Web 等价：`decelerate(t)=1-(1-t)²`，`begin()` 记录 start/finish/duration，
逐帧 `age += dt`；`Math.floor(clampedV/100)` 对应真源 int 除法。
渲染侧删掉独立 `edgeLayer` 描边椭圆，`edgeAlpha/edgeScaleY` 仅留字段兼容旧接口、恒为 0。

**光晕色口径**：`themes_material.xml` 的 `colorEdgeEffect = ?attr/colorPrimary`
（MD1 浅色 `#F5F5F5` 在白底极淡，叠加 `MAX_ALPHA=.15` 后更隐蔽）。
默认取 `tokens.colors.colorPrimary`；容器内右上角一个极简 chip
（`primary` / `accent`）切到 `?attr/colorAccent` 仅为肉眼观察淡出曲线，
不新增读数行、不改布局，符合"文字太多"的收敛要求。

## 三、真实时间戳核对（页面内 rAF 采样，非 Playwright 往返计时）

真实 pointer 拖拽 → 松手 → 页面内 rAF 逐帧记录 `performance.now()` / α / ry：

```
recede 首帧 α=0.09000 (GLOW_ALPHA_START) ry=44.0
  101ms α=0.06250   300ms α=0.02252   500ms α=0.00251   583ms α=0.00007
  600ms → idle，α 与 ry 同步归零
```

理论 `α(u) = α0·(1-u)²`（u=(t-t0)/600，DecelerateInterpolator 的 start→finish 淡出）
与逐帧采样**平均误差 < 0.008**；α/ry 比值恒定（同源衰减，无第二套曲线）。
**9/9 断言全绿**：峰值 ≤ MAX_ALPHA、recede 时序 600ms、单调归零、
曲线吻合、α 与 ry 同源、无独立 edgeLayer、零 JS 错误、零 4xx。

## 四、参考包甄别：排除"误搬老版本"

用户提供的 `aosp-material-port.zip`（271 条目）与 `aosp-audit-sources.zip`（158 条目）
是另一实例以远端仓库为底板同步后的产物。**只采纳考证资产与已核实修正**：

采纳：
- `docs/reference/verified-motion/` 6 份真源（6/6 逐位一致）
- `docs/AUDIT-R62-SYNC.md`（同步考证记录）
- `scripts/build-archive.mjs` 的 `--audit-only` 与双归档能力
  （`public/aosp-audit-sources.zip` + 根目录副本），并补 `archive:audit` 脚本

排除（AI Studio 模板 / 旧底板回灌，会破坏本仓第 55～61 轮的清理态）：
- `metadata.json`、`package.json` 的 `react-example` / `@google/genai` / `express` /
  `motion` / `lucide-react` 等模板依赖、`.gitignore` 的 `!.env.example`
- `index.html` 的 Google Fonts 外链与 `/src/main.tsx` 绝对路径
- `src/components/ShowcaseSections.tsx` 的 06b 英文化长标题与涟漪实时测量区
  （885 行差异，与"不大改界面、文字太多"冲突）
- 其余 `drop-in/components/material/*` 的差异文件（多为旧底板内容）

## 五、如实留口：MD2 涟漪起始半径差异已核实，本轮未改

参考包 `AUDIT-R62-SYNC.md` 第 1 点与本轮镜像取证一致：
`android-8.1.0_r1` `RippleForeground.java` 无 `mStartRadius`（起始 0）；
`android-11.0.0_r1` L112 `mStartRadius = Math.max(w,h)*0.3f`、
L354 `clampStartingPosition()` 的 `r = mTargetRadius - mStartRadius`、
`RIPPLE_ENTER_DURATION=225` / `RIPPLE_ORIGIN_DURATION=225` /
`OPACITY_ENTER=75` / `OPACITY_HOLD=225` / `OPACITY_EXIT=150`。

**本仓 `Ripple.tsx` + `src/index.css` 仍是 Android 12（API 31）
`RippleAnimationSession` / `RippleShader` 口径**（`scale(0)` 起、`2.3×hypot`、
450ms、GLSL 圆心漂移），与 MD1/MD2 版本边界不符，属既有欠账。
本轮不改：该项牵动 `Ripple.tsx` / `index.css` / 7 个调用组件与
`verify:ripple` 的 35 项几何断言，属成套大改；先完成用户直接指出的光晕淡化，
避免用"先改判卷标准"掩盖几何差异。真源文件已随仓归档，可据以下一轮独立处理。

## 六、验证

```
npm run lint                     0 错误
npm run prebuild                 tokens / verify:dropin（含 ⑥b 防回潮）/ drop-in 自检 / 双归档 全绿
npm run build                    JS 381.86 KB (gzip 111.53) / CSS 69.07 KB
verify:tokens 24 · verify:web 52 · verify:visual 60 · verify:ripple 35
verify:switch 17 · verify:i18n 10 · verify:audit 87（失败 0，浏览器套件 477）
真实 pointer + 页面内 rAF 淡化核对 9/9
```

`verify:dropin` 新增 ⑥b 三条防回潮断言：常量必须 8.1/11 真值、不得回退 4.4 Holo、
必须 `DecelerateInterpolator` start→finish 插值、不得出现 `Math.pow(k,.16/.3/.2)`、
不得回灌 `data-edge-layer`、`onAbsorb` 必须用 `Math.floor(clampedV/100)`。

真机 GPU 栅格与 rAF 省电收益仍未实测。


> **第 63 轮更正指针**：本文第五节「MD2 涟漪起始半径差异已核实，本轮未改」
> 是第 62 轮历史结论，保留原貌供追溯。该留口已由第 63 轮按
> `docs/reference/verified-motion/RippleForeground_md2.java` 完成归位，
> 几何闸门由 35 项扩为 57 项。当前状态见 `docs/AUDIT-R63.md`。
