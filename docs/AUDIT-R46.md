# 第 46 轮 · MD2 Switch 打开态「没到最右侧」· 以 Android 11 真源为准

用户给了两张对照图：

- **项目当前状态**（紫色，1056×741）：Active 深紫 thumb 右缘 444，track 右缘 474，差 **30px**；Inactive 白 thumb 贴左、灰 track 在右。
- **Android 11 系统**（133×233，放大 6× 后判读）：Active 蓝 thumb 右缘 85，浅蓝 track 右缘 87，差 **2px**（贴边）；Inactive 白 thumb 贴左、灰 track 在右。

用户口径：**"系统更新即使 11 仍然使用二代设计，但可能会有部分微调，一切皆以源码为准"**。
本轮先拉真源核对"微调在哪"，再决定改什么，不凭图猜。

---

## 一、真源拉取（本侧通道实测）

GitHub `aosp-mirror/platform_frameworks_base` 的 raw 单文件通道 200，
tag `android-11.0.0_r48` 与 `android-8.1.0_r1` 均可用；
BFSU `git ls-remote` 也能列出 `android-11.0.0_r*`（r5/r7/r8/r9…）。
被挡的仍是 `android.googlesource.com` / `cs.android.com` / `dl.google.com` 全路径。

落盘 `docs/reference/aosp-11.0.0_r48/`：

| 文件 | 用途 |
|---|---|
| `Switch.java` | `getThumbScrollRange()` / `getThumbOffset()` / `draw()` / `onMeasure()` |
| `switch_track_material.xml` | track 几何 |
| `switch_track_material.color.xml` | track 状态色表 |
| `switch_thumb_material_anim.xml` | thumb AVD（同时存 8.1 版供 diff） |
| `Widget.Material.CompoundButton.Switch.txt` | 样式指向 |

## 二、"部分微调"的裁决：几何上**没有**微调

逐字节对比 AOSP 8.1 与 Android 11：

| 项 | 结果 |
|---|---|
| `switch_track_material.color.xml` | **完全一致** |
| `switch_thumb_material_anim.xml` | **完全一致**（均 7741 B） |
| `Widget.Material.CompoundButton.Switch` | **完全一致**（track / thumb / background / showText 五项相同） |
| `Switch.java: getThumbScrollRange()` | **完全一致**（8.1 L1315-1332 ↔ 11 L1425-1442） |
| `Switch.java: getThumbOffset()` | **完全一致** |
| `Switch.java: onMeasure()` 的 `switchWidth = max(mSwitchMinWidth, 2·mThumbWidth + paddingL + paddingR)` | **完全一致** |
| `Switch.java: draw()` 的 `thumbInitialLeft += padding.left` | **完全一致** |
| `Switch.java` 整体 | 183 行差异，全部是 `PorterDuff.Mode→BlendMode`、`UnsupportedAppUsage`、`getButtonStateDescription()`、`@InspectableProperty`、`mUseFallbackLineSpacing` 等**非几何**改动 |

**结论**：Android 11 的系统开关确实仍是二代 AOSP `Switch`（不是 MDC `SwitchMaterial`），
但相对 8.1 **外观几何零微调**。所以「打开态应到最右侧」不是版本差异，
是两代共同的源码语义。用户猜测的"微调"落在 tint BlendMode / 无障碍 / 内建属性，
不影响行程、尺寸与配色。

## 三、源码给出的行程真值

```
switch_track_material.xml:18-25
  <item android:start="4dp" android:end="4dp"
        android:gravity="center_vertical|fill_horizontal">
    <shape><corners radius="7dp"/><size height="14dp"/></shape>
  → track 可见范围 x = 4dp .. (switchWidth - 4dp)

Switch.java:1425-1442   range = switchWidth - thumbWidth - padL - padR - insets
Switch.java:1415-1423   thumbOffset = thumbPosition(0..1) × range
Switch.java:1270-1303   draw(): thumbInitialLeft += trackPadding.left(4dp)
                        thumbRight = thumbInitialLeft + thumbWidth
⇒ checked(1): thumbRight = switchRight - 4dp == track 可见右缘
  unchecked(0): thumbLeft = switchLeft + 4dp == track 可见左缘
```

`range` 里扣掉的 `padL+padR = 8dp`，在 `draw()` 里被 `+= padding.left` 补回 4dp，
净扣 4dp 正好等于 track 的 `end` inset —— **源码层面 thumb 右缘与轨道右缘严格对齐**。

映射到 Web（项目 MDC 1.4.0 口径：控件 48dp、thumb 20dp、track 14dp、inset 4dp、halo 36dp）：

| 态 | halo translateX | thumb 可见 x | 与轨道 |
|---|---|---|---|
| 关闭 | `4 - (36-20)/2 = -4` | `4 .. 24` | 左缘贴 `4` ✅ |
| 打开 | `48 - 4 - 20 - 8 = 16` | `24 .. 44` | 右缘贴 `44` ✅ |
| **旧实现（写死 12）** | `12` | `20 .. 40` | **比轨道右缘少 4px** ❌ |

紫色实测反推：track 299px ↔ 40dp ⇒ 7.475 px/dp；30px 差 ÷ 7.475 = **4.01dp**，
与源码推导的 4px 缺口精确吻合。Android 11 图差 2px 是 thumb 阴影/抗锯齿，不是行程。

## 四、根因与改动

**根因**：第 44 轮把两代 Switch 分离时，行程 `translateX(12px)` 仍两代共用。
`12` 只对 44dp 的 MD1 控件成立（`44-32`）；MD2 用 48dp 触摸目标，应为 `16`。
不是样式审美问题，是**把源码里的 `getThumbScrollRange()` 写死成了常量**。

**改动**（`src/components/material/MaterialSelectionControls.tsx`，1 处）：

```ts
transform: checked
  ? `translateX(${controlW - 4 - tokens.dimens.switchThumbDiameterDp - 8}px)`
  : `translateX(${4 - (36 - tokens.dimens.switchThumbDiameterDp) / 2}px)`
```

- 用 `controlW` / `switchThumbDiameterDp` / track inset / halo 内边距推导，不再写常量；
- MD1 结果仍为 `12`（行为不变，无回归），MD2 变为 `16`；
- 关闭态两代同为 `-4`，本来就正确；
- 加 `data-thumb-halo` / `data-thumb-travel` 供自动化量真实像素；
- 注释全部换成 A11 源码文件与行号，不再写"按 MDC 语义"这类无出处表述。

**没有动**的东西（避免扩大范围）：track 14dp / radius 7dp / inset 4dp、thumb 20dp、
MD2 4dp 高程（`mtrl_switch_thumb_elevation`）、checked track `accent@0.38`、
checked thumb `accent`、unchecked `#F1F1F1` thumb + 灰 track、MD1 AVD 轨道形变。
这些与两版真源 / 项目既定 MDC 口径一致，不属于本问题。

## 五、验证（真 Chrome 153，量 `getBoundingClientRect` 而非读 style）

新增 `scripts/verify-switch-geometry.cjs`，对两代 × 开/关/往返共 **17 项**：

```
MD2 打开态实测
  switch  l=1058.33 r=1106.33 (48×48)
  track   l=1062.33 r=1102.33 (40×14)   ← inset 4dp
  halo    translateX(16)
  thumb   l=1082.33 r=1102.33 (20×20)
  ⇒ track.r - thumb.r = 0.00   ✅ 右缘贴合
  ⇒ 关闭态 thumb.l - track.l = 0.00   ✅ 左缘贴合
  ⇒ 往返后仍 0.00                    ✅ 无累积漂移
```

| 套件 | 项数 | 结果 |
|---|---:|---|
| 开关几何专项（新） | 17 | 0 失败 |
| 响应式 / 对比度 / 分代回归 | 126 | 0 失败 |
| 令牌同源 / 零外链 / vanilla | 24 | 0 失败 |
| Web 极限专项 | 52 | 0 失败 |
| **合计** | **219** | **0 失败** |

`tsc --noEmit` EXIT=0；生产子路径构建后三套 + 几何专项再跑一遍同样全绿。

## 六、口径说明（不粉饰）

1. **项目 MD2 用的是 MDC 1.4.0 `SwitchMaterial` 口径**（固定胶囊轨道 + 20dp 圆 thumb +
   48dp 触摸目标 + 4dp thumb 高程），而用户给的 Android 11 截图是 **AOSP 系统 `Switch`**
   （9-patch thumb drawable，mdpi 实测 29×29 px，含透明阴影边，视觉圆约 20dp）。
   两者外观同源但资源实现不同；本轮修的是**共同的行程语义**，不是把 MD2 换成 AOSP 资源。
2. AOSP track 色表 `checked = ?attr/colorControlActivated`（无显式 alpha），
   项目用 `accent@0.38`；这是 MDC 的状态层口径，属于项目既定设计，本轮不改、也不冒充真源逐值。
3. AOSP 控件宽按 `2·thumbIntrinsicWidth + 8` 推导为 66dp（thumb 9-patch 29dp），
   项目 MD2 用 48dp 是 MDC 的触摸目标口径；差异已记录，不影响"贴右缘"这一结论。
4. `github.io` 本沙盒整域 403（出口策略，根域与 `md3e-try` 同样），
   线上以 Pages API `built` + gh-pages 树逐位核对为准，浏览器真跑在本地 Chrome 完成。
