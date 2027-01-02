# 输出与呈现：结构、交互、样式、国际化

> [README](../../README.md) · [手册索引](README.md)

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
1. 把空白与**固定正则里的那组标点**替换成 `-`：`/[\s，。、！？；：""''《》【】·—…,.!?;:'"()\[\]{}<>|\\\/]+/g`——即空白、中文标点 `，。、！？；：""''《》【】·—…` 以及 ASCII 的 `,` `.` `!` `?` `;` `:` `'` `"` `(` `)` `[` `]` `{` `}` `<` `>` `|` `\` `/`（连续一串只替换成一个 `-`）。注意它**不是任意 ASCII 标点都替换**：`-` 和 `_` 不在替换类里（`-` 保留、`_` 保留到第 3 步仍合法）。
1. 丢弃剩下的"非 Unicode 字母、非数字、非组合符号、非 `_`、非 `-`"字符（`/[^\p{L}\p{N}\p{M}_-]/gu`）。表情符号、数学符号、以及没列进第 2 步的标点（如 `#`、`@`、`%`、`+`、`=`、`&`、`$`、`~`、反引号）都会在这一步**直接消失**（前后文字直接拼起来，不会补 `-`），但字母的附标（越南语、梵文等）作为 `\p{M}` 保留。
1. 合并连续的 `-`，去掉首尾 `-`。
1. 结果为空时用 `section`。
1. 与已有 id 重名时追加 `-2`、`-3`，**显式 `{#id}` 也参与去重**。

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

纯符号标题（`## ---`、`## . . .`）在第 5 步落到 `section`；带显式 `{#id}` 时：`id` 取 `i.id`（**不 slugify、保留大小写和空格/符号原样**），与已有 id 重名同样加 `-2`、`-3`；**但如果显式值里一个字母/数字/组合符号/下划线（`[\p{L}\p{N}\p{M}_]`）都没有**（例如 `{#---}` 或 `{#@}` 只有连字符/符号；而 `{#123}` 含数字 `\p{N}` 是合法保留的，实测输出 `id="123"`），会**弃用该显式值**，回退成 `h{depth}-{序号}`（序号取当前目录收集数组 `headings` 长度 + 1，实测第二个标题 `{#---}` 得到 `id="h2-2"`），同样只做重名去重。另外显式 `#id` token 按非空白字符匹配，写 `{#My ID}` 只会取到 `id="My"`，后面空格隔开的 `ID` 不会被并进 `id`。另外所有上述生成规则只在 `headingid` 开启时写进 `<hN id="…">`，`headingid:false` 下节点内部仍算好 `id`（供目录链接使用）但不输出属性。

### 增强包装

| 原始结构                   | 输出                                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 围栏代码块（`upkram-all.js`） | `<div class="code-block-wrapper">` + 语言标签、行列统计、换行/复制/折叠按钮 + `.code-block-body`                                                      |
| 围栏代码块（`upkram-ni.js`）  | 默认是裸 `<pre><code class="language-js">`（无语言时 `language-text`、`<code>` 末尾不带换行；有 `title=…` 等非高亮 meta 时带 `data-meta` 属性）；带 `[!code …]` 行标记、`hl=` 或 `{1,3}` 高亮时升级成简化 wrapper（无统计列），`diff` 语言默认升级成带行号/行数统计（1 项）/复制的 wrapper；`codewidget:false` 优先压回裸 `<pre>` |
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
<div class="code-block-wrapper" id="cbw-code-{stamp}-0"
     data-meta="hl=2" data-lang="js">
  <div class="code-block-header">
    <span class="lang-label"><i class="fab fa-js"></i>JavaScript</span>
    <span class="code-stats">
      <span title="12 行"><i class="fas fa-bars"></i>12</span>
      <span title="40 列"><i class="fas fa-text-width"></i>40</span>
      <span title="320 字符"><i class="fas fa-font"></i>320</span>
    </span>
    <span class="header-actions">
      <button class="wrap-btn" data-target="cbw-code-{stamp}-0" title="换行/滚动切换">…</button>
      <button class="copy-btn" data-copy="code-{stamp}-0" title="复制代码">…</button>
      <button class="collapse-btn" data-target="cbw-code-{stamp}-0" title="折叠">…</button>
    </span>
  </div>
  <div class="code-block-body-wrapper">
    <div class="code-block-body" id="code-body-code-{stamp}-0">
      <span class="code-line"><span class="line-number">1</span><span class="hljs">…</span></span>
    </div>
  </div>
</div>
```

代码块（`upkram-ni.js`，无 `[!code …]` 标记、没有 `hl=` 或 `{…}` 高亮、且非 `mermaid`/`diff` 时的默认形态——`<pre>` 上**没有 `data-meta`**，因为 `meta` 为空字符串）：

```html
<pre><code class="language-js">…</code></pre>
```

（ni 默认裸 `<code>` 内的代码文本末尾不带换行，`</pre>` 后跟一个 `\n`；未标语言时 class 写 `language-text`。完整版 `codewidget:false` 的 `<code>` 则保留代码末尾 `\n` 且无语言时不写 `class`。）

只有写了 `title=app.js` 之类不触发高亮升级的 meta 时，`<pre>` 才带上属性：`<pre data-meta="title=app.js"><code class="language-js">…</code></pre>`。

同一份输入在无交互版里带 `[!code highlight]` 标记、`hl=` 或 `{1,3}` 高亮时，会升级成 wrapper 的简化版：保留 `.lang-label` 与复制按钮，没有统计与换行/折叠按钮，高亮行照样带 `data-hl="1"`。而 **`lang` 为 `diff` 的代码块在 ni 下默认就输出带 wrapper 分支**（实测含行号和 `.copy-btn` 复制按钮，`.code-stats` 统计区**只有“行数”一项**，不像完整版有行/列/字符三项），不是裸 `<pre>`；但显式传 `codewidget:false` 时两版都优先走裸 `<pre><code>`。

> 以下包装层只在**默认配置**下存在。使用 `preset`（`commonmark` / `gfm` / `gfm-core`）时，`codewidget`、`imgwidget`、`tablewidget`、`taskwidget`、`headingid`、`linkattrs` 全部关闭，完整版也会输出标准 HTML：代码块是 `<pre><code>`、图片是裸 `<img>`、表格是裸 `<table>`、标题无 `id`。

表格（完整版默认配置；无交互版直接是 `<table>`，没有这一层）：

```html
<div class="table-wrapper">
  <table data-sortable="1">
    <caption>月度统计</caption>   <!-- 源文档写作 "Table: 月度统计 {sort}"；Table: 前缀不区分大小写，末尾的 {sort} 会被剥掉 -->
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
| `data-lang`                                | 代码块 wrapper、日期节点（`::date`），以及开启 `langattr` 后各 `St` 渲染节点的首标签（含嵌套元素） | 当前 `langKey` 语言标记                    |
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
| `data-flip`                                | 闪卡                               | **翻转轴**：`"x"`（水平，默认）或 `"y"`（`flip=y` 垂直），不是"是否允许翻转" |
| `data-multi` / `data-sel` / `data-correct` | 选择题（前两个在 `.md-mcq` 根节点；**`data-correct` 在每个 `.md-mcq-opt` 选项上**，正确项为 `"1"`） | 多选、已选、正确项               |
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
| `.chat-wrapper` / `.chat-msg` / `.chat-msg-noavatar` / `.chat-msg-noname` / `.chat-bubble` | 聊天         |
| `.md-swipe` / `.swipe-card`                    | 滑动卡        |
| `.md-scratch` / `.md-scratch-cover`            | 刮刮卡        |
| `.md-blur` / `.md-hei`                         | 揭示类        |
| `.md-toc` / `.md-toc-item`                     | 目录         |
| `.code-block-wrapper` / `.code-line`           | 代码块        |
| `.img-placeholder` / `.img-inline`             | 图片         |
| `.table-wrapper` / `.table-export-btn`         | 表格         |
| `.heading-anchor` / `.md-h-*`                  | 标题         |
| `.lightbox-overlay` / `.svg-zoom-overlay`      | 灯箱与 SVG 缩放 |

未闭合容器在完整版输出 `data-unclosed="true"` 与 `data-unclosed-label`（i18n `warn.unclosedBadge` 文案）；**无交互版只输出 `data-unclosed="true"`、没有 `data-unclosed-label`**（实测）。两版都会在 `validate()` 中产生 `unclosed` 警告（完整版还会在 `renderMarkdown()` 里 `console.warn` 一次计数），使用 `~` 修饰符可以全部静默。

## 浏览器交互

这一章只适用于 `upkram-all.js`。`upkram-ni.js` 不注册任何交互，输出是纯静态 HTML。

### 初始化契约

```js
KSMarkdown.mountMarkdown(root, markdown, config);
```

它依次做四件事：

1. `root.innerHTML = renderMarkdown(markdown, config)`
1. `root.classList.add('markdown-body')`
1. 按固定顺序绑定组件：图片 → 代码高亮 → 灯箱 → 拼贴 → 音频字幕 → GitHub 卡 → 聊天 → 目录 → 树 → 标签页 → 选择题 → 滑动卡 → 日期 → 标题锚点 → 标题折叠 → 数学 → Mermaid → 卡片堆 → 代码标签 → diff 回退 → 打字机/刮刮卡/抖动 → 表格排序 → 柱状图 → 脚注提示 → 表格导出 → 表格滚动 → 哈希渐隐 → 首字下沉校正 → 悬停折叠 → 无障碍
1. 在空闲回调里补做视频懒加载与 `poke` 观察

几个容易踩的点：

- **它会清空容器**。服务端已经生成 HTML 时，不要再调用它。
- **重复调用是安全的**：每次都会重新渲染，旧节点连同监听器一起被丢弃；重复绑定用 `dataset` 标记挡住。注意它**不是增量更新**——容器里原有的子元素（包括你插入的内容）会被整体清空重建，增量场景请自己 merge 后再调用。
- **部分交互是文档级委托**，在脚本加载时就安装好了：代码复制/折叠/换行、`::copy`、`::alt`、`::goto`、`.hei`/`.md-blur`（行内/块级揭示）、选择题（`.mcq-*` 相关点击）、`.md-ref` / `.md-goto` 平滑滚动等。也就是说，只做 `innerHTML = renderMarkdown(...)` 也能用这些；但标题锚点/折叠、目录收起、标签页、灯箱、表格导出等必须走 `mountMarkdown()`、`hydrateMarkdown()` 或对应的 `init*`。
- **`mountMarkdown()` / `hydrateMarkdown()` 与全局 `window.__upkramCfg` 的关系（原手册这一提醒是对的，附浏览器实测）**：`renderMarkdown`（内部 `Et`）每次执行完会把本次生效的 `config`、`i18n`、`meta` 写到**全局对象**的 `__upkramCfg`、`__upkramI18n`、`__upkramMeta` 上（`upkram-all.js` 是开启严格模式的 UMD 包 `!function(e){…}`，`e` 就是全局对象而非 `Et` 的字符串参数）。客户端锚点初始化检查的是 `window.__upkramCfg.anchor === false`，灯箱文案与播放间隔（`LBL()`、`Bt()`）也读这个全局 `window.__upkramCfg`。后果分两种场景（均已用无头 Edge 实测验证）：① `mountMarkdown(el, md, {anchor:false})` 内部先执行 `Et` 写入配置再跑绑定，因此**能正确关闭锚点按钮**（实测容器按钮数为 0）；② `hydrateMarkdown(el)` 跳过重渲染，直接对现成 HTML 绑定，它读的是**最近一次 `renderMarkdown`/`mountMarkdown` 留在全局的配置**——若你先对另一份文档渲染了 `{anchor:false}`，再对这份调 `hydrateMarkdown`，这份也会没有锚点按钮（实测按钮数为 0）；反之若整页只做纯服务端 HTML 注入、浏览器从未跑过 `Et`，`window.__upkramCfg` 为 `undefined` 则默认正常注入锚点。所以**同一页面用不同配置渲染多份文档时，后渲染的全局配置确实会影响后绑定/先绑定未注入节点的行为**，混用时请注意。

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

1. 生成一个随机 key：`data-fold-key="upkram-fold-" + Math.random().toString(36).slice(2,10)`，并加 class `md-h-has-fold`。**所有标题都会加**——哪怕它是父节点末尾最后一个标题、后面没有任何可折叠兄弟节点（折叠范围为空区间 `[p, p]`），也照样拿到 `md-h-has-fold` 与随机 key。
1. 以**同一个父节点**为组，把标题按 DOM 顺序排列。
1. 计算折叠范围：从标题的下一个兄弟节点开始，直到遇到第一个层级**小于或等于**它的标题为止（不含该标题）。范围只在同一父节点内，因此容器里的标题折叠不会影响容器外。
1. 读取 `data-fold`：`"1"` 立即折叠，`"0"` 或缺失保持展开。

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
| 单击已展开标题的锚点             | 复制该标题的链接（详见[标题锚点](#标题锚点)） |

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

挂载流程里的标题锚点初始化步骤（内部 IIFE，**不是导出 API**——`KSMarkdown` 上并没有导出名为 `initHeadings` 的函数）会给容器内每个 `h1–h6` 加 `.has-anchor` class，并追加：

```html
<span class="heading-anchor" role="button" tabindex="0" aria-label="复制链接">
  <span class="anchor-label"><span>H</span><span>2</span></span>
  <span class="anchor-check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
</span>
```

注意对勾是**内联 `<svg>`**，不是原文档写的 base64 `<img>`。交互（源码逐行核对）：

1. 点击标题文字区域（不在 `.heading-anchor` 也不在 `<a>` 内、且点击坐标落在文字行矩形内）→ 调 `i()` **展开锚点**（显示 `H2` 字样；`i()` 会先收起同容器内其它已展开的锚点）。
1. 点击 `.heading-anchor` 按钮本身：若**尚未展开** → 执行 `i()` **只展开**；若**已经展开**（且不是双击 `detail===2`）→ 执行 `o()` 复制 `location.origin + location.pathname + '#' + id`，`history.pushState` 更新地址，平滑滚动到标题，切换对勾状态约 1.2 秒。
1. 键盘在锚点上按 `Enter` / `Space`：调用的是同一个 `o()`——**未展开时同样只是展开，已展开后才复制**（原文档"直接复制不要求先展开"不对；要直接键盘复制需要先展开一次再按一次）。
1. 点击页面其他位置（非锚点也非 `h1–h6`）→ 所有展开的锚点收起。
1. 标题 `text-align` 为 `center` / `right` / `end` 时，标题自动设 `display:inline-block;max-width:100%;vertical-align:top`，避免锚点跑到行首。

锚点颜色由标题的 `data-hd` 标记决定（见[标记字符](./syntax-basic.md)）。`anchor:false` 的生效机制是：锚点初始化开头检查 `window.__upkramCfg && window.__upkramCfg.anchor === false` 时直接返回（`window.__upkramCfg` 由最近一次 `renderMarkdown` 写入）。所以 `mountMarkdown(el, md, {anchor:false})` 会正常阻止按钮插入；若用 `renderMarkdown` 预渲染 HTML 再调 `hydrateMarkdown(el)`，请确保浏览器端最近一次 `renderMarkdown` 的配置（或直接手动设置的 `window.__upkramCfg`）也是 `{anchor:false}`，避免被同页其它渲染留下的全局值串扰。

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
1. **复制**：克隆每一行、去掉 `.line-number`、按 `\n` 拼接，优先 `navigator.clipboard.writeText()`，失败或不存在时回退 `textarea + execCommand('copy')`，按钮图标变对勾 1.5 秒。
1. **折叠 / 换行**：折叠给 wrapper 加 `.collapsed`（`max-height:0`，头部保留）；换行给 `.code-block-body` 加 `.wrap-mode`（`white-space:pre-wrap`，行号 `position:sticky`）。

`hljs:false` 时 wrapper 带 `data-nohl="1"`，高亮直接跳过，但复制/折叠/换行仍然可用。

无交互版没有这套默认组件：它默认输出 `<pre><code class="language-x">`（无语言为 `language-text`；有不触发升级的 meta 时加 `data-meta`），只有出现 `[!code …]` 行标记、`hl=` 或 `{1,3}` 高亮时才升级成带语言标签和复制按钮的简化 wrapper（`diff` 语言另有带行号/行数统计的 wrapper 分支，`codewidget:false` 则统一优先输出裸 `<pre>`）。所以"代码块一定是 `.code-block-wrapper`"这个说法只对完整版默认配置成立。

如果 `hljs` 没有加载 diff 语法，`initDiffFallback()` 会按行首字符补 `.md-diff-add` / `.md-diff-del` / `.md-diff-hunk`，保证 `++` / `--` 标记仍然有颜色。

### 图片与灯箱

**加载态**

- `zoom:true` **且 `imgwidget:true`** 且**没有显式尺寸（`=WxH`）**时，图片包在 `.img-placeholder` 里，带 `.img-loading` 指示器。这个包装只由完整版的渲染器生成——无交互版永远**没有 `.img-placeholder` 包装**（带尺寸时也只是 `<img class="img-inline">` 本身），所以没有加载指示器壳，也没有灯箱交互。
- 有尺寸（`=WxH`）时输出 `<img class="img-inline" … style="…">`（实测即便传 `zoom:false` 也**仍然输出带尺寸的 `.img-inline`**，不会被去 class）；`zoom:false` 只影响**无尺寸**图片变成不带 class 的 `<img loading="lazy">`；`imgwidget:false` 最狠——连尺寸 style 和 `flip` 也一起丢掉，输出纯裸 `<img>`。
- `load` 或 `error` 都会给 wrapper 加 `.loaded` 并隐藏指示器（裂图不会一直转圈）。
- 图片加载成功后会尝试用 canvas 导出 `data:image/png` 存到 `data-data-url`，供灯箱使用；跨域图片会抛异常，静默跳过。

**灯箱**

- 点击 `.img-placeholder img` 或 `.img-inline` 打开（灯箱初始化选择器正是 `.img-placeholder img, .img-inline`，源码已核实）；被 `<a>` 包住的图片不绑定（`if(!e.closest("a"))`）。**反直觉点**：带尺寸的图片是 `.img-inline`，因此即使传了 `zoom:false`，只要有尺寸，它照样会被绑上灯箱！真正不绑灯箱的是无 class 裸 `<img>`（无尺寸 + `zoom:false`，或任意尺寸 + `imgwidget:false`）以及被 `<a>` 包裹的图片。
- 打开时锁 `body.overflow`，显示计数器、alt 文本、上一张/下一张、播放按钮；带 `role="dialog"` / `aria-modal="true"`。
- 键盘：`Esc` 关闭，`←` / `→` / `PageUp` / `PageDown` 切换（播放中禁用），`Home` / `End` 跳到首/末张，`+` / `-` 缩放、`0` 还原初始，`Q` / `E` 左右旋转 90°，`Space` 播放/暂停（焦点在按钮/输入控件上时不拦截），`F` 切换全屏。`Tab` / `Shift+Tab` 的焦点被限制在灯箱控件内循环。
- **变换模型**采用 PhotoSwipe 风格：`transform: translate3d(tx,ty,0) scale(sc) rotate(rot)`。`tx` / `ty` 是屏幕像素、不随缩放放大，拖动为 1:1 跟手；缩放锚点固定在手势位置——滚轮、双击、双指张开都以指针/两指中点为不动点，双指同时可平移。缩放范围 1–6 倍，位移按图片可视尺寸钳制，松手回弹；双击在 1× / 2.6× 间切换。
- **工具栏**（左上）：播放/暂停、放大、缩小、左转、右转、还原初始、全屏（进入全屏时图标由 `fa-expand` 切为 `fa-compress`，退出切回）、下载原图、复制图片地址、新标签页打开、缩略图开关；图标统一用内置的 Font Awesome（`<i class="fas fa-…">`），按钮带 10 语言 `title` / `aria-label`（跟随渲染时的 `lang` 配置）。复制成功时图标短暂变为对勾；`lightboxdownload:false` 时隐藏下载按钮。窄屏：`≤640px` 按钮缩到 `1.7rem`；`≤420px` 工具栏下移到关闭按钮下方居中，按钮与间距继续按视口收缩（按钮 `clamp(1.4rem,6.5vw,1.6rem)`、间距 `.05rem`），不与关闭按钮重叠也不溢出。旋转按 90° 连续过渡步进（左转 −90°、右转 +90°，不按 360° 取模，连点方向始终连贯）；「还原」把缩放、旋转、位移一次性清零。
- **缩略图导航条**（底部）：多图时显示，支持触摸左右滑动 / 滚轮横向滚动，点击缩略图直接跳转；可横向滚动时左右边缘带与表格一致的渐隐羽化提示。切换主图（箭头、键盘、缩略图、自动播放）时当前张高亮与滚动位置同步更新。工具栏的缩略图开关可一键隐藏/显示该栏（10 语言文案；`lightboxthumbs:false` 时初始隐藏）。窗口 resize 时会重新钳制图片缩放/位移，避免图片贴死边缘。
- **加载与失败**：切图时显示内置加载指示（`.lightbox-loading`），加载成功隐藏；失败显示文字提示与「重试」按钮；切换时预加载相邻的前后两张。
- **无障碍**：打开时给页面其余子节点加 `inert`（关闭恢复），焦点落到对话框本身（`Tab` 进入第一个控件），关闭后焦点回到触发图片；`Tab` 焦点陷阱避免焦点跑到背后的页面；计数器 `aria-live="polite"` 播报；按钮有 `title` / `aria-label` 与可见的键盘焦点环。
- 播放：每 3 秒切换一张（可由 `lightboxdelay` 配置修改，单位毫秒），底部进度条用 `requestAnimationFrame` 推进；到最后一张停止。

### 视频与音频

- `!video[...]` 的 YouTube / Bilibili / Vimeo 地址转成 iframe；其他地址是原生 `<video controls>`。
- iframe 外包 `.video-placeholder[data-video-loading]`，加载遮罩最少显示 400ms，最多等 5 秒，避免闪烁或永久转圈。
- 视频初始化放在 `requestIdleCallback`（无则 `setTimeout 1ms`），不阻塞首屏。
- `!audio[...]` 生成音频卡；三项用 `=` 分隔（音频、封面、字幕），中间项留空就能跳过封面。带 `.vtt` 字幕时，播放中会高亮当前字幕并自动滚动，支持字幕列表展开。

### 数学与 Mermaid

**数学**

- 渲染时如果全局有 `katex`，直接 `renderToString`（行内 `displayMode:false`、块级 `displayMode:true`，`throwOnError:false`）；没有则行内输出 `<span class="math-inline" data-tex="…">$…$</span>`、块级输出 `<div class="math-block" data-tex="…">$$…$$</div>` 占位。块公式原文若含换行且不含反斜杠 `\`，传给 KaTeX 前会把 `
` 自动改写成 `\` 加换行（LaTeX 换行命令），但 `data-tex` 里保留原始文本供客户端补渲染。
- `initMath()` 只处理带 `data-tex` 且未 `data-rendered` 的节点，所以后加载 KaTeX 也能补渲染。
- `math:false` 不解析公式；`katex:false` 解析但输出 `.math-raw` 原文。

**Mermaid**

- 完整版渲染输出 `<div class="mermaid" data-src="…" data-md="…">源码</div>`（`data-md` 含围栏标记原文）；**ni 的占位 `<div>` 只写 `data-src` 和源码文本，不写 `data-md`**（`mermaid:false` 时两版都退回 `<pre><code class="language-mermaid">`）。
- 客户端在进入视口前 200px 时调用 `mermaid.run({nodes})`；如果节点宽度为 0（隐藏容器），每 300ms 重试，最多 100 次。
- 渲染完成 250ms 后加工具条：复制源码、放大。点击图表本身也会打开缩放层。
- 缩放层支持滚轮、双指、拖拽、`+/-/fit` 按钮、`Esc` 关闭、点背景关闭。
- 渲染出错的 SVG 不会加工具条。

### 表格

- **导出**：每个 `.table-wrapper` 生成右上角 CSV 按钮；内容加 UTF-8 BOM，含逗号/引号/换行的单元格用双引号包裹并转义；文件名来自 i18n `table.filename`。`tableexport:false` 或 `data-no-export` 时跳过。  
- **排序**：caption 匹配 `/\{sort\}/i`（**不区分大小写、出现位置不限**）的表格才有 `data-sortable="1"`（注意 `{sort}` 不在末尾时会留在 `<caption>` 文本里，详见 `syntax-basic.md`）。第一次点击升序，第二次降序；整列都能解析为数字时按数值，否则 `localeCompare`。表头可聚焦（`tabindex="0"`），`Enter` / `Space` 等价于点击；排序后同步 `aria-sort="ascending|descending"`，并清除其他列的 `aria-sort`。
- **横向滚动**：容器溢出时根据 `scrollLeft` 加 `.scroll-left` / `.scroll-right`，配合 CSS 做两端渐隐。

### 折叠块、标签页与树

- `:::detail_`：`pointerenter` 展开、`pointerleave` 收起；焦点在内部时保持展开；`summary` 支持 `Enter` / `Space` 手动切换。
- `:::tabs`：点击按钮切换 `.active`；`+` 版本有果冻指示器，用 `Element.animate` 做弹簧动画，`ResizeObserver` 负责在尺寸变化后重新定位。
- `:::tree`：点击文件夹行切换父 `li.collapsed`；点击链接不触发折叠（`e.target.closest('a')` 直接返回）。

### 测验、投票与卡片

- **选择题**：点击选项切换选中；单选互斥，多选可多；提交后正确项变绿、错选变红、漏选标黄；可重置；`+` 展示模式可以切换"我也要选/查看已选答案"。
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
| `::cursor`（渲染为 `.md-typewriter`） | 进入视口（`IntersectionObserver` 阈值 `0.3`）后逐字打印，每字 `setTimeout` **80ms**，带 `.md-typewriter-caret` 光标节点；点击重播（已核对源码） |
| `::shake`            | 进入视口后按参数抖动；参数解析出 `times=0` 时无限循环（源码 `0 === t.times`） |
| `:::chat` 的 `poke`   | 点击或进入视口时触发抖动（对应 `chat-sys-effect-shake`） |
| `::ref` / `::date`   | `fig:/tbl:/eq:` 引用是原生 `<a href="#fig-N">` 锚点跳转；普通 `::ref[目标]` 是 `.md-ref` 点击委托平滑滚动并 `history.replaceState` 更新 hash；`date` **只有不带 `data-fixed` 的相对时间/before-after 模式**才每秒刷新，固定文本模式不每秒重刷 |
| `:::ghr`             | 进入视口 200px 时请求 GitHub API，带两级缓存          |

### 键盘与无障碍

初始化会补一批 `tabindex` / `role` / `aria-*`，并统一处理 `Enter` / `Space` 激活：

覆盖元素：`.md-hei`、`.md-alt`、`.md-ref`、`.md-copy`、`.md-copy-block`、`.md-blur`、`.chat-quote`、`.chat-redpacket.clickable`、`.audio-sub`、`.footnote-back`、`.bar-fill`、`.md-typewriter`、`.md-scratch`、`.img-placeholder img`、`.img-inline`、`[data-tip]`、`.md-toc-toggle`、`.md-toc-global-btn`、`.tree-folder > .tree-row`、`.md-tabs`、`.md-mcq`、`table[data-sortable] th`、`.md-swipe`、`.md-fc-list > .md-fc`、`.md-fcs`。

已经设置的 ARIA 包括：`aria-expanded`（目录/树/标签页）、`aria-selected`、`aria-controls`、`aria-checked`（选项）、`aria-live`（测验结果）、`aria-sort`（表头，随排序状态更新）、`aria-label`（图片、锚点、圆点等）。

已知缺口：

- 折叠状态不持久化，刷新后回到文档声明的初始状态。

（原文档第二条"灯箱背景未做 `inert`、Tab 会跑出去"已过时删除——当前源码灯箱打开时会对 `document.body` 的其余子节点加 `inert` 并在关闭时移除，且有完整的 `Tab`/`Shift+Tab` 焦点循环陷阱，上文「无障碍」条目描述的是准确的当前实现。）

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

两种写法都支持（选择器是 `:is(html.dark, body.dark)`）。**UpKram 只提供 CSS 选择器，不内置切换脚本**；下面的逻辑需要你自己实现：读 `localStorage`，没有记录时看 `matchMedia('(prefers-color-scheme: dark)')`，然后给 `<html>` 加/移除 `dark`。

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

变量名按 `--a`…`--h`、`--k` 排列，**没有 `--i` / `--j`**（历史原因，不是遗漏）。这些变量没有稳定语义命名，不承诺跨版本兼容。

它们没有稳定的语义命名，**不承诺跨版本兼容**；要改主题，优先覆盖具体组件的 class，而不是改这些变量。

### 字体与图标

- 正文：`Inter`，回退到系统 sans-serif。
- 代码：`JetBrains Mono`，回退到 `SF Mono / Consolas / monospace`。
- 图标：`upkram-all.css` 已内嵌一套**私有字体族**的 Font Awesome 6 裁剪图标（引擎自己的 solid、regular、brands 图标都齐），组件里大量使用 `<i class="fas fa-…">`，也混有 `fa-regular`（如 `::date` 的 `fa-clock`、`term` 的 `fa-circle-question`、Critic 批注的 `fa-comment-dots`）和 `fab` 品牌图标（语言标签如 `fab fa-js`）。私有字体只在引擎内容与浮层内优先使用，**不占用宿主的 Font Awesome 字体名、也不覆盖宿主的图标规则**：宿主页面自己加载了完整 FA（任意版本）时，宿主图标照常显示；宿主在引擎内容里插入的、私有子集里没有的图标会自动回退到宿主的字体。
- 若改用 `upkram-nofa.css`（不含图标字体），则需宿主自行提供完整的 Font Awesome 6（solid + regular + brands），否则上述 `<i>` 为空；布局仍正常（少数图标如锚点按钮对勾、任务/填空按钮使用内联 SVG 不受影响）。
- 代码块固定深色背景（`#0D1117`），在浅色主题下也是深色，这是刻意设计。

### 自定义

最稳妥的方式是覆盖组件 class：

```css
.markdown-body .md-callout-tip { border-left-width: 6px; }
.markdown-body .code-block-wrapper { border-radius: 6px; }
```

不要依赖压缩后的选择器顺序；同优先级下后写的规则会赢，但源码顺序可能随版本变化。

## 国际化

内置界面语言共 **10 种**：

`zh-CN / en / zh-TW / ja / ko / de / fr / es / pt-BR / ru`

`lang` 解析器 `ue()` 只在这 10 个键上做**不区分大小写的精确匹配**（**不做 `en-US` → `en` 这类前缀匹配**）：`lang: 'JA'`、`lang: 'PT-br'` 都有效，但 `lang: 'en-US'`、`lang: 'fr-CA'`、`lang: 'zh'`（`le` 键名是 `zh-CN`/`zh-TW`）都不在表里，会静默回退到 `zh-CN`（所以 `lang: 'zh'` 看着像生效，其实只是碰巧回落到了简中，`ctx.langKey` 是 `'zh-CN'`）。

```js
renderMarkdown(md, { lang: 'ja' });
renderMarkdown(md, { lang: 'EN' });        // 不区分大小写
renderMarkdown(md, { i18n: { 'code.copy': 'COPY' } });
```

每种语言提供覆盖目录、代码复制、选择题、闪卡、行内填空、聊天、红包、投票、音频字幕、Mermaid、GitHub 卡、表格导出、交叉引用、相对时间等界面文案的词条。两个构建用同一张表，可以逐条覆盖：`renderMarkdown(md, { i18n: { 'code.copy': 'COPY' } })`。

复数规则：

- 词条可以是字符串，也可以是 `{ one, few, many, other }`。
- 俄语按俄语数词规则选择（`1 голос` / `2 голоса` / `5 голосов`）。
- 其他语言按单复数二分。
- 占位符 `{n}`、`{name}`、`{time}`、`{key}` 由调用处替换。

语言选择优先级（实测）：

1. `lang` 参数，大小写不敏感；未知值静默回退。
2. `i18n` 传字符串时也参与选语言（当 `lang` 没解析出有效内置语言时取 `ue(i18n字符串)`）。**注意它只切词条字典、不改 `ctx.langKey`**：`ctx.langKey` 只由 `ue(lang) || 'zh-CN'` 计算——所以只传 `{ i18n: 'en' }` 时，目录会显示英文 `Contents`、单选题显示英文 `Single`，但 `ctx.langKey` 仍是 `'zh-CN'`，开 `langattr: true` 时元素上的 `data-lang` 也仍是 `'zh-CN'`（已实测）。同理 `{ lang: 'xx', i18n: 'en' }`（`lang` 无效但 `i18n` 字符串有效）也是英文字典配 `langKey: 'zh-CN'`。需要 `data-lang` 与界面语言一致时请直接传 `lang`。
1. `i18n` 传对象时按 key 覆盖，覆盖发生在选完语言之后。
1. `:::cfg` 里的 `lang`（只影响它之后的块）。
1. 以上都没有时回退 `zh-CN`。

```js
renderMarkdown(md, { lang: 'JA' });              // => 目次
renderMarkdown(md, { i18n: 'en' });              // => 界面词条变英文 Contents，但 ctx.langKey 仍为 'zh-CN'
renderMarkdown(md, { i18n: { 'toc.title': 'CONTENTS' } });
renderMarkdown(md, { lang: 'xx' });              // 未知语言 => 目录
```

输出里的 `data-lang` 只是给 CSS/客户端用的标记，**不参与**语言选择——不要指望给它设个值就切换语言。

`langattr` 与多语言 `:::cfg` 的真实关系（原文档这里语法、属性名、作用范围三处都写错了，以此为准）：

- `:::cfg` 里切语言的写法是 **`lang: en`（冒号，支持全角 `：`），不是 `lang=en`**；写在 `lang=en` 会被 `ie()` 因找不到冒号而忽略。
- **自动开启条件**：宿主调用时**没有显式传 `langattr`**（`r.langattr === undefined`）且 Markdown 原文里存在**带闭合 `:::` 的** `:::cfg` 块，块内某行匹配 `^[ \t]*lang[ \t]*[:：][ \t]*(\S+)`（不区分大小写），其值经 `ue()` 解析为合法内置语言码，且**与文档初始 `langKey` 不同**（如果 `:::cfg` 里写的语言和初始语言一样，不会触发自动开启）。
- 开启后注入的属性名是 **`data-lang`**（不是 `lang`），值取渲染每个节点时**当前的 `ctx.langKey`**（随 `:::cfg` 切语言之后的节点会变成新 `langKey`，之前的是旧值）；注入位置是 `St` 处理过的**每一个输出首标签尚未含 `data-lang=` 的节点**（不只顶层元素，嵌套的 `<p>`、`<strong>` 等也会有，详见 `api.md`）。自动开启只在渲染前判定一次，块体解析中途的 `lang` 切换是否触发自动开启取决于它之前是否已闭合——最稳妥的多语言标注方式仍是显式传 `{ langattr: true }`。
