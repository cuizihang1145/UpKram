# 安全、确定性、性能与限制

> [README](../../README.md) · [手册索引](README.md)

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

**重要前提：下面这几条链接/媒体 URL 过滤在渲染器里始终生效，与 `html:false` 无关**（默认 `html:true` 时它们也照样拦截 Markdown 链接和图片的协议；`html:false` 额外多做的是转义原始 HTML 标签，不是这些协议规则的开关）：

- **Markdown 普通链接 `[文字](href)` 走 `p()` 白名单**：`javascript:`、`vbscript:` 以及**白名单以外的所有 scheme**（包括 `data:`、`file:` 和自定义 `foo:`）都不生成 `<a>`，只保留链接文字。
- **图片 `<img>` 的 `src` 走 `ve()` 白名单**：
  - 允许：不带 scheme 的相对路径（含 `/`、`./`、`../`、`#`、`?` 开头）、`http:` / `https:` / `ftp:` / `ftps:`；
  - 允许内嵌位图：`data:image/png;` / `jpeg;` / **`jpg;`** / `gif;` / `webp;` / `avif;` / `bmp;`（原文档漏了 `jpg` 这个别名形式）；
  - 其余一律把 `src` 置为**空字符串 `""`**（属性仍在，不是删掉标签）：包括 `javascript:`、`vbscript:`、`data:text/html`、**`data:image/svg+xml`（SVG 内嵌图也不允许）**，以及任何其它带 scheme 的地址（`mailto:` 图片地址都会被置空）。引用式图片同样走 `ve()`。
- **回退 `<video>` 的 `src` 走另一套更宽的 `m()`**：只拒绝 `javascript:`、`vbscript:`、`file:` 和 `data:text/html`，其它 scheme（含相对路径、`ftp:` 等）保留——它和图片的 `ve()` 不是同一个严格级别。
- **尖括号自动链接 `<scheme:…>` 与裸 `http/https` 链接是例外路径**：它们生成的节点标了 `autolink:true`，`At.link` 对这类节点走**黑名单**（只拒 `javascript:`/`vbscript:`/`data:`/`file:`），所以 `<foo:bar>` 会成链；而 `www.` 裸链节点内部 `autolink:false`、href 补 `http://`，走普通 `p()` 白名单分支。

### 链接协议白名单

`isSafeHref()`（**内部函数，未导出**）与上面的 `p()` 白名单一致，允许：

`http / https / ftp / ftps / mailto / tel / sms / irc / ircs / git / ssh / news / nntp`

相对路径、`#anchor`、`?query` 始终允许。协议判断不区分大小写，但会先 `trim()`。`:::link`、`:::game`、围栏链接卡 `:::btnimg` 的链接地址、`tree` 文件链接、`link` 引用定义等渲染 `<a>` 的入口也都走这道 `p()` 白名单（外链不安全时分别退化为文字、`href="#"` 或纯文本，见各容器小节）。

颜色参数（`::color`、`::badge`、看板列 `color=`）只接受颜色文本：值里的 `;`、`{`、`}`、`<`、`>`、引号、反斜杠和换行会被剔除，不能借颜色值注入其它 CSS 声明。

### 网络与隐私

以下能力会主动发起第三方请求，接入前需要评估：

| 能力                       | 目标                         | 说明                      |
| ------------------------ | -------------------------- | ----------------------- |
| `::qr`                   | `api.qrserver.com`         | 二维码内容以 URL 编码参数 `data=…` 发给第三方（**编码不是加密**），会出现在第三方日志里。含 `token`/`api_key`/`secret`/`password`/`session`/`auth`/`signature` 等敏感词时，`validate()` 和 `validateSecurity()` 都会报 `qr-sensitive-url`；纯内网 IP / `localhost` 不触发该警告，但仍会把内网地址发给公网服务 |
| `:::ghr`                 | `api.github.com`           | 只发送仓库名；受 GitHub 速率限制    |
| `:::link` / `:::game` 封面 | 图片原地址                      | 普通的 `<img>` 请求          |
| 视频                       | YouTube / Bilibili / Vimeo | iframe 会加载对方的脚本与 Cookie |

### 不做的事情

- 不做 DOM 消毒（没有 DOMPurify 之类的白名单过滤）。
- 不限制 `iframe` / `video` 的来源（`!video` 只识别平台域名，但原始 HTML 里的 iframe 不受控）。
- 不提供 CSP、SRI、nonce。
- `validate()` 只做结构检查（含上文列出的引用/二维码警告），不是安全工具；URL 与图片协议请用 `validateSecurity()`。

如果内容来自最终用户，建议在 UpKram 输出之后再过一遍专业消毒器，或在严格 CSP 下运行。

## 确定性与缓存

代码块、聊天消息、公式块需要唯一 ID。ID 来源于 `ctx.stamp`：

- 默认：文档内容（经过去 BOM/front matter、换行归一化后的文本 `r`）的 FNV-1a 32 位哈希变体——**只把前 1024 个 UTF-16 码元混进哈希，最后再与总长度 `r.length >>> 0` 异或一次，再转 base36**（`me()` 源码行为）。所以两篇**前 1024 字符相同且总长度也相同**的文档，即便 1024 字符之后的内容不同，`stamp` 也会相同（组件 ID 前缀撞车），要避免时请显式传不同的 `seed`。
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
- 相同内容 + 相同配置（**含 `seed`**）= 相同 HTML；`seed` 不同则组件 ID 前缀不同；`headnum` 只改变标题内部的编号 `<span class="md-h-num">` 与计数器，**不改变标题 `id`**（`id` 来自文本 slug，与编号无关）。
- `seed` 只影响 ID 前缀，不影响解析结果。
- `upkram-ni.js` 里带 `[!code …]` 行标记的代码块与其他代码块一样使用 `seed` / 内容哈希生成稳定 id，同一输入连续渲染结果一致；无需事后重写 `id`/`data-copy`。

## 性能

实现上的几个选择：

- 块级解析单遍扫描，行内规则用 sticky 正则逐条尝试，避免全局回溯。
- 链接引用、缩写、脚注在解析前预扫描，避免二次遍历。
- 代码高亮按 150 行分帧，长代码不会一次性阻塞。
- 图片、视频、Mermaid、GitHub 卡都用 `IntersectionObserver` 延迟到接近视口。
- 表格导出、滚动渐隐、脚注提示在 `mountMarkdown()` 时一次性绑定，使用 `dataset` 标记幂等。

已知的热点：

- 超长单行（几十万字符无换行）会拖慢行内解析，这是所有正则型解析器的通病。

### 实测

仓库内脚本在本机（Node 22 / Windows）测过的几个点，只说明量级，换机器会有差异：

| 场景 | 优化前 | 优化后 |
| --- | --- | --- |
| 2 万条引用定义的预扫描 | 46.8 s | 0.1 s |
| 10 万条引用定义 | — | 约 0.4 s |

完整跑分与逐例数据见 [UpKram_Benchmark_Report.html](https://github.com/cuizihang1145/UpKram/blob/main/UpKram_Benchmark_Report.html)；复跑用 `node bench/spec-test.js`、`node bench/gfm-test.js`、`node bench/differential.js`、`node bench/determinism.js`。这些数字不构成性能承诺。

补充两条解析资源边界（放在这里比漂在实测表格后面更合适，原文档两条孤立的 `-` 列表项位置错乱且"容器没有硬上限"是错的）：

- **块级与行内递归都有硬上限**（源码实测行号 9140 / 8720）：块级解析 `it()` 递归深度计数 `__blockDepth` **超过 100** 时不再继续递归块结构，直接把剩余文本包成普通段落（走 `Xe` 行内解析）返回；行内解析 `Xe()` 的 `__cmDepth` **超过 32** 时直接退化为单个纯文本 `text` 节点返回（不再做强调/链接/指令匹配）。所以超深嵌套不会无限爆栈，代价是超深部分的结构退化为文本/段落。
- 宏展开有 **8 层**上限（`__macroDepth >= 8` 拒绝展开并推 `macro-depth` 警告）。5000 个未闭合 `**` 会退化为字面文本，但解析时间仍随输入长度增长。

## 已知限制

这一节只写**当前实现确实做不到、或者会丢信息**的地方。语法本身的取舍（`html:false` 是转义而不是删除、`:::ghr` 的数据在浏览器端取、`:::left` 只能放进 `:::row` 等）属于设计，不算限制，各自写在对应的语法小节里。

### 输出保真度

1. **标准输出需显式切 preset**：源码默认输出增强 HTML；`preset` 下输出标准 HTML（无自定义 `id`、`target`/`rel`、懒加载壳、代码块富容器），官方样例的普通 DOM、纯文本与字节级一致率均为 **100.0%**（CommonMark / GFM）。默认配置下仍会输出增强 DOM，行为取舍见[与 CommonMark 的差异](./syntax-basic.md)，实测口径见[兼容性](../../README.md#兼容性)。
1. **`simpleHtmlToMarkdown()` 不保证往返一致**：自定义 class、内联样式、`data-*`、事件属性都会丢，只能还原语义结构。
1. **`markdownToPlainText()` 是有损转换**：链接只留文字，图片只留 alt，列表层级被压平，表格压成单元格文本。

### 浏览器端

1. **数学、代码高亮、Mermaid、emoji、图标依赖外部库**，缺失时降级（`$…$` 显示原文、代码不着色、Mermaid 显示源码），降级不报错。依赖清单见[可选依赖](../../README.md#可选依赖)。
1. **`:::ghr` 的仓库信息要联网**：请求 `api.github.com`，失败时退化为静态卡片，只有仓库名可点。
1. **折叠状态不持久化**：刷新后回到文档里 `{fold}` / `{nofold}` 声明的初始状态；UpKram 不提供存取接口，需要自己记住。
1. **没有 `{fold}` 的标题没有键盘折叠入口**：只有带折叠标记的标题才会被补 `tabindex="0"` / `role="button"`，其余标题只能用鼠标双击折叠（原因见[浏览器交互](./rendering.md#浏览器交互)）。

（原文档这一组里"灯箱没有焦点陷阱"一条已过时删除：当前完整版灯箱有 `Tab` 焦点陷阱，并对背景 `body` 子节点加 `inert`。）
1. **无交互版没有交互层**：复制按钮、排序、灯箱、目录收起都需要 `upkram-all.js`；只引 `upkram-ni.js` 时这些控件是死的。

### 解析边界

1. **超长单行会拖慢行内解析**：几十万字符不带换行的段落，正则要反复尝试，见[性能](#性能)。
1. **容器/块级嵌套深度上限为 100 层（降级而非报错）**：`__blockDepth > 100` 后不再构建嵌套块节点，直接把该层剩余内容按段落 + 行内解析（见[性能](#性能)补充说明）；行内递归深度上限为 32 层（超限退化为纯文本）；宏展开有 8 层保护（超限时行内输出原样文本、块级输出空）。
