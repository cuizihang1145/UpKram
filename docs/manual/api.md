# API、配置与内部实现

> [README](../../README.md) · [手册索引](README.md)

## API

### `VERSION`

```js
import { VERSION } from 'upkram';   // '1.0.14'
window.KSMarkdown.VERSION;          // '1.0.14'
```

引擎版本号，与 `package.json` 的 `version` 保持一致。CJS 导出、ESM 命名导出、浏览器全局 `window.KSMarkdown` 以及 `upkram.d.ts` 的 `export const VERSION: string` 里都能取到；两版构建同值。

版本号只在 `package.json` 里维护一处。单文件构建必须能独立分发（别人直接 `<script>` 引用时读不到 `package.json`），所以构建里的 `VERSION` 由 `scripts/version.js` 从 `package.json` 打进文件，不手写、也不会漂移：

```bash
npm run version:check   # 校验构建/文档与 package.json 是否一致，漂移则退出码 1
npm run version:sync    # 按 package.json 重新打戳
npm version patch       # 走 version 生命周期钩子，自动 sync 并 stage
```

`npm pack` / `npm publish` 前会经 `prepack` 再校验一次，不一致直接失败；`bench/extra.js` 的回归断言复用同一个 `check()`，改漏一处测试就红。`bin/cli.js` 和三个 `.mjs` 包装不含版本字面量，一律从 API 读。

### `renderMarkdown(markdown, userConfig?)`

返回 HTML 字符串。

```js
renderMarkdown('# Hello\n\n**bold**')
// => <h1 id="hello">Hello</h1>\n<p><strong>bold</strong></p>
```

行为要点：

1. `markdown` 为空、`null`、`undefined` 时返回 `''`。
1. `\r\n` 与 `\r` 统一为 `\n`。
1. 文档**开头**的 `---…---` 块会被删除，它不是元数据来源（元数据只认 `:::meta`）。结束行允许是文件最后一行、没有尾随换行，详见 [Front matter](./syntax-basic.md)。
1. 先预扫描链接引用定义，再解析块级，再渲染内联。
1. 脚注定义在渲染结束后统一追加到 `<div class="footnotes">`。
1. 输出 HTML 里连续 3 个以上换行会被压成 2 个（纯字符串整理，不影响 `.md-blank-line` 占位的高度）。

### `renderMarkdownWithMeta(markdown, userConfig?)`

返回 `{ html, meta }`。`meta` 来自 `:::meta` 容器。

```js
const { html, meta } = renderMarkdownWithMeta(`
:::meta
title: 文档标题
author: 作者
:::

# 正文
`);

// meta => { title: '文档标题', author: '作者' }
```

实现细节：渲染前把模块级变量 `__lastMeta` 置空，渲染后在 `try/finally` 里取出并恢复旧值。因此它**可以嵌套调用**，但并发渲染同一进程时不要依赖这个变量（Node 单线程同步渲染下安全）。

### `parseToAst(markdown, userConfig?)`

返回与 `renderMarkdown()` 同一条解析链产出的只读 AST，根节点是 `{ type: 'root', children: [...] }`。

```js
const ast = parseToAst('# Hi\n\n**bold** [x](/u)');
// ast.children[0] => { type: 'heading', depth: 1, id: 'hi', children: [{ type: 'text', value: 'Hi' }] }
```

节点带 `type` 与对应属性（例如 `heading.depth` / `heading.id`、`link.href` / `link.title` / `link.autolink`），`children` 是子节点数组；`:::` 容器、行内扩展等 UpKram 语法也会出现在树里。每个节点还带一个 `position: { start, end }`，其中 `start` / `end` 都是 `{ line, column, offset }`（行号与列号从 1 起、offset 从 0 起）；区间覆盖完整语法标记（标题含 `#`、强调含 `**`、引用含 `>`、围栏代码块含首尾围栏），`root` 从 `1:1 / offset 0` 到文末，可直接用于编辑器选区与 Source Map。整棵树递归冻结，不能修改；解析异常时返回带 `error.message` 的空 `root`，不抛出。

```js
parseToAst('# Hi').children[0].position
// => { start: { line: 1, column: 3, offset: 2 }, end: { line: 1, column: 5, offset: 4 } }
```

### `tokenizeInline(text, userConfig?, options?)`

只做行内解析，输入是**行内级原文**（不含块级结构），返回递归冻结的节点数组。第三个参数目前支持 `{ noAbbr: true }`，用于跳过缩写替换。

```js
tokenizeInline('a **b** [c](/d)')
// => [{ type: 'text', value: 'a ' }, { type: 'strong', children: [...] }, ...]
```

两个 API 在两版中导出一致，配置语义与 `renderMarkdown()` 相同（键名大小写不敏感）。AST 反映的是 UpKram 当前实现，包含扩展节点；它不是 CommonMark 官方 AST 规范，也没有承诺跨版本字段稳定，适合分析、lint 与自定义渲染，不建议当作长期序列化格式。

### `validate(markdown, userConfig?)`

解析并渲染一遍，返回去重后的警告数组，不返回 HTML。

```js
validate(':::tip\n未闭合');
// => [{ type: 'unclosed', line: 1, container: 'tip' }]
```

| 类型                  | 触发条件                                    | 附带字段                       |
| ------------------- | --------------------------------------- | -------------------------- |
| `unclosed`          | 容器没有闭合，且未使用 `~` 静默修饰符                   | `line`、`container`         |
| `meta-in-container` | `:::meta` 出现在其他容器内部                     | —                          |
| `let-override`      | 同一个 `:::let` 块内重复定义变量                   | `key`                      |
| `macro-depth`       | 宏展开深度达到 8 层                             | `name`                     |
| `when-empty`        | `:::when` / `:::if` 没有有效条件              | —                          |
| `ruby-pos-invalid`  | `::ruby` 的 `pos` 既不是 `under` 也不是 `over` | `value`                    |
| `ref-missing`       | 图/表/公式引用找不到目标                           | `kind`、`key`               |
| `dl-hash-invalid`   | 校验和不是十六进制                               | `algo`、`value`             |
| `dl-hash-length`    | 校验和长度与算法不匹配                             | `algo`、`expected`、`actual` |
| `ref-invalid-list`  | `::ref` 使用了逗号列表（如 `fig:1,3`），语法原样输出      | `kind`、`key`               |
| `qr-sensitive-url`  | `::qr` 的 URL 含 token / api_key 等敏感参数         | `value`                    |
| `locked`            | 文章内 `:::cfg` 试图修改宿主锁定的键                 | `key`                      |
| `parse-error`       | 解析或渲染抛异常                                | `message`                  |

去重键是 `type + key/kind/value/container`，所以同一个未闭合类型出现多次只报一条（不同 `container` 会分别保留）。

### `validateSecurity(markdown, userConfig?)`

结构校验之外的安全检查。它强制以 `html:false` 解析并渲染一遍，再遍历 AST 找出不安全的 `href` / `src` 与隐私风险；不返回 HTML，也不修改传入配置。

```js
validateSecurity('<javascript:alert(1)>')
// => [{ type: 'unsafe-url', attribute: 'href', value: 'javascript:alert(1)' }]
validateSecurity('::qr[https://x.com/?token=abc]::')
// => [{ type: 'qr-sensitive-url', value: 'https://x.com/?token=abc' }]
```

| 类型                | 触发条件                                  | 附带字段                  |
| ----------------- | ------------------------------------- | --------------------- |
| `unsafe-url`      | `href` / `url` / `verify` / `src` 命中协议黑名单；图片 `src` 走 `__cmSafeImgSrc`：`http(s)` / `ftp(s)` / 相对路径，以及 `data:image/png\|jpe?g\|gif\|webp\|avif\|bmp`；`data:text/*` 与 SVG 数据 URI 一律判定不安全 | `attribute`、`value` |
| `qr-sensitive-url`| `::qr` 的 URL 含 `token` / `api_key` / `secret` 等敏感参数 | `value` |
| `parse-error`     | 解析或渲染抛异常                            | `message`             |

注意：这是**保守检查**，不是消毒器；它不会告诉你原始 HTML 是否安全（读取时强制 `html:false`），也不能替代 CSP 与专业消毒器。

### `lintMarkdown(markdown, userConfig?, options?)`

写作质量与可访问性检查，返回带源码位置的诊断数组（按行号排序）。

```js
lintMarkdown('# T\n\n![](noalt.png)\n\n[link](https://x.com)\n\n#### Jump')
// => [{ rule: 'imageAlt', severity: 'warning', message: '图片缺少 alt 文本', position: {...} }, ...]
```

内置规则见 `lintRules`：

| 规则                     | 默认级别    | 触发条件                    |
| ---------------------- | ------- | ----------------------- |
| `headingOrder`         | `warning` | 标题层级跳跃（h1 → h3）        |
| `duplicateHeadingId`   | `error` | 两个标题生成相同 id            |
| `duplicateHeadingText` | `warning` | 两个标题文本相同（id 会自动去重，此项检查原文） |
| `imageAlt`             | `warning` | 图片没有 alt 文本             |
| `externalLinkRel`      | `warning` | 外链缺 `rel="noopener"`      |
| `emptyLinkText`        | `warning` | 链接文本为空                  |
| `brokenReference`      | `error` | 引用链接 `[x][ref]` 缺少对应定义 |
| `duplicateDefinition`  | `warning` | 重复的引用定义 `[ref]:`        |
| `emptyHeading`         | `warning` | 空标题                      |
| `inlineHtml`           | `info`  | 出现原始 HTML               |
| `trailingSpace`        | `info`  | 行尾有多余空格                |

`options` 支持 `{ rules: ['imageAlt', ...] }`（只跑指定规则）与 `{ severity: { imageAlt: 'error' } }`（覆盖级别）。CLI 用法：`upkram lint file.md [--rules r1,r2] [--json] [--quiet]`，或 `upkram file.md --check`（渲染同时检查，诊断写 stderr）。两者都在有 `error` 级诊断时退出 1，可直接用于 pre-commit；这条路径直接调用 `lintMarkdown()`，不依赖 `bench/`，装包用户也能用。仓库内的 `bench/lint.js` 仍保留，供基准测试使用，但**不随 npm 包分发**。

#### 规则元数据

`listLintRules()` 返回全部规则（内置 + 自定义），每条含 `id`、`severity`、`message`、`description`（触发条件与修复建议）、`fixable`、`custom`：

```js
const rules = listLintRules();
rules.imageAlt.description; // "图片缺少 alt，屏幕阅读器无法描述内容；建议补 ![描述](src)。"
```

`lintRules` 是兼容旧代码的快照对象，结构与 `listLintRules()` 相同但不含运行时注册的规则。

#### 自定义规则

```js
const dispose = registerLintRule(
  'noTodo',
  { severity: 'info', message: 'TODO 标记：{text}', description: '避免遗留 TODO', fixable: false },
  (ast, source, report) => {
    const re = /TODO/g;
    let m;
    while ((m = re.exec(source))) {
      report(
        { start: { line: 1, column: m.index + 1, offset: m.index },
          end:   { line: 1, column: m.index + 5, offset: m.index + 4 } },
        { text: 'TODO' }            // 填充 message 里的 {text} 占位符
      );
    }
  }
);

lintMarkdown('a\n\nTODO x', {}, { rules: ['noTodo'] });
// => [{ rule: 'noTodo', severity: 'info', message: 'TODO 标记：TODO', position: {...} }]

dispose(); // 或 unregisterLintRule('noTodo')，返回该规则是否存在
```

- `report(position, data?, extra?)`：`position` 传 `null` 表示整篇级诊断；`data` 填充 message 占位符；`extra` 合并进诊断对象。
- 自定义规则抛错不会中断 lint：该规则产生一条 `internal: true` 的诊断，其余规则照常执行。
- `registerLintRule` 对非法 `id` 或非函数 `check` 抛 `TypeError`；返回的卸载函数可重复调用。
- `options.rules` 里可以用自定义规则 id，`options.severity` 同样能覆盖自定义规则的级别。

### `usePlugin(plugin)` / `listPlugins()`

注册插件，返回卸载函数。**插件是进程级注册**：注册后该进程内后续所有 `renderMarkdown()` 都会经过它，直到调用返回的卸载函数；没有「按次传插件」的入口。不注册任何插件时，渲染与旧版逐字节一致。

```js
const dispose = usePlugin({
  name: 'demo',
  renderers: { heading: (node) => `<h${node.depth}>${node.children[0].value}</h${node.depth}>` },
  before: (html) => html.replace(/TODO/g, '待办'),
  after: (html) => html
});
listPlugins(); // => ['demo']
dispose();     // 恢复内置渲染器
```

- `renderers` 按节点类型覆盖 `RENDERERS` 里的渲染函数；卸载时恢复原函数。
- `before(html, ctx)` / `after(html, ctx)` 返回字符串时替换输出，返回空则忽略。
- 插件是**进程级**注册，适合 Node 服务启动时配置；不要在并发渲染中动态增删。

#### 错误诊断

插件钩子或渲染器抛错时**不会中断渲染**：出错的那一步回退到内置实现，错误被记入诊断列表，方便定位第三方扩展的问题。

```js
usePlugin({
  name: 'broken',
  renderers: { heading: () => { throw new Error('boom'); } },
  before: () => { throw new Error('before failed'); }
});

renderMarkdown('# Hi');   // 仍正常输出 <h1>Hi</h1>
pluginErrors();
// => [{ plugin: 'broken', hook: 'renderer:heading', error: 'boom' },
//     { plugin: 'broken', hook: 'before', error: 'before failed' }]

clearPluginErrors();      // 清空
```

- `hook` 取值：`renderer:<节点类型>`、`before`、`after`。
- 诊断只记录不抛出，适合在测试里断言"插件没有静默失败"。
- `listPlugins(true)` 返回描述对象（`name` / `renderers` / `before` / `after` / `config`），无参调用仍返回名字数组。

### `countWords(markdown)`

先转纯文本，再统计：每个 CJK 汉字算 1，连续的英文字母/数字/下划线算 1 个词。

```js
countWords('中文 hello world **bold**') // => 5
```

### `markdownToPlainText(markdown)`

把 Markdown 压成纯文本，块与块之间用空行分隔。它是**有损**的：

- 链接只保留文字，图片保留 alt。
- 行内代码、强调标记被去掉。  
- 列表项之间不会补 `-`，表格单元格**直接首尾相接**、连空格都不加（`| A | B |` 得到 `AB`），所以纯文本里的表格会粘成一串。
- 结果带一层缓存（只缓存最后一次输入）。

```js
markdownToPlainText('# Hi\n\n**bold** and [link](http://a.com)')
// => "Hi\n\nbold and link"
```

如果要做搜索索引，建议再 `replace(/\s+/g, ' ')` 归一化一次。

### 浏览器端交互 API（仅完整版）

| API                                       | 说明                                   |
| ----------------------------------------- | ------------------------------------ |
| `mountMarkdown(root, markdown?, config?)` | 渲染 + 绑定全部交互，并加 `markdown-body` class |
| `hydrateMarkdown(root)`                   | 只给已渲染的 HTML 绑定全部交互，不重绘容器内容      |
| `initImageLazyLoad(root)`                 | 图片占位、加载态、canvas 缓存                   |
| `initVideoLazyLoad(root)`                 | 视频 iframe 的加载遮罩与超时                   |
| `initCodeHighlight(root)`                 | 代码高亮、语言标签、行号、统计                      |
| `initMath(root)`                          | 把 `data-tex` 占位渲染为 KaTeX             |
| `initMermaid(root)`                       | 渲染 `.mermaid`                        |
| `initScrollFade(root)`                    | 给 `.dl-hash` 等横向溢出容器加两端渐隐            |
| `openLightbox(images, index)`             | 手动打开灯箱                               |
| `simpleHtmlToMarkdown(html)`              | 简易 HTML→Markdown，用于把富文本转回源码          |

`openLightbox` 的 `images` 是 `{ src, alt, el }` 数组：

```js
KSMarkdown.openLightbox([
  { src: '/a.jpg', alt: '图 A' },
  { src: '/b.jpg', alt: '图 B' }
], 0);
```

灯箱提供以手势位置为锚点的缩放/平移、双击缩放、90° 左右旋转与一键还原、缩略图导航（边缘渐隐提示、可隐藏）、自动播放、全屏（进入时图标切 `fa-compress`）、下载原图、复制图片地址、新标签页打开、加载指示与失败重试、焦点陷阱；打开时对背景其余节点加 `inert`。键盘 `Esc` / `←` / `→` / `PageUp` / `PageDown` / `Home` / `End` / `+` / `-` / `0` / `Q` / `E` / `Space` / `F`。工具栏文案由渲染时的 `lang` 配置决定（10 语言）。同一时刻只允许一个灯箱实例。

### `simpleHtmlToMarkdown(html)`

覆盖常见标签（标题、段落、列表、引用、表格、代码、图片、链接、音视频、`:::` 容器的一部分）。它面向"把渲染结果转回可编辑源码"，**不保证往返完全一致**：自定义 class、内联样式、事件属性都会丢失。

## 配置

所有配置通过第二个参数传入，键名大小写不敏感（内部会 `toLowerCase()`）：

```js
renderMarkdown(md, {
  html: false,
  lang: 'ja',
  seed: 'stable-id',
  breaks: false
});
```

### 完整配置表

| 键                  | 默认值     | 作用                                                                                              |
| ------------------ | ------- | ----------------------------------------------------------------------------------------------- |
| `hljs`             | `true`  | 允许浏览器端高亮。设为 `false` 时输出 `data-nohl="1"`，`hljsRunOne` 直接跳过                                       |
| `katex`            | `true`  | 是否用 KaTeX 渲染数学。`false` 时输出 `.math-raw` 原文                                                       |
| `mermaid`          | `true`  | 是否把语言为 `mermaid` 的围栏块转为 `.mermaid`。`false` 时输出 `<pre><code class="language-mermaid">`           |
| `math`             | `true`  | 是否解析 `$…$` / `$$…$$`（与 `katex` 是"解析/渲染"两层）                                                      |
| `tip`              | `true`  | 术语、注释、缩写、Critic 批注的 `data-tip`                                                                  |
| `zoom`             | `true`  | 图片是否包 `.img-placeholder`（懒加载 + 灯箱）。`false` 时输出裸 `<img loading="lazy">`。仅完整版有效，且**优先级低于 `imgwidget`** |
| `anchor`           | `true`  | **仅控制浏览器端的 H1–H6 锚点按钮**；标题 `id` 始终输出                                                            |
| `copy`             | `true`  | 是否保留复制按钮（代码块、`::copy`、`:::copy`）。`false` 时渲染完统一剥掉所有 `<button class="copy-btn">`，复制目标元素本身保留      |
| `links`            | `true`  | 是否给外链追加 `md-ext-link-icon` 小箭头。`false` 时只去掉图标，`target`/`rel` 不变                                 |
| `gfm`              | `true`  | GFM 总开关：`false` 时同时关闭表格、任务列表、删除线、裸链接四项（API 与 `:::cfg` 行为一致）                                     |
| `table`            | `true`  | GFM 表格                                                                                          |
| `tasklist`         | `true`  | `- [x]` / `- [ ]` 任务列表                                                                          |
| `strike`           | `true`  | `~~删除线~~`（同时要求 `gfm`）                                                                           |
| `autolink`         | `true`  | 裸 `http/https/www` 自动链接                                                                         |
| `emoji`            | `true`  | `:smile:` 短代码（需要 EmojiConvertor）                                                                |
| `html`             | `true`  | 原始 HTML 是否保留。`false` 时 HTML 被转义为可见文本                                                            |
| `footnote`         | `true`  | `[^id]` 与行内脚注 `^[内容]`                                                                           |
| `abbr`             | `true`  | `*[缩写]: 说明`                                                                                     |
| `toc`              | `true`  | `[[toc]]`                                                                                       |
| `decorations`      | `true`  | 动态文字效果（其余行内语法不受此键控制）                                                                        |
| `containers`       | `true`  | 大部分 `:::` 容器的总开关；`collage` 关闭时退化为展开内容                                                           |
| `stripContainerChrome` | `false` | 与 `containers:false` 同用时只去掉容器外壳、保留正文（默认关，保持原有整段吞掉的行为）                                            |
| `chat`             | `true`  | `:::chat` 及其子容器                                                                                 |
| `scr`              | `true`  | `:::scr` 刮刮卡                                                                                    |
| `keepmd`           | `false` | 在组件根节点上写 `data-md`，保留原始 Markdown                                                                |
| `autocollage`      | `false` | 连续图片自动拼贴                                                                                        |
| `headingline`      | `false` | 标题下方装饰线（`md-heading-line`）                                                                      |
| `dropcap`          | `false` | 首段首字下沉；首段不足两行时客户端会移除下沉，避免错位                                                                     |
| `breaks`           | `true`  | 普通换行输出 `<br />`                                                                                 |
| `lazycontinuation` | `false` | 引用/列表的惰性续行是否并入上一块                                                                               |
| `tableexport`      | `true`  | 表格 CSV 导出按钮                                                                                     |
| `smartypants`      | `true`  | 直引号转弯引号，`--`/`---`/`...` 转 `–`/`—`/`…`                                                          |
| `headnum`          | `false` | H2–H6 自动编号（H1 不编号）                                                                              |
| `headnumsep`       | `'.'`   | 编号分隔符                                                                                           |
| `headnumsuffix`    | `' '`   | 编号与标题文本之间的后缀                                                                                    |
| `blanklines`       | `true`  | 连续空行输出 `.md-blank-line` 占位                                                                      |
| `blankmin`         | `2`     | 触发占位的最小空行数。API 传 `0` 等价于 `1`；`:::cfg` 里的 `blankmin: 0` 会被整条丢弃（要求 ≥1），保持原值                       |
| `langattr`         | `false` | 给顶层元素加 `lang` 属性；文档含多语言 `:::cfg` 时自动开启                                                          |
| `codeblocktrim`    | `true`  | 裁剪围栏代码块首尾空行以贴合标准语义；传 `false` 保留首尾空行。两个构建版本行为一致                                                  |
| `gfmsingletilde`   | `false` | 单波浪线删除线 `~文本~`。默认关闭，传 `true` 按 GFM 规范开启                                                         |
| `directives`       | `true`  | `::` 行内语法总开关。`false` 时 `::color[…]::`、`::upper[…]::`、`::qr(…)` 等按普通文本解析                      |
| `mark`             | `true`  | `==高亮==`                                                                                        |
| `subsup`           | `true`  | `H~2~O` 下标与 `x^2^` 上标（GFM 的 `~文本~` 删除线优先）                                                        |
| `hrtext`           | `true`  | `--- 文本 ---` / `*** 文本 ***` 带字分隔线                                                              |
| `callout`          | `true`  | `> [!NOTE]` 引用块标注框                                                                               |
| `deflist`          | `true`  | `术语` 换行 `: 定义` 定义列表                                                                             |
| `headingid`        | `true`  | 标题是否输出 `id`。`false` 时 `<h1>` 无 `id`（目录内部仍可计算锚点）                                                  |
| `linkattrs`        | `true`  | 外链是否追加 `target="_blank" rel="noopener"`。`false` 时只保留 `href` / `title`                             |
| `imgwidget`        | `true`  | 图片是否包 `.img-placeholder` 壳并加 `loading="lazy"`。`false` 时直接输出裸 `<img src alt title />`，**优先于 `zoom`**：两者都为 `false` 时以它为准 |
| `codewidget`       | `true`  | 围栏代码块是否用富容器（头部、行号、复制按钮）。`false` 时输出标准 `<pre><code class="language-x">`                        |
| `lightboxdelay`    | `3000`  | 灯箱自动播放间隔（毫秒，需 > 0；非法值按默认 3000）                                                            |
| `lightboxthumbs`   | `true`  | 灯箱初始是否显示底部缩略图栏；`false` 时默认隐藏（仍可用工具栏开关显示）                                                  |
| `lightboxdownload` | `true`  | 灯箱是否显示「下载原图」按钮；`false` 时隐藏并禁用                                                           |


### 规范测试开关

下面三个键是**可选的内部开关**，源码默认值保持原行为，不改任何既有可配置项：

| 键                | 规范取值    | 源码默认行为                            |
| ---------------- | ------- | --------------------------------- |
| `wikilink`       | `false` | Wiki 链接 `[[foo]]` 默认开启；关闭后按普通文本解析 |
| `disallowedhtml` | `true`  | GFM 禁止的原始 HTML 标签默认原样保留；开启后按规范转义  |
| `gfmsingletilde` | `true`  | 单波浪线删除线默认关闭（`false`），仅 GFM 扩展章节开启 |

普通调用**不必手动传这些键**：用 `preset: 'commonmark' / 'gfm-core' / 'gfm'` 即可一键获得规范语义（见[一键规范模式](#一键规范模式-preset)）。规范套件的传参与结果见[兼容性](../../README.md#兼容性)。

> **`locked` 与配置覆盖的优先级**：`locked` 里的键不会被 `:::cfg` 改写，改写时会推一条 `locked` 警告。
>
> `copy` 与 `links` 在生效时机上不同：
>
> - `links` 在渲染链接时读取，所以 `:::cfg` 里的 `links: false` **只影响其后的链接**，作用范围与普通配置一致。
> - `copy` 在整篇渲染完成后统一处理，取的是**最后一次** `:::cfg` 留下的值，因此它实际上是文档级开关，不能只关掉中间某一段代码块的按钮。它只移除代码块头部的 `<button class="copy-btn">`；`::copy` / `:::copy` 用的是 `<i class="md-copy-icon">`，不受影响。

### 运行参数

这些参数不写入 `config`，而是进入渲染上下文：

| 参数       | 说明                                                                              |
| -------- | ------------------------------------------------------------------------------- |
| `seed`   | 覆盖组件 ID 前缀。不传时用文档内容的 FNV-1a 哈希                                                  |
| `lang`   | 界面语言，不区分大小写（见[国际化](./rendering.md)）                                                       |
| `i18n`   | 对象，按 key 覆盖任意词条；传字符串时当作语言用                                                      |
| `env`    | 条件容器使用的环境对象，如 `{ mode: 'print', lang: 'de', role: 'admin', roles: ['editor'] }` |
| `locked` | 配置键数组，禁止文章内 `:::cfg` 修改这些键                                                      |
| `preset` | `'commonmark'` / `'gfm-core'` / `'gfm'`，一键切换规范模式（见下）                              |

### 一键规范模式 `preset`

```js
renderMarkdown(md, { preset: 'commonmark' }); // CommonMark 0.31.2 口径
renderMarkdown(md, { preset: 'gfm-core' });   // GFM 核心章节（不含扩展章节的裸链接/危险 HTML）
renderMarkdown(md, { preset: 'gfm' });        // GFM 完整口径（含扩展章节）
```

三个预设把规范语义开关和**输出纯净度**一起设到位：`lazycontinuation:true`、`wikilink:false`，并关闭所有非标准语法与渲染增强（见下表）。不同点只在：

| 预设             | `gfm`  | `autolink` | `gfmsingletilde` | `disallowedhtml` | 用途                     |
| -------------- | ------ | ---------- | ---------------- | ---------------- | ---------------------- |
| `'commonmark'` | `false`| `false`    | 默认（`false`）       | 默认                | CommonMark 0.31.2 全部 652 例  |
| `'gfm-core'`   | 默认    | `false`    | `true`           | 默认                | GFM 核心章节（编号 < 622）   |
| `'gfm'`        | 默认    | `true`     | `true`           | `true`           | GFM 扩展章节（编号 ≥ 622）；配合 `gfm-core` 覆盖全部 677 例 |

为什么要分两个 GFM preset：官方发布的 GFM 规范把**两套测试上下文**合进了同一份文档。基础章节沿用 CommonMark 的原始 HTML 规则（未启用 tagfilter，`<script>` / `<style>` 原样输出）；第 6.9/6.11 节起的扩展样例则按 GitHub 实际配置启用 tagfilter（`<title>` 等只转义 `<`）。参考实现 cmark-gfm 也**不是**用一套配置跑完 677 例：`test/spec.txt` 不带扩展运行，`test/extensions.txt` 另以 `--extensions "table strikethrough autolink tagfilter footnotes tasklist"` 运行，tagfilter 在渲染阶段同时过滤 inline HTML 与 HTML block。所以差异来自测试上下文不同，**不是规范自相矛盾**；这两个 preset 只是分别复现这两套上下文。日常按 GitHub 行为选 `gfm` 即可，只有跑完整官方套件才需要分段。

预设额外把这些键设为 `false`，所以输出是**标准 HTML**，不依赖任何自定义判定器：

| 类别 | 键 | 关闭后 |
| --- | --- | --- |
| 非标准语法 | `containers`、`directives`、`math`、`footnote`、`mark`、`subsup`、`hrtext`、`callout`、`deflist` | `:::tip`、`$x$`、`[^1]`、`==x==`、`H~2~O`、`--- 标题 ---`、`> [!NOTE]`、定义列表全部按普通文本解析 |
| 渲染增强 | `headingid`、`linkattrs`、`imgwidget`、`codewidget`、`tablewidget`、`taskwidget` | 标题无 `id`、链接无 `target`/`rel`、图片无懒加载壳、代码块为标准 `<pre><code class="language-x">` |

`commonmark` 预设另把 `strike`、`tasklist` 设为 `false`（CommonMark 没有删除线和任务列表）；`gfm-core` / `gfm` 保留这两项，因为它们属于 GFM 规范。`gfm:false` 会联动关掉表格、任务列表、删除线、裸链接。`html` 保持默认（`true`）——规范里的原始 HTML 例子必须原样保留，关掉会挂规范测试。

预设的语义由**源码内置**，不新增也不修改任何配置项默认值；不传 `preset` 时渲染结果与旧版逐字节一致。规范套件的适配层现在只传 `{preset:'commonmark'}` 与 `{preset:'gfm-core'/'gfm'}`，即可复现[兼容性](../../README.md#兼容性)一节的 100%。需要更细粒度时仍可显式传配置覆盖预设里的单个键。

### 文章级配置 `:::cfg`

```markdown
:::cfg
html: off
lang: en
headnum: on
headnumsep: .
:::
```

规则：

- 只识别 `key: value` 或 `key：value`（全角冒号）。
- `#` 开头的行与空行忽略。
- `on/true/1` → `true`；`off/false/0` → `false`；**其余值直接丢弃**，这个键保持原值（不报错）。只有 `lang`、`headnumsep`、`headnumsuffix`、`blankmin` 走字符串/数字分支，写什么就是什么。
- `reset: on` 恢复默认配置并重新合并宿主配置。
- 设置 `gfm` 会**联动** `table`、`tasklist`、`strike`、`autolink` 四项，`:::cfg` 与 API 直接传参行为一致；`locked` 里的键会被跳过，不参与联动。
- `locked` 中的键不会被文章配置修改，并产生 `locked` 警告。
- `:::cfg` 在**解析阶段和渲染阶段各应用一次**：解析阶段影响后续块的语法识别，渲染阶段影响后续块的输出。这是它比 `:::when` 更"全局"的原因。

## 内部实现

这一章写给要读源码、改渲染器或做二次封装的人。它描述的是**当前实现**，不是公开契约。

### 渲染上下文

`ctx` 是一个普通对象，在 `renderMarkdown()` 内创建，贯穿解析与渲染两个阶段：

| 字段                                               | 类型                  | 用途                                        |
| ------------------------------------------------ | ------------------- | ----------------------------------------- |
| `stamp`                                          | `string`            | ID 前缀：`seed` 或内容哈希                        |
| `config`                                         | `object`            | 当前生效配置（会被 `:::cfg` 改写）                    |
| `hostConfig`                                     | `object`            | 宿主传入的原始配置，`reset` 时用它恢复                   |
| `locked`                                         | `string[]`          | 已小写化的锁定键                                  |
| `i18n` / `langKey`                               | `object` / `string` | 词条表与当前语言                                  |
| `isSSR`                                          | `boolean`           | `typeof window === 'undefined'`           |
| `env`                                            | `object`            | 条件容器的环境对象                                 |
| `vars` / `macros`                                | `object`            | `:::let` 变量与宏表，宏调用时做快照/恢复                 |
| `meta`                                           | `object \| null`    | `:::meta` 的结果，`WithMeta` 变体据此返回           |
| `__warnings`                                     | `array`             | 解析期的结构化警告，`validate()` 读它                 |
| `codeIndex` / `chatIndex`                        | `number`            | 代码块与聊天消息的自增序号                             |
| `footnoteMap` / `footnoteDefs` / `footnoteCount` | —                   | 脚注编号、定义与总数                                |
| `refLinks` / `abbrs` / `hasAbbr`                 | `object`            | 预扫描得到的引用链接与缩写表                            |
| `headings` / `usedSlugs`                         | `array` / `object`  | 目录收集与 id 去重                               |
| `figCount` / `figIndex`                          | `number` / `object` | 图编号自增与「标题 slug → 编号」索引（`tbl*` / `eq*` 同构） |
| `headnumCounter`                                 | `number[5]`         | H2–H6 的编号计数器                              |
| `globalUsers`                                    | `object`            | 跨 `:::chat` 共享的用户定义                       |

`ctx` 不对外导出。想拿元数据用 `renderMarkdownWithMeta()`，想拿警告用 `validate()`。

### 渲染器分发

`RENDERERS` 是一张覆盖各类节点的表：键是 AST 节点类型，值是 `(node, ctx) => string`。

```js
function renderNode(node, ctx) {
  if (!node) return '';
  if (node.type === 'cfg') {                 // 应用文章级配置
    applyArticleConfig(ctx, node.config);
    return (ctx.config.keepmd && node._md)
      ? '<div style="display:none" data-md="…"></div>'   // 保留原文
      : '';
  }
  const fn = RENDERERS[node.type];
  if (!fn) return '';                        // 未知类型 → 空字符串
  let html = fn(node, ctx);
  if (ctx.config.langattr && html[0] === '<')   // 补 lang 属性
    html = html.replace(/^<([a-z0-9-]+)/, '<$1 data-lang="' + ctx.langKey + '"');
  if (node.unclosed && html[0] === '<')      // 未闭合标记
    html = html.replace(/^<([a-z]+)/,
      '<$1 data-unclosed="true" data-unclosed-label="未闭合"');
  if (ctx.config.keepmd && node._md && html[0] === '<')
    html = html.replace(/^<([a-z0-9-]+)/, '<$1 data-md="' + escapeHtml(node._md) + '"');
  return html;
}
```

要点：

- **未知类型输出空字符串，不会退化为渲染子节点**。所以新增节点类型时忘了注册渲染器，结果是内容**静默消失**，不是显示原文。
- 两个渲染后钩子都以"首个标签"为注入点，且都要求输出以 `<` 开头；纯文本输出（例如 `text` 节点）不会被注入。
- `keepmd` 写入的 `data-md` 是**转义后**的原始 Markdown，回读时要先解实体。
- 键名是节点类型，不等于语法名：`*x*` → `emphasis`，`**x**` → `strong`，`~~x~~` → `delete`，`---` → `thematicBreak`，`:::detail` → `detail`，`::circle` → `circle`。另有两个带连字符的键 `md-u`、`md-ins`（对应 `@@…@@` 与 `++…++`），它们不是合法的标识符写法。

### 渲染器清单

```
结构       root fragment paragraph blankLines break heading toc thematicBreak
           hrText blockquote htmlBlock codeBlock list listItem table definitionList
块级组件   callout bg say swipe detail linkCard pbar tree tabs timeline grid compare
           row box game btnimg style styleBlock btnImgBlock collage ghr dl chartbar
           chartline scrBlock blurBlock
测验卡片   mcq saq vote flashcard flashcards kanban
聊天       chat chatMsg chatSys chatQuote
编号引用   figure tblBlock eqBlock figRef tblRef eqRef
块级小件   dropcap keyBlock copyBlock
行内基础   text strong emphasis delete mark sup sub link image video audio code
           inlineCode mathInline mathBlock footnoteRef emoji html mdComment
           alignBlockInline alignBlock
行内扩展   alt ref wikiLink dot pn upper lower cap note cmd flag md-u md-ins term
           abbr ruby qr date badge colorSpan hei lang key copy circle cross stamp
           score wave echo neon marker vert cursor shadow blur anchor goto path
           shake criticAdd criticDel criticReplace criticHighlight criticComment
```

分组只是阅读方便，是"可写语法"的归类，合计覆盖各类节点形态。代码里的 `RENDERERS` 平表只有少量渲染函数（`root`、`paragraph`、`heading`、`table`、`callout`、`tabs`、`mcq` …），其余形态由容器/行内语法解析后复用这些渲染器，行内部分另走 `INLINE_RULES`。

### 扩展点

按介入成本从低到高：

1. **配置层**：优先找现成的键（`zoom`、`imgwidget`、`anchor`、`hljs`、`decorations`、`containers`…），多数需求不用写代码。
1. **插件层**：`usePlugin({ name, renderers, before, after })` 覆盖任意渲染器、追加前后钩子，抛错会被捕获并降级到内置实现，见 [插件](#usepluginplugin-listplugins)。这是官方扩展点，不需要 fork。
1. **CSS 层**：覆盖 `.md-*` class，见[自定义](./rendering.md#自定义)。
1. **后处理**：对 `renderMarkdown()` 的字符串做 DOM 解析再改写。
1. **fork 源码**：直接改 `upkram-*.js` 里的 `RENDERERS`（它是模块作用域内的平表，没有导出），升级时要重新合并——最后手段。

`RENDERERS` 本身没有导出；要替换某个节点的输出，用插件的 `renderers` 键即可。
