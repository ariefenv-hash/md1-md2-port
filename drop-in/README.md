# drop-in · 一次复制，直接调用（MD1 / MD2）

第 51 轮新增的**自包含可移植包**。目标与 M3 Expressive 仓一致：
**新项目里创建一个子目录，把本目录整体复制过去，然后 import 即可**。

```
your-project/
└── src/
    └── drop-in/                 ← 复制整个目录（名字可改）
        ├── index.ts              ← 唯一入口，聚合导出
        ├── aosp/                 ← 令牌 / 主题 / 阴影 / 能力探测 / AVD 路径 / 系统 overscroll 组件真源表
        │   └── tokens.generated.css   ← 与 src/ 由同一生成器同步产出，逐字一致
        ├── components/material/  ← MD1/MD2 组件文件
        ├── icons/                ← 30 枚内联自绘 SVG 图标（零 npm 图标包）
        ├── example.tsx           ← 最小可跑示例
        └── README.md
```

## 三步接入

```bash
# 1. 复制（本目录就是全部，不需要再挑文件）
cp -r drop-in/ your-project/src/drop-in

# 2. 依赖只需 react / react-dom
npm i react react-dom

# 3. 直接用
```

```tsx
import { MaterialThemeProvider, MaterialButton, AOSP_TOKENS } from './drop-in';
import './drop-in/aosp/tokens.generated.css';   // 一次性引入令牌（零 JS 也能用 CSS 变量）
```

`example.tsx` 是一个完整可挂载的演示（主题 + 按钮 + 对话框 + 开关）。

## 随包自检（零依赖）

```bash
node src/drop-in/verify.mjs
```

检查关键文件齐备、全部相对 import 闭合、0 别名 / 0 图标包、
聚合导出目标存在、0 孤岛、CSS 令牌随包（文件/import/导出数按当前包实时输出，
不写死历史快照）；失败退出码 1。
仓库级 `npm run verify:dropin` 额外验 `src/` 转发壳与 CSS 双份一致性。

## 边界（如实说明）

- **单一实现**：`src/aosp/*` 与 `src/components/material/*` 在主仓里已是
  `export * from '../../drop-in/...'` 转发壳，全仓只有 drop-in 内一份实现，
  不存在「改了主仓忘了同步副本」的漂移。
- **CSS 是生成件例外**：`tokens.generated.css` 由 `npm run tokens` 同时写到
  `src/aosp/` 与 `drop-in/aosp/`，两份逐字一致；`npm run verify:dropin` 会强制校验。
  CSS 里全是 `--md-*` 自定义属性，不含组件逻辑。
- **图标**：`icons/` 是自绘简化线性 SVG，**展示层装饰，不是 AOSP 真源资源**；
  第 51 轮起站点装配层（App / ShowcaseSections）也改用同一套内联图标，全仓零 npm 图标包。
- **不打包**：`App.tsx` / `ShowcaseSections.tsx` / `index.css`(Tailwind) 属于站点装配层，
  刻意排除。组件自身只依赖 `react` 与 CSS 变量，不依赖 Tailwind。
- **AOSP 取值口径**：令牌、阴影、高程、AVD 路径全部按
  `android-8.1.0_r1` + MDC 1.4.0 真源逐值移植，详见 `docs/AUDIT.md` §一至§五；
  drop-in 未改任何取值。
