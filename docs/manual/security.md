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

同时：

- `javascript:` / `vbscript:` 链接不生成 `<a>`，只保留链接文字。
- `javascript:` / `data:text/html` 图片 `src` 被置空。  
- `data:image/png|jpeg|gif|webp|avif|bmp` 内嵌图片仍然允许。
- 其他非 `http/https/ftp` 协议的图片 `src` 置空。

### 链接协议白名单

`isSafeHref()`（**内部函数，未导出**）允许：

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
- 相同内容 + 相同配置（**含 `seed`**）= 相同 HTML；`seed` 不同则 ID 前缀不同，`headnum` 等配置会改变标题编号与 ID 序号。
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
- 嵌套很深的容器会线性增加递归深度；宏展开有 8 层上限，容器没有硬上限。
- 5000 个未闭合 `**` 会退化为字面文本，但解析时间仍随输入长度增长。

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
1. **没有 `{fold}` 的标题没有键盘折叠入口**：只有带折叠标记的标题才会被包成可聚焦控件，其余标题只能用鼠标双击（原因见[浏览器交互](./rendering.md#浏览器交互)）。
1. **灯箱没有焦点陷阱**：打开后按 Tab 仍可能跑到背后的页面元素上。
1. **无交互版没有交互层**：复制按钮、排序、灯箱、目录收起都需要 `upkram-all.js`；只引 `upkram-ni.js` 时这些控件是死的。

### 解析边界

1. **超长单行会拖慢行内解析**：几十万字符不带换行的段落，正则要反复尝试，见[性能](#性能)。
1. **容器嵌套没有硬上限**，递归深度随嵌套线性增长；宏展开有 8 层保护，容器没有。
