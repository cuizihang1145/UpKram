# 更新日志

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)。版本号由 `package.json` 唯一定义，
`scripts/version.js` 负责把版本打进两个构建文件的版本标记、类型声明与文档示例，
`npm prepack` 会自动校验一致性。

## 1.0.10（2026-12-03）

- **修复 FA 图标方块**：`upkram-all.css` 的 `.fas` 只声明了字体族、漏掉 `font-weight:900`，按文档只引 `all.css` 时 solid 图标会掉到默认 400 字重而渲染成方块（基准报告因同时引了 `fa.css` 才一直正常）。补齐字重后，只引 `upkram-all.css` 一个文件即可正常显示所有内置图标。`upkram-fa.css` 同步修复，避免它外链的 `@font-face` 覆盖内联定义。
- **字体子集化并内联**：原 woff2 是官方完整字形集（solid 1403 / brands 544 个字形），CSS 实际只用 123 个码点；按实际码点裁剪后 solid 158 KB → 9 KB、brands 119 KB → 6.5 KB，未被引用的 regular 字体移除。裁剪字体以 base64 内联进 `all.css` / `fa.css`：`all.css` 175.4 → 196.0 KB、`fa.css` 11.7 → 32.2 KB，但不再需要合计 295 KB 的 `webfonts/` 文件夹，`nofa.css` 保持 163.0 KB 不变。
- **包结构精简**：`package.json` 的 `exports` / `files` 移除 `webfonts/*`，npm 包与 Release 附件不再单独附带 woff2；CSS 已自带字体，无需单独分发。
- **验证**：`npm test` 17/17 PASS，CommonMark 652/652、GFM 677/677 字节 100%，差分 1245/1245；浏览器实测移走 `webfonts/` 文件夹后字体检查为 true、227 个 `fa-*` 类逐字形测宽无缺字，截图确认图标正常显示。

## 1.0.9（2026-12-03）

- **报告口径客观化**：规范符合度主指标为 **HTML 字节一致率**（`trim()` 后逐字节比较），DOM / 增强感知 / 可见文本 / 速度 / 专项 API 实测作参照。综合权重规范 50 / 速度 20 / 语法 12 / 安全 15 / 附加 API 3，逐项判定用同一客观模板，移除主观评语。
- **速度实测入分**：`bench/speed.js` 与 `npm run test:speed` 用官方规范样例确定性拼成 2 / 16 / 64 / 200 KB 四档 × 规范 / 纯文本 / 列表 / 表格 / 代码块 / 链接六种语料，六解析器同机预热后各测 9 轮取中位数（含 min / p95 / 吞吐），结果落盘 `bench/results/speed.json` 并按字节加权吞吐归一化计入综合分。`npm test` 现为 **17/17** 检查；showdown 在长文档上有病态正则回溯，>16KB 文档只测 1 轮以免基准卡死。
- **渲染性能优化（零回归）**：引用定义预扫描加 `]:` 全文短路；HTML 转义与实体解码改为单次正则触发检测；渲染上下文 stamp 由每次全文 FNV 哈希改为惰性计算（哈希只取前 1024 字节 + 长度，确定性不变）；`:::cfg` 语言扫描加 `indexOf` 短路；smartypants、段落行 trim、块首标记、引用定义行、段落反引号与 PUA 后处理均加触发符短路；引用定义预扫描的两次 `split("\n")` 复用入口已切好的行数组；块解析中罗马数字列表正则先用 `.` / `)` 存在性排除绝大多数行（病态嵌套列表示例提速约 2×）。重复代码块的内容片段（`code` / `lang` / `meta` / `marks` 为键）做有界缓存，每次渲染仍重新生成唯一 ID，输出不变。CommonMark / GFM 仍双 100%，差分护栏 1245/1245，一键测试 17/17。
- **块解析结构性提速（双版同步，零回归）**：新增块起始预筛 `__cmFastStart`，按首字符及 setext / deflist 下一行判定直接把纯行内内容送入段落缓冲，跳过十余条块级正则；围栏、容器、数学、脚注、引用定义、引用块、标题、主题分隔、列表等分支全部加首字符守卫，空跑正则不再执行。行内自动链接增加全文 `@` / `:` 预检，无协议/邮箱字符的段落不再逐字符尝试 autolink。`stamp` 改为渲染上下文直接计算，引用定义数量缓存到上下文避免每次 `Object.keys()`。全量 24 单元同机字节加权吞吐归一化：UpKram **0.5031**，markdown-it **0.3845**，前者约 **1.31×**；交替顺序配对测速总计 **1.08×**。CommonMark / GFM 仍 652/652、677/677 字节 100%，差分护栏 1245/1245，`npm test` 17/17。
- **选择题文案与 i18n**：展示模式 `:::mcq+` 的切换按钮文案由「查看答案」改为「**查看已选答案**」，`mcq.togglePlay` 的 10 种语言（中 / 英 / 繁 / 日 / 韩 / 德 / 法 / 西 / 葡 / 俄）译文同步更新。选项除 `*`（正确）/ `-`（错误）外，新增任务列表兼容写法 `- [x]`（正确）/ `- [ ]`（错误），两种写法可混用；示例与文档仍以 `*`/`-` 为主，避免与 `sel:` 的 marker 混淆。同时修正文档里「普通 `:::mcq open:` 有切换按钮」的错误描述——普通 mcq 本就开放作答，切换按钮只在展示模式下存在。
- **行内指令双写法（双版同步）**：`hei` / `key` / `copy` / `center` / `right` / `ruby` 由只认空格式改为**空格式与方括号式都支持、输出相同**（如 `::hei[x]::`、`::copy[文本]::`、`::ruby[漢字](かんじ){pos=under}::`）。`key` 新增别名 `kbd`（`::kbd` / `::kbd[…]` 等价），并支持链式写法 `::key[Ctrl]+[Shift]+[P]::`。
- **块级复制块悬挂说明**：`:::copy 说明文字` 的起始行标题作为左上角悬挂卡片 `.md-copy-note` 显示，纯文字无图标，**不进入 `data-copy`**——复制拿到的仍是纯正文；不写标题时输出与旧版一致。`upkram-all.css` 与 `upkram-nofa.css` 同步样式。
- **代码块语言名保留原书写**：去掉 `.lang-label` 的 `text-transform:uppercase` 与未知语言名的 `toUpperCase()` fallback，已知语言仍显示规范名（如 JavaScript），未匹配的语言按源样显示（如 `fooLang` 不再变 `FOOLANG`）。
- **基准报告展示修正**：抽认卡示例改用手册规定的「正面: / 背面:」字段式语法；「还有更多」区只列 UpKram 方言容器与指令并修正 `!audio` / `::cursor` / `:::scr` 三个写错的方言名；MCQ 示例保留 `*`/`-` 写法，方括号式指令不再误标为「新语法」；移除开场弹窗，交互语法由浏览器端 `mountMarkdown()` 现场挂载，CSS/JS/字体全部外链。
- **文档同步**：`docs/manual/syntax-blocks.md` 修正 6 处「方括号式不认」的过时描述，补充 `kbd` 别名、链式写法、块级复制块悬挂说明与 MCQ 任务列表兼容；`docs/manual/rendering.md` 同步选择题文案。`README.md` 补充 `npm run test:speed` 等速度基准命令说明。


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
