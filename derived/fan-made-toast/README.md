# 二创折角 Toast（归档，不展示、不进源码包）

此处仅归档**星墟 / 航志项目侧的二创信号条样式**，供其他项目做设计参考。
它是把 MDC shape theming 能力二次转化成带轨道刻度的信号条，**不是 MDC 1.4.0 的出厂皮肤，也不是本仓真源**。

- 来源：`frostwaste-md3e` CSS 原注释自证「MDC snackbar tokens.xml…二次转化：不做胶囊，做带轨道刻度的信号条」，
  当前 `frostwaste-md3e-aosp17` 第 15 轮把它做成可切换开关（非默认开启）。
- 宣传片与真源考证链见 `docs/AUDIT-R53.md`：2018「Material makes it possible」形状族四连的第二个是右上角 45° 直切，
  Shrine study 的 `Cut 4dp / 8dp / 24dp;0dp`；MDC Snackbar 默认 4dp 纯圆角、无切角资源。
- 原生能力请到展示页 `#shape-theming`（`CornerFamily.CUT` + `ShapeAppearanceModel` 逐角覆盖）。
- 本目录**不参与展示站构建、不进 `public/aosp-material-port.zip`**（`scripts/build-archive.mjs` 已排除 `derived`），
  仅在仓库 README 中留一句说明；需要时直接取 `cut-toast.css` 作参考。
