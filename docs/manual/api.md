# API、配置与内部实现

> [README](../../README.md) · [手册索引](README.md)

## API

### `VERSION`

```js
import { VERSION } from 'upkram';   // '1.0.16'
window.KSMarkdown.VERSION;          // '1.0.16'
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

实现细节：内部通过全局对象上的 `__upkramMeta` 槽位传递结果——渲染前把 `e.__upkramMeta` 置为 `null`，渲染后在 `try/finally` 里取出并恢复旧值（文档没有 `:::meta` 时返回的 `meta` 是空对象 `{}`，已实测）。因此它**可以嵌套调用**，但并行异步交叉调用或外部代码依赖同一全局槽位时需谨慎（Node 单线程同步渲染下安全）。

### `parseToAst(markdown, userConfig?)`

返回与 `renderMarkdown()` 同一条解析链产出的只读 AST，根节点是 `{ type: 'root', children: [...] }`。

```js
const ast = parseToAst('# Hi\n\n**bold** [x](/u)');
// ast.children[0] => { type: 'heading', depth: 1, id: 'hi', children: [{ type: 'text', value: 'Hi' }] }
```

节点带 `type` 与对应属性（例如 `heading.depth` / `heading.id`、`link.href` / `link.title` / `link.autolink`），`children` 是子节点数组；`:::` 容器、行内扩展等 UpKram 语法也会出现在树里。常规语法节点还带一个 `position: { start, end }`，其中 `start` / `end` 都是 `{ line, column, offset }`（行号与列号从 1 起、offset 从 0 起）；块/行内主节点区间覆盖完整语法标记（标题含 `#`、强调含 `**`、引用含 `>`、围栏代码块含首尾围栏），其内部文字子节点的 `position` 则从正文开始（如 `column: 3, offset: 2`），`root` 从 `1:1 / offset 0` 到文末。注意个别内部合成属性（如 `codeBlock.marks` 里每个标记对象的 `position`）是**代码块起始位置的占位值**，不对应标记所在行（详见 [代码行标记](./syntax-basic.md#代码行标记)）。整棵树递归冻结，不能修改；解析异常时返回带 `error.message` 的空 `root`，不抛出。

```js
parseToAst('# Hi').children[0].position
// => { start: { line: 1, column: 1, offset: 0 }, end: { line: 1, column: 5, offset: 4 } }  （标题节点含前导 '# '）
parseToAst('# Hi').children[0].children[0].position
// => { start: { line: 1, column: 3, offset: 2 }, end: { line: 1, column: 5, offset: 4 } }  （原文档把子节点的位置写给了标题节点）
```

### `tokenizeInline(text, userConfig?, options?)`

只做行内解析，输入是**行内级原文**（不含块级结构），返回递归冻结的节点数组。第三个参数目前支持 `{ noAbbr: true }`，用于跳过缩写替换。

```js
tokenizeInline('a **b** [c](/d)')
// => [{ type: 'text', value: 'a ' }, { type: 'strong', children: [...] }, ...]
```

两个 API 在两版中导出一致，配置语义与 `renderMarkdown()` 相同（键名大小写不敏感）。AST 反映的是 UpKram 当前实现，包含扩展节点；它不是 CommonMark 官方 AST 规范，也没有承诺跨版本字段稳定，适合分析、lint 与自定义渲染，不建议当作长期序列化格式。

### `validate(markdown, userConfig?)`

解析并渲染一遍，返回去重后的警告数组，不返回 HTML。内部实现是真实跑一遍「预扫描 → 块级解析 → 渲染」（`St` 渲染阶段产生的警告也会被收集），返回前按去重键过滤，并对同一 `type` 不做位置区分。

```js
validate(':::tip\n未闭合');
// => [{ type: 'unclosed', line: 1, container: 'tip' }]
```

> **警告收集一致性**：`ref-missing` 在渲染器执行时推入警告，所以 `validate()` 会把「预扫描 → 块级解析 → 渲染」完整跑一遍再收集。两版的解析上下文都预置了 `__warnings: []`，且所有警告 push 点都带兜底初始化——因此即使整篇文档只有一条 `ref-missing` 或 `let-override`（没有 `unclosed` 等其它前置警告），`upkram-all.js` 与 `upkram-ni.js` 的 `validate()` 也会稳定给出完全一致的结果。

| 类型                  | 触发条件                                    | 附带字段                       |
| ------------------- | --------------------------------------- | -------------------------- |
| `unclosed`          | 容器没有闭合，且未使用 `~` 静默修饰符                   | `line`、`container`         |
| `meta-in-container` | `ctx.inContainer` 已为真时解析到 `:::meta`（正常容器嵌套下 `meta` 自身被显式豁免为 `inContainer=false`，实测放进 `tip` 不触发；主要是 `use` 块体路径保护分支） | —                          |
| `let-override`      | 同一个 `:::let` 块内重复定义变量（双版 `validate()` 均稳定报告） | `key`                      |
| `macro-depth`       | 宏展开深度达到 8 层                             | `name`                     |
| `when-empty`        | `:::when` / `:::if` 没有有效条件              | —                          |
| `ruby-pos-invalid`  | `::ruby` 的 `pos` 既不是 `under` 也不是 `over` | `value`                    |
| `ref-missing`       | 图/表/公式引用找不到目标（在渲染器里 push，`validate()` 渲染阶段一并捕获；双版一致） | `kind`、`key`               |
| `dl-hash-invalid`   | 校验和含非十六进制字符                               | `algo`、`value`             |
| `dl-hash-length`    | 校验和是十六进制但长度与算法要求不符                             | `algo`、`expected`、`actual` |
| `ref-invalid-list`  | **只有 `fig:`** 参数含逗号列表（如 `fig:1,3`）触发，整条语法原样输出；`tbl:` 逗号被 slug 化成区间、`eq:` 原生支持逗号列表，均不触发本条 | `kind`、`key`               |
| `qr-sensitive-url`  | `::qr` 的 URL 含 token / api_key 等敏感参数         | `value`                    |
| `locked`            | 文章内 `:::cfg` 试图修改宿主锁定的键                 | `key`                      |
| `parse-error`       | 解析或渲染抛异常                                | `message`                  |

去重键精确为 `w.type + "|" + (w.key || w.kind || w.value || w.container || "")`（按 `key` → `kind` → `value` → `container` 顺序取第一个真值字段）：所以 `unclosed` 没带这四个字段之外的区分维度时，**不同容器类型（不同 `container`）会分别保留**，但同一容器类型的多处未闭合只报第一条（`line` 不进入去重键）。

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
| `unsafe-url`      | AST 遍历（`vr()`）检查非空字符串字段 **`href`/`url`/`verify` 用链接白名单 `p()` 判定**（不是只查 4 个危险协议的黑名单——所以 `[x](foo:bar)`、`<foo:bar>` 这类自定义 scheme 也会报 `unsafe-url`，而 `ssh:` 在白名单内通过），**`src` 用图片白名单 `ve()` 判定**：无 scheme 相对路径、`http(s)`/`ftp(s)`、以及 `data:image/png\|jpeg\|jpg\|gif\|webp\|avif\|bmp;`；SVG data URI、`mailto:` 图片 src 等其余一律不安全。检查前剥掉 `\u0000–\u001F`/`\u007F` 控制字符并 `trim()`，遍历跳过 `config`/`i18n`/`__warnings` 子树 | `attribute`、`value`（字段原值，非清洗后值） |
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

`options` 支持 `{ rules: ['imageAlt', ...] }`（只跑指定规则；未注册的规则名静默忽略，**传 `rules: []` 空数组表示一条规则都不跑**——源码是 `i.rules || null`，空数组为真值走过滤分支）与 `{ severity: { imageAlt: 'error' } }`（覆盖级别，只对本次实际运行的规则生效）。返回数组按 `position.start.line` 升序排列（无 `position` 的诊断按行号 `0` 排在最前）。`trailingSpace` 规则的 `position` 区间精确覆盖该行行尾连续的空白字符，`start.offset` / `end.offset` 为真实字符偏移，可直接用 `source.slice(start.offset, end.offset)` 取出空白段（已加常驻回归断言）。CLI 用法：`upkram lint file.md [--rules r1,r2] [--json] [--quiet]`，或 `upkram file.md --check`（渲染同时检查，诊断写 stderr）。两者都在有 `error` 级诊断时退出 1，可直接用于 pre-commit；这条路径直接调用 `lintMarkdown()`，不依赖 `bench/`，装包用户也能用。仓库内的 `bench/lint.js` 仍保留，供基准测试使用，但**不随 npm 包分发**。

#### 规则元数据

`listLintRules()` 返回全部规则（内置 + 自定义）组成的**对象字典（键为规则 id，不是数组——不能直接 `.map()`，遍历请用 `Object.values(listLintRules())` 或 `Object.keys(...)`）**。实测内置规则项含 `id`、`severity`、`message`、`description`（触发条件与修复建议）四个字段，`fixable` 与 `custom` 均为 `undefined`。自定义规则项由 `registerLintRule` 固定构造为 `{ severity, message, description, fixable, custom: true, id }`（**不是把传入 meta 原样浅合并**）：只读取传入的 `severity`（缺省或空串默认 `'warning'`）、`message`（缺省或空串默认用规则 `id`）、`description`（缺省 `''`）、`fixable`（经 `!!` 转布尔），`custom` 恒为 `true`：

```js
const rules = listLintRules();
rules.imageAlt.description; // "图片缺少 alt，屏幕阅读器无法描述内容；建议补 ![描述](src)。"
```

`lintRules` 是模块初始化时对规则映射做的**浅拷贝**（`Object.assign({}, Er)`）：它的**键集合固定**（运行时用 `registerLintRule` 增删规则不会出现在它的键里，给它赋新键也不会让 `lintMarkdown` 认识这条规则）。但它的**值对象与内部规则元数据共享引用**——实测执行 `lintRules.imageAlt.severity = 'error'` 会**直接改掉 `lintMarkdown` 运行时读到的级别**！相比之下 `listLintRules()` 每次返回的新字典里每个值都是 `Object.assign` 拷贝出的副本，改副本不影响运行。需要临时改内置规则级别请优先用 `lintMarkdown` 的 `options.severity`，避免污染进程内后续渲染。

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

- `report(position, data?, extra?)`：`position` 传 `null`（或非对象值）时生成的诊断对象**不含 `position` 属性**（不是 `position: null`）；`data` 填充 message 中形如 `{word}` 的占位符（`\w+` 键名，**模板里有占位符但 `data` 没提供对应值时会替换成空字符串 `''`，不会保留 `{word}` 原样**）；`extra` 的键值合并进诊断对象。
- 自定义规则抛错不会中断 lint，也不会打印堆栈：捕获后内部以 `c(id, null, { error: String(err.message || err) }, { internal: true })` 产出一条诊断——它的 **`severity` 取该规则配置的级别（仍受 `options.severity` 覆盖）**（若级别为 `error` 照样计入 CLI `--check` 的退出 1 判定）、**`message` 取该规则的模板且其中 `{error}` 会被替换为异常消息**（模板里其它未提供的占位符同样被清空），附加 `internal: true`，且**无 `position` 属性**。
- `registerLintRule` 对空/非字符串 `id` 或非函数 `check` 抛 `TypeError`；**`id` 与任一内置规则同名时也抛 `TypeError`**（修复前会覆盖内置元数据、造成一次渲染产出两条同名诊断，且卸载自定义规则后内置规则的元数据被永久删除）。自定义规则之间允许同名分叠：每个返回的 disposer 只移除自己对应的那一层（内部按存活注册栈重算栈顶，**与 disposer 调用先后顺序无关**，重复调用安全）；`unregisterLintRule(id)` 会一次清空该 id 的全部自定义层，返回调用前是否存在自定义检查函数；对内置规则 id 调 `unregisterLintRule` 是安全的 no-op（返回 `false`，不影响内置规则与元数据）。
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
- `before(html, ctx)` / `after(html, ctx)` 的第一个参数是完整 HTML 字符串、第二个参数是内部 `ctx` 对象（已实测）。**返回字符串（包括空字符串 `""`）就替换当前输出；只有返回非字符串（`undefined`/`null` 等）才忽略并沿用原输出**——原文档“返回空则忽略”只对返回 `undefined` 成立，返回 `""` 会把整篇清空。两个钩子运行时机在 `copy:false` 按钮剥离之后、连续 3 个以上换行压缩之前（压缩时 `<pre>` 内部换行受保护）。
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
- `listPlugins(true)` 返回描述对象数组，每项形如 `{"name":"t","renderers":[],"before":true,"after":false,"config":null}`——注意实测形状：`renderers` 是**覆盖的节点类型名数组**（不是函数对象表），`before`/`after` 是**是否注册了该钩子的布尔值**（不是函数本体），`config` 是插件配置或 `null`；无参调用返回名字字符串数组（如 `["demo"]`）。

### `countWords(markdown)`

先调 `markdownToPlainText`（内部 `zt()`）转成纯文本，再用两个正则匹配计数：汉字 `/[\u4e00-\u9fa5]/g` 每字算 1 个，ASCII 字母数字下划线 `/[a-zA-Z0-9_]+/g` 每段连续串算 1 个，相加。**只认基本汉字区 `U+4E00–U+9FA5` 和 ASCII**：日文假名、韩文音节、CJK 扩展 A 区（`U+3400` 起）汉字、西里尔/带重音拉丁字母本身都**不计词**（例如 `countWords('ひらがな カタカナ 한국어')` 实测返回 `0`；`countWords('café привет Ⅳ')` 只把 `caf` 算 1 词返回 `1`；`$x+y$` 因纯文本留下 `x+y` 会拆成 `x`、`y` 两个词）。

```js
countWords('中文 hello world **bold**') // => 5
```

### `markdownToPlainText(markdown)`

内部用完整块扫描器解析成 AST 后按节点类型抽取文字，最后把连续空白 `[ \t]+` 压成单个空格、3 个以上换行压成两个换行并整体 `trim()`（块之间通常留两个换行）。它是**有损**的（下列各项均已逐类实测）：

- 链接只保留可见文字；图片只保留 `alt`；原始行内 HTML 与 HTML 块去掉标签保留文字。
- **行内代码保留代码文字只去反引号**；强调、删除、高亮、上下标等去掉标记保留文字。
- **整块丢弃不产出文字的节点**：围栏/缩进代码块（`codeBlock`）、二维码 `qr`、文件树 `tree`、进度条 `pbar`、目录 `toc`、脚注引用标记 `[^1]`（脚注定义区本身也不进主文本流）等。
- 公式保留**公式源码体 `raw`**（不含 `$`/`$$` 定界符，如 `$x+y$` 变成 `x+y`）；`ruby` 只留基底汉字不留注音；`date` 留 `raw` 原式而非自定义固定显示文字；Critic 替换节点旧文本与新文本直接连着拼（不加分隔符）。
- 列表项之间不会补 `-`（项内容用换行分隔），表格单元格**直接首尾相接**、连空格都不加（`| A | B |` 得到 `AB`），所以纯文本里的表格会粘成一串。
- 结果带一层**模块级单槽缓存**（模块变量只记住**最后一次**输入字符串，完全相同字符串直接返回上次结果）。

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
| `initMath(root)`                          | 把 `.math-inline` / `.math-block` 上带 `data-tex` 且未标 `data-rendered` 的占位渲染为 KaTeX（依赖全局 `window.katex`） |
| `initMermaid(root)`                       | 渲染 `.mermaid`                        |
| `initScrollFade(root?)`                   | 只给 `.dl-hash` 横向溢出容器加两端渐隐（`is-overflowing` / `fade-l` / `fade-r`）。浏览器中 `root` 缺省或非 DOM 节点时回退 `document`，非浏览器环境直接 no-op（两版一致）；它是本表中**唯一在 ni 版也导出**的函数 |
| `openLightbox(images, index)`             | 手动打开灯箱                               |
| `simpleHtmlToMarkdown(html)`              | 简易 HTML→Markdown（仅完整版导出），用于把富文本转回源码；内部使用浏览器 `DOMParser`，纯 Node 下直接调用会抛 `DOMParser is not defined`（需浏览器或 jsdom 等提供 `DOMParser` 的环境） |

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
| `anchor`           | `true`  | 控制浏览器端的 H1–H6 锚点按钮；标题 `id` 由 `headingid` 控制而非 `anchor`。静态 `renderMarkdown()` 输出的 HTML 本就没有按钮，按钮由客户端 `mountMarkdown`/`hydrateMarkdown` 注入；注入前检查全局 `window.__upkramCfg.anchor`（每次 `renderMarkdown`/`mountMarkdown` 渲染结束时写入 `window`），所以 `mountMarkdown(el, md, {anchor:false})` 能正常关掉按钮。注意 `hydrateMarkdown` 不重跑渲染、读的是**最近一次渲染留在全局的 `anchor` 值**，同页多文档不同配置混用时请显式设 `window.__upkramCfg` 或避免配置串扰 |
| `copy`             | `true`  | 是否保留复制按钮（代码块、`::copy`、`:::copy`）。`false` 时渲染完统一剥掉所有 `<button class="copy-btn">`，复制目标元素本身保留      |
| `links`            | `true`  | 是否给外链追加 `md-ext-link-icon` 小箭头。`false` 时只去掉图标，`target`/`rel` 不变                                 |
| `gfm`              | `true`  | GFM 总开关：`false` 时同时关闭表格、任务列表、删除线、裸链接四项（API 与 `:::cfg` 行为一致）                                     |
| `table`            | `true`  | GFM 表格                                                                                          |
| `tasklist`         | `true`  | `- [x]` / `- [ ]` 任务列表                                                                          |
| `strike`           | `true`  | `~~删除线~~`（同时要求 `gfm`）                                                                           |
| `autolink`         | `true`  | 裸 `http/https/www` 以及裸邮箱 / `mailto:` / `xmpp:` 自动链接（裸邮箱触发位置有空格后失效等怪癖）；尖括号 `<…>` 自动链接**不受它控制** |
| `emoji`            | `true`  | `:smile:` 短代码（需要 EmojiConvertor）                                                                |
| `html`             | `true`  | 原始 HTML 是否保留。`false` 时 HTML 被转义为可见文本                                                            |
| `footnote`         | `true`  | `[^id]` 与行内脚注 `^[内容]`                                                                           |
| `abbr`             | `true`  | `*[缩写]: 说明`                                                                                     |
| `toc`              | `true`  | `[[toc]]`                                                                                       |
| `decorations`      | `true`  | 只控制 `ne` 集合的 **14 种**动态效果节点（`circle/cross/stamp/score/wave/echo/neon/marker/vert/cursor/shadow/blur/path/shake`），关闭后这 14 种原样输出文本。`hei`、`upper`、`badge` 等行内语法不受它管，行内总开关是 `directives` |
| `containers`       | `true`  | 块容器识别总开关（在块扫描规则上判断）。`false` 时**容器节点根本不生成**，`:::tip` 等起始行、正文、闭合 `:::` 全部按普通 Markdown 段落解析——正文不消失，`collage` 也没有单独的"退化展开"分支（里面的图片按普通图片语法渲染） |
| `stripContainerChrome` | `false` | 实测单独设 `true` 不会去掉 `:::tip` 等常规容器外壳（外壳照旧输出）；而 `containers:false` 下容器规则又已不执行，因此它**不是可用的去壳开关**，不要依赖 |
| `chat`             | `true`  | `:::chat` 渲染开关：`false` 时容器仍被识别（`containers:true` 前提下），但渲染分支直接返回空 fragment，**整个聊天连同内容输出 `""`**（与 `containers:false` 的"变普通段落"不同） |
| `scr`              | `true`  | `:::scr` 刮刮卡渲染开关：`false` 时同样返回空 fragment、**内容完全不输出**                                        |
| `keepmd`           | `false` | 开启时给带原始块标记的容器等节点在首个开标签写入 `data-md="原始Markdown"`（含 `:::tip` 等标记、HTML 转义；实测 `<div data-md="…" class="md-callout…">`）；`:::cfg` 节点也会渲染成 `<div style="display:none" data-md="…"></div>` 隐藏块                                                                |
| `autocollage`      | `false` | 连续图片自动拼贴                                                                                        |
| `headingline`      | `false` | 标题下方装饰线（`md-heading-line`）                                                                      |
| `dropcap`          | `false` | 首段首字下沉；首段不足两行时客户端会移除下沉，避免错位                                                                     |
| `breaks`           | `true`  | 普通换行输出 `<br />`                                                                                 |
| `lazycontinuation` | `false` | 引用/列表的惰性续行是否并入上一块                                                                               |
| `tableexport`      | `true`  | 表格 CSV 导出按钮                                                                                     |
| `smartypants`      | `false` | 智能标点，**默认关闭**：直引号、`--`/`---`/`...` 原样不转换（双引号经 `esc()` 输出为 `&quot;`、单引号保持 `'`）；传 `true` 时把直引号转成弯引号，`--`/`---`/`...` 转 `–`/`—`/`…` |
| `headnum`          | `false` | H2–H6 自动编号（H1 不编号）                                                                              |
| `headnumsep`       | `'.'`   | 编号分隔符                                                                                           |
| `headnumsuffix`    | `' '`   | 编号与标题文本之间的后缀                                                                                    |
| `blanklines`       | `true`  | 连续空行输出 `.md-blank-line` 占位                                                                      |
| `blankmin`         | `2`     | 触发占位的最小空行数（输出 `style="height:1.9em×行数"`）。实测 API 传 `0` 时 1 个空行就会触发（`0` 直接参与 `>=` 比较，不等同于 `1`）；`:::cfg` 里的 `blankmin` 走 `parseInt` 且要求整数结果 `>=1`，`0` 会被丢弃保持原值 |
| `langattr`         | `false` | 开启后给 `St` 渲染出的**每个以标签开头、且首标签内尚无 `data-lang=` 的节点**（不只顶层元素！嵌套的 `<p>`、`<strong>` 等都会各自被注入，实测 `<p data-lang="zh-CN">中文 <strong data-lang="zh-CN">…`）首标签加 **`data-lang`** 属性（**不是 `lang`**），值为当前 `ctx.langKey`。自动开启条件见表下说明 |
| `expandtab`        | `true`  | 默认在 `ae` 中开启：预处理时把 tab 展开为空格；`false` 时只展开引用/列表容器前缀的 tab、**保留正文内容里的 tab 原样**（CommonMark 规范精确对齐需要它，`preset` 会设为 `false`） |
| `tablewidget`      | `true`（有效默认） | 表格增强：`true` 时完整版包 `.table-wrapper`、对齐写 `style="text-align:…"`；`false` 时两版都输出裸 `<table>`、对齐改 HTML `align` 属性（`left` 不写属性）。该键不在 `ae` 字面量里，源码以 `!1 === config.tablewidget` 判断（未定义视为开） |
| `taskwidget`       | `true`（有效默认） | 任务列表增强：`true` 时 `<ul class="task-list">`、`<li data-checked="true|false">`（不输出 `<input>`），且**只有勾选项**的文字被 `<span class="md-task-text">` 包住（未勾选项 `data-checked="false"` 后面直接是文本）；`false` 时输出标准原生禁用复选框 `<ul><li><input checked="" disabled="" type="checkbox"> done</li>`（无 `task-list` class、不带 `data-checked` 和文字 span）。不在 `ae` 字面量里，`preset` 会设为 `false` |
| `codeblocktrim`    | `true`  | 裁剪围栏代码块首尾空行以贴合标准语义；传 `false` 保留首尾空行。两个构建版本行为一致                                                  |
| `gfmsingletilde`   | `false` | 单波浪线删除线 `~文本~`。默认关闭，传 `true` 按 GFM 规范开启                                                         |
| `directives`       | `true`  | `::` 行内语法总开关。`false` 时 `::color[…]::`、`::upper[…]::`、`::qr(…)` 等按普通文本解析                      |
| `mark`             | `true`  | `==高亮==`                                                                                        |
| `subsup`           | `true`  | `H~2~O` 下标与 `x^2^` 上标（GFM 的 `~文本~` 删除线优先）                                                        |
| `hrtext`           | `true`  | `--- 文本 ---` / `*** 文本 ***` 带字分隔线                                                              |
| `callout`          | `true`  | `> [!NOTE]` 引用块标注框                                                                               |
| `deflist`          | `true`  | `术语` 换行 `: 定义` 定义列表                                                                             |
| `headingid`        | `true`  | 标题是否输出 `id`（不在 `ae` 字面量里，`!1 !== config.headingid` 判断）。`false` 时 `<hN>` 无 `id`；但目录 `<a href="#…">` 仍用计算出的 slug 生成，导致目录跳转落空，且客户端锚点按钮照常注入 |
| `linkattrs`        | `true`  | 外链是否追加 `target="_blank" rel="noopener"`。`false` 时只保留 `href` / `title`                             |
| `imgwidget`        | `true`  | 图片增强总控。`false` 时直接输出裸 `<img src alt title />`：**不加 `loading="lazy"`、也不输出图片尺寸或 `flip` 的内联 `style`**，**优先于 `zoom`**（两者都为 `false` 时以它为准；`preset` 会关掉它） |
| `codewidget`       | `true`  | 围栏代码块是否用富容器（头部、行号、复制按钮）。`false` 时输出标准 `<pre><code class="language-x">`（**未标语言时不带 `class` 属性**，输出 `<pre><code>`，两版一致；`mermaid` / `diff` / `hl=` 等分支优先级以各小节为准） |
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

另一个内部规范开关键 `htmlcomment`：源码默认值未设置（走宽松注释正则）；当传 `htmlcomment: '2024'` 或 `preset` 为 `'commonmark'` 时，HTML 注释识别切到 CommonMark 严格正则 `/^<!--(?!>|->)(?:(?!--)[\s\S])*?(?<!-)-->$/`（默认 `preset` 之外的调用行为不变）。上表 `gfmsingletilde` 同时列在上方正式配置表里，它是正式公开项；`wikilink` 与 `disallowedhtml` 是 preset 内部的补充开关。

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

预设共用的基础对象 `pe`（`html` 保持 `true`、`lazycontinuation` 设为 `true`，其余 **34 个键设为 `false`**）完整清单：

| 类别 | 设为 `false` 的键 | 关闭/设定效果 |
| --- | --- | --- |
| 非标准语法扩展 | `containers`、`directives`、`math`、`footnote`、`mark`、`subsup`、`hrtext`、`callout`、`deflist`、`wikilink` | `:::tip`、`::upper`、`$x$`、`[^1]`、`==x==`、`H~2~O`、`--- 标题 ---`、`> [!NOTE]`、定义列表、`[[foo]]` 全部按普通文本解析（**注意 Critic `{++…++}`/`{==…==}`/`{--…--}`/`{>>…<<}` 与裸下划线/插入 `@@…@@`/`++…++` 都不在 `pe`/`oe` 关闭名单里，preset 下依然生效**，已实测——所以 preset 下写裸 `++foo++` 仍会出 `<ins>`，官方测试集没有命中此组合的样例） |
| 聊天/刮卡/目录/缩写 | `chat`、`scr`、`toc`、`abbr` | 对应容器/扩展关闭（`chat`/`scr` 为空输出，`toc` 无目录，`abbr` 无缩写替换） |
| 排版与装饰增强 | `decorations`、`autocollage`、`headingline`、`dropcap`、`blanklines`、`smartypants`、`breaks`、`emoji`、`zoom` | 无动态效果/自动拼贴/标题装饰线/首字下沉/空行占位；`smartypants:false` 关弯引号、`breaks:false` 普通换行不再出 `<br>`（这两项是字节级对齐 CommonMark 的关键）、`emoji:false` 关短代码（即便加载了 EmojiConvertor 也不替换） |
| 渲染外壳与属性 | `headingid`、`linkattrs`、`imgwidget`、`codewidget`、`tablewidget`、`taskwidget`、`anchor`、`links`、`tableexport` | 标题无 `id`、链接无 `target`/`rel` 无外链图标、图片裸 `<img>`、代码块标准 `<pre><code class="language-x">`、表格裸 `<table>` 用 `align` 对齐、任务列表原生 `<input>`、无导出按钮 |
| 空白与 tab 处理 | `codeblocktrim`、`expandtab` | `codeblocktrim:false` 保留代码块首尾空行；`expandtab:false` 只展开容器前缀 tab、保留内容 tab（严格 CommonMark tab 语义） |

三个预设的差异由 `he` 对象叠加在 `pe` 之上：`commonmark` 另设 `gfm:false, autolink:false, strike:false, tasklist:false`（GFM 扩展全关，单波浪线走默认 `gfmsingletilde:false`）；`gfm-core` 设 `autolink:false, gfmsingletilde:true`（`gfm` 保持 `true`，所以表格/任务/删除线开、裸链接关、不启用 tagfilter）；`gfm` 设 `autolink:true, gfmsingletilde:true, disallowedhtml:true`。

宿主后传配置的合并顺序是：`ae` 默认 → 按 `preset` 展开预设 → 再合并宿主传入的其余配置键（键名转小写，跳过 `locked`/`env`）。所以你可以 `{ preset: 'commonmark', breaks: true }` 这样**只覆盖预设中的某一项**，而不是全被预设锁死。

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
- 普通键值转换：值 `trim()` 后小写比对，`on/true/1` → 布尔 `true`；`off/false/0` → 布尔 `false`；**其余值直接丢弃**保持原值（键名在解析时也转成了小写）。例外键 `headnumsep` / `headnumsuffix` **先于布尔转换判断**，原样取字符串（写 `headnumsep: 1` 得到的是字符串 `"1"` 没问题，写 `headnumsep: on` 得到的也是字符串 `"on"`）。
- `blankmin` 单独分支：`parseInt(n, 10)` 且 `isFinite && >= 1` 才写入（如 `blankmin: 2.5` 被解析成整数 `2`；`0`、负数、非数字丢弃）。
- `lang` 单独分支：值为空（`lang:`）直接忽略；非空时存入，应用阶段经 `ue()` 解析且**必须在内置语言表 `le[n]` 里存在**才更新 `ctx.i18n` 和 `ctx.langKey`（未知语言静默忽略）。注意 `lang` **不会写进 `ctx.config.lang`**（应用循环里专门跳过了 `"lang"` 键）。
- `reset` 分支：`ie` 只在值为 `on/true/1` 时写入内部标记 `t.__reset = true`；**写 `reset: off` / `false` 直接丢弃，既不重置也不留任何键**。触发 `__reset` 时的恢复逻辑是：`ctx.config = Object.assign({}, ae)`，再把 `ctx.hostConfig` 的非 `locked`/`env` 键（小写化键名）逐个覆盖上去，并把 `i18n`/`langKey` 按宿主 `lang`/`i18n` 重置（缺省回落 `zh-CN`）。**注意：这里不会重新展开 `preset` 预设表**——如果初始配置是靠 `preset: 'commonmark'` 得到的 `containers:false` 等，`reset` 后这些预设效果会丢失（因为 `hostConfig` 里只有字符串 `preset: 'commonmark'`，直接塞进 `config.preset` 不会让运行中重读预设）。`__reset` 执行完后，**同一个 `:::cfg` 块里其它的键仍会在后面接着应用**。
- 设置 `gfm` 会在循环结束后**联动**写入 `table`、`tasklist`、`strike`、`autolink` 四项（`void 0 !== t.gfm` 判断，用的是 `t.gfm` 原值）。`locked` 对联动完全生效：**若 `gfm` 本身在 `locked` 里，整条联动直接跳过**——推一条 `locked`（`key: 'gfm'`）警告，`config.gfm` 和四个子键全部保持原值（已实测并加入常驻回归测试）；若只锁了部分子键（如 `locked: ['table']`）而 `gfm` 未锁，则 `gfm` 正常更新、联动时仅跳过被锁的那个子键。
- `locked` 中的键在主循环里不会被文章配置修改（跳过并推 `locked` 警告，`key` 为小写键名）；`locked` 作为文章内配置键名出现时（`:::cfg` 里写 `locked: …`）在循环里被直接跳过。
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
| `isSSR`                                          | `boolean`           | **模块加载那一刻**采样的 `'undefined' == typeof window` 布尔值（存为闭包常量 `t`）。注意 `upkram-all.js` 在 Node 加载期间会临时借用 `e.window` / `e.document` 桩对象供文件顶层交互脚本挂载，并在模块导出前恢复加载前的原状（**本次修复前这些假 `global.window` / `global.document` / `global.KSMarkdown` 会永久残留在 Node 全局上，导致宿主应用里 `typeof window !== 'undefined'` 误判为浏览器**，现已修复并加入常驻回归） |
| `env`                                            | `object`            | 条件容器的环境对象                                 |
| `vars` / `macros`                                | `object`            | `:::let` 变量与宏表，宏调用时做快照/恢复                 |
| `meta`                                           | `object \| null`    | `:::meta` 的结果，`WithMeta` 变体据此返回           |
| `__warnings`                                     | `array`（两版初始均为 `[]`） | 结构化警告收集数组，`validate()` 末尾读取并去重；两版构造器均已预置空数组 |
| `codeIndex` / `chatIndex`                        | `number`            | 代码块与聊天消息的自增序号                             |
| `footnoteMap` / `footnoteDefs` / `footnoteCount` | —                   | 脚注编号、定义与总数                                |
| `refLinks` / `abbrs` / `hasAbbr`                 | `object`            | 预扫描得到的引用链接与缩写表                            |
| `headings` / `usedSlugs`                         | `array` / `object`  | 目录收集与 id 去重                               |
| `figCount` / `figIndex`                          | `number` / `object` | `figCount` 自增编号，`figIndex` 是 `U(标题 || "fig-"+编号)` slug → 编号的映射。**`tblCount`/`tblIndex` 与 fig 同构，但 `eq*` 不同构**：`eqIndex` 只注册 `eqIndex[String(num)] = num` 纯数字键，且 `eq` 块不渲染自定义标题（详见 `syntax-blocks.md` 编号引用节） |
| `headnumCounter`                                 | `number[5]`         | H2–H6 的编号计数器                              |
| `globalUsers`                                    | `object`            | 跨 `:::chat` 共享的用户定义                       |

`ctx` 里还有 `inContainer`（当前是否在容器体扫描中，供 `meta` 检查）、`headnumCounter`（长度 5 的数组 `[0,0,0,0,0]`，即上表 H2–H6 编号计数器字段）等运行态字段。`ctx` 不对外导出。想拿元数据用 `renderMarkdownWithMeta()`，想拿警告用 `validate()`。

### 渲染器分发

`RENDERERS`（源码变量名 `At`）是一张平铺的节点类型渲染表：键是 AST 节点类型字符串，值是 `(node, ctx) => string`。渲染分发函数 `St(node, ctx)` 的真实结构如下（按源码逐行核对）：

```js
function St(node, ctx) {
  if (!node) return '';
  if (node.type === 'cfg') {                    // 文章级配置节点：立即应用并提前 return
    applyArticleConfig(ctx, node.config);       // Ct(ctx, node.config)
    return (ctx.config.keepmd && node._md)
      ? '<div style="display:none" data-md="' + escapeHtml(node._md) + '"></div>'
      : '';
  }
  const fn = RENDERERS[node.type];               // At[node.type]
  if (!fn) return '';                           // 未知类型 → 空字符串
  let html = fn(node, ctx);
  if (ctx.config.langattr && html && html.charAt(0) === '<') {
    const m = html.match(/^<([a-z0-9-]+)/);
    if (m) {
      const gt = html.indexOf('>', m.index);
      // 只检查第一个开标签内部是否已含 data-lang=，注入 data-lang（不是 lang）
      if (gt > 0 && html.slice(0, gt + 1).indexOf('data-lang=') === -1)
        html = '<' + m[1] + ' data-lang="' + escapeHtml(ctx.langKey || 'zh-CN') + '"' + html.slice(1 + m[1].length);
    }
  }
  if (node.unclosed && html && html.charAt(0) === '<')
    html = html.replace(/^<([a-z]+)/,
      '<$1 data-unclosed="true" data-unclosed-label="' + escapeHtml(i18nText(ctx, 'warn.unclosedBadge')) + '"');
  if (ctx.config.keepmd && node._md && html && html.charAt(0) === '<')
    html = html.replace(/^<([a-z0-9-]+)/, '<$1 data-md="' + escapeHtml(node._md) + '"');
  return html;
}
```

要点：

- **未知类型输出空字符串，不会退化为渲染子节点**。新增节点类型时忘了注册渲染器，结果是内容**静默消失**。
- `cfg` 节点提前 return：不会走到后面的 `langattr`/`unclosed`/`keepmd` 通用注入（它自己在分支里处理 `keepmd` 的隐藏 `<div>`）。
- `langattr` 注入在 `St` 里，而子节点的渲染（`Lt` → `St`）也是逐个调 `St` 的，所以**嵌套元素也会各自拿到 `data-lang`**（只要它们输出的首标签还没含 `data-lang=`）——这就是上文说它不是"只加顶层"的原因。标签名匹配只认小写 `[a-z0-9-]`（像 `<SVG` 或自闭合 `<path/>` 若首字符大写则不匹配）。
- `unclosed` 标签注入的正则是 `/^<([a-z]+)/`（不含数字和连字符），文案取 i18n `warn.unclosedBadge`（默认「未闭合」）。注意**只有完整版有 `data-unclosed-label`**，无交互版 `upkram-ni.js` 只写 `data-unclosed="true"`（已实测）。
- `keepmd` 与 `cfg` 的 `data-md` 都是 **HTML 转义后**的原始 Markdown，回读时要先解实体。另外 `St` 处理的节点须本身带 `_md` 字段（在 `it` 里非 `fragment`/`cfg` 容器节点会写入 `n.slice(l, ue.next).join('\n')`）。
- 键名是节点类型，不等于语法名：`*x*` → `emphasis`，`**x**` → `strong`，`~~x~~` → `delete`，`---` → `thematicBreak`，`:::detail` → `detail` 渲染器键名也是 `detail`（在 `At` 表里），`::circle` → `circle`。另有两个带连字符的键 `md-u` 和 `md-ins`（在 `At` 里以加引号的字符串字面量键 `"md-u"` / `"md-ins"` 书写），分别对应 `@@…@@`（输出 `<span class="md-u">`）与裸 `++…++`（输出 `<ins class="md-ins">`）——注意裸 `++…++` 与 Critic 的 `{++…++}` 不同，它的节点类型是 `md-ins` 而不是 `criticAdd`（已实测）。

### 渲染器清单

对完整版源码扫描统计（对象字面量键——含 `"md-u"`/`"md-ins"` 两个带引号的键——与所有 `At.xxx = function` 赋值键取并集去重），`At`（`RENDERERS`）实际共有 **128 个渲染器键**（两版均平铺注册全部 128 个渲染函数）。完整清单按字母序如下（已脚本比对与源码 128 键集合完全一致）：

```text
abbr alignBlock alignBlockInline alt anchor audio badge bg blankLines blockquote blur
blurBlock box break btnImgBlock btnimg callout cap chartbar chartline chat chatMsg
chatQuote chatSys circle cmd code codeBlock collage colorSpan compare copy copyBlock
criticAdd criticComment criticDel criticHighlight criticReplace cross cursor date
definitionList delete detail dl dot dropcap echo emoji emphasis eqBlock eqRef figRef
figure fill flag flashcard flashcards footnoteRef fragment game ghr goto grid heading
hei hrText html htmlBlock image inlineCode kanban key keyBlock lang link linkCard list
listItem lower mark marker mathBlock mathInline mcq md-ins md-u mdComment neon note
paragraph path pbar pn qr ref root row ruby saq say score scrBlock shadow shake stamp
strong style styleBlock sub sup swipe table tabs tblBlock tblRef term text thematicBreak
timeline toc tree upper vert video vote wave wikiLink
```

原文档旧清单只有约百来个键，漏了 `fill`、`style`、`box` 等具体键；且声称"代码里的 `RENDERERS` 平表只有少量渲染函数，其余形态复用渲染器"是错的——128 种节点类型在 `At` 里**各有独立注册的渲染函数**（比如 `:::box` → `At.box`、`:::style` → `At.styleBlock`、行内填空 → `At.fill`、投票 → `At.vote`、`@@…@@` → `At["md-u"]`），并不是只注册十来个通用壳函数。解析规则（块级 `it`、行内 `$e` 规则表）负责把源码变成带 `type` 的节点，渲染阶段则由 `At[type]` 一对一负责。

### 扩展点

按介入成本从低到高：

1. **配置层**：优先找现成的键（`zoom`、`imgwidget`、`anchor`、`hljs`、`decorations`、`containers`…），多数需求不用写代码。
1. **插件层**：`usePlugin({ name, renderers, before, after })` 覆盖任意渲染器、追加前后钩子，抛错会被捕获并降级到内置实现，见 [插件](#usepluginplugin-listplugins)。这是官方扩展点，不需要 fork。
1. **CSS 层**：覆盖 `.md-*` class，见[自定义](./rendering.md#自定义)。
1. **后处理**：对 `renderMarkdown()` 的字符串做 DOM 解析再改写。
1. **fork 源码**：直接改 `upkram-*.js` 里的 `RENDERERS`（它是模块作用域内的平表，没有导出），升级时要重新合并——最后手段。

`RENDERERS` 本身没有导出；要替换某个节点的输出，用插件的 `renderers` 键即可。
