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

<p align="center">一个“直接出成品页面”的 Markdown 解析器</p>

解析核心**零第三方运行时依赖**，一次渲染就能得到带目录、提示块、代码高亮外壳、图表、脚注、数学公式与交互组件的 HTML。内置**方言容器与行内语法**——聊天、看板、标签页、测验、时间线、文件树、闪卡、键位、复制、变量与交叉引用、行内填空——标准 Markdown 里没有这些，通用解析器也没有对应实现（见[方言容器与行内语法](#方言容器与行内语法)）。需要标准、干净的输出时，`preset: 'commonmark' | 'gfm-core' | 'gfm'` 一键切换，逐字节对齐官方规范（见[兼容性](#兼容性)）。

## 渲染效果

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

## 方言容器与行内语法

**方言**是 UpKram 相对标准 Markdown 独有的一套语法：`:::类型名` 开容器、`::` 前缀的行内扩展走行内（写法因名字而异，见下），无需插件即可渲染出成品组件。这是本项目最核心的差异化能力，通用 Markdown 解析器没有对应实现。

| 类别 | 写法 | 渲染结果 |
| --- | --- | --- |
| 聊天 | `:::chat` + `:::msg` | 头像与名字（均可隐藏）、气泡、时间戳、未读回执 |
| 看板 | `:::kanban` + `:::col` | 多列卡片，列色与计数自动生成 |
| 标签页 | `:::tabs` + `:::tab` | 浏览器端切换，可带果冻指示器 |
| 测验 | `:::mcq` | 单选/多选，选项 `* A.` / `- B.`（也兼容 `- [x]` / `- [ ]`） |
| 时间线 | `:::timeline` | 日期/标题/描述/颜色四段式，支持彩虹配色 |
| 文件树 | `:::tree` | 按路径前缀推导层级，文件与目录自动区分 |
| 进度条 | `:::pbar` | 百分比、上限、堆叠分段 |
| 对比卡 | `:::compare` + `:::col` | 左右双栏，颜色参数直接生效 |
| 闪卡 | `:::flashcard` | 正反面翻转 |
| 键位与复制 | `:::key` / `:::copy` | 键帽块、多行复制块（标题悬挂、不进剪贴板） |
| 变量与引用 | `:::let` / `::var[]::` / `:::fig` / `::ref[]::` | 变量替换、图表自动编号、交叉引用跳转 |
| 文本装饰 | `::hei[]::` / `::kbd[]::` / `::ruby[][]{pos=under}` | 遮挡、链式键位、注音 |
| 行内填空 | `::fill[标准答案\|别名]{提示}::`（提示可省略） | 行内输入框，回车或按钮判定，提交后小眼睛看答案 |

一个完整例子：

```markdown
:::chat 项目群
:::msg 张三 left 10:30
报告我今晚发
:::
:::msg 李四 right 10:31 "已读"
收到，我先看性能
:::
:::

:::mcq+ 第 1 题 · 单选
title: 哪个解析器双规范字节 100%？
* A. UpKram
- B. 其他引擎
^: 只有 UpKram 同时通过 CommonMark 与 GFM 的逐字节比对。
:::
```

方言容器与行内语法均开箱即用（方括号式、空格式、圆括号式等，写法见语法二）；完整清单与全部参数见 [语法（二）](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/syntax-blocks.md)，浏览器端由 `mountMarkdown()` 现场绑定交互。

## 特性

- **双构建**：`upkram-all.js` 自带浏览器交互，**SSR 与静态站点也用它**（服务端 `renderMarkdown()` 预渲染，浏览器 `hydrateMarkdown()` 补交互）；`upkram-ni.js` 只输出纯静态 HTML，仅适合 RSS、邮件、搜索快照等不需要交互的狭义用途。
- **方言语法**：`:::容器` 与 `::行内扩展` 开箱即用，聊天、看板、测验、时间线、闪卡、键位、复制、变量与引用全都有现成渲染和交互（见[方言容器与行内语法](#方言容器与行内语法)）。
- **零打包依赖**：仓库不 require/import 任何第三方包；KaTeX、Mermaid、highlight.js、EmojiConvertor 都是**可选**的浏览器全局对象，缺失时自动降级（见[安装](#安装)）。
- **语义化输出**：标题/段落/列表/表格使用标准标签，增强组件用 `.md-*` / `.chat-*` 命名空间，不污染业务 class。
- **确定性 ID**：不传 `seed` 时按文档内容做 FNV-1a 哈希，同一输入永远得到同一份 HTML，SSR 与客户端不会错位。
- **文章级配置**：`:::cfg` 可以在文档内部改配置，`locked` 可以禁止文章改宿主关心的键。
- **图片灯箱**：`upkram-all.js` 自动为图片绑定灯箱，支持以手势位置为锚点的缩放与平移、±90° 旋转、缩略图导航栏、全屏、下载/复制地址/新标签页打开、加载与失败重试、焦点陷阱与背景 `inert`、10 语言工具栏；`lightboxdelay` / `lightboxthumbs` / `lightboxdownload` 可配置。
- **柱状图千分位与罗马列表**：`chartbar` 普通与堆叠模式均支持 `1,000` 等千分位分隔符；有序列表支持 `i.` / `IV.` 罗马数字编号（`type="i" / "I"`）。
- **多语言界面**：`zh-CN / en / zh-TW / ja / ko / de / fr / es / pt-BR / ru`，界面文案支持复数规则与逐条覆盖。
- **可校验**：`validate()` 返回未闭合容器、宏递归、引用缺失、校验和长度等结构化警告；`validateSecurity()` 额外检查不安全 URL、图片地址与二维码隐私风险。
- **结构化 API**：`parseToAst()` / `tokenizeInline()` 输出递归冻结的只读 AST / Token 树，节点带源码位置；`lintMarkdown()` 基于它做写作质量检查，`usePlugin()` 允许覆盖渲染器。
- **npm 包**：`import`/`require` 均可用，附 TypeScript 类型声明；默认走无交互版，`upkram/all` 走完整版。
- **默认安全边界清晰**：`html:false` 转义原始 HTML，链接协议白名单，图片协议白名单；但**默认 `html:true` 不消毒**，处理用户内容必须显式关闭。

## 安装

### 直接引入

浏览器端只需两个文件——一份 CSS、一份 JS，复制到项目里即可：

```html
<link rel="stylesheet" href="/assets/upkram-all.css">
<script src="/assets/upkram-all.js"></script>

<article id="doc"></article>
<script>
  KSMarkdown.mountMarkdown(document.getElementById('doc'), '# 标题\n\n正文。');
</script>
```

`mountMarkdown(root, markdown, config?)` 会**先渲染再绑定交互**，并给 `root` 加上 `markdown-body` class。这是浏览器端最省事、也最不容易出错的用法。

内容已经由服务端渲染好时，用 `hydrateMarkdown(root)` 只绑定交互、不重绘容器：

```js
KSMarkdown.hydrateMarkdown(document.getElementById('doc'));
```

服务端用 `upkram-all.js` 的 `renderMarkdown()` 预渲染，浏览器引入 `upkram-all.js` 后调一次 `hydrateMarkdown()`，即可省掉客户端解析又保留完整交互。

### Node.js

```js
const UpKram = require('./upkram-all.js');

const html = UpKram.renderMarkdown('# 标题\n\n段落。');
```

只要纯 HTML（RSS、邮件、搜索快照等不需要交互的场景）时用无交互版：

```js
const { renderMarkdown, validate } = require('./upkram-ni.js');
```

注意它不注册任何交互：代码块是裸 `<pre>`、表格没有包装层，测验/闪卡/标签页等控件点不动。做 SSR 请用 `upkram-all.js` 渲染 + `hydrateMarkdown()` 补交互，见上文。

两个文件都是 IIFE + CommonJS 导出：`module.exports` 可用，浏览器里挂到 `window.KSMarkdown`。另外提供 ESM 包装（`upkram.mjs`、`upkram-ni.mjs`、`upkram-all.mjs`），`"type": "module"` 的项目可直接 `import`。

### npm / CDN

已发布到 npm：`npm install upkram`。默认入口是无交互版 `upkram-ni.js`（`require('upkram')` / `import 'upkram'`），完整版走 `upkram/all`；附 TypeScript 类型声明，CSS 走 `upkram/upkram-all.css`（已内联裁剪字体，单文件即可；另有 `upkram-fa.css`、`upkram-nofa.css`）。要求 Node.js ≥ 14（`engines` 已声明）；装包后带 `upkram` 命令，见[命令行](#命令行)。

不用 npm 时还有两种做法：

1. 复制文件到项目（最稳）。
1. jsDelivr 的 GitHub 直链：`https://gcore.jsdelivr.net/gh/cuizihang1145/UpKram@main/upkram-all.js`（`gcore` / `fastly` / `cdn` 三个节点等价，国内建议 `gcore` 或 `fastly`）。仓库是公开的，直链可直接用；`@main` 永久指向 main 分支，内容随日常提交更新（jsDelivr 有缓存，更新可能有短暂延迟）。国内网络访问 jsDelivr 可能不稳，生产环境建议走 npm 或方式 1。

### 可选依赖

这是使用前最需要弄清的一件事：**UpKram 的解析核心没有依赖，但"完整视觉与交互"依赖若干可选资源。**

| 能力         | 需要的资源                             | 缺失时的行为                                                                      |
| ---------- | --------------------------------- | --------------------------------------------------------------------------- |
| 代码语法高亮     | `highlight.js`（全局 `hljs`）         | 代码仍按行渲染、可复制/折叠/换行，但没有着色；diff 行标记改用内置回退                                      |
| 数学公式       | `KaTeX`（全局 `katex`）               | 输出 `<span class="math-inline" data-tex="…">`，页面显示 `$…$` 原文；`initMath` 也不会生效 |
| Mermaid 图表 | `mermaid`（全局 `mermaid`）           | 输出 `<div class="mermaid">`，内部是源码文本                                          |
| Emoji 短代码  | `emoji-js`（全局 `EmojiConvertor`）   | `:smile:` 保持字面量，不转换                                                         |
| 图标         | `upkram-all.css` 已内联裁剪字体；`upkram-nofa.css` 需自行提供 FA6 字体 | 用 `all.css` 时图标正常；只用 `nofa.css` 且未提供字体时 `<i>` 为空，文字与布局不受影响                                                    |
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

## 快速开始

浏览器里最省事的用法（`mountMarkdown` 会先渲染再绑定交互）：

```html
<link rel="stylesheet" href="/assets/upkram-all.css">
<script src="/assets/upkram-all.js"></script>

<article id="doc"></article>
<script>
  KSMarkdown.mountMarkdown(document.getElementById('doc'), `
# 标题

:::tip 提示
支持 **Markdown** 与扩展容器。
:::
`);
</script>
```

Node.js 里只输出纯 HTML（RSS / 邮件 / 快照）：

```js
const { renderMarkdown } = require('upkram-ni');

const html = renderMarkdown(md, {
  html: false,        // 不可信内容必须关
  seed: 'post-42',    // 固定 ID 前缀
  lang: 'zh-CN'
});
```

做 SSR（服务端预渲染 + 浏览器交互）请用 `upkram-all.js` 的 `renderMarkdown()`，浏览器引 all.js 后调 `hydrateMarkdown()`；详见 [快速上手](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/getting-started.md#快速上手)。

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

# 静态检查：有 error 级诊断时退出 1（适合 pre-commit）
upkram lint post.md
upkram post.md --check > /dev/null
```

| 参数 | 说明 |
| --- | --- |
| `-o, --output <file>` | 写入文件；不传则写 stdout |
| `-p, --preset <name>` | `commonmark` / `gfm-core` / `gfm`，输出标准 HTML |
| `--gfm` / `--commonmark` | 预设简写 |
| `-s, --standalone` | 包成完整 HTML 文档（`<!DOCTYPE html>` …） |
| `--title <text>` | `--standalone` 的 `<title>`，默认取输入文件名 |
| `--css <href>` | `--standalone` 的样式表 `<link>` |
| `--check` | 渲染后同时 lint，有 error 级诊断时退出码 1（诊断写 stderr） |
| `-h, --help` / `-v, --version` | 帮助 / 版本号 |

`upkram lint [options] <file>` 是独立的静态检查子命令，支持 `--rules r1,r2`（只跑指定规则）、`--json`（诊断输出为 JSON）、`--quiet`（只保留退出码）。它直接调用库里的 `lintMarkdown()`，不需要 `bench/` 目录，因此装包用户也能用；有 error 级诊断时退出码 1。

CLI 走无交互构建（`upkram-ni.js`），零依赖，`engines` 要求 Node.js ≥ 14。文件读不到、参数非法或渲染抛错时写 stderr 并以退出码 1 结束；`--help`、`--version` 输出到 stdout。

## 兼容性

| 规范 | 官方套件 | 增强感知语义 DOM | 普通 DOM 对比 | 纯文本 | 字节级 |
| --- | --- | --- | --- | --- | --- |
| CommonMark 0.31.2 | 652 例 | 652 / 652（100.0%） | 652 / 652（100.0%） | 100.0% | 100.0% |
| GFM 0.29-gfm | 677 例 | 677 / 677（100.0%） | 677 / 677（100.0%） | 100.0% | 100.0% |

`preset` 下输出就是标准 HTML，且与官方样例**逐字节完全一致**：CommonMark 传 `{preset:'commonmark'}`、GFM 核心章节传 `'gfm-core'`、扩展章节（示例 ≥622）传 `'gfm'` 即可复现，不需要额外配置项，也不需要 DOM 归一化；`trim()` 后逐字节比较即可。另有 1245 例差分护栏、31 项固定回归断言保持全绿。逐例数据见 [UpKram_Benchmark_Report.html](https://github.com/cuizihang1145/UpKram/blob/main/UpKram_Benchmark_Report.html)，运行环境与依赖 API 见[兼容性详情](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/getting-started.md#兼容性与运行环境)。

## 文档

| 文档 | 内容 |
| --- | --- |
| [手册索引](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/README.md) | 全部页面的导航与阅读约定 |
| [快速上手与构建](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/getting-started.md) | 三种接入方式、两版差异、运行环境、渲染效果截图 |
| [API、配置与内部实现](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/api.md) | 全部函数、完整配置表、`preset`、Lint、插件、渲染器 |
| [语法（一）](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/syntax-basic.md) | 解析流程、标准语法、标题、媒体、扩展语法 |
| [语法（二）](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/syntax-blocks.md) | 方言容器（聊天/看板/测验/时间线/闪卡等）、行内语法、变量与编号引用 |
| [输出与呈现](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/rendering.md) | 输出结构、浏览器交互、样式、国际化 |
| [安全、确定性与限制](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/security.md) | 安全边界、确定性、性能实测、已知限制 |
| [常见问题](https://github.com/cuizihang1145/UpKram/blob/main/docs/manual/faq.md) | 换行、引号、代码块、图标、公式等速查 |
| [更新日志](https://github.com/cuizihang1145/UpKram/blob/main/CHANGELOG.md) | 1.0.0 起各版本的变更记录 |

本地开发一条命令跑完全部检查：`npm test`（约 18 秒，含速度实测）；只看结果不重跑套件：`npm run test:quick`（约 1 秒）；单独跑速度基准：`npm run test:speed`；类型声明校验：`npm run test:types`。官方规范测试集不在交付包内，全新 checkout 先跑 `npm run spec:fetch` 拉取固定版本并校验 SHA-256（CI 已自动执行）；本地已有且校验通过时会跳过。

## 许可证

MIT License，完整协议见 [LICENSE](https://github.com/cuizihang1145/UpKram/blob/main/LICENSE)。
