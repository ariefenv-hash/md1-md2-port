# 第 64 轮 · 全局封边与应用展示合并

> 用户反馈（平板/大字体场景截图，06c 区块）：形状主题演示区无边界地摊开，
> 右侧控件贴边被裁，"能不能封个边"；并希望"部分滑动容器的应用展示可以进行
> 合并，当然全局如此"。本轮按**宿主层全局规则**收口，不改 `drop-in/` 与
> `src/aosp/` 转发壳（44 文件哈希锁、21 转发壳一致性不受影响）。

## 一、诊断（真 Chrome，先取证再动手）

在 360 / 480 / 600 / 768 / 1024 / 1280 六个 CSS 视口下量
`document.documentElement.scrollWidth` 与所有元素右边界：

- 文档级 `scrollWidth === innerWidth`，**没有整页横向溢出**；两张宽表
  （排版比例表 952px、移植清单表 1461px）被各自的 `overflow-x-auto` 卡片封住。
- 真正"没边"的是 **06c / 06d 的散装演示区**：`flex flex-wrap gap-4` 与
  `grid auto-fit minmax(280px,1fr)` 都没有可见边界，在大字体/页面缩放下，
  文字与按钮组相对容器被放大后贴到右缘，视觉上就是"内容没封住、被裁掉"。
- 同类实现散在三处：两张表格各写一次 `overflow-x-auto`，06d 组件链用
  `flex flex-wrap` 换行散装，移植包 `MaterialNavigation` 内部还有一处
  `flex w-full overflow-x-auto`。

结论：需要的不是修某个元素的像素，而是**一套全局的边界口径 + 把散装展示合并**。

## 二、全局规则（`src/index.css`，新增 5 个类 + 1 条兜底）

| 类 | 作用 |
| :--- | :--- |
| `.md-bound` | `min-width:0 / max-width:100% / box-sizing:border-box / overflow-wrap:anywhere`，挂在主内容容器上 |
| `.md-bound-frame` | 1px 边框 + 8px 圆角；边框色用 AOSP 真源 `--md-color-divider-color`，**不新增色值** |
| `.md-scroll-bound` | `overflow-x:auto` + `overscroll-behavior-x:contain` + 细滚动条 + `max-width:100%` |
| `.md-demo-panel` | 统一演示面板：flex-wrap、16px 内边距、边界约束 |
| `.md-demo-actions` | 统一控件行：flex-wrap、8px 间距 |
| `.md-bound :where(.md-scroll-bound, .overflow-x-auto)` | 全局兜底：移植包内部自带的横滑容器也受同一 contain 口径约束 |

## 三、合并与封边落点（`src/components/ShowcaseSections.tsx`）

1. **主内容容器**：`max-w-[1280px] mx-auto px-4 md:px-6 py-8 space-y-12` 加 `md-bound`。
2. **06c 逐角直切**：`data-cut-demo` 容器由 `flex flex-wrap gap-4 items-start` 改为
   `md-demo-panel md-bound-frame`；画布 + 7 个控件同处一个封边面板，
   两组控件（四角 `data-cut-select` 与 `data-cut-size-select` 4/8/24dp）
   合并进**同一个** `md-demo-actions`，不再各占一个换行容器。
3. **06d overscroll**：两栏演示（`data-swipe-demo` / `data-edge-demo`，各
   `flex: 1 1 280px`）与「系统组件」链（`data-system-overscroll-chain`）
   合并进**同一个** `md-demo-panel md-bound-frame`；组件链由 `flex flex-wrap`
   改为 `md-scroll-bound` 内的 `flex-nowrap w-max` 单行横滑，`flexBasis:100%`
   独占面板一行。
4. **两处表格**：`MaterialCard outlined className="overflow-x-auto"` →
   `className="md-scroll-bound"`（卡片自带 outlined 边框，不叠双框）。
   宿主层从此不再散写 `overflow-x-auto`。

`data-*` 属性、按钮文案、交互逻辑、真源 token 全部保留；`drop-in/` 零改动。

## 四、闸门与证据

新增 `scripts/verify-bound.cjs`（`npm run verify:bound`），真 Chrome + Playwright：
4 个视口 × 5 组断言（页面零外溢且主容器锁边 / 2 个面板封边可见不越界 /
3 个横滑容器统一 contain / 宿主层无散写滑动容器 / 控件同区且组件链同面板）
+ 切 MD2 复测 + HTTP/pageerror 共 0 = **23 项**。并入元审计
`BROWSER_SUITES`，`verifyFiles` 与脚本入口一致性检查通过。

```
npm run lint                     0 错误
npm run prebuild                 tokens / verify:dropin（21 转发壳、72 import、0 漂移）/ 双归档
npm run build                    JS 383.14 KB (gzip 112.04) / CSS 70.08 KB
verify:bound    23 · verify:ripple 57 · verify:visual 60 · verify:web 52
verify:tokens   24 · verify:responsive 126 · verify:switch 17 · verify:i18n 10
verify:audit    89 / 0 失败 → 十套浏览器 suite 合计 522 项 / 0 失败
```

`README.md`、`docs/中文速览.md`、`docs/AUDIT-R50.md` 按元审计口径追加
「合计 522 项」当前指针，历史计数（415/477/499）保留原貌。

## 五、边界与留口

- 移植包 `MaterialNavigation.tsx` 内部的 1 处 `overflow-x-auto` 按哈希锁**不动**，
  由全局 `.md-bound :where(...)` 规则统一 contain；闸门显式允许 `<= 1` 处。
- 封边是**宿主层布局口径**，不涉及 AOSP/MDC 组件默认皮肤；06c 的
  `boundaryNote`「不改动任何组件默认皮肤」依然成立。
- 大字体/页面缩放（截图场景）为 Android Chrome 的 text autosizing，
  桌面 CDP 无法逐值复现；本轮证明的是**容器自身边界**在 360–1280 CSS 视口
  与两代主题下都成立，真机缩放手感仍需人眼确认。
