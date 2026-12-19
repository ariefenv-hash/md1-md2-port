# 第 65 轮 · 「封个边」落点更正：切角斜边的闭合描边

> **理解偏差如实记录**：第 64 轮收到「咱就说能不能封个边」时，把它做成了
> 演示**容器级外框**（`.md-bound-frame` 等全局规则）。用户随后发来标注截图，
> 红框圈出 06c「单角直切」画布**右上角**、箭头指向切口，并注
> 「抱歉，指的实际上是他」——指的是 `clipPath` 把 `border` 一起裁掉后
> **裸露的那条 45° 斜边**。容器封边与应用展示合并按「全局如此」的要求
> 保留（它们本身解决了散装展示的边界问题），但不再充作该需求的答复。

## 一、真源

| 真源 | 位置 | 结论 |
| :--- | :--- | :--- |
| `button-styles.xml` | `docs/reference/mdc-1.4.0/button-styles.xml:93-94` | `strokeColor` = `@color/mtrl_btn_stroke_color_selector`、`strokeWidth` = `@dimen/mtrl_btn_stroke_size` |
| `button-dimens.xml` | 同目录 `:49` | `mtrl_btn_stroke_size` = **1dp** |
| `CutCornerTreatment.java` | 第 53 轮已归档 `docs/AUDIT-R53.md` | 切角是 `(size,0)`–`(0,size)` 的直线，属于 shape path 的一段 |
| `ShapeAppearanceModel.java` | 同上 `:512-536` | 逐角 `cornerFamily*`，形状由 `MaterialShapeDrawable` 生成 path |

MDC 的 `MaterialShapeDrawable` 描边沿**生成后的整条 shape path**，自然包含切角斜边；
Web 端用 `clip-path` 复刻时 `border` 是矩形盒的边，会被裁掉，斜边因此没有线——
这正是「封边」缺失的机理，不是配色或尺寸问题。

## 二、实现（`src/components/ShowcaseSections.tsx`，drop-in 零改动）

1. 抽出 `cutPoints(corner, size): [number,number][]`，成为 `cutClip()` 与
   描边 SVG 的**唯一真源**；`CUT_W=210 / CUT_H=150` 为画布 border-box 总尺寸
   （原 content 180×120 + padding 14×2 + border 1×2），故视觉尺寸不变。
2. `data-cut-surface` 改为 `position:absolute; inset:0; box-sizing:border-box`，
   **去掉 `border`**，只保留背景与 `clipPath`。
3. 新增兄弟层 `data-cut-stroke` 的 `<svg viewBox="0 0 210 150">` +
   `<polygon points={cutPoints(...)} fill="none" stroke={dividerColor}
   strokeWidth="1" vectorEffect="non-scaling-stroke">`：
   四边与斜边一次闭合，`overflow:visible` 保证外半像素可见，
   `pointer-events:none` 不挡交互。颜色沿用 AOSP `dividerColor`，**不新增色值**。
4. 外层 `data-cut-shape` 为 `position:relative` 的固定尺寸壳，挂 `md-bound`
   参与全局边界口径；`flex:0 0 auto` 不让画布被压扁。

结果：切角从「浅色块被切了一刀、切口无线」变成「一条 1dp 闭合轮廓」，
右上 24dp 时斜边端点 `(186,0)–(210,24)` 正是真源的 45° 直线。

## 三、闸门（`scripts/verify-bound.cjs` 23 → 40 项）

沿用第 64 轮套件名（「封边」语义一致），新增 17 项：

- 四组组合 `topLeft/4`、`topRight/24`、`bottomRight/8`、`bottomLeft/4`，
  每组 4 项：5 点闭合且 SVG `points` 与 `clipPath` 逐值同源、
  斜边差向量 `(±size, ±size)`、`strokeWidth=1` + `non-scaling-stroke` +
  `border=0px`（无双重边框）+ SVG 与画布重合、`viewBox` 为 `0 0 210 150`。
- 切 MD2 + 暗色后描边随 `dividerColor` 由浅色那支换到 `rgba(255,255,255,0.12)`
  一类的暗色值，且页面零外溢。

```
npm run lint                     0 错误
npm run prebuild                 tokens / verify:dropin（21 转发壳、72 import、0 漂移）/ 双归档
npm run build                    JS 383.65 KB (gzip 112.29) / CSS 70.20 KB
verify:bound    40 · verify:ripple 57 · verify:visual 60 · verify:web 52
verify:tokens   24 · verify:responsive 126 · verify:switch 17 · verify:i18n 10
verify:audit    89 / 0 失败 → 十套浏览器 suite 合计 539 项 / 0 失败
```

`README.md`、`docs/中文速览.md`、`docs/AUDIT-R50.md` 按元审计口径追加
「合计 539 项」当前指针，历史计数（415/477/499/522）保留原貌。

## 四、边界与留口

- 06c 的 `boundaryNote`「系统能力演示，不改动任何组件默认皮肤」依然成立：
  描边只作用于**演示画布**这一宿主层元素，不碰任何 `Material*` 组件默认样式。
- `md-cut-stroke` 是对 MDC `MaterialShapeDrawable` 描边行为的**等价复刻**，
  不等于在 Web 端实现了完整 shape drawable（无 `strokeColor` state list、
  无 `ShapeAppearanceModel` 的逐角插值），这一层不冒充 A 层真源。
- 大字体/页面缩放（用户截图为 Android Chrome text autosizing）仍是真机手感
  留口；桌面 CDP 证明的是**斜边几何与描边口径**在 360–1280 CSS 视口、
  两代主题与浅/暗模式下都成立。
