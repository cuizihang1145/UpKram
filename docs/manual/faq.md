# 常见问题

> [README](../../README.md) · [手册索引](README.md)

## 为什么换行都变成了 `<br />`？

默认 `breaks:true`。要标准行为，设 `breaks:false` 或 `preset:'commonmark'`。

## 为什么引号变成了弯引号？

默认 `smartypants:true`。关闭后引号会被转义成 `&quot;`，这是 `esc()` 的正常行为。

## 为什么代码块不是 `<pre><code>`？

因为 `upkram-all.js` 在**默认配置**下把每个围栏包装成带行号、复制、折叠按钮的 `.code-block-wrapper`。三种办法：

- `preset: 'commonmark'` / `'gfm'`：预设会关闭 `codewidget`，完整版也输出标准 `<pre><code class="language-x">`。
- `{ codewidget: false }`：只想关这一项时用。
- 换 `upkram-ni.js`：它默认输出 `<pre data-meta><code class="language-x">`，只有 `[!code …]` 行标记或 `hl=` 才会升级成简化 wrapper。

## 如何关闭原始 HTML？

```js
renderMarkdown(md, { html: false });
```

注意它是转义显示，不是删除。

## 如何去掉复制按钮或外链箭头？

```js
renderMarkdown(md, { copy: false, links: false });
```

`copy` 只去掉代码块头部的复制按钮（`::copy` 自带的小图标不受影响），且在整篇渲染完成后统一处理，属于文档级开关；`links` 在渲染每个链接时读取，可用 `:::cfg` 从某一段开始关闭。

## 如何读取元数据？

```js
const { meta } = renderMarkdownWithMeta(md);
```

## 如何检测未闭合容器？

```js
const warnings = validate(md);
const unclosed = warnings.filter(w => w.type === 'unclosed');
```

## 如何让 SSR 与浏览器结果一致？

不要传随机 `seed`；默认的内容哈希已经稳定。KaTeX 与 Emoji 会改变渲染结果，SSR 与客户端要保持同样的加载状态。

## 为什么标题单击不折叠？

设计如此：单击展开，双击折叠。展开状态下单击只会启动 400ms 计时器，不会折叠。

## 为什么刷新后折叠状态恢复了？

折叠状态不持久化，只认 `{fold}` 的初始值。UpKram 不提供存取接口：需要在 `mountMarkdown()` 之后自己遍历 `.md-fold` 元素，把 `data-fold-key` 与展开状态存进 localStorage，下次挂载后按 key 恢复 class。`__setFold` 之类是内部实现，不保证跨版本稳定，不要依赖。

## 为什么锚点按钮不出现？

三种可能：没有调用 `mountMarkdown()`；渲染时传了 `anchor:false`；或者容器没有 `.markdown-body` 之外的初始化上下文。先检查渲染时是否传了 `anchor:false`（`preset` 下默认就是关的）。

## 为什么图标都是空白？

没有加载 Font Awesome。UpKram 只输出 `<i class="fas fa-…">`，不内置图标字体。

## 公式为什么不渲染？

`math` 关闭、`katex` 关闭、KaTeX 没加载，三者之一。`katex:false` 输出 `.math-raw` 原文；没加载 KaTeX 时输出带 `data-tex` 的占位，加载后调用 `initMath()` 仍可补渲染。

## 两个版本选哪个？

- **SSR / 静态站点（需要交互）** → `upkram-all.js` + `upkram-all.css`：服务端用它的 `renderMarkdown()` 预渲染，浏览器引入后调 `hydrateMarkdown()` 补交互。这是有交互需求的页面的唯一正确选择。
- RSS、邮件正文、搜索快照等**只要纯 HTML、不需要任何交互** → `upkram-ni.js`。它不注册交互，代码块是裸 `<pre>`、表格无包装层，测验/闪卡/标签页等控件是死的；拿它做 SSR 会得到"看起来有控件、点什么都没反应"的页面。
