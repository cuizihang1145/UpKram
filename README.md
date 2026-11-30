<p align="center">  
  <img src="https://gcore.jsdelivr.net/gh/cuizihang1145/UpKram@main/docs/logo.svg" alt="UpKram" width="120">  
</p>

<h1 align="center">UpKram</h1>

<p align="center">
  <img src="https://img.shields.io/badge/CommonMark-100%25-2ea44f?style=flat-square" alt="CommonMark 100%">
  <img src="https://img.shields.io/badge/GFM-100%25-2ea44f?style=flat-square" alt="GFM 100%">
  <img src="https://img.shields.io/badge/dependencies-0-2ea44f?style=flat-square" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/tests-1245-2ea44f?style=flat-square" alt="1245 Tests">
  <img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="MIT License">
</p>

<p align="center">一个"直接出成品页面"的 Markdown 解析器</p>

<p align="center">  
  <img src="https://gcore.jsdelivr.net/gh/cuizihang1145/UpKram@main/docs/screenshots/01-writing.png" alt="技术写作渲染效果：标题、提示块、表格、进度条、代码外壳、引用" width="720">  
</p>

<p align="center">  
  <img src="https://gcore.jsdelivr.net/gh/cuizihang1145/UpKram@main/docs/screenshots/02-components.png" alt="交互组件渲染效果：聊天、投票、测验、看板" width="720">  
</p>

<p align="center">  
  <img src="https://gcore.jsdelivr.net/gh/cuizihang1145/UpKram@main/docs/screenshots/03-diagrams.png" alt="图表与数学渲染效果：KaTeX 公式、柱状图、文件树、Mermaid 流程图" width="720">  
</p>

<p align="center">  
  <img src="https://gcore.jsdelivr.net/gh/cuizihang1145/UpKram@main/docs/screenshots/04-structure.png" alt="文档结构渲染效果：折叠标题、锚点、任务列表、定义列表、可排序表格、脚注" width="720">  
</p>

<p align="center">  
  <img src="https://gcore.jsdelivr.net/gh/cuizihang1145/UpKram@main/docs/screenshots/05-extensions.png" alt="扩展语法渲染效果：提示块、行内指令、彩虹时间线、可翻转闪卡" width="720">  
</p>

> 以上五张图均由真实的 `upkram-all.js` + `upkram-all.css` 渲染，并加载了 Font Awesome、highlight.js、KaTeX、Mermaid、emoji-js 等全部可选依赖；生成脚本见 `docs/showcase-01.html` ～ `docs/showcase-05.html`。

**一个"直接出成品页面"的 Markdown 解析器。** 解析核心没有任何第三方运行时依赖，一次渲染即可得到带目录、提示块、代码高亮外壳、图表、脚注、数学公式与交互组件的 HTML。

UpKram 不是最小实现，也不是 CommonMark 的逐条复刻。它把三类东西放进同一个库：

- **标准 Markdown 与 GFM**：标题、段落、列表、引用、表格、任务列表、删除线、自动链接、脚注。
- **技术写作方言**：87 种 `:::` 容器、44 个 `::` 行内指令、127 个节点渲染器，外加变量/宏、图表编号与交叉引用、Critic 标记、定义列表。
- **成品页面能力**：标题折叠与锚点、代码复制/折叠/换行、目录联动、图片灯箱、Mermaid 缩放、表格排序与 CSV 导出、测验/投票/闪卡。

> 设计取向：**默认输出"能直接看的页面"，而不是"最纯净的 HTML"**。需要标准、干净、无增强的输出时，使用 `preset: 'commonmark'`（一键规范模式）；GFM 用 `preset: 'gfm'`。

---

## 特性

- **双构建**：`upkram-all.js` 自带浏览器交互；`upkram-ni.js` 只做解析与渲染，适合 SSR 与静态站点。
- **零打包依赖**：仓库不 require/import 任何第三方包；KaTeX、Mermaid、highlight.js、EmojiConvertor 都是**可选**的浏览器全局对象，缺失时自动降级（见[安装](#安装)）。
- **语义化输出**：标题/段落/列表/表格使用标准标签，增强组件用 `.md-*` / `.chat-*` 命名空间，不污染业务 class。
- **确定性 ID**：不传 `seed` 时按文档内容做 FNV-1a 哈希，同一输入永远得到同一份 HTML，SSR 与客户端不会错位。
- **文章级配置**：`:::cfg` 可以在文档内部改配置，`locked` 可以禁止文章改宿主关心的键。
- **10 种界面语言**：`zh-CN / en / zh-TW / ja / ko / de / fr / es / pt-BR / ru`，每种 103 条词条，支持复数规则与逐条覆盖。
- **可校验**：`validate()` 返回未闭合容器、宏递归、引用缺失、校验和长度等结构化警告；`validateSecurity()` 额外检查不安全 URL、图片地址与二维码隐私风险。
- **结构化 API**：`parseToAst()` / `tokenizeInline()` 输出递归冻结的只读 AST / Token 树，节点带源码位置；`lintMarkdown()` 基于它做写作质量检查，`usePlugin()` 允许覆盖渲染器。
- **npm 包**：`import`/`require` 均可用，附 TypeScript 类型声明；默认走无交互版，`upkram/all` 走完整版。
- **默认安全边界清晰**：`html:false` 转义原始 HTML，链接协议白名单，图片协议白名单；但**默认 `html:true` 不消毒**，处理用户内容必须显式关闭。

---

## 目录

- [特性](#特性)
- [安装](#安装)
- [快速开始](#快速开始)
- [命令行](#命令行)
- [文件与构建](#文件与构建)
- [API](#api)
- [配置](#配置)
- [输出结构](#输出结构)
- [语法参考](#语法参考)
- [浏览器交互](#浏览器交互)
- [样式与主题](#样式与主题)
- [国际化](#国际化)
- [安全](#安全)
- [确定性与缓存](#确定性与缓存)
- [内部实现](#内部实现)
- [兼容性](#兼容性)
- [性能](#性能)
- [已知限制](#已知限制)
- [常见问题](#常见问题)
- [许可证](#许可证)

---

## 安装

### 直接引入

资源文件只有三个，复制到项目里即可：

```html
<link rel="stylesheet" href="/assets/upkram-all.css">
<script src="/assets/upkram-all.js"></script>

<article id="doc"></article>
<script>
  KSMarkdown.mountMarkdown(document.getElementById('doc'), '# 标题\n\n正文。');
</script>
```

`mountMarkdown(root, markdown, config?)` 会**先渲染再绑定交互**，并给 `root` 加上 `markdown-body` class。这是浏览器端最省事、也最不容易出错的用法。

### Node.js

```js
const UpKram = require('./upkram-all.js');

const html = UpKram.renderMarkdown('# 标题\n\n段落。');
```

只做服务端渲染时用无交互版：

```js
const { renderMarkdown, validate } = require('./upkram-ni.js');
```

两个文件都是 IIFE + CommonJS 导出：`module.exports` 可用，浏览器里挂到 `window.KSMarkdown`。另外提供 ESM 包装（`upkram.mjs`、`upkram-ni.mjs`、`upkram-all.mjs`），`"type": "module"` 的项目可直接 `import`。

### npm / CDN

已发布到 npm：`npm install upkram`。默认入口是无交互版 `upkram-ni.js`（`require('upkram')` / `import 'upkram'`），完整版走 `upkram/all`；附 TypeScript 类型声明，CSS 走 `upkram/upkram-all.css`（另有 `upkram-fa.css`、`upkram-nofa.css`）。要求 Node.js ≥ 14（`engines` 已声明）；装包后带 `upkram` 命令，见[命令行](#命令行)。

不用 npm 时还有两种做法：

1. 复制文件到项目（最稳）。
2. jsDelivr 的 GitHub 直链：`https://gcore.jsdelivr.net/gh/cuizihang1145/UpKram@main/upkram-all.js`（`gcore` / `fastly` / `cdn` 三个节点等价，国内建议 `gcore` 或 `fastly`）。仓库是公开的，直链可直接用；`@main` 永久指向 main 分支，内容随日常提交更新（jsDelivr 有缓存，更新可能有短暂延迟）。国内网络访问 jsDelivr 可能不稳，生产环境建议走 npm 或方式 1。

### 可选依赖

这是使用前最需要弄清的一件事：**UpKram 的解析核心没有依赖，但"完整视觉与交互"依赖若干可选资源。**

| 能力         | 需要的资源                             | 缺失时的行为                                                                      |
| ---------- | --------------------------------- | --------------------------------------------------------------------------- |
| 代码语法高亮     | `highlight.js`（全局 `hljs`）         | 代码仍按行渲染、可复制/折叠/换行，但没有着色；diff 行标记改用内置回退                                      |
| 数学公式       | `KaTeX`（全局 `katex`）               | 输出 `<span class="math-inline" data-tex="…">`，页面显示 `$…$` 原文；`initMath` 也不会生效 |
| Mermaid 图表 | `mermaid`（全局 `mermaid`）           | 输出 `<div class="mermaid">`，内部是源码文本                                          |
| Emoji 短代码  | `emoji-js`（全局 `EmojiConvertor`）   | `:smile:` 保持字面量，不转换                                                         |
| 图标         | Font Awesome 6/7（`.fas` / `.fab`） | `<i>` 为空，图标不显示；文字与布局不受影响                                                    |
| 字体         | Inter、JetBrains Mono              | 回退到系统字体栈，排版仍然可用                                                             |
| GitHub 仓库卡 | 浏览器 `fetch` + `api.github.com`    | 显示"无数据"静态卡片，链接仍可点                                                           |
| 二维码        | `api.qrserver.com`                | 图片裂开（`::qr` 不内置编码器）                                                         |
| 视频         | YouTube / Bilibili / Vimeo 域名     | iframe 空白，需要网络与目标站可访问                                                       |

推荐的引入顺序（**Emoji 必须在渲染前加载**，KaTeX 建议在渲染前加载）：

```html

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">


<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>


<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex/dist/katex.min.css">
<script src="https://cdn.jsdelivr.net/npm/katex/dist/katex.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/katex/dist/contrib/mhchem.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid/dist/mermaid.min.js"></script>
<script>if (window.mermaid) mermaid.initialize({ startOnLoad: false });</script>


<script src="https://cdn.jsdelivr.net/npm/emoji-js/lib/emoji.min.js"></script>


<link rel="stylesheet" href="upkram-all.css">
<script src="upkram-all.js"></script>
```

只有 KaTeX 与 Emoji 会改变**服务端渲染结果**；`hljs` 和 `mermaid` 只影响浏览器端的后处理。这一点决定了 SSR 场景该在什么时候加载它们。

---

## 快速开始

### 浏览器：一步到位

```html
<article id="doc"></article>
<script>
  const md = `
# 标题

:::tip 提示
支持 **Markdown** 与扩展容器。
:::
`;
  KSMarkdown.mountMarkdown(document.getElementById('doc'), md);
</script>
```

### 浏览器：手动渲染 + 绑定

内容已经由服务端生成时，不要再调用 `mountMarkdown()`——它会**重新渲染并覆盖**容器内容。正确做法是渲染后手动初始化：

```js
const el = document.getElementById('doc');
el.innerHTML = htmlFromServer;
el.classList.add('markdown-body');

KSMarkdown.initImageLazyLoad(el);
KSMarkdown.initCodeHighlight(el);
KSMarkdown.initMath(el);
KSMarkdown.initMermaid(el);
```

完整版没有导出"只绑定标题折叠"的公开 API；需要折叠与目录联动时，直接用 `mountMarkdown(el, md)`。

### Node.js / SSR

```js
const { renderMarkdown } = require('./upkram-ni.js');

const html = renderMarkdown(md, {
  html: false,        // 不可信内容必须关
  seed: 'post-42',    // 固定 ID 前缀
  lang: 'zh-CN'
});
```

在 `html:false` 下输出不含任何 `<script>`（原始 HTML 被转义成文本）；默认 `html:true` 时源文档里的 `<script>` 会原样输出，SSR 场景务必显式关闭。交互由客户端接管。

### 静态站点

构建时调用 `renderMarkdown()`，把 HTML 写进模板；运行时不加载 `upkram-all.js`，只保留 CSS。前提是页面不需要标题折叠、代码复制、灯箱这些交互。

---

## 命令行

`bin/cli.js` 带 shebang，装包后可直接用 `upkram` 命令，也能用 Node 直接跑。

```bash
# 文件 → stdout
upkram README.md > README.html
node bin/cli.js README.md > README.html

# stdin → stdout
cat post.md | upkram
echo '# hi' | upkram --preset gfm

# 直接写文件
upkram post.md -o post.html

# 包成完整 HTML 文档
upkram post.md -s --title "Post" --css upkram-all.css -o post.html
```

| 参数 | 说明 |
| --- | --- |
| `-o, --output <file>` | 写入文件；不传则写 stdout |
| `-p, --preset <name>` | `commonmark` / `gfm-core` / `gfm`，输出标准 HTML |
| `--gfm` / `--commonmark` | 预设简写 |
| `-s, --standalone` | 包成完整 HTML 文档（`<!DOCTYPE html>` …） |
| `--title <text>` | `--standalone` 的 `<title>`，默认取输入文件名 |
| `--css <href>` | `--standalone` 的样式表 `<link>` |
| `-h, --help` / `-v, --version` | 帮助 / 版本号 |

CLI 走无交互构建（`upkram-ni.js`），零依赖，`engines` 要求 Node.js ≥ 14。文件读不到、参数非法或渲染抛错时写 stderr 并以退出码 1 结束；`--help`、`--version` 输出到 stdout。

---

## 文件与构建

| 文件               | 名称   | 说明                             |
| ---------------- | ---- | ------------------------------ |
| `upkram-all.js`  | 完整版  | 解析 + 渲染 + 全部浏览器交互初始化           |
| `upkram-ni.js`   | 无交互版 | 只解析与渲染；导出更少，体积更小               |
| `upkram-all.css` | 样式表  | 两版共用，正文规则以 `.markdown-body` 为根 |

### 导出 API 差异

| API                                              | `upkram-all.js` | `upkram-ni.js` |
| ------------------------------------------------ | :-------------: | :------------: |
| `renderMarkdown`                                 |        ✓        |        ✓       |
| `renderMarkdownWithMeta`                         |        ✓        |        ✓       |
| `parseToAst`                                     |        ✓        |        ✓       |
| `tokenizeInline`                                 |        ✓        |        ✓       |
| `validate`                                       |        ✓        |        ✓       |
| `validateSecurity`                               |        ✓        |        ✓       |
| `lintMarkdown` / `lintRules`                     |        ✓        |        ✓       |
| `usePlugin` / `listPlugins`                      |        ✓        |        ✓       |
| `countWords`                                     |        ✓        |        ✓       |
| `markdownToPlainText`                            |        ✓        |        ✓       |
| `VERSION`                                        |        ✓        |        ✓       |
| `initScrollFade`                                 |        ✓        |        ✓       |
| `mountMarkdown`                                  |        ✓        |        —       |
| `initImageLazyLoad` / `initVideoLazyLoad`        |        ✓        |        —       |
| `initCodeHighlight` / `initMath` / `initMermaid` |        ✓        |        —       |
| `openLightbox`                                   |        ✓        |        —       |
| `simpleHtmlToMarkdown`                           |        ✓        |        —       |

浏览器全局：

- 两版都挂 `window.KSMarkdown`，指向当前构建的 API 对象；两版共有的键是 `renderMarkdown`、`renderMarkdownWithMeta`、`parseToAst`、`tokenizeInline`、`validate`、`validateSecurity`、`lintMarkdown`、`lintRules`、`usePlugin`、`listPlugins`、`markdownToPlainText`、`countWords`、`initScrollFade`、`VERSION`。
- 只有无交互版额外挂一个裸的 `window.renderMarkdown`，它就是 `window.KSMarkdown.renderMarkdown` 本身。完整版不设这个全局，所以同一段调用代码在完整版里要写成 `window.KSMarkdown.renderMarkdown`。
- 完整版的 `window.KSMarkdown` 另有 `mountMarkdown`、`openLightbox`、`initImageLazyLoad`、`initVideoLazyLoad`、`initCodeHighlight`、`initMath`、`initMermaid`、`simpleHtmlToMarkdown`；这些在无交互版里不存在。


### 两版输出差异

这一点经常被忽略：两版**不只是差交互绑定，HTML 也不完全一样**。无交互版省掉了"为交互准备的包装层"。

| 输出                                                    | `upkram-all.js`                                          | `upkram-ni.js`                                                                         |
| ----------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 代码块                                                   | `.code-block-wrapper` + 头部（统计、三按钮）+ 行号                   | `<pre data-meta>` + `<code class="language-x">`；带 `[!code …]` 标记或 `hl=` 时升级成简化 wrapper |
| 图片                                                    | `<span class="img-placeholder has-alt">` + 加载指示 + alt 文本 | 裸 `<img loading="lazy">`                                                               |
| 表格                                                    | `<div class="table-wrapper">` + `<table>`                | 裸 `<table>`                                                                            |
| `:::ghr`                                              | 加载占位（`ghr-loading`）                                      | 静态卡片 `<a class="md-ghr md-ghr-static">`                                                |
| `!video`                                              | `<video … alt="标题">`                                     | `<video …>`（无 `alt`）                                                                   |
| 标题 / 目录 / callout / tabs / mcq / kanban / tree / 公式占位 | 一致                                                       | 一致                                                                                     |

也就是说：`upkram-ni.js` 的输出**不能直接套用完整版的交互样式假设**——没有 `.table-wrapper` 就没有横向渐隐与导出按钮，没有 `.img-placeholder` 就没有灯箱入口。要做"服务端渲染 + 客户端增强"，两种做法：

1. 服务端也用 `upkram-all.js` 渲染（它同样导出 `renderMarkdown`），客户端拿到带包装层的 HTML 后逐个调用 `init*` 绑定交互。
2. 服务端用 `upkram-ni.js`，接受没有包装层，只用纯 CSS 展示。

---

## API

### `VERSION`

```js
import { VERSION } from 'upkram';   // '1.0.7'
window.KSMarkdown.VERSION;          // '1.0.7'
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
2. `\r\n` 与 `\r` 统一为 `\n`。
3. 文档**开头**的 `---…---` 块会被删除，它不是元数据来源（元数据只认 `:::meta`）。结束行允许是文件最后一行、没有尾随换行，详见 [Front matter](#front-matter)。
4. 先预扫描链接引用定义，再解析块级，再渲染内联。
5. 脚注定义在渲染结束后统一追加到 `<div class="footnotes">`。
6. 输出 HTML 里连续 3 个以上换行会被压成 2 个（纯字符串整理，不影响 `.md-blank-line` 占位的高度）。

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

节点带 `type` 与对应属性（例如 `heading.depth` / `heading.id`、`link.href` / `link.title` / `link.autolink`），`children` 是子节点数组；`:::` 容器、行内指令等 UpKram 扩展语法也会出现在树里。每个节点还带一个 `position: { start, end }`，其中 `start` / `end` 都是 `{ line, column, offset }`（行号与列号从 1 起、offset 从 0 起）；区间覆盖完整语法标记（标题含 `#`、强调含 `**`、引用含 `>`、围栏代码块含首尾围栏），`root` 从 `1:1 / offset 0` 到文末，可直接用于编辑器选区与 Source Map。整棵树递归冻结，不能修改；解析异常时返回带 `error.message` 的空 `root`，不抛出。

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
| `ref-invalid-list`  | `::ref` 使用了逗号列表（如 `fig:1,3`），指令原样输出      | `kind`、`key`               |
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
| `unsafe-url`      | `href` / `url` / `verify` / `src` 命中协议黑名单；图片 `src` 只允许安全协议与 `data:image/png\|gif\|jpeg\|webp`（SVG 数据 URI 也算不安全） | `attribute`、`value` |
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

`options` 支持 `{ rules: ['imageAlt', ...] }`（只跑指定规则）与 `{ severity: { imageAlt: 'error' } }`（覆盖级别）。CLI：`node bench/lint.js file.md [--rules=...] [--json]`；退出码在有 `error` 级诊断时为 1。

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

注册插件，返回卸载函数。插件只影响显式注册的实例，不传插件时渲染与旧版逐字节一致。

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

### `simpleHtmlToMarkdown(html)`

覆盖常见标签（标题、段落、列表、引用、表格、代码、图片、链接、音视频、`:::` 容器的一部分）。它面向"把渲染结果转回可编辑源码"，**不保证往返完全一致**：自定义 class、内联样式、事件属性都会丢失。

---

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
| `zoom`             | `true`  | 图片是否包 `.img-placeholder`（懒加载 + 灯箱）。`false` 时输出裸 `<img loading="lazy">`。仅完整版有效，无交互版永远输出裸 `<img>` |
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
| `decorations`      | `true`  | 14 种动态文字效果（其余行内指令不受此键控制）                                                                        |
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
| `directives`       | `true`  | `::name[…]::` 行内指令总开关。`false` 时 `::color[…]::`、`::upper[…]::`、`::qr[…]::` 等按普通文本解析                      |
| `mark`             | `true`  | `==高亮==`                                                                                        |
| `subsup`           | `true`  | `H~2~O` 下标与 `x^2^` 上标（GFM 的 `~文本~` 删除线优先）                                                        |
| `hrtext`           | `true`  | `--- 文本 ---` / `*** 文本 ***` 带字分隔线                                                              |
| `callout`          | `true`  | `> [!NOTE]` 引用块标注框                                                                               |
| `deflist`          | `true`  | `术语` 换行 `: 定义` 定义列表                                                                             |
| `headingid`        | `true`  | 标题是否输出 `id`。`false` 时 `<h1>` 无 `id`（目录内部仍可计算锚点）                                                  |
| `linkattrs`        | `true`  | 外链是否追加 `target="_blank" rel="noopener"`。`false` 时只保留 `href` / `title`                             |
| `imgwidget`        | `true`  | 图片是否包 `.img-placeholder` 壳并加 `loading="lazy"`。`false` 时输出裸 `<img src alt title />`                    |
| `codewidget`       | `true`  | 围栏代码块是否用富容器（头部、行号、复制按钮）。`false` 时输出标准 `<pre><code class="language-x">`                        |


### 规范测试开关

下面三个键是**可选的内部开关**，源码默认值保持原行为，不改任何既有可配置项：

| 键                | 规范取值    | 源码默认行为                            |
| ---------------- | ------- | --------------------------------- |
| `wikilink`       | `false` | Wiki 链接 `[[foo]]` 默认开启；关闭后按普通文本解析 |
| `disallowedhtml` | `true`  | GFM 禁止的原始 HTML 标签默认原样保留；开启后按规范转义  |
| `gfmsingletilde` | `true`  | 单波浪线删除线默认关闭（`false`），仅 GFM 扩展章节开启 |

普通调用**不必手动传这些键**：用 `preset: 'commonmark' / 'gfm-core' / 'gfm'` 即可一键获得规范语义（见[一键规范模式](#一键规范模式-preset)）。规范套件的传参与结果见[兼容性](#兼容性)。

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
| `lang`   | 界面语言，不区分大小写（见[国际化](#国际化)）                                                       |
| `i18n`   | 对象，按 key 覆盖任意词条；传字符串时当作语言用                                                      |
| `env`    | 条件容器使用的环境对象，如 `{ mode: 'print', lang: 'de', role: 'admin', roles: ['editor'] }` |
| `locked` | 配置键数组，禁止文章内 `:::cfg` 修改这些键                                                      |
| `preset` | `'commonmark'` / `'gfm-core'` / `'gfm'`，一键切换规范模式（见下）                              |

### 一键规范模式 `preset`

```js
renderMarkdown(md, { preset: 'commonmark' }); // CommonMark 0.30 口径
renderMarkdown(md, { preset: 'gfm-core' });   // GFM 核心章节（不含扩展章节的裸链接/危险 HTML）
renderMarkdown(md, { preset: 'gfm' });        // GFM 完整口径（含扩展章节）
```

三个预设把规范语义开关和**输出纯净度**一起设到位：`lazycontinuation:true`、`wikilink:false`，并关闭所有非标准语法与渲染增强（见下表）。不同点只在：

| 预设             | `gfm`  | `autolink` | `gfmsingletilde` | `disallowedhtml` | 用途                     |
| -------------- | ------ | ---------- | ---------------- | ---------------- | ---------------------- |
| `'commonmark'` | `false`| `false`    | 默认（`false`）       | 默认                | CommonMark 0.30 全部 652 例  |
| `'gfm-core'`   | 默认    | `false`    | `true`           | 默认                | GFM 核心章节（编号 < 622）   |
| `'gfm'`        | 默认    | `true`     | `true`           | `true`           | GFM 全部 677 例          |

预设额外把这些键设为 `false`，所以输出是**标准 HTML**，不依赖任何自定义判定器：

| 类别 | 键 | 关闭后 |
| --- | --- | --- |
| 非标准语法 | `containers`、`directives`、`math`、`footnote`、`mark`、`subsup`、`hrtext`、`callout`、`deflist` | `:::tip`、`$x$`、`[^1]`、`==x==`、`H~2~O`、`--- 标题 ---`、`> [!NOTE]`、定义列表全部按普通文本解析 |
| 渲染增强 | `headingid`、`linkattrs`、`imgwidget`、`codewidget` | 标题无 `id`、链接无 `target`/`rel`、图片无懒加载壳、代码块为标准 `<pre><code class="language-x">` |

`commonmark` 预设另把 `strike`、`tasklist` 设为 `false`（CommonMark 没有删除线和任务列表）；`gfm-core` / `gfm` 保留这两项，因为它们属于 GFM 规范。`gfm:false` 会联动关掉表格、任务列表、删除线、裸链接。`html` 保持默认（`true`）——规范里的原始 HTML 例子必须原样保留，关掉会挂规范测试。

预设的语义由**源码内置**，不新增也不修改任何配置项默认值；不传 `preset` 时渲染结果与旧版逐字节一致。规范套件的适配层现在只传 `{preset:'commonmark'}` 与 `{preset:'gfm-core'/'gfm'}`，即可复现[兼容性](#兼容性)一节的 100%。需要更细粒度时仍可显式传配置覆盖预设里的单个键。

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

---

## 输出结构

UpKram 的输出分三层：语义结构、增强包装、私有组件。

### 语义结构

标题、段落、列表、引用、表格、链接、图片、强调使用标准标签：

```html
<h1 id="hello">Hello</h1>
<p>文本</p>
<ul><li>项目</li></ul>
<blockquote><p>引用</p></blockquote>
<table>…</table>
```

标题 id 由行内文本生成，规则依次是：

1. 转小写、去首尾空白。
2. 把空白与一批标点（`，。、！？；：""''《》【】·—…` 与 ASCII 标点）替换成 `-`。
3. 丢弃剩下的"非 Unicode 字母、非数字、非组合符号、非 `_`、非 `-`"字符（`/[^\p{L}\p{N}\p{M}_-]/gu`）。表情符号、数学符号、装饰字符都会在这一步消失，但字母的附标（越南语、梵文等）作为 `\p{M}` 保留。
4. 合并连续的 `-`，去掉首尾 `-`。
5. 结果为空时用 `section`。
6. 与已有 id 重名时追加 `-2`、`-3`，**显式 `{#id}` 也参与去重**。

```html
<h2 id="中文标题">中文标题</h2>
<h2 id="hello-world-你好">Hello, World! 你好</h2>
<h2 id="a-2">A</h2>          
```

因为第 3 步是 Unicode 感知的，任何有字母系统的语言都能拿到有意义的 id：

```html
<h2 id="テスト">テスト</h2>
<h2 id="привет-мир">Привет мир</h2>
<h2 id="안녕하세요">안녕하세요</h2>
<h2 id="สวัสดี">สวัสดี</h2>
```

纯符号标题（`## ---`、`## . . .`）在第 5 步落到 `section`；带显式 `{#id}` 时以显式值为准，只做去重。

### 增强包装

| 原始结构                   | 输出                                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 围栏代码块（`upkram-all.js`） | `<div class="code-block-wrapper">` + 语言标签、行列统计、换行/复制/折叠按钮 + `.code-block-body`                                                      |
| 围栏代码块（`upkram-ni.js`）  | 默认是 `<pre data-meta="…"><code class="language-js">`；**只有带 `[!code …]` 行标记时才**升级成 wrapper（无按钮组，只有复制按钮）                               |
| 普通图片（完整版）              | `<span class="img-placeholder has-alt">` + 加载指示 + `<img loading="lazy">` + alt 文本                                                   |
| 表格（完整版）                | `<div class="table-wrapper">` 包裹 `<table>`，可带导出按钮                                                                                   |
| 提示容器                   | `<div class="md-callout md-callout-tip" data-callout="tip">`                                                                        |
| 标题                     | 自动 `id`，可选 `data-hd`、`data-fold`、`.md-h-num`                                                                                        |
| 目录                     | `<nav class="md-toc">` + 头部按钮 + 嵌套 `<ul>`                                                                                           |
| 外部链接                   | `<a target="_blank" rel="noopener">` + 尾随 `<i class="fas fa-arrow-up-right-from-square md-ext-link-icon">`；页内 `#anchor` 不加 `target` |
| 页内锚点链接                 | `<a href="#a">`，无 `target`、无外链图标                                                                                                    |

### 典型组件结构

标题：

```html
<h2 id="a" data-hd="^" data-fold="1">
  <span class="md-h-num">1</span> 标题
</h2>
<div class="md-h-sub">副标题</div>
```

代码块（`upkram-all.js`，任意围栏都会包装）：

```html
<div class="code-block-wrapper" id="cbw-code-<stamp>-0"
     data-meta="hl=2" data-lang="js">
  <div class="code-block-header">
    <span class="lang-label"><i class="fab fa-js"></i>JavaScript</span>
    <span class="code-stats">
      <span title="12 行"><i class="fas fa-bars"></i>12</span>
      <span title="40 列"><i class="fas fa-text-width"></i>40</span>
      <span title="320 字符"><i class="fas fa-font"></i>320</span>
    </span>
    <span class="header-actions">
      <button class="wrap-btn" data-target="cbw-code-<stamp>-0" title="换行/滚动切换">…</button>
      <button class="copy-btn" data-copy="code-<stamp>-0" title="复制代码">…</button>
      <button class="collapse-btn" data-target="cbw-code-<stamp>-0" title="折叠">…</button>
    </span>
  </div>
  <div class="code-block-body-wrapper">
    <div class="code-block-body" id="code-body-code-<stamp>-0">
      <span class="code-line"><span class="line-number">1</span><span class="hljs">…</span></span>
    </div>
  </div>
</div>
```

代码块（`upkram-ni.js`，无 `[!code …]` 标记、也没有 `hl=` 时的默认形态）：

```html
<pre data-meta="title=app.js"><code class="language-js">…</code></pre>
```

同一份输入在无交互版里带 `[!code highlight]` 标记或写了 `hl=` 时，会变成上面那种 wrapper 的简化版：保留 `.lang-label` 与复制按钮，没有统计与换行/折叠按钮，`hl=` 的行照样带 `data-hl="1"`。

表格（完整版；无交互版直接是 `<table>`，没有这一层）：

```html
<div class="table-wrapper">
  <table data-sortable="1">
    <caption>月度统计</caption>
    <thead><tr><th style="text-align:left;">A</th></tr></thead>
    <tbody><tr><td style="text-align:left;">1</td></tr></tbody>
  </table>
</div>
```

目录：

```html
<nav class="md-toc">
  <div class="md-toc-header">
    <span class="md-toc-title">目录</span>
    <button class="md-toc-global-btn"><i class="fas fa-chevron-up"></i> <span>收起</span></button>
  </div>
  <div class="md-toc-content">
    <ul><li><div class="md-toc-item">
      <span class="md-toc-toggle"></span><span class="md-toc-marker"></span>
      <a href="#section">章节</a>
    </div>…</li></ul>
  </div>
</nav>
```


### DOM 属性速查

输出里的 `data-*` 大致分四类：定位、状态、配置回读、交互载荷。做自定义样式或二次开发时，优先依赖这些属性，而不是压缩后的 class 顺序。

两版不是全都产出同一批属性，下表用标记区分：**†** 只在完整版（`upkram-all.js`）出现，因为无交互版根本没有那层包装；**※** 由客户端脚本在挂载/渲染后写入，`renderMarkdown()` 的返回值里查不到。

| 属性                                         | 出现位置                             | 含义                      |
| ------------------------------------------ | -------------------------------- | ----------------------- |
| `data-lang`                                | 代码块、语言标签、日期、带 `langattr` 的顶层元素   | 语言标识                    |
| `data-meta`                                | 代码块 wrapper / `<pre>`            | 原始围栏 meta 字符串           |
| `data-nohl` †                              | 代码块 wrapper                      | `"1"` 表示跳过高亮            |
| `data-hl` / `data-focus`                   | `.code-line`                     | 高亮行 / 聚焦行               |
| `data-diff`                                | `.code-line`                     | `"add"` / `"del"`       |
| `data-status`                              | `.code-line`                     | `"error"` / `"warning"` |
| `data-word`                                | `.code-line`                     | `word:xxx` 的关键字         |
| `data-fold`                                | 标题                               | `"1"` 初始折叠，`"0"` 初始展开   |
| `data-fold-key` ※                          | 标题（初始化后）                         | 本次挂载的随机折叠组 key          |
| `data-hd`                                  | 标题、目录项                           | 标记字符 `^!~?*`            |
| `data-checked`                             | 任务列表项                            | `"true"` / `"false"`    |
| `data-tip`                                 | 术语、注释、缩写、脚注引用、`:::scr`           | 悬浮提示文本                  |
| `data-copy`                                | 复制按钮/文本、下载卡校验和                   | 要复制的文本                  |
| `data-options`                             | `::alt`                          | `\|` 分隔的候选文本            |
| `data-hover`                               | `:::detail_`                     | `"1"` 表示悬停展开            |
| `data-repo` / `data-footer` †              | `:::ghr`                         | 仓库名与底部说明                |
| `data-src` / `data-md`                     | Mermaid（`data-md` 的 keepmd 用法 †） | 原始源码                    |
| `data-ratio` / `data-color` / `data-tip`   | `:::scr`                         | 刮开阈值、涂层色、提示             |
| `data-cols`                                | `:::grid` / `:::kanban`          | 列数                      |
| `data-split` / `data-reverse`              | `:::row`                         | 分栏比例与方向                 |
| `data-shape`                               | `:::box`                         | `square` / `round`      |
| `data-sortable`                            | `<table>`                        | 可排序                     |
| `data-no-export` †                         | `.table-wrapper`                 | 不生成导出按钮                 |
| `data-unclosed`                            | 未闭合容器                            | 结构错误标记                  |
| `data-unclosed-label` †                    | 未闭合容器                            | 本地化的「未闭合」徽标文字           |
| `data-tab` / `data-panel`                  | 标签页                              | 按钮与面板的对应关系              |
| `data-audio-subs` †                        | 音频卡                              | 字幕文件地址                  |
| `data-flip`                                | 闪卡                               | 是否允许翻转                  |
| `data-multi` / `data-sel` / `data-correct` | 选择题                              | 多选、已选、正确项               |
| `data-cur`                                 | 卡片堆                              | 当前索引                    |
| `data-video-loading` †                     | 视频占位                             | 加载遮罩状态                  |
| `data-processed` ※                         | Mermaid                          | 已渲染标记（由 mermaid 写入）     |
| `data-rendered` ※                          | 数学占位                             | 已由 KaTeX 渲染             |

### class 速查

| 前缀/类名                                          | 归属         |
| ---------------------------------------------- | ---------- |
| `.markdown-body`                               | 样式根        |
| `.md-callout-*`                                | 提示容器       |
| `.md-detail` / `.md-detail-body`               | 折叠块        |
| `.md-tabs` / `.md-tabs-nav` / `.md-tabs-panel` | 标签页        |
| `.md-grid` / `.md-grid-cell`                   | 网格         |
| `.md-row` / `.md-row-left` / `.md-row-right`   | 分栏         |
| `.md-compare` / `.md-compare-panel`            | 对比         |
| `.md-box` / `.md-box-corner`                   | 装饰框        |
| `.md-style-block` / `.md-align-*`              | 样式块与对齐     |
| `.md-link` / `.md-game` / `.md-say`            | 卡片类        |
| `.md-tree` / `.tree-folder` / `.tree-file`     | 文件树        |
| `.md-timeline` / `.md-timeline-item`           | 时间线        |
| `.md-chartbar` / `.md-chartline`               | 图表         |
| `.md-pbar` / `.md-pbar-seg`                    | 进度条        |
| `.dl-card` / `.dl-header` / `.dl-checksum`     | 下载卡        |
| `.md-mcq` / `.md-mcq-opt`                      | 选择题        |
| `.md-saq` / `.md-saq-veil`                     | 简答题        |
| `.md-vote` / `.md-vote-opt`                    | 投票         |
| `.md-fc` / `.md-fcs`                           | 闪卡与卡片堆     |
| `.md-kanban` / `.md-kanban-col`                | 看板         |
| `.chat-wrapper` / `.chat-msg` / `.chat-bubble` | 聊天         |
| `.md-swipe` / `.swipe-card`                    | 滑动卡        |
| `.md-scratch` / `.md-scratch-cover`            | 刮刮卡        |
| `.md-blur` / `.md-hei`                         | 揭示类        |
| `.md-toc` / `.md-toc-item`                     | 目录         |
| `.code-block-wrapper` / `.code-line`           | 代码块        |
| `.img-placeholder` / `.img-inline`             | 图片         |
| `.table-wrapper` / `.table-export-btn`         | 表格         |
| `.heading-anchor` / `.md-h-*`                  | 标题         |
| `.lightbox-overlay` / `.svg-zoom-overlay`      | 灯箱与 SVG 缩放 |

未闭合容器会输出 `data-unclosed="true"` 与 `data-unclosed-label`，并在 `validate()` 中产生 `unclosed` 警告。使用 `~` 修饰符可以静默。

---

## 语法参考

### 解析流程与优先级

一次 `renderMarkdown()` 的完整顺序：

1. **归一化**：`\r\n` / `\r` → `\n`，去掉 BOM；删除文档开头像 YAML 的 front matter（判定边界见「Front matter」）。
2. **建上下文**：合并默认配置、`preset` 与宿主配置，解析 i18n，计算 `stamp`。
3. **预扫描**：收集链接引用定义、缩写定义、脚注定义，供后续解析引用。
4. **块级扫描**：逐行判断容器、标题、列表、引用、表格、代码围栏、公式、HTML 块等。容器用类型栈配对 `:::`，未闭合的容器在栈结束时标记。
5. **行内解析**：按规则表顺序尝试转义、代码 span、行内指令、数学、强调、链接、图片、自动链接、实体等。行内解析是**惰性**的：块级扫描只切分块，行内内容在渲染到该节点时才解析。
6. **重置配置**：把 `ctx.config` 恢复成默认值（含 `preset`），再把宿主配置重新覆盖上去。
7. **渲染**：按 AST 节点类型查 `RENDERERS` 分发；`:::cfg` 与 `:::when` 在这一步再次生效。
8. **收尾**：追加脚注区，`\n{3,}` 压成 `\n\n`，返回字符串。

第 6 步容易被忽略：**解析阶段被 `:::cfg` 改过的配置会被丢弃**。也就是说 `:::cfg` 里的 `gfm`、`table` 可以影响"后面的块被识别成什么"（第 4 步），但影响不到最终输出配置——输出配置只由第 6 步的默认值 + 宿主配置 + 渲染阶段的 `:::cfg` 决定。这也是"解析阶段和渲染阶段各应用一次"的实际含义。

如果输出里含 `data-unclosed="true"`，收尾时会对控制台 `console.warn` 一条 i18n 文案（`warn.unclosed`，带未闭合数量），不影响返回值。

冲突时的优先级：

- **代码围栏最高**：围栏内部不解析 `:::`、`::`、标题、列表等任何语法。
- **容器必须顶格**：`:::tip` 前有空格就不再是容器，会当成普通段落。
- **容器优先于段落**：顶格的合法 `:::` 行不会被并进上一段。
- **`:::` 优先于 `::`**：行内指令的收尾用 `::(?!:)`，不会把容器开标记吃掉。
- **`[[toc]]` 必须整行**：前后有其他字符时按普通文本处理。  
- **表格需要分隔行**：`| --- |` 必须紧跟表头，且 `gfm && table` 同时为真。


### 标准 Markdown 与 GFM

#### 块级

| 结构        | 语法                          | 说明                                                       |
| --------- | --------------------------- | -------------------------------------------------------- |
| ATX 标题    | `## 标题`                     | 1–6 级；尾部 `#` 可省略；支持 `{#id}`、`.class`、`{no=2.1}`、`{fold}` |
| Setext 标题 | `标题` + `===` / `---`        | `=` 为一级，`-` 为二级                                          |
| 段落        | 普通文本行                       | 默认普通换行输出 `<br />`                                        |
| 引用        | `> 内容`                      | `>` 必须在第 0 列；支持 `> [!NOTE]` 标注                           |
| 无序列表      | `-` / `*` / `+`             | 嵌套按 2 空格计算                                               |
| 有序列表      | `1.` / `1)`                 | 额外支持罗马数字 `i.` / `ii.`                                    |
| 任务列表      | `- [x] 完成`                  | 输出 `ul.task-list` 与 `li[data-checked]`                   |
| 缩进代码块     | 4 空格或 tab                   | 内部空行保留                                                   |
| 围栏代码块     | 三个反引号 + 语言（也可用 `~~~`）       | 语言仅取 `[\w.+#-]*`；闭合围栏需同缩进、长度不短于开围栏，且其后只能有空白              |
| 分隔线       | `---` / `***` / `___`       | 至少 3 个相同字符                                               |
| 带文字分隔线    | `--- 文字 ---` / `*** 文字 ***` | 输出 `.md-hr-text`，虚线用 `***`                               |
| HTML 块    | `<div>`、`<script>`、注释、声明    | 受 `html` 控制                                              |
| 定义列表      | `术语` + `: 定义`               | 输出 `<dl><dt><dd>`                                        |
| 数学块       | `$$…$$`                     | 受 `math` / `katex` 控制                                    |
| 目录        | `[[toc]]`                   | 必须整行匹配，且 `toc` 开启                                        |
| 脚注定义      | `[^id]: 内容`                 | 支持缩进续行                                                   |
| 链接引用定义    | `[id]: url "title"`         | 支持尖括号 URL、跨行 title、缩写 `*[id]: title`                     |
| 表格        | GFM 管道表                     | 对齐、转义、caption、排序、跨行跨列扩展                                  |

#### 行内

| 结构       | 语法                          | 说明                                             |
| -------- | --------------------------- | ---------------------------------------------- |
| 强调       | `*text*` / `_text_`         | `_` 的边界额外排除 CJK 字符                             |
| 强强调      | `**text**` / `__text__`     | `***text***` 输出 `<em><strong>`                 |
| 删除线      | `~~text~~`                  | 需 `gfm && strike`                              |
| 行内代码     | `` `code` ``                | 反引号数量可多于 1；不支持 `{lang=…}` 之类的属性后缀（会被静默丢弃）      |
| 链接       | `[text](url "title")`       | title 支持 `"…"`、`'…'`、`(…)`                     |
| 引用链接     | `[text][id]` / `[text]`     | 依赖链接引用定义                                       |
| 图片       | `![alt](src "title")`       | 支持 `=WxH`、`flip`                               |
| 自动链接     | `<https://…>` / `<a@b.com>` | 裸链接只认 http/https/www；裁剪与编码规则见「自动链接」            |
| 原始 HTML  | `<span>…</span>`            | 原样输出，受 `html` 控制                               |
| 实体       | `&amp;`、`&#123;`、`&#xA0;`   | 固定实体表；未知命名实体保留原文                               |
| 表情       | `:smile:`                   | 需要 EmojiConvertor                              |
| 高亮       | `==text==`                  | `<mark>`                                       |
| 上标 / 下标  | `^text^` / `~text~`         | 也可用 `::sup[…]::` / `::sub[…]::`                |
| 下划线 / 插入 | `@@text@@` / `++text++`     | `<span class="md-u">` / `<ins class="md-ins">` |
| 注释       | `%%text%%`                  | 渲染为空                                           |
| Wiki 链接  | `[[target\|label]]`         | 指向 `#slug(target)`                             |
| 脚注引用     | `[^id]`                     | 上标链接                                           |
| 行内脚注     | `^[内容]`                     | 自动生成脚注定义                                       |

#### 与 CommonMark 的差异

以下是有意设计或实现现状，不是 bug：

1. **普通换行默认输出 `<br />`**（`breaks:true`）。标准模式请设 `breaks:false` 或 `preset:'commonmark'`。
2. **`smartypants:true`** 把直引号转成弯引号，`--`/`---`/`...` 转 `–`/`—`/`…`；关闭后文本中的引号会转义为 `&quot;`。
3. **完整版里围栏代码块不是 `<pre><code>`**，而是带行号、复制、折叠按钮的 `div.code-block-wrapper`（无交互版才是 `<pre><code>`）。
4. **引用块要求 `>` 在第 0 列**，前导空格会当成普通段落。
5. **列表缩进按 2 空格计算**，并额外支持罗马数字。
6. **`_` 强调排除 CJK 边界**：`中_文_字` 不产生强调。
7. **注意标签顺序**：三个星号写成的 `***text***` 输出 `<em><strong>`，与 CommonMark 的 `<strong><em>` 相反。
8. **front matter 不属于 CommonMark**：UpKram 会删掉开头像 YAML 的首块（`+++` 不识别），且不做解析，元数据请用 `:::meta`。
9. **原始 HTML 默认原样输出且不消毒**，处理不可信内容必须 `html:false`。
10. **链接目标不允许裸空格**，但允许一层平衡括号。


### 容器指令 `:::`

#### 通用语法

```markdown
:::tip 标题
内容
:::
```

也可以显式闭合：

```markdown
:::tip 标题
内容
:::/tip
```

规则：

- **类型名必须是 87 个白名单里的单词，且全小写**。`:::Tip`、`:::foobar` 不会被当成容器，整行按普通文本输出。
- 修饰符 `+ - _ ~` 紧跟在类型名后，可叠加、顺序任意（`:::detail+_`）。
- 标题是修饰符之后到行尾的剩余内容，允许为空。
- 闭合有两种：裸 `:::`，或 `:::/类型名`。后者必须与**栈顶**类型一致才生效；名字写错时它被当作正文，容器继续往下找闭合。
- 容器可嵌套；扫描器用类型栈配对，同类型嵌套也能正确闭合。
- 代码围栏（` ``` ` / `~~~`）内的 `:::` 不参与容器解析，围栏本身也不会被容器截断。
- **未闭合**：扫到文件末尾自动收尾，内容照常渲染；`validate()` 产生 `unclosed` 警告。加 `~` 修饰符可同时抑制警告和 `data-unclosed`。
- **`containers:false` 会让容器连同内容一起消失**（[`collage`](#布局与交互22-种) 例外，它退化为展开的普通图片）。这不是"去掉装饰、保留正文"；若需要只去外壳、保留正文，再加 `stripContainerChrome:true`（默认关）。
- `chat`、`scr` 另有独立开关，关掉时对应容器同样输出空。

#### 修饰符

修饰符紧跟在类型名后，可以叠加（`:::detail+_`）。**只有下面这些容器认修饰符，其余容器写了也被忽略，不报错**：

| 修饰符 | 认它的容器                      | 效果                                          |
| --- | -------------------------- | ------------------------------------------- |
| `+` | 任意 callout（`tip`/`warn`/…） | 输出 `<details open>`，默认展开                    |
| `+` | `detail`                   | 默认展开                                        |
| `+` | `mcq`                      | 展示模式，且自动带上 `open`（见 [`mcq`](#测验与卡片7-种)）     |
| `+` | `tabs`                     | 果冻指示器动画（`.jelly-tabs`）                      |
| `+` | `pbar`                     | 显示文字（`72/100(72%)`，只给 `pct` 时是 `72%`）       |
| `+` | `timeline`                 | 条目编号                                        |
| `+` | `vote`                     | 未写 `all` 时底部显示票数合计                          |
| `-` | 任意 callout                 | 输出闭合的 `<details>`                           |
| `-` | `detail`                   | 默认折叠                                        |
| `_` | `detail`                   | 悬停展开（`.md-detail-hover` + `data-hover="1"`） |
| `~` | 所有容器                       | 静默：不报未闭合、不写 `data-unclosed`，可与其他修饰符叠加       |

同一个容器既写 `+` 又写 `-` 时，后者按代码里的判断顺序生效（callout 是 `+` 优先，`detail` 是 `open:plus` 与 `collapsed` 两个独立字段，由 CSS 与初始化共同决定）。

#### 提示与标注（30 种）

```markdown
:::tip 可选标题
正文
:::
```

输出：

```html
<div class="md-callout md-callout-tip" data-callout="tip">
  <div class="md-callout-head"><i class="fas fa-lightbulb"></i>标题</div>
  <div class="md-callout-body">…</div>
</div>
```

有标题时头部显示"图标 + 标题"；**没有标题时才显示默认标签**（如 `TIP`）。`+`/`-` 改为 `<details>`。

| 类型                                           | 图标                        | 默认标签                                    | class                 |
| -------------------------------------------- | ------------------------- | --------------------------------------- | --------------------- |
| `tip` / `hint` / `important`                 | `fa-lightbulb`            | TIP / HINT / IMPORTANT                  | `md-callout-tip`      |
| `info`                                       | `fa-circle-info`          | INFO                                    | `md-callout-info`     |
| `warn` / `warning` / `caution` / `attention` | `fa-triangle-exclamation` | WARNING / WARNING / CAUTION / ATTENTION | `md-callout-warn`     |
| `danger` / `error`                           | `fa-circle-exclamation`   | DANGER / ERROR                          | `md-callout-danger`   |
| `ask` / `question` / `help` / `faq`          | `fa-circle-question`      | QUESTION / QUESTION / HELP / FAQ        | `md-callout-ask`      |
| `ok` / `success` / `check` / `done`          | `fa-circle-check`         | OK / SUCCESS / CHECK / DONE             | `md-callout-ok`       |
| `note`                                       | `fa-pencil`               | NOTE                                    | `md-callout-note`     |
| `abstract` / `summary` / `tldr`              | `fa-clipboard-list`       | ABSTRACT / SUMMARY / TL;DR              | `md-callout-abstract` |
| `todo`                                       | `fa-square-check`         | TODO                                    | `md-callout-todo`     |
| `failure` / `fail` / `missing`               | `fa-xmark`                | FAILURE / FAIL / MISSING                | `md-callout-failure`  |
| `bug`                                        | `fa-bug`                  | BUG                                     | `md-callout-bug`      |
| `example`                                    | `fa-list`                 | EXAMPLE                                 | `md-callout-example`  |
| `quote` / `cite`                             | `fa-quote-left`           | QUOTE / CITE                            | `md-callout-quote`    |

标题支持 `icon=`、`color=` 与引号包裹文本：

```markdown
:::warn color=#e74c6f icon=fa-triangle-exclamation "自定义标题"
正文
:::
```

引用块标注是同一套映射：

```markdown
> [!NOTE]
> 这是一条注释。
```

**同名陷阱：`::note` 不是 `:::note` 的行内版。** `:::note` 是上面这张表里的标注框（`.md-callout-note`，整块、带图标和标题）；`::note[标签]{提示}::` 是行内的小标签 + 悬浮气泡（`.md-note` + `data-tip`），既不占一块、也没有图标。两者只是名字撞了，参数、DOM、开关都不通用——`::note` 受 `tip` 控制，`:::note` 受 `containers` 控制。

#### 布局与交互（22 种）

**`detail` 折叠块**

```markdown
:::detail+ 默认展开
内容
:::

:::detail- 默认折叠
内容
:::

:::detail_ 悬停展开
内容
:::
```

输出 `<details class="md-detail">` + `<summary>` + `.md-detail-body`。`_` 额外加 `.md-detail-hover` 与 `data-hover="1"`。

**`link` 链接卡片**

```markdown
:::link big
url: https://example.com
website: Example
content: 站点描述
author: 作者
img: https://example.com/cover.png
:::
```

有 `url` 时输出 `<a class="md-link big">`，否则退化为展开内容。

**`tabs` / `tab` 标签页**

```markdown
:::tabs+
:::tab 第一个
内容 A
:::
:::tab 第二个
内容 B
:::
:::
```

输出 `.md-tabs` + `.md-tabs-nav` 按钮 + `.md-tabs-panel`。`+` 开启果冻指示器动画。

**`grid` / `cell` 网格**

```markdown
:::grid 3
:::cell
单元 1
:::
:::cell
单元 2
:::
:::cell
单元 3
:::
:::
```

参数是列数，默认 `2`，写入 `data-cols`。**声明的列数必须与 `:::cell` 个数一致**：写 `:::grid 3` 却只给 2 个 `:::cell`，第三格会空着——CSS Grid 不会自动收缩，视觉上就是一个空框。少一个 cell 就少写一列，或者补一个 cell。

CSS 只为 `data-cols="1"`–`"4"` 写了规则，`:::grid 5` 及更大值会退回 `auto-fit minmax(200px, 1fr)` 的自动布局，`data-cols` 仍会输出但不起作用。

**`compare` / `col` 对比**

```markdown
:::compare
:::col 方案 A red
内容 A
:::
:::col 方案 B blue
内容 B
:::
:::
```

`col` 标题最后一个 token 若可解析为颜色，就作为该列主色并写入 `--c`。

**`row` / `left` / `right` 分栏**

```markdown
:::row 3:7 reverse
:::left
左栏
:::
:::right
右栏
:::
:::
```

`N:M` 写入 `data-split="N-M"`；`reverse` / `right` 写入 `data-reverse="1"`。

`:::left` 与 `:::right` 是 `:::row` 的**子块**，只有出现在 `:::row` 里才有分栏语义。顶层单独写 `:::left` 只是把内容原样摊平（等价于没有这层容器），不会产生空盒子或居中/右对齐效果——这是刻意的，避免误用后出现半屏空白。

**`center` / `right` 独立对齐**

```markdown
:::center
居中内容
:::

:::right
右对齐内容
:::
```

顶层 `:::right` 输出 `.md-align-right`；在 `:::row` 内则作为右栏。

**行内写法**：`::center 文本::`、`::right 文本::`，空格式，输出 `<span class="md-align-center">` / `<span class="md-align-right">`。块级与行内只差容器层级和内容范围：

| 维度   | 块级 `:::center`   | 行内 `::center 文本::` |
| ---- | ---------------- | ------------------ |
| 元素   | `<div>`          | `<span>`           |
| 能装什么 | 段落、列表、代码块等任意块级内容 | 只能装行内内容（强调、代码、链接）  |
| 适用   | 整段/整块居中          | 一句话里的几个字居中         |

`:::left` **没有**行内版本：`::left` 不在指令表里，写了会原样输出。`::right` 是右对齐，不是 `:::row` 的右栏，两者同名不同义。

**`box` 装饰框**

```markdown
:::box round tl=NEW br=beta
内容
:::
```

`:::box` 的形状是**裸词**，不是 `shape=`：只能写 `:::box round` 或 `:::box square`，大小写不敏感。写成 `:::box {round}` **不生效**——花括号不会被剥掉，输出里没有 `data-shape`。四角标 `tl` / `tr` / `bl` / `br` 的值是**角标文字**（不是颜色），分别渲染到左上、右上、左下、右下。

**`style` 块级样式**

```markdown
:::style {size=18 color=#333 bg=#f5f5f5 padding=12 radius=8}
内容
:::
```

参数必须放在 `{}` 里，写法是 `键=值`；`italic` 这类无值开关直接写键名。**非法值静默丢弃**（这一条属性不生效，其余照常）：

| 键                                                                         | 取值                                                                                |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `size` / `width` / `height` / `padding` / `margin` / `radius` / `spacing` | 长度，带单位（`18px` / `1.2em` / `50%`）或纯数字                                              |
| `color` / `bg`                                                            | 颜色名或 hex                                                                          |
| `weight`                                                                  | `bold` / `normal` / `bolder` / `lighter`，或 `100`–`900`                            |
| `italic`                                                                  | 裸标记，出现即斜体                                                                         |
| `align`                                                                   | `left` / `center` / `right` / `justify`                                           |
| `opacity`                                                                 | `0`–`1` 的小数，或 `0%`–`100%`                                                         |
| `line`                                                                    | 无单位数字（行高倍数）                                                                       |
| `border`                                                                  | 三段式：宽度 + `solid/dashed/dotted/double` + 颜色，**整值要加双引号**（`border="1px solid #333"`） |

值里**带空格就必须用双引号包住**：`{border=1px solid #333}` 会被按空白切成三块（`border=1px` 是非法宽度被丢弃，`solid`、`red` 变成两个无名开关），最终整条 `border` 不生效、输出 `style=""`。写成 `{border="1px solid #333"}` 才对。引号只认 ASCII 双引号，单引号不行。

**行内写法**：`::style[文本]{size=18 color=red}::`。属性键、取值、非法值丢弃规则与块级完全一样，`border` 同样要加引号；区别只有三点：输出 `<span style="…">` 而不是 `<div class="md-style-block">`、只能包行内内容、不能当容器继续嵌套块。

**`btnimg` 图片按钮组**

```markdown
:::btnimg {align=center gap=12 stack}
截图1|img1.png|https://example.com|120
截图2|img2.png|https://example.org
:::
```

| 参数      | 取值                          | 默认     |
| ------- | --------------------------- | ------ |
| `align` | `left` / `center` / `right` | `left` |
| `gap`   | 间距（px 数字）                   | `12`   |
| `stack` | 裸标记，出现即纵向排列                 | 横向     |

每行是 `alt | 图片 | 链接 | 高度` 四段：只有图片地址必填；`高度`是 px 数字，写了就按高度缩放、宽度自适应。链接经安全协议校验，不安全时退化成 `#`；没有图片地址的行直接跳过。

**行内写法**：`::btnimg[替代文字](图片地址)(链接)::`，只生成**单个**图片按钮（`.md-btn-img`），方括号是 `alt`，两个圆括号依次是图片和链接。**链接必填**，少一个括号整条指令就不成立：`::btnimg` 这几个字会原样留在正文里，`(img.png)` 还可能被当成裸链接渲染成 `<a>`。可追加 `{height=40}` 或 `{width=120}`：只给一个时另一维自适应，两个都给会写出四条声明（`height:40px;width:auto;width:120px;height:auto`），后两条把前两条覆盖掉，等于白写。块级的 `align` / `gap` / `stack` 在行内版**不存在**——要排列成组只能用块级。

**`game` 游戏卡片**

```markdown
:::game 游戏名
cover: cover.png
desc: 简介
time: 10 分钟
rate: 92
url: https://example.com
:::
```

`rate` 按 ≥90 / ≥70 / ≥40 分色。

**`say` 语录**

```markdown
:::say 作者
说点什么
:::
```

输出 `.md-say` + `.md-say-text` + `.md-say-author`。

**`swipe` 滑动卡片**

```markdown
:::swipe
![A](1.png)
![B](2.png)
![C](3.png)
:::
```

只提取图片行；完整版绑定拖拽、圆点、左右键。

**`blur` 模糊块**

```markdown
:::blur
点击后显示
:::
```

输出 `.md-blur`；点击揭示，点击别处收回，同一时间只显示一个。

**行内写法**：`::blur[文本]::`，注意是**方括号**——`::blur 文本::` 不认，会原样输出。行内版包一层 `<span class="md-blur">`，块级是 `<div>` 且能装多段。开关归属也不同：行内版属于 14 种动态效果，受 `decorations` 控制（`decorations:false` 时退化成原文）；块级版只看 `containers`，`decorations:false` 照样渲染。

**`hei` 遮挡块**

```markdown
:::hei
点击显示
:::
```

文字被同色黑条遮住（类似“打码”），点击显示；同样一次只显示一个。

**行内写法**：`::hei 文本::`，**空格式**——`::hei[文本]::` 不认。两者输出同一个 `.md-hei.is-hidden`，共用“点一个收另一个”的全局行为，差异只有两处：块级把内部换行压成空格（多行会变一行），而且块级**不再套 `<p>`**（直接输出 `<span>`），行内版则正常待在段落里。

**`scr` 刮刮卡**

```markdown
:::scr gold "刮开看看" ratio=0.65
隐藏内容
:::
```

输出 `.md-scratch`，带 `data-color` / `data-tip` / `data-ratio`。需要 `scr` 开启。

涂层颜色只认六个名字：`gold`（默认）/ `silver` / `purple` / `red` / `green` / `dark`，或任意 hex（此时墨色固定白）。写别的词不会报错，会静默回落到 `gold`。

**`collage` 图片拼贴**

```markdown
:::collage
![A](1.png)
![B](2.png)
:::
```

≤4 张按数量布局，否则 `multi`；`containers:false` 时退化为普通图片。

#### 聊天（4 种）

```markdown
:::chat 群聊
:::users
张三: color=#e74c6f avatar=a.png
李四
:::

:::msg 张三 left 10:30
你好
:::

:::msg 李四 right 10:31 id=m1 "已读"
在
:::

:::sys join icon=fa-user-plus color=green
李四加入了群聊
:::
:::
```

| 类型      | 说明                                                                                     |
| ------- | -------------------------------------------------------------------------------------- |
| `chat`  | 外层容器，额外需要 `chat`                                                                       |
| `users` | 定义用户，不输出可见内容                                                                           |
| `msg`   | 消息气泡：作者、方向、时间、`id`、状态文字                                                                |
| `sys`   | 系统消息：`default/join/leave/kick/warn/poke/gift/ban/mute/top/music/like/fire/time/notify` |

`:::msg` 后面的 token 按顺序解析，**第一个一定是用户名**，剩下的：

| 写法                                | 含义                                  |
| --------------------------------- | ----------------------------------- |
| `left` / `right`                  | 气泡方向，默认 `left`；**加引号就不算方向**，会被当状态文字 |
| `10:30` / `10:30:00`              | 时间                                  |
| `2026-01-01` / `2026-01-01 10:30` | 日期或日期时间，同样写进时间位                     |
| `id=m1`                           | 消息 id，用于引用；加引号不识别                   |
| `"已读"` / `'已读'`                   | 引号包裹的 token 一律当**状态文字**，多个用空格连起来    |

`:::sys` 的 token：第一个能匹配上表类型名的当类型（`default` 显式写出来不算切换），`icon=` 覆盖图标，`color=` 覆盖颜色，其余 token 拼成消息正文。

`:::users` 每行 `名字: color=… avatar=…`，定义后同一 `:::chat` 内的 `msg` 可以直接引用；`avatar` 缺失时用名字首字生成色块。

聊天内还支持四种**消息部件**，参数一律 `k=v`：

| 写法                                                        | 参数                                           |
| --------------------------------------------------------- | -------------------------------------------- |
| `:::img url=a.png alt=图片`                                 | 图片消息；`url` 必填，`alt` 可选                       |
| `:::redpacket blessing=恭喜发财 amount=88 winners=3 giver=张三` | 红包；`blessing` 缺省为「恭喜发财，大吉大利」，`winners` 是可领人数 |
| `:::transfer amount=100 note=谢谢老板`                        | 转账                                           |
| `:::card name=张三 avatar=a.png desc=产品经理`                  | 个人名片                                         |

这些部件虽然只写一行参数，但**仍然是容器**：容器扫描器会把 `:::img` / `:::redpacket` / `:::transfer` / `:::card` 压进类型栈。只写一行不补 `:::`，栈就少弹一层，外层的 `:::msg` / `:::chat` 会被判定为未闭合，输出带 `data-unclosed="true"`，`validate()` 也会报 `unclosed`。正确写法是每个部件后面跟一行 `:::`：

```markdown
:::chat
:::msg 张三
:::img url=a.png alt=图片
:::
:::
:::
```

`:::quote` 同理，而且它还要包住被引用的正文，闭合层级更深一层。

引用某条消息要写在**某条 `:::msg` 的正文里**（作为这条消息的一部分），写成 `:::quote 用户名 id=m1` 再跟被引用内容，最后照常 `:::` 收尾；`id` 对应前面 `:::msg` 里写的 `id=`。直接挂在 `:::chat` 下面不会被解析。`poke` 类型会触发抖动效果。

#### 测验与卡片（7 种）

**`mcq` 选择题**

```markdown
:::mcq+ 第 1 题 · 单选
title: 下面哪个是正确答案？
hint: 想想看
open:
sel: A
* A. 正确
- B. 错误
^: 所有选项共用的解析
:::
```

正文里的字段都是「键: 值」一行，顺序任意但必须顶格：

| 字段       | 作用                                    | 可选值                                                                            |
| -------- | ------------------------------------- | ------------------------------------------------------------------------------ |
| `title:` | 题干                                    | 任意行内 Markdown                                                                  |
| `hint:`  | 提示条                                   | 任意行内 Markdown                                                                  |
| `open:`  | 是否显示「我也要选 / 查看答案」切换按钮                 | 省略值或 `true` / `yes` / `1` / `on` 为开；其余任何值（包括 `false` / `no` / `0` / `off`）一律为关 |
| `sel:`   | 作者的选择，半角逗号 / 全角逗号 / 空格 / 顿号分隔的 marker | 选项 marker，如 `A, C`                                                             |
| `^:`     | 统一解析，所有选项共用                           | 任意行内 Markdown                                                                  |
| `*^:`    | 只给**正确项**的解析                          | 同上                                                                             |
| `-^:`    | 只给**错误项**的解析                          | 同上                                                                             |
| `^A:`    | 只给 marker 为 `A` 的选项的解析                | 同上，优先级最高                                                                       |

选项行必须以 `- ` 或 `* ` 开头（一个空格），`-` 是错误项、`*` 是正确项：

```markdown
- A. 错误选项
* B. 正确选项
```

marker 取行首到第一个空格之前的内容，末尾的 `. 。 ． 、 ) ） ] 】` 会被剥掉，所以 `A.` 和 `A` 是同一个 marker。正确项超过 1 个时自动变多选：选项可勾选多个，操作区出现「提交答案」。

**`+` 和 `open` 是两件事**

- `+`：展示模式。卡片左边框高亮、标签改成描边样式，并且**默认锁定在作者视图**——点选项不会作答，必须先点「我也要选」切到作答。
- `open`：决定「我也要选 / 查看答案」这个**切换按钮存不存在**。不写 `open` 时按钮是 `display:none`，只能看当前视图，没法切。
- `:::mcq+` 会自动带上 `open`（否则展示模式连切回作答的入口都没有）。要展示但完全锁死，写 `:::mcq+` 并在正文加一行 `open: false`。

**`sel` 是作者的答案**

`sel: A, C` 表示作者选了 A 和 C。「查看答案」视图下每个选项会被标成选对（绿）、选错（红）或漏选（虚线圈），底部显示「选择了 A、C」并附 `答对了 / 回答不完整 / 答错了` 徽章。不写 `sel` 时显示「未作答」。

**三种作答流程**

| 写法             | 初始状态        | 读者能做什么               |
| -------------- | ----------- | -------------------- |
| `:::mcq`       | 直接作答        | 单选点一下就判；多选勾选后点「提交答案」 |
| `:::mcq open:` | 直接作答，另有切换按钮 | 作答 ⇄ 查看作者答案          |
| `:::mcq+`      | 作者答案视图      | 先点「我也要选」才能作答         |

判定后卡片锁定；右下角的重置按钮清空选择，可以重来。

**`saq` 简答题**

```markdown
:::saq 第 2 题 · 简答
title: 什么是幂等性？
hint: 从 HTTP 方法的角度想
answer: 同一请求执行多次，效果与执行一次相同。
explain: 幂等关注的是**副作用**，不是返回值。
```

| 字段         | 作用   | 说明            |
| ---------- | ---- | ------------- |
| `title:`   | 题干   |               |
| `hint:`    | 提示   |               |
| `answer:`  | 参考答案 | 可多行，直到下一个字段出现 |
| `explain:` | 解析   | 同上，可多行        |

容器标题行（`:::saq 第 2 题`）是右上角的小字副标题，不是题干。答案与解析默认遮罩，点击才揭示。

**`vote` 投票**

```markdown
:::vote+ 你更喜欢哪个？
- 方案 A|40|mark
- 方案 B|35
- 方案 C
:::
```

每行是 `名称 | 票数 | mark` 三段，行首的 `- ` / `* ` / `+ ` 列表符号会被剥掉：

- **票数**必须是纯数字；不是数字或省略时，该选项按「没有票数」处理，不画条形。
- **`mark`** 必须是最后一段，不区分大小写，标记为当前选中项。
- 条形宽度按**有票选项的票数之和**归一化，不是按 `all`。
- `all=` 写在标题行：有值时底部原样显示这个数字；没写 `all` 时，`+` 让底部显示票数合计。
- 所有选项都没票数时，整张卡退化成纯选项列表。

**`flashcard` / `flashcards`**

```markdown
:::flashcard flip=y
正面: 问题
背面: 答案
:::
```

字段名是**任意**的（`正面` / `背面` / `Front` / `Q` 都行），只要符合 `标签: 内容`，标签 1–12 个字符且不含空格和冒号。渲染时**只取前两个字段**：第一个当正面，第二个当背面，第三个及以后直接丢弃。字段内容可以多行，续行会累积到上一个标签。

`flip=` 决定翻转轴：`flip=y` 是垂直翻转，其他任何值（或省略）都是默认的水平翻转 `x`。

```markdown
:::flashcards flip=y shuffle=0
正面: 第一题
背面: 答案一

正面: 第二题
背面: 答案二
:::
```

`flashcards` 用**空行**把卡片分组，每组两个字段。`shuffle=0` 关闭洗牌；省略时带洗牌按钮。卡堆支持拖拽、圆点跳转、`←` / `→` 切换、`Enter` 翻转。

**`kanban` / `task`**

```markdown
:::kanban cols=3
:::col 待办 color=red
- 任务 A @张三
:::
:::col 进行中 color=blue
- 任务 B #feat
:::
:::col 完成 color=green
:::task 已完成任务
富文本卡片内容
:::
:::
:::
```

列头是自由文本；`color=` 原样写进 `--col-color`，**不查别名表也不校验**：`red` / `green` / `orange` / `yellow` / `blue` / `purple` / `pink` / `cyan` / `gray`（`grey` 同义）靠 CSS 自己认得，取到的是 CSS 标准色而非本解析器的主题色；要主题色或精确色请写 hex。写 `zzz` 不会报错，只是那一路 CSS 无效、列头没有着色。列名含 `完成` / `done` / `finished` 时不写 `color` 也会按完成列着色。`@名字` 渲染为提及；`#标签` 按 `high/mid/low/bug/feat/doc/fix` 着色。

`cols=` 是列数，**不写时不是固定 3 列**，而是 CSS 的 `auto-fit minmax(200px, 1fr)` 自动铺；写了才写进 `data-cols`，CSS 有 1–5 的规则，6 以上退回自动布局。和 `:::grid` 一样，**声明几列就要给几个 `:::col`**，否则会留出空列。

`:::task` 是 `:::col` 的子块。写在 `:::kanban` 外面时它退化成普通段落，卡片样式不会出现。

#### 数据与图表（11 种）

**`pbar` 进度条**

```markdown
:::pbar+ 完成度
pct: 72
max: 100
color: #6b5acf
:::
```

| 字段         | 必填 | 取值                                                                                                                                                                 |
| ---------- | -- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pct`      | 是  | 0 ≤ pct ≤ max 的数字；缺失、非数字或越界时整块不输出                                                                                                                                  |
| `max`      | 否  | 默认 `100`，必须 > 0；`+` 模式下写了 `max` 显示 `72/100(72%)`，不写只显示 `72%`                                                                                                       |
| `color`    | 否  | 只做**语法检查**，不查别名表：`#rgb`/`#rrggbb`/`#rrggbbaa` 或 3–20 个纯字母原样写入 `background`，其余（如 `rgb(…)`）整条丢弃、回落到 `#6b5acf`。所以 `purple` 得到的是 CSS 的紫色，不是主题紫 `#6b5acf`——要主题色请直接写 hex |
| `segments` | 否  | `百分比=颜色` 逗号分隔，见下                                                                                                                                                   |

堆叠模式：

```markdown
:::pbar 分布
segments: 40=#e74c6f,35=#6b5acf,25=#10b981
:::
```

`segments` 中每段是 `数值=颜色`，数值会自动归一化成 100%（上面 40/35/25 正好是 40%/35%/25%，写 `4,3.5,2.5` 效果一样）；颜色走**别名表 + hex**（`purple` 会解析成 `#6b5acf`），省略或无法解析时统一用主题紫。数值不是正数或段全非法时整块不输出。容器标题是进度条上方的说明文字。

`+` 让进度条右侧显示文字：给了 `max` 是 `72/100(72%)`，只给 `pct` 是 `72%`。

**`tree` 文件树**

```markdown
:::tree
src/index.js|12KB|2026-01-01|https://example.com
src/utils/helper.js|4KB
README.md|8KB|2026-01-02
// 这一行是注释，不渲染
:::
```

每行是 `路径 | 大小 | 日期 | 链接`，后三项可省：

- **目录由路径前缀推导**：被其他路径当作前缀的路径自动成为文件夹，只有叶子节点显示大小、日期、链接。
- 层级由 `/` 切分，不需要缩进；空行和 `//` 开头的行忽略。
- 同一路径重复出现时以后出现的为准；子节点按名称排序，**同一层里文件排在文件夹前面**。
- 链接必须是安全协议，否则退化成纯文本。

**`timeline` 时间线**

```markdown
:::timeline+ rainbow
2026-01|开始|项目启动
2026-02|开发|核心完成|#e74c6f
:::
```

行格式是 `日期 | 标题 | 描述 | 颜色`，至少要有日期和标题两段：

- **最后一段**如果能被解析成颜色，就当作这条的颜色；解析不了就并回描述（所以描述里可以继续用 `|`）。
- 颜色取 `red` / `green` / `orange` / `yellow` / `blue` / `purple` / `pink` / `cyan` / `gray`（`grey` 同义）或任意 hex。
- 标题行写 `rainbow` 时按彩虹色自动分配，单条颜色优先级更高。
- `+` 开启编号。

**`chartbar` 柱状图**

```markdown
:::chartbar 月度数据
一月: 120
二月: 200
三月: 80
:::
```

普通模式每行 `标签: 数值`。数值可以带货币符号、千分位、中文大数单位或英文缩写，解析时会剥掉：

- 中文：`千 万 亿 兆 京 垓 秭 穰 沟 涧 正 载 极 恒河沙 阿僧祇 那由他 不可思议 无量大数 古戈尔`
- 英文：`k m b t q qi s sp o n d g p e z y`
- 前缀：`$ ¥ € £ ￥` 与 `,` 分隔符

堆叠模式：

```markdown
:::chartbar stack=yes 分布
A: 前端=40 后端=60
B: 前端=30 后端=70
:::
```

`stack=yes` 必须写在**标题最前面**，它后面的文字才是图表标题。堆叠模式下每行 `标签: 名称=数值 名称=数值`，段名相同的会自动对齐到同一色。

**`chartline` 折线图**

```markdown
:::chartline 趋势
lines: dashed,solid
| 月份 | A | B |
| --- | --- | --- |
| 1月 | 10 | 20 |
| 2月 | 30 | 15 |
:::
```

- `lines:` 按系列顺序指定线型，逗号分隔。**只有 `dashed` 会画成虚线**，其他任何值（含 `solid`）都是实线；系列多于线型时循环取用。
- 表格第一行是表头（第一个单元格是 X 轴标签名），第二行若是 `---` 分隔行会被跳过，其余每行一个数据点。  
- 至少要**两行带 `|`** 的内容，少于两行时整块不输出（`type:'fragment'`）。注意「表头 + `---` 分隔行」已经算两行，所以只写表头不写数据时不会消失，而是画出一张没有曲线的空坐标系。
- 系列颜色按 8 色循环，取 `--clc-1` … `--clc-8`。

**`dl` 下载卡**

```markdown
:::dl 示例.zip
url: https://example.com/a.zip
size: 12MB
date: 2026-01-01
icon: file
sha256: abcdef…
:::
```

- 标题行是文件名；不写标题时，正文里第一个不带冒号的行也当文件名。
- 字段：`url`（下载地址，缺失时退化为普通块）、`size`、`date`、`icon`。
- 校验和键：`sha256` / `sha512` / `sha384` / `sha1` / `md5` / `crc32` / `xxh3` / `blake3` / `blake2b`，键名里的 `-` / `_` 会被忽略（`sha-256` 等价 `sha256`）。值必须是**对应长度的十六进制**，否则 `validate()` 报 `dl-hash-invalid`。

**`ghr` GitHub 仓库卡**

```markdown
:::ghr
owner/repo
底部说明文字
:::
```

完整版输出加载占位（`.ghr-loading`），浏览器端在进入视口 200px 内时请求 `api.github.com/repos/<repo>`，带 5 分钟 sessionStorage / 24 小时 localStorage 缓存，失败时退化为静态卡片。无交互版直接输出静态卡片 `<a class="md-ghr md-ghr-static">`，描述是占位的「GitHub 仓库」，不会请求网络。

**`fig` / `tbl` / `eq` 编号块**

```markdown
:::fig 系统架构图
![架构](arch.png)
:::

:::tbl 数据统计
| A | B |
| --- | --- |
| 1 | 2 |
:::

:::eq 质能方程
E=mc^2
:::
```

分别生成 `id="fig-N"` / `tbl-N` / `eq-N`，可用 `::ref[fig:系统架构图]::` 引用。

**`bg` 背景装饰**

```markdown
:::bg 背景文字 opacity=0.3 scale=2 blur=4 rotate=15 color=#6b5acf
前景内容
:::
```

范围：`opacity` 0–1、`scale` 0.1–20、`blur` 0–40px、`rotate` ±360°，越界会被夹到边界值；背景文字最多 200 字，超出截断。

**`repeat` 是死参数**：解析器认它（不会当成背景文字），但渲染器没有为它输出任何属性或 class，CSS 里也没有对应规则——写了等于没写。想平铺请自己用 CSS 处理 `.md-bg-layer`。

#### 条件、配置与元信息（11 种）

**`cfg`**：见[文章级配置](#文章级配置-cfg)。

**`when` / `if` / `print` / `screen` / `ssr` / `client`**

```markdown
:::when mode=print lang=zh
只在打印且中文环境下显示
:::

:::if role=admin
管理员可见
:::
```

- `mode=print` 要求 `env.mode === 'print'`；`mode=screen` 要求不是 `print`。
- `mode=ssr` 要求渲染时 `typeof window === 'undefined'`；`mode=client` 要求相反。判定发生在**渲染时**，同一份 Markdown 在 Node 与浏览器里可能输出不同结果。
- `lang` 取 `env.lang`，没有则取 `ctx.langKey`（即宿主 `lang`）。支持前缀匹配：`zh` 匹配 `zh-CN`。
- `role` 取 `env.roles` 数组，没有则把 `env.role` 包成单元素数组；任一相等即通过。
- 其他任意键按字符串相等比较 `String(env[key])`，全小写。
- 多个条件之间是**与**关系；只要写了条件，全部满足才输出。
- `print/screen/ssr/client` 是 `when mode=…` 的语法糖，行为完全等价。

两个不直观的行为：

- **条件不满足时，块内容根本不解析**。容器里的 `:::fig`、`:::let`、未闭合标记都不会注册，也不会产生警告——被跳过的分支是"不存在"的，不是"渲染为空"。
- **`:::when` 没有写任何条件**时产生 `when-empty` 警告，但内容**照常输出**（当作无条件通过）。

**`let` / `macro` / `use`**

```markdown
:::let
name=Tom
version=1.0
:::

:::macro name=greet
你好，::var[name]::！
:::

:::use name=greet who=Tom
:::
```

块级 `use` 取参数有两处，优先级从高到低：

1. 标题行的 `key=value`（`name=greet who=Tom`）。
2. 标题为空时，把块内每行按 `key: value` 或 `key=value` 解析（`name: greet` / `who: Tom`），适合参数多到一行放不下的情况。

标题里如果有 `=` 但不是 `key=value` 形式，必须显式写 `name=宏名`。`:::use` 后面紧跟 `:::` 时按单行指令处理，不会把后续内容当成块体。

**行内写法**：`::use[宏名](key=val key2=val2)::`。方括号里是宏名（等价于块级的 `name=`），圆括号里是参数，多个参数用空白分隔；只能写一行，没法用块级那种逐行 `key: value` 的形式。宏未定义时整条指令原样输出，不吞文字、也不报错。

**`meta`**

```markdown
:::meta
title: 文档标题
author: 作者
:::
```

本身不产生可见输出，只写 `ctx.meta` 和变量 `meta.title` / `meta.author`。

写在顶层是常规用法，但**它不是硬性要求**：放进 `:::tip`、`:::grid` 这类容器里照样会被解析并写进 `ctx.meta`，也不会报错。源码里那个 `meta-in-container` 警告只在 `ctx.inContainer` 为真时触发，而该标记只在 `:::use` 的分支里置位，正常写法几乎碰不到——别指望它帮你发现"meta 写错层"。真正会被丢弃的是 `:::meta` 写进 `:::use` **块体**里的情况：`use` 的块体只按 `key: value` 取参数，不做块级解析。

#### 键位与复制（2 种）

```markdown
:::key
Ctrl + Shift + P
:::

:::copy
复制这段代码
:::
```

`:::key` 用 `+` 分隔按键，输出 `.md-key-block`，里面每个键帽是 `.md-key big`、分隔符是 `.md-key-sep`；`:::copy` 输出 `.md-copy-block`，`data-copy` 保留内部换行。

**两件都有行内版本，类名不一样**：

- `::key Ctrl + P::`：空格式，键帽是 `.md-key`（**没有** `big`，比块级小一号），整串嵌在句子里而不是独占一行。`+` 两侧的空格会被剥掉。
- `::copy 文本::`：空格式（`::copy[文本]::` 不认），输出 `.md-copy` + 内层 `.md-copy-text`；只能复制单行。要多行、要保留换行，用块级 `:::copy`——它的 `data-copy` 是完整原文。

两者都不受 `decorations` 影响；块级版仍受 `containers` 管（`containers:false` 时连内容一起吞），行内版不受。`::copy` 的点按复制靠文档级委托，脚本加载即可用，不需要 `mountMarkdown()`；`::key` 没有交互，只是样式。


### 行内指令 `::`

#### 通用机制

以 `::` 开始，以配对的 `::` 结束：

```markdown
::upper[hello]::
::date[2026-01-01]::
::color[#e74c6f] 红色文字::
```

扫描器寻找配对的第二个 `::`，允许其中嵌套另一条合法 `::` 指令。所有指令以 `::(?!:)` 收尾，避免与 `:::` 冲突。

除 14 种动态效果受 `decorations` 控制外，其余行内指令没有独立开关。`term/note/criticComment` 的 `data-tip` 受 `tip` 控制。

#### 同名指令的两副面孔

有 10 个名字**既是容器、又是行内指令**。同名不代表同义：`note` 是两个完全不同的东西，其余 9 个是同一功能的两种粒度。看代码时别只搜到一处就以为没有另一种写法。

| 名字       | 块级写法                | 行内写法                         | 关键差异                                           |
| -------- | ------------------- | ---------------------------- | ---------------------------------------------- |
| `note`   | `:::note` 标注框       | `::note[标签]{提示}::`           | **两种东西**：callout vs 行内小标签 + 气泡                 |
| `key`    | `:::key` 键帽块        | `::key Ctrl + P::`           | 块级键帽 `.md-key big` 且独占一行；行内 `.md-key` 小一号、嵌在句中 |
| `copy`   | `:::copy` 复制块       | `::copy 文本::`                | 块级 `.md-copy-block` 保留多行；行内 `.md-copy` 只能单行    |
| `hei`    | `:::hei` 遮挡块        | `::hei 文本::`                 | 同一个 `.md-hei`；块级压平换行且不套 `<p>`                  |
| `center` | `:::center` 居中块     | `::center 文本::`              | `<div>` 能装段落/列表 vs `<span>` 只能装行内内容            |
| `right`  | `:::right` 右对齐块     | `::right 文本::`               | 同上；`:::left` **没有**行内版                         |
| `style`  | `:::style {…}`      | `::style[文本]{…}::`           | 属性键与取值相同；块级多一个 `.md-style-block`，行内只写内联 style  |
| `btnimg` | `:::btnimg {…}` 按钮组 | `::btnimg[alt](img)(href)::` | 块级成组、有 `align/gap/stack`；行内只有单张                |
| `blur`   | `:::blur` 模糊块       | `::blur[文本]::`               | 行内是**方括号**；只有行内版受 `decorations` 控制             |
| `use`    | `:::use name=…`     | `::use[宏名](k=v)::`           | 块级能把参数写成多行 `key: value`，行内只能一行                 |

括号形式不统一，这是最容易踩的地方：`hei` / `center` / `right` / `key` / `copy` 是**空格式**（写方括号不认），`blur` 是**方括号式**（写空格不认），`note` / `style` / `btnimg` / `use` 是方括号主参 + 圆括号或花括号副参。块级则一律 `:::名字` 开头、`:::` 收尾。

#### 取值速查

**颜色**（`::color`、`::badge`、`::dot`、`::neon`、`::marker`、`::stamp`、`col`、`timeline`、`box`、`pbar` 共用同一套解析）

| 别名       | 值         | 别名              | 值                                |
| -------- | --------- | --------------- | -------------------------------- |
| `red`    | `#e74c6f` | `purple`        | `#6b5acf`                        |
| `green`  | `#10b981` | `pink`          | `#ec4899`                        |
| `orange` | `#d97706` | `cyan`          | `#06b6d4`                        |
| `yellow` | `#f59e0b` | `gray` / `grey` | `#8a8ab5`                        |
| `blue`   | `#4a90d9` | 任意 hex          | `#rgb` / `#rrggbb` / `#rrggbbaa` |

**只认这 10 个别名和 hex**。写 `tomato`、`rgb(255,0,0)` 这类 CSS 原生颜色不生效，按「非法值丢弃」处理。

**`::dot` 的形状标记**

| 标记       | 字符 | 标记         | 字符 |
| -------- | -- | ---------- | -- |
| `sq`     | ■  | `sq-o`     | □  |
| `tri`    | ▲  | `tri-o`    | △  |
| `dot`    | •  | `dot-o`    | ◦  |
| `circle` | ●  | `circle-o` | ○  |
| `double` | ◎  | `double-o` | ◉  |
| `sesame` | ﹅  | `sesame-o` | ﹆  |

`::dot[内容](circle red)`：括号里按空白切分，第一个能识别的形状标记当形状，剩下的 token 当颜色。

**`::lang` 的语言名**

认 60+ 常见语言与别名：`js`/`javascript`、`ts`/`typescript`、`py`/`python`、`rb`/`ruby`、`rs`/`rust`、`md`/`markdown`、`html5`、`css3`、`vue`、`jsx`/`react`、`golang`、`node.js` 等。查表前会先转小写并去掉空格（`Node.js` → `node.js`）。没有匹配时不出图标，只显示你写的原文。

#### 文本装饰（22 项）

| 指令                        | 语法                                             | 输出与说明                                     |
| ------------------------- | ---------------------------------------------- | ----------------------------------------- |
| `lang`                    | `::lang+ js::`                                 | 语言图标；`+` 时额外显示语言名                         |
| `center`                  | `::center 文本::`                                | `<span class="md-align-center">`          |
| `right`                   | `::right 文本::`                                 | `<span class="md-align-right">`           |
| `hei`                     | `::hei 文本::`                                   | `<span class="md-hei is-hidden">`，点击显示    |
| `key`                     | `::key Ctrl+Shift+P::`                         | `+` 分隔为 `.md-key` 与 `.md-key-sep`         |
| `copy`                    | `::copy 文本::`                                  | `.md-copy` + `data-copy`                  |
| `term`                    | `::term[标签]{提示}::`                             | 术语提示，`data-tip`                           |
| `ruby`                    | `::ruby 漢字(かんじ)::`                             | `<ruby>`；空格分隔多字注音；`{pos=under}` 紧跟在 `)` 后 |
| `pn`                      | `::pn[文本]::`                                   | `<span class="md-pn">`                    |
| `upper` / `lower` / `cap` | `::upper[文本]::`                                | 大写 / 小写 / 首字母大写                           |
| `note`                    | `::note[标签]{提示}::`                             | 注释标签，`data-tip` 可省略                       |
| `cmd` / `flag`            | `::cmd[文本]::`                                  | 终端 / 旗帜图标                                 |
| `sup` / `sub`             | `::sup[文本]::`                                  | `<sup>` / `<sub>`                         |
| `style`                   | `::style[文本]{size=18 color=red}::`             | 行内样式                                      |
| `color`                   | `::color[#e74c6f] 红色::` 或 `::color[红色](red)::` | 颜色别名或 hex                                 |
| `dot`                     | `::dot[内容](circle red)::`                      | 形状 + 颜色                                   |
| `alt`                     | `::alt[甲](乙)(丙)::`                             | 点击循环切换，选项写入 `data-options`                |
| `badge`                   | `::badge[标签](green)::`                         | 徽章，支持 `url`、`style=outline`、`dis`         |

`::ruby` 的正确写法是**空格式**，不是方括号式：

```markdown
::ruby 汉字(かん じ)::      → 两个字分别注音
::ruby 漢字(かんじ)::        → 一个 ruby，两个汉字共用读音
::ruby 漢字(かんじ){pos=under}::  → 注音在下方
::ruby 漢字(かんじ) {pos=over}::  → 注音在上方（属性前可有空格）
```

`pos` 接受 `under` 与 `over`，其他值会退化为默认（注音在上）并推一条 `ruby-pos-invalid` 警告。属性块紧跟在 `)` 之后，中间允许空格或制表符。

`::color` 的两种写法容易混淆：第一种括号内是颜色、方括号内是内容；第二种方括号内是颜色、后面是内容。

其余几个带属性的指令：

- **`::badge[标签](green){…}`**：默认输出 `<span>`。`{url=https://…}` 且协议安全时变成 `<a>` 并自动加外链图标；`{style=outline}` 改描边；`{size=12}` 改字号；裸 `dis` 是禁用态（`aria-disabled="true"`，且不再生成链接）。
- **`::score[4.5]+`**：**满分固定 5 星**，超过 5 按 5 算、小于 0 按 0 算，小数 ≥0.5 补一颗半星；只有后缀 `+` 才显示数字，整数不带小数点。  
- **`::alt[甲](乙)(丙)`**：方括号是初始值，每个圆括号是一个候选，点击循环切换；全部候选用 `|` 写进 `data-options`。

#### 动态效果（14 项）

全部受 `decorations` 控制。

| 指令       | 语法                      | 输出                       |
| -------- | ----------------------- | ------------------------ |
| `circle` | `::circle[文本]::`        | `.md-circle`             |
| `cross`  | `::cross[文本]::`         | `.md-cross` + 内置 SVG 删除线 |
| `stamp`  | `::stamp[文本](color)::`  | 印章                       |
| `score`  | `::score[4.5]+::`       | 星级 + 数字；数字显示靠后缀 `+`      |
| `wave`   | `::wave[文本]::`          | 波浪                       |
| `echo`   | `::echo[文本]::`          | `.md-echo` + `data-text` |
| `neon`   | `::neon[文本](color)::`   | 霓虹                       |
| `marker` | `::marker[文本](color)::` | 马克笔                      |
| `vert`   | `::vert[文本]::`          | 竖排                       |
| `cursor` | `::cursor[文本]::`        | 打字机，文字在 `data-text`      |
| `shadow` | `::shadow[文本]::`        | 阴影                       |
| `blur`   | `::blur[文本]::`          | 点击揭示                     |
| `path`   | `::path[A>B>C]::`       | 路径步骤                     |
| `shake`  | `::shake[文本](args)::`   | 抖动，参数写入 `data-args`      |

#### 引用、链接、定位与变量（8 项）

| 指令       | 语法                                       | 说明                                                                         |
| -------- | ---------------------------------------- | -------------------------------------------------------------------------- |
| `ref`    | `::ref[fig:标题]::`                        | 图/表/公式交叉引用；数字或单个区间 `2-4`（**逗号列表不成立**，见下）                                   |
| `qr`     | `::qr[url]::` / `::qr(url)::`            | 调 `api.qrserver.com` 生成二维码                                                 |
| `date`   | `::date[raw]::` / `::date[raw](fixed)::` | 相对时间或固定文本                                                                  |
| `btnimg` | `::btnimg[alt](img)(href)::`             | 图片按钮，可带 `{height=40}` 或 `{width=120}`（只给一个，两个都给会互相覆盖）；href 必填，缺一个括号整条指令不成立 |
| `ap`     | `::ap[target]::`                         | 空锚点 `<span class="md-anchor" id="…">`                                      |
| `goto`   | `::goto[label](target)::`                | 页内跳转                                                                       |
| `var`    | `::var[key]::`                           | 变量替换，未定义时原样输出                                                              |
| `use`    | `::use[name](key=val)::`                 | 行内宏调用；未定义的宏名原样输出                                                           |

### 标题

#### 属性

```markdown
## 标题 {#custom-id}
## 标题 .my-class .another
## 标题 {no=2.1}
## 标题 {fold}
## 标题 {nofold}
```

- `{#id}` 显式指定 id，不再 slugify；与已有 id 重名时按同一规则追加 `-2`。
- `.class` 可写多个，全部加到标题上。
- `{no=…}` 是**一次性显式编号**：把五级计数器重置为该值，但只有当前标题显示编号；要让后续标题继续编号需同时开启 `headnum`。
- `{fold}` 输出 `data-fold="1"`，初始化后默认折叠。
- `{nofold}` 输出 `data-fold="0"`，初始化后保持展开（仍然可双击折叠）。

属性块必须写在行尾，且与标题文本之间至少一个空格。

#### 编号

```js
renderMarkdown(md, { headnum: true, headnumsep: '-', headnumsuffix: '、' })
```

```html
<h2 id="a"><span class="md-h-num">1</span> A</h2>
<h3 id="b"><span class="md-h-num">1-1</span> B</h3>
```

H1 不编号；H2–H6 从 1 开始，深层级在下级标题出现时归零。

#### 折叠标记

`{fold}` / `{nofold}` 只负责**初始状态**；真正的折叠行为由完整版在 `mountMarkdown()` 时绑定，详见[标题折叠](#标题折叠)。

#### 标记字符与副标题

```markdown
## 标题 ^
## 标题 !
## 标题 ?
## 标题 *
## 标题 ~
## 标题 ^!
```

行尾一个空格 + 一个或多个 `^!~?*` 会写入 `data-hd`，并影响锚点颜色：

| 字符  | 语义 | 锚点色             |
| --- | -- | --------------- |
| `*` | 重点 | 紫色实心            |
| `!` | 注意 | 琥珀色             |
| `~` | 次要 | 浅紫              |
| `?` | 待定 | 灰色              |
| `^` | 隐藏 | 灰色；**该标题不进入目录** |

标记字符只能是这五个，写成 `^后缀` 不会生效。需要转义时用 `\^`。

副标题：

```markdown
## 标题 -=> 一句话说明
```

`-=>` 之后的内容渲染为紧跟在标题后的 `<div class="md-h-sub">`。

#### 锚点与目录

- 标题 `id` 始终输出，与 `anchor` 配置无关。
- `anchor:false` 只关闭浏览器端的 H1–H6 锚点按钮。
- 带 `^` 的标题、容器内部的标题不进入 `[[toc]]`。
- 目录只收录 H1–H6，按层级嵌套。

### 媒体

**图片**

```markdown
![alt](image.png "标题" =200x120 flip-x)
```

| 参数                      | 效果          |
| ----------------------- | ----------- |
| `=WxH`                  | 行内图片，同时限制宽高 |
| `=W`                    | 只限制宽度       |
| `=xH`                   | 只限制高度       |
| `flip` / `flip-x`       | 水平翻转        |
| `flip-y`                | 垂直翻转        |
| `flip-xy` / `flip-both` | 水平 + 垂直     |

宽高只写数字时按像素处理；带单位（`50%`）会原样写进 `style`。

**视频**

```markdown
!video[演示](https://www.youtube.com/watch?v=xxxx "标题" =640x360)
```

识别 YouTube（含 `youtube-nocookie`）、Bilibili（`BV…` / `av…`）、Vimeo；其他地址回退为原生 `<video controls>`。

识别靠正则卡 ID 长度，长度不对就静默回落成 `<video>`：YouTube 的视频 ID 必须**正好 11 位**（`dQw4w9WgXcQ`），Vimeo 必须是**至少 6 位数字**，Bilibili 要带 `/video/` 前缀。写 `watch?v=abc` 这种短 ID 不会报错，只会得到一句 `<video src="…">`——浏览器多半放不出来。

**音频**

```markdown
!audio[标题](audio.mp3)
!audio[标题](audio.mp3 = cover.png)
!audio[标题](audio.mp3 = cover.png = subtitles.vtt)
```

三个位置按 `=` 切开，依次是音频、封面、字幕（VTT）。后两项都可以省略。

**想跳过封面、只写字幕**

留一个空的中间项就行，两个 `=` 之间什么都不写：

```markdown
!audio[标题](audio.mp3 = = subtitles.vtt)
```

第一段是音频，第二段为空（无封面），第三段仍是字幕。

**只写两项会被当成封面**

```markdown
!audio[标题](audio.mp3 = subtitles.vtt)
```

这里 `subtitles.vtt` 落在第二段，会被当作封面地址，**不会**自动识别成字幕。要写字幕必须把封面位置空出来写成 `= =`。

**`=` 什么时候算分隔符**

只有 `=` 两侧至少有一侧是空白时才切分。带查询参数的地址因此不会被劈开：

```markdown
!audio[播客](https://cdn.example.com/ep.mp3?id=12&sig=ab)
```

`?id=12&sig=ab` 原样留在音频地址里，不会被当成封面与字幕。紧凑写法 `a.mp3=c.png=s.vtt` 在地址里没有 `?` 和 `&` 时仍按 `=` 全切；一旦出现查询参数，请改用带空格的写法。

**其他细节**

- 方括号里是标题，会写进 `<audio title>` 和卡片的 `.audio-title`。
- 不支持 `!video[…]` 那种 `"标题"` 第三段写法。写成 `!audio[标题](a.mp3 "副标题")` 时引号片段会被丢弃，不会污染地址（包括夹在中间的写法）。
- 地址为空（`!audio[标题]()`）仍输出 `<audio src="">`，不做报错。
- `music.163.com` 的地址在完整版里走 iframe 嵌入（`.netease-wrapper`），不生成 `<audio>`；无交互版没有这层分支，仍是 `<audio controls>`。
- 封面缺失不会留下空框：完整版输出 `.audio-cover` 并放入 `.fallback-icon`（音乐图标），无交互版干脆不输出封面元素。
- 字幕交互只在完整版有：`.audio-sub` 高亮当前句并自动滚动，字幕列表可展开与收起；无交互版只保留 `data-subs` 属性，交给宿主处理。
- 两个构建的输出形态不同：完整版是 `.audio-card` 卡片（封面、标题、播放器、信息按钮），无交互版是裸 `<audio controls>`。


### 其他扩展语法

#### Wiki 链接与目录

```markdown
[[目标页面]]
[[目标页面|显示文字]]
[[toc]]
```

`[[toc]]` 必须独占一行。标题里的 `^` 标记与容器内标题不会进目录。

#### 脚注

```markdown
正文[^note]

[^note]: 脚注内容，可缩进续行。
```

行内脚注：`^[这是一条行内脚注]`。

脚注区输出 `<div class="footnotes">`，每条带 `id="footnote-def-N"`、`data-footnote-back` 返回链接。

#### Critic 标记

| 语法           | 输出                                   |
| ------------ | ------------------------------------ |
| `{++新增++}`   | `<ins class="md-critic-add">`        |
| `{--删除--}`   | `<del class="md-critic-del">`        |
| `{~~旧~>新~~}` | `<del>` + `<ins>`                    |
| `{==高亮==}`   | `<mark class="md-critic-highlight">` |
| `{>>批注<<}`   | `.md-critic-comment` + `data-tip`    |

注意 `{==…==}` 与行内 `==…==` 是两套规则。

#### 定义列表

```markdown
术语
: 定义一
: 定义二
```

续行需缩进 2 空格或 tab，内部换行显示为 `<br>`。

#### 转义与实体

反斜杠可以把有语法含义的字符还原为字面量：

```markdown
\*不是强调\*
\`不是代码\`
\::\:tip 不是容器
\\ 输出一个反斜杠
```

可转义的字符集是 CommonMark 的 ASCII 标点集合：``!"#$%&'()*+,-./:;<=>?@[]^_`{|}~``。

实体：

- 命名实体按固定表解析（`&copy;`、`&nbsp;` 等），未收录的命名实体原样保留。
- 十进制 `&#65;`、十六进制 `&#x41;` 解析为对应字符。
- 裸 `&` 在输出时转成 `&amp;`，因此最终 HTML 始终合法。

#### 自动链接

自动链接走两条互不相干的路径：**尖括号形式**是 CommonMark 规定的，**裸链接**是扩展，受 `autolink` 开关控制。

##### 尖括号形式

```markdown
<https://example.com/a?b=1>
<ftp://files.example.com>
<user@example.com>
```

- `<scheme:…>`：scheme 必须字母开头、总长 2–32，内部不能有空格或 `<>`。所以不只是 http，`ftp:`、`mailto:`、`ssh:` 都能成链。  
- `<local@domain>`：输出 `mailto:`。local 部分允许 ``A-Za-z0-9.!#$%&'*+/=?^_`{|}~-``，域名按 label 校验，每个 label 不超过 63 字符。
- 尖括号形式**不受 `autolink` / `gfm` 开关影响**。`autolink:false` 只关裸链接，`<https://…>` 照旧渲染成链接。
- `javascript:` / `vbscript:` / `data:` / `file:`（任意大小写）在尖括号形式里也不会成链，降级为纯文本；这条协议白名单与 `html` 开关无关。
- 与 HTML 的优先级：`<div>` 命中 HTML 规则，`<https://…>` 命中自动链接规则，两者互不干扰。`html:false` 时 `<div>` 被转义成文本，`<https://…>` 仍是链接。
- 括号内出现空格或换行即不成立：`<https://x.com/a b>` 整段按字面输出。
- `www.` 不能塞进尖括号：`<www.x.com>` 原样输出，这是 CommonMark 的规定。

##### 裸链接

识别前缀只有三个，大小写不敏感：`http://`、`https://`、`www.`。`ftp://x.com`、`//x.com`、`mailto:a@b.com` 裸写都不会变成链接。

**前面紧贴什么字符会否决识别**

裸链接必须"独立起步"。命中前检查前一个字符，下列情况直接不识别：

| 前一字符                  | 例子                                                      | 原因               |
| --------------------- | ------------------------------------------------------- | ---------------- |
| 字母、数字、`_`、`-`、`.`、`/` | `ahttps://x.com`、`1https://x.com`、`x.com/https://y.com` | 视为某个词或路径的一部分     |
| `<`                   | `<https://x.com>`                                       | 交给尖括号规则，避免重复识别   |
| `[`                   | `[https://x.com]`                                       | 可能是链接文字          |
| `](`                  | `[t](https://x.com)`                                    | 链接目标由链接规则处理      |
| `"` 或 `'`             | `"https://x.com"`                                       | 常见于 HTML 属性或引号引用 |
| 字母数字加 `=`             | `href=https://x.com`、`a1=https://x.com`                 | 属性赋值             |

反过来，空格、汉字、`(`、`（`、`「`、`:`、`@`、`#` 以及单独的 `=` 都允许：`见 https://x.com`、`(https://x.com)`、`=https://x.com` 都能识别。

**遇到什么字符停下**

匹配主体一直延伸到下列字符为止：

- 空白（空格、tab、换行）
- `<>"'`
- 中日韩符号区 U+3000–U+303F：`、` `。` `「` `」` `【` `】` `〈` `〉` 等
- 全角标点 U+FF01–FF0F、U+FF1A–FF20、U+FF3B–FF40、U+FF5B–FF65：`！` `？` `，` `：` `；` `（` `）` `［` `］` 等
- 零宽字符 U+200B–U+200D、U+FEFF
- `≠`
- 反引号、竖线、`{`、`}`、`^`

因此裸链接 `<https://x.com/a> | b` 只会链接到 `<https://x.com/a`，`> | b` 留在链接外面。

但别指望这条能救表格：**表格是先按 `|` 切单元格、再解析行内的**。在单元格里写 `<https://x.com/a> | b`，这一行会多切出一列（表头 2 列、数据行 3 列），切完的两半都不再是完整链接；写成 `<<https://x.com/a> | b>` 也一样会先被切开，开头那个 `<` 反而变成字面量。表格里必须写 `\|`：`<https://x.com/a\|b>` 才是「一个单元格 + 一条链接」。`|` 被列为停止字符，只影响裸链接在正文里的边界，不改变切表顺序。

**尾部裁剪**

匹配到的串还要从尾部逐字符剥，直到不再变化：

| 尾部字符                                            | 处理                             |
| ----------------------------------------------- | ------------------------------ |
| `#`                                             | 去掉（`https://x.com#` 变成指向首页的链接） |
| `!` `"` `'` `*` `,` `.` `:` `?` `_` `~` 与反引号、竖线 | 去掉（句末标点与 Markdown 标记不进链接）      |
| `)` 且右括号多于左括号                                   | 去掉（成对的 `(a)` 保留，孤立的 `a)` 去掉）   |
| `]`                                             | 去掉                             |
| 汉字                                              | 见下                             |

汉字的规则最细，它决定中文句子里 URL 到哪里结束：

1. 汉字落在**路径**里（第一个 `/` 之后）→ 保留。中文路径合法：`https://x.com/中文路径` 整条成链。
2. 汉字落在 `?` 或 `#` 之后 → 保留：`https://x.com?q=中文`、`https://x.com#锚点` 都带上查询与锚点。
3. 域名段本身含汉字（IDN）→ 保留：`https://例子.中国`、`www.例子.中国` 正常识别。
4. 纯 ASCII 域名后面直接粘汉字 → 一直剥到域名结束：`https://x.com中文说明` 得到链接 `https://x.com` 加上正文 `中文说明`。

**补全与编码**

- `www.` 开头的链接，`href` 自动补成 `http://www.…`，显示文字保持原样。
- `href` 里的 `(` `)` 统一改成 `%28` `%29`，空白、引号与控制字符按百分号编码，非 ASCII 字符逐字符 `encodeURIComponent`。所以 `https://x.com/a_(b)` 的 `href` 是 `https://x.com/a_%28b%29`。
- 显示文字始终是原始串，不做编码。

**生效位置**

除代码之外，段落、标题、列表、引用、表格单元格里都会识别。下列位置不会识别，因为它们先被别的规则吃掉：

- 行内代码与围栏代码块
- 链接文字：`[https://a.com](https://b.com)` 的方括号内不会再生成一个链接，最终只有一个 `<a>`（HTML 不允许嵌套）
- 链接目标：`[t](https://x.com)` 的圆括号内由链接规则处理
- 图片 `alt`
- HTML 标签内部

**开关**

`autolink:false` 关闭全部裸链接；`gfm:false` 会连带关闭（除非 `autolink` 被 `locked`）。`:::cfg` 里写 `gfm:false` 也会联动，规则见「配置项」一节。

#### 空白行与首字下沉

- 连续空行达到 `blankmin`（默认 2）时输出 `.md-blank-line`，高度按 `1.9em × 行数` 计算。
- `dropcap:true` 时首段首字符输出 `.md-dropcap-letter`；如果首段实际只有一行，客户端会移除下沉，避免错位。

#### 代码行标记

````markdown
```js
const a = 1; // [!code highlight]
const b = 2; // [!code focus:2]
const c = 3; // [!code ++]
```
````

| 标记                          | 效果           |
| --------------------------- | ------------ |
| `highlight` / `highlight:N` | 高亮行（可连续 N 行） |
| `focus` / `focus:N`         | 聚焦行          |
| `++`                        | 新增行          |
| `--`                        | 删除行          |
| `error` / `warning`         | 错误 / 警告行     |
| `word:xxx`                  | 标记关键字        |

AST 中这些行标记放在 `codeBlock.marks`，字段为 `{ '行号': { type: '_codeMark', mark: '标记名' } }`（用 `_codeMark` 与行内 `highlight` 节点区分）；渲染不会改写 AST。

围栏 meta 还支持：

- `hl=1,3-5` 或 `{1,3-5}`：高亮指定行，给对应的 `.code-line` 加 `data-hl="1"`。两个构建都支持；无交互版在检测到 `hl=` 时会自动升级成带行号的 wrapper 结构（否则只是一整块 `<pre>`，没法按行着色）。
- `title="app.js"` / `filename="app.js"` / 裸 meta（`js app.js`，即语言后面直接跟文件名）：渲染阶段不处理，`mountMarkdown()` 时由 `initCodeTabs` 在头部上方插入 `.code-block-tabs` 文件名标签。含 `k=v` 的其他 meta 不会变成标签。
- `line-numbers` 之类的参数并不存在；行号在完整版里是无条件输出的。
- `data-nohl` 不对用户开放，由 `hljs:false` 自动写入。

#### 表格标题与排序

```markdown
Table: 月度统计 {sort}
| 月份 | 收入 |
| --- | --- |
| 1月 | 120 |
| 2月 | 200 |
```

`Table:` 前缀生成 `<caption>`；`{sort}` 让表头可点击排序（数字列按数值，其他按文本，第二次点击反向）。导出按钮由 `tableexport` 控制。

#### Front matter

文档开头的 YAML front matter 会被整块删除，不参与解析，也不会进入 `renderMarkdownWithMeta()` 的 `meta`。

##### 识别边界

- 必须位于文档最开头。前面允许有 BOM（`\uFEFF`）和任意空行，这两者在归一化阶段先被去掉。
- 开始与结束都是单独一行的 `---`，行尾允许空格或 tab（`--- ` 合法）。
- 结束行可以没有尾随换行，也就是文件正好以 `---` 结束；也可以直接跟正文，不要求空行。
- 换行先统一成 `\n` 再判断，所以 CRLF 文件同样有效。
- 只删第一块。后面再出现的 `---…---` 按普通分隔线处理。

##### 必须是"像 YAML"的内容

不是任何 `---…---` 都删。块内每个非空行要满足下列之一，否则整块保留、按普通 Markdown 渲染：

- `key: value` 或 `key:`，冒号后是空白或行尾
- `- item`，YAML 列表项
- `# 注释`
- 以空白开头的续行，用于多行字符串或嵌套映射
- 以 `[` 或 `{` 开头的流式集合

这条判断是为了不吞掉正文开头的分隔线：

```markdown
---
一段普通文字
---
```

三行都不像 YAML，因此保留，渲染成 `<hr>` 加段落再加 `<hr>`；其中第二行会被 setext 规则变成 `<h2>`，这是 CommonMark 的行为。而 `---` + `title: A` + `---` 会被删除。

空块 `---` 紧跟 `---` 时，只有后面还有正文才删除；如果整个文档就这两行，按两个 `<hr>` 渲染，与 CommonMark 保持一致。

##### 不支持的形式

- TOML 的 `+++` 不识别，会原样进入正文。
- 不做真正的 YAML 解析：锚点、别名、多文档都不处理。块内出现第二行 `---` 时会提前结束，剩余部分按正文渲染。
- 不校验缩进是否合法，只做"像不像"的逐行判断。
- 缩进的 `---`（行首有空格）不算 front matter，按分隔线处理。

##### 与 meta 的关系

`renderMarkdownWithMeta()` 返回的 `meta` 只来自 `:::meta` 容器，front matter 永远不进 `meta`。需要标题、作者等结构化信息时用 `:::meta`：

```markdown
:::meta
title: 标题
author: 某人
:::
```

##### 对哈希的影响

删除发生在 `__cmHash` 之前，所以改动 front matter 不会改变代码块与标题的确定性 id。同一篇正文加不加 front matter，生成的 id 相同。

### 变量、宏与元数据

UpKram 不使用 `{{…}}` 或 `${…}` 插值，变量通过 `::var[key]::` 读取。

```markdown
:::let
name=Tom
version=1.0
:::

你好，::var[name]::，当前版本 ::var[version]::。
```

`:::meta` 写入的变量以 `meta.` 为前缀：

```markdown
:::meta
title: 文档标题
:::

标题是 ::var[meta.title]::。
```

规则：

- `:::let` 行格式为 `name=value` 或 `name: value`。
- `:::meta` 键支持 `:` 与 `：`。
- 宏参数只在宏体内可见，调用结束后恢复上下文（变量、宏表、meta 都会恢复）。
- 宏展开深度上限 8，超过产生 `macro-depth` 警告并输出字面文本。
- `::var[missing]::` 未定义时原样输出字面文本。

### 编号、图表与引用

```markdown
:::fig 架构图
![架构](arch.png)
:::

:::tbl 数据表
| A | B |
| --- | --- |
| 1 | 2 |
:::

:::eq 质能方程
E=mc^2
:::

见 ::ref[fig:架构图]::、::ref[tbl:数据表]::、::ref[eq:质能方程]::。
```

规则：

- `fig/tbl/eq` 的编号按出现顺序自增。
- slug 由标题生成；重复标题只注册第一次。
- 引用目标先过 `slugify` 再匹配，所以标题要按 slug 写（大小写、空格、标点都会被归一）。
- 纯数字是最稳的写法：`::ref[fig:3]::`。
- 单个区间可以写 `::ref[fig:2-4]::`，会展开成 2、3、4，并要求区间内每个编号都存在（缺一个就整体报 `ref-missing`）。
- **逗号列表不支持**：`::ref[fig:1,3]::` 现在会**原样输出指令文本**并产生 `ref-invalid-list` 警告（`validate()` 可见），不再静默变成图 1/2/3；`1,3-5` 同理。要引用多张不连续的图，只能写多条 `::ref`。
- 找不到目标时输出带 `.md-*-missing` 的占位并产生 `ref-missing` 警告。
- 标签文本来自 i18n 的 `fig.label/tbl.label/eq.label`。

---

## 浏览器交互

这一章只适用于 `upkram-all.js`。`upkram-ni.js` 不注册任何交互，输出是纯静态 HTML。

### 初始化契约

```js
KSMarkdown.mountMarkdown(root, markdown, config);
```

它依次做四件事：

1. `root.innerHTML = renderMarkdown(markdown, config)`
2. `root.classList.add('markdown-body')`
3. 按固定顺序绑定组件：图片 → 代码高亮 → 灯箱 → 拼贴 → 音频字幕 → GitHub 卡 → 聊天 → 目录 → 树 → 标签页 → 选择题 → 滑动卡 → 日期 → 标题锚点 → 标题折叠 → 数学 → Mermaid → 卡片堆 → 代码标签 → diff 回退 → 打字机/刮刮卡/抖动 → 表格排序 → 柱状图 → 脚注提示 → 表格导出 → 表格滚动 → 哈希渐隐 → 首字下沉校正 → 悬停折叠 → 无障碍
4. 在空闲回调里补做视频懒加载与 `poke` 观察

几个容易踩的点：

- **它会清空容器**。服务端已经生成 HTML 时，不要再调用它。
- **重复调用是安全的**：每次都会重新渲染，旧节点连同监听器一起被丢弃；重复绑定用 `dataset` 标记挡住。
- **部分交互是文档级委托**，在脚本加载时就安装好了：代码复制/折叠/换行、`::copy`、`::alt`、`::goto`、`:::hei`、`:::blur`、选择题、脚注跳转。也就是说，只做 `innerHTML = renderMarkdown(...)` 也能用这些；但标题锚点/折叠、目录、标签页、灯箱、表格导出必须走 `mountMarkdown()` 或对应的 `init*`。
- `mountMarkdown()` 会读取**最后一次渲染**写入的全局配置（如 `anchor`）。同一页面用不同配置渲染多份文档时，后渲染的配置会影响先挂载的锚点初始化。

### 标题折叠

这是 UpKram 默认开启、但最容易被忽略的交互。它不在渲染阶段发生，而是 `mountMarkdown()` 之后由 `initHeadingFold()` 绑定。

#### 渲染阶段写入了什么

```html
<h2 id="a" data-fold="1">标题</h2>
```

- `{fold}` → `data-fold="1"`
- `{nofold}` → `data-fold="0"`
- 不写 → 没有该属性

#### 初始化后发生了什么

对容器内**每一个** H1–H6（不只是带 `{fold}` 的）：

1. 生成一个随机 key：`data-fold-key="upkram-fold-xxxxxxxx"`，并加 class `md-h-has-fold`。
2. 以**同一个父节点**为组，把标题按 DOM 顺序排列。
3. 计算折叠范围：从标题的下一个兄弟节点开始，直到遇到第一个层级**小于或等于**它的标题为止（不含该标题）。范围只在同一父节点内，因此容器里的标题折叠不会影响容器外。
4. 读取 `data-fold`：`"1"` 立即折叠，`"0"` 或缺失保持展开。

折叠时：

- 标题加 `md-h-collapsed`，光标变 `pointer`。
- 范围内的每个兄弟节点加 `md-h-hidden`（`display:none !important`），立即隐藏。
- 隐藏使用**引用计数**：嵌套折叠时，内层展开不会把仍被外层隐藏的节点提前显示出来。
- 标题左侧的锚点按钮缩成 8px 圆点（CSS 规则 `.md-h-collapsed > .heading-anchor`）。

#### 鼠标交互

| 操作                     | 结果                      |
| ---------------------- | ----------------------- |
| 单击**已折叠**标题的任意位置（锚点除外） | 立即展开，阻止事件冒泡与默认行为        |
| 单击**已展开**标题的文字         | 只启动一个 400ms 计时器，**不折叠** |
| 在 400ms 内**再次单击**同一标题  | 折叠，并清除文本选区              |
| 单击已折叠标题的锚点圆点           | 展开（锚点自己的处理器）            |
| 单击已展开标题的锚点             | 复制该标题的链接（见下节）           |

也就是说：**展开是单击，折叠是双击**。单击展开后的标题不会发生任何事，这是为了避免"想选文字却把章节折起来"。双击折叠时会调用 `getSelection().removeAllRanges()`，避免选中标题文字。

#### 键盘

带 `data-fold` 的标题（即写了 `{fold}` / `{nofold}` 的）会补 `role="button"`、`tabindex="0"` 与 `aria-expanded`，`Enter` / `Space` 切换折叠，状态变化时同步 `aria-expanded`。其余标题不加 `tabindex`，避免长文档里 Tab 要穿过几十个标题——它们没有折叠入口，只能鼠标双击。

#### 与目录的联动

折叠/展开会同步目录中对应条目：

- 折叠时给最近的 `li` 加 `collapsed`，并在 `data-prev-collapsed` 里记住它原来是否折叠。
- 展开时只有"原来没折叠"的条目才恢复展开，不会粗暴地把用户手动折叠的子目录全部打开。

点击目录链接时，如果目标被折叠隐藏，会调用容器的 `__expandFoldTo(target)`：

- 最多向上查找 30 层；
- 找到包含目标的折叠标题后展开它，再继续检查，直到目标可见；
- 然后在下一帧 `scrollIntoView({behavior:'smooth'})` 并 `history.replaceState` 更新 hash。

这是一个**内部方法**（挂在容器 DOM 上），没有导出到 `KSMarkdown`，升级时不要依赖。

#### 状态与限制

- 折叠状态**不持久化**：刷新页面、重新 `mountMarkdown()` 都会回到 `data-fold` 的初始状态。
- `data-fold-key` 每次初始化随机生成，不能拿来存 localStorage。
- 折叠是纯客户端行为；`renderMarkdown()` 的输出里只有 `data-fold`，没有隐藏节点。
- 折叠范围按"同级或更高级标题"截断，所以 `## A` 下的 `### B` 会一起被 `## A` 折叠；`### B` 自己也可以再折叠它下面的内容。

### 标题锚点

`initHeadings()` 给每个标题追加：

```html
<span class="heading-anchor" role="button" tabindex="0" aria-label="复制链接">
  <span class="anchor-label"><span>H</span><span>2</span></span>
  <span class="anchor-check">![svg](data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCI+4oCmPC9zdmc+)</span>
</span>
```

交互：

1. 点击标题文字 → 锚点展开（宽度 3px → 12px，显示 `H2` 字样）。
2. 再点锚点 → 复制 `location.origin + location.pathname + '#' + id`，`history.pushState` 更新地址，平滑滚动到标题，图标变绿色对勾 1.2 秒。
3. 键盘 `Enter` / `Space` 直接复制（不要求先展开）。
4. 点击页面其他位置 → 所有展开的锚点收起。
5. 标题 `text-align` 为 `center/right/end` 时，标题自动变 `inline-block`，避免锚点跑到行首。

锚点颜色由标题的 `data-hd` 标记决定（见[标记字符](#标记字符与副标题)）。`anchor:false` 时整个初始化直接返回，连锚点都不会插入。

### 目录

```html
<nav class="md-toc">
  <div class="md-toc-header">
    <span class="md-toc-title">目录</span>
    <button class="md-toc-global-btn">…</button>
  </div>
  <div class="md-toc-content">…</div>
</nav>
```

- 头部按钮切换整个目录：`content.hidden` + `.toc-collapsed`，图标在 `fa-chevron-up` / `fa-chevron-down` 之间切换，文字在"收起/展开"之间切换。
- 每个有子项的 `li` 有一个 `.md-toc-toggle`，点击切换 `li.collapsed`；叶子节点是 `.md-toc-toggle.empty`，不可点。
- 目录链接点击会解码 `%xx`、按 `id` 精确查找目标（不是 `querySelector('#'+id)`，避免特殊字符问题），展开被折叠的祖先，再滚动。

### 代码块

完整版在渲染阶段就生成了完整骨架（行号、语言标签、统计、三个按钮），浏览器端只做三件事：

1. **高亮**：`IntersectionObserver` 在进入视口前 300px 时触发；用 `hljs.highlight(code, {language})`，语言未注册时退回 `highlightAuto`；结果按 150 行一段用 `requestAnimationFrame` 分批写入，避免长代码卡死主线程。
2. **复制**：克隆每一行、去掉 `.line-number`、按 `\n` 拼接，用 `textarea + execCommand('copy')`（兼容性优先，不依赖 Clipboard API），按钮图标变对勾 1.5 秒。
3. **折叠 / 换行**：折叠给 wrapper 加 `.collapsed`（`max-height:0`，头部保留）；换行给 `.code-block-body` 加 `.wrap-mode`（`white-space:pre-wrap`，行号 `position:sticky`）。

`hljs:false` 时 wrapper 带 `data-nohl="1"`，高亮直接跳过，但复制/折叠/换行仍然可用。

无交互版没有这套组件：它输出 `<pre data-meta><code class="language-x">`，只有出现 `[!code …]` 行标记时才升级成带语言标签和复制按钮的 wrapper。所以"代码块一定是 `.code-block-wrapper`"这个说法只对完整版成立。

如果 `hljs` 没有加载 diff 语法，`initDiffFallback()` 会按行首字符补 `.md-diff-add` / `.md-diff-del` / `.md-diff-hunk`，保证 `++` / `--` 标记仍然有颜色。

### 图片与灯箱

**加载态**

- `zoom:true` 时图片包在 `.img-placeholder` 里，带 `.img-loading` 指示器。这个包装只由完整版的渲染器生成——无交互版永远是裸 `<img>`，所以没有加载指示器，也没有灯箱入口。
- `load` 或 `error` 都会给 wrapper 加 `.loaded` 并隐藏指示器（裂图不会一直转圈）。
- 图片加载成功后会尝试用 canvas 导出 `data:image/png` 存到 `data-data-url`，供灯箱使用；跨域图片会抛异常，静默跳过。

**灯箱**

- 点击 `.img-placeholder img` 或 `.img-inline` 打开；被 `<a>` 包住的图片不绑定（尊重原链接）。
- 打开时锁 `body.overflow`，显示计数器、alt 文本、上一张/下一张、播放按钮。
- 键盘：`Esc` 关闭，`←` / `→` 切换（播放中禁用）。
- 滚轮缩放 0.5–5 倍；拖动平移；触摸双指缩放；松开后把缩放钳制在 1–3 倍、位移超过 300px 归位。
- 播放：每 3 秒切换一张，顶部进度条用 `requestAnimationFrame` 推进；到最后一张停止。

### 视频与音频

- `!video[...]` 的 YouTube / Bilibili / Vimeo 地址转成 iframe；其他地址是原生 `<video controls>`。
- iframe 外包 `.video-placeholder[data-video-loading]`，加载遮罩最少显示 400ms，最多等 5 秒，避免闪烁或永久转圈。
- 视频初始化放在 `requestIdleCallback`（无则 `setTimeout 1ms`），不阻塞首屏。
- `!audio[...]` 生成音频卡；三项用 `=` 分隔（音频、封面、字幕），中间项留空就能跳过封面。带 `.vtt` 字幕时，播放中会高亮当前字幕并自动滚动，支持字幕列表展开。

### 数学与 Mermaid

**数学**

- 渲染时如果全局有 `katex`，直接 `renderToString`；没有则输出 `<span class="math-inline" data-tex="…">` 占位。
- `initMath()` 只处理带 `data-tex` 且未 `data-rendered` 的节点，所以后加载 KaTeX 也能补渲染。
- `math:false` 不解析公式；`katex:false` 解析但输出 `.math-raw` 原文。

**Mermaid**

- 渲染输出 `<div class="mermaid" data-src="…" data-md="…">源码</div>`。
- 客户端在进入视口前 200px 时调用 `mermaid.run({nodes})`；如果节点宽度为 0（隐藏容器），每 300ms 重试，最多 100 次。
- 渲染完成 250ms 后加工具条：复制源码、放大。点击图表本身也会打开缩放层。
- 缩放层支持滚轮、双指、拖拽、`+/-/fit` 按钮、`Esc` 关闭、点背景关闭。
- 渲染出错的 SVG 不会加工具条。

### 表格

- **导出**：每个 `.table-wrapper` 生成右上角 CSV 按钮；内容加 UTF-8 BOM，含逗号/引号/换行的单元格用双引号包裹并转义；文件名来自 i18n `table.filename`。`tableexport:false` 或 `data-no-export` 时跳过。  
- **排序**：只有 caption 带 `{sort}` 的表格才有 `data-sortable="1"`。第一次点击升序，第二次降序；整列都能解析为数字时按数值，否则 `localeCompare`。表头可聚焦（`tabindex="0"`），`Enter` / `Space` 等价于点击；排序后同步 `aria-sort="ascending|descending"`，并清除其他列的 `aria-sort`。
- **横向滚动**：容器溢出时根据 `scrollLeft` 加 `.scroll-left` / `.scroll-right`，配合 CSS 做两端渐隐。

### 折叠块、标签页与树

- `:::detail_`：`pointerenter` 展开、`pointerleave` 收起；焦点在内部时保持展开；`summary` 支持 `Enter` / `Space` 手动切换。
- `:::tabs`：点击按钮切换 `.active`；`+` 版本有果冻指示器，用 `Element.animate` 做弹簧动画，`ResizeObserver` 负责在尺寸变化后重新定位。
- `:::tree`：点击文件夹行切换父 `li.collapsed`；点击链接不触发折叠（`e.target.closest('a')` 直接返回）。

### 测验、投票与卡片

- **选择题**：点击选项切换选中；单选互斥，多选可多；提交后正确项变绿、错选变红、漏选标黄；可重置；`+` 展示模式可以切换"我也要选/看答案"。
- **简答题**：答案与解析默认被 `.md-saq-veil` 遮住，点击后揭示。
- **投票**：纯静态比例条，没有投票写回逻辑（没有后端）。
- **闪卡**：点击翻转；`:::flashcards` 是卡片堆，支持拖拽、圆点跳转、`←` / `→` 切换、`Enter` 翻转。
- **滑动卡**：`:::swipe` 用 Pointer Events 做拖拽，松手按速度决定翻页还是回弹。

### 其他小交互

| 组件                   | 行为                                       |
| -------------------- | ---------------------------------------- |
| `::copy` / `:::copy` | 复制 `data-copy`，图标变对勾 1.5s                |
| `::alt`              | 点击循环切换选项，260ms 的 `switching` 动画          |
| `::goto`             | 平滑滚动到目标 id                               |
| `::hei`              | 点击显示；点其他位置或另一个 `hei` 时收回                 |
| `:::blur`            | 点击揭示；点别处收回；同一时间只显示一个                     |
| `:::scr`             | canvas 刮开；按网格统计，整体清除比例与单元格清除比例同时达标后才整体揭示 |
| `::cursor`           | 进入视口后逐字打印，80ms/字；点击重播                    |
| `::shake`            | 进入视口后按参数抖动；`times=0` 时无限循环               |
| `:::chat` 的 `poke`   | 点击或进入视口时触发抖动                             |
| `::ref` / `::date`   | 引用跳转；日期每秒刷新相对时间                          |
| `:::ghr`             | 进入视口 200px 时请求 GitHub API，带两级缓存          |

### 键盘与无障碍

初始化会补一批 `tabindex` / `role` / `aria-*`，并统一处理 `Enter` / `Space` 激活：

覆盖元素：`.md-hei`、`.md-alt`、`.md-ref`、`.md-copy`、`.md-copy-block`、`.md-blur`、`.chat-quote`、`.chat-redpacket.clickable`、`.audio-sub`、`.footnote-back`、`.bar-fill`、`.md-typewriter`、`.md-scratch`、`.img-placeholder img`、`.img-inline`、`[data-tip]`、`.md-toc-toggle`、`.md-toc-global-btn`、`.tree-folder > .tree-row`、`.md-tabs`、`.md-mcq`、`table[data-sortable] th`、`.md-swipe`、`.md-fc-list > .md-fc`、`.md-fcs`。

已经设置的 ARIA 包括：`aria-expanded`（目录/树/标签页）、`aria-selected`、`aria-controls`、`aria-checked`（选项）、`aria-live`（测验结果）、`aria-sort`（表头，随排序状态更新）、`aria-label`（图片、锚点、圆点等）。

已知缺口：

- 折叠状态不持久化，刷新后回到文档声明的初始状态。
- 灯箱没有焦点陷阱（Tab 可以跑到背后的页面）。

---

## 样式与主题

### 作用域

正文规则以 `.markdown-body` 为根；灯箱、SVG 缩放层、tooltip 是 `body` 级全局元素，不受容器限制。

```html
<div class="markdown-body">
  
</div>
```

`mountMarkdown()` 会自动加这个 class；手动 `innerHTML` 时必须自己加，否则大部分样式不生效。

### 深色模式

CSS 不读取 `prefers-color-scheme`，只认 class：

```html
<html class="dark">

<body class="dark">
```

两种写法都支持（选择器是 `:is(html.dark, body.dark)`）。切换时读 `localStorage`，没有记录时再看系统偏好，然后给 `<html>` 加/移除 `dark` 即可。

### 变量

根上定义了 9 个内部变量：

| 变量            | 用途         |
| ------------- | ---------- |
| `--a`         | 表面/卡片底色    |
| `--b` / `--c` | 浅色强调底      |
| `--d`         | 边框         |
| `--e` / `--f` | 半透明表面      |
| `--g` / `--h` | 深色模式强调底/边框 |
| `--k`         | 阴影         |

它们没有稳定的语义命名，**不承诺跨版本兼容**；要改主题，优先覆盖具体组件的 class，而不是改这些变量。

### 字体与图标

- 正文：`Inter`，回退到系统 sans-serif。
- 代码：`JetBrains Mono`，回退到 `SF Mono / Consolas / monospace`。
- 图标：Font Awesome 6。组件里大量使用 `<i class="fas fa-…">`，不加载图标字体时这些 `<i>` 是空的，布局仍然正常。
- 代码块固定深色背景（`#0D1117`），在浅色主题下也是深色，这是刻意设计。

### 自定义

最稳妥的方式是覆盖组件 class：

```css
.markdown-body .md-callout-tip { border-left-width: 6px; }
.markdown-body .code-block-wrapper { border-radius: 6px; }
```

不要依赖压缩后的选择器顺序；同优先级下后写的规则会赢，但源码顺序可能随版本变化。

---

## 国际化

内置 10 种界面语言：

`zh-CN / en / zh-TW / ja / ko / de / fr / es / pt-BR / ru`

```js
renderMarkdown(md, { lang: 'ja' });
renderMarkdown(md, { lang: 'EN' });        // 不区分大小写
renderMarkdown(md, { i18n: { 'code.copy': 'COPY' } });
```

每种语言 103 条词条，覆盖目录、代码复制、选择题、闪卡、聊天、红包、投票、音频字幕、Mermaid、GitHub 卡、表格导出、交叉引用、相对时间等。两个构建用同一张表，可以逐条覆盖：`renderMarkdown(md, { i18n: { 'code.copy': 'COPY' } })`。

复数规则：

- 词条可以是字符串，也可以是 `{ one, few, many, other }`。
- 俄语按俄语数词规则选择（`1 голос` / `2 голоса` / `5 голосов`）。
- 其他语言按单复数二分。
- 占位符 `{n}`、`{name}`、`{time}`、`{key}` 由调用处替换。

语言选择优先级（实测）：

1. `lang` 参数，大小写不敏感；未知值静默回退。
2. `i18n` 传字符串时也当语言用（`i18n: 'en'` 等价于 `lang: 'en'`）。
3. `i18n` 传对象时按 key 覆盖，覆盖发生在选完语言之后。
4. `:::cfg` 里的 `lang`（只影响它之后的块）。
5. 以上都没有时回退 `zh-CN`。

```js
renderMarkdown(md, { lang: 'JA' });              // => 目次
renderMarkdown(md, { i18n: 'en' });              // => Contents
renderMarkdown(md, { i18n: { 'toc.title': 'CONTENTS' } });
renderMarkdown(md, { lang: 'xx' });              // 未知语言 => 目录
```

输出里的 `data-lang` 只是给 CSS/客户端用的标记，**不参与**语言选择——不要指望给它设个值就切换语言。

文档里出现多个 `:::cfg lang=…` 时，`langattr` 会自动开启，给顶层元素补 `lang` 属性，方便浏览器断词与屏幕阅读器切换语音。

---

## 安全

### 默认值

`html: true`：原始 HTML **原样输出，不做任何消毒**。

```js
renderMarkdown('<img src=x onerror=alert(1)>'); // 原样输出，浏览器会执行
```

处理任何不可信内容，必须显式关闭：

```js
renderMarkdown(userInput, { html: false });
```

### `html:false` 到底做了什么

它把 HTML 当**文本转义**，不是删除：

```js
renderMarkdown('<script>alert(1)</script>', { html: false });
// => <p>&lt;script&gt;alert(1)&lt;/script&gt;</p>
```

页面上会看到 `<script>alert(1)</script>` 这行字，但不会执行。

同时：

- `javascript:` / `vbscript:` 链接不生成 `<a>`，只保留链接文字。
- `javascript:` / `data:text/html` 图片 `src` 被置空。  
- `data:image/png|jpeg|gif|webp|avif|bmp` 内嵌图片仍然允许。
- 其他非 `http/https/ftp` 协议的图片 `src` 置空。

### 链接协议白名单

`isSafeHref()` 允许：

`http / https / ftp / ftps / mailto / tel / sms / irc / ircs / git / ssh / news / nntp`

相对路径、`#anchor`、`?query` 始终允许。协议判断不区分大小写，但会先 `trim()`。

### 网络与隐私

以下能力会主动发起第三方请求，接入前需要评估：

| 能力                       | 目标                         | 说明                      |
| ------------------------ | -------------------------- | ----------------------- |
| `::qr`                   | `api.qrserver.com`         | URL 会出现在第三方日志里；含 token/api_key/secret 等参数时产生 `qr-sensitive-url` 警告 |
| `:::ghr`                 | `api.github.com`           | 只发送仓库名；受 GitHub 速率限制    |
| `:::link` / `:::game` 封面 | 图片原地址                      | 普通的 `<img>` 请求          |
| 视频                       | YouTube / Bilibili / Vimeo | iframe 会加载对方的脚本与 Cookie |

### 不做的事情

- 不做 DOM 消毒（没有 DOMPurify 之类的白名单过滤）。
- 不限制 `iframe` / `video` 的来源（`!video` 只识别平台域名，但原始 HTML 里的 iframe 不受控）。
- 不提供 CSP、SRI、nonce。
- `validate()` 只做结构检查（含上文列出的引用/二维码警告），不是安全工具；URL 与图片协议请用 `validateSecurity()`。

如果内容来自最终用户，建议在 UpKram 输出之后再过一遍专业消毒器，或在严格 CSP 下运行。

---

## 确定性与缓存

代码块、聊天消息、公式块需要唯一 ID。ID 来源于 `ctx.stamp`：

- 默认：文档内容的 FNV-1a 哈希（32 位，转 base36）。
- 指定 `seed`：`String(seed)` 直接作为前缀。

```js
renderMarkdown(md, { seed: 'my-page' });
```

用途：

- SSR 与客户端 hydration 的 `id` 一致，不会出现"复制按钮指向不存在的块"。
- 静态站点增量构建不产生无意义 diff。
- 快照测试稳定。
- 同一文档在多个页面复用时，用不同 `seed` 避免 ID 冲突。

注意：

- 哈希只覆盖**渲染前**的 Markdown 文本（front matter 已删除、换行已归一化）。
- 相同内容 + 相同配置 = 相同 HTML；配置不同（例如 `headnum`）会改变内容与 ID 序号。
- `seed` 只影响 ID 前缀，不影响解析结果。
- `upkram-ni.js` 里带 `[!code …]` 行标记的代码块与其他代码块一样使用 `seed` / 内容哈希生成稳定 id，同一输入连续渲染结果一致；无需事后重写 `id`/`data-copy`。

---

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

`RENDERERS` 是一张 127 项的表：键是 AST 节点类型，值是 `(node, ctx) => string`。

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

分组只是阅读方便，代码里是一张平表。合计 16 + 26 + 6 + 4 + 6 + 3 + 21 + 45 = 127。

### 扩展点

仓库没有提供插件系统，也没有导出 `RENDERERS`。要定制输出，现实的做法是：

1. **配置层**：优先找现成的键（`zoom`、`anchor`、`hljs`、`decorations`、`containers`…）。
2. **CSS 层**：覆盖 `.md-*` class，见[自定义](#自定义)。
3. **后处理**：对 `renderMarkdown()` 的字符串做 DOM 解析再改写，或者 fork 一份源码改 `RENDERERS`。

直接改 `upkram-*.js` 里的 `RENDERERS` 是可行的（它就在模块作用域里），但升级时要重新合并。

---

## 兼容性

### 标准符合度

| 规范              | 官方套件  | 增强感知语义 DOM | 普通 DOM 对比 | 纯文本 | 字节级 |
| --------------- | ----- | ---------- | --------- | --- | --- |
| CommonMark 0.30 | 652 例 | 652 / 652（100.0%） | 652 / 652（100.0%） | 100.0% | 73.8% |
| GFM             | 677 例 | 677 / 677（100.0%） | 677 / 677（100.0%） | 100.0% | 73.0% |

「增强感知」先把被测输出里 UpKram 有意保留的增强结构中和：代码块 UI 还原为标准 `<pre><code>`、去掉按钮与图标、`<br>` 视为换行边界、表格包装层透明化、智能标点还原，再与官方期望 HTML 做语义 DOM 比较。

**preset 下输出就是标准 HTML**（无自定义 `id`、无 `target`/`rel`、无懒加载壳、无代码块富容器、表格用 `align` 属性而非内联 style、任务列表输出真实 `<input type="checkbox">`），所以用任何第三方 DOM 对比工具都能直接得到上表「普通 DOM 对比」一列：**CommonMark 与 GFM 均为 100.0%**。

剩下的只有纯空白差异（软换行输出空格而非换行、块级元素间的换行符数量），不改变 DOM 结构与文本内容——纯文本一致率同样是 100%。要把空白也对齐到字节级需要重写渲染器的换行策略，目前不做。

字节级一致率 73.8%（CommonMark）/ 73.0%（GFM，均在一键 preset 口径下），差值来自上述空白格式，不是语义失败。逐例结果与横向数据见仓库内的 `UpKram_Benchmark_Report.html` 和 `bench/results/*.json`。

此外还有 **1245 例差分护栏**：10 类随机病态语料（未闭合、深层嵌套、损坏结构、极端文本、极端属性、组合边界等）各 90 例，加 345 例固定边界用例。语料由固定种子生成，`bench/results/differential.json` 里带 `corpusHash` 指纹，重跑可校验语料未被改动；覆盖 all/ni 语义一致、AST / Token 一致、节点位置、往返、确定性与 API 崩溃检查。

规范测试现在直接用内置 preset，**源码既有配置默认值一律未改**：

- CommonMark：`{preset:'commonmark'}`。
- GFM 核心章节：`{preset:'gfm-core'}`；扩展章节（编号 ≥ 622）：`{preset:'gfm'}`。

两者等价于此前的逐项传参（`{lazycontinuation:true, autolink:false/true, wikilink:false, gfmsingletilde:true, disallowedhtml:true}`，CommonMark 另加 `gfm:false`），不再需要手配一堆开关。

`upkram-all.js`（完整版）与 `upkram-ni.js`（SSR / 无交互版）同步实现，语义抽样 8/8 一致；两者的代码块包装、图片壳等输出格式差异属于既有设计，不是符合度差异。[与 CommonMark 的差异](#与-commonmark-的差异)一节描述的是**源码默认配置**下的行为取舍，与上述测试口径不同。

### 运行环境

| 环境            | 支持情况          |
| ------------- | ------------- |
| Chrome / Edge | 近两年版本         |
| Firefox       | 近两年版本         |
| Safari        | 近两年版本（含 iOS）  |
| IE 11         | 不支持           |
| Node.js       | ≥ 10（CJS）     |
| ESM           | 无原生构建，需打包器互操作 |

运行时所依赖的 API：

- 基础：`Map`、`Set`、`Object.assign`、`Array.from`、`Element.closest`、`String.padStart`。
- 渐进增强：`IntersectionObserver`、`ResizeObserver`、`MutationObserver`、`requestIdleCallback`、`navigator.clipboard`、`Element.animate`。
- 上述渐进 API 都有守卫或回退：没有 `IntersectionObserver` 就立即执行，没有 `requestIdleCallback` 就 `setTimeout`，没有 Clipboard API 就 `execCommand`。

`upkram-ni.js` 使用了 `const` / `let` / 箭头函数，需要 ES2015+；`upkram-all.js` 主要是 ES5 风格，但同样依赖上面列出的内置对象，所以也不能跑在真正的老浏览器里。

---

## 性能

实现上的几个选择：

- 块级解析单遍扫描，行内规则用 sticky 正则逐条尝试，避免全局回溯。
- 链接引用、缩写、脚注在解析前预扫描，避免二次遍历。
- 代码高亮按 150 行分帧，长代码不会一次性阻塞。
- 图片、视频、Mermaid、GitHub 卡都用 `IntersectionObserver` 延迟到接近视口。
- 表格导出、滚动渐隐、脚注提示在 `mountMarkdown()` 时一次性绑定，使用 `dataset` 标记幂等。

已知的热点：

- 超长单行（几十万字符无换行）会拖慢行内解析，这是所有正则型解析器的通病。
- 嵌套很深的容器会线性增加递归深度；宏展开有 8 层上限，容器没有硬上限。
- 5000 个未闭合 `**` 会退化为字面文本，但解析时间仍随输入长度增长。

---

## 已知限制

这一节只写**当前实现确实做不到、或者会丢信息**的地方。语法本身的取舍（`html:false` 是转义而不是删除、`:::ghr` 的数据在浏览器端取、`:::left` 只能放进 `:::row` 等）属于设计，不算限制，各自写在对应的语法小节里。

### 输出保真度

1. **字节级 HTML 与官方期望存在空白差异**：`preset` 下输出已是标准 HTML（无自定义 `id`、`target`/`rel`、懒加载壳、代码块富容器），普通 DOM 对比与纯文本均为 **100%**；未对齐的只是软换行与块间换行的空白格式。默认配置下仍会输出增强 DOM，行为取舍见[与 CommonMark 的差异](#与-commonmark-的差异)，实测口径见[兼容性](#兼容性)。
2. **`simpleHtmlToMarkdown()` 不保证往返一致**：自定义 class、内联样式、`data-*`、事件属性都会丢，只能还原语义结构。
3. **`markdownToPlainText()` 是有损转换**：链接只留文字，图片只留 alt，列表层级被压平，表格压成单元格文本。

### 浏览器端

1. **数学、代码高亮、Mermaid、emoji、图标依赖外部库**，缺失时降级（`$…$` 显示原文、代码不着色、Mermaid 显示源码），降级不报错。依赖清单见[可选依赖](#可选依赖)。
2. **`:::ghr` 的仓库信息要联网**：请求 `api.github.com`，失败时退化为静态卡片，只有仓库名可点。
3. **折叠状态不持久化**：刷新后回到文档里 `{fold}` / `{nofold}` 声明的初始状态。
4. **灯箱没有焦点陷阱**：打开后按 Tab 仍可能跑到背后的页面元素上。
5. **无交互版没有交互层**：复制按钮、排序、灯箱、目录收起都需要 `upkram-all.js`；只引 `upkram-ni.js` 时这些控件是死的。

### 解析边界

1. **超长单行会拖慢行内解析**：几十万字符不带换行的段落，正则要反复尝试，见[性能](#性能)。
2. **容器嵌套没有硬上限**，递归深度随嵌套线性增长；宏展开有 8 层保护，容器没有。

---

## 常见问题

### 为什么换行都变成了 `<br />`？

默认 `breaks:true`。要标准行为，设 `breaks:false` 或 `preset:'commonmark'`。

### 为什么引号变成了弯引号？

默认 `smartypants:true`。关闭后引号会被转义成 `&quot;`，这是 `esc()` 的正常行为。

### 为什么代码块不是 `<pre><code>`？

因为 `upkram-all.js` 默认把每个围栏都包装成带行号、复制、折叠按钮的 `.code-block-wrapper`，`preset:'commonmark'` 也不会改变这一点（预设没有关闭 `hljs`）。想要纯 `<pre><code>`：用 `upkram-ni.js`，它默认就输出 `<pre data-meta><code class="language-x">`，只有 `[!code …]` 行标记或 `hl=` 才会升级成 wrapper。

### 如何关闭原始 HTML？

```js
renderMarkdown(md, { html: false });
```

注意它是转义显示，不是删除。

### 如何去掉复制按钮或外链箭头？

```js
renderMarkdown(md, { copy: false, links: false });
```

`copy` 只去掉代码块头部的复制按钮（`::copy` 自带的小图标不受影响），且在整篇渲染完成后统一处理，属于文档级开关；`links` 在渲染每个链接时读取，可用 `:::cfg` 从某一段开始关闭。

### 如何读取元数据？

```js
const { meta } = renderMarkdownWithMeta(md);
```

### 如何检测未闭合容器？

```js
const warnings = validate(md);
const unclosed = warnings.filter(w => w.type === 'unclosed');
```

### 如何让 SSR 与浏览器结果一致？

不要传随机 `seed`；默认的内容哈希已经稳定。KaTeX 与 Emoji 会改变渲染结果，SSR 与客户端要保持同样的加载状态。

### 为什么标题单击不折叠？

设计如此：单击展开，双击折叠。展开状态下单击只会启动 400ms 计时器，不会折叠。

### 为什么刷新后折叠状态恢复了？

折叠状态不持久化，只认 `{fold}` 的初始值。需要记住状态的话，自己在 `mountMarkdown()` 之后读 `data-fold-key` 写 localStorage，并在初始化后手动触发 `__setFold`（内部 API，不保证稳定）。

### 为什么锚点按钮不出现？

三种可能：没有调用 `mountMarkdown()`；渲染时传了 `anchor:false`；或者容器没有 `.markdown-body` 之外的初始化上下文。先检查 `__upkramCfg.anchor`。

### 为什么图标都是空白？

没有加载 Font Awesome。UpKram 只输出 `<i class="fas fa-…">`，不内置图标字体。

### 公式为什么不渲染？

`math` 关闭、`katex` 关闭、KaTeX 没加载，三者之一。`katex:false` 输出 `.math-raw` 原文；没加载 KaTeX 时输出带 `data-tex` 的占位，加载后调用 `initMath()` 仍可补渲染。

### 两个版本选哪个？

- 服务端渲染、静态站点、只要 HTML → `upkram-ni.js`。
- 需要折叠、锚点、灯箱、代码高亮、Mermaid、测验、看板 → `upkram-all.js` + `upkram-all.css`。

---

## 许可证

MIT License。

```
Copyright (c) UpKram contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
