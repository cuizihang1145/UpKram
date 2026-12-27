# 快速上手与构建

> [README](../../README.md) · [手册索引](README.md)

## 快速上手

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

内容已经由服务端生成时，不要再调用 `mountMarkdown()`——它会**重新渲染并覆盖**容器内容。用 `hydrateMarkdown(el)` 给现成的 HTML 绑定全部交互，不重绘：

```js
const el = document.getElementById('doc');
el.innerHTML = htmlFromServer;
el.classList.add('markdown-body');
KSMarkdown.hydrateMarkdown(el);
```

`hydrateMarkdown(el)` 与 `mountMarkdown(el, md)` 绑定的是同一套交互（tabs / mcq / 闪卡 / 折叠 / 灯箱 / 代码复制 / 数学 / Mermaid 等），区别只是前者跳过渲染、直接绑定已有 DOM。服务端用 `upkram-all.js` 的 `renderMarkdown()` 预渲染，浏览器再引入 `upkram-all.js` 调一次 `hydrateMarkdown()`，就能既省掉客户端解析又拿到完整交互。

也可以按需只初始化部分能力（不会绑定 tabs / mcq / 闪卡的交互）：

```js
KSMarkdown.initImageLazyLoad(el);
KSMarkdown.initCodeHighlight(el);
KSMarkdown.initMath(el);
KSMarkdown.initMermaid(el);
```

### Node.js / SSR

服务端渲染用 **`upkram-all.js`**，不要用 `upkram-ni.js`：

```js
const { renderMarkdown } = require('./upkram-all.js');

const html = renderMarkdown(md, {
  html: false,        // 不可信内容必须关
  seed: 'post-42',    // 固定 ID 前缀
  lang: 'zh-CN'
});
```

浏览器引入 `upkram-all.js` 后调一次 `hydrateMarkdown(el)` 即补上全部交互（见上一节）。`upkram-ni.js` 不能用于 SSR：它输出的 HTML 里测验、闪卡、标签页、代码复制等控件全是死的，点不动。

在 `html:false` 下输出不含任何 `<script>`（原始 HTML 被转义成文本）；默认 `html:true` 时源文档里的 `<script>` 会原样输出，SSR 场景务必显式关闭。

### 只输出纯 HTML（RSS / 邮件 / 快照）

只有不需要任何交互的场合才用 `upkram-ni.js`：

```js
const { renderMarkdown } = require('./upkram-ni.js');
const html = renderMarkdown(md, { html: false });
```

它不注册任何浏览器交互、默认不产出代码/图片/表格的增强包装壳（注意 `diff` 代码块或带 `[!code]`/`hl=` 的代码块仍会生成 wrapper，容器类组件如 callout/chat/mcq 的正常结构也照常生成），适合塞进 RSS、邮件正文或搜索索引。不要把它当作 SSR 的省资源版。

### 静态站点

构建时用 `upkram-all.js` 的 `renderMarkdown()` 把 HTML 写进模板；运行时引 `upkram-all.js` 并调 `hydrateMarkdown()` 获得交互。若确实不需要标题折叠、代码复制、灯箱这些交互，改用 `upkram-ni.js` 并只保留 CSS。

## 文件与构建

| 文件               | 名称   | 说明                             |
| ---------------- | ---- | ------------------------------ |
| `upkram-all.js`  | 完整版  | 解析 + 渲染 + 全部浏览器交互初始化           |
| `upkram-ni.js`   | 无交互版 | 只解析与渲染；导出更少，体积更小；仅供 RSS / 邮件 / 快照等无交互用途，不做 SSR |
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
| `listLintRules` / `registerLintRule` / `unregisterLintRule` | ✓ |        ✓       |
| `usePlugin` / `listPlugins`                      |        ✓        |        ✓       |
| `pluginErrors` / `clearPluginErrors`             |        ✓        |        ✓       |
| `countWords`                                     |        ✓        |        ✓       |
| `markdownToPlainText`                            |        ✓        |        ✓       |
| `VERSION`                                        |        ✓        |        ✓       |
| `initScrollFade`                                 |        ✓        |        ✓       |
| `mountMarkdown` / `hydrateMarkdown`              |        ✓        |        —       |
| `initImageLazyLoad` / `initVideoLazyLoad`        |        ✓        |        —       |
| `initCodeHighlight` / `initMath` / `initMermaid` |        ✓        |        —       |
| `openLightbox`                                   |        ✓        |        —       |
| `simpleHtmlToMarkdown`                           |        ✓        |        —       |

浏览器全局：

- 两版都挂 `window.KSMarkdown`，指向当前构建的 API 对象。实测两版 **CJS/全局 API 对象共有的键共 19 个**：`VERSION`、`renderMarkdown`、`renderMarkdownWithMeta`、`parseToAst`、`tokenizeInline`、`validate`、`validateSecurity`、`lintMarkdown`、`lintRules`、`listLintRules`、`registerLintRule`、`unregisterLintRule`、`usePlugin`、`listPlugins`、`pluginErrors`、`clearPluginErrors`、`markdownToPlainText`、`countWords`、`initScrollFade`。（原文档列的清单漏了 `listLintRules`/`registerLintRule`/`unregisterLintRule`/`pluginErrors`/`clearPluginErrors` 这 5 个两版都有的键。）
- 只有无交互版额外挂一个裸的 `window.renderMarkdown`，它就是 `window.KSMarkdown.renderMarkdown` 本身。完整版不设这个全局，所以同一段调用代码在完整版里要写成 `window.KSMarkdown.renderMarkdown`。
- 完整版的 `window.KSMarkdown` 比无交互版多出恰好 **9 个**浏览器端函数：`mountMarkdown`、`hydrateMarkdown`、`openLightbox`、`initImageLazyLoad`、`initVideoLazyLoad`、`initCodeHighlight`、`initMath`、`initMermaid`、`simpleHtmlToMarkdown`；这 9 个在无交互版里**都不存在**（无交互版导出的键一个不多、正好是 19 个共有键，若不算它额外挂的裸 `window.renderMarkdown` 快捷全局）。


### 两版输出差异

这一点经常被忽略：两版**不只是差交互绑定，HTML 也不完全一样**。无交互版省掉了"为交互准备的包装层"。

| 输出                                                    | `upkram-all.js`                                          | `upkram-ni.js`                                                                         |
| ----------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 代码块                                                   | `.code-block-wrapper` + 头部（统计、三按钮）+ 行号（`codewidget:false` 时裸 `<pre><code>`） | 默认是裸 `<pre><code class="language-x">`（无语言时 `language-text`，`<code>` 末尾不带换行；**无 `meta` 时不写 `data-meta`**，有 `title=…` 等 meta 时才写）；带 `[!code …]` 行标记、`hl=` 或 `{1,3}` 高亮时升级为简化 wrapper（只有语言标签和复制按钮、无统计列），语言为 `diff` 时默认输出带行号、行数统计（1 项）和复制按钮的 wrapper（`codewidget:false` 优先全部压回裸 `<pre>`）；`mermaid` 走占位 `<div>`（ni 的占位 `<div>` 只有 `data-src`，比完整版少 `data-md`） |
| 图片                                                    | `<span class="img-placeholder has-alt">` + 加载指示 + alt 文本 | 裸 `<img loading="lazy">`                                                               |
| 表格                                                    | `<div class="table-wrapper">` + `<table>`（`tablewidget:false` 时也是裸 `<table>`） | 裸 `<table>`（单元格 `style="text-align:…"` 两版一致）                              |
| `:::ghr`                                              | 加载占位（`ghr-loading`）                                      | 静态卡片 `<a class="md-ghr md-ghr-static">`                                                |
| `!video`                                              | 回退 `<video … alt="标题">` + `.video-alt-text`（alt 走行内解析） | 回退 `<video …>`（标签上无 `alt` 属性）+ 同样输出 `.video-alt-text` 节点 |
| 标题 / 目录 / callout / tabs / mcq / kanban / tree / 公式占位 | 一致                                                       | 一致                                                                                     |

以上差异同样只针对**默认配置**。走 `preset`（`commonmark` / `gfm` / `gfm-core`）时，完整版会把 `codewidget`、`imgwidget`、`tablewidget`、`taskwidget` 一并关掉，两版输出都回到标准 HTML。

也就是说：`upkram-ni.js` 的输出**不能套用完整版的交互样式假设**——没有 `.table-wrapper` 就没有横向渐隐与导出按钮，没有 `.img-placeholder` 就没有灯箱入口，测验/闪卡/标签页更是完全点不动。

要做"服务端渲染 + 客户端增强"，服务端用 `upkram-all.js` 的 `renderMarkdown()`（它同样导出该 API）生成带包装层的 HTML，浏览器引入后调 `hydrateMarkdown()` 绑定全部交互；按需只初始化部分能力时可以改调各个 `init*`。**不要把 `upkram-ni.js` 当作 SSR 的轻量替代品**——那只会得到满屏死控件。

## 兼容性与运行环境

### 标准符合度

| 规范              | 官方套件  | 增强感知语义 DOM | 普通 DOM 对比 | 纯文本 | 字节级 |
| --------------- | ----- | ---------- | --------- | --- | --- |
| CommonMark 0.31.2 | 652 例 | 652 / 652（100.0%） | 652 / 652（100.0%） | 100.0% | 100.0% |
| GFM 0.29-gfm      | 677 例 | 677 / 677（100.0%） | 677 / 677（100.0%） | 100.0% | 100.0% |

「增强感知」先把被测输出里 UpKram 有意保留的增强结构中和：代码块 UI 还原为标准 `<pre><code>`、去掉按钮与图标、`<br>` 视为换行边界、表格包装层透明化、智能标点还原，再与官方期望 HTML 做语义 DOM 比较。

**preset 下输出就是标准 HTML**（无自定义 `id`、无 `target`/`rel`、无懒加载壳、无代码块富容器、表格用 `align` 属性而非内联 style、任务列表输出真实 `<input type="checkbox">`），所以用任何第三方 DOM 对比工具都能直接得到上表「普通 DOM 对比」一列：**CommonMark 与 GFM 均为 100.0%**。

软换行、块级元素间的换行、列表项与表格的结构换行、代码块内部空白、实体解码与标题边角均已按 CommonMark / GFM 官方输出格式逐字节对齐。

字节级一致率均为 100.0%（CommonMark / GFM，均在一键 preset 口径下），官方样例逐例完全一致。逐例结果与横向数据见仓库内的 `UpKram_Benchmark_Report.html` 和 `bench/results/*.json`。

此外还有 **1245 例差分护栏**：10 类随机病态语料（未闭合、深层嵌套、损坏结构、极端文本、极端属性、组合边界等）各 90 例，加 345 例固定边界用例。语料由固定种子生成，`bench/results/differential.json` 里带 `corpusHash` 指纹，重跑可校验语料未被改动；覆盖 all/ni 语义一致、AST / Token 一致、节点位置、往返、确定性与 API 崩溃检查。

规范测试现在直接用内置 preset，**源码既有配置默认值一律未改**：

- CommonMark：`{preset:'commonmark'}`。
- GFM 核心章节：`{preset:'gfm-core'}`；扩展章节（编号 ≥ 622）：`{preset:'gfm'}`。

preset 内置完整标准配置（`lazycontinuation:true`、`wikilink:false`、`codeblocktrim:false`、`expandtab:false` 等），不需要额外传选项；GFM 核心与扩展章节唯一的区别是扩展章节额外开启 `autolink` 与 `disallowedhtml`。这对应官方参考实现 cmark-gfm 的两套测试上下文：基础示例不带扩展、扩展示例带全部 GFM 扩展，并非规范自身冲突。

`upkram-all.js`（完整版）与 `upkram-ni.js`（无交互版）同步实现，语义抽样 8/8 一致；两者的代码块包装、图片壳等输出格式差异属于既有设计，不是符合度差异。[与 CommonMark 的差异](./syntax-basic.md)一节描述的是**源码默认配置**下的行为取舍，与上述测试口径不同。

### 运行环境

| 环境            | 支持情况          |
| ------------- | ------------- |
| Chrome / Edge | 近两年版本         |
| Firefox       | 近两年版本         |
| Safari        | 近两年版本（含 iOS）  |
| IE 11         | 不支持           |
| Node.js       | ≥ 14（CJS / CLI） |
| ESM           | 提供 `.mjs` 包装，可直接 `import`；包装内部 `createRequire` 载入 CJS，不是原生 ESM 双构建 |

运行时所依赖的 API：

- 基础：`Map`、`Set`、`Object.assign`、`Array.from`、`Element.closest`、`String.padStart`。
- 渐进增强：`IntersectionObserver`、`ResizeObserver`、`MutationObserver`、`requestIdleCallback`、`navigator.clipboard`、`Element.animate`。
- 上述渐进 API 都有守卫或回退：没有 `IntersectionObserver` 就立即执行，没有 `requestIdleCallback` 就 `setTimeout`，没有 Clipboard API 就 `execCommand`。

`upkram-ni.js` 使用了 `const` / `let` / 箭头函数，需要 ES2015+；`upkram-all.js` 主要是 ES5 风格，但同样依赖上面列出的内置对象，所以也不能跑在真正的老浏览器里。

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
  <img src="https://gcore.jsdelivr.net/gh/cuizihang1145/UpKram@main/docs/screenshots/05-extensions.png" alt="扩展语法渲染效果：提示块、行内语法、彩虹时间线、可翻转闪卡" width="720">  
</p>

> 以上五张图均由真实的 `upkram-all.js` + `upkram-all.css` 渲染，并加载了 Font Awesome、highlight.js、KaTeX、Mermaid、emoji-js 等全部可选依赖；生成脚本见 `docs/showcase-01.html` ～ `docs/showcase-05.html`。
