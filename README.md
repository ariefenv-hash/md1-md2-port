# AOSP Material Design 1 & 2 · Web Port

忠实移植 **Material Design 1**（AOSP `android-8.1.0_r1` `frameworks/base`）与
**Material Design 2**（`material-components-android 1.4.0`）的主题、令牌与交互组件，
含 MD1/MD2 一键切换与明暗主题。

> **为什么另立仓库**：`md3e-try` 是 Material 3 Expressive / Android 17 的移植研究，
> 设计语言（动态取色、Morph 形状、弹簧动效、Expression 色彩规范）与 MD1/MD2
> 差别过大，混在一个仓库会互相污染真源口径与构建链，故独立成仓、互不引用。

## 运行 / 构建

```bash
npm install                      # 见下方「依赖源」
npm run dev                      # http://localhost:3000
npm run lint                     # tsc --noEmit
npm run build                    # 产物 dist/
VITE_BASE_PATH=/md1-md2-port/ npm run build   # GitHub Pages 子路径
```

**依赖源说明**：本包原始 `package.json` 含未使用的 AI Studio 依赖（`@google/genai`、
`express`、`dotenv`、`motion`），已精简到实际 import 的 6 个运行时依赖。
清华 npm 镜像 `https://mirrors.tuna.tsinghua.edu.cn/npm/` 在本环境返回
**404 / 403**（`@google/genai` 被拦），实测可用通道为腾讯 npm 镜像
`https://mirrors.cloud.tencent.com/npm/`。AOSP 真源主通道为 BFSU
`https://mirrors.bfsu.edu.cn/git/AOSP/<project>.git`（info/refs 200、
`android-8.1.0_r1` tag 确认），本侧单文件副本经 GitHub contents API 落地。
完整网络口径与实测差异见 `DEPLOY.md`。用户侧网络正常时可直接用默认 registry。

## 目录

```
src/aosp/tokens.ts              MD1/MD2 全部令牌 + AOSP_PORT_MANIFEST 审计表
src/components/material/        14 个组件文件（按钮/文本域/导航/选择器…）
src/components/ShowcaseSections.tsx  展示页（含边界披露表）
public/aosp-material-port.zip   当轮源码归档（页面两处下载链接指向它）
docs/AUDIT.md                   第 41 轮「诚实缺陷」全量核查报告
docs/reference/                 抽查用真源副本（AOSP 8.1 / MDC 1.4.0）
docs/screenshots/               Chrome + Playwright 真跑截图
```

## 审计结论摘要（详见 docs/AUDIT.md）

- 原包 4 条 `dom-adaptation`（9-patch / AVD / WindowManager / ListView recycling）
  经 Chrome 153 实测：**全部不是 Web 平台极限**，浏览器原生能力齐备
  （`border-image`、CSS `d` 动画、`<dialog>` top-layer、`content-visibility`），
  已改标为 `scope-cut`（范围裁剪，未接线），不再称作"缺陷"。
- **唯一真边界**：Android RenderThread 双光源阴影，Web 无原生等价；
  原注释声称"exact ambient + key alpha curves"属过度声明，已改为
  "三层 box-shadow 视觉近似、alpha 为经验值"。
- MD2-only 组件与 MD1 OutlinedButton fallback 是**版本边界**，不是缺陷，标注保留。
- 硬缺陷 1 处已修：页面两个「下载源码包」链接原本 404，现 `public/` 提供
  真实 zip 且链接 `BASE_URL` 感知。
- 真源抽查：MD1 四色、MD2 四色、elevation 公式 `(4.5·log1p(dp)+2)/100`、
  MD1 四档字号（112/56/45/14sp）均与 AOSP 8.1 / MDC 1.4.0 逐值一致。

## 网络限制（如实标注）

- `index.html` 的 Google Fonts（Roboto / Roboto Mono）链接在受限网络下可能失败；
  `src/index.css` 已声明 `Roboto → -apple-system → sans-serif` 回退栈，离线排版可用。
- 除此之外组件、令牌、交互全部本地内联，无运行时 CDN 依赖。

## 来源

AOSP `android-8.1.0_r1`（Apache-2.0）、`material-components-android 1.4.0`
（Apache-2.0）。令牌与尺寸逐值转写，未编造；抽查副本见 `docs/reference/`。
