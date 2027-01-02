# 更新日志

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)。版本号由 `package.json` 唯一定义，
`scripts/version.js` 负责把版本打进两个构建文件的版本标记、类型声明与文档示例，
`npm prepack` 会自动校验一致性。

## 1.0.16（2027-01-02）

- **图标字体与宿主隔离**：`upkram-all.css` / `upkram-fa.css` 内嵌图标改用私有字体族 `UpKram FA 6 Free` / `UpKram FA 6 Brands` 与私有码点变量 `--uk-fa`，全局 FA 基础规则降权，引擎内容与浮层单独兜底；宿主页面加载任意版本完整 Font Awesome 时双方图标各自正常显示，不再互相覆盖或缺字，`upkram-nofa.css` 行为不变。
- **智能标点默认关闭**：双版 `smartypants` 默认值改为 `false`，直引号与 `--` / `---` / `...` 默认原样输出，需弯引号时显式传 `smartypants: true`。
- **语法手册重写**：`syntax-basic.md` 与 `syntax-blocks.md` 按「怎么写 → 什么效果 → 注意什么」重写，移除内部函数名、CSS 类名与正则等实现细节，并用真实引擎逐条复核修正 13 处转写偏差；同步清理远古文件数说法与悬空「见下文」指引。
- **块级语法顶格与缩进修复（双版同步）**：
  - 带字分隔线 `--- 文字 ---` / `*** 文字 ***` 顶格可用（此前须留 1–3 空格）。
  - 无前导 `|` 的 GFM 表格（如 `A | B` / `--- | ---`）顶格可用；`Table:` 标题可紧贴表格。
  - 缩写定义 `*[缩写]: 说明` 顶格可用，也可写在引用块、列表或 `:::` 容器里；纯文本段落与 `**缩写词**` 强调均正常替换。
  - 单行块级 `$$…$$`、脚注定义 `[^id]:`、紧贴表格的 `Table:` 标题统一允许 0–3 个前导空格。
- **引用、颜色与进度条修复（双版同步）**：`::ref[fig:4-2]` 等写反的编号区间自动按小到大展开；`::color`、`::badge`、看板列 `color=` 剔除 `;{}<>` 引号反斜杠换行以防 CSS 注入；`pbar` 的 `segments` 忽略非正数段，全无效时整块不显示。
- **文档同步**：`api.md`、`faq.md`、`rendering.md`、`security.md`、`docs/manual/README.md` 同步默认配置、FA 字体隔离、缩进与颜色规则。
- **验证**：`npm test` 17/17 PASS；CommonMark 652/652、GFM 677/677 字节 100%，差分护栏 1245/1245，Issue 回归 47/47（本版新增 8 条常驻断言），文档 9/9 渲染且 66 个链接 0 失效，版本一致性与类型声明通过；手册 67 个示例双版 0 警告、0 未闭合；无头浏览器实测宿主 FA 与引擎图标共存。

## 1.0.15（2026-12-27）

- **柱状图千分位分隔符（双版同步）**：`chartbar` 普通模式与 `stack=yes` 堆叠模式均支持去掉数值中两侧紧邻数字的逗号（`/(\d),(?=\d)/g`），可与货币符号、小数、单位后缀叠加（如 `$1,234,567.5k`、`¥1,200.5万`、`前端=1,200`），并加入常驻回归断言。
- **罗马数字有序列表恢复（双版同步）**：块解析器与渲染器原有罗马列表逻辑被 `__cmFastStart` 段落快速通道截胡，现放行合法罗马标记行；`i.` / `iv)` 输出 `<ol type="i">`、全大写 `III.` 输出 `<ol type="I">`，不写 `start`，同一列表内 `.` 与 `)` 混写合并、大小写切换拆分。
- **引擎修复（双版同步，除非注明）**：
  - `upkram-all.js` 的 `validate()` 补齐 `__warnings:[]` 并对 `ref-missing` / `let-override` 加兜底初始化，消除双版漏报差异。
  - `:::cfg` 的 `gfm` 联动增加自身 `locked` 总闸，`locked: ['gfm']` 不再连带改写 `table` / `tasklist` / `strike` / `autolink`。
  - `upkram-all.js` Node/SSR 加载期间临时借用的 `global.window` / `global.document` / `global.KSMarkdown` 桩对象在导出前按原状恢复，不再污染宿主全局 SSR 环境判断；`initScrollFade` 补齐非浏览器 no-op 与缺省 `document`，与 `ni` 一致。
  - `lintMarkdown()` 的 `trailingSpace` 诊断补齐精确字符偏移（此前 `start/end.offset` 写死为 `0`）。
  - `registerLintRule()` 禁止覆盖内置规则 id（抛 `TypeError`），自定义同名注册改为按存活栈恢复，任意顺序调用 disposer 均不会破坏内置元数据或复活已卸载规则；`upkram.d.ts` 注释同步。
  - `upkram-ni.js` 的 `hl=5-3` 倒序区间补齐交换逻辑，与完整版一致高亮 3–5 行。
- **文档全面按源码校准**：7 个手册文件（`syntax-basic.md`、`syntax-blocks.md`、`api.md`、`rendering.md`、`security.md`、`faq.md`、`getting-started.md`）与源码逐项核对，补齐标题标记字符 `^ ! ~ ? *` 的目录/样式/点击效果、属性块与编号规则、容器开关与闭合栈、聊天 `users/msg/sys` 与部件闭合、行内指令、`date`/`ref`/`use`/`let`、代码围栏 meta 与双版差异、lint 元数据与自定义规则、国际化 `lang` 与 `i18n` 的 `langKey` 分叉、任务列表默认 HTML、`countWords` / `markdownToPlainText` 真实规则等，并修正示例与断锚。
- **验证**：`npm test` 17/17 PASS；CommonMark 652/652、GFM 677/677 字节 100%，差分护栏 1245/1245，Issue 回归 39/39，文档 9/9 渲染且 68 个链接 0 失效，版本一致性与 tsc 类型检查通过；手册 76 个 markdown 示例围栏在双版下 0 警告、0 未闭合。

## 1.0.14（2026-12-16）

- **图片灯箱增强（`upkram-all.js`）**：按 PhotoSwipe 风格重做变换坐标系（`translate3d(tx,ty,0) scale(sc) rotate(rot)`，位移是屏幕像素、不随缩放放大）；滚轮、双击、双指共用按手势位置为锚点的缩放（双指同时可平移），缩放范围 1–6 倍，位移按可视范围钳制并支持回弹。新增连续 ±90° 旋转（左转 −90°、右转 +90°，可连点累计）与一键还原初始。
- **工具栏与快捷键**：工具栏含播放/暂停、放大、缩小、左转、右转、还原初始、全屏（进入后图标由 `fa-expand` 切为 `fa-compress`，退出切回）、下载原图、复制图片地址（成功短暂变对勾）、新标签页打开、缩略图开关；图标统一用内置 Font Awesome 并带 10 语言 `title` / `aria-label`。键盘新增 `Q` / `E` 旋转、`Space` 播放/暂停、`PageUp` / `PageDown` 翻页；`Esc` / `←` / `→` / `Home` / `End` / `+` / `-` / `0` / `F` 保留。
- **缩略图栏与加载态**：缩略图栏支持触摸与滚轮横滑，切换主图时同步高亮并自动滚动居中，可横向滚动时左右边缘带与表格一致的渐隐羽化，工具栏开关可一键隐藏/显示；切图时显示加载指示，加载失败显示错误文案与「重试」按钮（强制重新加载），并预加载相邻两张。
- **无障碍与配置**：打开灯箱时给背景其余节点加 `inert` 并在关闭时恢复；焦点陷阱、关闭后焦点归还触发图片，计数器 `aria-live="polite"`。新增配置项 `lightboxdelay`（自动播放间隔，默认 3000ms）、`lightboxthumbs`（默认 `true`）、`lightboxdownload`（默认 `true`）。
- **样式与字体**：`.lightbox-overlay` 显式加 `box-sizing:border-box`，修复宿主页面没有全局 reset 时内容右偏 32px、窄屏右侧贴边溢出的问题；`≤420px` 工具栏下移居中并随视口收缩；字体子集仅补入 `fa-compress` 字形（95 → 96），仍内嵌在 `upkram-fa.css` / `upkram-all.css`，不引入完整 Font Awesome 文件。
- **聊天隐藏头像/名字**：`:::users` 行与 `:::msg` 头部都支持 `avatar=no|n|yes|y`、`name=no|n|yes|y`（大小写不敏感；用户表为默认值，`msg` 覆盖，未写则继承，同选项以最后一个为准；引号包裹的 token 仍算状态文字）。隐藏头像时不输出 `.chat-avatar` 节点，消息带 `.chat-msg-noavatar` 且内容区 `max-width:100%` 不留空槽；隐藏名字时不输出 `.chat-name`，名字与时间都没有时整个 `.chat-meta` 不输出；引用块跟随隐藏被引用者名字；`data-author`、引用目标、红包 `giver` 等内部身份保留。`upkram-all.js` 与 `upkram-ni.js` 同步。
- **文档**：`docs/manual/syntax-blocks.md`、`docs/manual/rendering.md`、`docs/manual/api.md` 同步以上行为与配置项；新增根目录演示页 `showcase-lightbox.html`、`showcase-chat.html`。
- **验证**：`npm test` 17/17 PASS；CommonMark 652/652、GFM 677/677 字节 100%，差分护栏 1245/1245；灯箱与聊天专项浏览器实测通过。

## 1.0.13（2026-12-06）

- 新增 `hydrateMarkdown(root)`：仅给已有 DOM 绑定交互、不重新渲染，配合服务端 `renderMarkdown()` 实现“SSR 预渲染 + 客户端补交互”；公开 API 28 个。
- 文档澄清 `upkram-ni.js` 不适合 SSR，仅用于 RSS、邮件、搜索快照等纯静态场景。

## 1.0.12（2026-12-05）

- **新增行内填空 `::fill`**：`::fill[标准答案|别名1|别名2]{提示}::` 渲染为行内输入框；回车或点按钮判定，命中任意别名即算正确，答对变绿、答错变红。花括号提示可省略（`::fill[答案]::`），写了则复用 `term` 的 `data-tip` 提示框。
- **小眼睛看答案**：提交后不论对错都出现小眼睛按钮，点击只在提示框里显示标准答案与别名，不覆盖已填内容；按钮静止时零占位，输入框宽度按最长答案自适应。
- **10 语言 i18n**：判定、按钮、答案提示的文案接入全部界面语言，跟随容器的 `data-lang` / `langKey`；无交互版（`upkram-ni.js`）输出静态输入框，不做判定。
- **文档同步**：`docs/manual/syntax-blocks.md` 新增「行内填空」小节；README 与手册索引补上 `::fill`，并把会随语法增减而失效的容器数、行内语法数、词条数等硬编码数字去掉，避免以后加语法要连根改文档。
- **验证**：`npm test` 17/17 PASS，CommonMark 652/652、GFM 677/677 字节 100%，差分 1245/1245。

## 1.0.11（2026-12-04）

- **修复 `[[toc]]`**：此前快守卫会把该行当普通文本跳过，导致块解析里的目录分支不执行、页面只输出字面量；现默认配置与 `toc:true` 均正常生成目录，`toc:false` 仍保留字面量。
- **语法文档按源码校准**：重写行内语法总论，明确 6 类真实形态；修正把可选参数写成必填的描述（`term` 花括号必填，`note` / `style` 可选）；`detail`、`tabs`、`mcq`、`pbar`、`vote`、`timeline`、`:::copy 标题` 补基础写法与完整写法对照；统一术语为「行内语法 / 行内扩展」，修复内链锚点。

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
