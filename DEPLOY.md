# 部署说明（第 41 轮）

- `main`：源码 + 令牌 + 组件 + `docs/`（AUDIT、真源副本、截图）+ `public/`
- `gh-pages`：`VITE_BASE_PATH=/md1-md2-port/ npm run build` 的 `dist/` 全量，
  含 `index.html`、`assets/`、`aosp-material-port.zip`、`.nojekyll`
- Pages：Settings → Pages → Deploy from branch `gh-pages` / `(root)`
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
