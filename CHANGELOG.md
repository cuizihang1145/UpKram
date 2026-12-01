# 更新日志

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)。版本号由 `package.json` 唯一定义，
`scripts/version.js` 负责把版本打进两个构建文件的版本标记、类型声明与文档示例，
`npm prepack` 会自动校验一致性。

## 1.0.8（2026-12-01）

- **字节级 HTML 逐字对齐**：CommonMark **652/652**、GFM **677/677**，两套官方样例字节级一致率均为 **100.0%**；DOM、增强感知、纯文本保持 100%。补齐 2125 项 HTML5 实体，统一软换行与块级结构换行、代码块 tab/空行、标题边角、列表项尾换行与 href/实体编码等差异。
- **测试集升级到官方现行版**：CommonMark 从 0.30 升到 **0.31.2**（652 例，其中 276 例内容变化），新增 Unicode 符号（P/S 类别）参与强调 flank 判定与 `<!-->` / `<!--->` 等 HTML 注释新规则；GFM 核对为 **0.29-gfm** 且与官网逐字节一致。按官方参考实现的“基础 / 扩展”两套测试上下文用 `gfm-core` / `gfm` 分流复现，源码默认配置不变。
- **规范复现简化**：只传 `preset: 'commonmark' | 'gfm-core' | 'gfm'` 并对输出 `trim()` 后逐字节比较即可复现 100%，不再需要 DOM 归一化或手动传配置项。
- **构建产物压缩**：terser 压缩与变量名混淆（导出名与版本戳保留），三个样式表用 CSSO 压缩；完成 100% 修复后最终体积为 `upkram-all.js` **414,421 字节**、`upkram-ni.js` **305,058 字节**。压缩前后逐字节 / 逐规则比对等价。
- **一键测试与 CI**：新增 `node bench/test.js`（`npm test`，15/15 检查）、`npm run test:quick`、`--only` / `--verbose` / `--report` / `--json`；新增 `bench/fetch-specs.js`，以固定 URL 与 SHA-256 拉取官方测试集，CI 在 `npm test` 前自动执行，解决全新 checkout 缺少 gitignored 规范文件的问题；版本脚本同时同步双版运行时 `VERSION` 字面量与压缩文件里的版本戳。补齐 CI（Node 20/22）、`package-lock.json`、`types/test.ts` 类型校验、CLI `lint` / `--check`。
- **文档重组**：`README.md` 精简为基础信息并同步到 0.31.2 / 100%，详细内容合并到 `docs/manual/` 下 8 个分册；按代码逐条核对修正了 25 处文档矛盾，并更正 GFM 两 preset 原因的表述（是测试上下文不同，不是规范冲突）。构建版本标记改为 `/*!upkram-version="x.y.z"*/`，压缩后仍可定位打戳。
- **验证**：`npm test` 15/15 PASS；差分护栏 1245/1245，能力 28/28、安全 34/34、Issue 回归 31/31、API 27/27，文档 9/9 渲染、63/63 链接有效；`test:types` 与 `version:check` 通过。

## 1.0.7（2026-12-01）

- 新增零依赖 CLI `bin/cli.js`：文件 / stdin 输入、`--preset`、`-s/--standalone`、`--title`、`--css`、`-o`、`-h`、`-v`。
- `VERSION` 改由 `package.json` 经 `scripts/version.js` 生成，打进两个构建、README 示例与 `upkram.d.ts`；新增 `version` / `prepack` 生命周期校验。
- 声明 `engines: node >= 14`。
- 纯 DOM 符合度 100%（CommonMark 652/652、GFM 677/677）：`</pre>` / `</script>` / `</style>` / `</textarea>` 不再打断段落；preset 表格去掉包装层并改用 `align`；任务列表输出真实复选框；围栏 info 按任意空白切分。
- `imgwidget:false` 现在也会过滤 `javascript:` / `data:text/html` 图片协议。
- Lint 新增 `registerLintRule` / `unregisterLintRule` / `listLintRules` 与规则描述。
- 插件系统的 hook / renderer 错误改为由 `pluginErrors()` 收集，渲染继续执行而非中断。

## 1.0.6（2026-11-30）

- preset（`commonmark` / `gfm-core` / `gfm`）输出标准 HTML：无标题 id、无链接 `target/rel`、无懒加载图片壳、无富代码块包装。
- preset 关闭全部非标准语法：容器、行内指令、数学、脚注、mark、subsup、hrtext、callout、deflist（commonmark 另关 strike 与 tasklist）。
- 链接引用定义不再打断列表项 / 引用块 / 多级引用的惰性续行；列表项惰性续行的硬换行以 PUA 标记保留；表格关闭时以 `|` 开头的行惰性续行容器。
- 纯 DOM 符合度 CommonMark 87.3% → 99.8%、GFM 86.4% → 98.5%，可见文本双 100%；增强感知仍为 100% / 100%。回归 22/22、差分 427/427。

## 1.0.5（2026-11-30）

> 注：npm 上的 `1.0.6` 为一次误发且已废弃，版本号永久占用；GitHub Release 的 v1.0.6 为上面列出的正常版本。

- 一键 preset、精确 AST / Token 位置、11 条 Lint 规则、插件 API。
- 补齐 CJS / ESM / `.d.ts` 包结构。
- Font Awesome 子集 CSS 三件套与本地 woff2 字体。
- 双版 JS 单行化。

## 1.0.4（2026-11-30）

- 两版合并语言元数据为单一 `LANG_DATA` 表（103 项）。
- 修复 setext 标题判定、嵌套列表松紧传染、行内嵌套指令游标偏移。
- 引用预扫描只切分一次源行：2 万条定义从 46.8 秒降到约 0.1 秒，10 万条约 0.4 秒。
- 文档补充 `validateSecurity`、`stripContainerChrome`、AST 代码标记；差分护栏扩到 404 例、安全测例 34 项。

## 1.0.3（2026-11-29）

- 安全加固：危险协议与 `data:` URI 过滤、HTML 转义、安全校验。
- 支持嵌套行内指令；新增 `validateSecurity()`。

## 1.0.2（2026-11-29）

- 新增 `parseToAst()` / `tokenizeInline()` API，AST 与 Token 可精确定位。
- 一批差分模糊测试发现的解析器修复与回归护栏。
- 文档补充 AST / Token API 与差分护栏说明；字节级一致率 41.4% / 40.2%。

## 1.0.1（2026-11-29）

- CommonMark / GFM 符合度达到 100%（增强感知口径，652/652 与 677/677）。
- 解析器性能优化（未闭合方括号扫描、引用预扫描等）。

## 1.0.0（2026-11-29）

- 首个完整版本：完整文档、5 张真实渲染效果图、基准测试、解析器修复。
- 87 种容器、128 个渲染器形态、44 种行内指令逐项说明。
- `docs/` 配图与本地化外部依赖；`bench/` 下 CommonMark / GFM / 扩展 / 安全 / 确定性基准。
- MIT 许可。
