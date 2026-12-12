# 第 51 轮 · MD1 / MD2 drop-in 自包含化（全量核查）

> 用户指令：「把一代、二代设计以及三代设计这两个仓库的 drop-in 工作都做好」。
> 本仓（MD1/MD2）此前只有 `src/index.ts` 聚合入口 + `docs/MIGRATION.md` 三段式迁移
> 说明，**没有 `drop-in/` 目录**，且复制出去仍带 `lucide-react` 与 `vite/client` 依赖。
> 本轮按「只需创建一个子目录、复制文件过去就能直接调用」的标准补齐，
> 并对被改动板块执行 DISCIPLINE 八段链全量核查。

## 一、落地内容

| 项 | 之前 | 之后 |
|---|---|---|
| `drop-in/` | 不存在 | 23 文件自包含包（含零依赖 `verify.mjs`） |
| 图标 | `lucide-react` 外部包（31 枚） | `drop-in/icons/index.tsx` 内联自绘 SVG（30 枚），全仓零图标包 |
| 组件实现 | `src/components/material/*` 12 份 | 单一实现在 `drop-in/components/material/*`，`src/` 收敛为 17 个 `export *` 转发壳 |
| CSS 令牌 | `src/aosp/tokens.generated.css` 单份 | 生成器同时写 `src/` 与 `drop-in/`，逐字一致（生成器链，非第二份实现） |
| 一致性闸门 | 无 | `npm run verify:dropin`，挂在 `prebuild`，失败阻断构建 |
| 浏览器实证 | 无 drop-in 专项 | 27 项 Chrome + Playwright 断言，含裸宿主 |

`drop-in/` 结构：

```
drop-in/
├── index.ts                     ← 18 条聚合导出
├── README.md / example.tsx      ← 三步接入 + 最小可跑示例
├── verify.mjs                   ← 零依赖自检，复制到新项目后直接 node 跑
├── aosp/                        ← 6 文件：tokens / ThemeContext / shadowFilter / webCaps / avdPaths
│   └── tokens.generated.css      ← 与 src/ 同源生成
├── components/material/         ← 12 个 MD1/MD2 组件文件
└── icons/index.tsx              ← 内联图标
```

## 二、为什么把 `src/` 改成转发壳

第 40 / 41 轮 M3 Expressive 仓的教训是「双份漂移」：主仓 `src/` 与 `drop-in/`
各存一份实现，同步时漏改 import 就出 `TS2307`。本轮直接反过来：

- **唯一实现 = `drop-in/`**；
- `src/aosp/*.ts(x)` 与 `src/components/material/*.tsx` 全部改为
  `export * from '../../drop-in/...'` 的薄壳（每个 < 400 B）；
- `App.tsx` / `ShowcaseSections.tsx` / `main.tsx` / `index.ts` 的既有 import 路径零改动，
  线上 bundle 行为不变；
- `verify:dropin` 强制断言 17 个壳都是转发、长度 < 400 B、目标存在。

这样「改了主仓忘了副本」在结构上不可能发生。

## 三、取值口径（零改动）

本轮**未改任何 AOSP 取值**：`AOSP_TOKENS` 4 主题、625 个 CSS 变量声明、
阴影双路 SVG filter、高程曲线、AVD pathData、复选框/开关几何全部原样。
生成器只多写了一个输出路径，`tokens.ts` 源 sha256 仍是
`25cfbae5243e2015`（与 R50 一致）。

唯一实现层变化是**图标**：原 `lucide-react` 是站点装配层的展示装饰，
不是 AOSP 真源资源；换成自绘简化线性 SVG（24×24 / `stroke=currentColor` /
props 兼容 `size` / `strokeWidth` / `className` / `style`）。
`docs/AUDIT.md` §五「唯一真边界」（场景级 RenderThread 双光源阴影）不受影响。

## 四、宿主无关化

| 摩擦点 | 处理 |
|---|---|
| `lucide-react` npm 包 | 删除；站点装配层也改用同一套内联图标，`package.json` 已移除该依赖 |
| `@/` Vite alias | drop-in 内 0 处；全部相对路径 |
| `import.meta.env.BASE_URL` | **MD1 侧未出现**（`src/aosp/webCaps.ts` 用运行时能力探测）；MD3E 侧见其第 42 轮报告 |
| Tailwind | 组件只依赖 `--md-*` CSS 变量；`index.css`(Tailwind) 属站点装配层，不进 drop-in |
| `vite/client` 类型 | drop-in 不需要；裸宿主用无 `types` 的裸 tsconfig 编译通过 |

## 五、验证链（八段）

1. **取值**：无改动，源 sha 不变 ✅
2. **依赖闭合**：`npm run verify:dropin`（仓库级：转发壳 + CSS 双份）+ `node drop-in/verify.mjs`（随包级：65 个相对 import 全解析、0 别名、0 lucide、18 条聚合导出目标存在、0 孤岛）双跑全绿 ✅
3. **单一实现**：17 个转发壳全部断言通过、CSS 双份 sha `7d735ec439430b45` 一致 ✅
4. **类型**：`tsc --noEmit` RC=0 ✅
5. **构建**：`VITE_BASE_PATH=/md1-md2-port/ vite build` RC=0，51 modules、361.16 KB JS / 68.92 KB CSS ✅
6. **裸宿主**：全新项目只复制 `drop-in/`，裸 tsconfig（无 `vite/client` / 无 Tailwind / 无 alias）
   `tsc --noEmit` RC=0、`vite build` RC=0 ✅
7. **浏览器**：Chrome 153 + Playwright，主站 11 项 + 裸宿主 8 项 + MD3E 裸宿主 8 项
   = **27 断言全绿**，含 MD1↔MD2、明暗切换、原生 `<dialog>`、内联图标、
   `withBasePath`、自定义滑块键盘联动；零外链 / 零请求失败 / 零 JS 错误 ✅
8. **归档与部署**：`npm run archive` 随 prebuild 重生成 `public/aosp-material-port.zip`（含
   `drop-in/` 23 文件、R51 报告、两份证据 JSON、3 张截图与两个校验脚本），
   `gh-pages` 全量替换、逐位核验、Pages built 终态回填 ✅

证据：`docs/verify-r51-dropin.json`、`docs/verify-r51-browser.json`、
`docs/screenshots/r51-md1-site.png` / `r51-md1-bare.png` / `r51-md3e-bare.png`。

## 六、如实留口

- **图标是简化自绘**，形态与 lucide 不完全一致，属展示层装饰，不参与任何 AOSP 取值考据；
  主站截图可见 87 个 SVG，视觉未退化但未做逐像素比对。
- **CSS 是生成件例外**：`tokens.generated.css` 有两份物理副本，但由同一生成器同一字符串写出，
  且有闸门强制一致；它不是「第二份实现」。
- **裸宿主未装 Tailwind**：组件布局用 Tailwind 原子类表达，裸宿主编译/渲染通过但
  **不带样式**（截图可见）。README 已把「宿主需提供 Tailwind」列为唯一剩余条件——
  这是有意保留的边界，不是网页端极限。
- **浏览器覆盖**为典型路径 27 断言，未遍历 157 个按钮全部状态。
- `example.tsx` 用 `MaterialDialog` / `MaterialSwitch` / `MaterialButton` 的真实 props 签名，
  不是伪代码；但它是最小演示，不覆盖全部 12 个组件文件。

---

> **轮次互指**：本轮（第 51 轮）为 drop-in 自包含化；随后第 52 轮做涟漪几何与
> Snackbar 边距考证，见 `docs/AUDIT-R52.md`。两轮互不覆盖，改动都落在同一套
> drop-in 真源上。
