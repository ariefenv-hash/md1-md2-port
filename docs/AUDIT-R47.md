# 第 47 轮 · 全量中文化 + 找回二代 CheckBox / RadioButton 的弹性 AVD 动画

> **第 50 轮全量审计更正**：本轮为代表当时的历史快照。现行口径见 `docs/AUDIT-R50.md` 与 `docs/reference/aosp-11.0.0_r48/COVERAGE.json`。

用户两条指令：

1. **「给他进行全部的更多的中文翻译，也方便国内用户快速了解」**
2. **「CheckBoxRadioButton，这两个组件我记得在二代设计中有新一版比较有张力的动画，你再找找看」**

本轮按「先取证、再动手」执行：先拉真源核对动画，再把页面文案全量中文化，
最后按真值实现动画并全量验证。

---

## 一、「新一版动画」找到了，而且用户记忆准确

### 真源位置

AOSP `android-11.0.0_r48`（`aosp-mirror/platform_frameworks_base` raw 单文件通道 200）：

```
core/res/res/drawable/btn_check_material_anim.xml       animated-selector
core/res/res/drawable/btn_radio_material_anim.xml       animated-selector
core/res/res/anim/btn_checkbox_to_checked_*_animation.xml
core/res/res/anim/btn_checkbox_to_unchecked_*_animation.xml
core/res/res/anim/btn_radio_to_on_mtrl_*_animation.xml
core/res/res/anim/btn_radio_to_off_mtrl_*_animation.xml
core/res/res/interpolator/btn_checkbox_*_interpolator_{0,1}.xml
core/res/res/drawable/btn_checkbox_{checked,unchecked}_mtrl.xml
core/res/res/drawable/btn_radio_{on,off}_mtrl.xml
```

**41 份真源副本已落 `docs/reference/aosp-11.0.0_r48/`**，含 A8.1 对照副本。

### 「新一版」的裁决：不是版本差异，是二代一直都有、项目简化掉了

逐字节对比 `android-8.1.0_r1` 与 `android-11.0.0_r48`：

| 文件 | 结果 |
|---|---|
| `btn_check_material_anim.xml` | **完全一致** |
| `btn_radio_material_anim.xml` | **完全一致** |
| `btn_checkbox_to_checked_icon_null_animation.xml` | **完全一致**（1957 B） |
| `btn_radio_to_on_mtrl_dot_group_animation.xml` | **完全一致**（2610 B） |
| `Widget.Material.CompoundButton.{CheckBox,RadioButton}` | **完全一致**（都只设 background，button 来自基础 theme attr） |

所以 Android 11 的系统开关/勾选控件仍是二代 AOSP 实现，**相对 8.1 零微调**。
用户说的「二代设计中有新一版比较有张力」，指的是这套 `animated-selector` +
`AnimatedVectorDrawable` 动画，相对**项目当前实现**（简化 CSS 形变）而言的。

### 「张力」到底来自哪里（全部有真值）

**RadioButton `off→on`，总 498ms**（`btn_radio_to_on_mtrl_*`）

| 轨道 | 段 1 | 段 2 | 段 3 |
|---|---|---|---|
| 内点 `dot_group` scaleX/Y | `0 → 0` 166ms | `0 → 1.5` **16ms** | `1.5 → 1.0` 316ms |
| 外环 `ring_outer` scaleX/Y | `1 → 0.5` 166ms | `0.5 → 0.9` 16ms | `0.9 → 1.0` 316ms |
| 外环 `strokeWidth` | `2 → 18` 166ms | `18 → 2` 16ms | `2 → 2` 316ms |

插值 `@android:interpolator/fast_out_slow_in` = `cubic-bezier(.4, 0, .2, 1)`。

**RadioButton `on→off`，总 499ms**：内点 `1 → 1.4`(183ms) `→ 0`(16ms) `→ 0`(300ms)；
外环 `1 → .9 → .5 → 1`；笔画 `2 → 18 → 2`。

→ **1.5 倍过冲 + 外环反向收缩 + 笔画瞬时变粗 + 316ms 长尾回弹**，
这就是「更有表现力」的来源。项目之前的 `scale(0)→scale(1)` 200ms 线性淡入，全丢了。

**CheckBox 勾选，总 500ms**（`btn_checkbox_to_checked_*`）

| 轨道 | 真值 |
|---|---|
| `icon_null` scaleX/Y | `0.2 → 0.18` 200ms → `0.2` 300ms（**归一化 1 → .9 → 1 挤压回弹**） |
| `box_outer_merged` | pathData 200 + 300ms；fillAlpha 166ms 保持 0 → 33ms 升到 1 |
| `box_inner_merged` | pathData 166ms；fillAlpha 166ms 保持 1 → 33ms 降到 0 |

**取消勾选 499ms**：`icon_null` 166 + 333ms 呼吸；勾 `check_path_merged` 166ms 收回；
fillAlpha 133ms 保持 1 → 33ms 归零。

自定义插值器 `btn_checkbox_*_interpolator_1.xml`：
`pathData="M 0.0,0.0 c 0.33333333,0.0 0.0,1.0 1.0,1.0"`
→ 三次贝塞尔控制点 `(0.3333, 0)` / `(0, 1)`，即 **`cubic-bezier(.3333, 0, 0, 1)`**。
`interpolator_0` 是线性 `M 0,0 l 1,0 l 0,1`。

### Web 侧实现（如实标注近似）

`src/index.css` 新增 8 组 keyframes，按上面百分比与缓动逐值落地：

- `md-avd-radio-in/out`（内点过冲）、`md-avd-radio-ring-in/out`（外环反向）、
  `md-avd-radio-stroke-in/out`（2→18→2 笔画脉冲）
- `md-avd-check-breathe-in/out`（整体 .9 挤压）、`md-avd-check-in/out`（勾 166ms 描出/收回）

**Web 近似**：AOSP 用 `pathData` morph 让勾从方框里长出来；Web 用等命令数
`d` 形变 + `stroke-dashoffset` 描出。视觉节奏一致，**不是逐像素的 path 插值**，
已在 CSS 注释与组件注释里写明。

**初渲染不播动画**：Android 初始态是静态的。组件用 `interacted` 状态，
首帧挂 `is-init-on/off`，交互后才挂 `is-on/off`。

**两代共用**：真源证明 A8.1 与 A11 一致，所以动画对 MD1 / MD2 同时生效，
颜色仍由分代 accent 驱动。

---

## 二、全量中文化

### 覆盖范围

- **页面**：266 处展示文案替换，含顶栏品牌、分代切换、主题切换、6 个导航项、
  7 个板块标题、全部按钮 / 标签 / 占位符 / 提示 / 状态消息 / 边界说明长文。
- **HTML 元信息**：`<html lang="zh-CN">`、`<title>`、`meta description`、
  `og:title` / `og:description`。
- **移植清单数据**：`src/aosp/tokens.ts` 里 `AOSP_PORT_MANIFEST` 的全部英文描述
  （这些文字会显示在 07 板块）。
- **动态文案**：toast / snackbar 里的 `Menu action: …`、`ActionMode: … items` 等。
- **纯 CSS 示例**：`public/examples/vanilla.html` 的按钮与说明。

### 刻意保留英文的部分（方便对照源码）

AOSP / MDC / MD1 / MD2、`Widget.Material.*`、`colorPrimary` 等 resource 名、
`dp` / `sp` 单位、CSS 属性名（`content-visibility` / `color-mix` / `popover`）、
版本号、文件名、`ALL CAPS` 等技术标识。**只翻给人看的句子，不翻给机器看的标识。**

### 验证脚本同步

中文化会让按英文文本定位的自动化断言失效。本轮给控件加了稳定 data 属性：

```
data-generation-switch="md1|md2"   data-theme-toggle   data-dialog-open
```

四套既有脚本（`verify-responsive` / `verify-tokens` / `verify-web-limits` /
`verify-switch-geometry`）共 **15 处** 文本选择器全部改为 data 属性定位，
`vanilla.html` 的按钮改用 `[data-gen]` / `[data-mode]`。
→ 中文界面下回归仍然全绿，不存在「翻完就测不了」的偷工减料。

---

## 三、验证（真 Chrome 153 + Playwright）

新增两套：

| 脚本 | 项数 | 内容 |
|---|---:|---|
| `verify-avd-motion.cjs` | 29 | 真源数值固化、A8.1/A11 逐字节一致、CSS 时长/过冲、初渲染静态、四态 computed animation-name/duration、reduced-motion 收敛 |
| `verify-i18n.cjs` | 10 | lang / title / meta / 分代与主题按钮、全页可见文本扫描（无连续英文句子）、7 个板块标题、选择控件标签、vanilla 示例 |

**六套合计 258 项 / 0 失败**：

| 套件 | 项数 | 结果 |
|---|---:|---|
| 响应式 / 对比度 / 分代回归 | 126 | 0 失败 |
| 令牌同源 / 零外链 / vanilla | 24 | 0 失败 |
| Web 极限专项 | 52 | 0 失败 |
| 开关几何（第 46 轮） | 17 | 0 失败 |
| 二代弹性 AVD（本轮） | 29 | 0 失败 |
| 全量中文化（本轮） | 10 | 0 失败 |

`tsc --noEmit` EXIT=0；dev 与生产子路径各跑一遍全绿；`pageerror` 0、外链请求 0。

---

## 四、口径说明

1. **MD2 项目用 MDC 1.4.0 口径**（20dp 圆 thumb / 48dp 触摸目标），
   CheckBox / RadioButton 的 AVD 动画真源来自 **AOSP framework 层**，
   两者在 Android 上是同一套 `?attr/listChoiceIndicator*`，不冲突。
2. **外环 strokeWidth 18** 在 Web 的 20×20 viewBox 里会被裁到边界，
   视觉上接近 AOSP vector 的「环瞬间变粗成实心」，属逐值移植后的裁剪差异，
   不是自造参数。
3. 阴影那条 **唯一真边界不撤**（场景级 RenderThread 管线），
   第 43 轮的 SVG 双光源仍是 Web 上限。
4. 本沙盒直连 `github.io` 整域 403（出口策略）；线上以 Pages API `built`
   + gh-pages 部署树逐位核对为准，浏览器真跑在本地 Chrome 完成。
5. 「全部中文」指**面向用户的展示文案**；逐轮技术档案里保留 AOSP 类名、
   文件行号与英文 resource 名，便于回源核对，不做翻译式改写。
