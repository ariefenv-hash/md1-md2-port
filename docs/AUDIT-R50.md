# 第 50 轮 · 全量审计与忽略项补齐

用户要求：

> 「全量进行审计，有忽略的话把它补齐」

本轮不新增视觉特性，而是把前几轮**累积下来的未核实说法、残缺真源、过时文案、
验证盲区**逐项翻出来核对并补齐。结论：**共发现 5 类 16 项忽略，已全部处理**；
八套浏览器验证从 398 项扩到 **415 项 / 0 失败**，另新增元审计套件。

---

## 一、真源层：副本残缺 + 一个从未被发现的实质差异

### 1.1 4 份「404: Not Found」被当成真源存着

早期按「每个 `*_animation.xml` 都有配套 `_interpolator_0.xml`」的猜测拼路径，
把 4 个不存在的资源存成了 14 字节的 404 页面：

```
btn_checkbox_to_checked_box_inner_merged_animation_interpolator_0.xml
btn_checkbox_to_checked_box_outer_merged_animation_interpolator_0.xml
btn_checkbox_to_checked_icon_null_animation_interpolator_0.xml
btn_radio_to_on_mtrl_dot_group_animation_interpolator_0.xml
```

查 AOSP `res/interpolator/` 实际只有 6 个相关文件，真实命名是
`btn_checkbox_{checked,unchecked}_mtrl_animation_interpolator_{0,1}.xml`
与 `btn_radio_to_{on,off}_mtrl_animation_interpolator_0.xml`。

**已处理**：删除 4 份假文件；补入缺失的 2 份真实 interpolator（A11 + A8.1 各一份）。

### 1.2 A8.1 对照只覆盖了 12/33 份

此前各轮报告反复写「A8.1 与 A11 逐字节一致」，但只对当时用到的 8～12 份做过比对，
其余 21 份从未拉对照。**已处理**：按 GitHub 目录映射逐份补拉，
并把 `res/color/switch_track_material.xml`（本地为区分同名 drawable 存作
`.color.xml`）单独补齐。

当前 `docs/reference/aosp-11.0.0_r48/`：

| 项 | 数量 |
|---|---:|
| A11 真源副本 | **31** |
| A8.1 对照副本 | **31** |
| 逐字节一致 | **30** |
| 实质差异 | **1** |
| 404 假文件 / 空文件 / 缺对照 / 孤立对照 | **0** |

清单：`COVERAGE.md`（人读）+ `COVERAGE.json`（机器读），
由 `npm run verify:audit` 复跑断言。

### 1.3 唯一差异：`switch_track_material.xml`（重要口径更正）

| | A8.1 | A11 |
|---|---|---|
| `res/drawable/switch_track_material.xml` | `<selector>` 颜色状态表 | `<layer-list>` shape drawable：`14dp` 高 / `7dp` 圆角 / `4dp` 内缩 |
| `res/color/switch_track_material.xml` | 颜色表 | 颜色表（**逐字节一致**） |

也就是说，第 46 轮项目采用的轨道几何**只在 A11 才明确写出**。
此前 README / 中文速览 / 各轮报告里「AOSP 8.1 与 Android 11 的开关 / 勾选控件
几何与动画资源逐字节一致」属于**过度概括**。

**已更正为**：

> 31 份中 30 份逐字节一致；勾选 / 单选的全部 vector 与动画资源一致（故
> CheckBox / RadioButton 两代共用同一套 framework 实现）；唯一差异是开关轨道
> drawable，项目按 A11 几何实现。

该差异与第 49 轮的形状结论无关（形状来自 `btn_checkbox_*` / `btn_radio_*`，
两组全部一致）。README、中文速览、AUDIT.md、AUDIT-R49 §六.1 均已同步。

### 1.4 报告里的「47 份副本」是错的

R48 报告与 README 写「共 47 份副本」——当时实际 45 份（33 + 12），
且 47 其实是 MDC 参考的份数。**已更正**为当前 62 份（31 + 31），
并加第 50 轮审计指针；R47 的「41 份」、AUDIT.md 的「41 份落盘」
标注为当时快照。

---

## 二、文案层：过时技术描述有 3 处，其中 1 处用户可见

| 位置 | 问题 | 处理 |
|---|---|---|
| `src/index.css` ① 注释 | 还写「勾从中心展开（trimPathEnd 0→1）」「M + 3×L」 | 改为第 49 轮真源口径（M+c+Z fill path、反向子路径挖空） |
| `src/aosp/tokens.ts:896` notes | 同上，且由 `ShowcaseSections.tsx` **直接渲染到页面** | 改为第 49 轮口径，并如实标注开关轨道两代差异 |
| `docs/AUDIT.md` 8.2 表格 | 第 42 轮 `trimPathEnd` / `r` 渐进增强表格 | 标注「历史记录，已被第 49 轮取代」，保留原表 |

同时给 `AUDIT-R47.md` / `AUDIT-R48.md` 开头加「第 50 轮全量审计更正」指针，
R48 的「Web 近似 / onPrimary 白勾 / 拆层」结论标注已被 R49 取代。
历史报告正文保留原貌（它们是当时的记录），不做静默改写。

`stroke-dashoffset` 在 CSS 里仍存在，但那是
`progress_indeterminate_anim_medium_material` 的圆环进度动画，
属正当用法，元审计单独断言它带注释且未被误删。

---

## 三、验证覆盖层：第 49 轮只测了静态终态

### 3.1 视觉专项补齐 15 项（45 → 60）

新增 `verify-visual-parity.cjs` 的 E 节，用
`getAnimations().pause() + currentTime` 冻结中间帧后截图：

- **E1 CheckBox 中间帧像素**
  - `t=100`：内部前景占比 `0.204 → 1.000`，挖空背景像素 `0`
    → 证明「底版先变粗成实心，勾尚未出现」（真源 166ms 孔收缩 + 199ms 交接）
  - `t=260`：挖空像素 `0`，终态 `18`，空心态 `156`
    → 勾仍在从折角生长
  - 说明：`interpolator_1 = cubic-bezier(.3333,0,0,1)` 前段极快，
    `t=350` 时勾已展开约 87%，不适合当「中间态」证据，故取 260ms。
- **E2 RadioButton 脉冲**：`t=166` 前景像素 `310` vs 静态 `227`。
  中心被环色填满 —— `stroke 18` + `ring scale .5` 时外半径 13.5、
  内半径 −4.5，**环变成实心圆盘**，这是 AOSP 真源行为，不是内点提前出现。
- **E3 Switch 轨道**：发现项目 MD1 / MD2 分支不同，必须分别核查。
  - MD2 = MDC 固定胶囊 `40×14`（A11 layer-list 的 14dp + 4dp 内缩），无 AVD path
  - MD1 = AOSP animated-vector，attribute `d` 方角↔胶囊不同、computed `d` 为 `path()`
- **E4 disabled**：tint 灰化、动画 `none`、控件仍可见。

### 3.2 复选框专项补齐 2 项（85 → 87）

补 `t=133` 断言：真源取消方向 `fillAlpha` 有 `133ms 保持段 + 33ms 淡变`，
此前只测了 `t=0 / 80 / 166`，保持段从未验证。

### 3.3 新增元审计套件 `verify-audit.cjs`（静态，零浏览器）

把「审计」本身变成可复跑的断言，覆盖 11 组：

真源副本与两代差异 / MDC 47 份 / 脚本入口 ↔ 文件 / 证据 JSON 的 url 与 0 失败 /
过时技术词 / pathData 常量（`gen-avd-paths.py --check` 交叉校验） /
CSS 死选择器与 reduced-motion / 无 d-morph 回退的 d 终态一致性 /
组件 SVG 结构 / dist↔public 逐字节一致 / 无外链 / 文档数字 / 明文凭据泄露。

---

## 四、证据与命名层

`docs/verify-*.json` **按套件命名**，文件名里的轮次号表示首次引入轮次，
内容始终为最近一次**生产子路径**运行结果。例如
`verify-r48-checkbox.json` 现装 87 项（第 49/50 轮脚本），不是 R48 的 61 项。
此前这个约定没有写明，容易被误读成错配 —— 已在 `COVERAGE.md` 明确。

`verify-r42.json` / `verify-r43.json` 是早期无 `checks` 数组的历史格式，
保留原貌、不计入合计；`verify-r44.json` 的 url 仍是 dev 5300，标注为历史。

---

## 五、全量核查结果

| 套件 | 项数 | 本轮变化 |
|---|---:|---|
| 响应式 / 对比度 / 分代回归 | 126 | 未变 |
| 令牌同源 / 零外链 / vanilla | 24 | 未变 |
| Web 极限专项 | 52 | 未变 |
| 开关几何 | 17 | 未变 |
| 二代弹性 AVD | 39 | 未变 |
| 全量中文化 | 10 | 未变 |
| 复选框真源 path 逐帧 | **87** | +2（133ms 分段） |
| 像素级视觉对齐 | **60** | +15（中间帧 / 脉冲 / Switch / disabled） |
| **八套浏览器合计** | **415** | **0 失败** |
| 全量元审计 `verify:audit` | **83** | 新增（静态，零浏览器） |

八套浏览器合计 415 项 / 0 失败。

`python3 scripts/gen-avd-paths.py --check` 与真源一致；
`tsc --noEmit` EXIT=0；**生产子路径**（`127.0.0.1:5301/md1-md2-port/`）
跑完全绿，pageerror 0、外链请求 0。线上产物以 Pages API `built`
+ gh-pages 部署树逐位核对为准。

---

## 六、口径说明

1. **形状逐像素对齐的结论不变**：CheckBox / RadioButton 的全部 vector 与
   动画资源两代一致，第 49 轮的原始 pathData + CSS `d` morph 结论不受
   `switch_track_material.xml` 差异影响。
2. **真边界不撤**：Web 不存在场景级 RenderThread 双光源管线（阴影），
   第 43 轮 SVG 双光源仍是 Web 上限。
3. **MD1 / MD2 分支差异如实记录**：只有 MD1 有 AOSP AVD 轨道方角↔胶囊形变，
   MD2 是 MDC 固定胶囊；此前未单独核查，本轮补上。
4. 历史轮次报告保留当时结论，仅加更正指针；当前口径以本轮
   `COVERAGE.md` 与 `AUDIT-R50.md` 为准。
5. 本沙盒直连 `github.io` 整域 403（出口策略），浏览器真跑在本地 Chrome 完成。

> **第 52 轮更正指针**：九套浏览器合计 477 项 / 0 失败，元审计 84 项。
> 本表「415 / 83」是第 50 轮历史口径，保留原貌供追溯；当前计数以
> `npm run verify:audit` 输出与 `docs/verify-r52-ripple.json` 为准。
> 新增专项：涟漪几何与 Snackbar 边距，见 `docs/AUDIT-R52.md`。

> **第 63 轮更正指针**：九套浏览器合计 499 项 / 0 失败，元审计 87 项。
> 上面「477 项」是第 52/62 轮历史口径，保留原貌供追溯；当前计数以
> `npm run verify:audit` 输出与 `docs/verify-r52-ripple.json` 为准。

> **第 64 轮更正指针**：十套浏览器合计 522 项 / 0 失败，元审计 89 项。
> 上面「477 项」及第 63 轮指针的 499 项均为历史口径，保留原貌供追溯；
> 当前计数以 `npm run verify:audit` 输出与 `docs/verify-r64-bound.json` 为准。

> **第 65 轮更正指针**：十套浏览器合计 539 项 / 0 失败，元审计 89 项。
> 第 63/64 轮指针的 499 / 522 项均为历史口径，保留原貌供追溯；
> 当前计数以 `npm run verify:audit` 输出与 `docs/verify-r64-bound.json` 为准。
