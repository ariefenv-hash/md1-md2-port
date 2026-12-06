# 第 49 轮 · 视觉逐像素对齐（实现方案绕道，形状不再近似）

用户口径：

> 「接下来尝试进一步的详细对齐，由于取舍方面可以选择在实现方案上绕道行走，但是追求视觉方面上尽可能的一致」

前几轮我在报告里反复标注「Web 近似 / 不是逐像素的 pathData 插值」：
勾用等宽 `stroke` 描边、内孔用 `border-width` 近似、实心化拆成三层 div、
RadioButton 的 `strokeWidth 18` 被说成「Web 的裁切差异」。本轮**把这些全部撤掉**。

---

## 一、关键发现：AOSP 的 pathData 本来就能直接搬

逐条解析真源的命令序列：

```
unchecked box_outer_merged  McccccccccZMccccccZ   (773 B)
checked   check_path_merged McccccccccZMccccccZ   (729 B)
unchecked box_inner_merged  MlclclclcZMcccccccccZ (504 B)
checked   box_inner_merged  MlclclclcZMcccccccccZ (600 B)
```

**每一组 from/to 的命令类型与数量完全一致** —— AOSP 本来就是为
`AnimatedVectorDrawable` 的 `pathData` 插值设计的。四条 morph 动画逐条校验：
命令串一致、数值个数一致（94 / 90）、且确有形状变化。

所以不需要任何近似：**把原始 pathData 直接放进 CSS `d: path()`，Chrome 就能逐像素插值**。
这就是用户说的「绕道」——实现方式完全换成 Web 的 CSS 属性动画，但形状来自真源。

## 二、绕道方案

### ① 构建期烘焙 group transform（避开 transform-origin 歧义）

AOSP 的嵌套 group：

```
icon_null  translate(24,24) scale(.2)
  ├ check       scale(7.5)   → box_outer_merged / check_path_merged
  └ box_dilate  scale(7.5)   → box_inner_merged
```

净变换 = `scale 1.5 + translate 24`（viewport 48×48）。
若照搬嵌套 `<g>`，CSS `transform` 与 SVG `transform` attribute 会互相覆盖，
`transform-origin` 的坐标系也容易出现浏览器差异。

**绕道**：在 `scripts/gen-avd-paths.py` 里把仿射变换烘焙进 pathData
（绝对点 `p' = 1.5p + 24`，相对向量 `v' = 1.5v`）。仿射变换保持形状，
命令串一字不变 → morph 仍可插值。SVG 里只剩 `<g>` + 两条 `<path>`，
`transform-box: view-box; transform-origin: 24px 24px` 语义明确。

RadioButton 同理：`translate(16,16)` 烘焙成 `M 16,7 …` / `M 16,11 …`（viewport 32×32）。

### ② 两条真源 fill path，不再拆层

AOSP 的两个 path 都是「圆角外框 + 反向子路径」，默认 `fill-rule: nonzero`：

| 态 | 可见 path | 视觉效果 |
|---|---|---|
| unchecked | `box_inner_merged`（14×14 内孔 + 外框） | 灰色空心细框 |
| checked | `check_path_merged`（外框 + 勾形反向子路径） | 实心框里**挖出勾** |

`fillAlpha` 由 CSS `opacity` 承接，两层在 199ms 交接。

**显著视觉变化（如实标注）**：勾不再是 `colorOnPrimary` 白勾，而是**挖空露出控件后面的表面色**。
浅色模式下是白勾（与常见 MDC 观感一致），深色模式下是深勾 —— 这是 AOSP
`control_checkable_material` tint + fill path 的真实行为。MDC 1.4.0 的
`Widget.MaterialComponents.CompoundButton.CheckBox` 只设 `useMaterialThemeColors`
与 `minTouchTargetSize`，button drawable 仍继承 AppCompat/framework，不额外画白勾。

### ③ 多属性拆成独立 animation（绕开 CSS 时序限制）

CSS 单个 `@keyframes` 的 `animation-timing-function` 是**逐段生效**的。
若把 `d` 与 `opacity` 写在同一组关键帧里，`opacity` 的 33.2% / 39.8% 中间帧
会把 `d` 的插值区间切成多段，缓动与真源偏离。

**绕道**：每条属性各自一个 animation，复合声明：

```css
.md-cb-shape.is-on {
  animation: md-cb-shape-d-in 500ms both, md-cb-shape-op-in 500ms both;
}
```

`d` 的关键帧只有 0% / 40% / 100%，能完整使用真源的
`cubic-bezier(.3333,0,0,1)`；`opacity` 的关键帧只有 33.2% / 39.8%，用线性。
四条 path × 两个方向 = 8 个独立动画，时序与 AOSP 逐毫秒对应。

### ④ 尺寸修正：36px → 32px（AOSP 32dp drawable 真值）

上一版把 SVG 设成 36×36，方框渲染成 20.25px；本轮按
`drawable 32dp / viewport 48` 改成 **32×32**：

```
外框 path 范围 [-9,9] ×1.5 → 27 viewport 单位
27 × (32/48) = 18px  ✓  AOSP 方框 18dp / MDC 18dp，与原项目口径一致
```

像素实测 bbox 从 `20×21px` 回到 **`18×18px`**。边框 2px、圆角 2px 也全部对上。

RadioButton SVG 32×32、环外径 20px、内点直径 10px —— 本来就是真值，保持不变。

### ⑤ 撤销「strokeWidth 18 是 Web 裁切偏差」的说法

AOSP `btn_radio_on_mtrl.xml` 的 viewport 是 32×32，环半径 9、中心 (16,16)；
`strokeWidth 18` 时外半径达 18 > 16，**AOSP 自己也会被裁到 viewport 边界**。
按 32 viewport 原样搬运后，Web 的裁切行为与 AOSP 一致，不再是偏差。

### ⑥ 能力回退

CSS `d` morph 缺失时（Firefox / Safari 部分版本），形状直接落静态终态，
`opacity` / `transform` / `stroke-width` 三段动画照常播放 ——
沿用项目一贯的「功能不减少，只少形状渐变」口径。RadioButton 完全不用 `d`，不受影响。

---

## 三、真值对照（本轮全部按毫秒落地）

| 轨道 | unchecked→checked（500ms） | checked→unchecked（499ms） |
|---|---|---|
| `shape.d` | 200ms linear 静止（from==to）→ 300ms 从折角展开 | 166ms 收回折角 |
| `shape.α` | 166ms 保持 0 → 33ms 0→1 | 133ms 保持 1 → 33ms 1→0 |
| `hole.d` | 166ms 内孔 14×14→0.05 | 166ms linear 静止 → 333ms 展开回 14×14 |
| `hole.α` | 166ms 保持 1 → 33ms 1→0 | 133ms 保持 0 → 33ms 0→1 |
| `icon_null` | 200ms 1→.9 → 300ms →1 | 166ms 1→.9 → 333ms →1 |
| Radio dot | 0 →1.5(16ms)→1.0(316ms)，166ms 静止 | 1→1.4→0 |
| Radio ring | 1→.5→.9→1；stroke 2→18→2 | 1→.9→.5→1；stroke 2→18→2 |

插值器：`interpolator_1` = `pathData "M 0,0 c .33333333,0 0,1 1,1"`
→ `cubic-bezier(.3333,0,0,1)`；`interpolator_0` = 线性；
`fast_out_slow_in` = `cubic-bezier(.4,0,.2,1)`。

---

## 四、逐帧证据（真 Chrome，`getAnimations().currentTime` 精确取值）

```
shape d 变化最大位： 0ms=21.035  200ms=21.035  350ms=30.877  500ms=32.379
                    （200ms 前静止在折角，之后单调展开到真源终值）
hole  d 首值：       0ms=13.5,13.5  100ms=23.2249,23.1554
                    166ms=24,23.925  500ms=24,23.925
                    （166ms 内孔从 14×14 收缩到 0.05 后保持）
Radio off→on：      t=166 stroke=18px ring=scale(.5) dot=scale(0)
                    t=182 stroke=2px  ring=scale(.9) dot=scale(1.5)
                    t=498 stroke=2px  ring=scale(1)  dot=scale(1)
```

**像素级视觉对齐**（截图 → 浏览器内 Canvas 解码 → 像素分类）：

```
md2/light 勾选态   bbox 18×18px   内部前景占比 87.8%   挖空背景像素 24
```

四主题下逐项验证：方框 / 环的 bbox 尺寸、实心 vs 空心的内部像素占比、
**勾挖空确实露出表面色**、前景色 == `vector tint`、内点选中可见 / 未选中为空。

---

## 五、按纪律全量核查被改动板块

| 套件 | 项数 | 本轮变化 |
|---|---:|---|
| 响应式 / 对比度 / 分代回归 | 126 | 未变 |
| 令牌同源 / 零外链 / vanilla | 24 | 未变 |
| Web 极限专项 | 52 | 未变 |
| 开关几何（第 46 轮） | 17 | 未变 |
| 二代弹性 AVD（第 47 轮） | 39 | 重写为复合 animation 断言 |
| 全量中文化（第 47 轮） | 10 | 未变 |
| 复选框真源 path 逐帧（第 48 轮） | 85 | **重写**：命令串一致性、CSS↔TS 常量逐字比对、8 条 morph 逐帧插值、四主题 / disabled / 连点 / 能力回退 / reduced-motion |
| **像素级视觉对齐（本轮新增）** | **45** | 四主题 × 几何 / 实心空心 / 挖空 / tint / 环与内点 |
| **合计** | **398** | **0 失败** |

`python3 scripts/gen-avd-paths.py --check` 与真源一致（10 条 path）；
`tsc --noEmit` EXIT=0；dev 与生产子路径各跑一遍全绿，pageerror 0、外链 0。

---

## 六、口径说明

1. **形状来自 AOSP framework 层**（`?attr/listChoiceIndicator*`），
   MD1 / MD2 共用 —— 勾选 / 单选的全部 vector 与动画资源经全量比对
   A8.1↔A11 逐字节一致（第 50 轮：31 份中 30 份一致，唯一差异是开关轨道
   `switch_track_material.xml`，与 CheckBox / RadioButton 形状无关）。
   尺寸与触摸目标仍是项目 MDC 1.4.0 口径（18px 方框 / 48dp halo），
   恰好与 AOSP 的 18dp 方框一致，无需改。
2. **勾色**：AOSP 是 fill path 反向子路径挖空、露出表面色；
   不是 `colorOnPrimary`。浅色白勾、深色深勾，已如实标注。
3. **不是逐像素的 AVD 复刻**这一说法本轮撤销：形状是逐像素的
   （原始 pathData + CSS `d` 插值）；仍有的差异只有
   drawable 之外的主题色与触摸目标口径，属于项目既定设计。
4. 阴影那条**唯一真边界不撤**（场景级 RenderThread 双光源管线）。
5. 本沙盒直连 `github.io` 整域 403（出口策略）；线上以 Pages API `built`
   + gh-pages 部署树逐位核对为准，浏览器真跑在本地 Chrome 完成。
