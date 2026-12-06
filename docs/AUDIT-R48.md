# 第 48 轮 · CheckBox「底版变粗成实心 + 对勾从折角生长」

> **第 50 轮全量审计更正**：本轮为代表当时的历史快照。现行口径见 `docs/AUDIT-R50.md` 与 `docs/reference/aosp-11.0.0_r48/COVERAGE.json`。

用户观察：

> 「再找一下复选框，点开的时候貌似也有类似的。底版变粗成实心，上面的对勾从它的折角处生长」

**观察完全准确，而且比上一轮我做的更细。** 第 47 轮我只补了「整体挤压回弹 +
勾笔画从左端点 dashoffset 描出」，把 AOSP 里最关键的两层 morph 漏掉了。
本轮按纪律「提改动时对被改动板块请直接全量核查」，把 CheckBox 板块从真源到浏览器重查一遍。

---

## 一、真源：确实就是用户说的那两层

AOSP `android-11.0.0_r48`（与 `android-8.1.0_r1` **6 份 morph + 2 份 vector 全部逐字节一致**）：

```
drawable/btn_checkbox_unchecked_mtrl.xml
drawable/btn_checkbox_checked_mtrl.xml
anim/btn_checkbox_to_checked_box_outer_merged_animation.xml
anim/btn_checkbox_to_checked_box_inner_merged_animation.xml
anim/btn_checkbox_to_unchecked_box_inner_merged_animation.xml
anim/btn_checkbox_to_unchecked_check_path_merged_animation.xml
interpolator/btn_checkbox_{unchecked,checked}_mtrl_animation_interpolator_{0,1}.xml
```

副本（含 A8.1 对照）当时写「共 **47 份**」。
> **第 50 轮更正**：该数字有误且覆盖不全；现为 A11 31 份 + A8.1 对照 31 份
> = **62 份**（30 一致 / 1 差异），并删去 4 份早期 404 假文件、补入 2 份真实
> interpolator。见 `COVERAGE.json`。

### ① 「底版变粗成实心」= `box_inner_merged` 的内孔收缩

未选中态的 `box_inner_merged` 是**两个反向子路径**：`14×14` 内方框 + 圆角外框，
用非零环绕规则挖空中间 → 显示为空心细框。

勾选动画 `btn_checkbox_to_checked_box_inner_merged_animation.xml`：

```
pathData  166ms（interpolator_1）：内孔 14×14  →  0.05 圆点
fillAlpha 166ms 保持 1 → 33ms 线性 1→0
```

内孔从 14 收缩到 0.05，**视觉上就是边框从细向内变粗、直到填满** —— 正是用户说的「变粗成实心」。
同一时刻 `box_outer_merged.fillAlpha` 走 `166ms 保持 0 → 33ms 0→1`，
两层在 **199ms** 处交接，实心化完成。

### ② 「对勾从它的折角处生长」= `box_outer_merged` 的 pathData morph

勾的路径起点固定在 **`M -2.0,5.00001525879`** —— 这就是勾的**折角**（最低拐点），
在 unchecked / checked 两个 vector 和两条 morph 动画里逐字一致。

| 态 | 两臂长度（真源 pathData） |
|---|---|
| unchecked | `1.4234161377` / `0.00932312011719` / `0.0234069824219` —— 几乎全部收在折角 |
| checked | `-5.0,-5.00001525879` / `3.58590698242,3.586…` / `7.58590698242,-7.586…` / `-9.0,9.000015…` —— 完整对勾 |

时序 `btn_checkbox_to_checked_box_outer_merged_animation.xml`：

```
pathData 段 1  200ms linear：valueFrom == valueTo（勾在折角静止）
pathData 段 2  300ms interpolator_1：从折角向两臂展开
fillAlpha      166ms 保持 0 → 33ms 0→1
```

取消时 `btn_checkbox_to_unchecked_check_path_merged_animation.xml`：
`pathData 166ms` 收回折角，`fillAlpha 133ms 保持 1 → 33ms 1→0`。

### 完整时序表

| 轨道 | unchecked→checked（500ms） | checked→unchecked（499ms） |
|---|---|---|
| `box_inner` 孔 | 166ms 收缩 14→0.05；199ms 淡出 | 166ms 静止；333ms 展开回 14×14；166ms 淡入 |
| `box_outer` 实心 | 166ms 隐藏；199ms 淡入 | 133ms 保持；166ms 淡出 |
| 勾 pathData | 200ms 静止；300ms 从折角展开 | 166ms 收回折角 |
| `icon_null` scale | 200ms .2→.18；300ms →.2 | 166ms .2→.18；333ms →.2 |

插值器（逐字）：

```
interpolator_1: pathData="M 0.0,0.0 c 0.33333333,0.0 0.0,1.0 1.0,1.0"
              → cubic-bezier(.3333, 0, 0, 1)
interpolator_0: pathData="M 0.0,0.0 l 1.0,0.0 l 0.0,1.0"  → linear
```

---

## 二、上一轮漏了什么（如实）

第 47 轮 `MaterialCheckBox` 的实现：

- 底版：`backgroundColor` / `border` 用 `transition-colors duration-150` **直接切换**
  → 没有「孔收缩变粗」过程，也没有 166+33ms 的两层交接
- 勾：单条 `M4 10 L7 13 L14 5`，`stroke-dashoffset` 从 **左端点 `M4 10`** 描出
  → 不是从折角生长，且没有 200ms 静止 + 300ms 展开的分段
- ✅ 只有「整体 .9 挤压回弹」是对的

用户说的「类似的」指的是上一轮 RadioButton 那种分段过冲，而 CheckBox 的
「张力」来自**另一组 morph**：孔收缩 + 折角生长。这两条本轮补回。

---

## 三、Web 侧实现

组件改为三层，与真源三个 morph 轨道一一对应：

```
md-cb-hole  ← box_inner_merged   ：border-width 2px → 9px（18px 方框填满一半）
md-cb-fill  ← box_outer.fillAlpha：opacity 0 → 1
md-cb-arm   ← box_outer.pathData ：两条 path，M 点同为折角 (7.2, 12.6)
              short  M7.2 12.6 L3.4 9      len 5.4
              long   M7.2 12.6 L14.6 4.6   len 11
              dashoffset 从折角起描 → 从折角向两臂生长
```

短臂:长臂 = `5.4 : 11 = 1 : 2.04`，真源 `5 : 10.7 = 1 : 2.14`。

`box-sizing: border-box` 是关键：`border-width` 变到 9px 不能撑大 18px 的元素。

CSS 关键帧百分比按真源毫秒换算（in 用 500ms，out 用 499ms）：

| 关键帧 | 真源 | CSS |
|---|---|---|
| 孔收缩完成 | 166ms | 33.2% |
| 两层交接完成 | 199ms | 39.8% |
| 勾静止结束 | 200ms | 40% |
| 实心层淡出起点 | 133ms | 26.65% |
| 勾收回 / 淡出完成 | 166ms | 33.27% |
| 孔静止结束 | 332ms | 66.53% |

**Web 近似（如实标注）**：AOSP 用**单一 fill path 的反向子路径挖出勾形**，
勾露出的是后面的卡片底色；这里拆成「实心层 + 勾 stroke 层」，以保留 MDC 1.4.0
的 `colorOnPrimary` 勾色语义。几何比例与全部时序逐值对齐，**不是逐像素的 pathData 插值**。

**不再依赖 CSS `d` morph**：勾改用 `stroke-dashoffset`，因此
`[data-css-d-morph="false"]` 的浏览器也能完整播放三层动画（专项已验证）。

---

## 四、板块全量核查（按纪律）

新增 `scripts/verify-checkbox-morph.cjs`，**61 项**，四层：

**A 真源层（当时的 12 项，第 50 轮已扩为全量 31+31 份）**：6 份 morph + 2 份 vector 副本齐全、A8.1↔A11 逐字节一致（12 项）、
折角坐标、unchecked/checked 两臂长度、孔 14→0.05、四组时长、插值器 pathData。

**B CSS 层**：关键帧百分比、border 2→9 / 9→2、40% 静止、33.27% 收回、
`cubic-bezier(.3333,0,0,1)`、500/499ms、`box-sizing`、reduced-motion 显式终态。

**C 浏览器逐帧**：用 `getAnimations().pause() + currentTime` 精确取插值帧，
不受计时抖动影响。

```
in  border-width : 0ms=2px → 100ms=8px → 166ms=9px → … → 500ms=9px
in  勾短臂 offset: 0~200ms=5.4（静止在折角）→ 350ms=0.715 → 500ms=0
```

同时验证：两臂 M 点同为折角、长短臂比例、初渲染静态（按真实 `aria-checked` 判断终态）、
四层 computed animation-name、out 反向逐帧、reduced-motion 收敛。

**D 板块维度**：MD1 / MD2 × 浅色 / 深色四主题勾色可见、disabled 保持静态、
连续快速点击 4 次状态自洽、无 CSS `d` morph 能力时三层动画仍完整。

顺带清掉死选择器 `.is-init-*.md-avd-check`（第 47 轮旧结构遗留，已无对应元素）。

---

## 五、验证与上线

| 套件 | 项数 | 结果 |
|---|---:|---|
| 响应式 / 对比度 / 分代回归 | 126 | 0 失败 |
| 令牌同源 / 零外链 / vanilla | 24 | 0 失败 |
| Web 极限专项 | 52 | 0 失败 |
| 开关几何（第 46 轮） | 17 | 0 失败 |
| 二代弹性 AVD（第 47 轮，本轮同步适配） | 34 | 0 失败 |
| 全量中文化（第 47 轮） | 10 | 0 失败 |
| **复选框 morph（本轮）** | **61** | **0 失败** |
| **合计** | **324** | **0 失败** |

`tsc --noEmit` EXIT=0；dev 与生产子路径各跑一遍全绿，`pageerror` 0、外链请求 0。

---

## 六、口径说明

1. 真源来自 **AOSP framework 层** `?attr/listChoiceIndicatorMultiple`，
   项目 MD2 的尺寸/颜色走 **MDC 1.4.0** 口径（18px 方框 / 48dp 触摸目标 /
   `colorPrimary` / `colorOnPrimary`）。两者在 Android 上是同一套系统控件，
   不冲突；颜色语义未回退到 AOSP 的「勾露出卡片底色」。
2. `border-width 9px` 是「内孔 14×14 → 0.05」在 18px 方框上的 Web 等价：
   孔收缩到 0 时边框正好填满一半宽度。不是自造参数。
3. 阴影那条**唯一真边界不撤**；第 43 轮 SVG 双光源仍是 Web 上限。
4. 本沙盒直连 `github.io` 整域 403（出口策略）；线上以 Pages API `built`
   + gh-pages 部署树逐位核对为准，浏览器真跑在本地 Chrome 完成。
