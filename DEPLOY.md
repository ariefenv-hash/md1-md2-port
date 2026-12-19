# 部署说明（第 41 轮）

- `main`：源码 + **`drop-in/` 自包含包（唯一实现）** + 令牌 + 转发壳 + `docs/`（AUDIT、真源副本、截图）+ `public/`
- `gh-pages`：`npm run build` 的 `dist/` 全量，
  含 `index.html`、`assets/`、`aosp-material-port.zip`、`.nojekyll`
- **base 口径（第 56 轮根治）**：`vite.config.ts` 默认 `base: './'`，产物引用 `./assets/*`，
  不再依赖构建时 `VITE_BASE_PATH`。此前默认 `'/'` 且某次构建漏设环境变量，
  导致项目站子路径下资源指向域名根 404、页面白屏。环境变量仍保留作绝对路径部署的覆盖入口。

## 第 57 轮性能口径（不改动任何真源取值）

- `drop-in/aosp/shadowFilter.tsx`：滤镜档位由硬编码 0~24 改为从 `AOSP_TOKENS`
  四套 elevation 数值与组件运行时加法组合派生（25→10 档），未登记 dp 改走既有
  CSS 三层曲线回退；首屏 DOM −240 节点、1280×800 逐像素 0 差异。
- `drop-in/components/material/MaterialEdgeGlow.tsx`：宿主的逐帧循环由「挂载即常驻」
  改为 `onPull / onAbsorb / onRelease` 唤醒、`isFinished()` 归真即自停；
  `EdgeGlowEngine` 状态机与 `EDGE_EFFECT_TOKENS` 全部常量零改动。
  实测 idle 3s 的 rAF 申请 181→0，逐帧活跃区间与衰减包络与改动前一致。
- Pages：Settings → Pages → Deploy from branch `gh-pages` / `(root)`
- 第 51 轮起 `prebuild` = `tokens` → `verify:dropin` → `archive`，闸门失败即阻断构建；
- 归档轮纪律：源码改完必须同时重生 `public/aosp-material-port.zip` 并重新构建，
  否则页面两处下载链接会指向旧归档（与 md3e-try 第 37 轮同类问题）。

## 本环境网络口径（实测）

| 通道 | 状态 |
|---|---|
| `mirrors.bfsu.edu.cn/git/AOSP/*.git` | ✅ info/refs 200 / `ls-remote` 确认 8.1 tag；partial clone 本侧 3min 未返回 pack（不强等），单文件改走 API 通道 |
| `mirrors.tuna.tsinghua.edu.cn/git/AOSP/*.git` | ⚠️ 本侧 403（用户侧实测 200，环境差异） |
| `mirrors.ustc.edu.cn/aosp/*.git` | ⚠️ 本侧 403（用户侧实测 200，环境差异） |
| `mirrors.cloud.tencent.com/npm/` | ✅ metadata 200，作 npm registry |
| `mirrors.tuna.tsinghua.edu.cn/npm/` | ❌ 404 / 403（`@google/genai` 被拦） |
| `android.googlesource.com` / `cs.android.com` / `dl.google.com` / `maven.google.com` | ❌ 403 policy_default_denied |
| GitHub `aosp-mirror` | ⚠️ 停更在 2025-11-12，无 A17 tag；MD1 8.1 可按需取单文件 |


## 镜像与通道（本环境实测，2026-12-05）

```
# AOSP / A17 真源主通道 · BFSU（info/refs 200，支持 --filter=blob:none partial clone）
https://mirrors.bfsu.edu.cn/git/AOSP/<project>.git
https://mirrors.bfsu.edu.cn/git/AOSP/platform/manifest.git
https://mirrors.bfsu.edu.cn/git/AOSP/platform/frameworks/base.git

# 备选
https://mirrors.tuna.tsinghua.edu.cn/git/AOSP/<project>.git
https://mirrors.ustc.edu.cn/aosp/<project>.git

# npm（腾讯源；根路径 404 正常，包 metadata 200）
https://mirrors.cloud.tencent.com/npm/

# 被挡
android.googlesource.com / cs.android.com / dl.google.com / maven.google.com → 403
GitHub aosp-mirror 停更在 2025-11-12，无 android-17 tag
git:// 9418 假通
```

本轮已移除 `esbuild` 显式依赖（原 `^0.25` 与 Vite 8 冲突导致 `ERESOLVE`）；
干净安装请用腾讯源：`npm install --registry=https://mirrors.cloud.tencent.com/npm/`。


## 第 45 轮部署补充

- `prebuild` 自动执行 `npm run tokens`，`public/` 下会多出 `tokens.css`、
  `tokens.json`、`tokens.manifest.json`、`examples/vanilla.html`；它们会一并进 `dist/`。
- 线上新增三个可直接访问的入口：
  `/md1-md2-port/tokens.css`、`/md1-md2-port/tokens.json`、
  `/md1-md2-port/examples/vanilla.html`。
- **零外链**：`index.html` 已移除 Google Fonts，离线 / 内网 / `file://` 均无外部请求。
- 部署后用 `npm run verify:responsive -- http://127.0.0.1:5301/md1-md2-port/` 等命令
  可对生产产物复跑三套验证（脚本支持 URL 参数）。
