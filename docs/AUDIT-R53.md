# 第 53 轮 · 「Material makes it possible」宣传片截图实证（MD2 形状主题 / 折角 Toast 溯源）

> 用户 2026-12-13 指令：「喏，宣传片截图」「把这个考证也写入一代二代设计的求证文档」。
> 本轮只做取证归档与求证文档补入，**零 AOSP 取值改动、零组件代码改动**，
> 浏览器套件 477 项口径不变，元审计实测 87 项 / 0 失败；§五唯一真边界不撤。
> 证据落 `docs/screenshots/r53-reel-*.jpeg` 与 `docs/screenshots/r53-reel-cuts.png`，
> 主求证文档 `docs/AUDIT.md` 第 53 轮章节。原图均为 1958×1440 JPEG。

---


## 一、逐张对应

| 截图 | 画面 | 与形状体系的对应 |
|---|---|---|
| `01-文章页-左上折角标签.jpeg` | 羊驼文章页，左上白色返回标签（← 与花体 logo），**右下角 45° 直切** | 单角 `CornerFamily.CUT`；角位在 bottom-right |
| `02-形状主题拼贴.jpeg` | 黄色底大拼贴：玫红**左侧单曲边**菜单按钮、FEATURED 蓝条带投影、Photography 粉色斜纹切块、Fashion、An Introduction to the Landscape 红条、Step 1 深卡 | 形状主题可定制的混剪；玫红按钮是**曲边 edge treatment**，不是 straight cut，别和直切角混为一类 |
| `03-宣传片标题与Shrine商品页.jpeg` | 播放器标题「谷歌 Material Design 2.0 宣传片"Material makes it possible"」00:21/01:15；画面为 **Shrine** 的 Small Planters 商品页（$36 / LMBRJK / MORE DETAILS 折叠 / 粉色 ADD TO CART 胶囊） | 坐实宣传片名与 Shrine 应用展示；Shrine 正是 I/O 2018 Material Theming 的官方 study |
| `04-色板与单切角卡片.jpeg` | 左侧色板 `#F2A9A5 / #FCB8AB / #FFDBCF / #FEEAE6 / #FFFBFA` + 灰阶，圆形勾选；右侧网格纸上的白卡**左上角单切角**，右下角另有粉色圆角凸起 | Shrine 官方 study 原文「The backdrop has an asymmetrical shape, as it has a **single cut corner**」，`Cut 24dp;0dp`；色值与官方 Shrine Pink 体系同源 |
| `05-形状族四连演示.jpeg` | 浅灰底四连形状：① 灰色右上大圆角方块 ② **右上角 45° 直切矩形** ③ 顶部两角大圆角白卡 ④ 纯直角白卡 | 形状族动画帧；② 与老版 Toast 的 `polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)` **同构且同角位** |

放大对照见 `宣传片切角实证放大图.png`。

## 二、与真源的闭合

- **MDC 1.4.0 `CutCornerTreatment.java`**（GitHub `1.4.0` tag 真源，本轮复核）：
  KDoc「cuts or clips the original corner of a shape with a **straight line**」，新角在 `(size, 0)` 与 `(0, size)` 之间连直线 —— ①③④ 的 45° 斜边与老版 CSS 的 `(100%-12px,0)→(100%,12px)` 是同一几何。
- **`ShapeAppearanceModel.java:512-536`**：`cornerFamily` 默认 `ROUNDED`，另有 `cornerFamilyTopLeft/TopRight/BottomRight/BottomLeft` 逐角覆盖；`Builder.setTopRightCorner(CornerFamily.CUT, size)` 即「其余圆角 + 单角直切」的官方能力。形状族四连就是这套 API 的视觉化。
- **Shrine 官方 study**：Small components `Cut 4dp`（Extended FAB）、Medium `Cut 8dp`（Menus）、Large `Cut 24dp;0dp`（Backdrop 单切角）、Contained buttons「**Angled corners**」；与 ①③④ 完全对得上。
- **MDC 1.4.0 snackbar 默认仍是纯圆角**：本地参考集 `mtrl_snackbar_background_corner_radius = 4dp`、`design_snackbar_background_color = #323232`，没有任何切角资源。

## 三、对上一轮结论的精确修正

1. 撤销「宣传片无逐帧实证」留口 —— 现有 5 张截图，其中 `05` 的形状族第二个是最强证据。
2. 上一轮把 MD2 那一支概括为「Shrine 单切角」不够精确：宣传片同时演示了 **straight cut**（①③④）与 **curved cut / 自定义 edge**（②），老版 Toast 属于前者。
3. 折角**不是 Snackbar 的默认皮肤**，而是 Material Theming 的 shape theming 能力被项目「二次转化」成信号条；`frostwaste-md3e` 的 CSS 原注释已自证：「MDC snackbar tokens.xml…**二次转化：不做胶囊，做带轨道刻度的信号条**」。
4. 仍未变的诚实缺口：老版注释写 `elevation=level3`，但同文件 `--m3e-elev-3: none`，该投影未生效；当前 `frostwaste-md3e-aosp17` 的折角由第 15 轮设置开关提供，不是默认开启。

## 四、可直接贴给另一条上下文的结论

> 2018 Google I/O 发布 Material Theming（MD2），宣传片「Material makes it possible」中直接演示了形状族四连：圆角 / **右上角 45° 直切** / 双圆角 / 直角，并在 Shrine 应用与色板演示里展示「单切角 backdrop」（`Cut 24dp;0dp`）、8dp 切角菜单、4dp 切角 FAB、Angled corners 按钮。真源对应 MDC 1.4.0 `CutCornerTreatment`（`(size,0)`–`(0,size)` 直线）与 `ShapeAppearanceModel` 的逐角 `cornerFamily*`。MDC Snackbar 默认只有 4dp 圆角、无切角，因此「圆角 + 单角折角」是 shape theming 的品牌化用法，不是组件出厂样式。老版航志 Toast 的 12px 右上角 `clip-path` 与宣传片形状族第二个同构同角位。

## 五、落盘清单

`docs/screenshots/r53-reel-01.jpeg` ~ `r53-reel-05.jpeg`（5 张原图，均为 1958×1440 JPEG）
+ `docs/screenshots/r53-reel-cuts.png`（放大对照）+ 本文
+ `docs/AUDIT.md` 第 53 轮章节；本地另有自包含展示页 `折角Toast与MD2溯源.html`（非仓库文件，已内嵌放大图）。

---

## 六、对 `docs/AUDIT.md` 历史结论的修正登记

| 位置 | 原结论 | 本轮修正 |
|---|---|---|
| 折角 Toast 溯源（对话取证，未入仓） | 「宣传片逐帧文字记录里没有折角的明确记载」 | 由 `r53-reel-05` 形状族四连实证撤销 |
| 同上 | 把 MD2 那一支概括为「Shrine 单切角」 | 精确拆为 straight cut 与 curved cut 两类 |
| `docs/AUDIT.md` §8.3 / §8.8 | Snackbar 为原生 `<dialog>` / `popover` 与 4dp 圆角 | 不变；再次确认 MDC 1.4.0 无 snackbar 切角资源 |
| 第 50 轮「62 份 / 30 份一致」 | 真源副本口径 | 不变，本轮未新增 AOSP 副本 |

## 七、验证与留口

- 展示页 `折角Toast与MD2溯源.html`（本地自包含）真 Chrome 复核：Toast `clip-path` 原式、
  内嵌放大图 `naturalWidth 1520`、零溢出、零 pageerror。
- 本仓库 `npm run verify:audit` 实测 **87 项 / 0 失败**（新增文档与截图不进入「文档存在」白名单；
  第 52 轮记录的 84 项为当时口径，线上证据文件增至 15 份使断言数增长，非新增失败）；
  生产产物 bundle 未变，gh-pages 不需要重新部署。
- **如实留口**：截图来自视频播放器画面（含播放器 UI 与黑边），是宣传片**画面实证**，
  不是逐帧时间码记录；Shrine 官方 study 的文字描述与 MDC 1.4.0 真源为旁证链条。
  宣传片中同时出现的 FEATURED 蓝条投影、红条编号卡等属形状主题混剪，
  未在本轮逐项回源，不冒充已考证项。

**本轮随 `main` 推送；`gh-pages` 产物不变（纯文档与证据落盘）。**
